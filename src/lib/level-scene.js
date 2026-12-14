// WWFP Metaverse — Level-Szene (Three.js).
// Lädt ein Blender-GLB (Terrain-Level aus echten Höhendaten) und zeigt es
// frei dreh-/zoombar: Licht, Nebel, Autodrehung, Wireframe-fähig.
//
// Optional: Blender-Assets (Bäume/Felsen/Häuser) werden deterministisch auf
// dem echten Terrain gestreut — das Höhenraster (dornbirn-fine.json) liefert
// die echte Höhe an jedem Lat/Lng-Punkt, Wasser unterhalb von `waterM` bleibt
// frei. Die Koordinate-Mapping folgt exakt dem Blender-Export:
//   x_three  = -SIZE_X/2 + fLng·SIZE_X          (Lng → X)
//   z_three  =  SIZE_Y/2 - fLat·SIZE_Y          (Lat → Z, Z-up→Y-up-Flipping)
//   y_three  = (elev − eMin) · scale            (Höhe, exag.)
//
// API wie die anderen Studio-Szenen: { view: { scene, renderer, … }, dispose() }

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SKY = 0x8fb2d4; // heller Himmel, wie im Blender-Render

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) & 0xffffffff;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadGLB(loader, url) {
  return new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
}

// --- Text-Sprites (Labels + Schilder) -------------------------------------
function makeTextSprite(text, { fontSize = 42, bg = 'rgba(14,22,19,0.82)', color = '#f2efe6', pad = 18, accent = null } = {}) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + pad * 2;
  const h = fontSize + pad * 1.6;
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.font = `600 ${fontSize}px system-ui, sans-serif`;
  if (bg) {
    g.fillStyle = bg;
    const r = 14;
    g.beginPath();
    g.roundRect(0, 0, w, h, r);
    g.fill();
  }
  if (accent) {
    g.fillStyle = accent;
    g.fillRect(0, h - 10, w, 10);
  }
  g.fillStyle = color;
  g.textBaseline = 'middle';
  g.fillText(text, pad, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(w / 14, h / 14, 1);
  return sp;
}

// --- Verkaufsschild (Stange + Tafel mit Text) ------------------------------
function makePlotSign(text, { price = '' } = {}) {
  const grp = new THREE.Group();
  const poleH = 5;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, poleH, 6),
    new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.9 }),
  );
  pole.position.y = poleH / 2;
  grp.add(pole);
  // Tafel
  const boardW = 16, boardH = 5;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(boardW, boardH, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.7 }),
  );
  board.position.y = poleH + boardH / 2 - 0.5;
  grp.add(board);
  const label = makeTextSprite(price ? `${text} — ${price}` : text, {
    fontSize: 40, bg: 'rgba(24,32,28,0.9)', accent: '#c9f13a',
  });
  label.scale.multiplyScalar(1.15);
  label.position.y = poleH + boardH / 2 - 0.5;
  label.position.z = 0.5;
  grp.add(label);
  grp.traverse((o) => { o.userData.signText = text; });
  return grp;
}

// Asset-Prototyp: GLB laden, auf Zielhöhe skalieren (targetH=null → 1:1 Originalgröße),
// Bodentop-Offset, damit ein clone bei position=(x, terrainY, z) exakt auf dem Boden steht.
async function makePrototype(loader, url, targetH) {
  const gltf = await loadGLB(loader, url);
  const model = gltf.scene;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const s = targetH ? targetH / Math.max(size.y, 1e-6) : 1; // 0/null = Originalgröße (1:1)
  const holder = new THREE.Group();
  model.scale.setScalar(s);
  model.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  holder.add(model);
  return holder;
}

