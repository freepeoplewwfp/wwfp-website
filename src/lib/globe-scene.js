// Free People Globe — die Erde in 3D (Three.js + three-globe).
//
// Google-Earth-Feeling: Satelliten-Oberfläche (Blue Marble) + echtes Relief
// (Bump-Map für Berge & Täler), Staats- und Landesgrenzen, Flüsse, frei
// dreh- und zoombar. Alles liegt im Nebel — nur eine Gemeinde ist frei:
// Dornbirn. Ein Lichtfenster + Puls-Ring + Label markieren die Freie Stadt.
//
// Bewusst eine einzige Three-Globe-Instanz; der Nebel ist eine dünne Hülle
// direkt über der Oberfläche, damit er Terrain, Grenzen und Flüsse gemeinsam
// verdeckt. Das Fenster wird exakt mit three-globes lat/lng→Vektor-Konvention
// auf Dornbirn gesetzt (src ~Zeile 1820), damit es auf der Textur sitzt.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import ThreeGlobe from 'three-globe';
import { feature } from 'topojson-client';
import { buildParallels } from './globe-parallels.js';

// Die Freie Gemeinde (WWFP) — Zentrum des Lichtfensters.
const DORNBIRN = { lat: 47.417, lng: 9.626 };
const RADIUS = 100; // three-globe GLOBE_RADIUS (fest)
// Freischalt-Logik: nur die Pilotzone ist klar, der Rest liegt im Nebel.
// 10 km um Dornbirn (Chris, 2026-12-12) — die Leute spenden sich weiter durch.
const FREE_KM = 10;
const FREE_DEG = FREE_KM / 111; // ~0.09°
const FREE_COS = Math.cos((FREE_DEG * Math.PI) / 180);
// weiche Nebel-Fade am Rand (klein, skaliert mit der winzigen Zone)
const FOG_EDGE_LOW = FREE_COS - 0.001;
const FOG_EDGE_HIGH = FREE_COS + 0.0025;

// Exakt wie three-globe (dist/three-globe.js, latLngToVector3).
// Darnbirn-Direktion in Weltkoordinaten, damit Ring/Label/Fluss/Nebel auf der
// Satelliten-Textur landen.
function latLngToV3(lat, lng, r = RADIUS) {
  const phi = (90 - lat) * Math.PI / 180;
  const theta = (90 - lng) * Math.PI / 180;
  const s = Math.sin(phi);
  return new THREE.Vector3(r * s * Math.cos(theta), r * Math.cos(phi), r * s * Math.sin(theta));
}
const dornbirnDir = latLngToV3(DORNBIRN.lat, DORNBIRN.lng, 1).normalize();

const STR = {
  de: {
    title: 'Free People Globe',
    sub: 'Die Neue Erde — ein Paralleluniversum. Alice-Landschaft überall, unser Schloss an jedem echten Schloss, unsere Stadt an jeder echten Hauptstadt. Alles liegt im Nebel — nur eine Gemeinde ist frei.',
    hint: 'Klick: dorthin fliegen & umkreisen · Ziehen: drehen · Scrollen: zoomen',
    btnDornbirn: '⌖ Free People',
    btnReset: '⟳ Neue Erde',
    btnCity: '→ In die freie Stadt',
    loading: 'Neue Erde wird geladen …',
    dornbirnLabel: 'Free People',
    dornbirnSub: 'WWFP · Die Freie Stadt',
    legend: [
      ['dot-terrain', 'Echtes Relief (Berge & Täler)'],
      ['dot-border', 'Grenzen (Staat · Land)'],
      ['dot-river', 'Flüsse'],
      ['dot-alice', 'Alice-Landschaft (überall, auch im Nebel)'],
      ['dot-castle', 'Unser Spiegel-Schloss'],
      ['dot-village', 'Unsere freie Stadt (startet als Dorf)'],
      ['dot-fog', 'Nebel — nur die freie Zone ist offen'],
    ],
  },
  en: {
    title: 'Free People Globe',
    sub: 'The New Earth — a parallel universe. Alice landscape everywhere, our castle at every real castle, our town at every real capital. Everything lies in the fog — only one town is free.',
    hint: 'Click: fly there & orbit · Drag: rotate · Scroll: zoom',
    btnDornbirn: '⌖ Free People',
    btnReset: '⟳ New Earth',
    btnCity: '→ Enter the free town',
    loading: 'Loading the New Earth …',
    dornbirnLabel: 'Free People',
    dornbirnSub: 'WWFP · The Free Town',
    legend: [
      ['dot-terrain', 'Real relief (mountains & valleys)'],
      ['dot-border', 'Borders (state · region)'],
      ['dot-river', 'Rivers'],
      ['dot-alice', 'Alice landscape (everywhere, even in fog)'],
      ['dot-castle', 'Our mirror castle'],
      ['dot-village', 'Our free town (starts as a village)'],
      ['dot-fog', 'Fog — only the free zone is open'],
    ],
  },
};

