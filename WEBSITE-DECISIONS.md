# WEBSITE-DECISIONS.md — die einzige Wahrheit

> Chris hat am 2026-12-09 klar gesagt: **Es muss aufhören, vor und zurück zu bauen.**
> Diese Datei ist dafür da: Jede Design-/Struktur-Entscheidung wird hier
> festgehalten. Vor jeder größeren Änderung liest Jenny diese Datei, bestätigt
> das Ziel in 1–2 Sätzen im Chat, implementiert, deployt, verifiziert — und
> loggt die Entscheidung unten im Changelog.

## Regeln

1. **Kein Umbau ohne Eintrag.** Neue Entscheidung → hier dokumentieren, bevor oder direkt nach der Implementierung.
2. **Zuerst Ziel bestätigen.** Bei Änderungen über einer Sektion: Chris' Briefing in 1–2 Sätzen wiedergeben, dann bauen.
3. **Nicht neu erfinden.** Vorhandene Sektionen/Bilder/Texte bleiben, solange Chris sie nicht ändert.
4. **Verifizieren vor "fertig".** Build + Deploy + `curl`-Prüfung der live URL. Erst dann melden.

## Design-Entscheidungen (Stand: 2026-12-09)

| Thema | Entscheidung |
|---|---|
| Look & Feel | Pine (dunkelgrün) + Lime (gelbgrün) + Paper (hell). Bleibt so. |
| Home-Seite | Hero-Foto, dann Scroll-Abschnitte mit **Bildern neben Texten**. Das gefällt Chris — daran orientiert. |
| Leistungskarten (Home + /services) | **Echte Bilder** statt Emoji-Flecken. Bilder lokal mit Flux generiert: `public/images/services/{web,ai,video,design,server}.jpg`. Bild oben auf der Karte (16:10), dann Titel, Text, Preis. |
| Menü-Seiten | Jede Seite braucht eigene Handschrift (eigene Hero-Bilder, eigene Aufbauten) — "sieht alles gleich" ist nicht ok. |
| Home: "mehr Klarheit" | Chris findet die Home-Seite grundsätzlich gut ("das einzig Schöne"), aber "könnte klarer und besser zu sehen sein". Noch nicht konkretisiert — erst nachfragen, was genau. |
| Deploy | **Production = Branch `main`** (Cloudflare Pages wwfp-website). Arbeiten auf `redesign`, dann `git push origin redesign:main` (Fast-Forward). Nur Push auf `redesign` = Preview, kein Live-Update. |

## Weihnachts-Sprint (Ziel: Werbung, Zahlungen, Versand)

| Teil | Status | Offene Frage an Chris |
|---|---|---|
| Zahlungen | Nichts geht noch. Banküberweisung mit Zahlungszweck funktioniert als Plan. | **Zahlungsmethode:** PayPal-Buttons auf Gifts-/Shop-Seite? Stripe? Oder nur Überweisung + PayPal-Link? |
| Werbung | Nicht gestartet. | Kanäle: Facebook/Instagram (bestehende WWFP-Konten)? Text-Bilder oder Video? |
| Versand | Nicht geklärt. | Wer verschickt (Chris von der Mosterei?), welche Kosten, welche Fristen bis wann bestellbar? |

## Changelog



