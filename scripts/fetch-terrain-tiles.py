#!/usr/bin/env python3
"""Echtes Höhen-Raster für das Dornbirn-Tal — aus ESRI/Mapzen Terrarium-SRTM-Tiles.
Bulk (keine API-Rate-Limits): ~50 Tiles z12, Bilinear-Sampling auf 48x48-Grid.
-> public/globe/terrain-dornbirn.json  (identisches Format wie Open-Meteo-Fetcher)
Kalibrierung: raw = r*256+g+b/256;  elev = raw - 32768  (gegen open-elevation verifiziert).
"""
import json, urllib.request, io, math, os
from PIL import Image

LAT_MIN, LAT_MAX = 47.360, 47.470
LNG_MIN, LNG_MAX = 9.560, 9.820
N = 48
Z = 12
OFFSET = 32768.0
S3 = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"

ANCHORS = {
    "haus":         {"lat": 47.411872, "lng": 9.766006, "label": "Hauptsitz (Watzenegg 10)"},
    "landwirtschaft": {"lat": 47.407761, "lng": 9.756769, "label": "Landwirtschaft"},
    "bahnhof":      {"lat": 47.416500, "lng": 9.623000, "label": "Dornkern / Bahnhof (Tal)"},
}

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
                print(f"  Tile {tx}/{ty} geladen ({len(tile_cache)} im Cache)", flush=True)
                break
            except Exception as e:
                if attempt == 3:
                    raise
                import time; time.sleep(1 + attempt)
    return tile_cache[key]

def sample_tile(img, px, py):
    # Bilinear innerhalb des Tiles, an Rändern clampen.
    x0 = max(0, min(255, int(px))); y0 = max(0, min(255, int(py)))
    x1 = max(0, min(255, int(px) + 1)); y1 = max(0, min(255, int(py) + 1))
    tx_ = px - int(px); ty_ = py - int(py)
    def val(x, y):
        r, g, b = img.getpixel((x, y))
        return r * 256 + g + b / 256 - OFFSET
    v00, v10 = val(x0, y0), val(x1, y0)
    v01, v11 = val(x0, y1), val(x1, y1)
    top = v00 * (1 - tx_) + v10 * tx_
    bot = v01 * (1 - tx_) + v11 * tx_
    return top * (1 - ty_) + bot * ty_

def elev_at(lat, lng):
    x, y = tile_xy(lat, lng)
    tx, ty = int(x), int(y)
    img = get_tile(tx, ty)
    return sample_tile(img, (x - tx) * 256, (y - ty) * 256)

# 48x48-Grid, row-major: j=lat (LAT_MIN->LAT_MAX), i=lng (LNG_MIN->LNG_MAX)
grid = []
for j in range(N):
    lat = LAT_MIN + (LAT_MAX - LAT_MIN) * j / (N - 1)
    for i in range(N):
        lng = LNG_MIN + (LNG_MAX - LNG_MIN) * i / (N - 1)
        grid.append(elev_at(lat, lng))
    if (j + 1) % 8 == 0:
        print(f"  Zeile {j+1}/{N} ({len(grid)}/{N*N} Punkte)", flush=True)

lo, hi = min(grid), max(grid)
out = {
    "lat_min": LAT_MIN, "lat_max": LAT_MAX, "lng_min": LNG_MIN, "lng_max": LNG_MAX,
    "n": N, "elevation_min": lo, "elevation_max": hi, "elevation_range": hi - lo,
    "grid": [round(v, 1) for v in grid],
    "source": "ESRI/Mapzen Terrarium SRTM (z12), Offset -32768",
    "anchors": {
        **ANCHORS,
    },
}
for a in ANCHORS:
    out["anchors"][a]["elev"] = round(elev_at(ANCHORS[a]["lat"], ANCHORS[a]["lng"]), 1)

json.dump(out, open("public/globe/terrain-dornbirn.json", "w"))
print(f"FERTIG: grid {N}x{N}, Höhe {lo:.0f}–{hi:.0f}m (Spannweite {hi-lo:.0f}m), Tiles={len(tile_cache)}")
print("Anker:", {a: ANCHORS[a].get("elev") for a in ANCHORS})
