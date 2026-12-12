// Komprimiert die Tripo-GLB-Modelle für die 3D-Stadt (Web-Größe, ~1-2MB/Stück).
//
// Tripo liefert 45MB-GLB: ~1,5M Vertex (High-Poly) + drei 2048×2048-Texturen.
// Strategie:
//   Geometrie: meshopt-Simplify (decimate) + Quantize (8-Bit) via gltf-transform.
//   Texturen:  PIL (Python) extrahiert die Original-Byte, resizt auf 1024, WebP q80,
//              dann in den (geometrie-verkleinerten) GLB zurückgesetzt.
// Kein DRACO nötig → die Stadt lädt mit einem simplen GLTFLoader.
//
// Lauf:  node scripts/compress-tripo.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, simplify, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.TRIPO_SRC || '/tmp/tripo-set';
const OUT = path.resolve(here, '..', 'public', 'city');
const COMPCACHE = '/tmp/tripo-comp';
const names = (process.env.TRIPO_NAMES ? process.env.TRIPO_NAMES.split(',') : ['home', 'shop', 'house_small', 'house_big', 'farm', 'brewery']);
const TARGET_VERTS = 18000;

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(COMPCACHE, { recursive: true });

// --- 1) Python/PIL: Original-Texturen extrahieren + auf 1024 WebP komprimieren ---
// Liefert pro Modell eine JSON-Map {name: [Pfad_i0, Pfad_i1, ...]}.
const PY = `
import json, os, sys
from PIL import Image as PImage
import struct
SRC = r"${SRC}"
OUT = r"${COMPCACHE}"
names = ${JSON.stringify(names)}
os.makedirs(OUT, exist_ok=True)
manifest = {}
def chunks(buf):
    dv = memoryview(buf)
    i, jsonb, binstart = 12, None, 0
    while i < len(buf):
        ln = int.from_bytes(buf[i:i+4],'little'); ty = int.from_bytes(buf[i+4:i+8],'little')
        if ty == 0x4E4F534A: jsonb = json.loads(buf[i+8:i+8+ln].decode('utf8'))
        elif ty == 0x004E4942: binstart = i + 8
        i += 8 + ln
    return jsonb, binstart
for name in names:
    glb = os.path.join(SRC, name + '.glb')
    if not os.path.exists(glb): continue
    buf = open(glb,'rb').read()
    js, bs = chunks(buf)
    paths = []
    for idx, im in enumerate(js.get('images', [])):
        bv = js['bufferViews'][im['bufferView']]
        sub = buf[bs + bv['byteOffset']: bs + bv['byteOffset'] + bv['byteLength']]
        tmp = os.path.join(OUT, f'_{name}_{idx}.raw')
        open(tmp,'wb').write(sub)
        img = PImage.open(tmp).convert('RGBA')
        img.thumbnail((1024,1024), PImage.LANCZOS)
        dst = os.path.join(OUT, f'{name}_{idx}.webp')
        # Normal-/Alpha-Kanäle sauber halten: WebP q85
        img.save(dst, 'WEBP', quality=85, method=6)
        paths.append(dst)
    manifest[name] = paths
print(json.dumps(manifest))
`;
const manifest = JSON.parse(execFileSync('python3', ['-c', PY], { maxBuffer: 64 * 1024 * 1024 }).toString().trim());

// --- 2) gltf-transform: Geometrie decimate + quantize, Texturen tauschen ---
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const mb = (n) => (n / 1048576).toFixed(2);

for (const name of names) {
  const src = path.join(SRC, `${name}.glb`);
  const dst = path.join(OUT, `${name}.glb`);
  if (!fs.existsSync(src)) { console.log(`${name}: FEHLT — übersprungen`); continue; }
  const before = fs.statSync(src).size;
  const imgs = manifest[name] || [];
  try {
    const doc = await io.read(src);
    // Vertex-Zahl schätzen (für das decimate-Ratio).
    let verts = 0;
    for (const m of doc.getRoot().listMeshes())
      for (const p of m.listPrimitives()) {
        const a = p.getAttribute('POSITION');
        if (a) verts += a.getCount();
      }
    const ratio = Math.min(0.5, Math.max(0.002, TARGET_VERTS / Math.max(verts, 1)));
    await doc.transform(
      simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.002 }),
      quantize({}),
      prune({}),
      dedup({}),
    );
    // Texturen durch die PIL-komprimierten WebP ersetzen (gleiche Reihenfolge).
    const textures = doc.getRoot().listTextures();
    textures.forEach((tex, i) => {
      const f = imgs[i];
      if (f && fs.existsSync(f)) {
        tex.setMimeType('image/webp');
        tex.setImage(new Uint8Array(fs.readFileSync(f)));
      }
    });
    await io.write(dst, doc);
    const after = fs.statSync(dst).size;
    console.log(`${name}: ${mb(before)}MB -> ${mb(after)}MB  (${verts}→~${Math.round(verts * ratio)} Vert.)  ${after > 4 * 1048576 ? '⚠ >4MB' : 'ok'}`);
  } catch (e) {
    console.error(`${name}: FEHLER ${e.message}`);
  }
}
console.log('FERTIG —', OUT);
