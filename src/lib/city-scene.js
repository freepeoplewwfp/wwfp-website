// Free People City — Low-Poly-3D-Szene (Three.js, vanilla).
//
// Schräg-/Vogelperspektive mit OrbitControls (rotieren, zoomen, pannen),
// Klick auf Gebäude → Info-Panel. Warme Abenddämmerung. Bewusst einfach
// gehalten: flache Farben, wenige Lichter, kleine Schatten-Map — läuft auf dem Handy.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ROADS, RIVER } from '../data/city.js';
import { paintGlb } from './glb-colors.js';

const COLORS = {
  sky: 0xf0b98a,
  grass: 0x6f9a55,
  grassPatch: 0x7daa60,
  sand: 0xd8c58e,
  water: 0x4d8dc4,
  road: 0xb9a988,
  wood: 0x8a5a33,
  door: 0x5c4030,
  window: 0xf4e6c8,
  roof: ['#7a4a32', '#8a5a44', '#6e4436', '#946248'],
  plot: 0x9a8a66,
  foliage: ['#4f7d3f', '#5d8a46', '#46743a'],
  stone: 0x9a9a8a,
  fence: 0x7a6a52,
};

// Kleines Canvas-Texture-Hilfswerkzeug (prozedural, keine Bild-Downloads).
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function signTexture(text, { bg = '#f7f1e3', fg = '#3a2c20', w = 512, h = 128 } = {}) {
  return canvasTexture(w, h, (ctx, W, H) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 44;
    ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
    while (ctx.measureText(text).width > W - 40 && size > 18) {
      size -= 2;
      ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
    }
    ctx.fillText(text, W / 2, H / 2 + 2, W - 32);
  });
}

function flatMat(color, opts = {}) {
  return new THREE.MeshLambertMaterial({ color, ...opts });
}

function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

// --- Studio-GLB-Modelle (per Tripo/ComfyUI generiert, ~1 MB komprimiert) ---
// Prozedurales Platzhalter-Bauwerk bleibt sofort sichtbar; sobald das GLB
// geladen ist, ersetzt es die Kinder des selben Groups (Position/Rotation/
// userData.pick bleiben am Group, der Raycast-Pick funktioniert weiter).
const glbCache = new Map();
function loadGlb(name, targetH) {
  const key = `${name}|${targetH}`;
  if (!glbCache.has(key)) {
    glbCache.set(key, new GLTFLoader().loadAsync(`/city/${name}.glb`).then((gltf) => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      root.scale.setScalar(targetH / Math.max(size.y, 0.001));
      const box2 = new THREE.Box3().setFromObject(root);
      root.position.y -= box2.min.y; // auf den Boden
      root.traverse((o) => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      });
      paintGlb(root, name); // leere ComfyUI-Materials → Alice-Farbe
      return root;
    }).catch(() => null));
  }
  return glbCache.get(key);
}

// Gebäude-Typ -> [GLB-Datei, Zielhöhe]. Die realistischen Weiß-Kopien
// (home, house_*, farm, brewery, cottage, shop) sind gelöscht — Chris:
// keine Kopien von der Wirklichkeit, sondern neue Formen. Diese Typs
// bleiben farbig prozedural. Nur Fantasie-Modelle per Daten-Override (b.glb).
function glbFor(b) {
  if (b.glb) return [b.glb, b.glbH || 5];
  return null;
}

function swapInGlb(g, name, targetH) {
  loadGlb(name, targetH).then((root) => {
    if (!root) return; // bleibt prozedural
    // WICHTIG: root wird pro Gebäude geklont — mehrere Häuser teilen sich
    // dasselbe Modell (z. B. 5× house_small). Ohne Klon würde add() das
    // gemeinsame Root-Objekt ins jeweils letzte Gebäude „ziehen".
    // Geometrie/Materialien bleiben geteilt (gedächtnisfreundlich).
    const inst = root.clone(true);
    inst.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const scene = g.parent;
    if (!scene) return;
    g.userData.glbName = name; // Panel: Studio-Modell anzeigen
    g.children.slice().forEach((ch) => g.remove(ch));
    g.add(inst);
  });
}

// Low-Poly-Haus: Kasten + Pyramidendach + Tür + Fenster.
function makeBuilding(b) {
  const g = new THREE.Group();
  const w = 4.2, d = 4.2, h = 2.6, roofH = 1.5;

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flatMat(b.color));
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.78, roofH, 4),
    flatMat(COLORS.roof[Math.abs(hashCode(b.id)) % COLORS.roof.length]),
  );
  roof.position.y = h + roofH / 2 - 0.05;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.12), flatMat(COLORS.door));
  door.position.set(0, 0.7, d / 2 + 0.02);
  g.add(door);

  const win = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.1), flatMat(COLORS.window));
  win.position.set(w * 0.28, h * 0.62, d / 2 + 0.02);
  g.add(win);
  const win2 = win.clone();
  win2.position.x = -w * 0.28;
  g.add(win2);

  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rot || 0;
  g.userData.pick = { type: b.kind, name: b.name, slug: b.slug, description: b.description, chatBadge: b.chatBadge };
  return g;
}

