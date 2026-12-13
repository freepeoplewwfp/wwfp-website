// Alice im Wunderland — Asset-Bibliothek (prozedural, Tripo-kompatibel).
// Erzeugt public/globe/assets/*.glb — jedes Element einzeln, <200KB,
// saubere Meshes, die Chris in Tripo importieren und anfassen kann.
import * as THREE from 'three';
// Node-Polyfill für den GLTFExporter (wir haben keine Texturen, Stub reicht)
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    result;
    onloadend;
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((b) => {
        this.result = b;
        if (this.onloadend) this.onloadend();
      });
    }
    readAsDataURL() { throw new Error('no textures expected'); }
  };
}
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public/globe/assets');
fs.mkdirSync(OUT, { recursive: true });

const M = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...extra });

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
function cone(r, h, seg, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}
function cyl(rt, rb, h, seg, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}
function sphere(r, mat, x = 0, y = 0, z = 0, squash = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
  m.position.set(x, y, z);
  m.scale.y = squash;
  return m;
}

// --- 1. Wiese: sanft gewelltes Grasfeld ---
function wiese() {
  const g = new THREE.PlaneGeometry(2, 2, 14, 14);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, Math.sin(x * 2.1) * Math.cos(y * 1.7) * 0.05);
  }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, M(0x9be08a));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// --- 2. Busch: geclumperte Low-Poly-Kugeln ---
function busch() {
  const g = new THREE.Group();
  const c1 = M(0x6bcb77), c2 = M(0x4a9e5c);
  g.add(sphere(0.42, c1, 0, 0.35, 0, 0.8));
  g.add(sphere(0.3, c2, 0.34, 0.26, 0.1, 0.85));
  g.add(sphere(0.28, c1, -0.3, 0.24, -0.08, 0.9));
  g.add(sphere(0.24, c2, 0.05, 0.22, -0.3, 0.85));
  return g;
}

// --- 3. Wald: drei Low-Poly-Tannen mit Stämmen ---
function wald() {
  const g = new THREE.Group();
  const leaf = M(0x4db36a), leaf2 = M(0x3d8b47), wood = M(0x8a5a3b);
  const tree = (x, z, s) => {
    const t = new THREE.Group();
    t.add(cyl(0.06 * s, 0.08 * s, 0.3 * s, 6, wood, 0, 0.15 * s, 0));
    t.add(cone(0.3 * s, 0.5 * s, 6, leaf, 0, 0.5 * s, 0));
    t.add(cone(0.22 * s, 0.4 * s, 6, leaf2, 0, 0.78 * s, 0));
    t.position.set(x, 0, z);
    return t;
  };
  g.add(tree(-0.45, 0.1, 1.0), tree(0.4, -0.15, 0.85), tree(0.05, 0.45, 0.7));
  return g;
}

// --- 4. Pfad: gewundener Trampelpfad aus Platten ---
function pfad() {
  const g = new THREE.Group();
  const stone = M(0xe8d5a3), stone2 = M(0xc4a96a);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = (t - 0.5) * 2;
    const z = Math.sin(t * Math.PI * 1.5) * 0.25;
    const s = box(0.22, 0.03, 0.3, i % 2 ? stone : stone2, x, 0.015, z);
    s.rotation.y = Math.cos(t * Math.PI * 1.5) * 0.3;
    g.add(s);
  }
  return g;
}

// --- 5. Straße: Asphaltband mit Mittelmarkierung ---
function strasse() {
  const g = new THREE.Group();
  g.add(box(2.4, 0.04, 0.7, M(0x5a6472), 0, 0.02, 0));
  const dash = M(0xf0e68c);
  for (let x = -1; x <= 1; x += 0.5) g.add(box(0.25, 0.045, 0.05, dash, x, 0.02, 0));
  return g;
}

// --- 6. Schloss: pastellig, 5 Türme, Torbogen ---
function schloss() {
  const g = new THREE.Group();
  const wall = M(0xf3e3f7), wallDark = M(0xd9bce6), roof = M(0xa86cc9), stone = M(0xbfa6d4);
  g.add(box(1.6, 0.9, 1.2, wall, 0, 0.45, 0));
  // 4 Ecktürme + Mittel-turm
  for (const [x, z, h] of [[-0.8, -0.6, 1.5], [0.8, -0.6, 1.5], [-0.8, 0.6, 1.5], [0.8, 0.6, 1.5], [0, 0, 1.9]]) {
    g.add(cyl(0.22, 0.26, h, 8, x === 0 ? wallDark : wall, x, h / 2, z));
    g.add(cone(0.32, 0.5, 8, roof, x, h + 0.25, z));
  }
  // Tor
  g.add(box(0.4, 0.55, 0.15, stone, 0, 0.275, 0.62));
  g.add(cyl(0.2, 0.2, 0.1, 8, stone, 0, 0.55, 0.62));
  // Zinnen
  for (let x = -0.6; x <= 0.6; x += 0.3) g.add(box(0.12, 0.12, 0.12, stone, x, 0.96, 0.56));
  return g;
}

