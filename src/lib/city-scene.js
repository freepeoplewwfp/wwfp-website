// Free People City — Low-Poly-3D-Szene (Three.js, vanilla).
//
// Schräg-/Vogelperspektive mit OrbitControls (rotieren, zoomen, pannen),
// Klick auf Gebäude/Grundstücke → Info-Panel. Bewusst einfach gehalten:
// flache Farben, wenige Lichter, kleine Schatten-Map — läuft auf dem Handy.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const COLORS = {
  sky: 0xcfe3ee,
  grass: 0x7fae62,
  grassPatch: 0x8cb86e,
  sand: 0xd8c58e,
  water: 0x4d8dc4,
  road: 0xb9a988,
  wood: 0x8a5a33,
  door: 0x5c4030,
  window: 0xf4e6c8,
  roof: ['#7a4a32', '#8a5a44', '#6e4436', '#946248'],
  plot: 0x9a8a66,
  foliage: ['#4f7d3f', '#5d8a46', '#46743a'],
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
    // Naive Zeilenumbruch, falls der Text zu breit ist.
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

// Low-Poly-Haus: Kasten + Pyramidendach + Tür + Fenster (Shop: + Schild).
function makeBuilding(b) {
  const g = new THREE.Group();
  const isShop = b.kind === 'shop';
  const w = isShop ? 5 : 4;
  const d = isShop ? 5 : 4;
  const h = isShop ? 3.1 : 2.4;
  const roofH = isShop ? 1.9 : 1.4;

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

  if (isShop) {
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 0.5), flatMat('#7d6a58'));
    chimney.position.set(-w * 0.3, h + 0.7, -d * 0.25);
    chimney.castShadow = true;
    g.add(chimney);

    // Schild: Pfosten + Tafel mit dem Shop-Namen.
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6), flatMat(COLORS.wood));
    post.position.set(w / 2 + 0.55, 0.8, d / 2 - 0.4);
    g.add(post);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.8, 0.1),
      new THREE.MeshLambertMaterial({ map: signTexture(b.name, { w: 512, h: 160 }) }),
    );
    board.position.set(w / 2 + 0.55, 1.75, d / 2 - 0.4);
    board.castShadow = true;
    g.add(board);
  }

  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rot || 0;
  g.userData.pick = { type: b.kind, name: b.name, slug: b.slug, description: b.description };
  return g;
}

// Leeres Grundstück mit dezentem „For Sale"-Schild.
function makePlot(p, plotLabel) {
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
    new THREE.MeshLambertMaterial({ map: signTexture(plotLabel, { w: 256, h: 96 }) }),
  );
  board.position.set(1.4, 1.15, 1.2);
  board.rotation.y = -0.35;
  g.add(board);

  g.position.set(p.x, 0, p.z);
  g.rotation.y = p.rot || 0;
  g.userData.pick = { type: 'plot', name: plotLabel };
  return g;
}

function makeTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 5), flatMat(COLORS.wood));
  trunk.position.y = 0.45;
  g.add(trunk);
  const color = COLORS.foliage[Math.random() < 0.5 ? 0 : Math.floor(Math.random() * 3)];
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

function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

/**
 * Baut die Szene in `container` (Element).
 * data: { buildings: [...], plots: [...] } aus buildCityData()
 * lang: Sprachcode für shop-Links
 * ui:   { plotLabel, close, shopVisit, memberText, plotText, plotCta, contactHref }
 * Rückgabe: { dispose() }
 */
