# Aangespoeld

Een modern schip vergaat in een storm. Acht mensen redden zich in reddingsboten en spoelen aan op een groot, onbewoond eiland vol bomen, planten en bloemen. Ze hebben alleen wat ze meenamen: een paar bijlen, kisten van het schip. Kamperen op het strand, bomen kappen, het eiland verkennen en langzaam een dorp opbouwen. Later: boten bouwen en andere eilanden met eigen stammen. Geen eindpunt; het spel groeit gaandeweg.

Live: https://bobvindt.nl/aangespoeld/ (bron: GitHub Pages).

## Spelen (0.1)
- Tik op iemand om die te kiezen (kaartje onderin). Tik op een boom: wie een bijl heeft, kapt hem en brengt de stam naar het kamp.
- Tik op een kist of container op het strand: iemand haalt hem op (eten, water, gereedschap).
- Met iemand gekozen: tik op het land en hij of zij loopt erheen.
- Een dag duurt 12 minuten. 's Nachts zit iedereen bij het kampvuur.

## Opbouw
| Bestand | Wat |
|---|---|
| `src/terrein.js` | het eiland: vorm, hoogte, strand, bos, open vlaktes, planten (zonder three.js, ook in node) |
| `src/regels.js` | de mensen, hun klussen (kappen, halen, lopen), voorraad, tijd |
| `src/eilandbeeld.js` | de grond (vlakjes, gras/zand/rots), zee-masker, planten met instancing, vallende bomen |
| `src/wereld.js` | three.js: renderer, camera met vingerbediening, zee-shader, lucht, deeltjes, plaatjes |
| `src/main.js` | mensen in beeld, kamp, tikken, dag en nacht, intro (schipbreuk), opslaan, updates |
| `src/posten.js` | dorpshuis in stappen, kelder, buitenposten en vrachtbootjes (regels) |
| `src/kampen.js`, `src/landen.js` | de kampen van de Wreckers en het landen: zicht, wachters, lichtkogel, rook, hoorn, eten (regels) |
| `src/aanspoelen.js`, `src/strandbeeld.js` | wat er af en toe aanspoelt, en het feest |
| `src/archipel.js`, `src/zeekaart.js` | kleine eilanden: wolken, schat, nieuwe bewoners, aangespoelde kist; de zeekaart |
| `src/landbeeld.js`, `src/zeebeeld.js` | kampen, blikvelden, schat en boten in beeld |
| `src/versies.js` | versienummer en wijzigingen |

## Testen
| Wat | Hoe |
|---|---|
| Eiland en regels (2470 controles) | `node tools/test.mjs` |
| Lokale server | `python3 -m http.server 8794 --bind 127.0.0.1` |
| Echte route in de browser | `node tools/speel.cjs [uitmap]` (standaard /root/aang-test/speel) |

## Bronnen opnieuw ophalen
Kenney-pakketten: `tools/kenney.sh <slug> /tmp/aang-dl/kenney` voor `mini-characters`, `survival-kit`, `nature-kit`, `watercraft-kit`; daarna `node tools/modellen.mjs`. Losse bomen uit de KayKit-bosjes: `node tools/bomen.mjs` (schrijft `k_los_*` en `src/bosjes.js`). Haai, fles en ton (Quaternius Pirate Kit, in /tmp/aang-dl/glb): `node tools/zee.mjs`. Dorp (Quaternius via Poly Pizza): `node tools/dorp.mjs`. Vondsten en herten: `node tools/ontdek.mjs`. Gewassen en hek: `node tools/akker.mjs`. Boten en dorpen: `node tools/eilanden.mjs`. Nieuwe gebouwen en bronnen (Blender): `tools/blender/maak.sh [naam]` en dan `node tools/gebouwen.mjs [naam]`; bronnen in `/root/data/aang-bron`. Oudere modellen opknappen: `tools/blender/maak.sh -o [naam]` en dan `node tools/gebouwen.mjs --oud [naam]` (de originelen staan uitgepakt in `/root/data/aang-bron/oud`; draai de oude tools hieronder niet opnieuw, die zetten de oude modellen terug). Balans van een heel spel: `node tools/balans.mjs`. **Daarna altijd** `node tools/lijst.mjs --weg && node tools/textuur.mjs` (alleen gebruikte modellen, kleine plaatjes). Icoon: `node tools/icoon.cjs`.

## Makers en licenties
| Wat | Bron | Maker | Licentie |
|---|---|---|---|
| Mensen (met bewegingen) | [Mini Characters](https://kenney.nl/assets/mini-characters) | Kenney | CC0 |
| Bomen, planten, bloemen, rotsen, stronken, stammen | [Nature Kit](https://kenney.nl/assets/nature-kit) | Kenney | CC0 (bladkleur iets groener gemaakt) |
| Kamp, gereedschap, kisten, tenten | [Survival Kit](https://kenney.nl/assets/survival-kit) | Kenney | CC0 |
| Cruiseschip, roeiboten, containers | [Watercraft Kit](https://kenney.nl/assets/watercraft-kit) | Kenney | CC0 |
| Vuur en rook | [Particle Pack](https://kenney.nl/assets/particle-pack) | Kenney | CC0 |
| Geluiden | Freesound, zie `assets/geluid/bronnen.json` | o.a. ReflektWave, ldezem, craigsmith, Kinoton (CC0), juskiddink (CC BY) | CC0 / CC BY |
| Iconen | Lucide | | ISC |

Kosten: €0 per maand (GitHub Pages).
