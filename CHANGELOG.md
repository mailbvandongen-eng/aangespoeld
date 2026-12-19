# Aangespoeld — wijzigingen

## 0.3.1 — 21 december 2026
- Reparatie (Bob: "een heel bos valt na twee klappen"): de KayKit-bosjes waren één model, dus viel bij kappen het hele groepje. Bob wilde de mooiere bosjes houden ("liever betere bomen terug"), dus tools/bomen.mjs knipt elk bosje in losse bomen (k_los_*, src/bosjes.js) en het eiland plant die op dezelfde plek en stand. Bos ziet er hetzelfde uit; elke boom is apart te kappen.
- Kappen: 10 slagen (was 6), één per seconde, elke slag een zichtbare zwaai en een trillende boom.
- Getest: tools/test.mjs (1854 goed), tools/speel.cjs, browserreeks: één boom valt, rest blijft staan.

## 0.3.0 — 20 december 2026
- Look terug naar Fjordvuur (Bob 20-12): KayKit-bomen en -rotsen (ronde kegels, gedeelde kleurenkaart), Quaternius Ultimate Stylized Nature (palmen, bloemen, struiken, gras; gesplitst per model met tools/natuur.mjs), zachte grond (geen flatShading), elke plant een eigen tint, bos iets opener.
- Mensen: Quaternius Ultimate Animated Character Pack (CC0, uit een openbare GitHub-kopie omdat Google Drive op slot zat; tools/mensen.mjs), eigen huidskleur per persoon (materiaal Skin), bewegingen Walk, Walk_Carry, SwordSlash, PickUp, SitDown, Punch. KayKit-bijl in de hand.
- Reparatie: niemand begint meer in het water.
- Getest: tools/test.mjs, tools/speel.cjs (22 controles). Zware getextureerde bomen (8.000 driehoeken) bewust niet gebruikt: te zwaar voor de iPhone.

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