// Bauernhof (Randlage): Scheune + Silo + Stallfluegel + Ackerstreifen.
function makeFarm(b) {
  const g = new THREE.Group();
  const barn = new THREE.Mesh(new THREE.BoxGeometry(7, 3.4, 5), flatMat(b.color || '#a86b3c'));
  barn.position.y = 1.7; barn.castShadow = true; barn.receiveShadow = true; g.add(barn);
  const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.2, 4), flatMat('#6e4436'));
  barnRoof.position.y = 4.4; barnRoof.rotation.y = Math.PI / 4; barnRoof.castShadow = true; g.add(barnRoof);
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 4.6, 12), flatMat('#c2a385'));
  silo.position.set(5.2, 2.3, 0); silo.castShadow = true; g.add(silo);
  const siloTop = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.1, 12), flatMat('#7a4a32'));
  siloTop.position.set(5.2, 5.1, 0); g.add(siloTop);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.6, 3), flatMat('#8a6a48'));
  wing.position.set(-4.6, 1.3, 1.5); wing.castShadow = true; g.add(wing);
  const wingRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.6, 4), flatMat('#8a5a44'));
  wingRoof.position.set(-4.6, 3.3, 1.5); wingRoof.rotation.y = Math.PI / 4; g.add(wingRoof);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), flatMat(0x9a8a4a));
  field.rotation.x = -Math.PI / 2; field.position.set(0, 0.02, -5.5); g.add(field);
  for (let i = -2; i <= 2; i++) {
    const row = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.12, 0.5), flatMat(0x6b4a2f));
    row.position.set(0, 0.1, -3.6 + i * 1.1); g.add(row);
  }
  g.position.set(b.x, 0, b.z); g.rotation.y = b.rot || 0;
  g.userData.pick = { type: 'farm', name: b.name, price: b.price };
  return g;
}

// Herrenhaus (repraesentative Randlage): zweigeschossig, Saulen, Schieferdach.
function makeManor(b) {
  const g = new THREE.Group();
  const w = 9, d = 5.5, h = 5.4;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flatMat('#cfc4a6'));
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.2, d + 0.6), flatMat('#4a5560'));
  roof.position.y = h + 0.5; roof.castShadow = true; g.add(roof);
  for (const x of [-3.2, -1.1, 1.1, 3.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, h, 8), flatMat('#e6ddc4'));
    col.position.set(x, h / 2, d / 2 + 0.15); col.castShadow = true; g.add(col);
    for (const y of [1.6, 3.9]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.1), flatMat(0x35454f));
      win.position.set(x, y, d / 2 + 0.03); g.add(win);
    }
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.12), flatMat('#3a2c20'));
  door.position.set(0, 1.05, d / 2 + 0.04); g.add(door);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 0.2, 1.6), flatMat(COLORS.stone));
  porch.position.set(0, 0.1, d / 2 + 0.9); g.add(porch);
  g.position.set(b.x, 0, b.z); g.rotation.y = b.rot || 0;
  g.userData.pick = { type: 'manor', name: b.name, price: b.price };
  return g;
}

// Schloss (Fantasie, Chris 2026-12-13: keine Real-Kopie — eigene Low-Poly-Form).
// Wachtürme (id wachturm-*) bekommen einen einzelnen Turm statt des Komplexes.
function makeCastle(b) {
  const g = new THREE.Group();
  const stone = flatMat('#efe6d4');
  const stoneD = flatMat('#ddd0b8');
  const roofA = flatMat('#7a9a5a'); // pastelgrün
  const roofB = flatMat('#c47a8a'); // pastellpink
  const doorC = flatMat('#8a5a3a');

  function tower(x, z, r, h, roofCol) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r, h, 8), stone);
    t.position.set(x, h / 2, z); t.castShadow = true; t.receiveShadow = true; g.add(t);
    const r1 = new THREE.Mesh(new THREE.ConeGeometry(r * 1.18, h * 0.42, 8), roofCol);
    r1.position.set(x, h + h * 0.21, z); r1.castShadow = true; g.add(r1);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.1), flatMat('#35454f'));
    win.position.set(x, h * 0.62, z + r * 0.8); g.add(win);
  }

  if (b.id && b.id.startsWith('wachturm')) {
    tower(0, 0, 1.9, 9, roofB);
  } else {
    // Zentralbau
    const keep = new THREE.Mesh(new THREE.BoxGeometry(9, 10, 9), stone);
    keep.position.y = 5; keep.castShadow = true; keep.receiveShadow = true; g.add(keep);
    const kroof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 5, 4), roofA);
    kroof.position.y = 12.4; kroof.rotation.y = Math.PI / 4; kroof.castShadow = true; g.add(kroof);
    // vier Ecktürme
    for (const [dx, dz, i] of [[-6.2, -6.2, 0], [6.2, -6.2, 1], [-6.2, 6.2, 2], [6.2, 6.2, 3]]) {
      tower(dx, dz, 2.1, 12 + (i % 2) * 1.5, i % 2 ? roofB : roofA);
    }
    // Tor
    const gate = new THREE.Mesh(new THREE.BoxGeometry(3, 4.4, 0.8), doorC);
    gate.position.set(0, 2.2, 4.6); gate.castShadow = true; g.add(gate);
    const arch = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.6, 4), stoneD);
    arch.position.set(0, 5.2, 4.6); arch.rotation.y = Math.PI / 4; g.add(arch);
    // Fenster
    for (const y of [5.5, 8]) {
      for (const x of [-2.5, 0, 2.5]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.1), flatMat('#35454f'));
        win.position.set(x, y, 4.55); g.add(win);
      }
    }
  }
  g.position.set(b.x, 0, b.z); g.rotation.y = b.rot || 0;
  g.userData.pick = { type: 'castle', name: b.name, slug: b.slug, description: b.description };
  return g;
}

