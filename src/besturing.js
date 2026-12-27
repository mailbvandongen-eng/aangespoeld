// Controls in the spirit of Warcraft II, rebuilt for a phone and a GameSir controller.
// Tap a person → selected + ring menu (Chop, Mine, Fish, Build, Move). With people selected, tap a target → the obvious job
// (tree = chop, rock = mine, water = fish, driftwood/crate = carry, ground = walk). Tap empty ground with nobody selected → Build here.
// Long press and drag → select a group. Idle button → next person with nothing to do.
// GameSir: left stick cursor, right stick camera, LT/RT zoom, A act, B back, X ring menu, Y build, LB/RB previous/next person, D-pad menus.
import { THREE } from './wereld.js';
import { GEBOUWEN, persoon, geefKapklus, geefMijnklus, geefVisklus, geefWrakklus, geefHaalklus, geefBouwklus, geefRoosterklus, geefZaagklus, geefWaterklus, geefErtsklus, geefVerkenklus, geefJaagklus, geefZaadklus, geefSchatklus, geefStrandklus, geefKruisklus, geefFeest, geefAkkerklus, geefTemklus, geefHerderklus, geefPostklus, vrijHok, geefVaarklus, geefBezoekklus, geefVerjaagklus, maakGereedschap, magMaken, heeftKlaar, GEREEDSCHAP, stuur, bouw, magBouwen, kanBetalen, STEEN_PER_ROTS } from './regels.js';

