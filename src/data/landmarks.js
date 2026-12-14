// Neue Erde — Landmark-Registry für das Paralleluniversum (Free People Globe).
//
// Kernidee (Chris, 2026-12-12, bestätigt als Paralleluniversum):
//   Die Neue Erde ist ein Paralleluniversum, das die echte Welt spiegelt.
//   - Wo in echt ein bekanntes Schloss steht, steht bei uns ein Spiegel-Schloss
//     an exakt derselben Stelle (lat/lng).
//   - Wo in echt eine Hauptstadt steht, wächst bei uns eine eigene Hauptstadt —
//     beginnend mit einem Dorf, das durch echte Community-Aktionen weiterwächst.
//   - Die „Grundausstattungslandschaft" (Alice-in-Wonderland-Prop-Set) liegt
//     dauerhaft über der ganzen Erde — auch hinter dem Nebel. Der Nebel ist nur
//     ein Schleier; die Welt ist immer da, man muss sie nur freispenden.
//
// Modell:
//   CASTLE_MIRRORS  → echtes Schloss  → unser Spiegel-Schloss (gleiche lat/lng)
//   CAPITAL_SEEDS   → echte Hauptstadt → unsere Stadt, startet als Dorf (stage:'dorf')
//
// stage: 'dorf' → 'markt' → 'stadt' (Wachstum, gekoppelt an reale Aktionen in Phase B)
// glb:   Dateiname in public/city (leer = prozedural / noch zu generieren)

// --- Alice-in-Wonderland Grundausstattungslandschaft ----------------------
// Dauerhafter Prop-Set über der ganzen Erde. Diese Hero-Modelle werden in
// Tripo generiert, komprimiert und prozedural (deterministischer Seed)
// gestreut. Leere glb = noch offen / prozeduraler Platzhalter.
export const ALICE_LAYER = {
  props: [
    { id: 'mushroom-giant',  name: 'Riesepilz',          glb: 'mushroom_giant', weight: 10 },
    { id: 'flower-mega',     name: 'Übergroße Blume',    glb: 'flower_mega',    weight: 9  },
    { id: 'tree-crooked',    name: 'Schiefes Haus-Baum', glb: 'tree_crooked',   weight: 8  },
    { id: 'rabbit-hole',     name: 'Kaninchenloch',      glb: 'rabbit_hole',    weight: 5  },
    { id: 'checker-board',   name: 'Schachbrett-Pfad',   glb: 'checker_path',   weight: 4  },
    { id: 'glass-dome',      name: 'Glashaube',          glb: 'glass_dome',     weight: 3  },
    { id: 'giant-clock',     name: 'Riesenuhr',          glb: 'giant_clock',    weight: 2  },
    { id: 'teapot-land',     name: 'Teegarten',          glb: 'teapot_land',    weight: 3  },
  ],
  // Gesamtauflage über die ganze Kugel (Atmosphäre, nicht Clutter).
  total: 440,
};

// --- Spiegel-Schlösser: echtes Schloss → unser Schloss --------------------
// coords = echte Position (lat/lng). ourGlb = unser Modell in public/city.
export const CASTLE_MIRRORS = [
  { id: 'neuschwanstein',   real: 'Schloss Neuschwanstein', lat: 47.5577, lng: 10.7498, ourGlb: 'schloss-alice', ourName: 'Unser Schloss (Spiegel)' },
  { id: 'hohensalzburg',    real: 'Festung Hohensalzburg',  lat: 47.7867, lng: 13.0425, ourGlb: 'schloss-alice',   ourName: 'Unser Schloss (Spiegel)' },
  { id: 'windsor',          real: 'Windsor Castle',         lat: 51.4839, lng: -0.5699, ourGlb: 'schloss-alice', ourName: 'Unser Schloss (Spiegel)' },
  { id: 'edinburgh',        real: 'Edinburgh Castle',       lat: 55.9486, lng: -3.1999, ourGlb: 'schloss-alice', ourName: 'Unser Schloss (Spiegel)' },
  { id: 'prague',           real: 'Prager Burg',            lat: 50.0900, lng: 14.4010, ourGlb: 'schloss-alice', ourName: 'Unser Schloss (Spiegel)' },
  { id: 'budapest',         real: 'Vajdahunyad Castle',     lat: 47.4967, lng: 19.0560, ourGlb: 'schloss-alice', ourName: 'Unser Schloss (Spiegel)' },
  { id: 'malbork',          real: 'Marienburg (Malbork)',   lat: 54.0376, lng: 19.0271, ourGlb: 'schloss-alice',   ourName: 'Unser Schloss (Spiegel)' },
  { id: 'bran',             real: 'Bran Castle (Dracula)',  lat: 45.6998, lng: 25.6331, ourGlb: 'schloss-alice',   ourName: 'Bran (unser Spiegel)' },
  { id: 'ljubljana',        real: 'Triburg Ljubljana',      lat: 46.0475, lng: 14.5197, ourGlb: 'schloss-alice',          ourName: 'Triburg (unser Spiegel)' },
  { id: 'bratislava',       real: 'Bratislava Castle',      lat: 48.1438, lng: 17.1057, ourGlb: 'schloss-alice',          ourName: 'Bratislava (unser Spiegel)' },
  { id: 'chillon',          real: 'Chillon (Montreux)',     lat: 46.3653, lng: 6.8558,  ourGlb: 'schloss-alice',   ourName: 'Chillon (unser Spiegel)' },
  { id: 'hohenzollern',     real: 'Hohenzollern',           lat: 48.3144, lng: 8.9647,  ourGlb: 'schloss-alice',  ourName: 'Hohenzollern (unser Spiegel)' },
];