// Free People Home — größeres, zweigeschossiges Gebäude in der Mitte.
function makeHome(b) {
  const g = new THREE.Group();
  const w = 7, d = 6, h = 4.4;

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flatMat(b.color));
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.8, 2.4, 4), flatMat('#7a4a32'));
  roof.position.y = h + 1.15;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  // zwei Stockwerke Fenster
  for (const x of [-w * 0.3, 0, w * 0.3]) {
    for (const y of [1.3, 3.0]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.1), flatMat(COLORS.window));
      win.position.set(x, y, d / 2 + 0.02);
      g.add(win);
    }
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.9, 0.12), flatMat(COLORS.door));
  door.position.set(0, 0.95, d / 2 + 0.03);
  g.add(door);

  // großes Namensschild
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.1, 0.12),
    new THREE.MeshLambertMaterial({ map: signTexture(b.name, { w: 512, h: 160, bg: '#3a2c20', fg: '#f7f1e3' }) }),
  );
  board.position.set(0, 3.9, d / 2 + 0.1);
  g.add(board);

  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rot || 0;
  g.userData.pick = { type: 'home', name: b.name };
  return g;
}

// Telefonmast: Pfosten + 2 Querarme + blinkendes Emissive-Licht.
function makePole(b) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5, 6), flatMat('#6a5a4a'));
  post.position.y = 2.5;
  post.castShadow = true;
  g.add(post);

  for (const y of [4.4, 3.4]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), flatMat('#6a5a4a'));
    arm.position.y = y;
    g.add(arm);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff5533 }));
    tip.position.set(0.8, y + 0.05, 0);
    g.add(tip);
    const tip2 = tip.clone();
    tip2.position.x = -0.8;
    g.add(tip2);
  }

  g.position.set(b.x, 0, b.z);
  g.userData.pick = { type: 'pole', name: 'Mesh-Mast' };
  return g;
}

// Bauchladen: zwei Räder + Kasten + Sonnendach.
function makeBauchladen(b) {
  const g = new THREE.Group();
  for (const x of [-0.9, 0.9]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 8, 16), flatMat('#4a3a2a'));
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(x, 0.55, 0);
    g.add(wheel);
  }
  const cart = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 1.1), flatMat(b.color));
  cart.position.y = 1.1;
  cart.castShadow = true;
  g.add(cart);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 1.3), flatMat('#d98c5f'));
  roof.position.y = 1.9;
  roof.rotation.z = 0.08;
  g.add(roof);
  const pole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), flatMat(COLORS.wood));
  pole1.position.set(-0.9, 1.45, 0);
  g.add(pole1);
  const pole2 = pole1.clone();
  pole2.position.x = 0.9;
  g.add(pole2);

  // kleines Schild
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.45, 0.05),
    new THREE.MeshLambertMaterial({ map: signTexture('Gratis-Start', { w: 256, h: 96 }) }),
  );
  board.position.set(0, 1.6, 0.6);
  g.add(board);

  g.position.set(b.x, 0, b.z);
  g.userData.pick = { type: 'bauchladen', name: b.name };
  return g;
}

// Leeres For-Sale-Gebäude: flacher Kasten + For-Sale-Schild.
function makeForSale(b, ui) {
  const g = new THREE.Group();
  const w = 3.6, d = 3.6, h = 2.2;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flatMat(b.color));
  body.position.y = h / 2;
  body.receiveShadow = true;
  g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.18, d + 0.3), flatMat('#8a7a5a'));
  roof.position.y = h + 0.09;
  g.add(roof);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), flatMat(COLORS.wood));
  post.position.set(w / 2 + 0.5, 0.7, 0);
  g.add(post);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.6, 0.06),
    new THREE.MeshLambertMaterial({ map: signTexture(ui.forSaleLabel, { w: 256, h: 96, bg: '#f0e0b0', fg: '#5a3a1a' }) }),
  );
  board.position.set(w / 2 + 0.5, 1.5, 0);
  g.add(board);

  g.position.set(b.x, 0, b.z);
  g.userData.pick = { type: 'for-sale', name: b.name };
  return g;
}

function makeTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 5), flatMat(COLORS.wood));
  trunk.position.y = 0.45;
  g.add(trunk);
  const color = COLORS.foliage[Math.floor(Math.random() * 3)];
  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 6), flatMat(color));
  crown.position.y = 1.9;
  crown.castShadow = true;
  g.add(crown);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 6), flatMat(color));
  top.position.y = 2.9;
  top.castShadow = true;
  g.add(top);
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function makeFountain(x, z) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.4, 12), flatMat(COLORS.stone));
  base.position.y = 0.2;
  g.add(base);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.35, 0.15, 12),
    new THREE.MeshLambertMaterial({ color: 0x5a9ad0, transparent: true, opacity: 0.9 }),
  );
  water.position.y = 0.4;
  g.add(water);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.1, 8), flatMat(COLORS.stone));
  pillar.position.y = 1.0;
  g.add(pillar);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.25, 10), flatMat(COLORS.stone));
  top.position.y = 1.6;
  g.add(top);
  g.position.set(x, 0, z);
  return g;
}

// --- Bausteine der Block-Bibliothek (platzierbar) --------------------------
function makeBush() {
  const g = new THREE.Group();
  for (const [x, s] of [[-0.4, 1], [0.35, 0.8], [0.05, 0.6]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.45 * s, 7, 6), flatMat(COLORS.foliage[0]));
    m.position.set(x, 0.35 * s, 0);
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

function makeBench() {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.5), flatMat(COLORS.wood));
  seat.position.y = 0.45; seat.castShadow = true; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.08), flatMat(COLORS.wood));
  back.position.set(0, 0.75, -0.21); g.add(back);
  for (const x of [-0.65, 0.65]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.4), flatMat(COLORS.wood));
    leg.position.set(x, 0.22, 0); g.add(leg);
  }
  return g;
}

