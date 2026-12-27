# Aangespoeld — wijzigingen

## 0.16.0 — 27 december 2026
- Bob 27-12: "De commando's zijn onduidelijk … eenmaal bezig moet ook gedeselecteerd zijn." Na bouwen bleef iemand nog geselecteerd; dat is weg. Bovendien vervalt de selectie nu altijd zodra iemand aan een ander werk begint, ook als dat vanzelf gaat. Een plaatje boven het hoofd laat zien wie wat gaat doen.
- Bob: "Al die rotzooi op het strand slaat nergens op. Haal dat maar weg." Rommel, wrakhout, vlot en boei weg, ook in bestaande spellen (gekapte stammen blijven). Vier kisten in een rij naast het kamp, met samen alles wat je in het begin nodig hebt.
- Bob: "Wel leuk als er af en toe iets aanspoelt … een krat met rum waarmee je een feest kunt geven." src/aanspoelen.js en src/strandbeeld.js: ongeveer één keer per dag, om de beurt rum (feest, of bewaren als cadeau of voor later), fles met schatkaart, zeeschildpad (helpen = twee dagen elke worp raak, of koken), kist, visnet. Tikken geeft een keuze. Laat je het liggen, dan neemt de zee het weer mee.
- Feest: iedereen thuis danst 38 seconden rond het vuur op muziek (Freesound, CC0), daarna een dag 25% sneller.
- Getest: tools/test.mjs (3544), tools/balans.mjs, tools/speel.cjs, beelden. Niet getest: echte iPhone.

## 0.15.1 — 27 december 2026
- Reparatie: modellen werden zonder versiekenmerk opgehaald. Wie binnen tien minuten na het spelen bijwerkte, kon oud en nieuw door elkaar krijgen (het spel laadde dan misschien niet). Nu heeft elk model een eigen kenmerk (assets/modelkenmerk.json, gemaakt door tools/versie.mjs).
- Getest: tools/test.mjs, bijwerken met een oude cache nagebootst.

## 0.15.0 — 27 december 2026
- Bob 27-12: "Haal alles door blender wat beter kan". 108 oudere modellen door Blender (tools/blender/opknappen.py): schaduw in de hoeken, kleurverschil per plank of deel, rustiger houtkleur, kruinen donkerder van onderen.
- Vervangen, op dezelfde maat en plek: kisten (waren kartonnen dozen), stammen, stapel, stronken, planken, stenen, vuurplaats, werkbank en ijzererts (zelf gemaakt in Blender, deels met KayKit-stenen); ruïnes verweerd met mos. Nieuw: regenton met water, grotere steenhoop. In de kampen houten tonnen in plaats van olievaten.
- Bewust niet aangeraakt: mensen, herten, haai, bloemen, gras, struiken.
- Alles van KayKit gebruikt nu één gedeelde kleurenkaart.
- Getest: tools/test.mjs, tools/speel.cjs, beelden voor en na naast elkaar. Niet getest: echte iPhone.

