// Dornbirn-Welt — die echte Landschaft "vor der Türe" (Chris, 2026-12-12 Nacht).
//
// Echtes Höhenraster (Open-Meteo, public/globe/terrain-dornbirn.json) wird zu
// echter 3D-Geometrie über dem Dornbirn-Tal: Berge stehen, Tal fällt, die
// Dornbirner Ache fließt im Bett, die Brücke steht an der echten Flussstelle. Dazu die erste
// Grundausstattung — alles farbig, low-poly, Alice-Stil ("besser als Realität"):
//   • Weg ins Tal (Landwirtschaft → Marktplatz)
//   • Haus/Hauptsitz (Watzenegg 10), Landwirtschaft mit Feldern
//   • Brennerei, Ladengeschäft, Baumeister Jenny, Karg.design — leicht verteilt
//   • Bäume, Wiesen, Wege-Spuren zu jedem Gebäude (automatisch)
//
// Vertikale Exagération (EXAG) + Rand-Ausblenden, damit das Patch weich in die
// glatte Globekugel übergeht. Deterministisch (Seed).

import * as THREE from 'three';

const EXAG = 45;               // Vertikal-Überhöhung (Spiel-Logik, "besser als Realität"); 2026-12-13: von 22 erhöht, damit Hügel auch im Mittel-Zoom lesbar sind
const M2U = 100 / 6371000;     // 1 m in Globe-Units (RADIUS=100 ↔ 6371 km)
const SEED = 20261212;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Reale Anker (Chris, Google Earth / OSM, verifiziert 2026-12-14) ---
const HAUS = { lat: 47.411872, lng: 9.766006, label: 'Hauptsitz' };
const FARM = { lat: 47.407761, lng: 9.756769, label: 'Landwirtschaft' };
const KERN = { lat: 47.4137283, lng: 9.7437480, label: 'Marktplatz' }; // Marktplatz Dornbirn (Nominatim/OSM)
// Dornbirner Ache durch die Stadt (echte OSM-Geometrie, level-dornbirn/rivers.json):
// Nord-West-Ende Richtung Lech-Konfluenz → durch die Stadt → Süden (Ache-Dock Süd).
const ACHE = [
  [47.4633, 9.6817], [47.4494, 9.6978], [47.4496, 9.7118], [47.4474, 9.7162],
  [47.4445, 9.7145], [47.4420, 9.7182], [47.4395, 9.7192], [47.4385, 9.7239],
  [47.4325, 9.7228], [47.4258, 9.7220], [47.4204, 9.7232],
];
const BRIDGE = ACHE[5];   // Ache-Brücke nördlich der Altstadt (Tangente aus Index 3 & 7)
// Weg ins Tal: Landwirtschaft → Abstieg → Marktplatz.
const TALE_WEG = [
  [47.407761, 9.756769], [47.4105, 9.7510], [47.4125, 9.7470],
  [47.4137283, 9.7437480],
];

