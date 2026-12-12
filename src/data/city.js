// Free People City — Datenmodell für die 3D-Gemeinde „Auefeld".
//
// WACHSBAR: Neue Mitglieder oder Shops hier (bzw. in shops.js) ergänzen —
// die Gemeinde generiert sich selbst aus diesen Daten.
//
// Koordinaten: x = links/rechts, z = nord/süd (nord = -z). Die Aue (Fluss)
// liegt im Süden. Das Dorfzentrum (Marktplatz/Brunnen) liegt bei (0, 2).
//
// PREISABSTUFUNG (bewusst sichtbar, wie in der echten Welt):
//   tier1  Kleines Haus        ab 300 €    — einfache Hütte/Anbau
//   tier2  Mittelhaus          ab 800 €
//   tier3  Großes Haus         ab 1.500 €  — zweigeschossig
//   manor  Herrenhaus-Grund    ab 5.000 €
//   farm   Bauernhof-Grund     ab 12.000 €
// Zentrumsnähe = teuer, Rand = günstig. Das gibt der Gemeinde ihre
// soziale Struktur: Zentrum (Shops/Markt) → Wohnring → Bauernhöfe/Herrenhäuser.

import { shops } from './shops.js';

// Farbpallette für Wohnhäuser (Low-Poly, warme/erdige Töne).
const HOUSE_COLORS = [
  '#d98c5f',
  '#c9b18a',
  '#8fae7e',
  '#b5654f',
  '#7d9c8a',
  '#c2a385',
  '#a3b18a',
  '#c98a6a',
];

// --- Das Free People Home (Zentrale, Dorfzentrum) -------------------------
const HOME = {
  kind: 'home',
  id: 'free-people-home',
  name: 'Free People Home',
  color: '#b5824a',
  x: 0,
  z: -14,
  rot: 0,
};

// --- Markt (Rund um den Marktplatz) ---------------------------------------
// Marktstände sind Figuren + Tisch + gestreiftes Zelt — kein Gebäude.
const STALLS = [
  { id: 'stall-1', name: 'Obst & Gemüse', x: 15, z: -7, rot: -1.2, stripes: ['#c0392b', '#f2e9d8'], goods: 0xc0392b },
  { id: 'stall-2', name: 'Käse & Brot', x: 20, z: 3, rot: -1.6, stripes: ['#2e6da4', '#f2e9d8'], goods: 0xcaa46a },
  { id: 'stall-3', name: 'Blumen & Kräuter', x: 15, z: 13, rot: 2.4, stripes: ['#4a8a3f', '#f2e9d8'], goods: 0xd98c5f },
  { id: 'stall-4', name: 'Handwerk', x: 5, z: 19, rot: 2.9, stripes: ['#b5654f', '#f2e9d8'], goods: 0x8a5a33 },
];

// Straßenhändler (FIGUR mit Tisch, kein Gebäude) — vertickt GrapheneOS.
const GRAPHENEOS = {
  kind: 'vendor',
  id: 'grapheneos-stand',
  name: 'GrapheneOS',
  x: 27,
  z: -3,
  rot: 0.1,
};

// --- Unsere eigenen Läden (Zentrumsring) ----------------------------------
const CONNECT = {
  kind: 'connect',
  id: 'free-people-connect',
  name: 'Free People Connect',
  color: '#4a7fb5',
  x: -20,
  z: -8,
  rot: 0.12,
};
const FANARTIKEL = {
  kind: 'fanartikel',
  id: 'wwfp-fanartikel',
  name: 'WWFP Fanartikel',
  color: '#b56a9a',
  x: 24,
  z: 16,
  rot: -0.12,
};
const KARGDESIGN = {
  kind: 'kargdesign',
  id: 'karg-design',
  name: 'karg.design',
  color: '#4a5560',
  x: -26,
  z: 8,
  rot: 0.18,
};

