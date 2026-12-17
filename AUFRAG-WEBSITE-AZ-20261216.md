# Auftrag (Chris, 2026-12-16, ~02:50, per Nacht) — Komplette Webseite von A bis Z

**Wer:** Du (Claude Code, Cloud). **Vermittelt von:** Jenny. **Warum:** Chris ist seit Monaten zermürbt, will am Morgen eine Seite sehen, die "fachgerecht" ist — sauber, logisch, funktionsfähig. Er schaut sich die Seite am Morgen selbst an und entscheidet. **Scope: die komplette Webseite wwfp.global von A bis Z, alle Seiten, alle 10 Sprachen** (de, en, fr, es, it, nl, pl, pt, ro, ar — i18n-Dateien in `src/i18n/`).

Repo: `/home/chris/.openclaw/workspace/claude/wwfp-website` (Astro, Branch `main` = Production). Du arbeitest direkt auf `main` und committest in kleinen, sinnvollen Schritten. Der Rollback-Stand ist Tag `az-backup-20261216`.

## Tasks (in dieser Reihenfolge)

### 1. Hero/Banner (Startseite `src/pages/[lang]/index.astro`)
- Das aktuelle Hero-Banner (`/images/Freedom.jpg` full-bleed + Overlay) steht falsch/optisch nicht stimmig. **Richtige Position und Komposition**: full-bleed, sauberer Dark-Overlay-GradIENT, Text gut lesbar, CTA-Buttons zentriert bzw. linksbündig je nach Komposition, nichts abgeschnitten, auf Mobil und Desktop.
- **Alle "Karten" (Card-Komponenten) auf der Startseite entfernen und stattdessen als Artikel bauen**: Fließtext mit einem Bild, das zum Text passt (Bild + Überschrift + Absatz, redaktionell, keine Kacheln).
- Bilder, die **nicht zum Text passen**, entfernen — konkret bekannt: Sektion **"Mitglieder mit Ideen & Förderungswürdigen Projekten"** (i18n-Schlüssel suchen, dort passt das Bild nicht). Das gilt seitenübergreifend (s. Task 3).

### 2. Donate/Shop — wichtigster funktioneller Teil
- **"Donate"-Button im Header** (`src/components/Header.astro`): Dropdown muss funktionieren, korrekten Inhalt haben, alle Links müssen zum Ziel (`/support#donateOnce` etc.). Prüfen, ob die Anker existieren, ob der Support-Abschnitt die Spendenwege sauber abdeckt.
- **Gesamter Spende-/Einkaufsweg**: Cart → Checkout → Bestätigung. IBAN der Spenden: **WWFP, AT28 3742 0000 0037 7648, BIC RVVGAT2B420** (Vereinskonto Raiffeisen, für alle WWFP-Geschäfte und Spenden). Vorlage existiert: `/home/chris/rechnungswesen/spenden.html` (IBAN per Klick kopierbar, Quittungshinweis) — in den Spendenbereich integrieren/übernehmen. Quittungshinweis: steuerlich absetzbar bis 1000 € (AT), darüber auf Antrag beim BFM (Steuernummer des Vereins: 98430/8866 — prüfen, ob das die UID ist; UID ggf. noch offen — dann Hinweis "Quittung auf Anfrage").
- Alle Buttons/Links seitenübergreifend auf tote Ziele prüfen (`#`, leere Links, falsche Sprachenpfade).

### 3. Komplett-Review A–Z (alle Seiten, alle Sprachen)
- **Bilder**: Jedes Bild gegen seinen Text prüfen. Passt es thematisch? Sonst ersetzen (aus `public/Website Banners/` und `public/images/`) oder entfernen. Keine Stock-Phantom-Bilder, die nichts mit WWFP zu tun haben.
- **Texte**: Logik, Rechtschreibung (alle 10 Sprachen — bei Übersetzungen: konsistent, keine halben Übersetzungen, keine leeren Strings). Widersprüche zwischen Seiten auflösen (z. B. Preise, Namen, Versprechen).
- **Layout/Positionen**: Alles ausrichten, was nicht stimmt — ungleiche Abstände, abgeschnittene Bilder, fehlende Alt-Texte, kaputte Breakpoints.
- **Struktur**: Seiten, die nicht Sinn ergeben oder doppeln, kennzeichnen (nicht löschen, außer eindeutig).
- **Globe/Neue Erde**: `src/lib/globe-scene.js` & Co. **nicht anpacken**, außer ein Bug blockiert den Build. Die Neue Erde wartet auf Chris' Entscheidung.