## 0.14.0 — 27 december 2026
- Stap I en J uit PLAN.md (Bob 27-12: "Bouw stap 1 t/m 4").
- Landen (src/landen.js, src/kampen.js, src/landbeeld.js): drie kampen van de Wreckers op kleine eilanden. Vanaf de boot zie je het kamp met de blikvelden van wachters en torens; muren, tenten, kisten en bomen houden het zicht tegen. Tik op de kust = landen, tik op de grond = lichtkogel (de groep gaat erheen). Kracht (3 + 2 per stap van het dorpshuis) voor rook (3), hoorn (1) en eten (1 + 4 eten). Zeven seconden bij de vlag = het eiland is van jou, met buit. Gezien = terug naar de boot en hoogstens 3 spullen per persoon kwijt; niemand gaat dood. Een geschenk opent het eiland ook.
- Zeekaart (src/zeekaart.js) in plaats van het keuzemenu bij de boot: echte vormen van de eilanden, wolken over wat je niet kent, en de bemanning aan- en uittikken.
- Kleine eilanden (src/archipel.js): schat (met een zeil: de boot vaart sneller), Yara en Tom als nieuwe bewoners, bananen, ijzer, steen en klei voor buitenposten. Uitkijktoren stap 1/2/3 haalt de wolken weg. Om de paar dagen spoelt er een kist aan.
- Terugpakken: een eiland dat je met de vlag won, willen de Wreckers om de vier dagen terug. Wie er werkt verdedigt het; lukt dat niet, dan brengt het vrachtbootje iedereen thuis. Met een geschenk gewonnen: nooit.
- Bij het kasteel hoort een groter schip (6 mensen).
- Moeilijkheid gemeten met proefspelers (36 landingen per kamp): recht erop af lukt bij het eerste kamp 11 keer en bij de andere twee nooit; met rook 19, 6 en 6 keer.
- Getest: tools/test.mjs (3523), tools/speel.cjs, beelden. Niet getest: echte iPhone en GameSir.

## 0.13.0 — 27 december 2026
- Stap G en H uit PLAN.md (Bob 27-12: "Bouw stap 1 t/m 4", naar Warcraft 2 en Boom Beach).
- Dorpshuis (src/posten.js): huis → burcht → kasteel, na de zagerij. Stap 1 geeft smidse, hok en uitkijktoren; stap 2 steiger, buitenpost en stenen huis; stap 3 de hoogste toren. Verbeteren gebeurt terwijl het oude gebouw blijft staan. Kelder: 20/50/100 van elke soort is veilig voor dieven. Twee bedden per stap. Alles mag er ook gebracht worden.
- Wie al een smidse, steiger of boot heeft, houdt die.
- Buitenpost: naast de klei in het oosten. Twee mensen graven, een roeibootje brengt de lading vanzelf naar huis (ongeveer 10 klei per minuut). De eerste ruil met de Gardeners wijst de plek aan.
- Toren in drie stappen (kost klei), stenen huis (4 bedden, kost klei). De boot terugroepen: tik op de steiger.
- Wereld: zes kleine eilanden erbij in het raster (489 x 401 m), nog niet te bereiken. Ons eiland is gelijk gebleven; opgeslagen spellen worden omgezet.
- Modellen samengesteld in Blender (tools/blender/gebouwen.py) uit KayKit Medieval Hexagon Pack en Kenney Pirate Kit (CC0), met schaduw in de hoeken vastgelegd.
- Getest: tools/test.mjs (3467), tools/balans.mjs (90 minuten, 0% tekort, niemand klem), tools/speel.cjs, beelden licht en donker. Niet getest: echte iPhone.

## 0.12.0 — 26 december 2026
- Stap E en F uit PLAN.md (Bob 26-12: "Ja bouw alles").
- Wereld (maakWereld in terrein.js): drie eilanden in één raster (489 x 161 m). Ons eiland is exact gelijk gebleven (zelfde boomnummers en vondsten); opgeslagen spellen worden omgezet (pasGezienAan).
- Boot (src/zee.js): steiger aan zee (40 planken, 20 hout, 8 ijzer, na smidse en kompas), route over diep water, vier mensen, camera vaart mee. Mensen werken alleen op het eiland waar ze zijn; spullen gaan daar naar het strand of een kampvuur en tellen voor iedereen.
- Stammen (src/stammen.js), verzonnen: nazaten van het oude schip. Gardeners (oost): vier ruilen, hartjes, Noor (5 hartjes) en Otis (9) komen erbij als er een vrij bed is. Wreckers (west): overval vanaf twee dagen na de boot en dan om de drie dagen, 2 tot 4 dieven, hoogstens 10 stuks per dief; verjagen (soms een wond), uitkijktoren (15 planken, 10 steen), vrede na drie geschenken, daarna ruilen en Rook erbij.
- Niets kopiëren van bestaande volken; geen doden.
- Sneller: gewassen, gras en bomen per vak, wat in de mist ligt wordt niet getekend (593.000 driehoeken bij het begin, was 1,1 miljoen).
- Getest: tools/test.mjs (2470), tools/balans.mjs (90 minuten met boot, ruilen en overval; niemand klem), tools/speel.cjs, beelden. Niet getest: echte iPhone.

