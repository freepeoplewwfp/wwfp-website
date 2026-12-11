// Free People City — Datenmodell für die 3D-Stadt.
//
// WACHSBAR: Neue Mitglieder oder Shops hier (bzw. in shops.js) ergänzen —
// die Stadt generiert sich selbst aus diesen Daten.
//
// Koordinaten: x = links/rechts, z = nord/süd (nord = -z). Das Wasser (Aue)
// liegt im Süden bei z≈14. Die Dorfmitte (Platz/Brunnen) liegt bei z≈0.

import { shops } from './shops.js';

// Farbpallette für Wohnhäuser (Low-Poly, warme/erdige Töne).
const HOUSE_COLORS = [
  '#d98c5f',
  '#c9b18a',
  '#8fae7e',
  '#b5654f',
  '#7d9c8a',
];

// --- Das Free People Home (Zentrale) ------------------------------------
// Nur Informationszugang + direkte Spenden. KEIN Shop hier.
const HOME = {
  kind: 'home',
  id: 'free-people-home',
  name: 'Free People Home',
  color: '#b5824a',
  x: 0,
  z: -6,
  rot: 0,
};

// --- Unser Grundstück (westlich, zaunumgeben) ----------------------------
// Die Brennerei ist ein GETRENNTES, EIGENES Geschäft (Didis Sachen).
const BREWERY = {
  kind: 'brennerei',
  id: 'shop-woascht-wohl',
  slug: 'woascht-wohl',
  name: 'WWFP Tradition & Brennerei',
  color: '#a86b3c',
  x: -12,
  z: -5,
  rot: 0.35,
};
const ANNEX = {
  kind: 'annex',
  id: 'our-annex',
  name: 'Mühle & Lager',
  color: '#8a6a48',
  x: -16.5,
  z: -1,
  rot: 0.35,
};

// --- Unsere eigenen Läden (beleben die Stadt von Anfang an) --------------
const CONNECT = {
  kind: 'connect',
  id: 'free-people-connect',
  name: 'Free People Connect',
  color: '#4a7fb5',
  x: -6.5,
  z: 6,
  rot: 0.1,
};
const FANARTIKEL = {
  kind: 'fanartikel',
  id: 'wwfp-fanartikel',
  name: 'WWFP Fanartikel',
  color: '#b56a9a',
  x: 8,
  z: 6,
  rot: -0.1,
};
const KARGDESIGN = {
  kind: 'kargdesign',
  id: 'karg-design',
  name: 'karg.design',
  color: '#6a8a9a',
  x: -13.5,
  z: 9,
  rot: 0.2,
};
const GRAPHENEOS = {
  kind: 'grapheneos',
  id: 'grapheneos-stand',
  name: 'GrapheneOS',
  color: '#5a6a72',
  x: 13.5,
  z: 9,
  rot: -0.2,
};

// --- Unser Gartenprojekt (Baumtomaten-Feld, südlich auf dem WWFP-Grund) ---
// Jede Baumtomate = 25 € Spende. Alle 100 Pflanzen = 2.500 € = Projekt in echt.
const GARDEN = {
  kind: 'garden',
  id: 'wwfp-garden',
  name: 'WWFP Garten',
  x: -14.5,
  z: 4.75,
};
export const GARDEN_PROGRESS = { planted: 0, total: 100, pricePer: 25, goalAmount: 2500 };

// --- Leere Läden am Straßenring (For Sale → Registrierung) ----------------
// Jeder Klick öffnet die Shop-Registrierung (/{lang}/shop#registrieren).
// Positionen: Bogen im Norden + Flanken, Wasser (Süden) bleibt frei.
const RING_SHOP_SPOTS = [
  { x: -15, z: -8 },
  { x: -12, z: -12 },
  { x: -8, z: -14.5 },
  { x: -4, z: -15.5 },
  { x: 0, z: -16 },
  { x: 4, z: -15.5 },
  { x: 8, z: -14.5 },
  { x: 12, z: -12 },
  { x: 15, z: -8 },
  { x: 16.5, z: -2 },
  { x: -22, z: -3 },
  { x: 15, z: 3.5 },
];

