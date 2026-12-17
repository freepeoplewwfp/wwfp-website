# DIE NEUE ERDE — Konzept (Stand: 15.12.2026)

> Für Claude Code / für Chris zum Neu-Verfassen.
> Alles hier ist aus den echten Quelldateien, Memory und deinen Notizen zusammengetragen — keine Erfindung.
> Wo etwas noch offen ist, steht „OFFEN".

---

## 0. Was ist das (ein Satz)

Die **Neue Erde** ist eine interaktive, 1:1-treue 3D-Welt von Dornbirn + Umgebung im Web (`wwfp.global/de/globe`):
ein dreidimensionaler Planet, auf dem die echte Geografie (Bodensee, Rhein, Berge, Städte, der Marktplatz, unser Haus)
1:1 wiedergegeben wird — und auf dem **WWFP als digitaler Immobilienentwickler** auftritt:
große Wahrzeichen stehen, Grundstücke stehen „For Sale", und man kann zu Fuß durch die Landschaft gehen.

---

## 1. Wozu existiert sie (Sinn & Mission)

Die Neue Erde ist die **anschauliche Form von WWFPs Endzustand**. Sie macht sichtbar, was wir im Wort immer erst
erklären müssen:

- **WWFPs Mission** (Verein „Woascht Wohl & Free People", Dornbirn):
  Habitat-Rechte, Umweltschutz, gewaltfreie Lösungsgestaltung, globale Gemeinschaft.
  Roadmap: Verein → NPO → NGO. ZVR 1119461267.
- **Die Wirtschafts-Philosophie dahinter** (Chris, 2026-11-16):
  Geld ist nur Mittel, alles kommt aus den Ressourcen der Erde. Wir bauen etwas **Besseres — ein Paradies** —
  und wachsen **als Einheit** zusammen. Wir verändern das **Bewusstsein der Menschen**.
  Modell: viele kleine „Staaten" verteilt auf der Erde, v. a. Hostel-Aufbau in Drittländern (50/50 mit lokalen Partnern).
- **Warum gerade 3D/Web:**
  - Das **Ministerium prüft die Website** für die UID-Entscheidung → sie muss professionell und live sein.
  - Ein Bild sagt mehr als ein Text: Besucher sehen, was WWFP aufbaut, **ohne es erst zu glauben**.
  - Sie ist das zentrale **Marketing-/Erlebnis-Objekt** — und der sichtbare Kern des „digitalen Immobilienentwicklers".

**Kern-Satz des Konzepts** (aus `level-dornbirn.js`, dein Kommentar vom 14.12.):
> „WWFP ist der digitale Immobilienentwickler. Die Geografie ist 1:1 echt — der Besucher erkennt seine reale
> Umgebung und hat Orientierung. WWFP übernimmt die großen POIs, zeigt die Hauptverkehrsachsen, bebaut sie mit
> Grundausstattung und hält alle Grundstücke über Schilder im Verkauf. **Ohne WWFP und ohne Nebel-Auflösung baut niemand.**"

---

## 2. Das 1:1-Prinzip (warum das Fundament ist)

- **Echte WGS84-Koordinaten** (Lat/Lng) für alles. Nicht versetzt, nicht stilisiert.
- **1:1-Maßstab: 1 Szene-Unit = 1 Meter.** Spielbereich = eine 7-km-Kiste um unser Haus.
- **Höhen come aus echten Daten**: `dornbirn-fine-7km.json` (Terrarium SRTM) → echtes Terrain.
- **Konsequenz:** Wer Dornbirn kennt, erkennt den Marktplatz, die Ache, die Berge, den Weg ins Tal.
  Das gibt **Orientierung und Glaubwürdigkeit** — die Basis, damit „Grundstück kaufen" als realer Gedanke ankommt.

**Wichtige echte Koordinaten (verifiziert):**
| Ort | Lat | Lng |
|---|---|---|
| Unser Haus (Free People, Watzenegg 10) | 47.4118248 | 9.7659734 |
| Marktplatz Dornbirn | 47.4137283 | 9.7437480 |
| Bahnhof Dornbirn | 47.4171541 | 9.7386475 |
| Oberdorfer Turm (Ruine) | 47.4098578 | 9.7518038 |
| DORNBIRN (Siedlungskern) | 47.4165 | 9.7460 |
| WOLFURT | 47.4667813 | 9.7501970 |
| EMS (Rheintal) | 47.3648 | 9.6890 |

---

## 3. Was der Besucher erlebt (Reise durch die Welt)

Die Seite hat eine **geleitete Erzählung**:

1. **Seite öffnen** → kurze Gesamtübersicht des Planeten (im Nebel, weit weg).
2. **Automatischer kinematischer Flug** (nach ~1,6 s) → die Kamera steigt/runter **nach Dornbirn**.
3. **Nebel-Auflösung (Reveal)**: Die Welt ist von weitem in Nebel gehüllt. Je näher die Kamera Dornbirn kommt
   und je frontal man draufschaut, desto **deutlicher klärt sich die Landschaft** auf.
   (Schwelle ~260 Einheiten Entfernung; „durch den Nebel brechen" = bewusstes Ankommen.)
4. **Ankommen in 1:1**: Marktplatz, echte OSM-Bebauung, unser Haus, der Ache-Steg, die Ruinen.
5. **Interagieren**:
   - **Klick auf Wahrzeichen/Flaggen** → Kamera fliegt dahin (Click-to-Fly).
   - **Wandermodus (Street-View)**: auf der Oberfläche laufen, frei (WASD) oder als **automatische Tour**.
   - **Buttons** (z. B. „Dornbirn", „Reset", „Stadt", „Walk", „Tour").

**Wanderwege** (`data/trails.js`, „Wege durch die Landschaft", Chris 12.12.2026):
jeder Weg = Kette Lat/Lng-Punkte, als schmale leuchtende Pfade auf der Oberfläche; Großkreis-Interpolation (slerp).
- Rheintal-Weg (Dornbirn → Bregenz)
- Alpenweg (Dornbirn → Neuschwanstein-Spiegel)
- Salzburger-Weg (Dornbirn → Festung Hohensalz)
- Seeweg (Dornbirn → Chillon)
- Wiener-Weg (Dornbirn → „unsere freie Stadt Wien")

**Kurzer lokaler Weg** (`playground-assets.js`, `WORLD_PATHS`, „Weg ins Tal"):
Farm → Tal → Dorfkern (5 Punkte), der Walk-Tour-Default.

---

## 4. Die WWFP-Welt: POIs, Häfen, Grundstücke (die „Wirtschaft")

### A. WWFP-POIs (kuratierte 1:1-Bauten) — `LEVEL_POIS`
| ID | Name | Asset | Beschreibung |
|---|---|---|---|
| stadt-dornbirn | DORNBIRN | (Label) | unsere Stadt, Marktplatz in der Mitte |
| ort-wolfurt | WOLFURT | (Label) | nördlicher Nachbar |
| ort-ems | EMS (Dornbirn) | (Label) | Stadtteil im Rheintal |
| stadtmitte-marktplatz | Stadtmitte / Marktplatz | (Plaza) | „Herz der Stadt, hier beginnt jede Tour" |
| free-people-haus | **Free People — Unser Haus** | `house.glb` | Watzenegg 10 — „WWFP hat hier sein Herz", goldener Weg (FW1) zum Marktplatz |
| bahnhof-dornbirn | Bahnhof Dornbirn | `bahnof.glb` | „zentraler Knotenpunkt — Ankunft für alle" |
| oberdorfer-turm | Oberdorfer Turm (Ruine) | `rock.glb` (Platzhalter) | mittelalterliche Turmruine |
| bergfried-hochwart | Bergfried am Hang | `rock.glb` | Blick ins Tal bis Bregenz |

### B. Häfen (1:1, echte Uferstellen) — `LEVEL_HAFENS`
- Ache-Dock Nord (47.4496, 9.7118)
- Ache-Dock Süd (47.4204, 9.7232)
- (Hafen Hard + Rheindocks = außerhalb der 7-km-Kiste → kommen ins „Rheintal-Region-Level")

### C. Verkaufbare Grundstücke (Schilder, nicht Gebäude) — `LEVEL_PLOTS`
Alle Plots = 7-km-Kiste um das Haus; das **Haus ist der Wertanker** (View-Plots = begehrteste Lage an der Community).
| Gruppe | Schild | Beispiele |
|---|---|---|
| View (Hang, Talblick) | „View Estate for Sale", „WWFP Community Land" | plot-view-1/2/3 |
| Valley (Altstadt/Tal, fußläufig) | „Town Plot for Sale" | plot-valley-1/2/3 |
| Straße (Richtung Bregenz, Wolfurt, Ems) | „Property for Sale" | plot-strasse-1/2, plot-wolfurt-1, plot-ems-1 |
| Wald/Natur (Heilenberg/Kehlegg) | „Forest Plot for Sale" | plot-wald-1/2 |

**Preisstufen** (`PLOT_PRICES`, digitale Immobilien, Metaverse-Stil):
- **view**: ab **25.000 €**
- **valley**: ab **12.000 €**
- **street**: ab **8.000 €**
- **forest**: ab **3.500 €**

> OFFEN: Sind das Endpreise oder Platzhalter? Wie läuft der Kauf (Spenden-Schwelle? Shop? eigenes Checkout)?
> Wie hängt das mit dem realen 50/50-Hostel-Modell zusammen (dasselbe Geld oder nur Symbolik)?

---

## 5. Technik — woraus gebaut (für Claude Code)

**Stack:** Astro (Website) + Vite-Bundle + **Three.js** + `three-globe` + `topojson-client`.

**Kern-Dateien (im Repo `wwfp-website`):**
- `src/lib/globe-scene.js` — die ganze Szene (Kamera, OrbitControls, Walk-Modus, FlyTo, Nebel, Auto-Tour).
  - `createGlobeScene(container, {lang, studio, onNearDornbirn})` = Einstieg.
  - `WORLD_PATHS`-Import **oben** (war früher mitten in der Datei → baubrechend, Fix `bc85fd7`).
- `src/lib/globe-terrain-dornbirn.js` — Terrain + `heightAtDir()` (`terrainH`).
- `src/lib/globe-parallels.js` — „Paralleluniversum"/Parallelen-Ringe.
- `src/lib/playground-assets.js` — `WORLD_PATHS` (lokale Wege).
- `src/data/level-dornbirn.js` — `LEVEL_POIS`, `LEVEL_HAFENS`, `LEVEL_PLOTS`, `PLOT_PRICES`.
- `src/data/trails.js` — `FREE_TRAILS` + `DORNBIRN`.
- Terrain-Daten: `dornbirn-fine-7km.json` (SRTM).
- 3D-Assets (GLB): `public/levels/assets/` (`house.glb`, `bahnhof.glb`, `rock.glb`, …), komprimiert 2048→512 px.

**Zentrale Mechaniken in `globe-scene.js`:**
- **Kamera/Orbit**: `OrbitControls`, `flyTo(target, dur, targetPoint)` mit Easing (`easeInOut`).
- **Auto-Flight**: `setTimeout(..., 1600)` → `focusOn(DORNBIRN.lat, DORNBIRN.lng, 1.3, 2800)`.
- **Wandermodus**: `WALK = {active, tour, trailId, pos, fwd, pitch, speed:0.055, tourSpeed:0.05}`.
  - `enterWalk/exitWalk/startTour/stopTour`, WASD-Steuerung + Maus-ziehen = umsehen.
  - `updateWalk(dt)` pro Frame; Avatar = kleine Kugel (rot).
  - Eye-Height `walkEye = 0.02` (≈1,7 m bei 0,012 m/Unit) + Terrain-Höhe.
- **Nebel/Reveal**: `updateReveal()` — Dichte = Funktion von (Distanz, Blickwinkel auf Dornbirn, Fokus-Modus).
- **Visibility-Regeln**: Flagge, Parallelen, Trails, Plot-Flaggen, Peil-Leuchten werden je nach Nähe aus/angeblendet.

**Deploy:** Cloudflare Pages, Projekt `wwfp-website`, Production-Branch `main`, Alias `wwfp.global`.
Große Assets (>25 MiB) müssen manuell aus `dist/` raus (Wrangler 4.x kennt `.pagesignore` nicht).

---

## 6. Aktueller Zustand — was läuft, was kaputt ist (15.12.2026)

**Live:** `https://wwfp.global/de/globe` (Build `c296c7c3`, Bundle `globe-scene.ZIK3aYxB.js`).
Live-Bundle = lokal identisch (gleicher Hash, 1.296.110 Bytes). Alle 3D-Dateien liefern HTTP 200.

**Was funktioniert:**
- Seite lädt, Planet rendert (WebGL), OSM-Daten werden geladen.
- Code für Walk, FlyTo, Click, Plot-Flaggen, Nebel, Auto-Tour ist **alle** im Bundle enthalten
  (Marker bestätigt: `walk`, `flyTo`, `plot`, `Dornbirn`, `raycast`, `pointerdown`, `startTour`, `glb`).

**Was NICHT funktioniert (der Grund, warum „nichts beweglich, nichts klickbar"):**
- **Crash: `WALK.pos` ist `null`.**
  - Die Auto-Start-Tour (`setTimeout`, +2000 ms) und `updateWalk` rufen `WALK.pos.copy(...)`,
    aber `WALK.pos` wird nie initialisiert (Auto-Start überspringt `enterWalk`).
  - → Console-Fehler: `TypeError: Cannot read properties of null (reading 'copy')`
    und `(... reading 'clone')` — bestätigt in der Live-Konsole (15.12.).
  - **Folge:** Der Walk-Loop bricht → Avatar + Tour laufen nicht → „nichts bewegt sich".
- **Fix existiert, ist aber noch NICHT deployed:**
  - Commit `9d60749` (Branch `feature/earth-v1`) fixt genau das:
    `if (!WALK.pos) WALK.pos = new THREE.Vector3();` + Avatar wird jetzt positioniert.
  - Der **live-deployte** Stand ist `bc85fd7` → enthält `9d60749` **nicht** (verifiziert 15.12.).
- **Zweiter, früherer Bug (behebt in `9d60749`):** Avatar war in `scene`, aber nie positioniert → saß im Erdmittelpunkt, unsichtbar.

**Review-Regeln (aus `INBOX/NOTE-walk-tour-fixes.md`):**
1. Jedes in die Szene gemeshete Objekt **muss** positioniert werden.
2. Jede `.copy()` auf State-Objekt: **null-Guard** prüfen.
3. „Fertig" = frischer Reload + Console-Exceptions **leer** + Animation **~10 s laufen** lassen (Auto-Starts erscheinen erst danach).
4. Screenshot-Nachweis: Größe prüfen (Globe ≈ 350–520 KB; ~27 KB = Fehlerseite).

> **Kurz: Die Neue Erde ist zu ~95 % gebaut. Der eine offene Blocker ist der `WALK.pos`-null-Crash,
> dessen Fix (`9d60749`) schon geschrieben, aber noch nicht auf `main`/Cloudflare deployed ist.**

---

## 7. Philosophie — der tiefere Sinn (zum Einbetten)

- **Paradies, kein Produkt:** Die Neue Erde verkauft nicht primär Grundstücke — sie **zeigt**,
  dass man etwas Besseres bauen kann, als das jetzige System. Grundstücke sind der „Haken", die
  Gemeinschaft/Lebensraum ist der Punkt.
- **Bewusstsein ändern:** Besucher sollen fühlen, dass eine **andere Welt** greifbar ist — nicht als Utopie,
  sondern als 1:1-konkrete Landschaft, die man selbst durchlaufen kann.
- **Verankerung im Realen:** Alles echte Koordinaten + echtes Terrain = „Das ist **unsere** Erde, nur
  mit dem, was **wir** darauf bauen."
- **Nebel = die Schwelle:** „Ohne WWFP und ohne Nebel-Auflösung baut niemand." Nebel ist die Metapher für
  den Zustand „noch nicht angekommen / nicht Teil der Gemeinschaft" — ankommen = Klarheit.
- **Haftbarkeit für WWFPs Zukunft:** WWFP soll über Chris hinaus bestehen; die Neue Erde ist ein
  bleibendes, gemeinsames Werk — und das sichtbare Herz des Vereins.

---

## 8. Offene Fragen / Entscheidungen (muss Chris setzen)

1. **Grundstücke real oder Symbol?** Preisstufen bindend? Kaufprozess (Spende/Shop/eigenes Checkout)?
2. **Beziehung zum 50/50-Hostel-Modell** — ist die Neue Erde der digitale Vorlauf/dieselbe Währung?
3. **Welche „Staaten"/Regionen** nach Dornbirn (Bregenz, Rheintal, Wien, …)? Reihenfolge?
4. **Wer baut sie weiter** — Claude Code (dieses Konzept als Briefing), oder lokal weiter?
5. **Mehrsprachigkeit** der Schilder/Beschreibungen (jetzt Englisch-Plots + Deutsch-Texte)?
6. **Soll die Seite „imposant" wirken** (mehr Effekte, Sound, Musik) oder „ruhig/konkret" bleiben?

---

## 9. Nächste 3 konkreten Schritte (um wieder „an" zu sein)

1. `9d60749` (Walk-Null-Fix + Avatar-Position) → auf `main` mergen → Cloudflare deploy → **frischer Reload + Console leer** verifizieren.
2. In Dornbirn ankommen: Auto-Flight + Walk-Tour ~10 s laufen lassen → Screenshot (≥350 KB) als Beweis.
3. Grundstücke/Preise mit Chris finalisieren → danach Kauf-Flow.
