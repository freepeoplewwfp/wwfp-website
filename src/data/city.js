// Free People City — Datenmodell für das 3D-Dorf.
//
// WACHSBAR: Neue Mitglieder oder Shops müssen hier (bzw. in shops.js) ergänzt
// werden — das Dorf generiert sich selbst aus diesen Daten.
//
// Layout-Koordinaten: x = links/rechts, z = nord/süd. Die Hauptstraße liegt
// bei z=0, das Wasser (Aue) beginnt bei z≈14. Jedes Grundstück ist ~6 Einheiten.

import { shops } from './shops.js';

// Farbpallette für Mitgliedshäuser (Low-Poly, warme/erdige Töne).
const HOUSE_COLORS = [
  '#d98c5f',
  '#c9b18a',
  '#8fae7e',
  '#b5654f',
  '#7d9c8a',
  '#caa46a',
];

// Platzhalter-Häuser für Mitglieder. Sobald ein echtes Mitglied ein Haus
// bekommt, trägt der Eintrag dessen Namen (und später ein Foto/Story).
const memberHouses = [
  { id: 'member-1', name: 'Mitglied 1 (Platzhalter)' },
  { id: 'member-2', name: 'Mitglied 2 (Platzhalter)' },
  { id: 'member-3', name: 'Mitglied 3 (Platzhalter)' },
  { id: 'member-4', name: 'Mitglied 4 (Platzhalter)' },
  { id: 'member-5', name: 'Mitglied 5 (Platzhalter)' },
];

// Noche leere Grundstücke — dezent als „For Sale"-Marker markiert.
const emptyPlots = [
  { id: 'plot-1' },
  { id: 'plot-2' },
  { id: 'plot-3' },
];

// Festes, übersichtliches Layout (Schrägblick von Nord-Osten):
//   Shop zentral an der Hauptstraße, Mitgliedshäuser westlich und östlich,
//   freie Grundstücke am Ende der Reihe + eines an der Aue (Bestlage 😄).
const SHOP_POS = { x: 0, z: -3.4, rot: 0 };
const MEMBER_POS = [
  { x: -8, z: -3.4, rot: 0 },
  { x: -14, z: -3.4, rot: 0 },
  { x: -20, z: -3.4, rot: 0 },
  { x: 8, z: -3.4, rot: 0 },
  { x: 14, z: -3.4, rot: 0 },
];
const PLOT_POS = [
  { x: 20, z: -3.4, rot: 0 },
  { x: 26, z: -3.4, rot: 0 },
  { x: -8, z: 9, rot: 0 }, // Blick auf die Aue
];

export function buildCityData() {
  const buildings = [];

  // Echte Shops aus src/data/shops.js → klickbar, navigiert zum Shop.
  shops.forEach((shop) => {
    buildings.push({
      kind: 'shop',
      id: `shop-${shop.slug}`,
      slug: shop.slug,
      name: shop.name,
      description: shop.description,
      color: '#a86b3c',
      ...SHOP_POS,
    });
  });

  // Mitgliedshäuser (aktuell Platzhalter).
  memberHouses.forEach((m, i) => {
    const pos = MEMBER_POS[i % MEMBER_POS.length];
    buildings.push({
      kind: 'member',
      id: m.id,
      name: m.name,
      color: HOUSE_COLORS[i % HOUSE_COLORS.length],
      ...pos,
    });
  });

  // Leere Grundstücke.
  const plots = emptyPlots.map((p, i) => ({ kind: 'plot', id: p.id, ...PLOT_POS[i % PLOT_POS.length] }));

  return { buildings, plots };
}