// --- Bauchläden (Gratis-Start-Level, Händlerstand auf zwei Rädern) --------
const BAUCHLADEN_SPOTS = [
  { id: 'bauch-1', x: -17.5, z: 13.5 },
  { id: 'bauch-2', x: 17.5, z: 13.5 },
];

// --- Wohnhäuser für Mitglieder (2–3 mit "Free People Chat"-Schild) --------
const HOUSE_SPOTS = [
  { id: 'house-1', name: 'Familie M.', x: -23, z: 6, chatBadge: true },
  { id: 'house-2', name: 'Familie K.', x: -21, z: 11, chatBadge: false },
  { id: 'house-3', name: 'Familie S.', x: 0, z: 11.5, chatBadge: true },
  { id: 'house-4', name: 'Familie L.', x: 21, z: 6, chatBadge: false },
  { id: 'house-5', name: 'Familie B.', x: 21, z: 11, chatBadge: true },
];

// --- Telefonmasten (sichtbares Mesh-Netzwerk, blinkende Lichter) ----------
const POLE_SPOTS = [
  { id: 'pole-1', x: -5, z: -1 },
  { id: 'pole-2', x: 5, z: -1 },
  { id: 'pole-3', x: -11, z: 3 },
  { id: 'pole-4', x: 11, z: 3 },
  { id: 'pole-5', x: -2, z: 8.5 },
  { id: 'pole-6', x: 2, z: 8.5 },
];

// --- Noch freie Grundstücke (Wachstum) ------------------------------------
const PLOT_SPOTS = [
  { id: 'plot-1', x: -19, z: -10 },
  { id: 'plot-2', x: 19, z: -10 },
];

export function buildCityData() {
  const buildings = [];

  // Zentrale
  buildings.push(HOME);

  // Unser Grundstück: Brennerei (klickbar → Shop) + Nebengebäude.
  // Echte Shop-Daten (Description) aus shops.js nachladen.
  const realShop = shops.find((s) => s.slug === BREWERY.slug);
  buildings.push({ ...BREWERY, description: realShop ? realShop.description : '' });
  buildings.push(ANNEX);

  // Unsere eigenen Läden.
  buildings.push(CONNECT, FANARTIKEL, KARGDESIGN, GRAPHENEOS);

  // Gartenprojekt.
  buildings.push(GARDEN);

  // Leere For-Sale-Läden am Ring.
  RING_SHOP_SPOTS.forEach((p, i) => {
    buildings.push({
      kind: 'for-sale',
      id: `for-sale-${i + 1}`,
      name: 'For Sale',
      color: '#9a8a66',
      ...p,
    });
  });

  // Bauchläden.
  BAUCHLADEN_SPOTS.forEach((p) => {
    buildings.push({
      kind: 'bauchladen',
      id: p.id,
      name: 'Bauchladen – Gratis-Start',
      color: '#b58a5a',
      x: p.x,
      z: p.z,
    });
  });

  // Wohnhäuser.
  HOUSE_SPOTS.forEach((p, i) => {
    buildings.push({
      kind: 'house',
      id: p.id,
      name: p.name,
      chatBadge: !!p.chatBadge,
      color: HOUSE_COLORS[i % HOUSE_COLORS.length],
      x: p.x,
      z: p.z,
    });
  });

  // Telefonmasten.
  POLE_SPOTS.forEach((p) => {
    buildings.push({
      kind: 'pole',
      id: p.id,
      name: 'Mesh-Mast',
      x: p.x,
      z: p.z,
    });
  });

  const plots = PLOT_SPOTS.map((p) => ({ kind: 'plot', id: p.id, x: p.x, z: p.z }));

  return { buildings, plots };
}
