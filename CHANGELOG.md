# Aangespoeld — wijzigingen

## 0.2.0 — 20 december 2026
- Besturing naar Warcraft II (Bob 20-12, akkoord): tik iemand = kiezen + cirkelmenu (Chop, Mine, Fish, Build, Move); gekozen + tik doel = slimme opdracht (boom/rots/water/wrakhout/kist/bouwplaats/grond); niemand gekozen + tik grond = Build here → bouwmenu → plaatsen (groen/rood) → bevestigen, twee dichtstbijzijnde vrije mensen bouwen; lang drukken + slepen = groep; knop 'wie doet niets?'. Mensen kiezen op het scherm (lijnstuk voet-hoofd, 36 px).
- GameSir (Gamepad API): linkerstick cursor, rechterstick camera, LT/RT zoom, A doen, B terug, X cirkelmenu, Y bouwmenu, LB/RB vorige/volgende, D-pad menufocus, menuknop pauze.
- Stemmen: 'RTS commands 2' van Scribe (OpenGameArt, CC0), drie stemmen, automatisch uitgeschreven (faster-whisper) en geknipt; klikgeluiden Kenney Interface Sounds (CC0).
- Nieuw in de regels: wrakhout rapen, delven (houweel uit een kist), vissen aan de kust, bouwen (kampvuur, schuilplek, werkbank) met werk-tijd; geen kampvuur bij de start; spullen gaan naar het kampvuur zodra het er is.
- Alles in het Engels (spel is internationaal).
- Getest: tools/test.mjs (677), tools/speel.cjs (22 controles incl. nep-controller).

## 0.1.0 — 20 december 2026
- Eerste versie: schipbreuk-intro (storm, zinkend schip, reddingsboten, zonsopgang), groot eiland (±14.000 m²) met strand, bos, open vlaktes en heuvels, acht schipbreukelingen met een vak, bomen kappen (alleen met een bijl), kisten van het schip halen, dag en nacht met kampvuur.
- Getest: tools/test.mjs (660 controles), tools/speel.cjs (intro, kiezen, kappen, kist, nacht, herladen).