function makeLamp() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 6), flatMat(0x3a3a3a));
  pole.position.y = 1.1; g.add(pole);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshLambertMaterial({ color: 0xffe9a8, emissive: 0xffd266, emissiveIntensity: 0.7 }));
  head.position.y = 2.28; g.add(head);
  return g;
}

function makeStall() {
  const g = new THREE.Group();
  const table = new THREE.Mesh(new THREE.BoxGeometry(2, 0.9, 1), flatMat(COLORS.wood));
  table.position.y = 0.45; table.castShadow = true; g.add(table);
  for (const x of [-0.9, 0.9]) for (const z of [-0.4, 0.4]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), flatMat(COLORS.wood));
    leg.position.set(x, 0.25, z); g.add(leg);
  }
  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 1.5), flatMat(i % 2 ? 0xf4f1e8 : 0xc0392b));
    stripe.position.set(-0.78 + i * 0.52, 2.05, 0);
    g.add(stripe);
  }
  for (const x of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2, 5), flatMat(COLORS.wood));
    post.position.set(x, 1, 0.5); g.add(post);
  }
  for (const [x, c] of [[-0.5, 0xd0653a], [0, 0xe8a13a], [0.5, 0x7fb069]]) {
    const good = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), flatMat(c));
    good.position.set(x, 1.02, 0.2); g.add(good);
  }
  return g;
}

function makeHut() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 1.3, 7), flatMat(0xc9b38c));
  body.position.y = 0.65; body.castShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.1, 7), flatMat(0x8a5a3a));
  roof.position.y = 1.85; roof.castShadow = true; g.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.1), flatMat(0x4a3524));
  door.position.set(0, 0.4, 1.12); g.add(door);
  return g;
}

function makeSignpost() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 0.08), flatMat(COLORS.wood));
  pole.position.y = 0.9; g.add(pole);
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(1, 0.26, 0.05), flatMat(0x7a5230));
  s1.position.set(0.35, 1.45, 0); s1.rotation.y = 0.3; g.add(s1);
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.26, 0.05), flatMat(0x8f6236));
  s2.position.set(-0.3, 1.15, 0); s2.rotation.y = -0.35; g.add(s2);
  return g;
}

function makeFence(x1, z1, x2, z2) {
  const g = new THREE.Group();
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const n = Math.floor(len / 0.9);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), flatMat(COLORS.fence));
    post.position.set(x1 + dx * t, 0.35, z1 + dz * t);
    g.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), flatMat(COLORS.fence));
  rail.position.set((x1 + x2) / 2, 0.55, (z1 + z2) / 2);
  rail.rotation.y = Math.atan2(dz, dx);
  g.add(rail);
  return g;
}

// Gartenfeld: 10×10 Baumtomaten-Beete + Fortschritts-Schild + seltene Beete + Kompost.
function makeGarden(b, progress, ui) {
  const g = new THREE.Group();
  const planted = Math.min(progress.planted, progress.total);
  const cols = 10, rows = 10, sx = 0.66, sz = 0.6;

  // Erdbeete (alle Plätze sichtbar), gepflanzte wachsen zu Bäumen.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const px = -((cols - 1) / 2) * sx + c * sx;
      const pz = -((rows - 1) / 2) * sz + r * sz;
      const mound = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.5), flatMat(0x6b4a2f));
      mound.position.set(px, 0.09, pz);
      g.add(mound);
      if (i < planted) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.9, 5), flatMat(COLORS.wood));
        trunk.position.set(px, 0.6, pz);
        trunk.castShadow = true;
        g.add(trunk);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 6), flatMat('#4f7d3f'));
        crown.position.set(px, 1.45, pz);
        crown.castShadow = true;
        g.add(crown);
        for (const [ox, oy] of [[-0.2, 0.2], [0.2, -0.1], [0, 0.45]]) {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), flatMat(0xc0392b));
          fruit.position.set(px + ox, 1.35 + oy, pz);
          g.add(fruit);
        }
      }
    }
  }

  // Fortschritts-Schild mit Balken (nördliche Kante, zum Eingang hin).
  const ratio = planted / progress.total;
  const boardZ = -((rows - 1) / 2) * sz - 1.1;
  const barW = 2.4;
  const boardPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.6, 6), flatMat(COLORS.wood));
  boardPost.position.set(0, 0.8, boardZ);
  g.add(boardPost);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.0, 0.1),
    new THREE.MeshLambertMaterial({ map: signTexture(`${ui.gardenTitle} ${planted}/${progress.total}`, { w: 512, h: 160, bg: '#3a2c20', fg: '#f7f1e3' }) }),
  );
  board.position.set(0, 1.7, boardZ);
  g.add(board);
  const barBg = new THREE.Mesh(new THREE.BoxGeometry(barW, 0.16, 0.05), flatMat(0x2a1f16));
  barBg.position.set(0, 1.12, boardZ + 0.06);
  g.add(barBg);
  if (ratio > 0) {
    const barFill = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.1, barW * ratio), 0.16, 0.05), flatMat(0x6ab04c));
    barFill.position.set(-(barW / 2) + (barW * ratio) / 2, 1.12, boardZ + 0.06);
    g.add(barFill);
  }

  // Beete für seltene Pflanzen (Hochbeete im östlichen Streifen).
  [[-1.2, 0xb5654f], [1.2, 0xcaa46a]].forEach(([bz, pc]) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.35, 0.9), flatMat(COLORS.wood));
    bed.position.set(3.9, 0.18, bz);
    bed.castShadow = true;
    g.add(bed);
    for (let k = 0; k < 4; k++) {
      const plant = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), flatMat(k % 2 ? 0x9a4f7d : pc));
      plant.position.set(3.65 + k * 0.17, 0.45, bz);
      g.add(plant);
    }
  });

  // Komposthaufen (Südost-Ecke).
  const compost = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.9, 8), flatMat(0x5a4632));
  compost.position.set(3.9, 0.45, 2.6);
  compost.castShadow = true;
  g.add(compost);

  g.position.set(b.x, 0, b.z);
  g.userData.pick = { type: 'garden', name: b.name };
  return g;
}