export function createCityScene(container, { data, lang, ui }) {
  const panel = document.getElementById('city-panel');
  const panelTitle = panel.querySelector('.city-panel-title');
  const panelText = panel.querySelector('.city-panel-text');
  const panelActions = panel.querySelector('.city-panel-actions');

  // --- Basis -----------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 60, 110);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  camera.position.set(17, 20, 27);

  // Wenig Licht: Himmelslicht + eine Sonne mit kleiner Schatten-Map.
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x87a86b, 1.05));
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.5);
  sun.position.set(18, 26, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -30;
  sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -30;
  scene.add(sun);

  // --- Landschaft ------------------------------------------------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), flatMat(COLORS.grass));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Dezente Wiesen-Flecken.
  [[-16, -12, 7], [12, -14, 6], [-22, 4, 5], [22, 8, 5]].forEach(([x, z, r]) => {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(r, 10), flatMat(COLORS.grassPatch));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0.012, z);
    scene.add(patch);
  });

  // Aue: Sandkante + Wasser (Donau-Andeutung) im Süden.
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(64, 3), flatMat(COLORS.sand));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(0, 0.015, 14.5);
  sand.receiveShadow = true;
  scene.add(sand);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(64, 14),
    new THREE.MeshLambertMaterial({ color: COLORS.water, transparent: true, opacity: 0.92 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.05, 21.5);
  scene.add(water);

  // Weg zum Steg + Steg.
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 12), flatMat(COLORS.road));
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.02, 6);
  scene.add(path);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 2.6), flatMat(COLORS.wood));
  pier.position.set(0, 0.25, 15.6);
  pier.castShadow = true;
  scene.add(pier);

  // Bäume (festes Muster, keine Zufalls-Baumpflanzerei).
  const treeSpots = [
    [-26, -10, 1.1], [-28, 2, 0.9], [-24, 10, 1.0], [-18, 12, 0.85],
    [-11, 12, 1.0], [7, 12, 0.9], [15, 12, 1.05], [23, 10, 0.9],
    [27, 2, 1.1], [26, -12, 0.95], [-27, -16, 1.0], [19, -15, 0.9],
    [-17, -17, 1.05], [5, -16, 0.85], [-4, -17, 1.0],
  ];
  treeSpots.forEach(([x, z, s]) => scene.add(makeTree(x, z, s)));

  // --- Gebäude & Grundstücke (daten-gesteuert) --------------------------
  const pickables = [];
  data.buildings.forEach((b) => {
    const g = makeBuilding(b);
    scene.add(g);
    pickables.push(g);
  });
  data.plots.forEach((p) => {
    const g = makePlot(p, ui.plotLabel);
    scene.add(g);
    pickables.push(g);
  });

  // --- Steuerung ---------------------------------------------------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 2);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 10;
  controls.maxDistance = 55;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = 1.32; // bleibt über dem Boden (Schräg-/Vogelperspektive)
  controls.update();

  // --- Klick/Panel -------------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  function panelAction(label, href) {
    const a = document.createElement('a');
    a.className = 'city-panel-btn';
    a.textContent = label;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    panelActions.appendChild(a);
  }

  function showPanel(pick) {
    panelActions.innerHTML = '';
    panelTitle.textContent = pick.name;
    if (pick.type === 'shop') {
      panelText.textContent = pick.description || '';
      panelAction(ui.shopVisit, `/${lang}/shop/${pick.slug}`);
    } else if (pick.type === 'member') {
      panelText.textContent = ui.memberText;
    } else {
      panelText.textContent = ui.plotText;
      panelAction(ui.plotCta, ui.contactHref);
    }
    panel.hidden = false;
  }

  function hidePanel() {
    panel.hidden = true;
  }
  panel.querySelector('.city-panel-close').addEventListener('click', hidePanel);

  function pickAt(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !o.userData.pick) o = o.parent;
    return o ? o.userData.pick : null;
  }

  function onPointerDown(e) {
    downX = e.clientX;
    downY = e.clientY;
  }
  function onPointerUp(e) {
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (dist > 6) return; // war ein Drag, kein Klick
    const pick = pickAt(e.clientX, e.clientY);
    if (pick) showPanel(pick);
    else hidePanel();
  }
  function onPointerMove(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
    renderer.domElement.style.cursor = pickAt(e.clientX, e.clientY) ? 'pointer' : 'grab';
  }
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  // --- Resize ------------------------------------------------------------
  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // --- Render-Loop (ein bisschen Leben: Wasser schimmert) ----------------
  const waterMat = water.material;
  const baseWater = new THREE.Color(COLORS.water);
  const t0 = performance.now();
  renderer.setAnimationLoop(() => {
    controls.update();
    const t = (performance.now() - t0) / 1000;
    waterMat.color.copy(baseWater).offsetHSL(0, 0, Math.sin(t * 0.8) * 0.015);
    renderer.render(scene, camera);
  });

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    },
  };
}