// Einfaches prozedurales Sternenfeld als Weltraum-Hintergrund.
function makeStars() {
  const count = 1800;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.randomDirection();
    const r = 700 + Math.random() * 700;
    pos[i * 3] = v.x * r;
    pos[i * 3 + 1] = v.y * r;
    pos[i * 3 + 2] = v.z * r;
    const b = 0.4 + Math.random() * 0.6;
    const blue = Math.random() * 0.25;
    col[i * 3] = b;
    col[i * 3 + 1] = b;
    col[i * 3 + 2] = Math.min(1, b + blue);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({
    size: 1.4,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  return new THREE.Points(g, m);
}

// Nebel-Hülle: eine dünne Kugel direkt über der Oberfläche. Fragment-Farbe ist
// ein driftender Nebel; ein weiches Fenster in Richtung Dornbirn ist frei.
// uFog senkt sich, wenn man Dornbirn anfliegt („durch den Nebel brechen").
const FOG_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const FOG_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uReveal;
  uniform float uRevealCos;
  uniform float uEdgeLow;
  uniform float uEdgeHigh;
  uniform float uFog;
  uniform vec3 uFogColor;
  uniform float uTime;
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.02; a *= 0.5; }
    return s;
  }
  void main() {
    vec3 d = normalize(vDir);
    float dotR = dot(d, uReveal);
    // weiches Fenster über der freien Zone (Dornbirn/WWFP — immer klar),
    // alles daneben bleibt unter dem Nebel, weil noch nicht geöffnet.
    float clear = smoothstep(uEdgeLow, uEdgeHigh, dotR);
    float m = fbm(d * 3.5 + vec3(uTime * 0.02, uTime * 0.014, -uTime * 0.018));
    float mist = 0.55 + 0.45 * m;
    float alpha = uFog * (1.0 - clear) * mist;
    alpha = clamp(alpha, 0.0, 0.98);
    vec3 col = mix(uFogColor * 0.82, uFogColor * 1.12, m);
    gl_FragColor = vec4(col, alpha);
  }
