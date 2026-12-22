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
import { buildDornbirnWorld } from './globe-terrain-dornbirn.js';
import { FREE_TRAILS, DORNBIRN as TRAIL_HOME } from '../data/trails.js';
import { LEVEL_PLOTS } from '../data/level-dornbirn.js';
import { WORLD_PATHS } from './playground-assets.js';

// Die Freie Gemeinde (WWFP) — Zentrum des Lichtfensters.
// Echte Koordinaten: Marktplatz Dornbirn (Nominatim/OSM, Chris 2026-12-14).
const DORNBIRN = { lat: 47.4137283, lng: 9.7437480 };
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
    sub: 'Die Neue Erde — ein Paralleluniversum. Alice-Landschaft überall, unser Schloss an jedem echten Schloss, unsere Stadt an jeder echten Hauptstadt. Wahrzeichen, Hauptstädte, Seen, Routen — die ganze Welt ist eingezeichnet. Alles liegt im Nebel — nur eine Gemeinde ist frei.',
    hint: 'Klick: dorthin fliegen & umkreisen · Ziehen: drehen · Scrollen: zoomen',
    btnDornbirn: '⌖ Free People',
    btnReset: '⟳ Neue Erde',
    btnCity: '→ In die freie Stadt',
    btnWalk: '🚶 Wandern',
    btnTour: '▶️ Tour',
    walkHint: 'WASD/Pfeile: laufen · Maus ziehen: umsehen · Shift: schnell · Esc: aussteigen',
    tourHint: 'Tour läuft — Klick oder Mausrad: Steuerung übernehmen (drehen/zoomen) · Esc dauerhaft aussteigen',
    trailLabel: 'Wanderweg',
    loading: 'Neue Erde wird geladen …',
    dornbirnLabel: 'Free People',
    dornbirnSub: 'WWFP · Die Freie Stadt',
    legend: [
      ['dot-terrain', 'Echtes Relief (Berge & Täler)'],
      ['dot-border', 'Grenzen (Staat · Land)'],
      ['dot-river', 'Flüsse'],
      ['dot-landmark', 'Welt-Wahrzeichen'],
      ['dot-capital', 'Hauptstädte'],
      ['dot-city', 'Großstädte'],
      ['dot-lake', 'Seen'],
      ['dot-road', 'Autobahnen'],
      ['dot-airport', 'Flughäfen'],
      ['dot-peek', 'Peil-Leuchten — Wahrzeichen, Höhlen & Häfen glimmen aus dem Nebel'],
      ['dot-flag', 'Flaggen — freie Grundstücke (Level Dornbirn)'],
      ['dot-alice', 'Alice-Landschaft (überall, auch im Nebel)'],
      ['dot-castle', 'Unser Spiegel-Schloss'],
      ['dot-village', 'Unsere freie Stadt (startet als Dorf)'],
      ['dot-fog', 'Nebel — nur die freie Zone ist offen'],
    ],
  },
  en: {
    title: 'Free People Globe',
    sub: 'The New Earth — a parallel universe. Alice landscape everywhere, our castle at every real castle, our town at every real capital. Landmarks, capitals, lakes, routes — the whole world is mapped. Everything lies in the fog — only one town is free.',
    hint: 'Click: fly there & orbit · Drag: rotate · Scroll: zoom',
    btnDornbirn: '⌖ Free People',
    btnReset: '⟳ New Earth',
    btnCity: '→ Enter the free town',
    btnWalk: '🚶 Walk',
    btnTour: '▶️ Tour',
    walkHint: 'WASD/arrows: walk · drag mouse: look · Shift: fast · Esc: exit',
    tourHint: 'Tour running — click or scroll wheel to take over (orbit/zoom) · Esc to exit',
    trailLabel: 'Trail',
    loading: 'Loading the New Earth …',
    dornbirnLabel: 'Free People',
    dornbirnSub: 'WWFP · The Free Town',
    legend: [
      ['dot-terrain', 'Real relief (mountains & valleys)'],
      ['dot-border', 'Borders (state · region)'],
      ['dot-river', 'Rivers'],
      ['dot-landmark', 'World landmarks'],
      ['dot-capital', 'Capitals'],
      ['dot-city', 'Major cities'],
      ['dot-lake', 'Lakes'],
      ['dot-road', 'Highways'],
      ['dot-airport', 'Airports'],
      ['dot-peek', 'Beacon lights — landmarks, caves & ports glow through the fog'],
      ['dot-flag', 'Flags — free plots (Dornbirn level)'],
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
  uniform vec3 uReveal2;      // zweites Freischalt-Fenster (künftige Level)
  uniform float uReveal2Cos;
  uniform vec3 uPeek[128];    // Peil-Richtungen (Wahrzeichen/Höhlen/Häfen/Schlösser/Flughäfen)
  uniform int uPeekCount;
  uniform float uPeekCos;
  uniform float uPeekAmp;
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
    float clear1 = smoothstep(uEdgeLow, uEdgeHigh, dotR);
    // zweites Freischalt-Fenster (API unlockArea — z. B. Rheintal-Level)
    float clear2 = smoothstep(uReveal2Cos - 0.001, uReveal2Cos + 0.0025, dot(d, uReveal2));
    // Peil-Leuchten: Wahrzeichen & Höhlen glimmen durch den Nebel (nicht freigeschaltet,
    // nur beim Überflug erkennbar — weckt Interesse).
    float peek = 0.0;
    for (int i = 0; i < 128; i++) {
      if (i >= uPeekCount) break;
      peek = max(peek, smoothstep(uPeekCos, uPeekCos + 0.0012, dot(d, uPeek[i])));
    }
    float clear = max(clear1, clear2);
    float m = fbm(d * 3.5 + vec3(uTime * 0.02, uTime * 0.014, -uTime * 0.018));
    float mist = 0.55 + 0.45 * m;
    float alpha = uFog * (1.0 - max(clear, uPeekAmp * peek)) * mist;
    alpha = clamp(alpha, 0.0, 0.98);
    vec3 col = mix(uFogColor * 0.82, uFogColor * 1.12, m);
    gl_FragColor = vec4(col, alpha);
  }
`;

const clamp01 = (x) => THREE.MathUtils.clamp(x, 0, 1);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createGlobeScene(container, { lang = 'de', studio = false, onNearDornbirn = null } = {}) {
  const t = (k) => STR[lang] ? STR[lang][k] : STR.de[k];

  let W = container.clientWidth || 800;
  let H = container.clientHeight || 600;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 4000);
  // Start: mittlere Ferne, so dass Dornbirn + Nebelfenster frontal zu sehen sind.
  camera.position.copy(dornbirnDir).multiplyScalar(300);

  const renderer = new THREE.WebGLRenderer({ antialias: !studio, alpha: false });
  // Studio-Modus: günstige Pixel-Dichte + ohne AA (Entwickler-Viewport, kein Marketing-Render).
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, studio ? 1.25 : 2));
  renderer.setSize(W, H);
  renderer.setClearColor(0x05070f, 1);
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  // Licht: so ausgerichtet, dass die Dornbirn-Seite hell ist (Berge/Täler als Relief).
  // Hell, warmes Tageslicht (Alice-Stil: "besser als Realität") — neutral-heller
  // Ambient, damit die hellen Talwiesen leuchten statt bläulich-grau zu werden.
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.0);
  sun.position.copy(dornbirnDir); // von Dornbirn her, Richtung Zentrum
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0xffffff, 1.15));
  const fill = new THREE.DirectionalLight(0xffe8c8, 0.55);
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
  globeMat.bumpScale = 3.4; // Berge & Täler deutlich als Relief (Chris: "keine Hügel, nur Farbe")
  globeMat.shininess = 6;
  scene.add(globe);
  // Layer-Trennung: three-globe legt ALLE Layer-Gruppen bei der Initialisierung
  // an (leer) und lädt Texturen asynchron — also per Geometrie erkennen: die
  // Basis ist das Kind mit SphereGeometry(RADIUS). Im Terrain-Nahbereich blendet
  // der Render-Loop alle anderen Kinder aus (Polygone, Flüsse, Ringe, Labels).
  let globeBaseChild = null;
  const findGlobeBase = () => {
    for (const c of globe.children) {
      let hasBase = false;
      c.traverse((o) => {
        if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && o.geometry.parameters && Math.abs(o.geometry.parameters.radius - RADIUS) < 0.5) hasBase = true;
      });
      if (hasBase) return c;
    }
    return null;
  };

  // --- Paralleluniversum: Alice-Landschaft + Schloss-Spiegel + Dorf-Samen ---
  // Dauerhaft über der ganzen Erde, auch hinter dem Nebel (Chris, 2026-12-12).
  const parallels = buildParallels({ globe, scene, RADIUS, latLngToV3, BASE, skipDornbirn: DORNBIRN });

  // --- Dornbirn-Tal: ECHTES Terrain (Höhenraster) + Grundausstattung (Nacht-Bau 2026-12-12) ---
  // Berge stehen, Tal fällt, Lech fließt, Brücke + Weg + Häuser — farbig, Alice-Stil.
  let dbWorld = null;
  buildDornbirnWorld({ scene, RADIUS, latLngToV3, BASE })
    .then((w) => {
      dbWorld = w;
      if (window.__globeView) window.__globeView.dbWorld = w;
      // Plot-Flaggen nach dem Terrain-Load auf die echte Oberfläche stellen.
      plotFlags.forEach((f) => {
        const dir = latLngToV3(f.lat, f.lng, 1).normalize();
        f.g.position.copy(dir).multiplyScalar(RADIUS + w.heightAt(f.lat, f.lng) + 0.01);
      });
    })
    .catch((e) => console.warn('Dornbirn-Terrain nicht verfügbar:', e));
  // Terrain-Höhe (Units) an einer Richtung — 0 außerhalb des Dornbirn-Rasters.
  const terrainH = (dir) => (dbWorld ? dbWorld.heightAtDir(dir) : 0);

  // --- Peil-Leuchten: Wahrzeichen, Höhlen, Häfen, Schlösser & große Flughäfen ---
  // Glimmen durch den Nebel (Shader-Fenster uPeek + additive Glow-Sprites).
  // NUR sichtbar beim Überflug — nicht freigeschaltet, weckt Interesse (Chris, 2026-12-14).
  let peekGroup = null;
  const peekSprites = [];
  const glowTexCache = new Map();
  function glowTexture(colorHex) {
    if (glowTexCache.has(colorHex)) return glowTexCache.get(colorHex);
    const c = new THREE.Color(colorHex);
    const cvs = document.createElement('canvas');
    cvs.width = 128; cvs.height = 128;
    const x = cvs.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    const core = `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, 0.95)`;
    const mid = `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, 0.35)`;
    g.addColorStop(0, core);
    g.addColorStop(0.35, mid);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cvs);
    glowTexCache.set(colorHex, t);
    return t;
  }
  const PEEK_COLORS = { cave: 0x6fe3c1, landmark: 0xffd75e, castle: 0xdfe8ff, port: 0xffc07a, airport: 0x8fc0ff };
  // Kuratierte Liste: die großen Namen (Freiheitsstatue, Niagara, …) + alle
  // Höhlen/Schlösser/Häfen + ein paar weltbekannte Flughäfen (Daten: landmarks.json).
  const FAME = ['Statue of Liberty', 'Niagara Falls', 'Eiffel Tower', 'Great Wall of China (Badaling)', 'Great Pyramid of Giza', 'Machu Picchu', 'Petra (The Treasury)', 'Angkor Wat', 'Taj Mahal', 'Colosseum', 'Christ the Redeemer', 'Grand Canyon', 'Victoria Falls', 'Golden Gate Bridge', 'Sydney Opera House', 'Stonehenge', 'Moai (Ahu Tongariki, Rapa Nui)', 'Chichen Itza', 'Mont-Saint-Michel', 'Table Mountain (Cape Town)', 'Uluru', 'Forbidden City', 'Brandenburg Gate', 'Sagrada Familia', 'Burj Khalifa', 'Hagia Sophia', 'Buckingham Palace', 'Kremlin & Red Square', 'Notre-Dame de Paris', 'Big Ben / Elizabeth Tower'];
  const HUBS = ['Dubai Int\'l', 'London Heathrow', 'Frankfurt Int\'l', 'Los Angeles Int\'l', 'Tokyo Int\'l', 'Singapore Changi', 'Hamburg', 'Zurich Int\'l', 'Geneva', 'Barcelona', 'Madrid Barajas', 'Miami Int\'l', 'Hong Kong Int\'l', 'Doha Int\'l', 'Paris Orly'];
  function buildPeekLights(items) {
    const list = items.slice(0, 128);
    const dirs = list.map((it) => latLngToV3(it.lat, it.lng, 1).normalize());
    // Immer genau 128 Slots (aufgefüllt mit (0,0,0)) — three.js' flatten() crasht
    // auf leeren Vec3-Arrays, und die Shader-Schleife wird von uPeekCount begrenzt.
    const padded = Array.from({ length: 128 }, (_, i) => (dirs[i] ? dirs[i] : new THREE.Vector3(0, 0, 0)));
    fogMat.uniforms.uPeek.value = padded;
    fogMat.uniforms.uPeekCount.value = list.length;
    peekGroup = new THREE.Group();
    list.forEach((it, i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture(PEEK_COLORS[it._p] || 0xffffff),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.9,
      }));
      sp.position.copy(dirs[i]).multiplyScalar(RADIUS + 0.5);
      sp.scale.setScalar(0.55);
      sp.renderOrder = 4;
      sp.userData = { lat: it.lat, lng: it.lng, name: it.n, base: 0.55, phase: i * 0.73 };
      peekGroup.add(sp);
      peekSprites.push(sp);
    });
    scene.add(peekGroup);
  }

  // --- Wanderwege: leuchtende Pfade über die Oberfläche (Street-View-Grundlage) ---
  // Großkreis-Interpolation (slerp) zwischen den lat/lng-Punkten → Kurve → schmale Röhre.
  function latLngVec(lat, lng, r) {
    const p = latLngToV3(lat, lng, 1).normalize();
    return p.multiplyScalar(r);
  }
  function slerpPath(points, r, samplesPerSeg = 24) {
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = latLngToV3(points[i].lat, points[i].lng, 1).normalize();
      const b = latLngToV3(points[i + 1].lat, points[i + 1].lng, 1).normalize();
      let omega = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
      if (omega < 1e-6) omega = 1e-6;
      const s = Math.max(2, Math.round(samplesPerSeg * (omega / (Math.PI / 4))));
      for (let k = (i > 0 ? 0 : 1); k <= s; k++) {
        const t = k / s;
        const v = a.clone().multiplyScalar(Math.sin((1 - t) * omega)).add(b.clone().multiplyScalar(Math.sin(t * omega))).multiplyScalar(1 / Math.sin(omega));
        out.push(v.normalize().multiplyScalar(r));
      }
    }
    return out;
  }
  const trails = [];
  const trailMat = new THREE.MeshStandardMaterial({ color: 0x8fd8a0, emissive: 0x2f7a4a, emissiveIntensity: 0.9, roughness: 0.6 });
  const trailMat2 = new THREE.MeshStandardMaterial({ color: 0x6fb8ff, emissive: 0x2a5a8a, emissiveIntensity: 0.7, roughness: 0.6 });
  const disposablesTrails = [trailMat, trailMat2];
  FREE_TRAILS.forEach((tr, i) => {
    const pts = slerpPath(tr.points, RADIUS * 1.004, 24);
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    const geo = new THREE.TubeGeometry(curve, Math.max(32, pts.length * 2), 0.045, 5, false);
    const mesh = new THREE.Mesh(geo, i % 2 === 0 ? trailMat : trailMat2);
    mesh.renderOrder = 3;
    scene.add(mesh);
    disposablesTrails.push(geo, mesh);
    // Dichte Wegpunkte für den Wandermodus (freie Bewegung + automatische Tour).
    const dense = curve.getPoints(256);
    trails.push({ id: tr.id, name: tr.name, sub: tr.sub, curve, dense, points: tr.points, mesh });
  });

  // --- Nebel-Hülle ---
  const fogMat = new THREE.ShaderMaterial({
    uniforms: {
      uReveal: { value: dornbirnDir.clone() },
      uRevealCos: { value: FREE_COS }, // 10 km Pilotzone um Dornbirn
      uEdgeLow: { value: FOG_EDGE_LOW },
      uEdgeHigh: { value: FOG_EDGE_HIGH },
      uReveal2: { value: new THREE.Vector3(0, 0, 0) },
      uReveal2Cos: { value: 1.0 }, // inaktiv (kein dot → 0 < 1)
      uPeek: { value: Array.from({ length: 128 }, () => new THREE.Vector3(0, 0, 0)) },
      uPeekCount: { value: 0 },
      uPeekCos: { value: Math.cos((0.5 * Math.PI) / 180) }, // ~0,5° Halbwinkel (~55 km Scheibe)
      uPeekAmp: { value: 0.85 },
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
  // Im Dornbirn-Nahbereich wird sie ausgeblendet (9-Einheiten-Mast würde alles verdecken).
  let flagFlutter = null;
  let flagMast = null;
  let flagOuter = null;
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
    flagMast = mast;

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
    flagOuter = outer;
  }
  buildFreeFlag();

  // --- Flaggen an freien Grundstücken (Level Dornbirn): „Property for Sale“ ---
  // Weiß, unbeleuchtet (MeshBasic) → hebt sich vom Nebel/Terrain ab. Kleine
  // Masten (0,42 Units ≈ Hausgröße × 20), damit sie im Anflug schon sichtbar
  // sind und auf Straßenniveau wie echte Verkaufsflaggen wirken (Chris, 2026-12-14).
  const plotFlagGroup = new THREE.Group();
  const plotFlags = [];
  function addPlotFlag(lat, lng) {
    const dir = latLngToV3(lat, lng, 1).normalize();
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.009, 0.42, 6),
      new THREE.MeshBasicMaterial({ color: 0xf2f5fa }),
    );
    pole.position.y = 0.21;
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.15),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
    );
    cloth.position.set(0.125, 0.34, 0);
    g.add(pole, cloth);
    g.position.copy(dir).multiplyScalar(RADIUS + 0.01); // Terrain-Höhe kommt nach dem dbWorld-Load
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    plotFlagGroup.add(g);
    plotFlags.push({ g, cloth, lat, lng });
  }
  LEVEL_PLOTS.forEach((p) => addPlotFlag(p.lat, p.lng));
  scene.add(plotFlagGroup);

  // --- Controls (frei drehen + zoomen) ---
  const controls = new OrbitControls(camera, renderer.domElement);
  // ---------------------------------------------------------------------
  // Camera fix (Phase B) – Zoom follows the target instead of the globe centre.
  // Damping for smooth inertia, tighter zoom limits, and a higher max distance
  // to avoid clipping when flying close to the surface.
  // ---------------------------------------------------------------------
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.rotateSpeed = 0.45;
  controls.zoomSpeed = 0.7;
  controls.panSpeed = 0.5;
  controls.minDistance = RADIUS + 0.35; // close‑up to street level
  controls.maxDistance = RADIUS * 6;   // generous limit for fly‑to
  controls.autoRotate = !studio;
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
  function flyTo(pos, ms = 1700, targetPos = null, limits = null) {
    fly = {
      from: camera.position.clone(),
      to: pos.clone(),
      fromT: controls.target.clone(),
      toT: (targetPos || controls.target).clone(),
      start: performance.now(),
      dur: ms,
      limits,
    };
    // Während des Flugs keine Radius-Clamps, sonst zerrt OrbitControls die Kamera
    // (min/maxDistance sind für die Ziel-Ansicht, nicht für den Flugweg).
    // During the fly‑to we temporarily relax the min‑distance so the camera can
    // move freely, but keep a high max‑distance consistent with the new limits.
    controls.minDistance = 0.1;
    controls.maxDistance = RADIUS * 6;
    controls.autoRotate = false;
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { controls.autoRotate = true; }, ms + 2500);
  }
  const earthPos = dornbirnDir.clone().multiplyScalar(300);

  // Auf einen Punkt der Oberfläche zu und um ihn kreisen (Rundgang-Modus).
  // Der Kamera-Ziel wird zum Oberfläche-Punkt → Drehen/Zoomen arbeitet AUF dem Ort.
  function focusOn(lat, lng, dist = 1.15, ms = 1600) {
    const dir = latLngToV3(lat, lng, 1).normalize();
    // Tangente für eine schräge 3/4-Ansicht (sonst Blick exakt senkrecht = unstabil).
    const ref = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const tan = new THREE.Vector3().crossVectors(dir, ref).normalize();
    // Target knapp über der Oberfläche, Kamera dist*0.8 darüber + dist*0.5 seitlich
    // (3/4-Blick). Orbit-Distanzen bleiben damit im Min/Max-Rahmen.
    const target = dir.clone().multiplyScalar(RADIUS + 0.06);
    const camPos = target.clone().addScaledVector(dir, dist * 0.8).addScaledVector(tan, dist * 0.5);
    focusMode = true;           // Nebel hebt sich sanft
    // Close-Up-Limits erst beim Landen (sonst clamped der OrbitControls den Flugweg).
    flyTo(camPos, ms, target, {
      min: Math.min(0.3, dist * 0.25),   // nah an Bauten/Bäume
      max: Math.max(3, dist * 3),
    });
  }
  function resetView(ms = 1500) {
    focusMode = false;
    flyTo(earthPos, ms, new THREE.Vector3(0, 0, 0), { min: RADIUS + 0.35, max: 900 });
  }

  // --- UI-Overlay (HUD) ---
  const overlay = document.createElement('div');
  overlay.className = 'globe-overlay';
  container.appendChild(overlay);

  let walkHintEl = null; // wird nach dem HUD-Build gesetzt (vor der ersten Nutzung deklarieren, sonst TDZ)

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
  walkHintEl = hud.querySelector('.globe-hint');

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
  // Wanderweg-Auswahl + Wandern/Tour (Street-View-Modus).
  const trailSelect = document.createElement('select');
  trailSelect.className = 'globe-trail-select';
  trailSelect.setAttribute('aria-label', t('trailLabel'));
  trails.forEach((tr) => {
    const o = document.createElement('option');
    o.value = tr.id;
    o.textContent = tr.name + ' — ' + tr.sub;
    trailSelect.appendChild(o);
  });
  const btnWalk = mkBtn(t('btnWalk'), 'globe-btn');
  const btnTour = mkBtn(t('btnTour'), 'globe-btn');
  actions.appendChild(btnDornbirn);
  actions.appendChild(btnReset);
  actions.appendChild(btnCity);
  actions.appendChild(trailSelect);
  actions.appendChild(btnWalk);
  actions.appendChild(btnTour);
  overlay.appendChild(actions);

  const loading = document.createElement('div');
  loading.className = 'globe-loading';
  loading.textContent = t('loading');
  overlay.appendChild(loading);

  btnDornbirn.addEventListener('click', () => {
    focusOn(DORNBIRN.lat, DORNBIRN.lng, 1.15);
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

  // --- Wandermodus (Street-View): auf der Oberfläche laufen, frei oder als Tour ---
  const WALK = {
    active: false, tour: null, trailId: null, pos: null, fwd: null, pitch: 0,
    speed: 0.055, tourSpeed: 0.05,
  };
  const walkKeys = new Set();
  const walkEye = 0.02;  // Augenhöhe eines Menschen (S=0.012/m → 1.7m ≈ 0.02); + Terrain-Höhe
  const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _up = new THREE.Vector3();

  function walkDir(lat, lng) {
    return latLngToV3(lat, lng, 1).normalize();
  }
  function enterWalk(fromLat, fromLng) {
    WALK.active = true;
    WALK.tour = null;
    WALK.pos = latLngToV3(fromLat, fromLng, RADIUS + walkEye);
    // Blickrichtung: tangential, leicht nach vorn (nicht senkrecht).
    const d = latLngToV3(fromLat, fromLng, 1).normalize();
    const ref = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const tan = new THREE.Vector3().crossVectors(d, ref).normalize();
    WALK.fwd = tan.clone();
    WALK.pitch = -0.08;
    WALK.pos.copy(d).multiplyScalar(RADIUS + terrainH(d) + walkEye);
    controls.enabled = false;
    controls.autoRotate = false;
    if (idleTimer) clearTimeout(idleTimer);
    camera.fov = 62; camera.updateProjectionMatrix();
    btnWalk.classList.add('on');
    setWalkHint(true);
  }
  function exitWalk() {
    if (!WALK.active) return;
    WALK.active = false;
    WALK.tour = null;
    controls.enabled = true;
    camera.fov = 42; camera.updateProjectionMatrix();
    // Kamera bleibt bei Augenhöhe-Plus für die Übernahme (Chris, 2026-12-15):
    // +60 Einheiten (~4 km) war der "Haufen-Farbe"-Orbit ohne Weg/Berg/Landschaft.
    // Mit +2,2 Einheiten startet die Steuerung in der Szene (Haus, Bäume, Weg,
    // Relief sichtbar) und kann per Zoom/Maus frei bewegt werden.
    const d = WALK.pos.clone().normalize();
    controls.target.copy(d).multiplyScalar(RADIUS);
    flyTo(d.clone().multiplyScalar(RADIUS + 2.2), 900, controls.target);
    btnWalk.classList.remove('on');
    btnTour.classList.remove('on');
    setWalkHint(false);
  }
  function setWalkHint(on) {
    if (walkHintEl) walkHintEl.textContent = on ? (WALK.tour ? t('tourHint') : t('walkHint')) : t('hint');
  }

  function startTour() {
    if (!WALK.active) enterWalk(TRAIL_HOME.lat, TRAIL_HOME.lng);
    const tr = trails.find((x) => x.id === trailSelect.value) || trails[0];
    WALK.tour = { tr, i: 0, dist: 0 };
    WALK.pos.copy(tr.dense[0]);
    const d = tr.dense[0].clone().normalize();
    // Startblick: entlang des Weges.
    const ahead = tr.dense[Math.min(8, tr.dense.length - 1)].clone();
    WALK.fwd = _v1.copy(ahead).sub(tr.dense[0]).normalize();
    WALK.fwd.sub(_up.copy(d).multiplyScalar(WALK.fwd.dot(d))).normalize();
    btnTour.classList.add('on');
    setWalkHint(true);
  }
  function stopTour() {
    WALK.tour = null;
    btnTour.classList.remove('on');
    if (WALK.active) setWalkHint(false);
  }

  btnWalk.addEventListener('click', () => {
    if (WALK.active) exitWalk();
    else enterWalk(TRAIL_HOME.lat, TRAIL_HOME.lng);
  });
  btnTour.addEventListener('click', () => {
    if (WALK.tour) stopTour();
    else startTour();
  });
  window.addEventListener('keydown', (e) => {
    if (!WALK.active) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      walkKeys.add(k); e.preventDefault();
    }
    if (k === 'escape') exitWalk();
  });
  window.addEventListener('keyup', (e) => walkKeys.delete(e.key.toLowerCase()));
  // Maus ziehen = umsehen (nur im Wandermodus).
  let lookDrag = null;
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (WALK.active) lookDrag = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('pointermove', (e) => {
    if (!WALK.active || !lookDrag) return;
    const dx = (e.clientX - lookDrag.x) * 0.0022;
    const dy = (e.clientY - lookDrag.y) * 0.0022;
    lookDrag = { x: e.clientX, y: e.clientY };
    lookAround(dx, dy);
  });
  window.addEventListener('pointerup', () => { lookDrag = null; });
  // User-Takeover: Klick ODER Mausrad während einer Tour beendet sie und gibt
  // die volle Kamerasteuerung zurück (drehen + zoomen). Der Hint verspricht
  // genau das — jetzt ist es auch verdrahtet (nur bei laufender Tour aktiv,
  // manueller Walk-Modus bleibt mit Ziehen-umsehen unangetastet).
  renderer.domElement.addEventListener('pointerdown', () => {
    if (WALK.tour) { stopTour(); exitWalk(); }
  });
  renderer.domElement.addEventListener('wheel', () => {
    if (WALK.tour) { stopTour(); exitWalk(); }
  }, { passive: true });

  function lookAround(dx, dy) {
    if (WALK.tour) return; // Tour bestimmt den Blick
    const d = WALK.pos.clone().normalize();
    // Yaw um die Oberflächen-Normale.
    _v2.copy(d);
    WALK.fwd.applyAxisAngle(_v2, dx).normalize();
    // Pitch um die Rechte (fwd × up).
    _v2.crossVectors(WALK.fwd, d).normalize();
    WALK.pitch = THREE.MathUtils.clamp(WALK.pitch + dy, -1.1, 1.1);
    WALK.fwd.applyAxisAngle(_v2, WALK.pitch).normalize();
    // Tangent halten (kein Durch-die-Erde-Blicken).
    WALK.fwd.sub(d.clone().multiplyScalar(WALK.fwd.dot(d))).normalize();
  }

  function updateWalk(dt) {
    if (!WALK.active) return;
    const d = WALK.pos.clone().normalize();
    const spd = (WALK.keys ? 0 : 0) + WALK.speed;
    const fast = walkKeys.has('shift') ? 3 : 1;
    if (WALK.tour) {
      // Automatische Tour: dicht an der Wegkurve entlang.
      const tr = WALK.tour.tr;
      WALK.tour.dist += WALK.tourSpeed * fast * dt;
      // Distanz → Index auf der dichten Kurve (Punkte gleichmäßig abgeteilt).
      const per = 1; // 256 Punkte ≈ gleichmäßig
      WALK.tour.i += (WALK.tourSpeed * fast * dt) / per * 256;
      if (WALK.tour.i >= tr.dense.length - 1) { stopTour(); exitWalk(); return; }
      const idx = Math.floor(WALK.tour.i);
      const a = tr.dense[idx], b = tr.dense[idx + 1];
      WALK.pos.lerpVectors(a, b, WALK.tour.i - idx).normalize().multiplyScalar(RADIUS + terrainH(d) + walkEye);
      const lookAhead = tr.dense[Math.min(idx + 6, tr.dense.length - 1)];
      WALK.fwd = _v1.copy(lookAhead).sub(WALK.pos).normalize();
      WALK.fwd.sub(d.clone().multiplyScalar(WALK.fwd.dot(d))).normalize();
    } else {
      // Freies Laufen: WASD relativ zum Blick.
      _v1.copy(WALK.fwd);
      _v2.crossVectors(WALK.fwd, d).normalize(); // Rechts
      const mv = new THREE.Vector3();
      if (walkKeys.has('w') || walkKeys.has('arrowup')) mv.add(_v1);
      if (walkKeys.has('s') || walkKeys.has('arrowdown')) mv.sub(_v1);
      if (walkKeys.has('a') || walkKeys.has('arrowleft')) mv.sub(_v2);
      if (walkKeys.has('d') || walkKeys.has('arrowright')) mv.add(_v2);
      if (mv.lengthSq() > 0) {
        mv.normalize().multiplyScalar(spd * fast * dt);
        WALK.pos.add(mv);
      }
    }
    WALK.pos.normalize().multiplyScalar(RADIUS + terrainH(WALK.pos) + walkEye);
    camera.position.copy(WALK.pos);
    // Avatar an die Walk-Position heften (leicht vorgeschoben → sichtbar)
    avatar.position.copy(WALK.pos).addScaledVector(WALK.fwd, 0.05);
    avatar.position.normalize().multiplyScalar(RADIUS + terrainH(d) + 0.015);
    camera.up.copy(d);
    const look = WALK.pos.clone().add(WALK.fwd);
    camera.lookAt(look);
  }

  // --- Daten laden & Layer aufbauen ---
  // Städte/Flughäfen-Massenpunktewolke (wird in loadData gefüllt).
  let bulkGroup = null;
  // Labels-Steuerung (Chris, 2026-12-15): nah an der Oberfläche verschwinden
  // Länder-/Weltstädte-Labels — nur noch die lokale Dornbirn-Umgebung bleibt.
  let allLabelItems = null;   // alle Labels, mit _dornArc (Winkelabstand zu Dornbirn, rad)
  let labelsMode = 'far';     // 'far' = alle · 'near' = nur lokal
  const LABELS_NEAR_DIST = 103; // Kamera-Distanz ZUM MITTELPUNKT (Oberfläche=100): darunter nur lokale Labels
  const LABELS_FAR_DIST  = 104; // Hysterese: wieder alle
  const LABEL_LOCAL_ARC = 0.02; // ≈ 127 km um Dornbirn (1 rad ≈ 6371 km)
  const fetchJson = (url) => fetch(url).then((r) => {
    if (!r.ok) throw new Error(`${url} -> ${r.status}`);
    return r.json();
  });

  function setupLayers() {
    // Grenzen: Staaten (global, gold) + österreichische Bundesländer (hell, erhöht).
    // Beide in einem polygonsLayer, pro Feature per _l markiert.
    // (Daten werden async geladen, hier nur die Accessoren vorbereitet.)
  }

  // --- Level (Länder) — jedes Land ist ein bearbeitbarer Level ---
  let polysData = [];
  let selectedLevelId = null;
  const levels = []; // [{id, name, elevMin, elevMax, hasOcean, centroid, span}]

  function levelDistance(span) {
    // Kamera-Distanz nach Landgröße: kleine Staaten näher, Kontinente weiter.
    if (!span) return 220;
    const deg = Math.max(span[2] - span[0], span[3] - span[1]);
    if (deg <= 1.5) return 34;
    if (deg <= 4) return 70;
    if (deg <= 10) return 140;
    if (deg <= 25) return 240;
    return 340;
  }

  // Haupt-Landmasse-Mittelpunkt: größtes Polygon-Ring eines Landes (ignoriert
  // Übersee-Territorien/Inseln). Sonst landet „Frankreich“ im Atlantik und „Kanada“
  // in der arktischen Pampa — dort, wo das Feature-Geometrie-Mittel liegt.
  function mainlandCenter(geom) {
    if (!geom) return null;
    const rings = [];
    if (geom.type === 'Polygon') rings.push(geom.coordinates[0]);
    else if (geom.type === 'MultiPolygon') geom.coordinates.forEach((p) => p[0] && rings.push(p[0]));
    let best = null, bestArea = -1;
    for (const ring of rings) {
      let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
      for (const [x, y] of ring) { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
      const area = (maxx - minx) * (maxy - miny);
      if (area > bestArea) { bestArea = area; best = [(minx + maxx) / 2, (miny + maxy) / 2]; }
    }
    return best; // [lng, lat]
  }

  // Level wählen: hervorheben + hinfliegen. Liefert die Level-Metadaten.
  function selectLevel(id) {
    const lv = levels.find((l) => l.id === id);
    if (!lv) return null;
    selectedLevelId = id;
    if (polysData.length) globe.polygonsData(polysData); // Re-Render mit Highlight
    if (lv.centroid) focusOn(lv.centroid[0], lv.centroid[1], levelDistance(lv.span));
    return lv;
  }

  async function loadData() {
    // Jeder Layer lädt eigenständig — der Globus läuft auch, wenn eine Datei fehlt.
    // Pfad: public/globe/data/ (kanonische „Neue Erde“-Datensätze — landmarks,
    // capitals, cities, lakes, airports, highways liegen NUR hier, nicht in public/data/).
    const D = BASE + 'globe/data/';
    const [countries, austria, rivers, landmarks, capitals, cities, lakes, airports, highways] = await Promise.all([
      fetchJson(D + 'countries.json').catch((e) => { console.warn('countries:', e.message); return null; }),
      fetchJson(D + 'austria-states.json').catch((e) => { console.warn('austria-states:', e.message); return null; }),
      fetchJson(D + 'rivers-major.json').catch((e) => { console.warn('rivers-major:', e.message); return null; }),
      fetchJson(D + 'landmarks.json').catch((e) => { console.warn('landmarks:', e.message); return null; }),
      fetchJson(D + 'capitals.json').catch((e) => { console.warn('capitals:', e.message); return null; }),
      fetchJson(D + 'cities.json').catch((e) => { console.warn('cities:', e.message); return null; }),
      fetchJson(D + 'lakes.json').catch((e) => { console.warn('lakes:', e.message); return null; }),
      fetchJson(D + 'airports.json').catch((e) => { console.warn('airports:', e.message); return null; }),
      fetchJson(D + 'highways.json').catch((e) => { console.warn('highways:', e.message); return null; }),
    ]);

    const countryFeatures = countries
      ? (countries.type === 'FeatureCollection'
        ? countries.features
        : feature(countries, countries.objects.countries).features)
      : [];

    // Seen: nur signifikante (> 0,5 °² Bounding-Box) — Kaspisches Meer, Great
    // Lakes, Victoria & Co. Kleinseen wären auf Globus-Distanz nur Rauschen.
    const lakeSource = (lakes && lakes.features) || [];
    const lakeFeatures = lakeSource.filter((f) => {
      const g = f.geometry;
      if (!g) return false;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      for (const poly of polys) {
        const ring = poly[0];
        if (!ring || ring.length < 4) continue;
        let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
        for (const [x, y] of ring) { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
        if ((maxx - minx) * (maxy - miny) >= 0.5) return true;
      }
      return false;
    }).map((c) => ({ ...c, _l: 'lake' }));

    polysData = [
      ...countryFeatures.map((c) => {
        const id = c.properties.iso_a3 || (c.properties.name ? c.properties.name.replace(/[^a-zA-Z0-9]/g, '') : 'f' + polysData.length);
        levels.push({
          id,
          name: c.properties.name || id,
          elevMin: c.properties.elevMin ?? null,
          elevMax: c.properties.elevMax ?? null,
          hasOcean: !!c.properties.hasOcean,
          centroid: mainlandCenter(c.geometry) || c.properties.centroid || null,
          span: c.properties.span || null,
        });
        return { ...c, _l: 'c', _levelId: id };
      }),
      ...((austria && austria.features) || []).map((c) => ({ ...c, _l: 'a' })),
      ...lakeFeatures,
    ];

    globe
      .polygonsData(polysData)
      .polygonAltitude((d) => (d._l === 'a' ? 0.0032 : d._l === 'lake' ? 0.0012 : d._levelId === selectedLevelId ? 0.0035 : 0.0016))
      .polygonSideColor((d) => (d._l === 'a' ? '#8fd8ff' : d._l === 'lake' ? 'rgba(90,155,225,0.55)' : d._levelId === selectedLevelId ? '#ffd35c' : '#e6b24a'))
      .polygonCapColor((d) => (d._l === 'a' ? 'rgba(150,214,255,0.07)' : d._l === 'lake' ? 'rgba(70,135,210,0.18)' : d._levelId === selectedLevelId ? 'rgba(255,211,92,0.30)' : 'rgba(255,244,214,0.035)'))
      .polygonsTransitionDuration(1100);

    // Flüsse + Autobahnen: ein pathsLayer, pro Feature _k markiert.
    const riverPaths = [];
    if (rivers) {
      rivers.features.forEach((f) => {
        const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
        lines.forEach((line) => {
          riverPaths.push({ _k: 'river', _line: line.map(([lng, lat]) => ({ lat, lng })) });
        });
      });
    }
    const roadPaths = [];
    ((highways && highways.features) || []).forEach((f) => {
      const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
      lines.forEach((line) => {
        roadPaths.push({ _k: 'road', _line: line.map(([lng, lat]) => ({ lat, lng })) });
      });
    });
    globe
      .pathsData([...riverPaths, ...roadPaths])
      .pathPoints((d) => d._line)
      .pathPointLat((p) => p.lat)
      .pathPointLng((p) => p.lng)
      .pathPointAlt(0.004)
      .pathColor((d) => (d && d._k === 'road' ? '#8fa5bd' : '#4fb0ff'))
      .pathResolution(2);

    // Markierungen: Wahrzeichen/Schlösser/Höhlen/Häfen + Hauptstädte + Top-Städte.
    const markerItems = [];
    ((landmarks) || []).forEach((l) => markerItems.push({ ...l, _k: 'lm:' + l.k }));
    ((capitals) || []).forEach((c) => markerItems.push({ ...c, _k: 'capital' }));
    const topCities = (cities ? [...cities] : []).sort((a, b) => (b.p || 0) - (a.p || 0)).slice(0, 53);
    topCities.forEach((c) => markerItems.push({ ...c, _k: 'city' }));

    // Peil-Leuchten: alle Höhlen (Original-Eingänge!), Schlösser, Häfen,
    // kuratierte Wahrzeichen + große Flughäfen — glimmen aus dem Nebel.
    const peekItems = [];
    ((landmarks) || []).forEach((l) => {
      if (l.k === 'cave' || l.k === 'port' || l.k === 'castle') peekItems.push({ ...l, _p: l.k });
      else if (l.k === 'landmark' && FAME.includes(l.n)) peekItems.push({ ...l, _p: 'landmark' });
    });
    const hubSeen = new Set();
    HUBS.forEach((h) => {
      const a = (airports || []).find((x) => x.i && x.n === h && !hubSeen.has(h));
      if (a) { hubSeen.add(h); peekItems.push({ ...a, _p: 'airport' }); }
    });
    buildPeekLights(peekItems);
    const POINT_STYLE = {
      'lm:landmark': { c: '#ffd75e', r: 0.10 },
      'lm:castle':   { c: '#dfe4ea', r: 0.08 },
      'lm:cave':     { c: '#b8c4d4', r: 0.07 },
      'lm:port':     { c: '#ffc07a', r: 0.08 },
      'capital':     { c: '#ffffff', r: 0.09 },
      'city':        { c: '#cfe0f2', r: 0.06 },
    };
    globe
      .pointsData(markerItems)
      .pointLat((d) => d.lat)
      .pointLng((d) => d.lng)
      .pointAltitude(0.005)
      .pointRadius((d) => (POINT_STYLE[d._k] ? POINT_STYLE[d._k].r : 0.06))
      .pointColor((d) => (POINT_STYLE[d._k] ? POINT_STYLE[d._k].c : '#cfe0f2'))
      .pointsTransitionDuration(900);

    // Rest der Welt (alle kleineren Städte + Flughäfen): als eine einzige
    // THREE.Points-Cloud pro Größe — 7.000+ Cylinder-Meshes wären zu viele
    // Draw Calls. Größe in Bildschirm-Pixeln (sizeAttenuation=false).
    const bulkGroupInner = new THREE.Group();
    function makeCloud(list, sizePx, colorHex, liftUnits) {
      if (!list.length) return;
      const pos = new Float32Array(list.length * 3);
      list.forEach((p, i) => {
        const v = latLngToV3(p.lat, p.lng, RADIUS + liftUnits);
        pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const m = new THREE.PointsMaterial({ color: colorHex, size: sizePx, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false });
      bulkGroupInner.add(new THREE.Points(g, m));
    }
    makeCloud(cities ? cities.filter((c) => (c.p || 0) >= 500000 && (c.p || 0) < 5000000) : [], 1.7, 0x9fb4cc, 0.5);
    makeCloud(cities ? cities.filter((c) => (c.p || 0) < 500000) : [], 1.1, 0x6f819c, 0.45);
    makeCloud(airports ? airports.filter((a) => a.i) : [], 1.8, 0xcfe0f2, 0.55);
    makeCloud(airports ? airports.filter((a) => !a.i) : [], 1.1, 0x7f93ad, 0.45);
    bulkGroup = bulkGroupInner;
    scene.add(bulkGroup);

    // Dornbirn: pulsierender Ring.
    globe
      .ringsData([{ lat: DORNBIRN.lat, lng: DORNBIRN.lng }])
      .ringLat((d) => d.lat)
      .ringLng((d) => d.lng)
      .ringColor(() => ['#7fe3ff', '#3fd0ff'])
      .ringMaxRadius(6)
      .ringPropagationSpeed(1.4)
      .ringRepeatPeriod(2200);

    // Labels: alle 120 Wahrzeichen + 200 Hauptstädte + Top-40-Städte + Free People.
    const LABEL_STYLE = {
      'lm:landmark': { c: '#ffd75e', s: 1.5 },
      'lm:castle':   { c: '#dfe4ea', s: 1.15 },
      'lm:cave':     { c: '#b8c4d4', s: 1.05 },
      'lm:port':     { c: '#ffc07a', s: 1.15 },
      'capital':     { c: '#f2f6fc', s: 1.0 },
      'city':        { c: '#cfe0f2', s: 0.9 },
    };
    const labelItems = [
      ...markerItems.filter((m) => m._k.startsWith('lm:')),
      ...markerItems.filter((m) => m._k === 'capital'),
      ...topCities.slice(0, 40),
      { lat: DORNBIRN.lat, lng: DORNBIRN.lng, _k: 'free', name: t('dornbirnLabel') },
    ];
    // Winkelabstand zu Dornbirn vorrechnen (für den Nahbereichs-Filter).
    const dornV = latLngToV3(DORNBIRN.lat, DORNBIRN.lng, 1).normalize();
    labelItems.forEach((it) => {
      it._dornArc = latLngToV3(it.lat, it.lng, 1).normalize().angleTo(dornV);
    });
    allLabelItems = labelItems;
    globe
      .labelsData(labelItems)
      .labelLat((d) => d.lat)
      .labelLng((d) => d.lng)
      .labelText((d) => d.name)
      .labelColor((d) => (d._k === 'free' ? '#eaf6ff' : LABEL_STYLE[d._k] ? LABEL_STYLE[d._k].c : '#cfe0f2'))
      .labelSize((d) => (d._k === 'free' ? 1.9 : LABEL_STYLE[d._k] ? LABEL_STYLE[d._k].s : 1.0))
      .labelAltitude(0.008)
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
    // 1️⃣ Prüfe, ob ein klickbares Gebäude (userData.clickable) getroffen wurde
    const buildingHits = raycaster.intersectObjects(scene.children, true);
    const propHits = raycaster.intersectObject(parallels.group, true); // Props/Schlösser/Dörfer
    if (buildingHits.length && buildingHits[0].object.userData?.clickable) {
      // Verwende die Position des Gebäudes (auf der Kugel) für das Ziel
      p = buildingHits[0].object.position.clone().normalize();
    } else if (propHits.length) {
      p = propHits[0].point.clone().normalize();
    } else if (peekGroup) {
      // Peil-Leuchte angeklickt → dorthin fliegen (Ort bleibt im Nebel, nur Anflug).
      const ph = raycaster.intersectObject(peekGroup, true);
      if (ph.length && ph[0].object.userData.lat != null) {
        focusOn(ph[0].object.userData.lat, ph[0].object.userData.lng, 26);
        btnDornbirn.classList.remove('on');
        btnReset.classList.remove('on');
        return;
      }
    }
    if (!p) p = surfaceFromRay(raycaster.ray);                        // nackte Oberfläche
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
  let nearDbPrev = undefined;
  let frames = 0, fpsClock = performance.now(), fpsNow = 0;
  // ---------------------------------------------------------------------
  // Walk‑Loop (Phase C) – Avatar bewegt sich entlang WORLD_PATHS
  // ---------------------------------------------------------------------
// Build a Catmull‑Rom curve from the first WORLD_PATHS entry (guard against missing data)
const walkPath = (() => {
  if (!WORLD_PATHS || !WORLD_PATHS[0]) return new THREE.CatmullRomCurve3([]);
  const pts = WORLD_PATHS[0].points.map(p => {
    const dir = latLngToV3(p.lat, p.lng, 1).normalize();
    // Use local terrain height helper (terrainH) instead of undefined heightAt
    const h = terrainH(dir) || 0.02;
    return dir.multiplyScalar(RADIUS + h);
  });
  return new THREE.CatmullRomCurve3(pts);
})();
  // Prepare dense points for the tour (256 samples)
  const walkDense = walkPath.getPoints(256);
  // Auto‑start walk‑tour from the first point after a short delay (to let scene settle)
  setTimeout(() => {
    WALK.active = true;
    WALK.tour = { tr: { dense: walkDense }, i: 0, dist: 0 };
    if (!WALK.pos) WALK.pos = new THREE.Vector3(); // FIX: initialisieren (war null → crash)
    WALK.pos.copy(walkDense[0]);
    const d = walkDense[0].clone().normalize();
    const ahead = walkDense[Math.min(8, walkDense.length - 1)];
    WALK.fwd = _v1.copy(ahead).sub(walkDense[0]).normalize();
    WALK.fwd.sub(_up.copy(d).multiplyScalar(WALK.fwd.dot(d))).normalize();
    controls.enabled = false;
    controls.autoRotate = false;
    camera.fov = 62; camera.updateProjectionMatrix();
    // HUD-Status konsistent (gleicher Bypass wie der frühere Null-Crash):
    btnWalk.classList.add('on');
    btnTour.classList.add('on');
    if (walkHintEl) walkHintEl.textContent = t('tourHint');
  }, 2000);
  // Avatar – simple red sphere
  const avatar = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 8, 8),
    new THREE.MeshBasicMaterial({color: 0xff0000}),
  );
  scene.add(avatar);
  let walkT = 0; // 0‑1 along curve
  const walkSpeed = 0.0005; // per frame (adjustable)
  let lastT = performance.now();
  let fogEnabled = true;
  let wireframeOn = false;
  const camNorm = new THREE.Vector3();
  // Nebel: senkt sich, je näher man Dornbirn ist und je frontal man blickt.
  // (Auch manuell aufrufbar für Screenshots — deterministisch aus der Kamera.)
  function updateReveal() {
    camNorm.copy(camera.position).normalize();
    const dist = camera.position.length();
    // Labels-Filter (Chris): nah = nur lokale Dornbirn-Umgebung Labels.
    if (allLabelItems) {
      if (labelsMode !== 'near' && dist < LABELS_NEAR_DIST) {
        labelsMode = 'near';
        globe.labelsData(allLabelItems.filter((it) => it._k === 'free' || it._dornArc < LABEL_LOCAL_ARC));
      } else if (labelsMode !== 'far' && dist > LABELS_FAR_DIST) {
        labelsMode = 'far';
        globe.labelsData(allLabelItems);
      }
    }
    // Auflösung beginnt erst beim echten Anflug (unter ~260, = 160 over surface),
    // damit die Weitansicht weiterhin komplett im Nebel liegt und der Google-Earth-
    // Abstieg sichtbar „durch den Nebel bricht“ (Chris, 2026-12-14).
    const closeness = clamp01((260 - dist) / (260 - (RADIUS + 40)));
    const facing = clamp01(camNorm.dot(dornbirnDir));
    // Im Fokus-Modus hebt sich der Nebel SANFT auf, damit man den Ziel-Ort klar sieht
    // (auf ein Schloss / ein Land zufliegen = dort ANKOMMEN, nicht im Dunst landen).
    // Nahe am Tal klärt der Himmel ganz auf — Alice-Stil, kein Nebelmeer.
    const target = !fogEnabled ? 0 : (focusMode ? 0.04 : 1.0 - 0.9 * closeness * facing);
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
      if (k >= 1) {
        const lim = fly.limits;
        fly = null;
        if (lim) { controls.minDistance = lim.min; controls.maxDistance = lim.max; }
      }
    }
    controls.update();

    // Terrain-Nahbereich: Globe-Overlays (Regionspolygone, Flüsse, Ringe, Labels),
    // Flagge und das Paralleluniversum ausblenden — die echte Landschaft soll wirken.
    // Kriterium: Blick-Winkel auf Dornbirn + Distanz (nicht nur Roht-Distanz).
    const closeUp = camera.position.length() < RADIUS + 2.5;
    const nearDb = camNorm.dot(dornbirnDir) > 0.978 && camera.position.length() < RADIUS + 40;
    if (onNearDornbirn && nearDb !== nearDbPrev) { nearDbPrev = nearDb; onNearDornbirn(nearDb); }
    if (!globeBaseChild) globeBaseChild = findGlobeBase(); // Basis-Sphäre kommt asynchron
    for (const c of globe.children) {
      const isFlag = c === flagMast || c === flagOuter;
      c.visible = (!closeUp || c === globeBaseChild) && !(nearDb && isFlag);
    }
    parallels.group.visible = !closeUp && !nearDb;
    if (bulkGroup) bulkGroup.visible = !closeUp && !nearDb;
    // Peil-Leuchten: im Straßennahbereich ausblenden (Glow-Sprites wären zu groß),
    // im Dornbirn-Nahbereich ebenfalls (das echte Diorama soll wirken).
    if (peekGroup) peekGroup.visible = !closeUp && !nearDb;
    plotFlagGroup.visible = !nearDb;
    // Freie Pfade: im Dornbirn-Nahbereich ausblenden — die 0.045-Tubes würden
    // sonst wie Riesenrohre über dem Diorama liegen (Chris-Screenshot).
    for (const tr of trails) tr.mesh.visible = !nearDb;

    updateReveal();
    // Flagge: sanftes Flattern um den Mast.
    if (flagFlutter) flagFlutter.rotation.y = Math.sin(performance.now() * 0.0016) * 0.22;
    // Plot-Flaggen + Peil-Leuchten: sanftes Flattern/Pulsieren (Interesse wecken).
    const tNow = performance.now();
    plotFlags.forEach((f, i) => { f.cloth.rotation.y = Math.sin(tNow * 0.0025 + i * 1.3) * 0.25; });
    peekSprites.forEach((sp) => { sp.scale.setScalar(sp.userData.base * (1 + 0.22 * Math.sin(tNow * 0.0016 + sp.userData.phase))); });
    fogMat.uniforms.uTime.value = tNow * 0.001;
    // Wandermodus: Bewegung auf der Oberfläche (Street-View).
    const nowA = performance.now();
    const dt = Math.min(0.05, (nowA - lastT) / 1000);
    lastT = nowA;
    updateWalk(dt);

    renderer.render(scene, camera);
    frames++;
    const nowMs = performance.now();
    if (nowMs - fpsClock >= 1000) {
      fpsNow = Math.round((frames * 1000) / (nowMs - fpsClock));
      frames = 0; fpsClock = nowMs;
    }
  }
  animate();

  // --- Auto-Flight: Seite öffnen → kurzer Überblick → kinematischer Flug nach Dornbirn ---
  // Damit man sofort die 3D-Welt sieht, nicht nur den Globus (Chris, 2026-12-13).
  if (!studio) {
    setTimeout(() => {
      if (!disposed) focusOn(DORNBIRN.lat, DORNBIRN.lng, 1.3, 2800);
    }, 1600);
  }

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
      flyToDornbirn: () => focusOn(DORNBIRN.lat, DORNBIRN.lng, 1.15),
      reset: () => resetView(),
      focusOn: (lat, lng, dist) => focusOn(lat, lng, dist),
      // --- Wandermodus-API (Test + "Einziehen"-Feature) ---
      enterWalk: (lat, lng) => enterWalk(lat, lng),
      exitWalk: () => exitWalk(),
      startTour: () => startTour(),
      stopTour: () => stopTour(),
      // Kamera-Distanz (Co-Debugging mit Chris + Headless-Tests): dist = Abstand
      // zum Erdmittelpunkt (Oberfläche=100, Übersicht≈260).
      distance: () => camera.position.length(),
      setDistance: (v) => { camera.position.setLength(Math.max(v, RADIUS + 0.3)); },
      labelsMode: () => labelsMode,
      heightAt: (lat, lng) => (dbWorld ? dbWorld.heightAt(lat, lng) : 0),
      latLngToV3: (lat, lng, r) => latLngToV3(lat, lng, r),
      radius: RADIUS,
      isFocused: () => focusMode,
      fog: () => fogMat.uniforms.uFog.value,
      setFog: (v) => { fogMat.uniforms.uFog.value = clamp01(v); },
      // Freischalt-Fenster für künftige Level (z. B. Rheintal): Nebel löst sich dort auf.
      unlockArea: (lat, lng, km = 10) => {
        fogMat.uniforms.uReveal2.value.copy(latLngToV3(lat, lng, 1).normalize());
        fogMat.uniforms.uReveal2Cos.value = Math.cos((Math.max(1, km) / 111) * Math.PI / 180);
      },
      // Status (Headless-Tests): Anzahl der Peil-Leuchten + Plot-Flaggen.
      peekCount: () => fogMat.uniforms.uPeekCount.value,
      plotFlagCount: () => plotFlags.length,
      // --- Studio-API (Entwickler-Viewport) ---
      stats: () => ({
        fps: fpsNow,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        objects: scene.children.length,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      }),
      setWireframe: (on) => {
        wireframeOn = !!on;
        scene.traverse((o) => {
          if (!o.isMesh) return;
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
            if ('wireframe' in m) m.wireframe = wireframeOn;
          });
        });
      },
      setPixelRatio: (r) => { renderer.setPixelRatio(r); },
      setFogEnabled: (b) => { fogEnabled = !!b; },
      // --- Level-API (jedes Land = ein Level) ---
      getLevels: () => levels.map((l) => ({ ...l })),
      selectLevel: (id) => selectLevel(id),
      getSelectedLevel: () => selectedLevelId,
      setAutoRotate: (b) => { controls.autoRotate = !!b; },
      updateReveal,
      facingDornbirn: () => camera.position.clone().normalize().dot(dornbirnDir),
    },
    dispose: () => { parallels.dispose(); dispose(); },
  };
}
