"""2048x2048 Grid -> 512x512 (Area-Average) -> JS-Modul mit Base64 + Metadaten."""
import numpy as np, json, base64, os

HERE = os.path.dirname(os.path.abspath(__file__))   # data/terrain
g = np.fromfile(os.path.join(HERE, "grid.bin"), np.float32).reshape(2048, 2048)
m = json.load(open(os.path.join(HERE, "grid.json")))
S = 4
assert 2048 % S == 0
# Area-Average: (512,4,512,4).mean
d = g.reshape(512, S, 512, S).mean(axis=(1, 3)).astype(np.float32)
print("downsampled:", d.shape, "min", round(float(d.min()),1), "max", round(float(d.max()),1))

b64 = base64.b64encode(d.tobytes()).decode()
out = os.path.join(HERE, "..", "..", "public", "terrain", "dornbirn-heights.js")
os.makedirs(os.path.dirname(out), exist_ok=True)
# Dornbirn im downgesampelten Grid
db_c = m["dbCol"] / S
db_r = m["dbRow"] / S
meta = {
    "size": 512,
    "cellM": m["cellM"] * S,          # ~25.8 m pro Zelle
    "dbCol": db_c, "dbRow": db_r,
    "lon": m["lon"], "lat": m["lat"],
    "heightMin": float(d.min()), "heightMax": float(d.max()),
}
with open(out, "w") as f:
    f.write("// Auto-generiert aus realen SRTM-Geländedaten (Dornbirn).\n")
    f.write("export const META = " + json.dumps(meta) + ";\n")
    f.write("export const HEIGHTS_B64 = \"" + b64 + "\";\n")
print("geschrieben:", out, len(b64), "chars base64")
json.dump(meta, open(os.path.join(HERE, "grid512.json"), "w"), indent=1)
