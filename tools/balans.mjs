// Speelt een heel spel met een rustige testspeler (één opdracht per 6 s): hoe lang duurt de opbouw, loopt er iets vast?
// node tools/balans.mjs
import { maakWereld as maakEiland } from '../src/terrein.js'; import * as R from '../src/regels.js'; import { inIets } from '../src/botsing.js'; import { bijDorp, ruil } from '../src/stammen.js'; import { magVerbeteren } from '../src/posten.js'; import { gezien, deelGezien, kaart } from '../src/verkennen.js';
const e = maakEiland(), s = R.nieuwSpel(e), k = s.kamp, dt = 0.05; let alles = false, t = 0, nood = 0, opdrachten = 0;
const d = (o) => Math.hypot(o.x - k.x, o.z - k.z), log = (x) => console.log((t / 60).toFixed(1).padStart(5) + ' min', x.padEnd(28), JSON.stringify(s.voorraad));
const lijst = ['kampvuur', 'regenton', 'schuilplek', 'regenton', 'werkbank', 'houweel', 'bijl', 'zagerij', 'hamer', 'schuilplek', 'akker', 'akker', 'dorpshuis', 'hut', 'hok', 'bijl', 'smidse', 'ijzerbijl', '+dorpshuis', 'ijzerhouweel', 'hut', 'toren', 'werf', '+dorpshuis', '+toren', 'steenhuis', '+toren'];
const plek = (type) => { for (let r = 4; r < 45; r++) for (let a = 0; a < 40; a++) { const x = k.x + Math.cos(a / 40 * 6.283) * r, z = k.z + Math.sin(a / 40 * 6.283) * r; if (!R.magBouwen(s, e, type, x, z)) return [x, z]; } };
const doet = (soort) => s.mensen.filter(m => m.taak?.soort === soort).length, vrij = (nodig) => s.mensen.find(m => !m.taak && (!nodig || m[nodig]));
function opdracht() {
  const m = vrij();
  if (lijst.length) {
    const w = lijst[0];
    if (w[0] === '+') { const g = s.gebouwen.find(g => g.type === w.slice(1) && g.klaar); if (g && !magVerbeteren(s, g)) { R.verbeter(s, g); lijst.shift(); log('verbetert ' + w + ' naar ' + ((g.niveau || 1) + 1)); return 'bouw'; } }
    else if (R.GEREEDSCHAP[w]) { const g = s.gebouwen.find(g => g.type === (R.GEREEDSCHAP[w].bij || 'werkbank') && g.klaar); if (g && !R.magMaken(s, w)) { R.maakGereedschap(s, g, w); lijst.shift(); return 'gemaakt'; } }
    else { const gereed = !R.GEBOUWEN[w].nodig || R.heeftKlaar(s, R.GEBOUWEN[w].nodig), p = gereed && R.kanBetalen(s, R.GEBOUWEN[w].kosten) && plek(w); if (gereed && (!R.GEBOUWEN[w].zaad || s.zaad) && R.kanBetalen(s, R.GEBOUWEN[w].kosten) && !p) log('GEEN PLEK voor ' + w); if (p) { R.bouw(s, e, w, ...p); lijst.shift(); log('begint ' + w); return 'bouw'; } }
  }
  if (s.gevonden.sporen && !s.zaad && doet('zaad') < 1 && s.gebouwen.some(g => g.type === 'werkbank')) return R.geefZaadklus(s, e, 'sam');
  if (R.heeftKampvuur(s) && (s.voorraad.vis || 0) > 6 && doet('rooster') < 1) return R.geefRoosterklus(s, 'fatima');
  const stil = s.gebouwen.find(g => !g.klaar && !s.mensen.some(m => m.taak?.gebouw === g.id)); if (stil) { log('LIGT STIL ' + stil.type + ' ' + stil.voortgang.toFixed(2)); return R.geefBouwklus(s, stil); }
  const zg = s.gebouwen.find(g => g.type === 'zagerij' && g.klaar); if (zg && doet('zaag') < 1) return R.geefZaagklus(s, zg, 'sam'); // iemand van zijn werk halen, zoals een speler doet
  // de boot: om de vier minuten naar oost, daar ruilen, en weer terug
  if (s.boot?.fase === 'ligt' && !s.stam.over && t > (s.boot.w || 0)) {
    if (s.boot.plaats === 'thuis') { s.boot.w = t + 60; log('vaart naar oost'); return R.geefVaarklus(s, e, 'oost', ['henk', 'lisa', 'joost', 'ali']); }
    if (!bijDorp(s, e, 'oost')) { s.boot.w = t + 30; return R.geefBezoekklus(s, e, 'oost', 'henk'); }
    if (!s.gebouwen.some(g => g.type === 'post') && R.kanBetalen(s, R.GEBOUWEN.post.kosten)) { const b = kaart(e).bronnen.oost; for (let r = 4; r < 9; r += 0.5) for (let a = 0; a < 24; a++) { const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (!R.magBouwen(s, e, 'post', x, z) ) { R.bouw(s, e, 'post', x, z); log('begint post'); return 'bouw'; } } log('post kan niet'); }
    if (s.gebouwen.some(g => g.type === 'post' && !g.klaar)) return;
    const po = s.gebouwen.find(g => g.type === 'post'), over = po && doet('post') < 2 && s.mensen.find(m => m.x > 100 && m.id !== 'henk' && m.taak?.soort !== 'post'); if (over) return R.geefPostklus(s, e, po, over.id);
    const ev = []; for (let i = 0; i < 3; i++) ruil(s, e, 'oost', i, ev); log('geruild ' + ev.length + 'x, hartjes ' + s.stam.oost.hart); s.boot.w = t + 240; return R.geefVaarklus(s, e, 'thuis', s.mensen.filter(m => m.x > 100 && m.taak?.soort !== 'post').map(m => m.id));
  }
  if (!m) return;
  const kist = s.kisten.filter(c => !c.open && gezien(s, e, c.x, c.z) && !s.mensen.some(o => o.taak?.kist === c.id)).sort((a, b) => d(a) - d(b))[0]; if (kist) return R.geefHaalklus(s, kist, m.id);
  if (doet('verken') < 1 && !alles) { const r = R.geefVerkenklus(s, e, null, null, 'mei'); if (r.persoon) return r; alles = true; }
  if (s.gevonden.mijn && doet('erts') < 1 && s.mensen.some(o => o.houweel)) return R.geefErtsklus(s, e, s.mensen.find(o => o.houweel).id);
  if (s.gevonden.sporen && !s.zaad && doet('zaad') < 1) return R.geefZaadklus(s, e);
  const ak = s.gebouwen.find(g => g.type === 'akker' && g.klaar), hk = s.gebouwen.find(g => g.type === 'hok' && g.klaar); if (ak && doet('akker') < 1) return R.geefAkkerklus(s, ak, alles ? 'mei' : 'sam');
  if (s.strand?.fase === 'ligt' && doet('strand') < 1) return R.geefStrandklus(s, { rum: 'feest', fles: 'lees', schildpad: 'help', net: 'vang', strandkist: 'open' }[s.strand.soort], m.id);
  if (s.kruis && doet('schat') < 1) return R.geefKruisklus(s, m.id);
  if (hk && R.inHok(s, hk).length < 2 && doet('tem') < 1) { const d = s.dieren.find(d => d.soort === 'hert' && !d.dood && !d.tam && gezien(s, e, d.x, d.z)); if (d) return R.geefTemklus(s, d, 'lisa'); }
  if (hk && R.inHok(s, hk).length >= 2 && doet('herder') < 1 && doet('tem') < 1) return R.geefHerderklus(s, hk, 'lisa');
  if (doet('vis') < 1 && !(ak && s.voorraad.eten > 40)) return R.geefVisklus(s, e, k.x, k.z + 6);
  if (R.heeftKampvuur(s) && doet('rooster') < 1) return R.geefRoosterklus(s);
  if (vrij('houweel') && doet('mijn') < 1) { const r = e.rotsen.filter(r => gezien(s, e, r.x, r.z) && (s.gemijnd[r.id] || 0) < R.STEEN_PER_ROTS).sort((a, b) => d(a) - d(b))[0]; if (r) return R.geefMijnklus(s, r, vrij('houweel').id); }
  if (vrij('bijl')) { const b = e.planten.bomen.filter(b => gezien(s, e, b.x, b.z) && !s.gekapt.includes(b.id) && !s.mensen.some(o => o.taak?.boom === b.id)).sort((a, b) => d(a) - d(b))[0]; return R.geefKapklus(s, b, vrij('bijl').id); }
  const w = s.wrak.filter(w => !w.weg && gezien(s, e, w.x, w.z) && !s.mensen.some(o => o.taak?.wrak === w.id)).sort((a, b) => d(a) - d(b))[0]; if (w) return R.geefWrakklus(s, w, m.id);
}
let volgende = 5, klaar = false, af = false; const door = { mens: 0, dier: 0, spook: 0, klem: 0, tikken: 0 }, stil = {}, waar = {};
while (t < 7200 && !klaar) {
  if (t >= volgende) { volgende = t + 6; if (opdracht()) opdrachten++; }
  for (const v of R.stap(s, e, dt)) { if (v.t === 'klaar') log('klaar  ' + v.type); if (['aangespoeld', 'opgegraven', 'kruis', 'geholpen', 'feest', 'feestKlaar'].includes(v.t)) log(v.t.toUpperCase() + ' ' + (v.soort || JSON.stringify(v.pak || ''))); if (v.t === 'verbeterd') log('AF: ' + v.type + ' stap ' + v.niveau); if (v.t === 'lading') { v.eerst = !globalThis.ladingen; globalThis.ladingen = (globalThis.ladingen || 0) + v.n; if (v.eerst) log('eerste klei thuis'); } if (v.t === 'gemaakt') log('gemaakt ' + v.wat + ' voor ' + v.voor); if (v.t === 'geleerd') log('Sam leert ' + v.soort); if (v.t === 'gevonden') log('GEVONDEN ' + v.wat + ' (' + Math.round(deelGezien(s, e) * 100) + '% gezien)'); if (['overval', 'gestolen', 'verjaagd', 'torenschot', 'erbij', 'gewond', 'geboren'].includes(v.t)) log(v.t.toUpperCase() + ' ' + (v.id || '') + ' ' + JSON.stringify(v.buit || '')); if (v.t === 'nacht') log('--- dag ' + v.dag + ', in bed: ' + s.mensen.filter(m => m.slaap).length); }
  // loopt er iemand ergens doorheen, of zit er iemand klem?
  door.tikken++; for (const m of s.mensen) { if (!m.binnen && inIets(m.x, m.z, 0, m)) { door.mens++; const k = m.id + ' ' + (m.taak?.soort || '-') + ' ' + (m.taak?.fase || ''); waar[k] = (waar[k] || 0) + 1; } if (m.spook > 0) door.spook++; const q = (stil[m.id] ||= { x: m.x, z: m.z, t: 0 }); if (Math.hypot(q.x - m.x, q.z - m.z) > 0.6 || !['loopt', 'draagt', 'waadt'].includes(m.actie)) stil[m.id] = { x: m.x, z: m.z, t: 0 }; else if ((q.t += dt) > 8) { door.klem++; q.t = 0; console.log('  KLEM', m.id, JSON.stringify(m.taak), m.x.toFixed(1), m.z.toFixed(1)); } }
  for (const d of s.dieren) if (!d.dood && !d.tam && inIets(d.x, d.z, 0)) door.dier++;
  if (s.mensen.some(m => m.honger || m.dorst)) nood += dt; t += dt;
  klaar = t > 5400; if (!af && !lijst.length && s.gebouwen.every(g => g.klaar)) { af = true; log('DORP EN BOOT AF'); }
}
log(klaar ? 'DORP KLAAR' : 'NIET AF, over: ' + lijst.join(',')); console.log('tekort', Math.round(nood / t * 100) + '% van de tijd;', opdrachten, 'opdrachten; steen op eiland over:', e.rotsen.length * R.STEEN_PER_ROTS - Object.values(s.gemijnd).reduce((a, b) => a + b, 0));
const pct = (a, b) => (a / b * 100).toFixed(2) + '%'; console.log('ergens doorheen: mensen', pct(door.mens, door.tikken * 8), 'herten', pct(door.dier, door.tikken * 9), '| even los van kleine dingen', pct(door.spook, door.tikken * 8), '| klem:', door.klem, waar);

console.log('klei gebracht:', globalThis.ladingen || 0);