// --- Spiegel-Häfen: echter Containerhafen → unser Hafen (Chris, 2026-12-14) --
// Die Kategorie fehlte komplett — Genua & Co. waren leer. Prozedurales
// Low-Poly-Modell (Kai + Kräne + Container), eigene Form, keine Real-Kopie.
export const PORT_MIRRORS = [
  { id: 'genoa',       real: 'Hafen Genua',             lat: 44.4056, lng: 8.9463,    ourName: 'Unser Hafen (Spiegel)' },
  { id: 'rotterdam',   real: 'Hafen Rotterdam',         lat: 51.9244, lng: 4.4777,    ourName: 'Unser Hafen (Spiegel)' },
  { id: 'shanghai',    real: 'Hafen Shanghai',          lat: 31.2248, lng: 121.4970,  ourName: 'Unser Hafen (Spiegel)' },
  { id: 'hamburg',     real: 'Hafen Hamburg',           lat: 53.5370, lng: 9.9723,    ourName: 'Unser Hafen (Spiegel)' },
  { id: 'antwerp',     real: 'Hafen Antwerpen',         lat: 51.2633, lng: 4.4035,    ourName: 'Unser Hafen (Spiegel)' },
  { id: 'singapore',   real: 'Hafen Singapur',          lat: 1.2644,  lng: 103.8461,  ourName: 'Unser Hafen (Spiegel)' },
  { id: 'barcelona',   real: 'Hafen Barcelona',         lat: 41.3614, lng: 2.1809,    ourName: 'Unser Hafen (Spiegel)' },
  { id: 'marseille',   real: 'Hafen Marseille',         lat: 43.2859, lng: 5.4274,    ourName: 'Unser Hafen (Spiegel)' },
  { id: 'piraeus',     real: 'Hafen Piräus',            lat: 37.9426, lng: 23.6136,   ourName: 'Unser Hafen (Spiegel)' },
  { id: 'istanbul',    real: 'Hafen Istanbul',          lat: 41.0082, lng: 28.9784,   ourName: 'Unser Hafen (Spiegel)' },
  { id: 'dubai',       real: 'Hafen Dubai (Jebel Ali)', lat: 25.0000, lng: 55.0640,   ourName: 'Unser Hafen (Spiegel)' },
  { id: 'la',          real: 'Hafen Los Angeles',       lat: 33.7257, lng: -118.2734, ourName: 'Unser Hafen (Spiegel)' },
  { id: 'longbeach',   real: 'Hafen Long Beach',        lat: 33.7565, lng: -118.1996, ourName: 'Unser Hafen (Spiegel)' },
  { id: 'busan',       real: 'Hafen Busan',             lat: 35.1000, lng: 129.0600,  ourName: 'Unser Hafen (Spiegel)' },
  { id: 'tianjin',     real: 'Hafen Tianjin',           lat: 38.9830, lng: 117.7750,  ourName: 'Unser Hafen (Spiegel)' },
  { id: 'ningbo',      real: 'Hafen Ningbo',            lat: 29.8683, lng: 122.0236,  ourName: 'Unser Hafen (Spiegel)' },
  { id: 'shenzhen',    real: 'Hafen Shenzhen',          lat: 22.5480, lng: 114.2490,  ourName: 'Unser Hafen (Spiegel)' },
  { id: 'felixstowe',  real: 'Hafen Felixstowe',        lat: 51.9507, lng: 1.3604,    ourName: 'Unser Hafen (Spiegel)' },
  { id: 'valparaiso',  real: 'Hafen Valparaíso',        lat: -33.0272, lng: -71.6017, ourName: 'Unser Hafen (Spiegel)' },
];