## 0.11.0 — 26 december 2026
- Stap D uit PLAN.md (Bob 26-12: "Bouw de akkers en dieren").
- Zaad: de sporen (oude ruïne) hebben nu een functie; doorzoeken geeft zaad en opent de akker.
- Akker (10 hout, na werkbank en zaad): zaaien, halverwege water geven, oogsten (14 eten). 2 water per keer, maar alleen als er genoeg drinkwater overblijft. Eén boer verzorgt alle akkers (taak 'akker'). Drie gewassen die zichtbaar groeien (src/akkerbeeld.js). Wolkje boven de akker als er geen boer is.
- Hok (20 planken, 10 hout, na zagerij): hert aantikken → Tame of Hunt (kleine ring). Temmen kost 2 eten; het hert loopt achter je aan. Hoogstens 5 per hok, elke dag 4 eten en 2 water per volwassen hinde, kalfjes. Bokken zijn niet te temmen.
- Vaklui: Mei ook akkers, Lisa ook dieren (VAK2).
- Balans: vissen kost twee mensen; drie akkers één boer, met meer opbrengst.
- Reparaties: roosteraar die helpt bouwen gaat terug naar het vuur (rauwe vis stapelde zich op); stronken onder gebouwen verdwijnen; bouwmenu past met negen bouwwerken op de telefoon; hertenplaatjes.
- Getest: tools/test.mjs (1404), tools/balans.mjs (45 minuten, nooit tekort), tools/speel.cjs, beelden licht en donker. Niet getest: echte iPhone.

## 0.10.1 — 25 december 2026
- Bob: "Maak alles hard want de herten lopen door de huizen heen."
- src/botsing.js: alles heeft een vaste vorm, gemeten aan de echte modellen (rechthoek voor gebouwen, ook in aanbouw; cirkel voor bomen, rotsen, kisten, vuur, bron, wrak, sporen, vlot). Ook houtstapels en steenstapels. Mensen en herten gaan voor elkaar opzij.
- Mensen plannen vooraf een route om alles heen (A* op 1 m, rechtgetrokken) en plannen opnieuw als er iets bijkomt. Alleen uitwijken zonder plan bleek in de proef 66 keer vast te lopen; nu 0 keer.
- Vangnet: staat iemand toch stil, dan mag hij heel even tussen kleine dingen door (0,1% van de tijd).
- Getest: tools/test.mjs (1381), tools/balans.mjs meet nu elke tik of iemand ergens doorheen loopt (mensen 0,06%, herten 0) of klem zit (0), tools/speel.cjs, beelden.

