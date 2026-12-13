#!/usr/bin/env python3
"""Registriert alle fertigen Tripo-GLBs in assets.json (nach jedem Batch-Check)."""
import json, os, sys
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
assets_dir = os.path.join(base, 'public/globe/assets')
p = os.path.join(assets_dir, 'assets.json')
data = json.load(open(p))
have = {a['name'] for a in data}
new = 0
descs = {
  'brennerei': 'Brennerei — Kupferkolben, Faesser, Kletterranken, Alice x Herr-der-Ringe, Tripo KI.',
  'farm': 'Hof — Scheune, Heu, Obstgarten, Brunnen, Alice x Herr-der-Ringe, Tripo KI.',
  'haus': 'Haus — whimsisches Cottage, Pilzgarten, Alice, Tripo KI.',
  'baum': 'Altbau-Baum — leuchtende Spirit-Blätter, Avatar x Alice, Tripo KI.',
  'wald': 'Geist-Wald — pastell Bäume, leuchtende Pilze, Avatar x Dschungelbuch, Tripo KI.',
  'bruecke': 'Steinbrücke — Moos, Lichter, Alice x Herr-der-Ringe, Tripo KI.',
  'brunnen': 'Brunnen — Steinbecken, Ranken, Alice x Herr-der-Ringe, Tripo KI.',
  'pfad': 'Pfad — Kopfstein, Blumen, Alice x Dschungelbuch, Tripo KI.',
  'lade': 'Laden — Streifenvordach, Schaufenster, Alice x Herr-der-Ringe, Tripo KI.',
  'jenny': 'Jenny — Baumeisterin, Freund-Charakter, Alice x Herr-der-Ringe, Tripo KI.',
  'hase': 'Hase — aufrecht, Taschenuhr, Alice-Charakter, Tripo KI.',
}
for f in sorted(os.listdir(assets_dir)):
    if not f.endswith('.glb'):
        continue
    name = f[:-4]
    if name in have or name == 'schloss-alice':
        continue
    data.append({"name": name, "desc": descs.get(name, f'{name} — Tripo KI-Asset.'), "glb": f'/globe/assets/{f}'})
    have.add(name)
    new += 1
if new:
    json.dump(data, open(p, 'w'), ensure_ascii=False, indent=2)
print(f'{new} neue Assets registriert, gesamt {len(data)}')