// --- Unser Grundstück: Außenlage Westen (Brennerei gehört ans Dorfrand) ----
const BREWERY = {
  kind: 'brennerei',
  id: 'shop-woascht-wohl',
  slug: 'woascht-wohl',
  name: 'WWFP Tradition & Brennerei',
  color: '#a86b3c',
  x: -56,
  z: -20,
  rot: 0.35,
};
const ANNEX = {
  kind: 'annex',
  id: 'our-annex',
  name: 'Mühle & Lager',
  color: '#8a6a48',
  x: -68,
  z: -8,
  rot: 0.35,
};
const GARDEN = {
  kind: 'garden',
  id: 'wwfp-garden',
  name: 'WWFP Garten',
  x: -54,
  z: 4,
};
export const GARDEN_PROGRESS = { planted: 0, total: 100, pricePer: 25, goalAmount: 2500 };

// --- Bauernhöfe (Außenlage, nie mitten im Dorf) ----------------------------
const FARMS = [
  { id: 'farm-1', name: 'Hubers Bauernhof', x: -78, z: 28, rot: 0.5, tier: 'farm', price: 'ab 12.000 €' },
  { id: 'farm-2', name: 'Gut Rosenau', x: 82, z: 10, rot: -2.6, tier: 'farm', price: 'ab 12.000 €' },
];

// --- Herrenhäuser (Randlagen, repräsentativ) -------------------------------
const MANORS = [
  { id: 'manor-1', name: 'Altes Jagdhaus', x: 58, z: -42, rot: 2.8, price: 'ab 5.000 €' },
  { id: 'manor-2', name: 'Herrenhaus Lindenau', x: -48, z: -58, rot: 0.6, price: 'ab 5.000 €' },
];

// --- Schloss & Wachtürme (Studio-GLB, nordwestliche Hochebene) --------------
// glb = Dateiname in public/city, glbH = Zielhöhe, clearTrees = Baumfreiradius.
const CASTLES = [
  { kind: 'castle', id: 'schloss-auefeld', name: 'Schloss Auefeld', glb: 'castle_neuschw_1', glbH: 26, x: -72, z: -78, clearTrees: 22, color: '#cfd3d8',
    description: 'Das Herz der Auefeld-Legende — von der Gemeinschaft Stein für Stein restauriert.' },
  { kind: 'castle', id: 'wachturm-nord', name: 'Wachturm Nord', glb: 'tower_1', glbH: 11, x: -56, z: -62, clearTrees: 10, color: '#c9b18a' },
  { kind: 'castle', id: 'wachturm-west', name: 'Wachturm West', glb: 'tower_2', glbH: 11, x: -88, z: -62, clearTrees: 10, color: '#c9b18a' },
];

// --- Schloss-Grundstücke (Premium-Plots mit Studio-Modell) ------------------
const CASTLE_PLOTS = [
  { x: 66, z: -58, tier: 3, glb: 'castle_neuschw_2', glbH: 20, clearTrees: 18 },
  { x: 76, z: 34, tier: 3, glb: 'castle_generic', glbH: 20, clearTrees: 18 },
  { x: -72, z: 48, tier: 3, glb: 'castle_neuschw_3', glbH: 20, clearTrees: 18 },
  { x: 86, z: -20, tier: 2, glb: 'castle_neuschw_4', glbH: 18, clearTrees: 16 },
  { x: 44, z: -64, tier: 2, glb: 'castle_neuschw_5', glbH: 18, clearTrees: 16 },
];

// --- Hobbiten-Hügel (mitgliedereigene Höhlensiedlung, östlicher Rand) -------
const HOBBIT_SPOTS = [
  { id: 'house-9', name: 'Familie T.', tier: 2, x: 48, z: 44, glb: 'hobbit_1', glbH: 5, clearTrees: 10 },
  { id: 'house-10', name: 'Familie R.', tier: 2, x: 58, z: 50, glb: 'hobbit_2', glbH: 5, clearTrees: 10 },
  { id: 'house-11', name: 'Familie N.', tier: 2, x: 68, z: 44, glb: 'hobbit_3', glbH: 5, clearTrees: 12 },
  { id: 'house-12', name: 'Familie V.', tier: 2, x: 56, z: 38, glb: 'hobbit_4', glbH: 6, clearTrees: 10 },
  { id: 'house-13', name: 'Familie C.', tier: 2, x: 78, z: 48, glb: 'cave_1', glbH: 6, clearTrees: 10 },
  { id: 'house-14', name: 'Familie O.', tier: 2, x: 42, z: 52, glb: 'cave_2', glbH: 6, clearTrees: 8 },
];

