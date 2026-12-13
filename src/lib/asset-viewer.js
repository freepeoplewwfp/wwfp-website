// WWFP Metaverse — Asset-Viewer (Three.js).
// Zeigt ein einzelnes Asset (GLB) groß und frei drehbar, damit Chris es vor
// der Eingliederung in den Globus prüfen kann. Assets lassen sich zur Laufzeit
// wechseln (loadAsset), ohne die Szene neu aufzubauen.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SKY = 0x9dbede;

export function createAssetScene(el, { initialUrl = null } = {}) {
  const w = el.clientWidth || 800;
  const h = el.clientHeight || 600;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);

  // Licht: Sonne + Himmelsfüllung (wie im Blender-Render)
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.4);
  sun.position.set(10, 14, 6);
  scene.add(sun);
  const hemi = new THREE.HemisphereLight(0xd6ecff, 0x8a9aa8, 0.9);
  scene.add(hemi);

  const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.0;

  const modelRoot = new THREE.Group();
  scene.add(modelRoot);
  const loader = new GLTFLoader();

  let resolved = false;

  function clearModel() {
    modelRoot.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
    modelRoot.clear();
  }

  function loadAsset(url) {
    clearModel();
    if (!url) return;
    loader.load(url, (gltf) => {
      const model = gltf.scene;
      model.traverse((o) => { if (o.isMesh && o.material) o.material.roughness = Math.max(o.material.roughness ?? 0.9, 0.5); });
      modelRoot.add(model);
      const box = new THREE.Box3().setFromObject(modelRoot);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      modelRoot.position.sub(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      controls.target.set(0, 0, 0);
      camera.near = Math.max(0.05, maxDim / 200);
      camera.far = maxDim * 40;
      camera.position.set(maxDim * 1.3, maxDim * 1.05, maxDim * 1.55);
      controls.minDistance = maxDim * 0.4;
      controls.maxDistance = maxDim * 5;
      camera.updateProjectionMatrix();
      resolved = true;
    }, undefined, (err) => console.error('Asset-Viewer: GLB nicht geladen', url, err));
  }

  if (initialUrl) loadAsset(initialUrl);

  const ro = new ResizeObserver(() => {
    const nw = el.clientWidth, nh = el.clientHeight;
    if (!nw || !nh) return;
    renderer.setSize(nw, nh);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
  });
  ro.observe(el);

  renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });

  return {
    view: {
      scene, renderer, camera, controls,
      loadAsset,
      isReady: () => resolved,
      setAutoRotate(on) { controls.autoRotate = !!on; },
      setFogEnabled() { /* Asset-Viewer hat keinen Globus-Nebel. */ },
    },
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      controls.dispose();
      clearModel();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    },
  };
}
