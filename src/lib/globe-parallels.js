// Paralleluniversum-Schicht für die Free People Globe (Chris, 2026-12-12).
//
// Drei Ebenen, die die echte Welt spiegeln — dauerhaft, auch hinter dem Nebel:
//   1) ALICE_LAYER   — gestreute Grundausstattungslandschaft (InstancedMesh/Prop-Typ)
//   2) CASTLE_MIRRORS — unser Spiegel-Schloss an jeder echten Schloss-Position
//   3) CAPITAL_SEEDS  — unser Dorf an jeder echten Hauptstadt (startet klein, wächst)
//
// Alles deterministisch (fester Seed), damit die Welt stabil bleibt. Die GLB-Modelle
// für die Alice-Props werden per swap-in nachgeladen, sobald sie generiert &
// komprimiert sind; bis dahin stehen prozedurale Platzhalter.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ALICE_LAYER, CASTLE_MIRRORS, CAPITAL_SEEDS, PORT_MIRRORS } from '../data/landmarks.js';
import { paintGlb } from './glb-colors.js';

// --- deterministischer PRNG (mulberry32) ------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fibonacci-Sphäre: N gleichmäßig verteilte Richtungen (Streuung ohne Cluster).
function fibDirections(n) {
  const out = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = ga * i;
    out.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).normalize());
  }
  return out;
}

// Quaternion, die (0,1,0) an eine Oberflächennormale ausrichtet.
const _y = new THREE.Vector3(0, 1, 0);
function upToNormal(n) {
  return new THREE.Quaternion().setFromUnitVectors(_y, n.clone().normalize());
}

// Prop-Typ → günstige Platzhalter-Geometrie + Grundfarbe.
const PROP_PROXY = {
  'mushroom_giant': { geo: 'cone',   color: 0xd94f3d, h: 1.0, r: 0.7 },
  'flower_mega':    { geo: 'icosa',  color: 0xe58fb0, h: 0.9, r: 0.7 },
  'tree_crooked':   { geo: 'cone',   color: 0x6f9a5a, h: 1.3, r: 0.5 },
  'rabbit_hole':    { geo: 'box',    color: 0x8a6a48, h: 0.5, r: 0.5 },
  'checker_path':   { geo: 'box',    color: 0xe8e2d4, h: 0.25, r: 0.6 },
  'glass_dome':     { geo: 'sphere', color: 0xbcd8e0, h: 0.8, r: 0.6, glass: true },
  'giant_clock':    { geo: 'cyl',    color: 0xd8b24a, h: 1.1, r: 0.45 },
  'teapot_land':    { geo: 'dodeca', color: 0xd8b7a0, h: 0.85, r: 0.7 },
};

function proxyGeo(kind) {
  const s = kind.r;
  const h = kind.h;
  switch (kind.geo) {
    case 'cone':   return new THREE.ConeGeometry(s, h, 7);
    case 'cyl':    return new THREE.CylinderGeometry(s * 0.7, s, h, 8);
    case 'box':    return new THREE.BoxGeometry(s * 1.4, h, s * 1.4);
    case 'sphere': return new THREE.SphereGeometry(s, 10, 8);
    case 'icosa':  return new THREE.IcosahedronGeometry(s, 0);
    case 'dodeca': return new THREE.DodecahedronGeometry(s, 0);
    default:       return new THREE.BoxGeometry(s, h, s);
  }
}

// Gewichtet zufälligen Prop-Typ wählen (deterministisch via rng).
function pickProp(rng) {
  const props = ALICE_LAYER.props;
  const totalW = props.reduce((s, p) => s + p.weight, 0);
  let x = rng() * totalW;
  for (const p of props) { x -= p.weight; if (x <= 0) return p.id; }
  return props[props.length - 1].id;
}

// Hero-GLB-Verteilung: echte Studio-Modelle an ausgewählten Stellen (Rest = Instanced-Platzhalter).
const HERO_COUNTS = {
  mushroom_giant: 6, flower_mega: 5, tree_crooked: 4, rabbit_hole: 4,
  checker_path: 4, glass_dome: 3, giant_clock: 3, teapot_land: 3,
};

