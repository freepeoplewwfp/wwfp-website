#!/usr/bin/env python3
"""Feingitter 128x128 um Dornbirn aus ESRI Terrarium SRTM z12 Tiles (kein Rate-Limit)."""
import json, urllib.request, io, math
from PIL import Image

LAT0, LAT1 = 47.28, 47.38
LNG0, LNG1 = 9.72, 9.98
N = 128
Z = 12
OFFSET = 32768.0
S3 = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"

def tile_xy(lat, lng, z=Z):
    n = 2 ** z
    x = (lng + 180.0) / 360.0 * n
    y = (1.0 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2.0 * n
    return x, y

tile_cache = {}
def get_tile(tx, ty):
    key = (tx, ty)
    if key not in tile_cache:
        url = S3.format(z=Z, x=tx, y=ty)
        for attempt in range(4):
            try:
                with urllib.request.urlopen(url, timeout=40) as r:
                    img = Image.open(io.BytesIO(r.read())).convert("RGB")
                tile_cache[key] = img
                print(f"  Tile {tx}/{ty} geladen", flush=True)
                break
            except Exception:
                if attempt == 3: raise
                import time; time.sleep(1 + attempt)
    return tile_cache[key]

def sample_tile(img, px, py):
    x0 = max(0, min(255, int(px))); y0 = max(0, min(255, int(py)))
    x1 = max(0, min(255, int(px) + 1)); y1 = max(0, min(255, int(py) + 1))
    fx = px - int(px); fy = py - int(py)
    def val(x, y):
        r, g, b = img.getpixel((x, y))
        return r * 256 + g + b / 256 - OFFSET
    v00, v10 = val(x0, y0), val(x1, y0)
    v01, v11 = val(x0, y1), val(x1, y1)
    return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy

def elev_at(lat, lng):
    x, y = tile_xy(lat, lng)
    tx, ty = int(x), int(y)
    return sample_tile(get_tile(tx, ty), (x - tx) * 256, (y - ty) * 256)

rows = []
for j in range(N):
    lat = LAT0 + (j + 0.5) / N * (LAT1 - LAT0)
    rows.append([elev_at(lat, LNG0 + (i + 0.5) / N * (LNG1 - LNG0)) for i in range(N)])
    if (j + 1) % 32 == 0:
        print("  Zeile", j + 1, flush=True)

with open("/tmp/dornbirn-fine.json", "w") as f:
    json.dump({"lat0": LAT0, "lat1": LAT1, "lng0": LNG0, "lng1": LNG1,
               "n": N, "rows": [[round(v, 1) for v in r] for r in rows],
               "source": "ESRI/Mapzen Terrarium SRTM (z12)"}, f)
zs = [v for r in rows for v in r]
print("DONE min %.0f max %.0f tiles %d" % (min(zs), max(zs), len(tile_cache)))
