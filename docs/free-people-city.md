# Free People City — Design-Doku (Chris, 2026-12-11)

Eine virtuelle Stadt mit echten Menschen weltweit. Das Dorf wächst live mit der Community:
jede echte Aktion (Registrierung, Shop, App, Kauf) wird zu einem sichtbaren Objekt.

## Kernprinzip
- **Übersichts-Modus** (Orbit) UND **Avatar-Modus** (durchs Dorf laufen, mobil + Desktop).
  Normaler User: kein Haus, kein Laden — aber darf herumlaufen und sich erkunden.
- Jeder User hat einen **Avatar**. Avatar-Action = echte Community-Aktion.

## Gebäude & Grundstücke
- **Free People Home** — großes Haus in der Dorfmitte, trägt unseren Namen.
  **Nur Informationszugang + direkte Spenden** entgegengenommen (kein Shop hier).
  DAFUNKTIONIERT: hier kann man immer die Chat-App kaufen + alle Upgrades/Artifakte.
- **Unser Grundstück**: Mosterei & Brennerei (WWFP Tradition & Brennerei) mit Leistungen,
  Goodies — klickbar, führt in den echten Shop.
- **Straßenring mit Geschäften** — anfangs alle leer, "For Sale"-Schild.
  → Klick öffnet die **Shop-Registrierung** (3 Preisstufen, 1mal-Gebühr in Goodies-Spenden-Form):
    - Stufe 1: kleiner Straßenhändler/Stand
    - Stufe 2: kleiner Laden
    - Stufe 3: großer Laden
  → Zahlung liefert **1mal-Code** für die Chat-App → App wird am Nutzerkonto verknüpft.
  → Wer NICHT zahlt: Shop gratis, aber KEINE verknüpfbare Chat-App.

## Unsere eigenen Läden (sichtbar in der Stadt, von Anfang an)
- **Free People Connect** (WWFP-eigener Handy-/Netzwerk-Laden): erklärt das Mesh-
  Anmelde-Netzwerk, wo man die App beziehen kann. Schild „Free People Connect".
- **GrapheneOS-Strassenhändler** (WWFP-eigener Stand): vertickt GrapheneOS-Handys.
  Kleiner Stand, kein Gebäude. Schild „GrapheneOS".
- **WWFP Fanartikel-Shop** (eigenes Gebäude): verkauft die Fanartikel aus unseren
  Gifts. Schild „WWFP Fanartikel".
- **WWFP karg.design** (eigenes Gebäude): Chris' Design-Laden. Schild „karg.design".
- **Die Brennerei** wird als **getrenntes, eigenes Geschäft** dargestellt
  („WWFP Tradition & Brennerei"), wo Didis Sachen zu erhalten sind — nicht in der
  Zentrale. Die Brennerei steht auf unserem Grundstück neben dem Free People Home.
- Alle unsere Läden sind von Anfang an „drin" = die Stadt wirkt sofort belebt.
    → **Bauchladen-Start (Gratis-Level):** wer nichts zahlt, fängt mit einem
      kleinen Händlerstand auf zwei Rädern (Bauchladen) an — kein Gebäude, aber
      sichtbar & aktiv im Dorf. Der Bauchladen ist das Level 0, die 3 Stufen das Upgrade.
- **Wohnhäuser** — für registrierte User kaufbar (auch von Shop-Betreibern).
  User mit gekaufter App (2-€-Spende): Schild am Haus "Free People Chat" →
  sichtbar, dass die Person zur Community gehört.
- **Bauernhöfe/Grundstücke** — verkäuflich wie Shops.
- **Telefonmasten** rund um das Dorf: machen das **Mesh-Netzwerk sichtbar**.
  Jeder, der die App nutzt, trägt dazu bei. (Later: gekoppelt an echte App-Nutzung.)

## Artifakte (Goodies-Verknüpfung)
Artifakte = Hilfsmittel im Spiel, verknüpft mit echten Goodies.
Kaufbar bei uns (Free People Home) oder bei Händlern auf der Straße.
Beispiele: **Teleportation**, **Fahrrad** (spart Laufen Haus→Laden→Farm), Kleidung,
andere Artikel. → Wir senden dem Mitglied das echte Goodie zu (Sped = Spende, kein Verkauf).

## 1mal-Code (Herzstück)
- 1mal-Gebühr (1–3 Preisstufen) → Einmal-Code → Chat-App am Konto verknüpfbar.
- App-Kauf → Avatar bekommt ein **Handy** (sichtbar).
- Im App-Backend: Shop ↔ Nutzerkonto verknüpfbar.

## Leben & Wachstum
- Personen (Avatare) **animiert** — sie wirken beim Bau des Dorfes.
- Sichtbar live: wer sich registriert, wer einen Shop betreibt, wer im Mesh-Netzwerk ist.
- Dorf → Stadt → Welt, abhängig von echten Registrierungen/Käufen.
- Style: Low-Poly, aber mit Gefühl/Atmosphäre — kein langweiliger Fleck, sondern ein
  Abenteuer, das man erkunden will. Namen als passende Schilder ins Dorf integrieren.

## Phasen
- **A:** Dorf echt aussehen lassen (Free People Home, unser Grundstück, Straßenring mit
  For-Sale-Läden → Registrierung, Wohnhäuser + Demo-Schilder, Namensschilder, Masten,
  Grundstimmung/Atmosphäre).
- **B:** 1mal-Code + Shop↔Konto-Verknüpfung im App-Backend.
- **C:** Avatar-Modus (spazieren, mobil), Fahrrad/Handy am Avatar.
- **D:** Artifakt-Shop (Goodies), live Wachstum, Mesh-Visualisierung an echte Nutzung gekoppelt.

## Gartenprojekt (Baumtomaten-Feld) — Stand 2026-12-11

Unser realer Garten wird virtuell abgebildet: **Baumtomaten-Feld mit 100 Pflanzplätzen** (10×10) auf dem zaunumgebenen WWFP-Grundstück (westlich, südlich der Brennerei).

- **Modell (C auf A):** 25 € pro Baumtomate (Spende in Goodies-Form). Ab 100 € kommt der Name auf ein Holzschild im echten Garten. Alle 100 Pflanzen = 2.500 € = Projekt in echt (Baumtomaten, Beete für seltene Pflanzen, Kompost, Zaun).
- **3D:** 100 Erdbeete; `GARDEN_PROGRESS.planted` (in `src/data/city.js`) bestimmt, wie viele zu Bäumen mit roten Früchten wachsen. Fortschritts-Schild mit Balken am nördlichen Zaun.
- **Klick auf das Feld** → Panel mit Erklärtext + CTA „Gartenpatenschaft" → `/{lang}/support#garten` (Karte mit Button zurück zur Stadt).
- **Stand:** 0/100 gepflanzt (Projektstart). `GARDEN_PROGRESS.planted` wird nach echten Spenden angepasst (Phase B: automatisch aus den Spenden-Daten).