export async function buildDornbirnWorld({ scene, RADIUS, latLngToV3, BASE }) {
  const res = await fetch(BASE + 'globe/terrain-dornbirn.json');
  if (!res.ok) throw new Error('terrain-dornbirn.json -> ' + res.status);
  const T = await res.json();
  const N = T.n, grid = T.grid;
  const { lat_min: latA, lat_max: latB, lng_min: lngA, lng_max: lngB } = T;
  const BASE_ELEV = T.elevation_min;

  const rand = mulberry32(SEED);
  const group = new THREE.Group();
  const disposables = [];
  const track = (o) => { if (o && o.dispose) disposables.push(o); return o; };

  const jOf = (lat) => Math.min(N - 1, Math.max(0, Math.floor((lat - latA) / (latB - latA) * (N - 1))));
  const iOf = (lng) => Math.min(N - 1, Math.max(0, Math.floor((lng - lngA) / (lngB - lngA) * (N - 1))));

  // Höhe (Units) an lat/lng — bilinear, null außerhalb (mit 2-Cell-Marge).
  function elevU(lat, lng) {
    const m = 2 / (N - 1);
    if (lat < latA - m || lat > latB + m || lng < lngA - m || lng > lngB + m) return null;
    const jf = (lat - latA) / (latB - latA) * (N - 1);
    const if_ = (lng - lngA) / (lngB - lngA) * (N - 1);
    const j0 = Math.max(0, Math.min(N - 2, Math.floor(jf)));
    const i0 = Math.max(0, Math.min(N - 2, Math.floor(if_)));
    const tj = Math.max(0, Math.min(1, jf - j0));
    const ti = Math.max(0, Math.min(1, if_ - i0));
    const g = (j, i) => grid[j * N + i];
    const h = (g(j0, i0) * (1 - ti) + g(j0, i0 + 1) * ti) * (1 - tj)
            + (g(j0 + 1, i0) * (1 - ti) + g(j0 + 1, i0 + 1) * ti) * tj;
    return (h - BASE_ELEV) * M2U * EXAG;
  }
  // Rand-Ausblendung: Höhe geht an den Box-Rändern weich auf 0 (verschmilzt mit der Kugel).
  // Pro Richtung eigene Marge — die Box ist 0.11° (Lat) × 0.26° (Lng); eine gemeinsame
  // Marge hätte die Hälfte des Reliefs weggefadet.
  function edgeFade(lat, lng) {
    const mLat = 0.020, mLng = 0.035;
    const fx = THREE.MathUtils.smoothstep(lng, lngA, lngA + mLng) * (1 - THREE.MathUtils.smoothstep(lng, lngB - mLng, lngB));
    const fy = THREE.MathUtils.smoothstep(lat, latA, latA + mLat) * (1 - THREE.MathUtils.smoothstep(lat, latB - mLat, latB));
    return Math.max(0, Math.min(1, fx * fy));
  }
  function heightAt(lat, lng) {
    const h = elevU(lat, lng);
    return h == null ? 0 : h * edgeFade(lat, lng);
  }
  function heightAtDir(dir) {
    const lat = 90 - Math.acos(THREE.MathUtils.clamp(dir.y, -1, 1)) * 180 / Math.PI;
    const lng = 90 - Math.atan2(dir.z, dir.x) * 180 / Math.PI;
    return heightAt(lat, lng);
  }

  // --- Höhenfläche (Vertex-Farben nach Höhe, Alice-Pastell) ---
  // Farbbänder auf den ECHTEN Höhenbereich kalibriert (ELEV_MIN..ELEV_MAX aus JSON),
  // nicht auf eine fixe /300 — sonst wird der Talboden blau und die Berge zu früh weiß.
  const ELEV_MIN = T.elevation_min, ELEV_SPAN = Math.max(1, T.elevation_max - T.elevation_min);
  const verts = [], cols = [], idx = [];
  const cBed = new THREE.Color(0x4d9960),   // Flussbett (unter ~430m): sattes Grün
        cMeadow = new THREE.Color(0xa5e06b), // Talboden / Wiesen / Stadt: helles Lime
        cLow = new THREE.Color(0x6cc76a),    // Hügel
        cForest = new THREE.Color(0x35935b), // Wald (satt, nicht braun)
        cRock = new THREE.Color(0xbfae8c),   // Fels (warmer Sandstein)
        cPeak = new THREE.Color(0xf4f4ee);   // Gipfel (Schnee hell)
  const lerpBands = (rel) => {
    if (rel < 0.030) return cBed.clone().lerp(cMeadow, rel / 0.030);          // 396–429m
    if (rel < 0.160) return cMeadow.clone().lerp(cLow, (rel - 0.030) / 0.130); // 429–573m
    if (rel < 0.460) return cLow.clone().lerp(cForest, (rel - 0.160) / 0.300); // 573–904m
    if (rel < 0.780) return cForest.clone().lerp(cRock, (rel - 0.460) / 0.320);// 904–1259m
    return cRock.clone().lerp(cPeak, (rel - 0.780) / 0.220);                   // 1259–1498m
  };
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const lat = latA + (latB - latA) * j / (N - 1);
      const lng = lngA + (lngB - lngA) * i / (N - 1);
      const h = heightAt(lat, lng);
      const p = latLngToV3(lat, lng, RADIUS + h);
      verts.push(p.x, p.y, p.z);
      const rel = Math.max(0, Math.min(1.15, (grid[j * N + i] - ELEV_MIN) / ELEV_SPAN));
      let c = lerpBands(rel);
      // leichte Pastell-Varianz (deterministisch)
      const v = 0.94 + rand() * 0.12;
      cols.push(c.r * v, c.g * v, c.b * v);
    }
  }
  for (let j = 0; j < N - 1; j++) {
    for (let i = 0; i < N - 1; i++) {
      const a = j * N + i, b = a + 1, c2 = a + N, d = c2 + 1;
      // Winding: Normen zeigen NACH AUSSEN (von der Kugel weg) —
      // a oben links, c2 unten links; a→b→c2 ist im lat/lng-Grid gegen den Uhrzeigersinn
      // gesehen von außen.
      idx.push(a, b, c2, b, d, c2);
    }
  }
  const terrainGeo = track(new THREE.BufferGeometry());
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  terrainGeo.setIndex(idx);
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, track(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide,
  })));
  terrain.renderOrder = 2;
  group.add(terrain);

  // --- Helfer: gekantetes Haus ---
  function prismGeo(w, h, d) {
    // Giebel-Prisma (Dach): Basis w×d, Firsthöhe h.
    const g = new THREE.BufferGeometry();
    const hw = w / 2, hd = d / 2;
    const v = [
      -hw, 0, -hd, hw, 0, -hd, 0, h, -hd,   // hinten
      -hw, 0, hd, hw, 0, hd, 0, h, hd,      // vorne
      -hw, 0, -hd, -hw, 0, hd, 0, h, hd, 0, h, -hd,  // links
      hw, 0, -hd, hw, 0, hd, 0, h, hd, 0, h, -hd,    // rechts
      -hw, 0, -hd, hw, 0, -hd, hw, 0, hd, -hw, 0, hd, // unten
    ];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex([0, 1, 2, 3, 4, 5, 6, 8, 7, 6, 7, 9, 10, 11, 12, 10, 12, 13]);
    g.computeVertexNormals();
    return g;
  }
  function house(w, d, wh, rh, wallColor, roofColor, opts = {}) {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(w, wh, d)),
      track(new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 })));
    wall.position.y = wh / 2;
    const roof = new THREE.Mesh(track(prismGeo(w * 1.15, rh, d * 1.15)),
      track(new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.7 })));
    roof.position.y = wh;
    g.add(wall, roof);
    if (opts.chimney) {
      const ch = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.14, rh * 1.2, w * 0.14)),
        track(new THREE.MeshStandardMaterial({ color: 0x8a8a80, roughness: 0.9 })));
      ch.position.set(w * 0.3, wh + rh * 0.55, 0);
      g.add(ch);
    }
    if (opts.flag) {
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(w * 0.03, w * 0.03, wh * 1.6, 6)),
        track(new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.5 })));
      pole.position.set(-w * 0.3, wh * 1.3, -d * 0.3);
      const flag = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.5, w * 0.3, w * 0.02)),
        track(new THREE.MeshStandardMaterial({ color: 0x3fae6a, roughness: 0.6 })));
      flag.position.set(-w * 0.3 + w * 0.25, wh * 1.6, -d * 0.3);
      g.add(pole, flag);
    }
    return g;
  }
  function placeAt(obj, lat, lng, yOff = 0.0015) {
    const h = heightAt(lat, lng);
    const dir = latLngToV3(lat, lng, 1).normalize();
    obj.position.copy(dir).multiplyScalar(RADIUS + h + yOff);
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }

  // --- Dornbirner Ache (Fluss in der Stadt, folgt der Terrain-Höhe) ---
  const acchePts = ACHE.map(([lat, lng]) => {
    const dir = latLngToV3(lat, lng, 1).normalize();
    return dir.multiplyScalar(RADIUS + heightAt(lat, lng) + 0.002);
  });
  const accheCurve = new THREE.CatmullRomCurve3(acchePts, false, 'centripetal', 0.5);
  const acche = new THREE.Mesh(track(new THREE.TubeGeometry(accheCurve, 96, 0.014, 6, false)),
    track(new THREE.MeshStandardMaterial({ color: 0x4f8fd4, transparent: true, opacity: 0.85, roughness: 0.3 })));
  acche.renderOrder = 4;
  group.add(acche);

  // --- Brücke an der Ache-Brücke (längs zur Brücke = quer zum Fluss) ---
  {
    const dir = latLngToV3(BRIDGE[0], BRIDGE[1], 1).normalize();
    // Fluss-Tangente: zwei Punkte links/rechts der Brücke auf der Ache.
    const pa = latLngToV3(ACHE[3][0], ACHE[3][1], 1).normalize();
    const pb = latLngToV3(ACHE[7][0], ACHE[7][1], 1).normalize();
    const tang = pb.clone().sub(pa).sub(dir.clone().multiplyScalar(pb.clone().sub(pa).dot(dir))).normalize();
    const across = new THREE.Vector3().crossVectors(dir, tang).normalize(); // quer zum Fluss
    const side = new THREE.Vector3().crossVectors(across, dir).normalize();
    const m = new THREE.Matrix4().makeBasis(across, dir, side); // Box-Längsachse (X) = across
    const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.030, 0.006, 0.012)),
      track(new THREE.MeshStandardMaterial({ color: 0xb0895a, roughness: 0.7 })));
    bridge.position.copy(dir).multiplyScalar(RADIUS + heightAt(BRIDGE[0], BRIDGE[1]) + 0.010);
    bridge.quaternion.setFromRotationMatrix(m);
    group.add(bridge);
  }

  // --- Weg ins Tal ---
  const pathPts = TALE_WEG.map(([lat, lng]) => {
    const dir = latLngToV3(lat, lng, 1).normalize();
    const h = heightAt(lat, lng);
    return dir.multiplyScalar(RADIUS + h + 0.004);
  });
  const pathCurve = new THREE.CatmullRomCurve3(pathPts, false, 'centripetal', 0.5);
  const path = new THREE.Mesh(track(new THREE.TubeGeometry(pathCurve, 96, 0.007, 5, false)),
    track(new THREE.MeshStandardMaterial({ color: 0xe0d0a8, roughness: 0.9 })));
  path.renderOrder = 3;
  group.add(path);

  // --- Grundausstattung: Gebäude (alle farbig, Alice-Überhöhung) ---
  const S = 0.012; // Haus-Skala (Einheit ≈ Meter)
  function addBuilding(builder, lat, lng, opts = {}) {
    const b = builder();
    if (opts.scale) b.scale.multiplyScalar(opts.scale);
    placeAt(b, lat, lng, opts.yOff ?? 0.002);
    // Mark as clickable for the click‑to‑fly feature (Phase C)
    b.userData = { clickable: true, type: opts.type || 'building' };
    group.add(b);
    return b;
  }
  // 1) Hauptsitz (Watzenegg 10) — "cooler Hauptsitz, der dazu passt": turmförmig, Pastell.
  const mainBuilding = addBuilding(() => {
    const g = house(0.9 * S, 0.7 * S, 2.4 * S, 1.2 * S, 0xf6f1e7, 0xd46a7e, { flag: true, chimney: true });
    const tower = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28 * S, 0.34 * S, 4.6 * S, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0xf6f1e7, roughness: 0.85 })));
    tower.position.set(0.55 * S, 2.3 * S, -0.2 * S);
    const tRooft = new THREE.Mesh(track(prismGeo(0.5 * S, 1.6 * S, 0.5 * S)),
      track(new THREE.MeshStandardMaterial({ color: 0x6a8fd4, roughness: 0.7 })));
    tRooft.position.set(0.55 * S, 4.6 * S, -0.2 * S);
    tRooft.rotation.y = Math.PI / 4;
    g.add(tower, tRooft);
    return g;
  }, HAUS.lat, HAUS.lng, { scale: 1.35 });

  // Echter Tripo-Modell (Hauptsitz) — komprimiertes GLB (512px-Textur, ~330 KB) ersetzt
  // das prozedurale Haus. Lädt asynchron, damit die Seite sofort responsiv bleibt;
  // bei Fehler bleibt das prozedurale Haus stehen.
  (async () => {
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(BASE + 'globe/assets-q/haus.glb');
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const m = new THREE.Group();
      gltf.scene.position.sub(center); // Modell auf Ursprung zentrieren
      m.add(gltf.scene);
      // ≈ 11 m hoch in Diorama-Skala (S = 0.012 Units/m × 1.35)
      m.scale.setScalar(0.13 / Math.max(size.x, size.y, size.z));
      gltf.scene.traverse((o) => { if (o.isMesh) { o.userData.clickable = true; o.userData.type = 'building'; } });
      placeAt(m, HAUS.lat, HAUS.lng, 0.002);
      group.add(m);
      group.remove(mainBuilding);
      mainBuilding.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => mm.dispose());
      });
    } catch (e) { console.warn('haus.glb (Tripo):', e.message); }
  })();

  // 2) Landwirtschaft: Stall + Wohnhaus + Felder.
  addBuilding(() => {
    const g = new THREE.Group();
    const barn = house(1.6 * S, 1.0 * S, 1.6 * S, 1.0 * S, 0xb04a3a, 0xe8e0d0, { chimney: false });
    const fh = house(0.8 * S, 0.7 * S, 1.4 * S, 0.9 * S, 0xf1ead8, 0x7a5a4a);
    fh.position.x = -1.4 * S;
    g.add(barn, fh);
    return g;
  }, FARM.lat, FARM.lng, { scale: 1.1 });
  // Felder (flache, farbig abgesetzte Platten um den Hof)
  const FIELDS = [
    [47.4068, 9.7545, 0xd9b84a, 0.14], [47.4062, 9.7590, 0x6aa84f, 0.12],
    [47.4075, 9.7612, 0xc47a3a, 0.10], [47.4082, 9.7530, 0x8fbf5a, 0.11],
  ];
  for (const [lat, lng, color, w] of FIELDS) {
    const f = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.002, w * 0.8)),
      track(new THREE.MeshStandardMaterial({ color, roughness: 1 })));
    placeAt(f, lat, lng, 0.0025);
    group.add(f);
  }

  // 3) Stadtzentrum (Marktplatz/Oberdorf, echte Positionen): Brennerei, Ladengeschäft, Baumeister Jenny, Karg.design.
  addBuilding(() => house(1.4 * S, 1.1 * S, 2.2 * S, 1.1 * S, 0xe8dcc8, 0x8a5a3a, { chimney: true }), 47.4150, 9.7470, { scale: 1.0 });   // Brennerei (Kamin!)
  addBuilding(() => house(1.0 * S, 0.8 * S, 1.8 * S, 0.8 * S, 0xf4f0e6, 0x4f8fd4), 47.4128, 9.7468, { scale: 0.95 });                    // Ladengeschäft
  addBuilding(() => house(1.1 * S, 0.9 * S, 2.0 * S, 1.0 * S, 0xe6e0d2, 0xd4a44a, { flag: true }), 47.4162, 9.7448, { scale: 0.9 });     // Baumeister Jenny
  addBuilding(() => house(0.9 * S, 0.8 * S, 1.7 * S, 0.9 * S, 0xd8e4f4, 0xd46a7e), 47.4138, 9.7492, { scale: 0.85 });                    // Karg.design

  // --- Wege-Spuren: automatisch von jedem Gebäude zum nächstgelegenen Hauptweg ---
  function spurTo(lat, lng) {
    // Nächsten Punkt auf dem Hauptweg suchen (Pfad-Wegepunkte).
    let best = null, bd = 1e9;
    for (const [wlat, wlng] of TALE_WEG) {
      const d = (wlat - lat) ** 2 + (wlng - lng) ** 2;
      if (d < bd) { bd = d; best = [wlat, wlng]; }
    }
    const a = latLngToV3(lat, lng, 1).normalize().multiplyScalar(RADIUS + heightAt(lat, lng) + 0.003);
    const b = latLngToV3(best[0], best[1], 1).normalize().multiplyScalar(RADIUS + heightAt(best[0], best[1]) + 0.003);
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar((a.length() + b.length()) / 2);
    const sp = new THREE.Mesh(track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 12, 0.0035, 4, false)),
      track(new THREE.MeshStandardMaterial({ color: 0xd0c098, roughness: 0.95 })));
    sp.renderOrder = 3;
    group.add(sp);
  }
  spurTo(HAUS.lat, HAUS.lng);
  spurTo(47.4150, 9.7470); spurTo(47.4128, 9.7468); spurTo(47.4162, 9.7448); spurTo(47.4138, 9.7492);

  // --- Bäume (Instanced: Stamm + Krone) ---
  const TREE_COUNT = 140;
  const trunkGeo = track(new THREE.CylinderGeometry(0.004, 0.006, 0.03, 5));
  const crownGeo = track(new THREE.IcosahedronGeometry(0.022, 0));
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.9 }));
  const crownMat = track(new THREE.MeshStandardMaterial({ roughness: 0.9 }));
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, TREE_COUNT);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, TREE_COUNT);
  trunks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let placed = 0, guard = 0;
  const clearZones = [HAUS, FARM, KERN, { lat: 47.4150, lng: 9.7470 }, { lat: 47.4128, lng: 9.7468 }, { lat: 47.4162, lng: 9.7448 }, { lat: 47.4138, lng: 9.7492 }];
  while (placed < TREE_COUNT && guard++ < 4000) {
    const lat = latA + rand() * (latB - latA);
    const lng = lngA + rand() * (lngB - lngA);
    const h = heightAt(lat, lng);
    const rel = Math.max(0, (grid[jOf(lat) * N + iOf(lng)] - ELEV_MIN) / ELEV_SPAN);
    if (rel < 0.04) continue;                              // keine Bäume im Flussbett/Wasser
    if (clearZones.some(z => (z.lat - lat) ** 2 + (z.lng - lng) ** 2 < 0.006 ** 2)) continue;
    // nicht auf dem Hauptweg
    if (TALE_WEG.some(([wlat, wlng]) => (wlat - lat) ** 2 + (wlng - lng) ** 2 < 0.008 ** 2)) continue;
    const dir = latLngToV3(lat, lng, 1).normalize();
    const s = 0.7 + rand() * 0.9;
    q.setFromUnitVectors(up, dir);
    sc.setScalar(s);
    m4.compose(dir.clone().multiplyScalar(RADIUS + h + 0.015 * s), q, sc);
    trunks.setMatrixAt(placed, m4);
    m4.compose(dir.clone().multiplyScalar(RADIUS + h + 0.032 * s), q, sc);
    crowns.setMatrixAt(placed, m4);
    crowns.setColorAt(placed, new THREE.Color().setHSL(0.28 + rand() * 0.08, 0.55, 0.40 + rand() * 0.15));
    placed++;
  }
  trunks.count = placed; crowns.count = placed;
  group.add(trunks, crowns);

  scene.add(group);

  function dispose() {
    scene.remove(group);
    disposables.forEach(d => d.dispose());
  }
  return { group, dispose, heightAtDir, heightAt, RADIUS, SEED };
}
