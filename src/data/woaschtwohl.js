// Woascht Wohl product data — Dieter's Schnaps business
// All 18 products identified from photos taken 2026-08-19
// Photos are in /public/images/woascht-wohl/
// id + price_cents = echte DB-Produkte (shop.db, seller "woascht-wohl") → Warenkorb-fähig.
export const woaschtProducts = [
  { key: 'zirbenblut', id: '2ed59f86-af42-4555-89f7-3c82692d3b24', price_cents: 2300, name: 'Zirbenblut mit Schlehensaft', nameKey: 'woaschtWohl.products.zirbenblut', vol: '40% Vol.', size: '0,5 L', type: 'Ansatzschnaps', image: '/images/woascht-wohl/IMG_20260819_152408.jpg' },
  { key: 'williams', id: '7f6bfbe6-7dcb-41f2-8bf6-78312905e897', price_cents: 3400, name: 'Williams Birne', nameKey: 'woaschtWohl.products.williams', vol: '42% Vol.', size: '0,5 L', type: 'Brand', image: '/images/woascht-wohl/IMG_20260819_152445.jpg' },
  { key: 'heidebeer', id: 'a1c31c4b-ff0d-4699-96c6-902113fd43b9', price_cents: 2300, name: 'Heidelbeer', nameKey: 'woaschtWohl.products.heidebeer', vol: '—', size: '0,5 L', type: 'Ansatzschnaps', image: '/images/woascht-wohl/IMG_20260819_152504.jpg' },
  { key: 'nuss', id: '62dcde76-d3ba-4ff8-b2e2-bda5de26d101', price_cents: 2300, name: 'Nuss', nameKey: 'woaschtWohl.products.nuss', vol: '—', size: '0,5 L', type: 'Ansatzschnaps', image: '/images/woascht-wohl/IMG_20260819_152526.jpg' },
  { key: 'kummel', id: '5bc231bb-44b6-4bf2-9a87-74892555478f', price_cents: 2500, name: 'Kümmel mit Äpfel', nameKey: 'woaschtWohl.products.kummel', vol: '42% Vol.', size: '0,5 L', type: 'Geist', image: '/images/woascht-wohl/IMG_20260819_152545.jpg' },
  { key: 'holunder', id: 'f1178e67-7eb0-4193-8eda-93808ef77fe0', price_cents: 2300, name: 'Weißer Holder (Holunder)', nameKey: 'woaschtWohl.products.holunder', vol: '40% Vol.', size: '0,5 L', type: 'Ansatzschnaps', image: '/images/woascht-wohl/IMG_20260819_152619.jpg' },
  { key: 'himbeergeist', id: 'f93be06a-fec8-4ede-8499-2e7cd426422b', price_cents: 2900, name: 'Himbeergeist', nameKey: 'woaschtWohl.products.himbeergeist', vol: '40% Vol.', size: '0,5 L', type: 'Geist', image: '/images/woascht-wohl/IMG_20260819_152642.jpg' },
  { key: 'kirsch', id: '893b369b-ac32-4f6a-ac13-fc63491f203d', price_cents: 2300, name: 'Kirsch', nameKey: 'woaschtWohl.products.kirsch', vol: '46% Vol.', size: '0,5 L', type: 'Ansatzschnaps', image: '/images/woascht-wohl/IMG_20260819_152735.jpg' },
  { key: 'orangengeist', id: 'bddfcef2-d45c-403e-a0bc-206ec3e10276', price_cents: 2900, name: 'Orangengeist', nameKey: 'woaschtWohl.products.orangengeist', vol: '40% Vol.', size: '0,5 L', type: 'Geist', image: '/images/woascht-wohl/IMG_20260819_152806.jpg' },
  { key: 'apfel-honig', id: '30aa7b80-0549-4e90-9508-1a459fb52899', price_cents: 2300, name: 'Apfel-Honig', nameKey: 'woaschtWohl.products.apfelHonig', vol: '—', size: '0,5 L', type: 'Ansatzschnaps', image: '/images/woascht-wohl/IMG_20260819_152828.jpg' },
  { key: 'apfel-barricke', id: '9d942aff-880f-432d-ab68-bd1a0bcf939d', price_cents: 3300, name: 'Apfel Barricke', nameKey: 'woaschtWohl.products.apfelBarricke', vol: '44% Vol.', size: '0,5 L', type: 'Brand', image: '/images/woascht-wohl/IMG_20260819_152848.jpg' },
  { key: 'obstbrand', id: 'e958e6cd-cc93-4a65-95d1-9e27461c869b', price_cents: 1600, name: 'Obstbrand', nameKey: 'woaschtWohl.products.obstbrand', vol: '40% Vol.', size: '0,5 L', type: 'Brand', image: '/images/woascht-wohl/IMG_20260819_152912.jpg' },
  { key: 'kirschmost', id: '0d32d1f3-6f86-412e-b1bc-62c63d714fcc', price_cents: 390, name: 'Kirschmost', nameKey: 'woaschtWohl.products.kirschmost', vol: '6% Vol.', size: '1 L', type: 'Most', image: '/images/woascht-wohl/IMG_20260819_154317.jpg' },
  { key: 'apfelmost', id: 'b9695a6f-e96e-480e-924f-6aa2e51dd60e', price_cents: 290, name: 'Apfelmost', nameKey: 'woaschtWohl.products.apfelmost', vol: '9,5% Vol.', size: '1 L', type: 'Most', image: '/images/woascht-wohl/IMG_20260819_154334.jpg' },
  { key: 'holunderwein', id: '0095fe0c-6e79-4169-b213-6d18fa747fee', price_cents: 1500, name: 'Holunderwein', nameKey: 'woaschtWohl.products.holunderwein', vol: '—', size: '0,75 L', type: 'Wein', image: '/images/woascht-wohl/IMG_20260819_154402.jpg' },
  { key: 'punsch-alkoholfrei', id: '83f31e3c-db6a-4fbc-8381-df20a3e4a8ea', price_cents: 225, name: 'Punsch (Alkoholfrei)', nameKey: 'woaschtWohl.products.punschAlkoholfrei', vol: '0% (alkoholfrei)', size: '0,75 L', type: 'Punsch', image: '/images/woascht-wohl/IMG_20260819_154418.jpg' },
  { key: 'apfelsaft', id: '93e05bd8-5242-4c7c-9ef9-a1e0bcac46e5', price_cents: 220, name: 'Apfelsaft', nameKey: 'woaschtWohl.products.apfelsaft', vol: '0% (alkoholfrei)', size: '0,75 L', type: 'Saft', image: '/images/woascht-wohl/IMG_20260819_154433.jpg' },
  { key: 'woascht-wohl-ansatz', id: '4b157c1b-00ed-4662-b93e-013ed2ce069c', price_cents: 2300, name: 'Woascht Wohl Ansatzschnaps', nameKey: 'woaschtWohl.products.woaschtAnsatz', vol: '40% Vol.', size: '0,5 L', type: 'Ansatzschnaps', image: '/images/woascht-wohl/IMG_20260819_154630.jpg' },
];

// Geschenkbox — eigenes DB-Produkt (seller "woascht-wohl").
export const woaschtGiftBox = { id: '78d0a7d7-e42c-4af6-9d8a-5e8e915999f2', price_cents: 15000 };
