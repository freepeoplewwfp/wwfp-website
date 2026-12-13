// WWFP Metaverse — Level-Szene (Three.js).
// Lädt ein Blender-GLB (Terrain-Level aus echten Höhendaten) und zeigt es
// frei dreh-/zoombar: Licht, Nebel, Autodrehung, Wireframe-fähig.
// API wie die anderen Studio-Szenen: { view: { scene, renderer, … }, dispose() }

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SKY = 0x8fb2d4; // heller Himmel, wie im Blender-Render

export function createLevelScene(el, {
  url = '/levels/level-dornbirn/dornbirn-level.glb',
  name = 'Dornbirn',
  autoRotate = false,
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

  // GLB laden, zentrieren, Kamera passend setzen.
  let resolved = false;
  new GLTFLoader().load(url, (gltf) => {
    const model = gltf.scene;
    model.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material.roughness = Math.max(o.material.roughness ?? 0.9, 0.6);
      }
    });
    root.add(model);

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    root.position.sub(center); // Modell in Koordinatenursprung

    const maxDim = Math.max(size.x, size.y, size.z);
    controls.target.set(0, 0, 0);
    camera.position.set(maxDim * 0.95, maxDim * 0.85, maxDim * 1.15);
    camera.near = Math.max(0.1, maxDim / 100);
    camera.far = maxDim * 20;
    camera.updateProjectionMatrix();
    fog.near = maxDim * 2.5;
    fog.far = maxDim * 7;
    controls.minDistance = maxDim * 0.2;
    controls.maxDistance = maxDim * 4;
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

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  return {
    view: {
      scene,
      renderer,
      camera,
      controls,
      name,
      modelUrl: url,
      // true, sobald das GLB geladen und zentriert ist.
      isReady: () => resolved,
      setFogEnabled(on) { scene.fog = on ? fog : null; },
      setAutoRotate(on) { controls.autoRotate = !!on; },
      focusOn() { /* Level hat keine Lat/Lng-Punkte; Blick wird zentriert geladen. */ },
    },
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
