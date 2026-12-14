// WWFP Metaverse — Level Dornbirn (7 km, 1:1-Maßstab, 1 Unit = 1 Meter).
//
// Konzept (Chris, 2026-12-14): WWFP ist der digitale Immobilienentwickler.
// Die Geografie ist 1:1 echt (Bodensee, Rhein, Berge) — der Besucher erkennt
// seine reale Umgebung und hat Orientierung. WWFP übernimmt die großen POIs
// (Bahnhof, Halle, Schlösser, Häfen, Wahrzeichen), zeigt die
// Hauptverkehrsachsen, bebaut sie mit Grundausstattung und hält alle
// Grundstücke über Schilder ("Property for Sale" / "Beach Villa for Sale")
// im Verkauf. Ohne WWFP und ohne Nebel-Auflösung baut niemand.
//
// Koordinaten: echte WGS84 (Lat/Lng) — level-scene.js projiziert sie auf
// das Terrain. Elevation kommt aus dornbirn-fine-7km.json (Terrarium SRTM).

// --- WWFP-POIs (von uns kuratierte Bauten, 1:1-Assets) ---------------------
export const LEVEL_POIS = [
  // Ortsnamen (große Labels, keine Assets) — Orientierung im 7km-Level.
  {
    id: 'stadt-dornbirn',
    name: 'DORNBIRN',
    kind: 'city',
    lat: 47.4165, lng: 9.7460, // Stadtzentrum (OSM-Siedlungskern)
    labelH: 170,
    description: 'Dornbirn — unsere Stadt. Die große Siedlung hier ist Dornbirn selbst (OSM-Dichte, Marktplatz in der Mitte).',
  },
  {
    id: 'ort-wolfurt',
    name: 'WOLFURT',
    kind: 'city',
    lat: 47.4667813, lng: 9.7501970, // OSM: Wolfurt
    labelH: 120,
    description: 'Wolfurt — nördlicher Nachbar, ~8 km ab dem Marktplatz (Navi-Referenz Chris, 2026-12-14).',
  },
  {
    id: 'ort-ems',
    name: 'EMS (Dornbirn)',
    kind: 'city',
    lat: 47.3648, lng: 9.6890, // Dornbirner Stadtteil im Rheintal (OSM-Dichte ~960 Gebäude)
    labelH: 120,
    description: 'Ems — Dornbirner Stadtteil im Rheintal, Südwesten des Levels.',
  },
  {
    id: 'stadtmitte-marktplatz',
    name: 'Stadtmitte Dornbirn — Marktplatz',
    kind: 'plaza',
    lat: 47.4137283, lng: 9.7437480, // Nominatim: Marktplatz, Markt
    labelH: 45, flyDist: 110,
    description: 'Herz der Stadt. Hier beginnt jede Tour durch Dornbirn — rundum echte Bebauung (OSM).',
  },
  {
    id: 'free-people-haus',
    name: 'Free People — Unser Haus',
    asset: '/levels/assets/house.glb',
    accent: true,
    lat: 47.4118248, lng: 9.7659734,
    rotY: 90, scale: 1.8,
    labelH: 34, flyDist: 50,
    description: 'Unser Zuhause: Watzenegg 10, 6850 Dornbirn. WWFP hat hier sein Herz. — Der goldene Weg (FW1) führt von hier direkt zum Marktplatz.',
  },
  {
    id: 'bahnhof-dornbirn',
    name: 'Bahnhof Dornbirn',
    asset: '/levels/assets/bahnhof.glb',
    lat: 47.4171541, lng: 9.7386475, // Nominatim: Dornbirn Bahnhof, Markt
    rotY: -90, scale: 1,
    description: 'Unser zentraler Knotenpunkt — Ankunft für alle, die WWFP beitreten wollen.',
  },
  {
    id: 'oberdorfer-turm',
    name: 'Oberdorfer Turm (Ruine)',
    asset: '/levels/assets/rock.glb', // echte Ruine, Platzhalter-Asset bis echtes GLB da ist
    lat: 47.4098578, lng: 9.7518038, // OSM: ruins "Oberdorfer Turm"
    rotY: 0, scale: 1.4,
    description: 'Mittelalterliche Turmruine im Oberdorf — direkt am Weg zwischen Haus und Marktplatz.',
  },
  {
    id: 'bergfried-hochwart',
    name: 'Bergfried am Hang',
    asset: '/levels/assets/rock.glb',
    lat: 47.4280, lng: 9.7350, // Hügel östl. Zentrum
    rotY: 0, scale: 2.2,
    description: 'Alter Bergfried auf dem Hügel — Blick über das Tal bis nach Bregenz.',
  },
];

