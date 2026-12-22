# FORTSETZUNG (Jenny, ~03:20) — A–Z-Auftrag aus AUFRAG-WEBSITE-AZ-20261216.md

Ein erster Run (deepseek) hat **bereits** 66 Dateien geändert (uncommitted, im Working Tree): Hero/Karten, privacy.astro, support.astro, was-we-do, was-we-do, 42 große Dateien aus public/Items/ gelöscht. Er ist aber an der Turn-Obergrenze gestorben — **nichts commitet, nichts deployed, kein Report, keine Note.**

Deine Aufgabe jetzt:
1. `git status` + `git diff` anschauen und verstehen, was schon steht.
2. Prüfen, dass die 42 gelöschten Dateien aus public/Items/ (Legacy, >25MiB) NICHT von irgendeiner Seite referenziert werden — wenn doch, aus dem Code entfernen oder zurückholen, sonst Build-Break.
3. Die offenen Tasks aus AUFRAG-WEBSITE-AZ-20261216.md fertig machen: **Donate-Dropdown + Spende-Weg mit IBAN AT28 3742 0000 0037 7648 / RVVGAT2B420, Impressums-Seite (fehlt komplett!), A–Z Text/Bild/Logik-Review alle 10 Sprachen, Positionen.**
4. `npm run build` grün (alles >25MiB aus dist/ weg).
5. Deploy: `CLOUDFLARE_API_TOKEN=$(cat /home/chris/.openclaw/secrets/jenny-access-token) npx wrangler pages deploy dist --project-name wwfp-website --branch main`
6. Verifikation (neue Hashes zeigen!).
7. ALLES committen (kleine sinnvolle Commits, letzter: `chore(az): A–Z-Schlichtung + Deploy 20261216`).
8. **REPORT-AZ-20261216.md** im Repo-Root + **Note für Jenny** nach `/home/chris/.openclaw/workspace/coordinator/CLAUDE-NOTE-coordination-20261216.md` (Routing-Regel + Prozentualeinschätzung Jenny/Tom/Cloud/Chris) — das ist Chris' wichtigster Punkt, sehr ehrlich.

Regeln wie im Original-Auftrag. Keine erfundenen Fakten. Am Ende: Report + Note müssen existieren.