import { eilandVan, eilandBij } from './terrein.js';
import { zeeRichting, bootMax } from './zee.js';
import { niveau, postOp, dorpshuis } from './posten.js';
import { kampVan, kiesLanding, lichtkogel, gebruik, terugtrekken, geefGeschenk, vaarWeg, HULP, krachtVan, ploeg as landPloeg } from './landen.js';
import { STRAND, plekStrand } from './aanspoelen.js';
import { KAMPEN } from './kampen.js';
import { plekken } from './archipel.js';
import { kaartHtml } from './zeekaart.js';
import { gezien, kaart } from './verkennen.js';
const $ = (id) => document.getElementById(id);
const ICON = {
  loop: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>',
  verken: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>', // Lucide compass
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', vink: '<path d="M20 6 9 17l-5-5"/>', slot: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  huis: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', geschenk: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  rook: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>', hoorn: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>', vuurpijl: '<path d="M12 2v5"/><path d="m4.9 4.9 3.5 3.5"/><path d="M2 12h5"/><path d="m19.1 4.9-3.5 3.5"/><path d="M22 12h-5"/><path d="m4.9 19.1 3.5-3.5"/><path d="M12 22v-5"/><path d="m19.1 19.1-3.5-3.5"/><circle cx="12" cy="12" r="1.6"/>', terug: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', // Lucide house, gift, cloud, megaphone, loader, undo-2
  slaap: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>', // Lucide bed: wie ligt er niks te doen?
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24">${ICON[n]}</svg>`;

const opLanding = (s) => s.landing && ['voor', 'land'].includes(s.landing.fase);
export class Besturing {
  constructor(api) {
    this.a = api; this.w = api.w; this.e = api.eiland;
    this.gekozen = [];          // ids
    this.wacht = null;          // 'kap' | 'mijn' | 'vis' | 'loop' : next tap picks the target
    this.plaats = null;         // { type, x, z, ghost }
    this.focus = -1;            // gamepad focus in the open menu
    this.cursor = null;         // gamepad cursor on the ground
    this.maakDom(); this.koppel();
  }
  // na het opnieuw opbouwen van de wereld (nieuw spel, intro)
  herstart() { this.w.tik = (x, z, px, py) => this.tik(x, z, px, py); this.w.vak = (a, b, k) => this.vak(a, b, k); this.w.elkeFrame.add(this.frameFn); this.stopPlaats(); this.wacht = null; this.gekozen = []; this.sluitMenus(); if (this.cursor) { this.w.groep.add(this.cursor.obj); } }
  get spel() { return this.a.spel(); }
  // ---------- DOM ----------
  maakDom() {
    const d = document.createElement('div'); d.id = 'besturing';
    d.innerHTML = `<div id="ring" class="verborgen"></div>
      <div id="grondMenu" class="verborgen"><button data-g="bouw"><img alt=""><span>Build</span></button></div>
      <div id="plaatsKnoppen" class="verborgen"><button id="plaatsNee" class="rond groot">${ic('x')}</button><button id="plaatsJa" class="rond groot ja">${ic('vink')}</button></div>
      <button id="nietsKnop" class="rond" aria-label="Idle">${ic('slaap')}<b>0</b></button>
      <div id="landBalk" class="verborgen"></div><div id="oogMeter" class="verborgen"><svg viewBox="0 0 24 24"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg><i></i></div>
      <div id="vak" class="verborgen"></div><div id="tip" class="verborgen"></div>`;
    document.body.appendChild(d);
  }
  koppel() {
    this.w.tik = (x, z, px, py) => this.tik(x, z, px, py);
    this.w.vak = (van, naar, klaar) => this.vak(van, naar, klaar);
    $('plaatsJa').addEventListener('click', () => this.bevestigPlaats());
    $('plaatsNee').addEventListener('click', () => this.stopPlaats());
    $('nietsKnop').addEventListener('click', () => this.volgende(1, true));
    { const gb = $('grondMenu').querySelector('button'); gb.addEventListener('pointerdown', () => { this.grondDruk = true; }); gb.addEventListener('click', () => { if (!this.grondDruk) return; this.grondDruk = false; this.bouwMenu(this.grondPlek); }); }
    this.frameFn = (dt) => this.frame(dt); this.w.elkeFrame.add(this.frameFn);
  }
  // ---------- selecting ----------
  kies(ids, { stil = false, menu = true } = {}) {
    this.gekozen = ids.slice(); this.werk = Object.fromEntries(ids.map(id => [id, this.spel.mensen.find(m => m.id === id)?.taak?.soort || null])); this.wacht = null; this.sluitMenus();
    this.a.toonGekozen(this.gekozen);
    if (!ids.length) return;
    if (!stil) { this.a.zeg(ids[0], 'kies'); this.a.klik('kies'); }
    if (menu) this.openRing();
  }
  wis() { this.kies([], { stil: true }); }
  // ---------- tapping ----------
  tik(x, z, px, py) {
    this.a.geluidStart(); if (this.spel.landing) { this.landTik(x, z); return; }
    if (this.plaats) { this.zetPlaats(x, z); return; }
    const s = this.spel;
    // a person?
    const m = px !== undefined ? this.persoonOpScherm(px, py) : this.persoonBij(x, z, 1.3);
    if (m) {
      if (this.gekozen.length === 1 && this.gekozen[0] === m.id && !this.wacht) { if ($('ring').classList.contains('verborgen')) this.openRing(); else this.sluitMenus(); return; }
      this.kies([m.id]); return;
    }
    const ding = px !== undefined && this.wacht !== 'loop' ? this.a.raak(px, py) : null, doel = (ding && this.doelVan(ding)) || this.doelBij(x, z);
    if ((doel?.soort === 'werkbank' || doel?.soort === 'smidse') && !this.wacht) { this.werkbankMenu(doel.g); return; }
    if (doel?.soort === 'boot' && !this.wacht) { if (s.boot.plaats !== 'thuis' && doel.dok) this.roepBoot(); else this.bootRing(); return; }
    if (doel?.soort === 'groei' && !this.wacht) { if (doel.g.verbouw !== undefined) { this.voerUit('bouw', { soort: 'bouw', g: doel.g }, x, z, { vrijwilliger: !this.gekozen.length }); return; } this.sluitMenus(); this.a.klik('open'); this.a.groeiMenu(doel.g); this.focus = -1; return; }
    if (doel?.soort === 'kuil' && !this.wacht) { if (doel.g) { this.voerUit('bouw', { soort: 'bouw', g: doel.g }, x, z, { vrijwilliger: !this.gekozen.length }); return; } const fout = this.slotVoor('post', doel.b); if (fout) { this.a.klik('fout'); this.tip(fout.tekst); } else if (!kanBetalen(s, GEBOUWEN.post.kosten)) { this.a.klik('fout'); this.a.tekort(GEBOUWEN.post.kosten); } else this.startPlaats('post', doel.b); return; }
    if (doel?.soort === 'strand' && !this.wacht) { this.strandRing(doel.v); return; }
    if (doel?.soort === 'vuur' && !this.wacht && s.voorraad.rum > 0 && !s.feest) { this.vuurRing(doel); return; }
    if (doel?.soort === 'dier' && !this.wacht && doel.d.soort === 'hert' && vrijHok(s)) { this.dierRing(doel.d); return; } // jagen of temmen
    if (this.wacht) { this.voerUit(this.wacht, doel, x, z); return; }
    if (this.gekozen.length) { this.voerUit(null, doel, x, z); return; }
    // nobody selected: tap a target → the closest idle person goes; tap the ground → Build here
    if (doel && doel.soort !== 'grond' && doel.soort !== 'water') { this.voerUit(null, doel, x, z, { vrijwilliger: true }); return; }
    if (doel?.soort === 'grond') this.openGrondMenu(x, z); else this.sluitMenus();
  }
  // op het scherm: het lichaam (voeten tot hoofd) dichtst bij de vinger, binnen 36 px
  persoonOpScherm(px, py) {
    let best = null, bd = 36;
    for (const m of this.spel.mensen) {
      const y = this.e.hoogte(m.x, m.z), voet = this.w.naarScherm(m.x, y, m.z), hoofd = this.w.naarScherm(m.x, y + 1.6, m.z);
      const vx = hoofd.x - voet.x, vy = hoofd.y - voet.y, l2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((px - voet.x) * vx + (py - voet.y) * vy) / l2));
      const d = Math.hypot(px - (voet.x + vx * t), py - (voet.y + vy * t)); if (d < bd) { bd = d; best = m; }
    }
    return best;
  }
  persoonBij(x, z, r) { let best = null, bd = r; for (const m of this.spel.mensen) { const d = Math.hypot(m.x - x, m.z - z); if (d < bd) { bd = d; best = m; } } return best; }
  // van een aangeraakt ding (boom, rots, gebouw) naar een doel
  doelVan(d) {
    const s = this.spel; if (d.soort && !s.gekapt.includes(d.id)) return { soort: 'boom', b: d };
    if (/^r/.test(d.id) && !d.type) return (s.gemijnd[d.id] || 0) < STEEN_PER_ROTS ? { soort: 'rots', r: d } : null;
    if (d.type) return !d.klaar ? { soort: 'bouw', g: d } : d.type === 'kampvuur' ? { soort: 'vuur', g: d } : ['werkbank', 'zagerij', 'smidse', 'akker', 'hok', 'post'].includes(d.type) ? { soort: d.type, g: d } : ['dorpshuis', 'toren'].includes(d.type) ? { soort: 'groei', g: d } : d.type === 'werf' && s.boot?.fase === 'ligt' ? { soort: 'boot', dok: true } : null;
    return null;
  }
  doelBij(x, z) {
    const s = this.spel, e = this.e, v = kaart(e).vondsten;
    if (s.strand?.fase === 'ligt' && Math.hypot(s.strand.x - x, s.strand.z - z) < 1.7) return { soort: 'strand', v: s.strand };
    if (s.kruis && Math.hypot(s.kruis.x - x, s.kruis.z - z) < 1.6) return { soort: 'kruis' };
    if (s.boot?.fase === 'ligt' && Math.hypot(s.boot.x - x, s.boot.z - z) < 3.8) return { soort: 'boot' };
    for (const r of s.stam.over?.rovers || []) if (r.fase !== 'weg' && Math.hypot(r.x - x, r.z - z) < 1.8) return { soort: 'rover', r };
    if (!gezien(s, e, x, z)) return { soort: 'mist', x, z };
    { const p = plekken(e); if (!s.schat && Math.hypot(p.schat.x - x, p.schat.z - z) < 1.8) return { soort: 'schat' }; }
    for (const [id, d] of Object.entries(kaart(e).dorpen)) if (Math.hypot(d.x - x, d.z - z) < 11) return { soort: 'dorp', id };
    for (const d of s.dieren) if (!d.dood && Math.hypot(d.x - x, d.z - z) < 1.7) { const g = d.tam && s.gebouwen.find(g => g.id === d.tam); return g ? { soort: 'hok', g } : { soort: 'dier', d }; }
    if (Math.hypot(v.sporen.x - x, v.sporen.z - z) < 4.5) return { soort: 'sporen' };
    if (Math.hypot(v.bron.x - x, v.bron.z - z) < 2.8) return { soort: 'bron' };
    if (Math.hypot(v.mijn.x - x, v.mijn.z - z) < 5.6) return { soort: 'grot' };
    for (const b of Object.values(kaart(e).bronnen)) if (Math.hypot(b.x - x, b.z - z) < 2.6) { const g = postOp(s, b.id); return g?.klaar ? { soort: 'post', g } : { soort: 'kuil', b, g }; }
    for (const g of s.gebouwen) if (!g.klaar && Math.hypot(g.x - x, g.z - z) < g.straal + 0.5) return { soort: 'bouw', g };
    const boomVer = e.planten.bomen.reduce((m, b) => Math.min(m, s.gekapt.includes(b.id) ? 99 : Math.hypot(b.x - x, b.z - z)), 99); // een boom vlak bij het vuur gaat voor als je dichter bij de boom bent
    for (const g of s.gebouwen) if (g.klaar && g.type === 'kampvuur' && Math.hypot(g.x - x, g.z - z) < Math.min(2.2, boomVer)) return { soort: 'vuur', g }; // vis roosteren
    for (const g of s.gebouwen) if (g.klaar && (g.type === 'werkbank' || g.type === 'zagerij' || g.type === 'smidse') && Math.hypot(g.x - x, g.z - z) < g.straal + (g.type === 'werkbank' ? 0.4 : 0)) return { soort: g.type, g };
    for (const g of s.gebouwen) if (g.klaar && (g.type === 'akker' || g.type === 'hok') && Math.abs(g.x - x) < (g.type === 'hok' ? 4.8 : 3) && Math.abs(g.z - z) < (g.type === 'hok' ? 3.3 : 2.5)) return { soort: g.type, g };
    for (const g of s.gebouwen) if (g.klaar && ['dorpshuis', 'toren', 'post'].includes(g.type) && Math.hypot(g.x - x, g.z - z) < g.straal * 0.85) return { soort: g.type === 'post' ? 'post' : 'groei', g };
    for (const k of s.kisten) if (!k.open && Math.hypot(k.x - x, k.z - z) < 1.8) return { soort: 'kist', k };
    for (const w of s.wrak) if (!w.weg && Math.hypot(w.x - x, w.z - z) < 1.4) return { soort: 'wrak', w };
    for (const r of e.rotsen) if ((s.gemijnd[r.id] || 0) < STEEN_PER_ROTS && Math.hypot(r.x - x, r.z - z) < 2.2) return { soort: 'rots', r };
    let boom = null, bd = 1.7; for (const b of e.planten.bomen) { if (s.gekapt.includes(b.id)) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; boom = b; } }
    if (boom) return { soort: 'boom', b: boom };
    if (!e.land(x, z)) return { soort: 'water', x, z };
    return { soort: 'grond', x, z };
  }
  dichtsteBij(lijst, x, z, max = 25) { let b = null, bd = max; for (const o of lijst) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; b = o; } } return b; }
  // Do something: soort = chosen from the ring menu (or null = whatever fits the target)
  voerUit(soort, doel, x, z, { vrijwilliger = false } = {}) {
    const s = this.spel, wie = vrijwilliger ? [null] : this.gekozen.slice();
    if (!soort) soort = { boom: 'kap', rots: 'mijn', water: 'vis', wrak: 'wrak', kist: 'haal', bouw: 'bouw', grond: 'loop', vuur: 'rooster', zagerij: 'zaag', mist: 'verken', bron: 'water', grot: 'erts', dier: 'jaag', sporen: 'zaad', schat: 'schat', kruis: 'kruis', akker: 'akker', hok: 'herder', post: 'post', groei: 'loop', dorp: 'bezoek', rover: 'verjaag' }[doel.soort];
    if (soort === 'mijn' && doel.soort === 'grot') soort = 'erts';
    // chosen 'chop' but tapped next to a tree: the nearest tree there
    if (soort === 'kap' && doel.soort !== 'boom') { const b = this.dichtsteBij(this.e.planten.bomen.filter(b => !s.gekapt.includes(b.id) && gezien(s, this.e, b.x, b.z)), x, z, 8); if (b) doel = { soort: 'boom', b }; }
    if (soort === 'mijn' && doel.soort !== 'rots') { const r = this.dichtsteBij(this.e.rotsen.filter(r => gezien(s, this.e, r.x, r.z) && (s.gemijnd[r.id] || 0) < STEEN_PER_ROTS), x, z, 12); if (r) doel = { soort: 'rots', r }; }
    let gelukt = 0, fout = null; const bomenBezet = new Set();
    for (const [i, id] of wie.entries()) {
      let r;
      if (soort === 'kap' && doel.soort === 'boom') {
        // a group spreads over the trees around the target
        const bomen = this.e.planten.bomen.filter(b => !s.gekapt.includes(b.id) && gezien(s, this.e, b.x, b.z) && !bomenBezet.has(b.id) && !s.mensen.some(m => m.taak?.boom === b.id)).sort((a, b) => Math.hypot(a.x - doel.b.x, a.z - doel.b.z) - Math.hypot(b.x - doel.b.x, b.z - doel.b.z));
        const b = i === 0 && !bomenBezet.has(doel.b.id) ? doel.b : bomen[0]; if (!b) break; bomenBezet.add(b.id); r = geefKapklus(s, b, id);
      }
      else if (soort === 'mijn' && doel.soort === 'rots') r = geefMijnklus(s, doel.r, id);
      else if (soort === 'vis') r = geefVisklus(s, this.e, x, z, id);
      else if (soort === 'wrak' && doel.soort === 'wrak') r = geefWrakklus(s, doel.w, id);
      else if (soort === 'haal' && doel.soort === 'kist') r = geefHaalklus(s, doel.k, id);
      else if (soort === 'bouw' && doel.soort === 'bouw') r = geefBouwklus(s, doel.g, id);
      else if (soort === 'rooster') r = geefRoosterklus(s, id);
      else if (soort === 'verken') r = geefVerkenklus(s, this.e, x, z, id);
      else if (soort === 'water') r = geefWaterklus(s, this.e, id);
      else if (soort === 'erts') r = geefErtsklus(s, this.e, id);
      else if (soort === 'jaag') r = geefJaagklus(s, doel.d, id);
      else if (soort === 'bezoek') r = geefBezoekklus(s, this.e, doel.id, id);
      else if (soort === 'verjaag') r = geefVerjaagklus(s, doel.r, id);
      else if (soort === 'zaad') r = geefZaadklus(s, this.e, id);
      else if (soort === 'kruis') r = geefKruisklus(s, id);
      else if (soort === 'schat') r = geefSchatklus(s, this.e, id);
      else if (soort === 'akker') r = geefAkkerklus(s, doel.g, id);
      else if (soort === 'herder') r = geefHerderklus(s, doel.g, id);
      else if (soort === 'post') r = geefPostklus(s, this.e, doel.g, id);
      else if (soort === 'tem') r = geefTemklus(s, doel.d, id);
      else if (soort === 'zaag') r = geefZaagklus(s, doel.g, id);
      else if (soort === 'loop' || soort === 'kap' || soort === 'mijn') { if (!this.e.land(x, z)) { r = { fout: 'plek' }; } else { stuur(s, id, x, z, i); r = { persoon: s.mensen.find(m => m.id === id) }; } }
      else r = { fout: 'plek' };
      if (r?.persoon) gelukt++; else fout = r?.fout;
    }
    this.wacht = null; this.sluitMenus();
    if (gelukt) { const plaatje = { kap: 'bijl', mijn: 'houweel', vis: 'vis', wrak: 'hout', haal: 'kistje', bouw: 'hamer', rooster: 'g_kampvuur', verken: 'kompas', water: 'water', erts: 'ijzer', jaag: 'speer', zaag: 'planken', akker: 'akker', herder: 'tem', tem: 'tem', post: 'g_post', schat: 'schatkruis', kruis: 'schatkruis', zaad: 'oogst', bezoek: 'v_' + doel.id, verjaag: 'alarm' }[soort]; for (const id of wie[0] ? wie : [s.mensen.slice().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).find(m => m.taak && m.taak.klok === 0)?.id]) if (id && plaatje) this.a.wolk(id, plaatje); // even laten zien wie wat gaat doen
 this.a.zeg(wie[0] || s.mensen.find(m => m.taak)?.id, 'opdracht'); this.a.klik('bevestig'); this.a.bevestig(doel.b?.x ?? doel.r?.x ?? x, doel.b?.z ?? doel.r?.z ?? z); if (vrijwilliger) this.a.toonGekozen([]); else this.wis(); } // na een opdracht niet meer geselecteerd (Bob 21-12)
    else if (wie[0] && s.mensen.some(m => wie.includes(m.id) && eilandBij(m) !== eilandVan(x, z)) || (!wie[0] && !s.mensen.some(m => eilandBij(m) === eilandVan(x, z)))) { this.a.klik('fout'); this.tip(s.boot ? 'Sail there first' : 'You need a boat'); }
    else { this.a.klik('fout'); if (fout === 'bijl' || fout === 'houweel') this.tip(fout === 'bijl' ? 'Needs an axe' : 'Needs a pickaxe'); if (fout === 'vis') this.tip('Nothing to roast'); if (fout === 'leeg') this.tip('Nothing left here'); if (fout === 'kamp') this.tip('The Wreckers are here'); if (fout === 'eten') this.tip('Not enough food'); if (fout === 'alles') this.tip('Everything explored'); }
  }
  // ---------- ring menu around the selected person ----------
  openRing() {
    this.ringDier = null; const ring = $('ring'), s = this.spel, ms = this.gekozen.map(id => s.mensen.find(m => m.id === id));
    const bijl = ms.some(m => m.bijl), houweel = ms.some(m => m.houweel);
    const knoppen = [['kap', 'Chop', 'bijl', !bijl], ['mijn', 'Mine', 'houweel', !houweel], ['vis', 'Fish', 'vis', false], ['bouw', 'Build', 'hamer', false], ['loop', 'Move', null, false], ['verken', 'Explore', null, false]];
    ring.innerHTML = knoppen.map(([k, naam, beeld, dicht], i) => `<button data-k="${k}" class="${dicht ? 'dicht' : ''}" style="--i:${i};--n:${knoppen.length}">${beeld ? `<img src="${this.a.BEELD[beeld]}" alt="">` : ic(k)}${dicht ? `<i class="slot">${ic('slot')}</i>` : ''}<span>${naam}</span></button>`).join('');
    ring.querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', () => { b.dataset.druk = '1'; }); b.addEventListener('click', (ev) => { ev.stopPropagation(); if (!b.dataset.druk) return; /* de klik van de tik waarmee het menu openging: vinger kwam niet op deze knop neer */ delete b.dataset.druk; this.ringKnop(b.dataset.k, b.classList.contains('dicht')); }); });
    ring.classList.remove('verborgen'); this.focus = -1; this.a.klik('open');
  }
  // de boot aangetikt: de zeekaart. Tik mensen aan of uit, en tik op een eiland. De gekozen mensen gaan mee, anders de kapitein en wie het dichtst bij is
  bootRing(kijken = false) {
    const s = this.spel, b = s.boot; if (!b) return; const hier = b.fase === 'ligt' ? s.mensen.filter(m => eilandBij(m) === b.plaats && !m.vaart && m.taak?.soort !== 'evac') : [], max = bootMax(s); $('grondMenu').classList.add('verborgen'); $('ring').classList.add('verborgen');
    let ploeg = this.gekozen.filter(id => hier.some(m => m.id === id)).slice(0, max);
    if (!ploeg.length) ploeg = b.plaats === 'thuis' ? hier.filter(m => !persoon(m.id).kind).sort((p, q) => (p.id === 'henk' ? -99 : Math.hypot(p.x - b.x, p.z - b.z) + (p.taak ? 60 : 0)) - (q.id === 'henk' ? -99 : Math.hypot(q.x - b.x, q.z - b.z) + (q.taak ? 60 : 0))).slice(0, 3).map(m => m.id) : hier.filter(m => m.taak?.soort !== 'post').slice(0, max).map(m => m.id); // wie op de buitenpost werkt blijft daar
    const teken = () => {
      this.a.openBlad(kaartHtml(s, this.e, this.a.BEELD, ploeg, hier, max)); this.focus = -1;
      document.querySelectorAll('.ploeg button').forEach(k => k.addEventListener('click', () => { const id = k.dataset.mens; if (ploeg.includes(id)) ploeg = ploeg.filter(i => i !== id); else if (ploeg.length < max) ploeg.push(id); else { this.a.klik('fout'); return; } this.a.klik('klik'); teken(); }));
      document.querySelectorAll('#zeekaart .wolk').forEach(k => k.addEventListener('click', () => { this.a.klik('fout'); this.tip('A taller watchtower sees further'); }));
      document.querySelectorAll('#zeekaart .eiland').forEach(k => k.addEventListener('click', () => {
        const id = k.dataset.k; if (b.fase !== 'ligt' || kijken === 'dicht') { this.a.klik('fout'); return; } if (id === b.plaats) { this.sluitMenus(); return; }
        if (kampVan(s, id) === 'west' && !ploeg.length) { this.a.klik('fout'); this.tip('Take somebody along'); return; }
        const r = geefVaarklus(s, this.e, id, ploeg); this.sluitMenus(); if (r.ploeg) { this.a.zeg(r.ploeg[0]?.id || 'henk', 'opdracht'); this.a.klik('bevestig'); this.wis(); } else this.a.klik('fout'); }));
    };
    teken(); this.a.klik('open');
  }
  // ---------- landen bij een kamp ----------
  landMenu() {
    const l = this.spel.landing, el = $('landBalk'); document.body.classList.toggle('landen', !!l); el.classList.toggle('verborgen', !l || !['voor', 'land'].includes(l.fase)); if (!l) { this.hulp = null; return; } this.sluitMenus(); if (this.gekozen.length) this.wis();
    if (l.fase === 'voor') {
      el.innerHTML = `<button data-l="weg" aria-label="Sail home">${ic('huis')}<i class="pad">B</i></button><button data-l="geschenk" class="breed">${ic('geschenk')}${this.a.prijs(KAMPEN[l.id].geschenk)}<i class="pad">X</i></button>`; this.tip('Tap the shore to land, or give a present', 4);
    } else if (l.fase === 'land') {
      this.hulp ||= 'kogel'; const kn = [['kogel', ic('vuurpijl'), 0], ['rook', ic('rook'), HULP.rook.kracht], ['hoorn', ic('hoorn'), HULP.hoorn.kracht], ['eten', `<img src="${this.a.BEELD.speer}" alt="">`, HULP.eten.kracht]];
      el.innerHTML = `<div class="punten">${'<i></i>'.repeat(l.kracht)}${'<i class="op"></i>'.repeat(Math.max(0, krachtVan(this.spel) - l.kracht))}</div>` + kn.map(([k, b, n]) => `<button data-l="${k}" class="${this.hulp === k ? 'aan' : ''} ${n > l.kracht ? 'dicht' : ''}" aria-label="${{ kogel: 'Flare', rook: 'Smoke', hoorn: 'Horn', eten: 'Food' }[k]}">${b}${n ? `<b>${n}</b>` : ''}</button>`).join('') + `<button data-l="terug" aria-label="Back to the boat">${ic('terug')}<i class="pad">X</i></button>`;
    }
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => this.landKnop(b.dataset.l)));
  }
  landKnop(k) {
    const s = this.spel, ev = [];
    if (k === 'weg') { if (vaarWeg(s, this.e).ok) { this.a.klik('bevestig'); this.a.volg(() => s.boot.fase === 'vaart' ? s.boot : null); } }
    else if (k === 'geschenk') { const r = geefGeschenk(s, this.e, ev); if (r.fout) { this.a.klik('fout'); this.a.zeg('henk', 'meer'); this.a.tekort(KAMPEN[s.landing.id].geschenk); } else { this.a.klik('bevestig'); ev.forEach(this.a.verwerk); } }
    else if (k === 'terug') { terugtrekken(s, ev); this.a.klik('dicht'); }
    else { if (HULP[k] && s.landing.kracht < HULP[k].kracht) { this.a.klik('fout'); return; } this.hulp = k; this.a.klik('kies'); }
    this.landMenu();
  }
  landTik(x, z) {
    const s = this.spel, l = s.landing;
    if (l.fase === 'voor') { const r = kiesLanding(s, this.e, x, z); if (r.fout) { this.a.klik('fout'); return; } this.a.klik('bevestig'); this.a.bevestig(r.x, r.z); this.a.volg(() => s.landing?.fase === 'varen' ? s.boot : null); this.landMenu(); return; }
    if (l.fase !== 'land') return; const h = this.hulp || 'kogel', ev = [], r = h === 'kogel' ? lichtkogel(s, this.e, x, z) : gebruik(s, this.e, h, x, z, ev);
    if (r.fout) { this.a.klik('fout'); if (r.fout === 'ver') this.tip('Too far away'); if (r.fout === 'geld') this.a.tekort({ eten: HULP.eten.eten }); return; }
    if (h === 'kogel') { this.a.speel('zoef', 0.4); this.a.bevestig(x, z); if (!this.a.sleept()) this.a.volg(() => { const p = s.landing?.fase === 'land' && landPloeg(s); if (!p?.length) return null; const mx = p.reduce((t, m) => t + m.x, 0) / p.length, mz = p.reduce((t, m) => t + m.z, 0) / p.length; return { x: mx * 0.6 + s.landing.doel.x * 0.4, z: mz * 0.6 + s.landing.doel.z * 0.4 }; }); }
    else { this.hulp = 'kogel'; ev.forEach(this.a.verwerk); this.landMenu(); }
  }
  // de steiger aangetikt terwijl de boot weg is: roep hem terug
  roepBoot() { const r = geefVaarklus(this.spel, this.e, 'thuis', []); if (r.fout) this.a.klik('fout'); else { this.a.klik('bevestig'); this.a.zeg('henk', 'opdracht'); } this.wis(); }
  // iets aangespoeld aangetikt: wat doen we ermee?
  keuzeRing(bij, knoppen, doe) {
    $('grondMenu').classList.add('verborgen'); this.a.sluitBlad(); this.ringDier = bij; const ring = $('ring');
    ring.innerHTML = knoppen.map(([k, naam, b], i) => `<button data-k="${k}" style="--i:${i};--n:${Math.max(2, knoppen.length)}"><img src="${this.a.BEELD[b]}" alt=""><span>${naam}</span></button>`).join('');
    ring.querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', () => { b.dataset.druk = '1'; }); b.addEventListener('click', (ev) => { ev.stopPropagation(); if (!b.dataset.druk) return; delete b.dataset.druk; doe(b.dataset.k); }); });
    ring.classList.remove('verborgen'); this.focus = -1; this.a.klik('open');
  }
  strandRing(v) {
    const T = { feest: ['Party', 'rum'], bewaar: ['Keep', 'kistje'], lees: ['Read', 's_fles'], help: ['Help', 's_schildpad'], kook: ['Cook', 'speer'], vang: ['Fish', 'vis'], open: ['Open', 'g_kist'] };
    this.keuzeRing({ x: v.x, z: v.z }, STRAND[v.soort].keuzes.map(k => [k, ...T[k]]), (k) => { const wie = this.gekozen[0] || null, r = geefStrandklus(this.spel, k, wie); this.sluitMenus(); if (r.persoon) { this.a.zeg(r.persoon.id, 'opdracht'); this.a.klik('bevestig'); this.a.wolk(r.persoon.id, 's_' + v.soort); this.wis(); } else { this.a.klik('fout'); if (r.fout === 'geenvuur') this.tip('First build a campfire'); } });
  }
  // rum in voorraad en het vuur aangetikt: roosteren of feest?
  vuurRing(doel) { this.keuzeRing({ x: doel.g.x, z: doel.g.z }, [['rooster', 'Roast', 'vis'], ['feest', 'Party', 'rum']], (k) => { if (k === 'rooster') { this.voerUit('rooster', doel, doel.g.x, doel.g.z, { vrijwilliger: !this.gekozen.length }); return; } const ev = [], r = geefFeest(this.spel, ev); this.sluitMenus(); if (r.ok) { this.wis(); ev.forEach(this.a.verwerk); } else this.a.klik('fout'); }); }
  // een hert aangetikt en er is plek in een hok: jagen of temmen?
  dierRing(d) {
    const wie = this.gekozen.length > 0; $('grondMenu').classList.add('verborgen'); this.a.sluitBlad(); this.ringDier = d; const ring = $('ring');
    ring.innerHTML = [['tem', 'Tame', 'tem'], ['jaag', 'Hunt', 'speer']].map(([k, naam, b], i) => `<button data-k="${k}" style="--i:${i};--n:2"><img src="${this.a.BEELD[b]}" alt=""><span>${naam}</span></button>`).join('');
    ring.querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', () => { b.dataset.druk = '1'; }); b.addEventListener('click', (ev) => { ev.stopPropagation(); if (!b.dataset.druk) return; delete b.dataset.druk; this.voerUit(b.dataset.k, { soort: 'dier', d }, d.x, d.z, { vrijwilliger: !wie }); }); });
    ring.classList.remove('verborgen'); this.focus = -1; this.a.klik('open');
  }
  ringKnop(k, dicht) {
    if (dicht) { this.a.klik('fout'); this.tip(k === 'kap' ? 'Needs an axe' : 'Needs a pickaxe'); return; }
    this.a.klik('klik');
    const m = this.spel.mensen.find(p => p.id === this.gekozen[0]);
    if (k === 'bouw') { this.bouwMenu({ x: m.x + Math.sin(m.kijk || 0) * 3, z: m.z + Math.cos(m.kijk || 0) * 3 }); return; }
    if (k === 'vis') { // straight to the nearest shore
      $('ring').classList.add('verborgen'); this.voerUit('vis', { soort: 'water' }, m.x, m.z); return;
    }
    if (k === 'verken') { this.voerUit('verken', { soort: 'mist' }, m.x, m.z); return; }
    this.wacht = k; $('ring').classList.add('verborgen');
    this.tip({ kap: 'Tap a tree', mijn: 'Tap a rock', loop: 'Tap where to go' }[k], 2.2);
  }
  // ---------- Build here ----------
  openGrondMenu(x, z) {
    this.sluitMenus(); this.grondPlek = { x, z };
    const g = $('grondMenu'); g.querySelector('img').src = this.a.BEELD.hamer; g.classList.remove('verborgen'); this.grondDruk = false; this.grondMenuPos = { x, z }; this.a.klik('open'); this.focus = -1;
    this.a.bevestig(x, z);
  }
  bouwMenu(plek) {
    this.sluitMenus(); this.bouwPlek = plek;
    const s = this.spel;
    const kaartjes = Object.entries(GEBOUWEN).map(([type, d]) => {
      const kan = kanBetalen(s, d.kosten), slot = this.slotVoor(type, plek);
      return `<button class="kaartje ${kan && !slot ? '' : 'dicht'}" data-type="${type}"><img class="beeld" src="${this.a.BEELD['g_' + type]}" alt=""><span class="naam">${d.naam}</span>${this.a.prijs(d.kosten)}${slot?.beeld ? `<span class="eerst">${ic('slot')}<img src="${this.a.BEELD[slot.beeld]}" alt="${slot.tekst}"></span>` : ''}</button>`;
    }).join('');
    this.a.openBlad(`<div class="raster">${kaartjes}</div>`);
    document.querySelectorAll('#bladInhoud .kaartje').forEach(el => el.addEventListener('click', () => {
      const type = el.dataset.type, d = GEBOUWEN[type];
      const slot = this.slotVoor(type, plek); if (slot) { this.a.klik('fout'); if (slot.tekst) this.tip(slot.tekst); return; }
      if (!kanBetalen(s, d.kosten)) { this.a.klik('fout'); this.a.zeg(this.gekozen[0] || s.mensen[0].id, 'meer'); this.a.tekort(d.kosten); return; }
      this.a.sluitBlad(); this.startPlaats(type, plek);
    }));
    this.focus = -1;
  }
  // wat moet er eerst gebeuren voor dit gebouw kan? { beeld, tekst } of null
  slotVoor(type, plek) {
    const s = this.spel, d = GEBOUWEN[type], hier = eilandVan(plek.x, plek.z);
    if (type === 'kampvuur' && s.gebouwen.some(g => g.type === 'kampvuur' && eilandBij(g) === hier)) return {};
    if ((type === 'werf' || type === 'dorpshuis') && s.gebouwen.some(g => g.type === type)) return {};
    if (d.nodig && !heeftKlaar(s, d.nodig)) return { beeld: 'g_' + d.nodig, tekst: 'First build a ' + GEBOUWEN[d.nodig].naam.toLowerCase() };
    if (d.niveau > niveau(s)) return { beeld: 'dorpshuis' + d.niveau, tekst: dorpshuis(s) ? 'First a bigger town hall' : 'First build a town hall' };
    if (d.kompas && !s.kompas) return { beeld: 'kompas', tekst: 'First find a compass' };
    if (d.zaad && !s.zaad) return { beeld: 'v_sporen', tekst: 'First find seeds at the old ruins' };
    if (d.bron) { const b = kaart(this.e).bronnen[hier]; if (!b || postOp(s, hier)) return { beeld: 'klei', tekst: 'Build this next to clay, on another island' }; if (kampVan(s, hier) === 'west') return { beeld: 'kamp', tekst: 'The Wreckers are here' }; if (!gezien(s, this.e, b.x, b.z)) return { beeld: b.wat === 'eten' ? 'banaan' : b.wat, tekst: 'First look around on this island' }; }
    return null;
  }
  // ---------- the workbench: make a tool ----------
  werkbankMenu(g) {
    const s = this.spel, wie = this.gekozen[0] || null; this.sluitMenus(); this.a.klik('open');
    const kaart = Object.entries(GEREEDSCHAP).filter(([, d]) => (d.bij || 'werkbank') === g.type).map(([wat, d]) => `<button class="kaartje ${magMaken(s, wat) ? 'dicht' : ''}" data-wat="${wat}"><img class="beeld" src="${this.a.BEELD[wat]}" alt=""><span class="naam">${d.naam}</span>${this.a.prijs(d.kosten)}</button>`).join('');
    this.a.openBlad(`<div class="rij">${this.a.hoeveel(g)}</div><div class="raster">${kaart}</div>`);
    document.querySelectorAll('#bladInhoud .kaartje').forEach(el => el.addEventListener('click', () => {
      const wat = el.dataset.wat, r = maakGereedschap(s, g, wat, wie);
      if (r.fout) { this.a.klik('fout'); if (r.fout === 'geld') { this.a.zeg(s.mensen[0].id, 'meer'); this.a.tekort(GEREEDSCHAP[wat].kosten); } else this.tip(r.fout === 'genoeg' ? 'Everybody has one' : 'Needs a ' + GEREEDSCHAP[r.fout].naam.toLowerCase() + ' first'); return; }
      this.a.zeg(r.persoon?.id, 'opdracht'); this.a.klik('bevestig'); this.a.voorraadBij(); this.wis();
    }));
    this.focus = -1;
  }
  startPlaats(type, plek) {
    if (GEBOUWEN[type].bron) { // meteen op de beste plek naast de bron
      const b = kaart(this.e).bronnen[eilandVan(plek.x, plek.z)]; let best = null; for (let r = 4; r < 9 && !best; r += 0.5) for (let a = 0; a < 24 && !best; a++) { const h = Math.PI / 2 + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * 0.262, p = { x: b.x + Math.cos(h) * r, z: b.z + Math.sin(h) * r }; if (!magBouwen(this.spel, this.e, type, p.x, p.z)) best = p; } plek = best || b;
    }
    const d = GEBOUWEN[type]; const ghost = this.w.kloon(d.model);
    ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.depthWrite = false; } });
    ghost.scale.setScalar(this.a.schaalVan(type));
    const voet = new THREE.Mesh(new THREE.CircleGeometry(d.straal, 32), new THREE.MeshBasicMaterial({ color: 0x55ff77, transparent: true, opacity: 0.35, depthWrite: false })); voet.rotation.x = -Math.PI / 2; voet.renderOrder = 4;
    const g = new THREE.Group(); g.add(ghost, voet); this.w.groep.add(g);
    this.plaats = { type, ghost: g, voet, x: plek.x, z: plek.z };
    this.zetPlaats(plek.x, plek.z); $('plaatsKnoppen').classList.remove('verborgen'); this.tip('Tap to move it, then confirm', 2.5);
  }
  zetPlaats(x, z) {
    const p = this.plaats; p.x = x; p.z = z; p.ghost.position.set(x, this.e.hoogte(x, z) + 0.02, z);
    if (GEBOUWEN[p.type].kust) { const r = zeeRichting(this.e, x, z); if (r) p.ghost.rotation.y = r.h; }
    p.goed = !magBouwen(this.spel, this.e, p.type, x, z); p.voet.material.color.set(p.goed ? 0x55ff77 : 0xff5544);
  }
  bevestigPlaats() {
    const p = this.plaats; if (!p) return;
    const fout = magBouwen(this.spel, this.e, p.type, p.x, p.z);
    if (fout) { this.a.klik('fout'); if (fout === 'geld') this.a.zeg(this.spel.mensen[0].id, 'meer'); else this.tip(fout === 'bos' ? 'Trees in the way' : fout === 'kust' ? 'Build this by the sea' : fout === 'bron' ? 'Build this next to the clay' : fout === 'schuin' ? 'Too steep here' : fout === 'mist' ? 'Explore this first' : 'Not here'); return; }
    const r = bouw(this.spel, this.e, p.type, p.x, p.z, this.gekozen.length ? this.gekozen : []);
    this.stopPlaats();
    if (r.gebouw) { this.a.nieuwGebouw(r.gebouw); this.a.zeg(r.bouwers[0], 'opdracht'); this.a.klik('bevestig'); this.wis(); }
  }
  stopPlaats() { if (this.plaats) { this.w.groep.remove(this.plaats.ghost); this.plaats = null; } $('plaatsKnoppen').classList.add('verborgen'); }
  sluitMenus() { $('ring').classList.add('verborgen'); $('grondMenu').classList.add('verborgen'); this.a.sluitBlad(); this.focus = -1; }
  terug() { // B / back
    if (this.plaats) { this.stopPlaats(); return; }
    if (!$('blad').classList.contains('verborgen') || !$('ring').classList.contains('verborgen') || !$('grondMenu').classList.contains('verborgen') || this.wacht) { this.wacht = null; this.sluitMenus(); this.a.klik('dicht'); return; }
    if (this.gekozen.length) { this.wis(); this.a.klik('dicht'); }
  }
  // ---------- idle people ----------
  nietsDoen() { return this.spel.mensen.filter(m => !m.taak && !m.vaart); }
  volgende(richting = 1, alleenNiets = false) {
    if (this.spel.landing) return;
    this.w.volg = null; const s = this.spel, lijst = alleenNiets && this.nietsDoen().length ? this.nietsDoen() : s.mensen;
    const nu = lijst.findIndex(m => m.id === this.gekozen[0]); const m = lijst[(nu + richting + lijst.length) % lijst.length]; if (!m) return;
    this.kies([m.id]); this.w.zetKijk(m.x, m.z - 2, this.w.kijk.afstand);
  }
  // ---------- box select (long press + drag) ----------
  vak(van, naar, klaar) {
    const el = $('vak'); if (this.spel.landing) return;
    if (!klaar) { el.classList.remove('verborgen'); Object.assign(el.style, { left: Math.min(van.x, naar.x) + 'px', top: Math.min(van.y, naar.y) + 'px', width: Math.abs(naar.x - van.x) + 'px', height: Math.abs(naar.y - van.y) + 'px' }); return; }
    el.classList.add('verborgen');
    const x0 = Math.min(van.x, naar.x), x1 = Math.max(van.x, naar.x), y0 = Math.min(van.y, naar.y), y1 = Math.max(van.y, naar.y);
    const ids = this.spel.mensen.filter(m => { const p = this.w.naarScherm(m.x, this.e.hoogte(m.x, m.z) + 0.8, m.z); return p.x >= x0 - 12 && p.x <= x1 + 12 && p.y >= y0 - 12 && p.y <= y1 + 12; }).map(m => m.id);
    if (ids.length) this.kies(ids); else this.wis();
  }
  // ---------- tip ----------
  tip(tekst, duur = 1.6) { const t = $('tip'); t.textContent = tekst; t.classList.remove('verborgen'); clearTimeout(this.tipKlok); this.tipKlok = setTimeout(() => t.classList.add('verborgen'), duur * 1000); }
  // ---------- every frame: menus follow, idle count, gamepad ----------
  frame(dt) {
    const s = this.spel; if (!s) return;
    { const l = s.landing, o = $('oogMeter'), v = l?.fase === 'land' ? l.oog : 0; o.classList.toggle('verborgen', l?.fase !== 'land'); o.classList.toggle('rood', v > 0.45); o.querySelector('i').style.width = Math.round(v * 100) + '%'; if (l?.fase !== this.landFase) { this.landFase = l?.fase; this.landMenu(); } }
    // wie aan een (ander) werk begint is niet meer geselecteerd (Bob 27-12), ook als het vanzelf gebeurt
    if (this.gekozen.length && !this.wacht && !this.plaats && !this.openMenu()) { const over = this.gekozen.filter(id => { const m = s.mensen.find(m => m.id === id), t = m?.taak?.soort || null; if (!m) return false; if (t && t !== this.werk?.[id]) return false; if (!t && this.werk) this.werk[id] = null; return true; }); if (over.length !== this.gekozen.length) { this.gekozen = over; this.a.toonGekozen(over); } }
    const ring = $('ring');
    if (!ring.classList.contains('verborgen') && (this.ringDier || this.gekozen.length)) { const m = this.ringDier || s.mensen.find(p => p.id === this.gekozen[0]); const p = this.w.naarScherm(m.x, this.e.hoogte(m.x, m.z) + 0.9, m.z); ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px'; }
    const gm = $('grondMenu'); if (!gm.classList.contains('verborgen')) { const p = this.w.naarScherm(this.grondMenuPos.x, this.e.hoogte(this.grondMenuPos.x, this.grondMenuPos.z), this.grondMenuPos.z); gm.style.left = p.x + 'px'; gm.style.top = p.y + 'px'; }
    const n = this.nietsDoen().length, k = $('nietsKnop'); k.querySelector('b').textContent = n; k.classList.toggle('leeg', n === 0);
    this.gamepad(dt);
  }
  // ---------- GameSir (Gamepad API, standard mapping) ----------
  gamepad(dt) {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; const gp = pads[0];
    if (!gp) { if (this.cursor) { this.w.groep.remove(this.cursor.obj); this.cursor = null; } return; }
    const knop = (i) => !!gp.buttons[i]?.pressed, as = (i) => { const v = gp.axes[i] || 0; return Math.abs(v) < 0.15 ? 0 : v; };
    this.vorigPad ||= {}; const nieuw = (i) => knop(i) && !this.vorigPad[i];
    if (!this.cursor) { const obj = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); obj.rotation.x = -Math.PI / 2; obj.renderOrder = 6; this.w.groep.add(obj); this.cursor = { x: this.w.kijk.x, z: this.w.kijk.z - 2, obj }; document.body.classList.add('pad'); }
    const c = this.cursor, k = this.w.kijk, snel = 6 + k.afstand * 0.5;
    const menu = this.openMenu();
    if (!menu) {
      // left stick: cursor; camera follows when it nears the edge
      c.x += as(0) * snel * dt; c.z += as(1) * snel * dt;
      const dx = c.x - k.x, dz = c.z - (k.z - 2), r = k.afstand * 0.3; if (Math.hypot(dx, dz) > r) { const l = Math.hypot(dx, dz); k.x += dx / l * (l - r); k.z += dz / l * (l - r); }
      // right stick: camera
      k.x += as(2) * snel * dt; k.z += as(3) * snel * dt; c.x += as(2) * snel * dt; c.z += as(3) * snel * dt;
    }
    // triggers: zoom
    const zoom = (gp.buttons[7]?.value || 0) - (gp.buttons[6]?.value || 0); if (Math.abs(zoom) > 0.05) k.afstand = Math.max(k.min, Math.min(k.max, k.afstand * (1 + zoom * dt * 1.5)));
    c.obj.position.set(c.x, this.e.hoogte(c.x, c.z) + 0.08, c.z); c.obj.visible = !menu; c.obj.rotation.z += dt;
    // D-pad: move focus inside an open menu
    if (menu) {
      const knoppen = [...menu.querySelectorAll('button:not(.verborgen)')].filter(b => b.offsetParent !== null);
      // net open: de eerste bruikbare knop staat meteen klaar (Bob 21-12)
      if (this.focus < 0 || this.focus >= knoppen.length) { const k = knoppen.findIndex(b => b.matches('.eiland:not(.hier)')); this.focus = Math.max(0, k >= 0 ? k : knoppen.findIndex(b => !b.classList.contains('dicht') && b.id !== 'bladDicht')); }
      if (nieuw(15) || nieuw(13)) this.focus = (this.focus + 1) % knoppen.length;
      if (nieuw(14) || nieuw(12)) this.focus = (this.focus - 1 + knoppen.length) % knoppen.length;
      // linkerstick: in het cirkelmenu wijs je de knop in die richting aan; in andere menu's stap je verder
      const sx = as(0), sy = as(1), kracht = Math.hypot(sx, sy);
      if (menu.id === 'ring' && kracht > 0.5) {
        const mid = knoppen.map(b => b.getBoundingClientRect()).map(r => [r.left + r.width / 2, r.top + r.height / 2]);
        const cx = mid.reduce((a, p) => a + p[0], 0) / mid.length, cy = mid.reduce((a, p) => a + p[1], 0) / mid.length;
        let best = this.focus, bd = -2; mid.forEach(([x, y], i) => { const l = Math.hypot(x - cx, y - cy) || 1, d = ((x - cx) * sx + (y - cy) * sy) / (l * kracht); if (d > bd) { bd = d; best = i; } }); this.focus = best;
      } else if (menu.id !== 'ring' && kracht > 0.6) { if (!this.stickVast) { this.stickVast = true; const stap = Math.abs(sx) > Math.abs(sy) ? Math.sign(sx) : Math.sign(sy); this.focus = (this.focus + stap + knoppen.length) % knoppen.length; } }
      else if (kracht < 0.3) this.stickVast = false;
      knoppen.forEach((b, i) => b.classList.toggle('padFocus', i === this.focus));
      if (nieuw(0) && knoppen[this.focus]) { this.drukKnop(knoppen[this.focus]); this.focus = -1; }
      else if (nieuw(0) && this.plaats) this.bevestigPlaats();
    } else if (nieuw(0)) { if (this.plaats) { if (Math.hypot(this.plaats.x - c.x, this.plaats.z - c.z) < 0.5) this.bevestigPlaats(); else this.zetPlaats(c.x, c.z); } else this.tik(c.x, c.z); }
    if (opLanding(this.spel) && !menu) { // landen: LB/RB kiest het hulpmiddel, A gebruikt het, X = geschenk of terug naar de boot, B = naar huis
      const f = this.spel.landing.fase; if (f === 'land' && (nieuw(4) || nieuw(5))) { const l = ['kogel', 'rook', 'hoorn', 'eten'].filter(k => k === 'kogel' || this.spel.landing.kracht >= HULP[k].kracht); this.landKnop(l[(l.indexOf(this.hulp || 'kogel') + (nieuw(5) ? 1 : l.length - 1)) % l.length]); }
      if (nieuw(2)) this.landKnop(f === 'voor' ? 'geschenk' : 'terug'); if (nieuw(1)) { if (f === 'voor') this.landKnop('weg'); else { this.hulp = 'kogel'; this.landMenu(); } }
      if (nieuw(9)) $('menuKnop').click(); for (let i = 0; i < 17; i++) this.vorigPad[i] = knop(i); return;
    }
    if (this.plaats && !menu) this.zetPlaats(c.x, c.z);
    if (nieuw(1)) this.terug();
    if (nieuw(2) && this.gekozen.length) this.openRing();
    if (nieuw(3)) this.bouwMenu({ x: c.x, z: c.z });
    if (nieuw(4)) this.volgende(-1); if (nieuw(5)) this.volgende(1);
    if (nieuw(9)) $('menuKnop').click();
    for (let i = 0; i < 17; i++) this.vorigPad[i] = knop(i);
  }
  // een menuknop indrukken met de controller. Telt als 'vinger op de knop' (zie de spookklik-bescherming in openRing)
  drukKnop(b) { b.dataset.druk = '1'; if (b.closest('#grondMenu')) this.grondDruk = true; b.click(); }
  openMenu() {
    if (!$('blad').classList.contains('verborgen')) return $('blad');
    if (!$('ring').classList.contains('verborgen')) return $('ring');
    if (!$('grondMenu').classList.contains('verborgen')) return $('grondMenu');
    if (!$('menu').classList.contains('verborgen')) return $('menu');
    return null;
  }
}
