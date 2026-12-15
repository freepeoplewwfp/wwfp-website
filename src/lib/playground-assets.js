// Begehbare Welt: Asset-Platzierungen in Dornbirn (reale Koordinaten).
// Quelle: memory/topics/neue-erde.md (Chris, 2026-12-12, verbindlich).
// Jedes Asset: lat/lng, GLB (Bibliothek), Label, Beschreibung, Spendenvorschlag.
export const WORLD_ASSETS = [
  {
    id: 'chris-haus',
    name: 'Haus Chris',
    desc: 'Hauptsitz in Watzenegg — der Ankerpunkt der Neuen Erde.',
    lat: 47.411872, lng: 9.766006,
    glb: '/globe/assets-q/haus.glb',
    scale: 0.006,
    donation: 149,
    action: 'Haus umbauen',
  },
  {
    id: 'farm',
    name: 'Landwirtschaft',
    desc: 'Der Hof mit Weg ins Tal — beginnt alles.',
    lat: 47.407761, lng: 9.756769,
    glb: '/globe/assets-q/farm.glb',
    scale: 0.009,
    donation: 149,
    action: 'Hof ausbauen',
  },
  {
    id: 'brennerei',
    name: 'Brennerei',
    desc: 'karg.design — die Brennerei in der Stadt, ein wenig verteilt.',
    lat: 47.4152, lng: 9.6285,
    glb: '/globe/assets-q/brennerei.glb',
    scale: 0.006,
    donation: 199,
    action: 'Brennerei bauen',
  },
  {
    id: 'laden',
    name: 'Ladengeschäft',
    desc: 'karg.design — das Ladengeschäft in der Stadt.',
    lat: 47.4160, lng: 9.6310,
    glb: '/globe/assets-q/lade.glb',
    scale: 0.005,
    donation: 199,
    action: 'Laden eröffnen',
  },
  {
    id: 'schloss',
    name: 'Schloss',
    desc: 'Unser Schloss — Alice × Herr-der-Ringe-Stil, von Pflanzen überwuchert.',
    lat: 47.4195, lng: 9.6200,
    glb: '/globe/assets-q/schloss-alice.glb',
    scale: 0.014,
    donation: 499,
    action: 'Schloss bauen',
  },
  {
    id: 'jenny',
    name: 'Jenny — Baumeisterin',
    desc: 'Deine Baumeisterin. Sag ihr, was gebaut werden soll — sie liefert den Kostenvoranschlag als Spende.',
    lat: 47.4163, lng: 9.6240,
    glb: '/globe/assets-q/jenny.glb',
    scale: 0.0025,
    donation: 0,
    action: 'Baumaßnahme anfragen',
  },
  {
    id: 'schlaraffen',
    name: 'Schlaraffen-Baum',
    desc: 'Aus dem Land der Fülle — Honig läuft den Stamm hinab, goldene Ähren am Ast. Andere Länder, andere Wälder.',
    lat: 47.4090, lng: 9.7350,
    glb: '/globe/assets-q/schlaraffen.glb',
    scale: 0.008,
    donation: 299,
    action: 'Schlaraffen-Baum pflanzen',
  },
  {
    id: 'phantasia',
    name: 'Haus aus Phantasien',
    desc: 'Aus dem Endlos-Land — Kristallspitzen und ein Garten, der nie aufhört. Jedes Land hat seine eigene Fantasie.',
    lat: 47.4230, lng: 9.6950,
    glb: '/globe/assets-q/phantasia.glb',
    scale: 0.006,
    donation: 399,
    action: 'Phantasien-Haus bauen',
  },
];

// Wege: Haus → Farm → Tal (Dorfkern) — begehbar.
export const WORLD_PATHS = [
  { id: 'weg-hof-tal', name: 'Weg ins Tal', points: [
    { lat: 47.407761, lng: 9.756769 }, // Farm
    { lat: 47.4095, lng: 9.7200 },
    { lat: 47.4115, lng: 9.6850 },
    { lat: 47.4140, lng: 9.6500 },
    { lat: 47.4163, lng: 9.6240 }, // Dorfkern
  ]},
];