## 0.10.0 — 25 december 2026
- Stap C uit PLAN.md (Bob 25-12: "Bouw het verkennen").
- Mist (src/verkennen.js, src/mist.js): raster van 3 m; wat niet gezien is wordt een wolkendek (in elk materiaal en de zee). Mensen zien 6,5 m, Mei 9 m, met het kompas 1,4x. Opdracht Explore (cirkelmenu of tik in de mist) gaat door tot alles gezien is; om diep water heen (A*). Bomen in de mist worden niet getekend.
- Vondsten, vast per eiland: bron (6 water per keer), mijn (1 ijzer + 2 steen per keer, onbeperkt), oud wrak (kist: kompas, 4 ijzer, 20 planken), sporen van anderen (nog zonder functie, opmaat naar de stammen), drie weides met herten. Plaatje linksonder bij een vondst; tik = camera erheen.
- Jagen: hert vlucht bij een mis, een bok kan verwonden. Gewond = 40% trager; loopt zelf naar Lisa (of gebruikt verband uit de EHBO-doos) en gaat daarna weer aan het werk. Elke ochtend één hert erbij. Vlees wordt geroosterd zoals vis.
- Smidse (20 planken, 20 steen, 6 ijzer): ijzeren bijl, houweel en hamer, 1,5x zo snel.
- Rommel op het strand is op te rapen (Bob: "kan ik daar niets mee?"): water, eten, hout, planken, ijzer, verband; tot vier stuks per keer.
- Reparatie (Bob: boom naast het kampvuur niet om te hakken): tikken kijkt nu naar wat er echt onder de vinger zit (kruin, gebouw) in plaats van het grondpunt erachter. Regressietest in tools/speel.cjs.
- Reparatie: zwarte stronken en stamkanten (metaalglans zonder omgeving) voor alle modellen. Bomen vlak voor de camera lossen op.
- Planken en ijzer op een tweede rij onder de voorraad.
- Getest: tools/test.mjs (1374), tools/speel.cjs, tools/balans.mjs (hele spel 41 minuten), beelden licht en donker. Niet getest: echte iPhone.

## 0.9.0 — 25 december 2026
- Stap B uit PLAN.md (Bob 25-12: "Bouw het dorp").
- Werkbank: gereedschap maken (bijl, houweel, hamer; wachtrij g.rij, meteen betaald). Hamer bouwt 1,3x zo snel. De hamer uit de scheepskist deed niets; die komt nu bij Joost.
- Zagerij (60 hout, 16 steen, na werkbank): 4 hout → 2 planken per 10 s, hoogstens twee zagers, laat 24 hout over voor de bouw. Hout wordt gebracht naar wat het dichtst bij is: kampvuur of zagerij.
- Hut (30 planken, 20 hout, 10 steen, na zagerij): 2 bedden, 25% sneller. Schuilplek: 4 bedden, 10% sneller. Bedden worden 's nachts verdeeld.
- Bouwfases in plaats van uitrekken: vloer → geraamte met steiger → wanden en dak (clipping van onderen af), materiaal ernaast slinkt. Modellen Quaternius (CC0), tools/dorp.mjs. Zaaggeluid jameswrowles (Freesound, CC0).
- Henk: wie binnen 10 m werkt, 15% sneller (kring zichtbaar als je hem kiest). Sam leert een vak na acht keer.
- Mensen lopen om hutten en de zagerij heen. Niet bouwen op bomen of rotsen. Verlaten bouwplaatsen en bestellingen pakt iemand zonder werk op.
- Bewust niet: smederij (zonder ijzer nutteloos, komt met de mijn in stap C); vakken voor Lisa en Mei (horen bij verkennen).
- Getest: tools/test.mjs (1347), tools/speel.cjs, tools/balans.mjs (testspeler met één opdracht per 6 s: dorp klaar na 42 minuten, nooit tekort), beelden licht en donker. Niet getest: echte iPhone.

