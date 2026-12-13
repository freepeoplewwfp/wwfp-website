// Farbbuch für die Studio-/Globe-GLBs (Chris, 2026-12-13).
//
// Die ComfyUI-GLBs kamen mit leeren PBR-Materialien → alles renderte als
// weiße Silhouette. "Keine Kopien von der Wirklichkeit, sondern Neue Formen,
// Fantasie" — also: die realistischen Weiß-Kopien (home, house_*, farm, shop,
// cottage, brewery, Neuschwanstein & Co.) sind gelöscht, die Fantasie-Formen
// behalten ihre Figur und bekommen hier ihre Alice-Farbe.

import * as THREE from 'three';

export const GLB_COLORS = {
  // Unser Schloss + Türme (Fantasie, kein reales Vorbild)
  castle_generic: '#e8e0d0',
  tower_1: '#d8c8a8',
  tower_2: '#cdbb98',
  // Hobbit- & Höhlenhäuser
  hobbit_1: '#d8b078',
  hobbit_2: '#c9a068',
  hobbit_3: '#c2a878',
  hobbit_4: '#d0a878',
  cave_1: '#a89078',
  cave_2: '#9a8570',
  // Wunderdinge
  mushroom_giant: '#d94f3d',
  flower_mega: '#e58fb0',
  tree_crooked: '#6f9a5a',
  rabbit_hole: '#8a6a48',
  checker_path: '#e8e2d4',
  glass_dome: '#bcd8e0',
  giant_clock: '#d8b24a',
  teapot_land: '#d8b7a0',
  // Organische Häuser
  organic_house_1: '#a8c8a0',
  organic_house_2: '#98b8c8',
  curvy_organic: '#b8c8a0',
  organic_arch: '#c8b8a8',
  organic_arch_1: '#b0c0d0',
  house_earthbag: '#c9a86a',
  house_grassroof: '#7a9a5a',
  house_shell: '#e0d4c0',
  villa_eco: '#9fc2a0',
  // Bunte Häuser
  house_colorful_1: '#e0a0b8',
  house_colorful_2: '#a0c8e0',
  house_colorful_3: '#d8b0d0',
};

export const GLB_FALLBACK_COLOR = '#d8cfc0';

// Leere/weiße Materialien eines GLBs mit der Farbbuch-Farbe füllen.
// Texturen (m.map) bleiben unangetastet. loadGlb ruft es einmal auf dem
// gecachten Root — Klonen teilt die Materialien, also reicht ein Durchlauf.
export function paintGlb(root, name) {
  const col = new THREE.Color(GLB_COLORS[name] || GLB_FALLBACK_COLOR);
  const done = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!m || m.map || done.has(m)) return;
    m.color.copy(col);
    done.add(m);
  });
}