export function createLevelScene(el, {
  url = '/levels/level-dornbirn/dornbirn-level.glb',
  name = 'Dornbirn',
  autoRotate = false,
  scatter = null,
  pois = [],
  hafens = [],
  plots = [],
  roadsUrl = null,
  riversUrl = null, // OSM-Flussläufe (Dornbirner Ache, Bregenzer Ach)
  buildingsUrl = null, // GLB mit vorgebauten OSM-Gebäuden (server-side extrusion)
  center = null, // { lat, lng } — Fokus-Punkt (Stadtmitte) für Kamera-Start/FlyTo
  plotPrices = {},
  onSelect = null,
} = {}) {
  const w = el.clientWidth || 800;
  const h = el.clientHeight || 600;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(w, h);
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  const fog = new THREE.Fog(SKY, 60, 160);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 500);

  // Licht: Sonne + Himmelsfüllung (passt zum Blender-Look)
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(18, 26, 12);
  scene.add(sun);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x8a9aa8, 0.9);
  scene.add(hemi);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 0.6;

  // --- Kamera-Flight (weiche Bewegung zu einem Lat/Lng-Punkt) --------------
  let flight = null;
  function startFlight(toP, toT, dur = 1400) {
    flight = { t0: performance.now(), dur, fromP: camera.position.clone(), fromT: controls.target.clone(), toP, toT };
  }
  function flyToLatLng(lat, lng, { dist = 80, rise = 0.55, dur = 1400 } = {}) {
    if (!gridCache) return false; // Grid noch nicht geladen
    const { toLocal, elevAt } = gridCache;
    const e = elevAt(lat, lng);
    const lp = toLocal(lat, lng, e);
    const world = root.localToWorld(new THREE.Vector3(lp.x, lp.y, lp.z));
    startFlight(
      new THREE.Vector3(world.x + dist * 0.55, world.y + dist * rise, world.z + dist * 0.8),
      new THREE.Vector3(world.x, world.y + 4, world.z),
      dur,
    );
    return true;
  }

  const root = new THREE.Group();
  scene.add(root);
  const loader = new GLTFLoader();

  // --- Gemeinsames Höhenraster (Scatter + Infrastruktur teilen sich) ------
  let gridCache = null;
  async function loadGrid() {
    if (gridCache) return gridCache;
    const res = await fetch(scatter.gridUrl);
    if (!res.ok) throw new Error('Höhenraster -> ' + res.status);
    const G = await res.json();

    let eMin = Infinity, eMax = -Infinity;
    for (const row of G.rows) for (const v of row) { if (v < eMin) eMin = v; if (v > eMax) eMax = v; }
    const nU = G.nU ?? G.n; // Lng-Zellen
    const nV = G.nV ?? G.n; // Lat-Zellen
    // Bilinear, exakt wie das Blender-Skript (rows[v][u], v=Lat-Index, u=Lng-Index).
    function elevAt(lat, lng) {
      const fu = (lng - G.lng0) / (G.lng1 - G.lng0) * nU;
      const fv = (lat - G.lat0) / (G.lat1 - G.lat0) * nV;
      const u0 = Math.max(0, Math.min(nU - 1, Math.floor(fu)));
      const v0 = Math.max(0, Math.min(nV - 1, Math.floor(fv)));
      const u1 = Math.min(nU - 1, u0 + 1), v1 = Math.min(nV - 1, v0 + 1);
      const a = fu - u0, b = fv - v0;
      const r0 = G.rows[v0], r1 = G.rows[v1];
      return (r0[u0] * (1 - a) + r0[u1] * a) * (1 - b) + (r1[u0] * (1 - a) + r1[u1] * a) * b;
    }
    const midLat = (G.lat0 + G.lat1) / 2;
    // 1:1-Maßstab: 1 Unit = 1 Meter (muss exakt zum Terrain-GLB-Build passen).
    const SIZE_X = (G.lng1 - G.lng0) * 111320 * Math.cos((midLat * Math.PI) / 180);
    const SIZE_Y = (G.lat1 - G.lat0) * 110574;
    const SC = scatter.scale ?? 1;
    // Lat/Lng → lokale Level-Koordinaten (Blender-Zup → glTF-Yup, metermaßstäbig).
    // Root wird bereits um -center verschoben → keine weitere Offset-Subtraktion.
    const toLocal = (lat, lng, elev) => ({
      x: -SIZE_X / 2 + ((lng - G.lng0) / (G.lng1 - G.lng0)) * SIZE_X,
      z: SIZE_Y / 2 - ((lat - G.lat0) / (G.lat1 - G.lat0)) * SIZE_Y,
      y: (elev - eMin) * SC,
    });
    gridCache = { G, eMin, eMax, span: eMax - eMin, nU, nV, elevAt, toLocal, water: scatter.waterM ?? 585 };
    return gridCache;
  }

  // --- Asset-Scattering (echtes Höhenraster, deterministisch) ---
  async function scatterAssets() {
    if (!scatter) return 0;
    const { G, eMin, span, toLocal, elevAt } = await loadGrid();
    const nV = G.nV ?? G.n;

    const rand = mulberry32(scatter.seed ?? 20261214);
    const water = scatter.waterM ?? 400;
    let placed = 0;

    for (const item of scatter.items) {
      const proto = await makePrototype(loader, item.asset, item.target ?? 1.5);
      // --- Exakte, feste Plätze (z.B. Häfen): lat/lng + feste Rotation + optional Scale ---
      if (item.fixed) {
        for (const f of item.fixed) {
          if (f.lat < G.lat0 || f.lat > G.lat1 || f.lng < G.lng0 || f.lng > G.lng1) continue;
          const elev = elevAt(f.lat, f.lng);
          const p = toLocal(f.lat, f.lng, elev);
          const o = proto.clone();
          o.traverse((c) => { if (c.name === 'Ground') c.visible = false; });
          o.position.set(p.x, p.y, p.z);
          o.rotation.y = (f.rotY ?? 0) * Math.PI / 180;
          const s = f.scale ?? 1;
          o.scale.setScalar(s);
          root.add(o);
          placed++;
        }
        continue;
      }
      let tries = item.count * 40;
      let k = 0;
      while (k < item.count && tries-- > 0) {
        let lat, lng;
        if (item.center) {
          lat = item.center.lat + (rand() - 0.5) * 2 * item.radius;
          lng = item.center.lng + (rand() - 0.5) * 2 * item.radius;
        } else {
          const mLat = (G.lat1 - G.lat0) * 0.03, mLng = (G.lng1 - G.lng0) * 0.03;
          lat = G.lat0 + mLat + rand() * (G.lat1 - G.lat0 - 2 * mLat);
          lng = G.lng0 + mLng + rand() * (G.lng1 - G.lng0 - 2 * mLng);
        }
        if (lat < G.lat0 || lat > G.lat1 || lng < G.lng0 || lng > G.lng1) continue;
        const elev = elevAt(lat, lng);
        if (elev < water + (item.waterMargin ?? 8)) continue; // unter/nahe Wasser
        if (item.mode === 'forest' && elev > eMin + span * 0.45) continue; // Wald nur im Tal/Hang
        if (item.mode === 'rock' && elev < eMin + span * 0.5) continue;    // Felsen oben
        const p = toLocal(lat, lng, elev);
        const o = proto.clone();
        // Die Assets tragen ein breites flaches "Ground"-Patch (12×12) mit —
        // auf realen Hängen schwebt es als Plattform über dem Gelände (Ziggurat-
        // Artefakt). Das Terrain ist der Boden → Patch ausblenden.
        o.traverse((c) => { if (c.name === 'Ground') c.visible = false; });
        o.position.set(p.x, p.y, p.z);
        o.rotation.y = rand() * Math.PI * 2;
        o.scale.setScalar(0.75 + rand() * 0.5); // Prototyp ist bereits auf Zielhöhe skaliert
        root.add(o);
        placed++;
        k++;
      }
    }
    console.info(`Level-Szene: ${placed} Assets gestreut (eMin ${eMin.toFixed(0)} m, Wasser ${water} m)`);
    return placed;
  }

  // --- Infrastruktur: Straßen, WWFP-POIs, Verkauf-Grundstücke --------------
  const selectable = []; // Klick-Ziele für den Raycaster
  const TIER_COLORS = { beach: 0xc9f13a, street: 0xd98c5f, estate: 0xc9b18a, nature: 0x6ab04c };

  async function buildInfrastructure() {
    if (!scatter) return;
    const { G, eMin, toLocal, elevAt, water } = await loadGrid();
    const SC = scatter.scale ?? 1;
    const waterY = (water - eMin) * SC;
    const inBox = (lat, lng) => lat >= G.lat0 && lat <= G.lat1 && lng >= G.lng0 && lng <= G.lng1;

    // Straßen: Hauptachsen als natürliche Trassen (Weg/Bahn, kein Asphalt) —
    // flache, erdfarbene Röhre knapp über dem Gelände, nur über Land.
    // OSM-Wege bestehen aus getrennten Segmenten → an Lücken > 150 m splitten,
    // sonst verbindet die Kurve Punkte, die kilometerweit auseinander liegen.
    if (roadsUrl) {
      try {
        const res = await fetch(roadsUrl);
        const roads = await res.json();
        const midLat = 47.44;
        // pts-Einträge sind [lng, lat]; O(nm): lng*111320·cos(lat) = Ost-West, lat*110574 = Nord-Süd.
        const distM = (a, b) => Math.hypot((a[0] - b[0]) * 111320 * Math.cos(midLat * Math.PI / 180), (a[1] - b[1]) * 110574);
        for (const name of Object.keys(roads)) {
          const r = roads[name];
          const raw = [];
          for (const [lng, lat] of r.pts) {
            if (!inBox(lat, lng)) continue;
            const elev = elevAt(lat, lng);
            if (!r.bridge && elev < water + 1.5) continue; // Brücken später — erst Landstücke
            raw.push([lng, lat, elev]);
          }
          // In Segmente aufteilen (Lücke > 150 m = neues Segment).
          const segs = [];
          let cur = [];
          for (let i = 0; i < raw.length; i++) {
            if (cur.length && distM(cur[cur.length - 1], raw[i]) > 150) {
              if (cur.length >= 2) segs.push(cur);
              cur = [raw[i - 1], raw[i]]; // Überlappung, damit sich Trassen nicht trennen
            } else {
              cur.push(raw[i]);
            }
          }
          if (cur.length >= 2) segs.push(cur);
          for (const seg of segs) {
            const pts3 = seg.map(([lng, lat, elev]) => {
              // bridge: über Wasser/Flussbett führen (max mit Wasserpegel).
              const p = toLocal(lat, lng, r.bridge ? Math.max(elev, water) : elev);
              return new THREE.Vector3(p.x, p.y + (r.bridge ? 1.4 : 0.8), p.z);
            });
            if (pts3.length < 3) continue;
            const curve = new THREE.CatmullRomCurve3(pts3);
            const geo = new THREE.TubeGeometry(curve, Math.min(pts3.length * 2, 400), r.radius ?? 1.8, 4, false);
            const road = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: r.color ?? 0x8a7355, roughness: 1.0 }));
            root.add(road);
          }
        }
      } catch (e) {
        console.warn('Level-Szene: Straßen nicht geladen', e);
      }
    }

    // Flüsse: echte OSM-Flussläufe (Dornbirner Ache, Bregenzer Ach) —
    // blaue Wasserstreifen entlang des Geländes, über Land UND Wasser.
    if (riversUrl) {
      try {
        const res = await fetch(riversUrl);
        const rivers = await res.json();
        const midLat = 47.42;
        const distM = (a, b) => Math.hypot((a[0] - b[0]) * 111320 * Math.cos(midLat * Math.PI / 180), (a[1] - b[1]) * 110574);
        for (const name of Object.keys(rivers)) {
          const rv = rivers[name];
          const raw = [];
          for (const [lng, lat] of rv.pts) {
            if (!inBox(lat, lng)) continue;
            const elev = elevAt(lat, lng);
            raw.push([lng, lat, Math.max(elev, water - 0.8)]); // im Flussbett oder am Wasserpegel
          }
          const segs = [];
          let cur = [];
          for (let i = 0; i < raw.length; i++) {
            if (cur.length && distM(cur[cur.length - 1], raw[i]) > 120) {
              if (cur.length >= 2) segs.push(cur);
              cur = [raw[i - 1], raw[i]];
            } else {
              cur.push(raw[i]);
            }
          }
          if (cur.length >= 2) segs.push(cur);
          for (const seg of segs) {
            const pts3 = seg.map(([lng, lat, elev]) => {
              const p = toLocal(lat, lng, elev);
              return new THREE.Vector3(p.x, p.y + 0.6, p.z);
            });
            if (pts3.length < 3) continue;
            const curve = new THREE.CatmullRomCurve3(pts3);
            const geo = new THREE.TubeGeometry(curve, Math.min(pts3.length * 2, 400), 2.2, 4, false);
            const river = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x3a7fb5, roughness: 0.3, metalness: 0.15, transparent: true, opacity: 0.92 }));
            root.add(river);
          }
        }
        console.info('Level-Szene: Flüsse geladen (Dornbirner Ache, Bregenzer Ach)');
      } catch (e) {
        console.warn('Level-Szene: Flüsse nicht geladen', e);
      }
    }

    // WWFP-POIs: 1:1-Assets + Namens-Sprite + Auswahl. Ohne asset = Platz
    // (goldene Scheibe + großes Label, z.B. Marktplatz).
    for (const poi of pois) {
      if (!inBox(poi.lat, poi.lng)) continue;
      const elev = elevAt(poi.lat, poi.lng);
      const p = toLocal(poi.lat, poi.lng, elev);
      const sel = { name: poi.name, text: poi.description, kind: poi.kind ?? 'poi', lat: poi.lat, lng: poi.lng, flyDist: poi.flyDist ?? 80 };
      try {
        if (poi.asset) {
          const proto = await makePrototype(loader, poi.asset, null); // 1:1 Originalgröße
          const o = proto.clone();
          o.traverse((c) => { if (c.name === 'Ground') c.visible = false; });
          o.position.set(p.x, p.y, p.z);
          o.rotation.y = (poi.rotY ?? 0) * Math.PI / 180;
          o.scale.setScalar(poi.scale ?? 1);
          o.userData.selectable = sel;
          root.add(o);
          selectable.push(o);
          if (poi.accent) {
            // Goldener Ring um unser Haus → aus der Ferne auffindbar.
            const ring = new THREE.Mesh(
              new THREE.RingGeometry(14, 20, 28),
              new THREE.MeshStandardMaterial({ color: 0xe8b04b, emissive: 0xe8b04b, emissiveIntensity: 0.35, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(p.x, p.y + 0.5, p.z);
            root.add(ring);
          }
        } else if (poi.kind === 'city') {
          // Reines Ortsnamens-Label (groß, hoch, ohne Scheibe) — Orientierung.
        } else {
          const disc = new THREE.Mesh(
            new THREE.CircleGeometry(14, 28),
            new THREE.MeshStandardMaterial({ color: 0xe8b04b, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
          );
          disc.rotation.x = -Math.PI / 2;
          disc.position.set(p.x, p.y + 0.5, p.z);
          disc.userData.selectable = sel;
          root.add(disc);
          selectable.push(disc);
        }
        const label = makeTextSprite(poi.name, { fontSize: 40, accent: poi.accent ? '#e8b04b' : (poi.kind === 'plaza' ? '#e8b04b' : (poi.kind === 'city' ? '#9fd08a' : null)) });
        label.scale.multiplyScalar(poi.labelScale ?? (poi.kind === 'city' ? 10 : (poi.kind === 'plaza' ? 8 : (poi.accent ? 6 : 5))));
        label.position.set(p.x, p.y + (poi.labelH ?? 30), p.z);
        root.add(label);
      } catch (e) {
        console.warn(`Level-Szene: POI ${poi.id} nicht geladen`, e);
      }
    }

    // Häfen: Anlegesteg-Asset am Ufer (steht auf Terrain oder auf Wasserpegel).
    if (hafens.length) {
      const proto = await makePrototype(loader, '/levels/assets/hafen.glb', 12).catch(() => null);
      if (proto) {
        for (const h of hafens) {
          if (!inBox(h.lat, h.lng)) continue;
          const elev = elevAt(h.lat, h.lng);
          const p = toLocal(h.lat, h.lng, elev);
          const o = proto.clone();
          o.traverse((c) => { if (c.name === 'Ground') c.visible = false; });
          o.position.set(p.x, Math.max(p.y, waterY), p.z);
          o.rotation.y = (h.rotY ?? 0) * Math.PI / 180;
          o.userData.selectable = { name: h.name, text: 'WWFP Hafen — Anlegesteg, Handel & Gemeinschaft', kind: 'poi' };
          root.add(o);
          selectable.push(o);
          const label = makeTextSprite(h.name, { fontSize: 36, accent: '#e8b04b' });
          label.scale.multiplyScalar(4.5);
          label.position.set(p.x, Math.max(p.y, waterY) + 22, p.z);
          root.add(label);
        }
      }
    }

    // Verkauf-Grundstücke: Markierungs-Scheibe + Schild + Auswahl.
    for (const plot of plots) {
      if (!inBox(plot.lat, plot.lng)) continue;
      const elev = elevAt(plot.lat, plot.lng);
      const p = toLocal(plot.lat, plot.lng, elev);
      const grp = new THREE.Group();
      grp.position.set(p.x, p.y, p.z);
      const color = TIER_COLORS[plot.tier] ?? 0xd98c5f;
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(26, 24),
        new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.4;
      grp.add(disc);
      const sign = makePlotSign(plot.sign, { price: plotPrices[plot.tier] });
      grp.add(sign);
      grp.userData.selectable = {
        name: plot.sign.replace(' for Sale', ''),
        text: `${plot.sign} — ${plotPrices[plot.tier] || 'Preis auf Anfrage'} · Baugenehmigung: WWFP`,
        kind: 'plot', tier: plot.tier, lat: plot.lat, lng: plot.lng, flyDist: 45,
      };
      root.add(grp);
      selectable.push(grp);
    }
    console.info(`Level-Szene: Infrastruktur gebaut (${pois.length} POIs, ${hafens.length} Häfen, ${plots.length} Plots, Straßen ${roadsUrl ? 'ja' : 'nein'})`);
  }

  // --- Bebauung (OSM-Footprints) ------------------------------------------
  // buildings.json: [{ p: [[lng, lat], ...], h: Höhe (m), t: Farbindex }]
  // Jedes Gebäude wird als Extrusion (Shape → ExtrudeGeometry) gebaut und
  // in EINEM einzigen Mesh zusammengefasst (Vertex-Colors), damit es auf
  // schwachen Geräten flüssig bleibt. Höhe kommt aus dem echten Raster.
  async function buildBuildings() {
    if (!buildingsUrl) return 0;
    try {
      const gltf = await loadGLB(loader, buildingsUrl);
      const model = gltf.scene;
      // Vertex-Colors aus dem GLB beibehalten; Material an das Level anpassen.
      model.traverse((o) => {
        if (o.isMesh) {
          o.material.roughness = 0.92;
          o.material.metalness = 0.02;
        }
      });
      model.name = 'Buildings';
      root.add(model);
      console.info(`Level-Szene: OSM-Gebäude GLB geladen (${buildingsUrl})`);
      return 1;
    } catch (e) {
      console.warn('Level-Szene: Gebäude GLB nicht geladen', e);
      return 0;
    }
  }

  // Terrain bekommt echte Höhen-Farben (der Blender-ValToRGB-Prozeduralramp
  // übersteht den glTF-Export nicht → hier direkt als Vertex-Colors berechnen).
  function paintTerrain(model) {
    const stops = [
      [0.00, 0.15, 0.38, 0.20], // Talgrund, dunkles Grün
      [0.22, 0.32, 0.50, 0.24], // Wiese, helles Grün
      [0.45, 0.48, 0.47, 0.34], // Alm/Übergang
      [0.68, 0.54, 0.55, 0.57], // Fels
      [0.85, 0.70, 0.71, 0.74], // helles Gestein
      [1.00, 0.93, 0.95, 0.98], // Schnee
    ];
    const mix = (t) => {
      let i = 0;
      while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
      const [t0, r0, g0, b0] = stops[i], [t1, r1, g1, b1] = stops[i + 1];
      const f = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
      return [r0 + (r1 - r0) * f, g0 + (g1 - g0) * f, b0 + (b1 - b0) * f];
    };
    model.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name && o.name.includes('Terrain')) {
        const geo = o.geometry;
        const pos = geo.attributes.position;
        let yMax = 0;
        for (let i = 0; i < pos.count; i++) yMax = Math.max(yMax, pos.getY(i));
        const col = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          const [r, g, b] = mix(pos.getY(i) / yMax);
          col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        geo.computeVertexNormals(); // weiche Schattierung statt Facetten
        o.material.vertexColors = true;
        o.material.side = THREE.DoubleSide; // trimesh-GLB: Winding kann flippen → Culling abschalten
        o.material.needsUpdate = true; // Shader muss neu kompiliert werden
      }
      // Wasser: auf das konfigurierte Niveau (scatter.waterM) anheben/senken.
      // Export liegt auf waterExportM (585 m); Placement nutzt dasselbe waterM.
      if (scatter && o.name && o.name.includes('Wasser')) {
        const targetY = (scatter.waterM - (scatter.waterExportM ?? 585)) * (scatter.scale ?? 0.005);
        o.position.y += targetY;
      }
      // Wasser-Shader: sich fortbewegende Strömung (Farbbänder entlang des Flusslaufs).
      // uFreq skaliert die Bänder auf die Level-Größe (1:1-Meter, ca. 1 Zyklus/350 m).
      if (o.name && o.name.includes('Wasser')) {
        waterUniforms = {
          uTime: { value: 0 },
          uFreq: { value: 0.009 },
          uDeep: { value: new THREE.Color(0.09, 0.31, 0.52) },
          uShallow: { value: new THREE.Color(0.38, 0.65, 0.74) },
        };
        o.material = new THREE.ShaderMaterial({
          transparent: true,
          uniforms: waterUniforms,
          vertexShader: `
            varying vec2 vPos;
            void main() {
              vPos = position.xz; // Wasser liegt in glTF-Raum (Y-up) in der XZ-Ebene
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
          fragmentShader: `
            uniform float uTime;
            uniform float uFreq;
            uniform vec3 uDeep;
            uniform vec3 uShallow;
            varying vec2 vPos;
            void main() {
              vec2 p = vPos * uFreq;
              // Strömungsbänder, die in Flussrichtung "laufen".
              float band1 = sin(p.x * 2.2 + p.y * 0.8 - uTime * 2.4);
              float band2 = sin(p.x * 1.1 - p.y * 2.6 + uTime * 1.7);
              float fine  = sin(p.x * 6.0 - uTime * 4.5) * sin(p.y * 4.0 + uTime * 3.1);
              float f = smoothstep(-1.0, 1.0, band1 * 0.65 + band2 * 0.35 + fine * 0.18);
              vec3 col = mix(uDeep, uShallow, f);
              gl_FragColor = vec4(col, 0.94);
            }`,
        });
      }
    });
  }

  // Wasser: animierte Flussbänder (Rhein) — prozeduraler Shader statt statischer Platte.
  let waterUniforms = null;
  // GLB laden, zentrieren, Kamera passend setzen.
  let resolved = false;
  new GLTFLoader().load(url, (gltf) => {
    const model = gltf.scene;
    model.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material.roughness = Math.max(o.material.roughness ?? 0.9, 0.6);
      }
    });
    paintTerrain(model);
    root.add(model);

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const bCenter = box.getCenter(new THREE.Vector3());
    root.position.sub(bCenter); // Modell + alle in root platzierten Objekte gemeinsam zentrieren

    const maxDim = Math.max(size.x, size.y, size.z);
    controls.target.set(0, 0, 0);
    camera.position.set(maxDim * 0.95, maxDim * 0.85, maxDim * 1.15);
    camera.near = 2; // nah an Gebäude ranzoomen, ohne Clipping
    camera.far = maxDim * 6; // enges Near/Far-Verhältnis → saubere Tiefenauflösung
    camera.updateProjectionMatrix();
    fog.near = maxDim * 1.5;
    fog.far = maxDim * 4.5; // innerhalb camera.far halten
    controls.minDistance = 5; // 1:1: zwischen Gebäuden herumfliegen
    controls.maxDistance = maxDim * 2;

    // Assets streuen + Infrastruktur + Bebauung (nach Zentrierung, damit root-Transform stimmt).
    if (scatter) {
      Promise.all([
        scatterAssets(),
        buildInfrastructure(),
        buildBuildings(),
      ]).then(([n]) => {
        view.scatterCount = n;
        // Eingangs-Flight: von der Übersicht in die Stadtmitte.
        if (center && flyToLatLng(center.lat, center.lng, { dist: 240, rise: 0.55, dur: 1800 })) {
          console.info('Level-Szene: Eingangs-Flight zur Stadtmitte');
        }
      }).catch((e) => console.error('Level-Szene: Content fehlgeschlagen', e));
    }
    resolved = true;
  }, undefined, (err) => {
    console.error('Level-Szene: GLB nicht geladen', url, err);
  });

  const ro = new ResizeObserver(() => {
    const nw = el.clientWidth, nh = el.clientHeight;
    if (!nw || !nh) return;
    renderer.setSize(nw, nh);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
  });
  ro.observe(el);

  // --- Auswahl: Klick auf POI/Grundstück → Info-Label -----------------------
  const labelEl = document.createElement('div');
  Object.assign(labelEl.style, {
    position: 'absolute', left: '12px', bottom: '12px', zIndex: '5',
    maxWidth: '320px', padding: '12px 14px', borderRadius: '12px',
    background: 'rgba(14,22,19,0.9)', color: '#f2efe6',
    font: '0.85rem/1.5 system-ui, sans-serif', display: 'none',
    backdropFilter: 'blur(6px)', pointerEvents: 'none',
  });
  el.style.position = el.style.position || 'relative';
  el.appendChild(labelEl);
  function showSelection(info, x, y) {
    if (!info) { labelEl.style.display = 'none'; return; }
    labelEl.innerHTML = `<strong style="font-size:0.95rem">${info.name}</strong><br>${info.text || ''}`;
    labelEl.style.display = 'block';
    if (onSelect) onSelect(info, { x, y });
  }
  const raycaster = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!downAt) return;
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    downAt = null;
    if (moved > 6 || !selectable.length) return; // Orbit, kein Klick
    const rect = renderer.domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptr, camera);
    const hits = raycaster.intersectObjects(selectable, true);
    if (hits.length) {
      let o = hits[0].object;
      while (o && !o.userData.selectable) o = o.parent;
      const info = o ? o.userData.selectable : null;
      showSelection(info, e.clientX - rect.left, e.clientY - rect.top);
      // Auf den Ort zufliegen (Labels werden dadurch lesbar).
      if (info && typeof info.lat === 'number') flyToLatLng(info.lat, info.lng, { dist: info.flyDist ?? 60 });
    } else {
      showSelection(null);
    }
  });

  const t0 = performance.now();
  renderer.setAnimationLoop(() => {
    if (waterUniforms) waterUniforms.uTime.value = (performance.now() - t0) / 1000;
    if (flight) {
      const k = Math.min(1, (performance.now() - flight.t0) / flight.dur);
      const ease = k * k * (3 - 2 * k); // smoothstep
      camera.position.lerpVectors(flight.fromP, flight.toP, ease);
      controls.target.lerpVectors(flight.fromT, flight.toT, ease);
      if (k >= 1) flight = null;
    }
    controls.update();
    renderer.render(scene, camera);
  });

  const view = {
    scene,
    renderer,
    camera,
    controls,
    name,
    modelUrl: url,
    scatterCount: 0,
    selectable,
    showSelection,
    // true, sobald das GLB geladen und zentriert ist.
    isReady: () => resolved,
    // Kamera weich zu einem Lat/Lng-Punkt fliegen (dist = Kameraabstand in m).
    flyTo: (lat, lng, opts) => flyToLatLng(lat, lng, opts),
    setFogEnabled(on) { scene.fog = on ? fog : null; },
    setAutoRotate(on) { controls.autoRotate = !!on; },
    // Debug/Preview: Kamera direkt positionieren (x,y,z + optional Target).
    debugSetCamera(x, y, z, tx = 0, ty = 0, tz = 0) {
      camera.position.set(x, y, z);
      controls.target.set(tx, ty, tz);
    },
    focusOn() { /* Level hat keine Lat/Lng-Punkte; Blick wird zentriert geladen. */ },
  };

  return {
    view,
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      if (labelEl.parentNode === el) el.removeChild(labelEl);
    },
  };
}