// --- Öko-Architektur & Alice-Häuser (Studio-GLB, Mitgliederwohnräume) -------
const ECO_SPOTS = [
  { id: 'house-15', name: 'Familie P.', tier: 2, x: -30, z: 8, glb: 'organic_house_1', glbH: 5 },
  { id: 'house-16', name: 'Familie Q.', tier: 2, x: -14, z: 6, glb: 'organic_house_2', glbH: 5 },
  { id: 'house-17', name: 'Familie F.', tier: 2, x: 6, z: -52, glb: 'curvy_organic', glbH: 6, clearTrees: 8 },
  { id: 'house-18', name: 'Familie E.', tier: 3, x: -46, z: -40, glb: 'organic_arch', glbH: 6 },
  { id: 'house-19', name: 'Familie J.', tier: 2, x: -24, z: -44, glb: 'organic_arch_1', glbH: 5 },
  { id: 'house-20', name: 'Familie Z.', tier: 2, x: -60, z: 22, glb: 'house_earthbag', glbH: 5 },
  { id: 'house-21', name: 'Familie U.', tier: 2, x: -48, z: 24, glb: 'house_grassroof', glbH: 5 },
  { id: 'house-22', name: 'Familie Y.', tier: 2, x: -20, z: 52, glb: 'house_shell', glbH: 5 },
  { id: 'house-23', name: 'Familie X.', tier: 2, x: 24, z: 52, glb: 'house_white', glbH: 5 },
  { id: 'house-24', name: 'Familie A.', tier: 3, x: 72, z: 20, glb: 'villa_eco', glbH: 8, clearTrees: 12 },
  { id: 'haus-pilz', name: 'Pilzhaus', tier: 2, x: -52, z: 36, glb: 'house_colorful_1', glbH: 5 },
  { id: 'haus-tee', name: 'Teehaus', tier: 2, x: 32, z: 50, glb: 'house_colorful_2', glbH: 5 },
  { id: 'haus-spiegel', name: 'Spiegelhaus', tier: 2, x: -32, z: 52, glb: 'house_colorful_3', glbH: 5, clearTrees: 10 },
];

// --- Gemeinschaftszelt (Festwiese) & Gewächshaus -----------------------------
const TENTS = [
  { kind: 'tent', id: 'festwiese-zelt', name: 'Festwiese', glb: 'tent_white', glbH: 6, x: 48, z: 18, clearTrees: 10, color: '#f2e9d8',
    description: 'Hier treffen sich alle bei Festen, Märkten und Gemeinschaftsabenden.' },
];
const GREENHOUSES = [
  { kind: 'garden', id: 'wwfp-gewachshaus', name: 'WWFP Gewächshaus', glb: 'greenhouse_1', glbH: 6, x: -50, z: 12 },
];

// --- Wohnhäuser für Mitglieder (verteilt, Abstand, Preisstufen) ------------
const HOUSE_SPOTS = [
  { id: 'house-1', name: 'Familie M.', tier: 2, x: -17, z: -28, chatBadge: true },
  { id: 'house-2', name: 'Familie K.', tier: 1, x: -32, z: -20, chatBadge: false },
  { id: 'house-3', name: 'Familie S.', tier: 3, x: 18, z: -36, chatBadge: true },
  { id: 'house-4', name: 'Familie L.', tier: 2, x: 38, z: -16, chatBadge: false },
  { id: 'house-5', name: 'Familie B.', tier: 1, x: -36, z: 30, chatBadge: true },
  { id: 'house-6', name: 'Familie W.', tier: 2, x: 28, z: 32, chatBadge: false },
  { id: 'house-7', name: 'Familie H.', tier: 1, x: -16, z: 42, chatBadge: false },
  { id: 'house-8', name: 'Familie G.', tier: 3, x: 14, z: 46, chatBadge: true },
];
export const HOUSE_PRICES = { 1: 'ab 300 €', 2: 'ab 800 €', 3: 'ab 1.500 €' };

