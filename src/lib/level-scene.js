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

// Asset-Prototyp: GLB laden, auf Zielhöhe skalieren, Bodentop-Offset,
// damit ein clone bei position=(x, terrainY, z) exakt auf dem Boden steht.
async function makePrototype(loader, url, targetH) {
  const gltf = await loadGLB(loader, url);
  const model = gltf.scene;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const s = targetH / Math.max(size.y, 1e-6);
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

  const root = new THREE.Group();
  scene.add(root);
  const loader = new GLTFLoader();

  // --- Asset-Scattering (echtes Höhenraster, deterministisch) ---
  async function scatterAssets() {
    if (!scatter) return 0;
    const res = await fetch(scatter.gridUrl);
    if (!res.ok) throw new Error('Höhenraster -> ' + res.status);
    const G = await res.json();

    let eMin = Infinity, eMax = -Infinity;
    for (const row of G.rows) for (const v of row) { if (v < eMin) eMin = v; if (v > eMax) eMax = v; }
    const span = eMax - eMin;
    const n = G.n;
    // Bilinear, exakt wie das Blender-Skript (rows[v][u], v=Lat-Index, u=Lng-Index).
    function elevAt(lat, lng) {
      const fu = (lng - G.lng0) / (G.lng1 - G.lng0) * n;
      const fv = (lat - G.lat0) / (G.lat1 - G.lat0) * n;
      const u0 = Math.max(0, Math.min(n - 1, Math.floor(fu)));
      const v0 = Math.max(0, Math.min(n - 1, Math.floor(fv)));
      const u1 = Math.min(n - 1, u0 + 1), v1 = Math.min(n - 1, v0 + 1);
      const a = fu - u0, b = fv - v0;
      const r0 = G.rows[v0], r1 = G.rows[v1];
      return (r0[u0] * (1 - a) + r0[u1] * a) * (1 - b) + (r1[u0] * (1 - a) + r1[u1] * a) * b;
    }
    const midLat = (G.lat0 + G.lat1) / 2;
    const SIZE_X = (G.lng1 - G.lng0) * 111 * Math.cos((midLat * Math.PI) / 180);
    const SIZE_Y = (G.lat1 - G.lat0) * 111;
    const SC = scatter.scale ?? 0.005;
    // Lat/Lng → lokale Level-Koordinaten (Blender-Zup → glTF-Yup).
    const toLocal = (lat, lng, elev) => ({
      x: -SIZE_X / 2 + ((lng - G.lng0) / (G.lng1 - G.lng0)) * SIZE_X,
      z: SIZE_Y / 2 - ((lat - G.lat0) / (G.lat1 - G.lat0)) * SIZE_Y,
      y: (elev - eMin) * SC,
    });

    const rand = mulberry32(scatter.seed ?? 20261213);
    const water = scatter.waterM ?? 585;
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
        o.material.needsUpdate = true; // Shader muss neu kompiliert werden
      }
      // Wasser: auf das konfigurierte Niveau (scatter.waterM) anheben/senken.
      // Export liegt auf waterExportM (585 m); Placement nutzt dasselbe waterM.
      if (scatter && o.name && o.name.includes('Wasser')) {
        const targetY = (scatter.waterM - (scatter.waterExportM ?? 585)) * (scatter.scale ?? 0.005);
        o.position.y += targetY;
      }
      // Wasser-Shader: sich fortbewegende Strömung (Farbbänder entlang des Flusslaufs).
      if (o.name && o.name.includes('Wasser')) {
        waterUniforms = {
          uTime: { value: 0 },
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
            uniform vec3 uDeep;
            uniform vec3 uShallow;
            varying vec2 vPos;
            void main() {
              vec2 p = vPos * 0.9;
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
    const center = box.getCenter(new THREE.Vector3());
    root.position.sub(center); // Modell in Koordinatenursprung

    const maxDim = Math.max(size.x, size.y, size.z);
    controls.target.set(0, 0, 0);
    camera.position.set(maxDim * 0.95, maxDim * 0.85, maxDim * 1.15);
    camera.near = Math.max(0.1, maxDim / 100);
    camera.far = maxDim * 8; // enges Near/Far-Verhältnis → saubere Tiefenauflösung (kein Terrassen-Artefakt)
    camera.updateProjectionMatrix();
    fog.near = maxDim * 2.5;
    fog.far = maxDim * 6; // innerhalb camera.far halten
    controls.minDistance = maxDim * 0.2;
    controls.maxDistance = maxDim * 4;

    // Assets streuen (nach Zentrierung, damit root-Transform stimmt).
    if (scatter) {
      scatterAssets().then((n) => { view.scatterCount = n; }).catch((e) => console.error('Level-Szene: Scattering fehlgeschlagen', e));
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

  const t0 = performance.now();
  renderer.setAnimationLoop(() => {
    if (waterUniforms) waterUniforms.uTime.value = (performance.now() - t0) / 1000;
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
    // true, sobald das GLB geladen und zentriert ist.
    isReady: () => resolved,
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
    },
  };
}