// --- Häfen (1:1, an den echten Uferstellen) --------------------------------
// (Hafen Hard + Rheindocks liegen außerhalb der 7-km-Kiste um das Haus —
//  kommen ins Rheintal-Region-Level. Hier: Anlegesteg an der Dornbirner Ache.)
export const LEVEL_HAFENS = [
  { id: 'ache-dock-nord', name: 'Ache-Dock Nord', lat: 47.4496, lng: 9.7118, rotY: -90 },
  { id: 'ache-dock-sued', name: 'Ache-Dock Süd', lat: 47.4204, lng: 9.7232, rotY: -90 },
];

// --- Verkaufbare Grundstücke (Schilder statt Gebäude) ----------------------
// sign: Text auf dem Schild · tier: Preisstufe · lat/lng: echte Position.
// Alle Plots innerhalb der 7-km-Kiste um das Haus (2026-12-14 neu sortiert),
// Haus als Wertanker (View-Plots = begehrteste Lage, direkt an der Community).
export const LEVEL_PLOTS = [
  // View-Grundstücke am Hang um unser Haus (Seitenkette, Blick ins Tal)
  { id: 'plot-view-1', sign: 'View Estate for Sale', lat: 47.4135, lng: 9.7720, tier: 'view' },
  { id: 'plot-view-2', sign: 'View Estate for Sale', lat: 47.4105, lng: 9.7780, tier: 'view' },
  { id: 'plot-view-3', sign: 'WWFP Community Land', lat: 47.4125, lng: 9.7685, tier: 'view' },
  // Altstadt / Tal (Marktplatz, Oberdorf) — fußläufig zur Community
  { id: 'plot-valley-1', sign: 'Town Plot for Sale', lat: 47.4125, lng: 9.7390, tier: 'valley' },
  { id: 'plot-valley-2', sign: 'Town Plot for Sale', lat: 47.4165, lng: 9.7470, tier: 'valley' },
  { id: 'plot-valley-3', sign: 'Town Plot for Sale', lat: 47.4115, lng: 9.7455, tier: 'valley' },
  // Straßengrundstücke Richtung Bregenz (L203/L41)
  { id: 'plot-strasse-1', sign: 'Property for Sale', lat: 47.4450, lng: 9.7350, tier: 'street' },
  { id: 'plot-strasse-2', sign: 'Property for Sale', lat: 47.4600, lng: 9.7420, tier: 'street' },
  // Wolfurt (Norden)
  { id: 'plot-wolfurt-1', sign: 'Property for Sale', lat: 47.4660, lng: 9.7570, tier: 'street' },
  // Ems (Rheintal, Südwesten)
  { id: 'plot-ems-1', sign: 'Property for Sale', lat: 47.3680, lng: 9.6950, tier: 'street' },
  // Wald-/Natur-Grundstücke (östliche Hügel, Heilenberg/Kehlegg)
  { id: 'plot-wald-1', sign: 'Forest Plot for Sale', lat: 47.4180, lng: 9.7950, tier: 'forest' },
  { id: 'plot-wald-2', sign: 'Forest Plot for Sale', lat: 47.4260, lng: 9.8100, tier: 'forest' },
];

// --- Preisstufen (digitale Immobilien, wie im Metaverse) -------------------
export const PLOT_PRICES = {
  view: 'ab 25.000 €',
  valley: 'ab 12.000 €',
  street: 'ab 8.000 €',
  forest: 'ab 3.500 €',
};
