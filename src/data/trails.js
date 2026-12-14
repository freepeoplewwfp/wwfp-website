// Wanderwege der Neuen Erde (Chris, 2026-12-12): Wege durch die Landschaft,
// die man im Street-View-Modus zu Fuß entlanggehen kann.
//
// Jeder Weg ist eine Kette von lat/lng-Punkten; die Szene interpoliert sie als
// Großkreis-Bögen (slerp) und zeichnet sie als schmale, leuchtende Pfade auf
// der Oberfläche. Im Wandermodus kann man frei laufen (WASD) oder die
// automatische Tour entlang des Weges laufen lassen.

export const DORNBIRN = { lat: 47.4137283, lng: 9.7437480 }; // Marktplatz Dornbirn (echt, verifiziert 2026-12-14)

export const FREE_TRAILS = [
  {
    id: 'rheintal',
    name: 'Rheintal-Weg',
    sub: 'Dornbirn → Bregenz',
    points: [
      { ...DORNBIRN },  // Dornbirn (Marktplatz)
      { lat: 47.46, lng: 9.7 },
      { lat: 47.5496, lng: 9.8415 }, // Bregenz
    ],
  },
  {
    id: 'alpenweg',
    name: 'Alpenweg',
    sub: 'Dornbirn → Neuschwanstein-Spiegel',
    points: [
      { ...DORNBIRN },
      { lat: 47.5, lng: 10.2 },
      { lat: 47.5577, lng: 10.7498 }, // Neuschwanstein
    ],
  },
  {
    id: 'salzburger-weg',
    name: 'Salzburger Weg',
    sub: 'Dornbirn → Festung Hohensalz',
    points: [
      { ...DORNBIRN },
      { lat: 47.65, lng: 11.5 },
      { lat: 47.7867, lng: 13.0425 }, // Hohensalzburg
    ],
  },
  {
    id: 'seeweg',
    name: 'Seeweg',
    sub: 'Dornbirn → Chillon am See',
    points: [
      { ...DORNBIRN },
      { lat: 46.9, lng: 8.3 },
      { lat: 46.3653, lng: 6.8558 }, // Chillon
    ],
  },
  {
    id: 'wienweg',
    name: 'Wiener Weg',
    sub: 'Dornbirn → unsere freie Stadt Wien',
    points: [
      { ...DORNBIRN },
      { lat: 47.9, lng: 12.9 },
      { lat: 48.2082, lng: 16.3738 }, // Wien
    ],
  },
];