## 0.8.0 — 25 december 2026
- Beoordeling op verzoek van Bob (24-12), akkoord op stap 1 en 2 (25-12). Vervolg uitgewerkt in PLAN.md.
- Doorwerken: kap, mijn, vis, wrak gaan door naar de dichtstbijzijnde volgende plek (verder()). Eenmalige klussen (bouw, kist, rooster) onthouden het oude werk (taak.hierna). Roosteraar wacht zolang er iemand vist. Twee bouwers, ook als iedereen bezig is.
- Lading gaat niet meer verloren bij een nieuwe opdracht (m.mee); dat was een bestaande fout, ook bij kisten.
- Eten en drinken om 8, 13 en 18 uur; tekort = 25% trager per soort, nooit dood. Wolkje boven het hoofd, voorraad oranje (minder dan een maaltijd) of rood (tekort).
- Regenton (8 hout, 1 water per uur): zonder waterbron zou het spel vastlopen.
- Vakmanschap: Ali 85% raak (anders 55%), Joost 1,6x bouwen, Fatima 2x roosteren, Kees 1,6x delven; ster op het kaartje; zij gaan ook eerder als vrijwilliger.
- Lichter: modellen van 37,3 naar 6,4 MB (ongebruikte weg: tools/lijst.mjs; plaatjes 512 px WebP: tools/textuur.mjs). Zware bomen in vakken van 25 m: ca. 1,1 in plaats van 1,7 miljoen driehoeken bij gewoon spelen.
- Getest: tools/test.mjs (1327), tools/speel.cjs, balans vier dagen doorgerekend, beelden licht en donker. Niet getest: echte iPhone.

## 0.7.1 — 21 december 2026
- Bob: vissen draaiden rond als een draaimolen; de vis hing naast de punt in plaats van aan de speer.
- Eén vis per visser die vrij zwemt (rechtuit met bochten, rustpauze, spurt, blijft in de buurt en in het water, keert bij ondiep). Bij een raak zit de vis waar de speer landt; bij een mis schiet hij weg.
- Vis aan de speer geregen (aanSpeer): platte zij naar de speer, midden op de as, stenen punt steekt erboven uit; ook bij het optillen.
- Getest: tools/test.mjs (1307), tools/speel.cjs (groen), close-ups zwemmen en optillen.

## 0.7.0 — 21 december 2026
- Bob: "vissen slaat nergens op ... laat ze actief jagen met een stok, gooien en een vis optillen die naar het hoofdkwartier wordt gebracht. Iemand moet dan de opdracht krijgen om de vis te roosteren."
- Speervissen (regels.js): waden tot de knieën, loeren (vissenschimmen in het water), speer gooien (55% raak), ophalen, raak = vis aan de speer omhoog, mis = opnieuw; na 2 vissen naar het kamp als rauwe vis (voorraad.vis). Speer: Quaternius "Spear" (Poly Pizza, CC0). Geluiden Freesound CC0: zoef (Nightflame), spartelende vis (ramattahatta), sissen (Vital_Sounds).
- Roosteren: tik op het kampvuur (met of zonder iemand gekozen) → aan het vuur, vis aan het spit draait en kleurt bruin, 6 s per vis → eten. Oranje bolletje op het eten = rauwe vis.
- Testen robuuster: knopdrukken wachten op echte frames.
- Getest: tools/test.mjs (1307, met vissen- en roostertests), tools/speel.cjs (2× groen), close-ups in de browser.

## 0.6.1 — 21 december 2026
- Reparatie GameSir (Bob: "keuzes maken met GameSir werkt niet"): sinds 0.4.0 telde een menuknop alleen na een vinger op de knop (spookklik-bescherming); de controller drukte zonder vinger, dus elke keuze werd genegeerd. Nu drukKnop() voor de controller. Extra: linkerstick wijst in het cirkelmenu de knop in die richting aan; bij openen staat de eerste bruikbare knop klaar. Regressietests: stick + A kiest Move, D-pad + A doet iets, Y + A in het bouwmenu.
- Na een opdracht is de persoon niet meer geselecteerd (Bob: "hij blijft geselecteerd, niet goed").
- Gevallen stam is een echt voorwerp (spel.wrak, stam: true): de houthakker pakt hem op; wordt hij weggeroepen, dan haalt een ander de stam (4 hout). Bob zag stammen blijven liggen. Regressietests in tools/test.mjs.
- Getest: tools/test.mjs (1300), tools/speel.cjs (groen), browserreeks kappen.

