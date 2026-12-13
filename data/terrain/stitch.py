"""Fuegt 4x4 z13-WebMercator-Kacheln (256x256) zu einem Gelaende-Grid zusammen.
Speichert grid.bin (float32, Meter) + grid.json (Metadaten in lokalen Metern)."""
import tifffile, numpy as np, json, math

Z = 13
X0, Y0 = 4313, 2865          # linke/obere Kachel; Dornbirn liegt in 4315/2867
N = 4                        # 4x4 Kacheln
T = 512                      # Pixel pro Kachel
W = N * T                    # 1024

grid = np.full((W, W), np.nan, np.float32)
for ty in range(N):
    for tx in range(N):
        a = tifffile.imread(f"raw/z13_{X0+tx}_{Y0+ty}.tif").astype(np.float32)
        grid[ty*T:(ty+1)*T, tx*T:(tx+1)*T] = a

# WebMercator-Koordinaten der Kacheln -> Grad
def lon_of(x): return x / 2**Z * 360 - 180
def lat_of(y):
    n = math.pi - 2 * math.pi * y / 2**Z
    return math.degrees(math.atan(math.sinh(n)))

lon_l, lon_r = lon_of(X0), lon_of(X0 + N)
lat_t, lat_b = lat_of(Y0), lat_of(Y0 + N)
print(f"Grad: lon {lon_l:.4f}..{lon_r:.4f}, lat {lat_b:.4f}..{lat_t:.4f}")

# lokale Meter (equirectangular an Mittel-Latitude, gut genug fuer ~20 km)
lat_c = math.radians((lat_t + lat_b) / 2)
m_per_deg_lon = 111320 * math.cos(lat_c)
m_per_deg_lat = 110574
# Dornbirn-Referenz: lat 47.417, lon 9.626 -> Lokalkoordinate
DB_LAT, DB_LON = 47.417, 9.626
x0m = (lon_l - DB_LON) * m_per_deg_lon
y0m = (DB_LAT - lat_t) * m_per_deg_lat  # nach oben (nord) positiv
cell = ((lon_r - lon_l) / N / T) * m_per_deg_lon
print(f"Zelle: {cell:.2f} m, Grid: {W}x{W}, x0={x0m:.0f}m y0={y0m:.0f}m")

# Dornbirn-Position im Grid (Spalten, Zeilen)
db_c = (DB_LON - lon_l) / (lon_r - lon_l) * W
db_r = (lat_t - DB_LAT) / (lat_t - lat_b) * W
print(f"Dornbirn im Grid: col {db_c:.1f}, row {db_r:.1f}")

# NODATA/-9999 und Ausreisser bereinigen
mask = (grid < -1000) | (grid > 4000) | np.isnan(grid)
if mask.any():
    print("NODATA-Zellen:", mask.sum(), "-> mit Median gefuellt")
    med = np.nanmedian(np.where(mask, np.nan, grid))
    idx = np.argwhere(mask)
    grid[idx] = med

grid.astype(np.float32).tofile("grid.bin")
meta = {
    "w": W, "h": W,
    "cellM": cell,
    "x0": x0m, "y0": y0m,           # lokale Meter, Nord = +y, Ost = +x
    "dbCol": db_c, "dbRow": db_r,
    "lon": [lon_l, lon_r], "lat": [lat_b, lat_t],
    "heightMin": float(grid.min()), "heightMax": float(grid.max()),
}
json.dump(meta, open("grid.json", "w"), indent=1)
print("Hoehe: min", round(meta['heightMin'],1), "max", round(meta['heightMax'],1))
print("OK: grid.bin + grid.json")