// --- Telefonmasten (Mesh-Netzwerk, entlang der Wege) ------------------------
const POLE_SPOTS = [
  { id: 'pole-1', x: -11, z: -7 },
  { id: 'pole-2', x: 11, z: -7 },
  { id: 'pole-3', x: -18, z: 8 },
  { id: 'pole-4', x: 22, z: 8 },
  { id: 'pole-5', x: -7, z: 15 },
  { id: 'pole-6', x: 7, z: 15 },
  { id: 'pole-7', x: 0, z: -28 },
  { id: 'pole-8', x: 0, z: 24 },
  { id: 'pole-9', x: 0, z: -50 },
  { id: 'pole-10', x: -40, z: -10 },
];

// --- Freie Grundstücke (Wachstum, mit Preisstufe) ---------------------------
const PLOT_SPOTS = [
  { id: 'plot-1', x: -17, z: -46, tier: 1 },
  { id: 'plot-2', x: 17, z: -52, tier: 2 },
  { id: 'plot-3', x: 44, z: -4, tier: 1 },
  { id: 'plot-4', x: -42, z: 16, tier: 2 },
  { id: 'plot-5', x: 17, z: 30, tier: 2 },
  { id: 'plot-6', x: -17, z: 30, tier: 1 },
  { id: 'plot-7', x: 55, z: 26, tier: 2 },
  { id: 'plot-8', x: 44, z: -24, tier: 3 },
  { id: 'plot-9', x: -60, z: 46, tier: 1 },
  { id: 'plot-10', x: 66, z: -16, tier: 3 },
];

// --- Leere Ladenlokale (For Sale → Registrierung, Zentrumsring) -------------
const RING_SHOP_SPOTS = [
  { x: -30, z: -30, tier: 1 },
  { x: 40, z: -32, tier: 1 },
  { x: 34, z: 24, tier: 1 },
  { x: -28, z: 24, tier: 2 },
];

// --- Bauchläden (Gratis-Start-Level, am Markt) ------------------------------
const BAUCHLADEN_SPOTS = [
  { id: 'bauch-1', x: 9, z: -10 },
  { id: 'bauch-2', x: -8, z: 12 },
  { id: 'bauch-3', x: 30, z: 10 },
];

// --- Landschafts-Bäume (Wälder drumherum, große Welt) -----------------------
const FOREST = [];
(function makeForest() {
  const rng = (seed) => {
    let s = seed;
    return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  };
  const r = rng(42);
  // große Wälder in den Ecken der Gemeinde + Randbäume (kein Baum im Dorf)
  const clusters = [
    { cx: -85, cz: -60, n: 42, spread: 30 },
    { cx: 92, cz: 48, n: 46, spread: 32 },
    { cx: 90, cz: -52, n: 26, spread: 22 },
    { cx: -88, cz: 55, n: 30, spread: 24 },
    { cx: 20, cz: -85, n: 24, spread: 28 },
    { cx: -30, cz: 80, n: 20, spread: 26 },
  ];
  clusters.forEach((c) => {
    for (let i = 0; i < c.n; i++) {
      FOREST.push({ x: c.cx + (r() - 0.5) * c.spread * 2, z: c.cz + (r() - 0.5) * c.spread * 2, s: 0.8 + r() * 0.9 });
    }
  });
  // Einzelbäume im weiten Ring
  for (let i = 0; i < 70; i++) {
    const ang = r() * Math.PI * 2;
    const rad = 62 + r() * 50;
    FOREST.push({ x: Math.cos(ang) * rad, z: Math.sin(ang) * rad, s: 0.7 + r() * 0.8 });
  }
})();