## 0.6.0 — 21 december 2026
- Bob (schermafbeelding 's nachts, alles zwart): "je wil eigenlijk alleen wakker worden met actie ... niet roosteren, zuipen en slapen. Maak dit deel anders."
- De nacht wordt overgeslagen: om 20:00 kort donker beeld (#nachtOver, zonder tekst), dan 6:00 de volgende dag. Klussen lopen door. Niemand gaat meer bij het vuur zitten. Schemer maximaal 42% donker, dageraad tot 7:30. Een dag (6-20 uur) duurt ~10 minuten (UUR_S 42). Een opgeslagen spel dat 's nachts staat, springt bij laden naar de ochtend.
- Getest: tools/test.mjs (1296, met regressietest: niemand zit, werk loopt door), tools/speel.cjs, browserreeks schemer → donker → ochtend.

## 0.5.0 — 21 december 2026
- Bob over de schermafbeelding: "fix het en hou je niet in".
- Tropisch bos: palmrij langs de kust; laagland gemengd (ronde bomen, schermbomen, cartoonpalmen van Quaternius via Poly Pizza, CC0); KayKit-naaldbomen alleen hoog. Varens en grote bladplanten (Stylized Nature MegaKit) als ondergroei. tools/tropisch.mjs: vereenvoudigen (meshopt), voet op 0, frisser groen, texturen 512, groepje schermbomen geknipt in losse bomen (src/tropisch.js). Schaduw nu ook voor bomen en palmen.
- Rommel in hoopjes langs de vloedlijn (deels in het water): flessen, blikjes, tonnen, dozen, planken, rugzak, jerrycan, EHBO-doos (Quaternius Survival Pack, CC0), opblaasvlot; metalen glans mat gemaakt (werd zwart). Donkere rumflessen eruit.
- Reddingsboei kleiner, rechtop dobberend in zee (was een te grote liggende boei).
- Kustlijn zonder trapjes: de grond sprong bij de kust een halve meter omlaag op rasterlijnen; loopt nu glooiend onder water door. Schuimmasker 1024 punten, vloeiend ingevuld.
- Bovenbalk op smalle telefoons compacter ("Day" weg, kleinere iconen): drie cijfers passen.
- Wrakhout: altijd 14 stukken, niet op mensen of kisten.
- Getest: tools/test.mjs (1295), tools/speel.cjs (groen), schermafbeeldingen strand/bos op iPhone-formaat. Niet getest: snelheid op een echte iPhone (meer driehoeken dan eerst).

## 0.4.0 — 21 december 2026
- Naam in beeld: **Washed Ashore** (Bob: "Aangespoeld is niet Engels"). Webadres, repo en opslag blijven `aangespoeld`, zodat beginscherm-app en voortgang blijven werken.
- Intro helemaal opnieuw, zoals Bob hem beschreef (geen reddingsboten, niemand verschijnt uit het niets): nachtstorm, schip vaart op een rots, mensen springen van de reling (dek op 2,9 gemeten in het model), haaien (Quaternius Pirate Kit) pakken er drie, de rest zwemt; in het zwart naar dronebeeld bij dageraad: de acht liggen (Death-houding) tussen wrakhout en rommel op hun echte startplek, staan op (StandUp), kijken elkaar verdwaasd aan (Defeat), titel, overgang naar het spel. Camera kan nu naar een hoog punt kijken (kijk.y).
- Rommel op het strand die blijft liggen: flessen, tonnen, dozen, boei, emmer, planken (tools/zee.mjs voor haai/fles/ton).
- Startplekken: verspreid langs de waterlijn in plaats van in een kring; wrakhout niet bovenop mensen of kisten.
- Geen zeecontainers meer (leken een huis, Bob): grote houten kisten.
- Reparatie: de klik na een tik kon op het net geopende cirkelmenu landen (Build ging open). Menuknoppen tellen nu alleen als de vinger erop neerkwam. Regressietest in tools/speel.cjs.
- Getest: tools/test.mjs (1854), tools/speel.cjs (alles groen), intro-beelden met tools/intro.cjs.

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