// Wanderbarer Avatar: kleiner Low-Poly-Mensch (WWFP-Grün) + Namensschild.
function makeAvatar() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.15, 10), flatMat('#3f7d5a'));
  body.position.y = 0.72; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), flatMat('#e8c9a8'));
  head.position.y = 1.55; head.castShadow = true; g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), flatMat('#2e5d46'));
  cap.position.y = 1.58; g.add(cap);
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.05),
    new THREE.MeshLambertMaterial({ map: signTexture('Du', { w: 128, h: 64, bg: '#3a2c20', fg: '#f7f1e3' }) }));
  tag.position.y = 2.05; g.add(tag);
  return g;
}

/**
 * Baut die Szene in `container`.
 * data: { buildings[], plots[] } aus buildCityData()
 * lang: Sprachcode für shop-Links
 * ui:   i18n-Strings
 */
export function createCityScene(container, { data, lang, ui }) {
  const panel = document.getElementById('city-panel');
  const panelTitle = panel.querySelector('.city-panel-title');
  const panelText = panel.querySelector('.city-panel-text');
  const panelActions = panel.querySelector('.city-panel-actions');

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 60, 190);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  camera.position.set(30, 32, 42);

  // Warmes Dämmerungslicht.
  const hemi = new THREE.HemisphereLight(0xffd9b0, 0x6a5a4a, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb870, 1.6);
  sun.position.set(-18, 18, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -95;
  sun.shadow.camera.right = 95;
  sun.shadow.camera.top = 95;
  sun.shadow.camera.bottom = -95;
  scene.add(sun);

  // --- Landschaft (Neue Erde: grosse Welt, Wald, Strassen, Fluss) ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), flatMat(COLORS.grass));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  [[-16, -12, 7], [12, -14, 6], [-22, 4, 5], [22, 8, 5], [0, 3, 9]].forEach(([x, z, r]) => {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(r, 10), flatMat(COLORS.grassPatch));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0.012, z);
    scene.add(patch);
  });

  // Wald (daten-gesteuert, grosse Welt drumherum).
  (data.forest || []).forEach((f) => scene.add(makeTree(f.x, f.z, f.s)));

  // Strassen (Hauptweg Nord-Sued + Dorfweg Ost-West).
  ROADS.forEach((r) => {
    const dx = r.x2 - r.x1, dz = r.z2 - r.z1;
    const len = Math.hypot(dx, dz);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(r.w, len), flatMat(COLORS.road));
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = Math.atan2(dx, dz);
    road.position.set((r.x1 + r.x2) / 2, 0.02, (r.z1 + r.z2) / 2);
    road.receiveShadow = true;
    scene.add(road);
  });

  // Fluss im Sueden (Donau-Andeutung) + Sandkaeten.
  const riverZ = (RIVER.z1 + RIVER.z2) / 2, riverH = RIVER.z2 - RIVER.z1;
  const bank1 = new THREE.Mesh(new THREE.PlaneGeometry(220, 2), flatMat(COLORS.sand));
  bank1.rotation.x = -Math.PI / 2; bank1.position.set(0, 0.015, RIVER.z1 - 1); bank1.receiveShadow = true; scene.add(bank1);
  const bank2 = new THREE.Mesh(new THREE.PlaneGeometry(220, 2), flatMat(COLORS.sand));
  bank2.rotation.x = -Math.PI / 2; bank2.position.set(0, 0.015, RIVER.z2 + 1); bank2.receiveShadow = true; scene.add(bank2);
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(220, riverH),
    new THREE.MeshLambertMaterial({ color: COLORS.water, transparent: true, opacity: 0.92 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.05, riverZ);
  scene.add(water);

  // Bruecken ueber den Fluss (an den Strassen-Kreuzungen).
  RIVER.bridgeX.forEach((bx) => {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, riverH + 2), flatMat(COLORS.wood));
    bridge.position.set(bx, 0.25, riverZ);
    bridge.castShadow = true;
    scene.add(bridge);
  });

  // Bäume.
  const treeSpots = [
    [-26, -10, 1.1], [-28, 2, 0.9], [-24, 10, 1.0], [-18, 12, 0.85],
    [-11, 12, 1.0], [7, 12, 0.9], [15, 12, 1.05], [23, 10, 0.9],
    [27, 2, 1.1], [26, -12, 0.95], [-27, -16, 1.0], [19, -15, 0.9],
    [-17, -17, 1.05], [5, -16, 0.85], [-4, -17, 1.0], [-23, -5, 0.9],
    [22, -6, 1.0], [-20, 14, 0.95], [20, 14, 1.0],
  ];
  treeSpots.forEach(([x, z, s]) => scene.add(makeTree(x, z, s)));

  // Brunnen auf dem Dorfplatz.
  scene.add(makeFountain(0, 1.5));

  // Blumen-Flecken.
  const FLOWER = [0xd98c5f, 0xcaa46a, 0xb5654f];
  [[-6, 4], [6, 4], [-3, 7], [3, 7], [9, 2], [-9, 2], [0, 5], [-14, 7], [14, 7], [0, 9.5],
   [-7, 9], [7, 9], [-12, 9], [12, 9], [0, 10.5], [-4, 12.5], [4, 12.5], [-9, 12], [9, 12], [0, 13]]
    .forEach(([x, z], i) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.25), flatMat(FLOWER[i % 3]));
      f.position.set(x, 0.15, z);
      scene.add(f);
    });

  // Wegsteine.
  for (let z = 2; z <= 14; z += 1.5) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.5), flatMat(COLORS.stone));
    stone.position.set((z % 3 === 0 ? 0.3 : -0.3), 0.04, z);
    scene.add(stone);
  }

  // Zaun um unser Grundstück (Brennerei + Mühle & Lager + Garten).
  scene.add(makeFence(-19.5, -8, -9.5, -8));
  scene.add(makeFence(-19.5, -8, -19.5, 8.6));
  scene.add(makeFence(-19.5, 8.6, -9.5, 8.6));
  scene.add(makeFence(-9.5, -8, -9.5, 8.6));

  // --- Gebäude (daten-gesteuert) ------------------------------------------
  const pickables = [];
  const blinkTips = [];
  data.buildings.forEach((b) => {
    let g;
    if (b.kind === 'home') g = makeHome(b);
    else if (b.kind === 'garden') g = makeGarden(b, ui.gardenProgress, ui);
    else if (b.kind === 'pole') g = makePole(b);
    else if (b.kind === 'bauchladen') g = makeBauchladen(b);
    else if (b.kind === 'for-sale') g = makeForSale(b, ui);
    else if (b.kind === 'farm') g = makeFarm(b);
    else if (b.kind === 'manor') g = makeManor(b);
    else if (b.kind === 'castle') g = makeCastle(b);
    else g = makeBuilding(b);
    // blinkende Lichter an Masten sammeln
    if (b.kind === 'pole') {
      g.traverse((o) => { if (o.geometry?.type === 'SphereGeometry') blinkTips.push(o); });
    }
    // Chat-Schild für Mitglieder mit App
    if (b.kind === 'house' && b.chatBadge) {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.55, 0.06),
        new THREE.MeshLambertMaterial({ map: signTexture('Free People Chat', { w: 320, h: 96, bg: '#3a2c20', fg: '#d98c5f' }) }),
      );
      board.position.set(0, 3.2, 2.3);
      g.add(board);
    }
    scene.add(g);
    pickables.push(g);
    // Studio-Modelle asynchron nachladen (Platzhalter bleibt bis dahin).
    const glb = glbFor(b);
    if (glb) swapInGlb(g, glb[0], glb[1]);
  });
  data.plots.forEach((p) => {
    const g = new THREE.Group();
    const dirt = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), flatMat(COLORS.plot));
    dirt.rotation.x = -Math.PI / 2;
    dirt.position.y = 0.02;
    dirt.receiveShadow = true;
    g.add(dirt);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6), flatMat(COLORS.wood));
    post.position.set(1.4, 0.55, 1.2);
    g.add(post);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.55, 0.06),
      new THREE.MeshLambertMaterial({ map: signTexture(ui.plotLabel, { w: 256, h: 96 }) }),
    );
    board.position.set(1.4, 1.15, 1.2);
    board.rotation.y = -0.35;
    g.add(board);
    g.position.set(p.x, 0, p.z);
    g.userData.pick = { type: 'plot', name: ui.plotLabel };
    scene.add(g);
    pickables.push(g);
  });

  // --- Steuerung -----------------------------------------------------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 2);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 10;
  controls.maxDistance = 130;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = 1.35;
  controls.update();

  // --- Avatar (wanderbar) --------------------------------------------------
  const avatar = makeAvatar();
  avatar.position.set(6, 0, 14);
  scene.add(avatar);
  const keys = {};
  const keyDown = (e) => { keys[e.key.toLowerCase()] = true; if (e.key === 'Escape') clearBlock(); };
  const keyUp = (e) => { keys[e.key.toLowerCase()] = false; };
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  const AV_SPEED = 6; // Einheiten pro Sekunde
  const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _mv = new THREE.Vector3();
  const _UP = new THREE.Vector3(0, 1, 0);

  // --- Baustein-Bibliothek (Blöcke platzieren) -----------------------------
  const placedGroup = new THREE.Group();
  scene.add(placedGroup);
  const BLOCK_DEFS = {
    tree: { build: () => makeTree(0, 0, 1) },
    bush: { build: makeBush },
    bench: { build: makeBench },
    lamp: { build: makeLamp },
    stall: { build: makeStall },
    hut: { build: makeHut },
    sign: { build: makeSignpost },
  };
  let ghost = null;
  let activeBlock = null;
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const _gp = new THREE.Vector3();

  function setBlock(id) {
    clearBlock();
    if (!id || !BLOCK_DEFS[id]) return;
    activeBlock = id;
    ghost = BLOCK_DEFS[id].build();
    ghost.traverse((o) => {
      if (o.material) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.45;
      }
    });
    ghost.visible = false;
    scene.add(ghost);
  }
  function clearBlock() {
    if (ghost) {
      scene.remove(ghost);
      ghost.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      ghost = null;
    }
    activeBlock = null;
  }
  function placeAt(id, x, z) {
    const b = BLOCK_DEFS[id].build();
    b.position.set(x, 0, z);
    b.userData.pick = {
      type: 'placed',
      block: id,
      ref: b,
      name: (ui.blockNames && ui.blockNames[id]) || 'Baustein',
    };
    placedGroup.add(b);
  }

  // --- Klick/Panel ---------------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0, downY = 0;

  function panelAction(label, href) {
    const a = document.createElement('a');
    a.className = 'city-panel-btn';
    a.textContent = label;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    panelActions.appendChild(a);
  }

  // Debug: Szene für CDP-Prüfung exponieren (nur Entwicklung nützlich, klein).
  window.__cityDebug = { scene, glbCache, camera, controls };

  function showPanel(pick) {
    panelActions.innerHTML = '';
    panelTitle.textContent = pick.name;
    switch (pick.type) {
      case 'home':
        panelText.textContent = ui.homeText;
        panelAction(ui.homeDonate, `/${lang}/support`);
        break;
      case 'brennerei':
        panelText.textContent = pick.description || ui.breweryText;
        panelAction(ui.shopVisit, `/${lang}/shop/${pick.slug}`);
        break;
      case 'garden':
        panelText.textContent = ui.gardenText;
        panelAction(ui.gardenCta, `/${lang}/support#garten`);
        break;
      case 'annex':
        panelText.textContent = ui.annexText;
        break;
      case 'connect':
        panelText.textContent = ui.connectText;
        panelAction(ui.connectApp, `/${lang}/contact`);
        break;
      case 'fanartikel':
        panelText.textContent = ui.fanText;
        panelAction(ui.fanVisit, `/${lang}/gifts`);
        break;
      case 'kargdesign':
        panelText.textContent = ui.kargText;
        break;
      case 'grapheneos':
        panelText.textContent = ui.grapheneosText;
        break;
      case 'for-sale':
        panelText.textContent = ui.forSaleText;
        panelAction(ui.forSaleCta, `/${lang}/shop#registrieren`);
        break;
      case 'bauchladen':
        panelText.textContent = ui.bauchText;
        break;
      case 'pole':
        panelText.textContent = ui.poleText;
        break;
      case 'house':
        panelText.textContent = pick.chatBadge ? ui.houseChatText : ui.memberText;
        break;
      case 'farm':
        panelText.textContent = ui.farmText;
        panelAction(ui.landCta, `/${lang}/contact`);
        break;
      case 'manor':
        panelText.textContent = ui.manorText;
        panelAction(ui.landCta, `/${lang}/contact`);
        break;
      case 'castle':
        panelText.textContent = pick.description || ui.memberText;
        panelAction(ui.landCta, `/${lang}/contact`);
        break;
      case 'tent':
        panelText.textContent = pick.description || ui.memberText;
        break;
      case 'placed':
        panelText.textContent = ui.placedText;
        {
          const del = document.createElement('button');
          del.className = 'city-panel-btn';
          del.type = 'button';
          del.textContent = ui.deleteCta;
          del.addEventListener('click', () => {
            placedGroup.remove(pick.ref);
            pick.ref.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
            hidePanel();
          });
          panelActions.appendChild(del);
        }
        break;
      default:
        panelText.textContent = ui.memberText;
    }
    panel.hidden = false;
  }

  function hidePanel() { panel.hidden = true; }
  panel.querySelector('.city-panel-close').addEventListener('click', hidePanel);

  function pickAt(cx, cy) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !o.userData.pick) o = o.parent;
    return o ? o.userData.pick : null;
  }

  function onPointerDown(e) { downX = e.clientX; downY = e.clientY; }
  function onPointerUp(e) {
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (dist > 6) return;
    if (activeBlock) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(groundPlane, _gp) && Math.hypot(_gp.x, _gp.z) < 100) {
        placeAt(activeBlock, _gp.x, _gp.z);
      }
      return;
    }
    const pick = pickAt(e.clientX, e.clientY);
    if (pick) showPanel(pick); else hidePanel();
  }
  function onPointerMove(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
    if (activeBlock) {
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.ray.intersectPlane(groundPlane, _gp);
      if (hit) { ghost.visible = true; ghost.position.set(hit.x, 0, hit.z); }
      else ghost.visible = false;
      renderer.domElement.style.cursor = 'crosshair';
      return;
    }
    renderer.domElement.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab';
  }
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  function onContextMenu(e) { e.preventDefault(); clearBlock(); }
  renderer.domElement.addEventListener('contextmenu', onContextMenu);

  // --- Resize ---------------------------------------------------------------
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // --- Studio (Themes: Landschaft / Pflanzen / Materialien) ----------------
  const hexOf = (c) => new THREE.Color(c).getHex();
  const reg = {};
  const roleForHex = (hex) => {
    if (hex === hexOf(COLORS.grass)) return 'grass';
    if (hex === hexOf(COLORS.grassPatch)) return 'grassPatch';
    if (hex === hexOf(COLORS.sand)) return 'sand';
    if (hex === hexOf(COLORS.water)) return 'water';
    if (hex === hexOf(COLORS.road)) return 'road';
    if (hex === hexOf(COLORS.wood)) return 'wood';
    if (hex === hexOf(COLORS.fence)) return 'fence';
    if (hex === hexOf(COLORS.stone)) return 'stone';
    if (hex === hexOf(COLORS.plot)) return 'plot';
    if (COLORS.foliage.map(hexOf).includes(hex)) return 'foliage';
    if (COLORS.roof.map(hexOf).includes(hex)) return 'roof';
    return null;
  };
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (!m || !m.color || m.map) return;
      const r = roleForHex(m.color.getHex());
      if (r) (reg[r] = reg[r] || []).push(m);
    });
  });
  const THEMES = {
    dusk: {
      sky: 0xf0b98a, grass: 0x6f9a55, grassPatch: 0x7daa60, sand: 0xd8c58e,
      water: 0x4d8dc4, road: 0xb9a988, wood: 0x8a5a33, fence: 0x7a6a52,
      stone: 0x9a9a8a, plot: 0x9a8a66,
      foliage: ['#4f7d3f', '#5d8a46', '#46743a'],
      roof: ['#7a4a32', '#8a5a44', '#6e4436', '#946248'],
      hemiSky: 0xffd9b0, hemiGround: 0x6a5a4a, hemiInt: 0.9, sunColor: 0xffb870, sunInt: 1.6,
      fog: [60, 190],
    },
    day: {
      sky: 0x9ec9e8, grass: 0x79a85e, grassPatch: 0x86b868, sand: 0xd8c58e,
      water: 0x4d8dc4, road: 0xb9a988, wood: 0x8a5a33, fence: 0x7a6a52,
      stone: 0x9a9a8a, plot: 0x9a8a66,
      foliage: ['#5f9a4a', '#6fae54', '#548a40'],
      roof: ['#7a4a32', '#8a5a44', '#6e4436', '#946248'],
      hemiSky: 0xbfdfff, hemiGround: 0x7a8a6a, hemiInt: 1.0, sunColor: 0xfff2d8, sunInt: 1.8,
      fog: [70, 210],
    },
    autumn: {
      sky: 0xe8b58a, grass: 0x8a8a4a, grassPatch: 0x9a9a55, sand: 0xd0b880,
      water: 0x4d86b4, road: 0xb09878, wood: 0x7a4a2a, fence: 0x6a5a42,
      stone: 0x8a8a7a, plot: 0x8a7a56,
      foliage: ['#c07030', '#b85a28', '#d08838', '#a84a20'],
      roof: ['#7a4a32', '#8a5a44', '#6e4436', '#946248'],
      hemiSky: 0xffd0a0, hemiGround: 0x6a5040, hemiInt: 0.85, sunColor: 0xffa050, sunInt: 1.5,
      fog: [55, 180],
    },
    winter: {
      sky: 0xdce8f0, grass: 0xe8eef0, grassPatch: 0xdce6ec, sand: 0xe8e4dc,
      water: 0x6a9ac4, road: 0xcfc8b8, wood: 0x6a4a30, fence: 0x8a8a80,
      stone: 0xb0b0a8, plot: 0xb8b8b0,
      foliage: ['#e8eef0', '#dce6ec', '#cfd8dc'],
      roof: ['#8a5a44', '#7a4a36', '#6e4438', '#845640'],
      hemiSky: 0xe8f0f8, hemiGround: 0xb8c0c8, hemiInt: 0.9, sunColor: 0xfff8e8, sunInt: 1.3,
      fog: [65, 200],
    },
  };
  const setRole = (role, val) => {
    const arr = reg[role];
    if (!arr) return;
    if (Array.isArray(val)) arr.forEach((m, i) => m.color.set(val[i % val.length]));
    else arr.forEach((m) => m.color.set(val));
  };
  function applyTheme(id) {
    const th = THEMES[id];
    if (!th) return;
    scene.background.set(th.sky);
    if (scene.fog) { scene.fog.color.set(th.sky); scene.fog.near = th.fog[0]; scene.fog.far = th.fog[1]; }
    hemi.color.set(th.hemiSky); hemi.groundColor.set(th.hemiGround); hemi.intensity = th.hemiInt;
    sun.color.set(th.sunColor); sun.intensity = th.sunInt;
    ['grass', 'grassPatch', 'sand', 'water', 'road', 'wood', 'fence', 'stone', 'plot', 'foliage', 'roof']
      .forEach((r) => setRole(r, th[r]));
  }
  function applyThemePartial(p) {
    Object.entries(p || {}).forEach(([r, v]) => setRole(r, v));
  }

  // --- Render-Loop (Wasser schimmert, Masten blinken) ------------------------
  const waterMat = water.material;
  const baseWater = new THREE.Color(COLORS.water);
  const t0 = performance.now();
  let lastT = t0;
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    controls.update();
    const t = (now - t0) / 1000;
    // Avatar bewegen (WASD/Pfeile) — Kamera und Target folgen.
    camera.getWorldDirection(_fwd); _fwd.y = 0; _fwd.normalize();
    _right.crossVectors(_fwd, _UP);
    _mv.set(0, 0, 0);
    if (keys['w'] || keys['arrowup']) _mv.add(_fwd);
    if (keys['s'] || keys['arrowdown']) _mv.sub(_fwd);
    if (keys['d'] || keys['arrowright']) _mv.add(_right);
    if (keys['a'] || keys['arrowleft']) _mv.sub(_right);
    if (_mv.lengthSq() > 0) {
      _mv.normalize().multiplyScalar(AV_SPEED * dt);
      const nx = avatar.position.x + _mv.x, nz = avatar.position.z + _mv.z;
      if (Math.hypot(nx, nz) < 100) {
        const ddx = nx - avatar.position.x, ddz = nz - avatar.position.z;
        avatar.position.x = nx; avatar.position.z = nz;
        avatar.rotation.y = Math.atan2(ddx, ddz);
        controls.target.x += ddx; controls.target.z += ddz;
        camera.position.x += ddx; camera.position.z += ddz;
      }
    }
    waterMat.color.copy(baseWater).offsetHSL(0, 0, Math.sin(t * 0.8) * 0.015);
    blinkTips.forEach((o, i) => {
      const m = o.material;
      const on = Math.sin(t * 2 + i) > 0;
      m.color.setHex(on ? 0xff5533 : 0x552211);
    });
    renderer.render(scene, camera);
  });

  return {
    view: { camera, controls, scene, renderer, avatar, blocks: { set: setBlock, clear: clearBlock, place: placeAt, ids: Object.keys(BLOCK_DEFS) }, theme: { apply: applyTheme, partial: applyThemePartial, presets: Object.keys(THEMES) } },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      clearBlock();
      controls.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    },
  };
}