// --- 7. Haus: Fachwerk-Ton, Satteldach, Tür + Fenster ---
function haus() {
  const g = new THREE.Group();
  const wall = M(0xf5e6d3), roof = M(0xd4956b), wood = M(0x8a5a3b), dark = M(0x6b4a2f);
  g.add(box(1.1, 0.75, 0.9, wall, 0, 0.375, 0));
  // Satteldach: zwei geneigte Platten
  const r1 = box(0.68, 0.06, 1.05, roof, -0.3, 0.92, 0);
  r1.rotation.z = 0.72;
  const r2 = box(0.68, 0.06, 1.05, roof, 0.3, 0.92, 0);
  r2.rotation.z = -0.72;
  g.add(r1, r2);
  g.add(box(0.26, 0.44, 0.06, dark, 0, 0.22, 0.46)); // Tür
  g.add(box(0.2, 0.2, 0.06, M(0xbfe3f2), -0.35, 0.4, 0.46)); // Fenster
  g.add(box(0.2, 0.2, 0.06, M(0xbfe3f2), 0.35, 0.4, 0.46));
  g.add(cyl(0.08, 0.1, 0.3, 6, wood, 0.4, 1.15, -0.2)); // Schornstein
  return g;
}

// --- 8. Figur: Hase (weiss, Alice-Stil) ---
function figurHase() {
  const g = new THREE.Group();
  const white = M(0xf7f7fb), pink = M(0xe8b8d0);
  g.add(sphere(0.3, white, 0, 0.28, 0, 1.1)); // Körper
  g.add(sphere(0.2, white, 0, 0.68, 0.05, 0.95)); // Kopf
  g.add(sphere(0.05, pink, 0.05, 0.7, 0.24)); // Nase
  g.add(sphere(0.05, M(0x333344), -0.09, 0.72, 0.18)); // Auge
  g.add(sphere(0.05, M(0x333344), 0.09, 0.72, 0.18));
  // Ohren
  const e1 = cyl(0.04, 0.06, 0.32, 6, white, -0.08, 0.95, 0.02);
  e1.rotation.z = 0.18;
  const e2 = cyl(0.04, 0.06, 0.32, 6, white, 0.06, 0.95, 0.02);
  e2.rotation.z = -0.12;
  const ei1 = cyl(0.02, 0.03, 0.2, 6, pink, -0.08, 0.95, 0.035);
  ei1.rotation.z = 0.18;
  const ei2 = cyl(0.02, 0.03, 0.2, 6, pink, 0.06, 0.95, 0.035);
  ei2.rotation.z = -0.12;
  g.add(e1, e2, ei1, ei2);
  g.add(sphere(0.07, white, 0, 0.2, -0.28, 0.8)); // Schwanz
  for (const x of [-0.12, 0.12]) g.add(cyl(0.045, 0.05, 0.12, 6, white, x, 0.06, 0.1)); // Pfoten
  return g;
}

const ASSETS = [
  ['wiese', wiese, 'Wiese — sanft gewelltes Grasfeld'],
  ['busch', busch, 'Busch — geclumperte Low-Poly-Hecke'],
  ['wald', wald, 'Wald — drei Low-Poly-Tannen'],
  ['pfad', pfad, 'Pfad — gewundener Trampelpfad aus Platten'],
  ['strasse', strasse, 'Strasse — Asphaltband mit Markierung'],
  ['schloss', schloss, 'Schloss — pastellig, 5 Tuerme, Torbogen'],
  ['haus', haus, 'Haus — Satteldach, Tuere und Fenster'],
  ['figur-hase', figurHase, 'Figur Hase — weiss, Alice-Staffage'],
];

const exporter = new GLTFExporter();
let done = 0;
for (const [name, build, desc] of ASSETS) {
  const root = build();
  // Nach zentralem Grund ausrichten (Y=0)
  const box = new THREE.Box3().setFromObject(root);
  root.position.y -= box.min.y;
  exporter.parse(
    root,
    (buf) => {
      const file = path.join(OUT, `${name}.glb`);
      fs.writeFileSync(file, Buffer.from(buf));
      done++;
      console.log(`${name}.glb  ${Math.round(fs.statSync(file).size / 1024)} KB`);
      if (done === ASSETS.length) {
        console.log('FERTIG — Alle 8 Assets erzeugt.');
      }
    },
    (err) => console.error(`FEHLER ${name}:`, err.message),
    { binary: true }
  );
}
// Metadaten für die Library-Seite
fs.writeFileSync(
  path.join(OUT, 'assets.json'),
  JSON.stringify(
    ASSETS.map(([name, , desc]) => ({ name, desc, glb: `/globe/assets/${name}.glb` })),
    null,
    2
  )
);
await new Promise((r) => setTimeout(r, 2000));