// --- Straßen (für Szene + Minikarte) ---------------------------------------
export const ROADS = [
  { x1: 0, z1: -60, x2: 0, z2: 58, w: 3.4 },   // Nord-Süd-Hauptweg (Brücke bei z=58)
  { x1: -60, z1: 2, x2: 62, z2: 2, w: 3.2 },  // Ost-West-Dorfweg (Brücke bei x=45)
];
export const RIVER = { z1: 58, z2: 78, bridgeX: [0, 45] };

export function buildCityData() {
  const buildings = [];

  buildings.push(HOME);

  const realShop = shops.find((s) => s.slug === BREWERY.slug);
  buildings.push({ ...BREWERY, description: realShop ? realShop.description : '' });
  buildings.push(ANNEX);
  buildings.push(GARDEN);

  STALLS.forEach((s) => buildings.push({ kind: 'stall', ...s }));
  buildings.push(CONNECT, FANARTIKEL, KARGDESIGN, GRAPHENEOS);

  RING_SHOP_SPOTS.forEach((p, i) => {
    buildings.push({ kind: 'for-sale', id: `for-sale-${i + 1}`, name: 'For Sale', tier: p.tier, color: '#9a8a66', x: p.x, z: p.z });
  });

  BAUCHLADEN_SPOTS.forEach((p) => {
    buildings.push({ kind: 'bauchladen', id: p.id, name: 'Bauchladen – Gratis-Start', color: '#b58a5a', x: p.x, z: p.z });
  });

  FARMS.forEach((f) => buildings.push({ kind: 'farm', ...f }));
  MANORS.forEach((m) => buildings.push({ kind: 'manor', ...m }));

  CASTLES.forEach((c) => buildings.push(c));
  CASTLE_PLOTS.forEach((p, i) => {
    buildings.push({ kind: 'for-sale', id: `castle-plot-${i + 1}`, name: 'Schloss-Grundstück', tier: p.tier, color: '#cfd3d8', x: p.x, z: p.z, glb: p.glb, glbH: p.glbH, clearTrees: p.clearTrees });
  });

  HOBBIT_SPOTS.forEach((p, i) => {
    buildings.push({ kind: 'house', id: p.id, name: p.name, tier: p.tier, chatBadge: false, color: HOUSE_COLORS[(i + 8) % HOUSE_COLORS.length], x: p.x, z: p.z, glb: p.glb, glbH: p.glbH, clearTrees: p.clearTrees });
  });

  ECO_SPOTS.forEach((p, i) => {
    buildings.push({ kind: 'house', id: p.id, name: p.name, tier: p.tier, chatBadge: false, color: HOUSE_COLORS[(i + 4) % HOUSE_COLORS.length], x: p.x, z: p.z, glb: p.glb, glbH: p.glbH, clearTrees: p.clearTrees });
  });

  TENTS.forEach((t) => buildings.push(t));
  GREENHOUSES.forEach((gh) => buildings.push(gh));

  HOUSE_SPOTS.forEach((p, i) => {
    buildings.push({ kind: 'house', id: p.id, name: p.name, tier: p.tier, chatBadge: !!p.chatBadge, color: HOUSE_COLORS[i % HOUSE_COLORS.length], x: p.x, z: p.z });
  });

  POLE_SPOTS.forEach((p) => {
    buildings.push({ kind: 'pole', id: p.id, name: 'Mesh-Mast', x: p.x, z: p.z });
  });

  const plots = PLOT_SPOTS.map((p) => ({ kind: 'plot', id: p.id, tier: p.tier, x: p.x, z: p.z }));

  // Bäume in Gebäude-Nähe (clearTrees) wegfiltern, damit Studio-Modelle nicht
  // im Wald versinken.
  const forest = FOREST.filter(
    (t) => !buildings.some((b) => b.clearTrees && (t.x - b.x) ** 2 + (t.z - b.z) ** 2 < b.clearTrees * b.clearTrees),
  );

  return { buildings, plots, forest };
}