- **2026-12-10** — **Hero Page entdoppelt + Shop-Anmeldung funktioniert jetzt echt.** Chris: „Leistungen" und „Mitmachen" waren doppelt/dreifach. Hero-Button „Mitmachen" raus (Leistungen-Button bleibt), komplette Services-Sektion und komplette „Mitmachen"-Sektion von der Startseite entfernt (menü-Punkt + Footer-Links bleiben). Shop-Formular: **mailto raus** — `POST https://api.wwfp.global/api/register-shop` (WWFP-Chat-API-Service, SQLite + Datei-Uploads), Bestätigungs-E-Mail an den Händler (Proton-SMTP), Bestätigungs-Link auf `/[lang]/verify`, Benachrichtigung an office@wwfp.global + ntfy. E2E-Test erfolgreich (Anmeldung 0a491f06, E-Mail zugestellt, IMAP-Prüfung folgt). Login + Händler-Oberfläche = nächster Schritt.
- **2026-12-10** — **GrapheneOS-Telefon-Verkauf raus, Custom Firmware rein.** Chris: kein Vorführ-Telefon mehr → „wir haben nichts zu verkaufen". Das Produkt „GrapheneOS Phone + Flash" (Pixel 8a ab 650 €) wurde von /gifts entfernt; die große Pixel-8a-Sekktion auf /privacy durch eine **schlanke** „Custom Firmware"-Sektion ersetzt (GrapheneOS wird weiterhin erwähnt). Der Flash-Service heißt jetzt „Custom Firmware für dein Android-Handy" (200 €, eigenes Gerät). Shops-Eintrag grapheneos-phones: Beschreibung auf Custom Firmware geändert (bleibt placeholder → leitet auf /gifts). i18n: phonesTitle/Text/SectionTitle/Intro/Note in de/en/ar umgestellt; übrige Sprachen nutzen neuen EN-Fallback. Offene Entscheidung: ob Custom-Firmware-Angebot dauerhaft lohnt (läuft aktuell nicht, eher Platzfresser) — Chris entscheidet später.
- **2026-12-09** — Leistungskarten auf Home und /services: Emoji durch lokale Flux-Fotos ersetzt, Karten mit Bildkopf neu aufgebaut (Chris: "riesige grüne Flecken mit Emojis, sieht billig aus"). Datei angelegt.
- **2026-12-09** — Gemeinsamer Bild-Header (`components/PageHero.astro`: Foto + dunkler Verlauf + Lime-Kicker + weißer Titel) auf **allen 13 Unterseiten** eingesetzt (Chris: "alles nur weiß und text, man weiß nicht, wo man ist"). Duplikat aufgelöst: Home-Mitmachen ist jetzt ein kurzer Container-Teaser (3 Karten + "Mehr erfahren"), `/get-involved` ist die ausführliche Seite (Mitgliedschaft + "Wofür wir Menschen suchen"). Regel: **einmal kurz im Scroll-Down, einmal ausführlich auf der eigenen Seite, überall identisches Karten-/Header-Design.**
- **2026-12-09** — Shop-Aufstieg: **Alle Shops raus aus dem Shop-Grid** — Woascht Wohl (Dieter) und GrapheneOS-Phones auf `placeholder: true`, alte Shop-URLs leiten mit Info-Karte zu `/gifts` um. Alle **18 Artikel der WWFP Brennerei** (Most, Schnaps, Geist, Wein, Punsch — Daten + Fotos aus `data/woaschtwohl.js`) laufen jetzt in der Gifts-Sektion **„WWFP Mosterei & Brennerei“** mit echtem Flaschenfoto und Typ-Badge; Preise „auf Anfrage“ (no final pricing yet). Shop-Seite bleibt nur noch als Anlaufstelle für neue Handwerker („Dein Shop hier“).
- **2026-12-09** — Shop-Seite: `PageHero` mit neuem generierten Banner (`header-shop.jpg`, Werkstatt-Motiv). Die 2 Marokko-Shop-Karten (Dar Al-Atlas, Souk Al-Anouar) wurden auf `placeholder: true` gesetzt und sind nicht mehr im Grid; die 2 live-Shops bleiben (Woascht Wohl, GrapheneOS).
- **2026-12-09** — Header-Bilder: **13 eigens generierte Banner** (Flux Schnell, ComfyUI-API, 1536×640) unter `public/images/headers/header-<seite>.jpg`, **kein Wiederverwenden** von vorhandenen Fotos. Komposition: breites Banner-Format, Motiv auf den **rechten zwei Dritteln**, **linke Seite = freie Fläche für Text** (dort liegt der dunkle Verlauf), **generöser Headroom / keine Abschneidekante** (Chris: "Abgeschnittene Köpfe" — nie wieder). `object-position: 75% center` hält die Motivseite auch auf schmalen Screens. Tech-Header (Privacy, Free People Chat) bewusst dunkel.
- **2026-12-09** — Header-Bilder **Final-Batch** (Commit `f0f66d5`): Alle 13 Banner neu generiert mit verbesserten Prompts (konkrete Motive pro Seite, keine generischen Personen-Bilder). Flux Schnell, 4 Steps, Seeds 1000–2644. Alle 1536×640, JPEG q85. Deploy auf main verifiziert (curl content-length match).
- **2026-12-10** — „Free People Chat" → **Free People App** (Menü + Seitentitel, Route bleibt /free-people-chat). Neuer Matrix-Header `header-free-people-app.jpg` (Flux, Cyan/Teal, Gerät mit Chat im Vordergrund). Hero verkauft jetzt die Hauptfeatures als Badges: Chatkontrolle umgeht · Eigener Server Dornbirn · E2E-verschlüsselt (Chris: Hauptmerkmale müssen „ganz oben hängen"). „Mitmachen" → **„Freiräume"** (Menü + /get-involved-Titel, EN: „Join Us"), Header = Nr.3 Community-Festival `header-get-involved.jpg`. Commit `9518e78`.

## 2026-12-10 – Smart-Glasses-Hero: echte Entwicklungsszene
- Chris: alter Banner „zu unecht, zu wenig Entwicklung, mindestens zwei Menschen die was darstellen"
- Neu: KI-Team-Szene Nr 1 (drei Entwickler an der Werkbank, lötend/prüfend), ersetzt header-projects-smart-glasses.jpg; Vorher-Version gesichert in /tmp
- Deployed per redesign→main, md5 live = lokal verifiziert

## 2026-12-11 – Account-System (Registrierung + Login)
- Chris: „Man soll ein Konto eröffnen können und sich einloggen können." (während er Didi abholt)
- Backend: wwfp-chat-api/auth.js (node:sqlite data/accounts.db, scrypt-Hashes, Bearer-Sessions 30d, Reset-Tokens 24h)
- Endpunkte: /api/auth/register|verify|login|me|logout|resend|forgot|reset
- E-Mail-Flow: Registrierung -> Bestätigungs-Mail (Proton SMTP) -> Login erst nach Verifizierung; Passwort-Reset per Link
- Seiten: /de/login, /de/register, /de/verify-account, /de/reset-password, /de/forgot-password (10 Sprachen); i18n t.account; nav-Link „Einloggen"
- CORS: Authorization-Header in Allow-Headers aufgenommen (sonst würde Browser /me blockieren)
- E2E verifiziert: lokaler Full-Flow + live api.wwfp.global (register -> not_verified -> verify -> login -> me -> logout -> forgot -> reset); Testkonten aus DB entfernt
- Deployed: API via systemd restart (aktiver), Website redesign->main