export function buildParallels({ globe, scene, RADIUS, latLngToV3, BASE, skipDornbirn = { lat: 47.4137283, lng: 9.7437480 } }) {
  // MAßSTAB-FIX (Chris, 2026-12-12): Die Kugel hat Radius 100. Früher waren die
  // Strukturen so groß wie Kontinente (Schloss 6.5 Einheiten ≈ 400 km). Jetzt sind
  // sie im Real-Maßstab klein: bei Fokus-Zoom lesen sie als Gebäude/Schlösser auf
  // einer Landschaft, nicht als Staaten. Ein einziger Faktor macht alles steuerbar.
  const WORLD = 0.35;
  const group = new THREE.Group();
  scene.add(group);
  const rng = mulberry32(20261212);
  const gltf = new GLTFLoader();
  const glbCache = {};
  const disposables = [];

  // Abstand (Bogen) zu einem lat/lng in Grad.
  const distDeg = (aLat, aLng, bLat, bLng) => {
    const da = (bLat - aLat) * Math.PI / 180;
    const dl = (bLng - aLng) * Math.PI / 180;
    const la = aLat * Math.PI / 180, lb = bLat * Math.PI / 180;
    const h = Math.sin(da / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(dl / 2) ** 2;
    return 2 * Math.asin(Math.min(1, Math.sqrt(h))) * 180 / Math.PI;
  };

  // --- 1) ALICE_LAYER: gestreute Grundausstattung (InstancedMesh je Typ) ------
  const dirs = fibDirections(ALICE_LAYER.total);
  const byType = {};
  for (let i = 0; i < dirs.length; i++) {
    const d = dirs[i];
    // Richtungen → lat/lng, damit wir Dornbirn-Aussparung + Seed-Jitter sauber tun können.
    const lat = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) * 180 / Math.PI;
    const lng = Math.atan2(d.z, d.x) * 180 / Math.PI;
    if (skipDornbirn && distDeg(lat, lng, skipDornbirn.lat, skipDornbirn.lng) < 2.2) continue; // freie Zone frei lassen
    const type = pickProp(rng);
    (byType[type] = byType[type] || []).push({ lat, lng, s: 0.75 + rng() * 0.8, rot: rng() * Math.PI * 2 });
  }
  const baseAlt = 0.0008; // nah an der Oberfläche (kleine Props dürfen nicht schweben)
  for (const [type, items] of Object.entries(byType)) {
    const spec = PROP_PROXY[type];
    if (!spec || !items.length) continue;
    const geo = proxyGeo(spec);
    const mat = new THREE.MeshStandardMaterial({
      color: spec.color, roughness: 0.85, metalness: 0.05,
      transparent: !!spec.glass, opacity: spec.glass ? 0.7 : 1,
    });
    const inst = new THREE.InstancedMesh(geo, mat, items.length);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const up = new THREE.Vector3();
    items.forEach((it, idx) => {
      up.copy(latLngToV3(it.lat, it.lng, RADIUS).normalize());
      pos.copy(latLngToV3(it.lat, it.lng, RADIUS * (1 + baseAlt)));
      q.copy(upToNormal(up));
      q.premultiply(new THREE.Quaternion().setFromAxisAngle(_y, it.rot));
      scl.set(it.s * WORLD, it.s * WORLD, it.s * WORLD);
      m4.compose(pos, q, scl);
      inst.setMatrixAt(idx, m4);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.renderOrder = 2;
    group.add(inst);
    disposables.push(inst, geo, mat);
  }

  // --- 2) ALICE HERO: echte Studio-GLB-Modelle (Swap-in, geteilte Geometrie/Materialien) ---
  // Deterministisch; Aussparungen: freie Dornbirn-Zone + alle Landmark-Standorte.
  const LANDMARK_DIST = [...CASTLE_MIRRORS, ...CAPITAL_SEEDS, ...PORT_MIRRORS].map((lm) => ({ lat: lm.lat, lng: lm.lng }));
  const heroRng = mulberry32(4711);
  let heroesLoaded = 0;
  function heroSpots(n, minDistDeg) {
    const spots = [];
    let guard = 0;
    while (spots.length < n && guard++ < 800) {
      const lat = (heroRng() * 2 - 1) * 72; // Pole meiden
      const lng = (heroRng() * 2 - 1) * 180;
      if (skipDornbirn && distDeg(lat, lng, skipDornbirn.lat, skipDornbirn.lng) < 2.5) continue;
      if (spots.some((s) => distDeg(lat, lng, s.lat, s.lng) < minDistDeg)) continue;
      if (LANDMARK_DIST.some((lm) => distDeg(lat, lng, lm.lat, lm.lng) < 2.0)) continue;
      spots.push({ lat, lng, s: 0.8 + heroRng() * 0.7 });
    }
    return spots;
  }
  const glbNames = new Set(ALICE_LAYER.props.map((p) => p.glb).filter(Boolean));
  for (const [type, count] of Object.entries(HERO_COUNTS)) {
    if (!glbNames.has(type)) continue;
    const glbName = type;
    const spots = heroSpots(count, 4.0);
    const key = 'alice_' + glbName;
    if (!glbCache[key]) {
      glbCache[key] = new Promise((resolve) => {
        gltf.load(BASE + 'city/' + glbName + '.glb', (g) => { paintGlb(g.scene, glbName); resolve(g.scene); }, undefined, () => resolve(null));
      });
    }
    glbCache[key].then((root) => {
      if (!root) return;
      spots.forEach((sp) => {
        const clone = root.clone(true); // eigene Instanz, geteilte Geometrie/Materialien
        const pos = latLngToV3(sp.lat, sp.lng, RADIUS).normalize();
        const holder = new THREE.Group();
        holder.position.copy(latLngToV3(sp.lat, sp.lng, RADIUS * (1 + 0.003)));
        holder.quaternion.copy(upToNormal(pos));
        holder.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(_y, heroRng() * Math.PI * 2));
        const box = new THREE.Box3().setFromObject(clone);
        const size = box.getSize(new THREE.Vector3());
        const sc = (1.8 * WORLD * sp.s) / Math.max(size.y, 0.001);
        clone.scale.setScalar(sc);
        const center = box.getCenter(new THREE.Vector3());
        clone.position.set(-center.x * sc, -box.min.y * sc, -center.z * sc);
        holder.add(clone);
        group.add(holder);
        heroesLoaded += 1;
      });
    });
  }

  // --- 3) CASTLE_MIRRORS: unser Schloss an jeder echten Schloss-Position ------
  function placeGlb(url, lat, lng, targetH, fallback) {
    const pos = latLngToV3(lat, lng, RADIUS).clone().normalize();
    const upv = pos;
    const holder = new THREE.Group();
    holder.position.copy(latLngToV3(lat, lng, RADIUS * (1 + 0.002)));
    holder.quaternion.copy(upToNormal(upv));
    group.add(holder);
    disposables.push(holder);
    const fallbackMesh = fallback();
    if (fallbackMesh) { holder.add(fallbackMesh); disposables.push(fallbackMesh); }
    if (!url) return;
    if (!glbCache[url]) {
      glbCache[url] = new Promise((resolve) => {
        gltf.load(BASE + 'city/' + url + '.glb', (g) => { paintGlb(g.scene, url); resolve(g.scene); }, undefined, () => resolve(null));
      });
    }
    glbCache[url].then((root) => {
      if (!root) return;
      if (fallbackMesh) holder.remove(fallbackMesh);
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const sc = targetH / Math.max(size.y, 0.001);
      root.scale.setScalar(sc);
      // Zentrieren auf den Füßen (Box-Boden auf y=0).
      const center = box.getCenter(new THREE.Vector3());
      root.position.set(-center.x * sc, -box.min.y * sc, -center.z * sc);
      holder.add(root);
    });
  }
  for (const c of CASTLE_MIRRORS) {
    placeGlb(c.ourGlb, c.lat, c.lng, 2.4 * WORLD, () => {
      // Mini-Fantasie-Schloss (Chris 2026-12-13: keine Real-Kopie — eigene Form,
      // farbig statt grauer Zapfen).
      const g = new THREE.Group();
      const stone = new THREE.MeshStandardMaterial({ color: 0xefe6d4, roughness: 0.8 });
      const roofA = new THREE.MeshStandardMaterial({ color: 0x7a9a5a, roughness: 0.8 });
      const roofB = new THREE.MeshStandardMaterial({ color: 0xc47a8a, roughness: 0.8 });
      const keep = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.5), stone);
      keep.position.y = 0.45; g.add(keep);
      const kroof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.5, 4), roofA);
      kroof.position.y = 1.12; kroof.rotation.y = Math.PI / 4; g.add(kroof);
      for (const [dx, dz, i] of [[-0.36, -0.36, 0], [0.36, -0.36, 1], [-0.36, 0.36, 2], [0.36, 0.36, 3]]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.15, 6), stone);
        t.position.set(dx, 0.575, dz); g.add(t);
        const r1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 6), i % 2 ? roofB : roofA);
        r1.position.set(dx, 1.32, dz); g.add(r1);
      }
      return g;
    });
  }

  // --- 3.5) PORT_MIRRORS: unser Hafen an jeder echten Hafen-Position --------
  // (Chris, 2026-12-14: Kategorie fehlte komplett — Genua & Co. waren leer.)
  // Prozedurales Low-Poly-Hafenmodell: Kai + 2 Kräne + Container-Stacks.
  function makePort() {
    const g = new THREE.Group();
    const deck = new THREE.MeshStandardMaterial({ color: 0x8a97a8, roughness: 0.9 });
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xd88a3a, roughness: 0.8 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x6a7a8a, roughness: 0.8 });
    const contMats = [0xc45a4a, 0x4a7fb5, 0x5a9a5a, 0xd8b24a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 1.1), deck);
    pier.position.y = 0.08; g.add(pier);
    for (const cx of [-0.4, 0.4]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.14), steel);
      base.position.set(cx, 0.41, -0.3); g.add(base);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), craneMat);
      arm.position.set(cx, 0.62, -0.1); arm.rotation.y = 0.5; g.add(arm);
    }
    [[-0.5, 0.15, 1], [-0.1, 0.2, 2], [0.35, 0.12, 1]].forEach(([px, pz, n], pi) => {
      for (let i = 0; i < n; i++) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.4), contMats[(pi + i) % 4]);
        c.position.set(px, 0.16 + i * 0.13, pz);
        c.rotation.y = (i % 2) * 0.12;
        g.add(c);
      }
    });
    return g;
  }
  for (const p of PORT_MIRRORS) {
    const pos = latLngToV3(p.lat, p.lng, RADIUS).normalize();
    const holder = new THREE.Group();
    holder.position.copy(latLngToV3(p.lat, p.lng, RADIUS * (1 + 0.002)));
    holder.quaternion.copy(upToNormal(pos));
    holder.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(_y, rng() * Math.PI * 2));
    const port = makePort();
    port.scale.setScalar(2.2 * WORLD);
    holder.add(port);
    group.add(holder);
    disposables.push(holder);
  }

  // --- 4) CAPITAL_SEEDS: unser Dorf an jeder echten Hauptstadt ----------------
  // Kleines prozedurales Dorf (einige Häuser + Free People Home) + Marker.
  const villageGroup = new THREE.Group();
  group.add(villageGroup);
  const houseGeo = new THREE.BoxGeometry(0.9, 0.8, 0.9);
  const roofGeo = new THREE.ConeGeometry(0.8, 0.7, 4);
  const houseMat = new THREE.MeshStandardMaterial({ color: 0xc9b18a, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb5654f, roughness: 0.85 });
  const homeMat = new THREE.MeshStandardMaterial({ color: 0x4a7fb5, roughness: 0.8, emissive: 0x1a3a5a, emissiveIntensity: 0.4 });
  disposables.push(houseGeo, roofGeo, houseMat, roofMat, homeMat);

  function buildVillage(seed) {
    const g = new THREE.Group();
    const rng2 = mulberry32(seed.lat * 1000 + seed.lng * 7 + 13);
    // Free People Home (größer, blau, mittig).
    const home = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), homeMat);
    home.position.y = 0.8;
    g.add(home);
    const hroof = new THREE.Mesh(roofGeo, roofMat);
    hroof.scale.set(1.4, 1, 1.4); hroof.position.y = 1.9;
    g.add(hroof);
    // 3–5 kleine Häuser im Kreis (stage 'dorf' = klein, wächst in Phase B).
    const n = 3 + Math.floor(rng2() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng2();
      const r = 1.6 + rng2() * 0.8;
      const h = new THREE.Mesh(houseGeo, houseMat);
      h.position.set(Math.cos(a) * r, 0.4, Math.sin(a) * r);
      h.rotation.y = rng2() * Math.PI;
      g.add(h);
      const rf = new THREE.Mesh(roofGeo, roofMat);
      rf.scale.setScalar(0.6); rf.position.set(h.position.x, 1.0, h.position.z);
      g.add(rf);
    }
    return g;
  }
  const villageMarker = [];
  for (const v of CAPITAL_SEEDS) {
    const pos = latLngToV3(v.lat, v.lng, RADIUS).normalize();
    const holder = new THREE.Group();
    holder.position.copy(latLngToV3(v.lat, v.lng, RADIUS * (1 + 0.002)));
    holder.quaternion.copy(upToNormal(pos));
    const village = buildVillage(v);
    village.scale.setScalar(WORLD); // Dorf im Real-Maßstab (nicht kontinental)
    holder.add(village);
    group.add(holder);
    villageMarker.push({ lat: v.lat, lng: v.lng, name: v.ourName, color: '#bfe0ff' });
  }
  // Hafen-Labels (eigene Farbe, damit Häfen im Studio auffindbar bleiben).
  for (const p of PORT_MIRRORS) {
    villageMarker.push({ lat: p.lat, lng: p.lng, name: p.ourName, color: '#ffd9a0' });
  }

  // --- Rückgabe: Handle mit Handle für Marker-Labels + Dispose ----------------
  function addVillageMarkers() {
    if (typeof globe.labelsData !== 'function') return;
    globe
      .labelsData(villageMarker)
      .labelLat((d) => d.lat)
      .labelLng((d) => d.lng)
      .labelText((d) => d.name)
      .labelColor((d) => d.color || '#bfe0ff')
      .labelSize(1.05)
      .labelAltitude(0.012)
      .labelIncludeDot(true);
  }
  addVillageMarkers();

  return {
    group,
    aliceCount: ALICE_LAYER.total,
    heroes: () => heroesLoaded,
    castles: CASTLE_MIRRORS.length,
    ports: PORT_MIRRORS.length,
    villages: CAPITAL_SEEDS.length,
    dispose() {
      scene.remove(group);
      disposables.forEach((d) => { d.dispose && d.dispose(); });
    },
  };
}