`;

const clamp01 = (x) => THREE.MathUtils.clamp(x, 0, 1);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createGlobeScene(container, { lang = 'de' } = {}) {
  const t = (k) => STR[lang] ? STR[lang][k] : STR.de[k];

  let W = container.clientWidth || 800;
  let H = container.clientHeight || 600;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 4000);
  // Start: mittlere Ferne, so dass Dornbirn + Nebelfenster frontal zu sehen sind.
  camera.position.copy(dornbirnDir).multiplyScalar(300);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H);
  renderer.setClearColor(0x05070f, 1);
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  // Licht: so ausgerichtet, dass die Dornbirn-Seite hell ist (Berge/Täler als Relief).
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.25);
  sun.position.copy(dornbirnDir); // von Dornbirn her, Richtung Zentrum
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x42507a, 0.5));
  const fill = new THREE.DirectionalLight(0x24324d, 0.3);
  fill.position.set(-dornbirnDir.x, -dornbirnDir.y * 0.6, -dornbirnDir.z);
  scene.add(fill);

  scene.add(makeStars());

  // --- Globe (Satellit + Relief + Atmosphäre) ---
  // Assets liegen in public/ (Basis = Root). Pfad relativ zur Seite würde 404 geben
  // (z. B. /de/globe → /de/data/…), deshalb explizit mit BASE_URL voranstellen.
  const BASE = import.meta.env.BASE_URL;
  const globe = new ThreeGlobe()
    .globeImageUrl(BASE + 'globe/earth-blue-marble.jpg')
    .bumpImageUrl(BASE + 'globe/earth-topology.png')
    .showAtmosphere(true)
    .atmosphereColor('#5f9bff')
    .atmosphereAltitude(0.14)
    .globeCurvatureResolution(2)
    .polygonCapCurvatureResolution(3);
  const globeMat = globe.globeMaterial();
  globeMat.bumpScale = 1.5; // Berge & Täler deutlich als Relief
  globeMat.shininess = 8;
  scene.add(globe);

  // --- Paralleluniversum: Alice-Landschaft + Schloss-Spiegel + Dorf-Samen ---
  // Dauerhaft über der ganzen Erde, auch hinter dem Nebel (Chris, 2026-12-12).
  const parallels = buildParallels({ globe, scene, RADIUS, latLngToV3, BASE, skipDornbirn: DORNBIRN });

  // --- Nebel-Hülle ---
  const fogMat = new THREE.ShaderMaterial({
    uniforms: {
      uReveal: { value: dornbirnDir.clone() },
      uRevealCos: { value: FREE_COS }, // 10 km Pilotzone um Dornbirn
      uEdgeLow: { value: FOG_EDGE_LOW },
      uEdgeHigh: { value: FOG_EDGE_HIGH },
      uFog: { value: 1.0 },
      uFogColor: { value: new THREE.Color('#aab8c8') },
      uTime: { value: 0 },
    },
    vertexShader: FOG_VERT,
    fragmentShader: FOG_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const fogShell = new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 1.03, 96, 96), fogMat);
  fogShell.renderOrder = 5;
  scene.add(fogShell);

  // --- Flagge: Mast + weiße Flagge mit Logo (Free People), flattert über der freien Zone ---
  let flagFlutter = null;
  function buildFreeFlag() {
    const base = latLngToV3(DORNBIRN.lat, DORNBIRN.lng, RADIUS + 0.4);
    const up = dornbirnDir;
    const mastH = 9;

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, mastH, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9dee8, roughness: 0.6 }),
    );
    mast.position.copy(base).addScaledVector(up, mastH / 2);
    mast.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    globe.add(mast);

    // Flaggen-Tex: weiß, Logo in der Mitte.
    const cvs = document.createElement('canvas');
    cvs.width = 512; cvs.height = 340;
    const c2d = cvs.getContext('2d');
    c2d.fillStyle = '#ffffff'; c2d.fillRect(0, 0, cvs.width, cvs.height);
    const flagTex = new THREE.CanvasTexture(cvs);
    const logo = new Image();
    logo.onload = () => { c2d.drawImage(logo, 106, 20, 300, 300); flagTex.needsUpdate = true; };
    logo.src = BASE + 'globe/fp-logo.png';

    const outer = new THREE.Group();
    outer.position.copy(base).addScaledVector(up, mastH);
    outer.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    const flutter = new THREE.Group();
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 4.6),
      new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide }),
    );
    flag.position.set(3.6, 1.8, 0); // Hisskante am Mast,mostly über dem Mastrohr
    flutter.add(flag);
    outer.add(flutter);
    globe.add(outer);
    flagFlutter = flutter;
  }
  buildFreeFlag();

  // --- Controls (frei drehen + zoomen) ---
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.45;
  controls.zoomSpeed = 0.7;
  controls.panSpeed = 0.5;
  controls.minDistance = RADIUS + 1;
  controls.maxDistance = 900;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.18;
  controls.addEventListener('start', () => {
    controls.autoRotate = false;
    if (idleTimer) clearTimeout(idleTimer);
  });
  // Nach kurzer Ruhphase wieder anlaufen lassen (sonst bleibt die Welt für immer stehen).
  let idleTimer = null;
  controls.addEventListener('end', () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { controls.autoRotate = true; }, 5000);
  });

  // --- Kamera-Flug (mit Ziel-Punkt: Fokus-Modus kreist um einen Ort) ---
  let fly = null;
  let focusMode = false;
  function flyTo(pos, ms = 1700, targetPos = null) {
    fly = {
      from: camera.position.clone(),
      to: pos.clone(),
      fromT: controls.target.clone(),
      toT: (targetPos || controls.target).clone(),
      start: performance.now(),
      dur: ms,
    };
    controls.autoRotate = false;
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { controls.autoRotate = true; }, ms + 2500);
  }
  const earthPos = dornbirnDir.clone().multiplyScalar(300);

  // Auf einen Punkt der Oberfläche zu und um ihn kreisen (Rundgang-Modus).
  // Der Kamera-Ziel wird zum Oberfläche-Punkt → Drehen/Zoomen arbeitet AUF dem Ort.
  function focusOn(lat, lng, dist = 26, ms = 1600) {
    const dir = latLngToV3(lat, lng, 1).normalize();
    // Tangente für eine schräge 3/4-Ansicht (sonst Blick exakt senkrecht = unstabil).
    const ref = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const tan = new THREE.Vector3().crossVectors(dir, ref).normalize();
    const camDir = dir.clone().addScaledVector(tan, 0.5).normalize();
    const target = dir.clone().multiplyScalar(RADIUS);
    const camPos = camDir.multiplyScalar(RADIUS + dist);
    controls.minDistance = 6;   // nah heran an Pflanzen/Schlösser
    controls.maxDistance = 400;
    focusMode = true;           // Nebel hebt sich sanft
    flyTo(camPos, ms, target);
  }
  function resetView(ms = 1500) {
    controls.minDistance = RADIUS + 1;
    controls.maxDistance = 900;
    focusMode = false;
    flyTo(earthPos, ms, new THREE.Vector3(0, 0, 0));
  }

  // --- UI-Overlay (HUD) ---
  const overlay = document.createElement('div');
  overlay.className = 'globe-overlay';
  container.appendChild(overlay);

  const hud = document.createElement('div');
  hud.className = 'globe-hud';
  hud.innerHTML = `
    <h1>${t('title')}</h1>
    <p>${t('sub')}</p>
    <ul class="globe-legend"></ul>
    <p class="globe-hint">${t('hint')}</p>`;
  const legend = hud.querySelector('.globe-legend');
  t('legend').forEach(([cls, label]) => {
    const li = document.createElement('li');
    const dot = document.createElement('span');
    dot.className = 'dot ' + cls;
    li.appendChild(dot);
    li.appendChild(document.createTextNode(label));
    legend.appendChild(li);
  });
  overlay.appendChild(hud);

  const actions = document.createElement('div');
  actions.className = 'globe-actions';
  const mkBtn = (label, cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    return b;
  };
  const btnDornbirn = mkBtn(t('btnDornbirn'), 'globe-btn on');
  const btnReset = mkBtn(t('btnReset'), 'globe-btn');
  const btnCity = mkBtn(t('btnCity'), 'globe-btn globe-btn-city');
  actions.appendChild(btnDornbirn);
  actions.appendChild(btnReset);
  actions.appendChild(btnCity);
  overlay.appendChild(actions);

  const loading = document.createElement('div');
  loading.className = 'globe-loading';
  loading.textContent = t('loading');
  overlay.appendChild(loading);

  btnDornbirn.addEventListener('click', () => {
    focusOn(DORNBIRN.lat, DORNBIRN.lng, 30);
    btnDornbirn.classList.add('on');
    btnReset.classList.remove('on');
  });
  btnReset.addEventListener('click', () => {
    resetView();
    btnDornbirn.classList.remove('on');
    btnReset.classList.add('on');
  });
  btnCity.addEventListener('click', () => {
    // In die konkrete 3D-Stadt eintauchen (bestehende Seite).
    window.location.href = '/' + lang + '/city';
  });

  // --- Daten laden & Layer aufbauen ---
  const fetchJson = (url) => fetch(url).then((r) => {
    if (!r.ok) throw new Error(`${url} -> ${r.status}`);
    return r.json();
  });

  function setupLayers() {
    // Grenzen: Staaten (global, gold) + österreichische Bundesländer (hell, erhöht).
    // Beide in einem polygonsLayer, pro Feature per _l markiert.
    // (Daten werden async geladen, hier nur die Accessoren vorbereitet.)
  }

  async function loadData() {
    const [countriesTopo, austria, rivers] = await Promise.all([
      fetchJson(BASE + 'data/countries-50m.json'),
      fetchJson(BASE + 'data/austria-states.json'),
      fetchJson(BASE + 'data/rivers-major.json'),
    ]);

    const countries = feature(countriesTopo, countriesTopo.objects.countries).features;
    const polys = [
      ...countries.map((c) => ({ ...c, _l: 'c' })),
      ...austria.features.map((c) => ({ ...c, _l: 'a' })),
    ];

    globe
      .polygonsData(polys)
      .polygonAltitude((d) => (d._l === 'a' ? 0.0032 : 0.0016))
      .polygonSideColor((d) => (d._l === 'a' ? '#8fd8ff' : '#e6b24a'))
      .polygonCapColor((d) => (d._l === 'a' ? 'rgba(150,214,255,0.07)' : 'rgba(255,244,214,0.035)'))
      .polygonsTransitionDuration(1100);

    // Flüsse: MultiLineString auf einzelne Wege aufklappen → pathsLayer.
    const riverPaths = [];
    rivers.features.forEach((f) => {
      const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
      lines.forEach((line) => {
        riverPaths.push({ _line: line.map(([lng, lat]) => ({ lat, lng })) });
      });
    });
    globe
      .pathsData(riverPaths)
      .pathPoints((d) => d._line)
      .pathPointLat((p) => p.lat)
      .pathPointLng((p) => p.lng)
      .pathPointAlt(0.0045)
      .pathColor(() => '#4fb0ff')
      .pathResolution(2);

    // Dornbirn: pulsierender Ring + Label.
    globe
      .ringsData([{ lat: DORNBIRN.lat, lng: DORNBIRN.lng }])
      .ringLat((d) => d.lat)
      .ringLng((d) => d.lng)
      .ringColor(() => ['#7fe3ff', '#3fd0ff'])
      .ringMaxRadius(6)
      .ringPropagationSpeed(1.4)
      .ringRepeatPeriod(2200);
    globe
      .labelsData([{ lat: DORNBIRN.lat, lng: DORNBIRN.lng }])
      .labelLat((d) => d.lat)
      .labelLng((d) => d.lng)
      .labelText(() => t('dornbirnLabel'))
      .labelColor(() => '#eaf6ff')
      .labelSize(1.7)
      .labelAltitude(0.01)
      .labelIncludeDot(false);

    loading.classList.add('globe-loading-done');
    setTimeout(() => loading.remove(), 600);
  }

  loadData().catch((err) => {
    console.error('Free People Globe: Daten konnten nicht geladen werden', err);
    loading.textContent = document.documentElement.lang === 'en'
      ? 'Map data could not be loaded. Please try again.'
      : 'Kartendaten konnten nicht geladen werden. Bitte erneut versuchen.';
    loading.classList.remove('globe-loading-done');
  });

  // --- Resize ---
  const ro = new ResizeObserver(() => {
    W = container.clientWidth || W;
    H = container.clientHeight || H;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  });
  ro.observe(container);

  // --- Klick = hinfliegen: Kugel-Schnitt mathematisch + Raycast auf Strukturen ---
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downX = 0, downY = 0, downT = 0;
  // Naher Ray–Kugel(RADIUS, Zentrum 0) Schnitt → Oberflächendirektion oder null.
  function surfaceFromRay(ray) {
    const b = ray.origin.dot(ray.direction);
    const c = ray.origin.lengthSq() - RADIUS * RADIUS;
    const disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    if (t <= 0) return null;
    return ray.origin.clone().addScaledVector(ray.direction, t).normalize();
  }
  renderer.domElement.addEventListener('pointerdown', (e) => {
    downX = e.clientX; downY = e.clientY; downT = performance.now();
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (performance.now() - downT > 350) return;                    // war ein Ziehen
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    let p = null;
    const hits = raycaster.intersectObject(parallels.group, true);   // Props/Schlösser/Dörfer
    if (hits.length) p = hits[0].point.clone().normalize();
    else p = surfaceFromRay(raycaster.ray);                          // nackte Oberfläche
    if (!p) return;
    const lat = 90 - Math.acos(THREE.MathUtils.clamp(p.y, -1, 1)) * 180 / Math.PI;
    const lng = 90 - Math.atan2(p.z, p.x) * 180 / Math.PI;
    focusOn(lat, lng, 26);
    btnDornbirn.classList.remove('on');
    btnReset.classList.remove('on');
  });

  // --- Render-Loop ---
  let raf = 0;
  let disposed = false;
  const camNorm = new THREE.Vector3();
  // Nebel: senkt sich, je näher man Dornbirn ist und je frontal man blickt.
  // (Auch manuell aufrufbar für Screenshots — deterministisch aus der Kamera.)
  function updateReveal() {
    camNorm.copy(camera.position).normalize();
    const dist = camera.position.length();
    const closeness = clamp01((340 - dist) / (340 - (RADIUS + 52)));
    const facing = clamp01(camNorm.dot(dornbirnDir));
    // Im Fokus-Modus hebt sich der Nebel sanft, damit man die Landschaft sehen kann.
    const target = focusMode ? 0.22 : 1.0 - 0.28 * closeness * facing;
    fogMat.uniforms.uFog.value += (target - fogMat.uniforms.uFog.value) * 0.12;
  }
  function animate() {
    if (disposed) return;
    raf = requestAnimationFrame(animate);

    if (fly) {
      const k = clamp01((performance.now() - fly.start) / fly.dur);
      const e = easeInOut(k);
      camera.position.lerpVectors(fly.from, fly.to, e);
      controls.target.lerpVectors(fly.fromT, fly.toT, e);
      if (k >= 1) fly = null;
    }
    controls.update();

    updateReveal();
    // Flagge: sanftes Flattern um den Mast.
    if (flagFlutter) flagFlutter.rotation.y = Math.sin(performance.now() * 0.0016) * 0.22;
    fogMat.uniforms.uTime.value = performance.now() * 0.001;

    renderer.render(scene, camera);
  }
  animate();

  // --- Cleanup ---
  function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    controls.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    if (overlay.parentNode === container) container.removeChild(overlay);
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
          m.dispose();
        });
      }
    });
  }

  return {
    view: {
      camera, controls, renderer, scene,
      parallels,
      flyToDornbirn: () => focusOn(DORNBIRN.lat, DORNBIRN.lng, 30),
      reset: () => resetView(),
      focusOn: (lat, lng, dist) => focusOn(lat, lng, dist),
      isFocused: () => focusMode,
      fog: () => fogMat.uniforms.uFog.value,
      setFog: (v) => { fogMat.uniforms.uFog.value = clamp01(v); },
      updateReveal,
      facingDornbirn: () => camera.position.clone().normalize().dot(dornbirnDir),
    },
    dispose: () => { parallels.dispose(); dispose(); },
  };
}