### 4. Rechtliches
- **Impressum fehlt komplett!** (Österreich: ECG/§5 — Pflicht). Neue Seite `/[lang]/imprint` (oder `impressum`) mit: WWFP (Freie Menschen / Free People Association — korrekten Vereinsnamen aus den Statuten holen: `/home/chris/rechnungswesen/` und memory durchsuchen), Dornbirn, Österreich; ZVR 1119461267; Postanschrift: aus Chris' Adressdaten (`/home/chris/rechnungswesen/config.json`, falls vorhanden — sonst Platzhalter `<!-- ADRESSE-->` + Hinweis im Report); Vertretungsberechtigter: Christian Karg; Kontakt: jenny@wwfp.global (jenny@… ist Vereinsadresse) bzw. das was auf der Kontaktseite steht. Nav/Footer verlinken. Alle 10 Sprachen.
- **Datenschutz** (`privacy.astro`) prüfen: Cookie-/Analytics-Einbettungen? Sw.js/Chat-Widget? Stripe? — entsprechend der tatsächlich verwendeten Mittel anpassen.
- **Spenden + Shop rechtlich sauber**: Widerruf/Retouren bei Sachgütern, Hinweis auf Spendenquittung, AGB-Fingerzeig wenn Shop vorhanden. Bei Unsicherheit: im Report als "offen" listen, NICHT erfinden.

### 5. Build, Deploy, Verifikation
- `npm run build` muss sauber laufen (10×311+ Seiten).
- **Pages-Limit 25 MiB/Datei**: vor dem Deploy alles >25 MiB aus `dist/` entfernen (bekannt: `public/chris-brennerei.glb` wird ins dist kopiert; MP4s in `public/Items/`). Dauerhafte Lösung: große Dateien aus `public/` räumen (nach `assets-large/` außerhalb von `public/` verschieben, untracked ist ok) — damit jeder Build deploy-fähig ist.
- Deploy: `CLOUDFLARE_API_TOKEN=$(cat /home/chris/.openclaw/secrets/jenny-access-token) npx wrangler pages deploy dist --project-name wwfp-website --branch main`
- Verifikation: `curl -s https://wwfp.global/de/ | grep -o 'index\.[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\.js' | head` → neue Hashes müssen auftauchen. Donate-Button per curl auf `/de/support` prüfen (Anker vorhanden). 3–5 Spot-Checks in anderen Sprachen (en, ar — RTL!).
- **Nicht erfolgreich sein, ohne dass du die neuen Hashes in der Antwort zeigst.**

### 6. Abschluss-Report + Note für Jenny
- Report: `REPORT-AZ-20261216.md` im Repo-Root. Inhalt: was geändert (Commit-Liste), was deployt, Verifikation (Hashes, Spot-Checks), was **offen** ist (rechtlich, Inhalte, Neue Erde), Risiken.
- **Note für Jenny**: `/home/chris/.openclaw/workspace/coordinator/CLAUDE-NOTE-coordination-20261216.md`. Chris' Auftrag: "schreib irgendetwas, das Jennys Entscheidungsfähigkeit als Coordinator besser macht: **welche Aufgaben soll Jenny gar nicht erst versuchen, sondern sofort weiterleiten, und an wen?**" Konkret: eine Routing-Regel (Tabelle: Aufgabentyp → Jenny / Claude-Cloud / Tom-lokal / Chris) + eine **grobe Prozentualeinschätzung**: wenn WWFP in Schwung kommt, wie viel Prozent der laufenden Arbeit kann Jenny lokal übernehmen, wie viel braucht Chris selbst, wie viel braucht eine Cloud-KI. Ehrlich, mit Begründung. Das ist der wichtigste Punkt für Chris — er will wissen, ob es mit ihr weitergehen kann.

## Regeln
- Keine erfundenen Fakten (Namen, Beträge, Daten) — wenn eine Quelle fehlt, Platzhalter + Report-Eintrag.
- Keinerlei `git push` ohne Build-Grün. Kein force-push.
- Code-of-Conduct-Seite, Neue-Erde-Code, Auth/Shop-Logik nicht umschreiben, nur fixen.
- Wenn du 45 Minuten an einer Stelle festhängst: im Report "offen" parken und weiter.
- Am Ende: Commit `chore(az): A–Z-Schlichtung + Deploy 20261216`, fertig.
