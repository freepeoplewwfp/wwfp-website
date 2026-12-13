#!/usr/bin/env python3
"""Echtes Höhen-Raster für das Dornbirn-Tal (Open-Meteo Elevation API, kein Key).
-> public/globe/terrain-dornbirn.json  (lat/lng-Grid + Höhen in Metern)
"""
import json, urllib.request, time, math, os

# Bounding-Box: Talboden (Dorfkern/Bahnhof) bis Watzenegg-Berg.
LAT_MIN, LAT_MAX = 47.360, 47.470   # Talboden -> Berge
LNG_MIN, LNG_MAX = 9.560, 9.820     # Stadt -> Watzenegg
N = 48   # 48x48 Grid = 2304 Punkte = 23 Batches (Rate-Limit-tauglich), lokal genug

# Reale Ankerpunkte (Chris, Google Earth).
ANCHORS = {
    "haus":      {"lat": 47.411872, "lng": 9.766006, "label": "Hauptsitz (Watzenegg 10)"},
    "landwirtschaft": {"lat": 47.407761, "lng": 9.756769, "label": "Landwirtschaft"},
    "bahnhof":   {"lat": 47.416500, "lng": 9.623000, "label": "Dorfkern / Bahnhof (Tal)"},
}

def elev_grid(latlng_pairs):
    lats = ",".join(f"{a:.5f}" for a,_ in latlng_pairs)
    lngs = ",".join(f"{b:.5f}" for _,b in latlng_pairs)
    url = f"https://api.open-meteo.com/v1/elevation?latitude={lats}&longitude={lngs}"
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.loads(r.read())["elevation"]

# Grid erzeugen
pts = []
for j in range(N):
    for i in range(N):
        lat = LAT_MIN + (LAT_MAX-LAT_MIN)*j/(N-1)
        lng = LNG_MIN + (LNG_MAX-LNG_MIN)*i/(N-1)
        pts.append((lat,lng))

elevs = []
BATCH = 100
PROG = "/tmp/terrain_prog.json"
# Fortschritts-Datei für Wiederaufnahme (Gateway-Restarts überleben)
done = 0
if os.path.exists(PROG):
    try:
        pv = json.load(open(PROG)); done = len(pv); elevs = pv
        print(f"  Wiederaufnahme ab Batch {done//BATCH}: {done} Punkte bereits da", flush=True)
    except Exception:
        done = 0; elevs = []
for k in range(0, len(pts), BATCH):
    if k < done:
        continue
    chunk = pts[k:k+BATCH]
    # Chunk wird so lange wiederholt, bis es durchkommt (Rate-Limit überleben).
    for attempt in range(40):
        try:
            ev = elev_grid(chunk); elevs.extend(ev)
            json.dump(elevs, open(PROG, "w"))
            break
        except Exception as e:
            if "429" in str(e):
                time.sleep(min(30, 5*(attempt+1)))  # lange Pause bei Rate-Limit
            elif attempt == 39:
                raise
            else:
                time.sleep(2)
    time.sleep(1.5)  # ruhig bleiben zwischen Batches
    print(f"  batch {k//BATCH+1}: {len(elevs)}/{len(pts)}", flush=True)
if os.path.exists(PROG): os.remove(PROG)

# Höhen-Statistik
lo, hi = min(elevs), max(elevs)
out = {
    "lat_min": LAT_MIN, "lat_max": LAT_MAX, "lng_min": LNG_MIN, "lng_max": LNG_MAX,
    "n": N, "elevation_min": lo, "elevation_max": hi,
    "elevation_range": hi-lo,
    "grid": elevs,  # row-major, j=lat (N), i=lng (N)
    "anchors": {
        **ANCHORS,
        # Anker-Höhen aus API ergänzt (unten)
    },
}
# Unvollständig = nicht schreiben (Prog-Datei bleibt für Wiederaufnahme).
if len(elevs) != N*N:
    print(f"WARNUNG: nur {len(elevs)}/{N*N} Punkte — Datei nicht geschrieben, Fortschritt bleibt in {PROG}", flush=True)
    raise SystemExit(1)
# Anker-Elevations aus API holen (eindeutig)
al = [(ANCHORS[a]["lat"], ANCHORS[a]["lng"]) for a in ANCHORS]
ae = elev_grid(al)
for a, e in zip(ANCHORS, ae):
    ANCHORS[a]["elev"] = e

json.dump(out, open("public/globe/terrain-dornbirn.json","w"))
print(f"FERTIG: grid {N}x{N}, Höhe {lo:.0f}–{hi:.0f}m (Spannweite {hi-lo:.0f}m)")
print("Anker:", {a: ANCHORS[a].get("elev") for a in ANCHORS})
