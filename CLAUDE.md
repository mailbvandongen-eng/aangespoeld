# Aangespoeld — werkinstructie

Volg de standaard werkwijze in `/root/.claude/CLAUDE.md`. Aanvullend:

- **Wat het is:** overlevings- en dorpsbouwspel (akkoord Bob 20-12-2026): modern schip vergaat, acht mensen spoelen aan op een groot onbewoond eiland, bouwen langzaam een dorp. Later boten en andere eilanden met **verzonnen** stammen (geen echte volken als koppensnellers). Geen eindspel; gaandeweg uitbreiden. Plan in `PLAN.md`.
- **Lessen uit Fjordvuur (opgeheven):** lange, logische opbouw; echte bouwfases; doorlopende grond met gras en reliëf; verhoudingen kloppen (1 eenheid = 1 meter, mens ~1,7 m); eerst een plan voorleggen bij iets nieuws.
- **Stijl:** alles van Kenney (Mini Characters, Nature Kit, Survival Kit, Watercraft Kit) zodat het één stijl is. Grond in vlakjes (flatShading) met vertexkleuren.
- **Versie:** `src/versies.js` bovenaan; `tools/versie.mjs` via `.git/hooks/pre-commit` (na clone: `printf '#!/bin/sh\nnode tools/versie.mjs && git add index.html versie.json\n' > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit`).
- **Updates:** versie.json bij openen, terugkomen en elk halfuur; oranje bolletje + "Nieuwe versie · bijwerken"; nooit vanzelf herladen. Opslag in localStorage `aangespoeld-spel`.
- **Testen voor live:** `node tools/test.mjs`, `node tools/speel.cjs` (lokale server 8794). Schermafbeeldingen in /root/aang-test (niet /tmp: die loopt vol).
- **Publiceren:** push naar `main` → GitHub Pages; bobvindt.nl/aangespoeld/ via `/root/apps/bobvindt`.
