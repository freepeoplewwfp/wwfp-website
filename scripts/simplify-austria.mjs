// Vereinfacht austria-states.json (Douglas-Peucker, planar in lng/lat).
// Grund: three-globe trianguliert Polygon-Kappen mit ~O(n²) pointInside-Tests;
// 205k Punkte blockierten den Haupt-Thread minutenlang. Ziel: gleiche Optik,
// ~500 Punkte pro Bundesland.
import fs from 'fs';

const FILE = 'public/globe/data/austria-states.json';
const TOL = 0.004;   // ~440 m in lng/lat-Grad
const MAXPTS = 600;  // harte Obergrenze pro Ring (iterativ nachschärfen)

function perpDist(p, a, b) {
  const [x, y] = p, [x1, y1] = a, [x2, y2] = b;
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(x - x1, y - y1);
  let t = ((x - x1) * dx + (y - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

function dp(points, tol) {
  if (points.length < 3) return points;
  const keep = new Array(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let maxD = 0, idx = -1;
    for (let i = s + 1; i < e; i++) {
      const d = perpDist(points[i], points[s], points[e]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol && idx > 0) {
      keep[idx] = true;
      stack.push([s, idx], [idx, e]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function simplifyRing(ring) {
  let out = dp(ring, TOL);
  // zu dicht? Toleranz stufenweise erhöhen
  let tol = TOL;
  while (out.length > MAXPTS && tol < 0.2) {
    tol *= 1.6;
    out = dp(out, tol);
  }
  return out;
}

function walk(coords) {
  if (typeof coords[0] === 'number') return coords;
  if (Array.isArray(coords[0]) && typeof coords[0][0] === 'number') {
    // Ring vereinfachen; Minimum 4 Punkte (GeoJSON schließendes Ringformat)
    return simplifyRing(coords).length >= 4 ? simplifyRing(coords) : coords.slice(0, Math.min(4, coords.length));
  }
  return coords.map(walk);
}

const j = JSON.parse(fs.readFileSync(FILE, 'utf8'));
let before = 0, after = 0;
const count = (c) => { if (typeof c[0] === 'number') before++; else if (Array.isArray(c[0]) && typeof c[0][0] === 'number') before += c.length; else c.forEach(count); };
j.features.forEach((f) => count(f.geometry.coordinates));

j.features.forEach((f) => { f.geometry.coordinates = walk(f.geometry.coordinates); });
const count2 = (c) => { if (typeof c[0] === 'number') after++; else if (Array.isArray(c[0]) && typeof c[0][0] === 'number') after += c.length; else c.forEach(count2); };
j.features.forEach((f) => count2(f.geometry.coordinates));

fs.writeFileSync(FILE, JSON.stringify(j));
const size = fs.statSync(FILE).size;
console.log(`vorher ${before} Punkte -> nachher ${after} Punkte (${(before / after).toFixed(0)}x weniger); Datei ${(size / 1024).toFixed(0)} KB`);
