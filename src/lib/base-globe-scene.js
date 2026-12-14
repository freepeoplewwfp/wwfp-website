// WWFP Base Globe — eine bewegliche Erdkugel als reines Mesh.
// Echte Höhen/Tiefen (Topobathymetrie) verdrängen die Kugel. Alle Vektor-Layer
// (Grenzen, Hauptstädte, Städte, Seen, Flüsse, Flughäfen, Autobahnen, berühmte
// Bauwerke/Schlösser/Höhlen) werden als monochrome Linien & Punkte gezeichnet.
// KEINE Farbe, KEINE Landschaft — nur das Mesh + dünne graue/weiße Overlays.

export async function createBaseGlobe(el, opts = {}) {
  const lang = (opts && opts.lang) || 'de';
  const THREE = await import('three');
  const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');

  const W = 2048, H = 1024;
  const R = 1;
  const EXAG = 0.03; // Relief-Übertreibung (±3 % des Radius)

  // lat/lng → Vektor (an three.js SphereGeometry-UV-Konvention angepasst)
  function latLngToVec(lat, lng, radius) {
    const la = (lat * Math.PI) / 180;
    const lo = (lng * Math.PI) / 180;
    return new THREE.Vector3(
      radius * Math.cos(la) * Math.cos(lo),
      radius * Math.sin(la),
      -radius * Math.cos(la) * Math.sin(lo),
    );
  }
  function sampleElev(lat, lng, grid, meta) {
    if (!grid) return R;
    let i = ((lng + 180) / 360) * W;
    let j = ((90 - lat) / 180) * H;
    i = Math.max(0, Math.min(W - 1, Math.round(i)));
    j = Math.max(0, Math.min(H - 1, Math.round(j)));
    const e = grid[j * W + i];
    const maxAbs = Math.max(Math.abs(meta.min), Math.abs(meta.max), 1);
    return R * (1 + (e / maxAbs) * EXAG);
  }

  // --- Renderer ---
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);
  } catch (e) {
    console.warn('WebGL nicht verfügbar', e);
    const fb = document.createElement('div');
    fb.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#cdd8e6;font-size:0.9rem;padding:24px;text-align:center';
    fb.textContent = '3D-Ansicht braucht WebGL. Bitte in einem aktuellen Browser öffnen.';
    el.appendChild(fb);
    return { view: null, dispose() {} };
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.02, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.5;
  controls.minDistance = 1.15;
  controls.maxDistance = 6;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.25;

  // Beleuchtung — monochrom, damit das Relief per Schattierung lesbar ist
  scene.add(new THREE.AmbientLight(0x9fb0c8, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(3, 1.5, 2.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8899bb, 0.5);
  rim.position.set(-2.5, -1, -2);
  scene.add(rim);

  // Sterne
  {
    const g = new THREE.BufferGeometry();
    const n = 1400;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(40);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x66788f, size: 0.05, sizeAttenuation: true })));
  }

  const setStatus = (msg) => {
    let bar = document.getElementById('bg-status');
    if (!msg) { if (bar) bar.style.display = 'none'; return; }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'bg-status';
      bar.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:8px 16px;border-radius:999px;background:rgba(8,12,22,.78);color:#cfe0f2;font-size:0.82rem;backdrop-filter:blur(6px);z-index:5';
      el.appendChild(bar);
    }
    bar.textContent = msg;
  };

  const groups = {}; // layer key → THREE.Object3D (Toggle)

  // --- Elevation laden & Mesh bauen ---
  const t0 = performance.now();
  setStatus('Lade Topografie …');
  let grid = null, meta = { min: -4000, max: 4000 };
  try {
    const [binRes, jsonRes] = await Promise.all([
      fetch('/globe/data/elevation.bin'),
      fetch('/globe/data/elevation.json'),
    ]);
    meta = await jsonRes.json();
    grid = new Float32Array(await binRes.arrayBuffer());
  } catch (e) {
    console.warn('Elevation fehlgeschlagen', e);
  }

  // Kugel-Geometrie, dicht genug für das 2048×1024-Grid
  const SEG_W = 1024, SEG_H = 512; // halb so dicht → flüssig, Relief bleibt sichtbar
  const geo = new THREE.SphereGeometry(R, SEG_W, SEG_H);
  const posAttr = geo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(posAttr, i);
    const lat = (Math.asin(v.y / v.length()) * 180) / Math.PI;
    const lng = (Math.atan2(-v.z, v.x) * 180) / Math.PI;
    const r = sampleElev(lat, lng, grid, meta);
    v.normalize().multiplyScalar(r);
    posAttr.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();

  // Mesh — monochrom, flach schattiert (Facetten zeigen das Relief)
  const earth = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x8b97a8, flatShading: true }));
  scene.add(earth);

  // optionales Wireframe über dem Mesh
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(geo),
    new THREE.LineBasicMaterial({ color: 0x4a5568, transparent: true, opacity: 0.14 }),
  );
  scene.add(wire);

  // --- Stage 1: Nebel-Decke (zwei Schichten für dichte Wolkendecke) ---
  // Ein semi-transparentes Noise-Gewölbe um den Globus. Die Erde ist verdeckt;
  // nur wenn die Kamera über eine Region fliegt (nahe an der Oberfläche), lichtet
  // sich der Nebel lokal und die Grundausstattung wird sichtbar.
  const FOG_R = R * 1.05;
  const fogUniforms = {
    uTime: { value: 0 },
    uDensity: { value: 0.92 }, // 0..1, über die UI steuerbar
  };
  const fogVert = /* glsl */ `
    varying vec3 vDir;
    varying vec3 vWorld;
    void main() {
      vDir = normalize(position);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;
  const fogFrag = /* glsl */ `
    precision highp float;
    uniform float uTime;
    uniform float uDensity;
    varying vec3 vDir;
    varying vec3 vWorld;
    float hash(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float vnoise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash(i), hash(i + vec3(1.,0.,0.)), f.x),
            mix(hash(i + vec3(0.,1.,0.)), hash(i + vec3(1.,1.,0.)), f.x), f.y),
        mix(mix(hash(i + vec3(0.,0.,1.)), hash(i + vec3(1.,0.,1.)), f.x),
            mix(hash(i + vec3(0.,1.,1.)), hash(i + vec3(1.,1.,1.)), f.x), f.y),
        f.z);
    }
    float fbm(vec3 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 5; i++) {
        v += a * vnoise(p);
        p = p * 2.03 + vec3(11.7);
        a *= 0.5;
      }
      return v;
    }
    void main() {
      vec3 dir = normalize(vDir);
      float n = fbm(dir * 3.5 + vec3(uTime * 0.035, uTime * 0.012, -uTime * 0.023));
      float cloud = smoothstep(0.28, 0.82, n);
      float base = mix(0.72, 1.0, cloud) * uDensity;
      // Überflug: Distanz Kamera → Punkt auf der Nebel-Decke.
      // Nahe an der Oberfläche lichtet sich der Nebel.
      float d = distance(cameraPosition, vWorld);
      float clear = 1.0 - smoothstep(1.0, 1.5, d);
      // Rand der Scheibe weicher, damit kein harter Kreisrand sichtbar wird
      float viewDot = dot(normalize(vWorld), normalize(cameraPosition - vWorld));
      float rim = smoothstep(0.02, 0.30, viewDot);
      float alpha = base * (1.0 - clear * 0.98) * mix(0.5, 1.0, rim);
      gl_FragColor = vec4(0.52, 0.60, 0.72, alpha);
    }
  `;
  const fog = new THREE.Group();
  for (const [radius, renderOrder] of [[R * 1.035, 10], [FOG_R, 11]]) {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 128, 64),
      new THREE.ShaderMaterial({
        uniforms: fogUniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: fogVert,
        fragmentShader: fogFrag,
      }),
    );
    shell.renderOrder = renderOrder;
    fog.add(shell);
  }
  scene.add(fog);

  // --- Hilfsfunktion: Polyline → Line (auf der Oberfläche) ---
  function ringToLine(ring, radiusFn, lift = 0.0016) {
    const pts = [];
    for (const [lng, lat] of ring) {
      const r = (radiusFn ? radiusFn(lat, lng) : R) + lift;
      pts.push(latLngToVec(lat, lng, r));
    }
    if (pts.length < 2) return null;
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(g, LINE_MAT);
  }
  const LINE_MAT = new THREE.LineBasicMaterial({ color: 0xdfe8f4, transparent: true, opacity: 0.5 });
  const LINE_SOFT = new THREE.LineBasicMaterial({ color: 0x8ea3c0, transparent: true, opacity: 0.32 });

  async function loadJSON(url) {
    const r = await fetch(url);
    if (!r.ok) return null;
    return r.json();
  }

  function surfaceR(lat, lng) {
    return sampleElev(lat, lng, grid, meta);
  }

  // --- Layer: Grenzen ---
  setStatus('Lade Grenzen …');
  const borders = await loadJSON('/globe/data/borders.json');
  if (borders) {
    const grp = new THREE.Group();
    (borders.features || []).forEach((f) => {
      const geom = f.geometry;
      const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
      polys.forEach((poly) => poly.forEach((ring) => {
        const line = ringToLine(ring, surfaceR, 0.002);
        if (line) grp.add(line);
      }));
    });
    scene.add(grp);
    groups.borders = grp;
  }

  // --- Layer: Seen (Flächen-Outline) ---
  setStatus('Lade Seen …');
  const lakes = await loadJSON('/globe/data/lakes.json');
  if (lakes) {
    const grp = new THREE.Group();
    (lakes.features || []).forEach((f) => {
      const geom = f.geometry;
      const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
      polys.forEach((poly) => {
        const outer = poly[0];
        if (!outer) return;
        const line = ringToLine(outer, surfaceR, 0.0018);
        if (line) { line.material = LINE_SOFT; grp.add(line); }
      });
    });
    scene.add(grp);
    groups.lakes = grp;
  }

  // --- Layer: Flüsse ---
  setStatus('Lade Flüsse …');
  const rivers = await loadJSON('/globe/data/rivers.json');
  if (rivers) {
    const grp = new THREE.Group();
    (rivers.features || []).forEach((f) => {
      const geom = f.geometry;
      const lines = geom.type === 'LineString' ? [geom.coordinates] : geom.coordinates;
      lines.forEach((ring) => {
        const line = ringToLine(ring, surfaceR, 0.0018);
        if (line) { line.material = LINE_SOFT; grp.add(line); }
      });
    });
    scene.add(grp);
    groups.rivers = grp;
  }

  // --- Layer: Autobahnen ---
  setStatus('Lade Autobahnen …');
  const highways = await loadJSON('/globe/data/highways.json');
  if (highways) {
    const grp = new THREE.Group();
    (highways.features || []).forEach((f) => {
      const geom = f.geometry;
      const lines = geom.type === 'LineString' ? [geom.coordinates] : geom.coordinates;
      lines.forEach((ring) => {
        const line = ringToLine(ring, surfaceR, 0.0016);
        if (line) { line.material = new THREE.LineBasicMaterial({ color: 0xb9c6da, transparent: true, opacity: 0.4 }); grp.add(line); }
      });
    });
    scene.add(grp);
    groups.highways = grp;
  }

  // --- Punkte: Städte / Hauptstädte / Flughäfen / Landmarks ---
  function makePoints(list, size, color, lift = 0.003) {
    const pos = new Float32Array(list.length * 3);
    list.forEach((p, i) => {
      const r = surfaceR(p.lat, p.lng) + lift;
      const v = latLngToVec(p.lat, p.lng, r);
      pos.set([v.x, v.y, v.z], i * 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false }));
  }

  setStatus('Lade Städte …');
  const cities = await loadJSON('/globe/data/cities.json');
  if (Array.isArray(cities)) {
    const grp = new THREE.Group();
    const big = cities.filter((c) => (c.p || 0) >= 500000);
    const small = cities.filter((c) => (c.p || 0) < 500000);
    if (big.length) grp.add(makePoints(big, 2.0, 0xbcc8da, 0.0026));
    if (small.length) grp.add(makePoints(small, 1.3, 0x8395b0, 0.0024));
    scene.add(grp);
    groups.cities = grp;
  }

  setStatus('Lade Hauptstädte …');
  const capitals = await loadJSON('/globe/data/capitals.json');
  if (Array.isArray(capitals)) {
    const grp = new THREE.Group();
    grp.add(makePoints(capitals, 2.6, 0xffffff, 0.003));
    scene.add(grp);
    groups.capitals = grp;
  }

  setStatus('Lade Flughäfen …');
  const airports = await loadJSON('/globe/data/airports.json');
  if (Array.isArray(airports)) {
    const grp = new THREE.Group();
    grp.add(makePoints(airports.filter((a) => a.i), 2.2, 0xcfe0f2, 0.0028));
    grp.add(makePoints(airports.filter((a) => !a.i), 1.3, 0x7f93ad, 0.0026));
    scene.add(grp);
    groups.airports = grp;
  }

  setStatus('Lade Bauwerke · Schlösser · Höhlen …');
  const landmarks = await loadJSON('/globe/data/landmarks.json');
  if (Array.isArray(landmarks)) {
    const grp = new THREE.Group();
    grp.add(makePoints(landmarks.filter((l) => l.k === 'landmark'), 3.0, 0xffffff, 0.0035));
    grp.add(makePoints(landmarks.filter((l) => l.k === 'castle'), 2.4, 0xe6e9ef, 0.0032));
    grp.add(makePoints(landmarks.filter((l) => l.k === 'cave'), 2.2, 0xaeb9c9, 0.0032));
    grp.add(makePoints(landmarks.filter((l) => l.k === 'port'), 2.6, 0xffc07a, 0.0034));
    scene.add(grp);
    groups.landmarks = grp;
  }

  setStatus('');
  const loadMs = Math.round(performance.now() - t0);

  // --- Kamera-Start: Europa/Dornbirn ---
  function camTo(lat, lng, dist) {
    camera.position.copy(latLngToVec(lat, lng, dist));
    controls.target.set(0, 0, 0);
    controls.update();
  }
  camTo(47.4, 9.6, 2.4);

  // --- On-demand Render ---
  let needsRender = true;
  const clock = new THREE.Clock();
  function frame() {
    if (controls.update()) needsRender = true;
    if (controls.autoRotate) needsRender = true;
    if (fog.visible) {
      fogUniforms.uTime.value = clock.getElapsedTime();
      needsRender = true; // Nebel animiert
    }
    if (needsRender) { renderer.render(scene, camera); needsRender = false; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    needsRender = true;
  }
  window.addEventListener('resize', resize);
  resize();

  const visible = { borders: true, lakes: true, rivers: true, highways: true, cities: true, capitals: true, airports: true, landmarks: true };
  function setLayer(key, on) {
    if (groups[key]) groups[key].visible = on;
    visible[key] = on;
    needsRender = true;
  }

  return {
    view: {
      scene, camera, renderer, controls, earth, wire, groups,
      setLayer,
      setAutoRotate(on) { controls.autoRotate = on; },
      setWire(on) { wire.visible = on; },
      setFog(on) { fog.visible = on; needsRender = true; },
      setFogDensity(v) { fogUniforms.uDensity.value = Math.max(0, Math.min(1, v)); },
      camTo,
      loadMs,
      hasGrid: !!grid,
      elevation: meta,
    },
    dispose() {
      window.removeEventListener('resize', resize);
      controls.dispose();
      renderer.dispose();
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    },
  };
}