// --- Hauptstadt-Samen: echte Hauptstadt → unsere Stadt (startet als Dorf) --
// stage:'dorf' = Startzustand. Wächst über echte Community-Aktionen (Phase B):
//   dorf → markt → stadt. each seed trägt ein Free People Home + erste Häuser.
export const CAPITAL_SEEDS = [
  { id: 'vienna',     real: 'Wien',        lat: 48.2082, lng: 16.3738, stage: 'dorf', ourName: 'Wien (freie Stadt)' },
  { id: 'berlin',     real: 'Berlin',      lat: 52.5200, lng: 13.4050, stage: 'dorf', ourName: 'Berlin (freie Stadt)' },
  { id: 'paris',      real: 'Paris',       lat: 48.8566, lng: 2.3522,  stage: 'dorf', ourName: 'Paris (freie Stadt)' },
  { id: 'london',     real: 'London',      lat: 51.5074, lng: -0.1278, stage: 'dorf', ourName: 'London (freie Stadt)' },
  { id: 'rome',       real: 'Rom',         lat: 41.9028, lng: 12.4964, stage: 'dorf', ourName: 'Rom (freie Stadt)' },
  { id: 'madrid',     real: 'Madrid',      lat: 40.4168, lng: -3.7038, stage: 'dorf', ourName: 'Madrid (freie Stadt)' },
  { id: 'brussels',   real: 'Brüssel',     lat: 50.8503, lng: 4.3517,  stage: 'dorf', ourName: 'Brüssel (freie Stadt)' },
  { id: 'bern',       real: 'Bern',        lat: 46.9481, lng: 7.4474,  stage: 'dorf', ourName: 'Bern (freie Stadt)' },
  { id: 'warsaw',     real: 'Warschau',    lat: 52.2297, lng: 21.0122, stage: 'dorf', ourName: 'Warschau (freie Stadt)' },
  { id: 'budapest',   real: 'Budapest',    lat: 47.4979, lng: 19.0402, stage: 'dorf', ourName: 'Budapest (freie Stadt)' },
  { id: 'prague',     real: 'Prag',        lat: 50.0755, lng: 14.4378, stage: 'dorf', ourName: 'Prag (freie Stadt)' },
  { id: 'athens',     real: 'Athen',       lat: 37.9838, lng: 23.7275, stage: 'dorf', ourName: 'Athen (freie Stadt)' },
  { id: 'lisbon',     real: 'Lissabon',    lat: 38.7223, lng: -9.1393, stage: 'dorf', ourName: 'Lissabon (freie Stadt)' },
  { id: 'stockholm',  real: 'Stockholm',   lat: 59.3293, lng: 18.0686, stage: 'dorf', ourName: 'Stockholm (freie Stadt)' },
  { id: 'oslo',       real: 'Oslo',        lat: 59.9139, lng: 10.7522, stage: 'dorf', ourName: 'Oslo (freie Stadt)' },
  { id: 'copenhagen', real: 'Kopenhagen',  lat: 55.6761, lng: 12.5683, stage: 'dorf', ourName: 'Kopenhagen (freie Stadt)' },
  { id: 'zagreb',     real: 'Zagreb',      lat: 45.8150, lng: 15.9819, stage: 'dorf', ourName: 'Zagreb (freie Stadt)' },
  { id: 'dublin',     real: 'Dublin',      lat: 53.3498, lng: -6.2603, stage: 'dorf', ourName: 'Dublin (freie Stadt)' },
  { id: 'reykjavik',  real: 'Reykjavík',   lat: 64.1466, lng: -21.9426, stage: 'dorf', ourName: 'Reykjavík (freie Stadt)' },
  { id: 'luxembourg', real: 'Luxemburg',   lat: 49.6110, lng: 6.1300,  stage: 'dorf', ourName: 'Luxemburg (freie Stadt)' },
];

// Alle Mirror-Punkte (für Globe-Erzeugung + Unschärfe-Zonen).
export const LANDMARKS = [...CASTLE_MIRRORS, ...CAPITAL_SEEDS];
