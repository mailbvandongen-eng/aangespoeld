// Aangespoeld: alles aan elkaar geknoopt. Het eiland, de mensen, opdrachten geven, dag en nacht, opslaan en updates.
import { Wereld, THREE, SkeletonUtils } from './wereld.js';
import { EilandBeeld } from './eilandbeeld.js';
import { Geluid } from './geluid.js';
import { VERSIE, VERSIES } from './versies.js';
import { maakEiland } from './terrein.js';
import { MENSEN, nieuwSpel, stap, geefKapklus, geefHaalklus, stuur, persoon, donker, KAP_SLAGEN } from './regels.js';

const $ = (id) => document.getElementById(id);
const OPSLAG = 'aangespoeld-spel';
const geluid = new Geluid();
const w = new Wereld($('spel'));
const eiland = maakEiland();
let spel = null, beeld = null, gekozen = null;
const mensBeeld = new Map(); // id → { groep, mixer, acties, huidig, bijl, last }
window.aang = { w, eiland, scherm: (x, z, y = 0) => w.naarScherm(x, y, z) };
Object.defineProperty(window.aang, 'spel', { get: () => spel });

// ---------- iconen (Lucide, ISC) ----------
const IC = {
  menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  zon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  maan: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24">${IC[n]}</svg>`;

// ---------- plaatjes van de echte modellen ----------
const BEELD = {};
function maakPlaatjes() {
  BEELD.hout = w.plaatje('resource-wood', { draai: [0.6, -0.5, 0], kader: 0.6 });
  BEELD.eten = w.plaatje('fish', { draai: [0.5, -0.6, 0], kader: 0.6 });
  BEELD.water = w.plaatje('bottle', { draai: [0.25, -0.4, 0], kader: 0.6 });
  BEELD.bijl = w.plaatje('tool-axe', { draai: [0.2, 0.4, 0.5], kader: 0.6 });
  for (const m of MENSEN) BEELD['p_' + m.id] = portret(m);
}
function portret(m) {
  const g = w.mod[m.model], o = SkeletonUtils.clone(g.scene); const mx = new THREE.AnimationMixer(o);
  const idle = g.animations.find(a => a.name === 'idle'); if (idle) { mx.clipAction(idle).play(); mx.update(0.3); }
  o.rotation.y = 0.45; return w.plaatje(o, { draai: [0.15, 0, 0], kader: 0.5 });
}
document.querySelectorAll('.gs[data-g]').forEach(el => el.querySelector('img').dataset.g = el.dataset.g);

// ---------- de mensen in beeld ----------
const SCHAAL_MENS = 2.2;   // Kenney Mini Characters zijn 0,77 hoog: zo worden ze ongeveer 1,7 meter
function maakMens(m) {
  const p = persoon(m.id), g = w.mod[p.model];
  const model = SkeletonUtils.clone(g.scene); model.scale.setScalar(p.kind ? SCHAAL_MENS * 0.8 : SCHAAL_MENS);
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const groep = new THREE.Group(); groep.add(model); w.groep.add(groep);
  const mixer = new THREE.AnimationMixer(model); w.mixers.add(mixer);
  let arm = null; model.traverse(o => { if (o.name === 'arm-right') arm = o; });
  const f = { groep, model, mixer, clips: Object.fromEntries(g.animations.map(a => [a.name, a])), acties: {}, huidig: null, arm };
  mensBeeld.set(m.id, f); zetGereedschap(m); speel(f, 'idle');
  return f;
}
function zetGereedschap(m) {
  const f = mensBeeld.get(m.id); if (!f) return;
  if (m.bijl && !f.bijl && f.arm) { const b = w.kloon('tool-axe'); b.position.set(0, -0.28, 0.05); b.rotation.set(Math.PI / 2, 0, 0); b.scale.setScalar(1.1); f.arm.add(b); f.bijl = b; }
}
function speel(f, naam, { snel = 1, eenmaal = false } = {}) {
  const clip = f.clips[naam]; if (!clip) return;
  let a = f.acties[naam]; if (!a) a = f.acties[naam] = f.mixer.clipAction(clip);
  if (f.huidig === a) { a.timeScale = snel; return; }
  a.reset(); a.timeScale = snel; a.setLoop(eenmaal ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = eenmaal;
  if (f.huidig) a.crossFadeFrom(f.huidig, 0.2, false); a.play(); f.huidig = a;
}
function draag(m) {
  const f = mensBeeld.get(m.id); if (!f) return;
  if (f.lastWat === m.draagt) return; f.lastWat = m.draagt;
  if (f.last) { f.groep.remove(f.last); f.last = null; }
  if (m.draagt === 'stam') { const o = w.kloon('log'); o.scale.setScalar(2.6); o.position.set(0, 1.5, 0.15); o.rotation.y = Math.PI / 2; f.groep.add(o); f.last = o; }
  if (m.draagt === 'kist') { const o = w.kloon('box'); o.scale.setScalar(2.2); o.position.set(0, 1.3, 0.25); f.groep.add(o); f.last = o; }
}

// ---------- het kamp en de spullen op het strand ----------
const kampObj = { hout: [] };
function zetKamp() {
  const k = spel.kamp, y = (x, z) => eiland.hoogte(x, z);
  const zet = (naam, x, z, schaal, draai = 0) => { const o = w.kloon(naam); o.scale.setScalar(schaal); o.position.set(x, y(x, z), z); o.rotation.y = draai; w.groep.add(o); return o; };
  kampObj.vuur = zet('campfire-pit', k.x, k.z, 2.4); zet('campfire_logs', k.x, k.z, 2.6);
  zet('tent-canvas', k.x - 4.2, k.z - 3.5, 3.4, 0.5); zet('tent-canvas', k.x + 4.4, k.z - 3.2, 3.4, -0.4); zet('tent', k.x, k.z - 5.6, 3.4, 0);
  zet('bedroll', k.x - 2.4, k.z + 2.6, 2.4, 0.3); zet('bedroll', k.x + 2.6, k.z + 2.4, 2.4, -0.3);
  zet('box-large', k.x - 3.2, k.z - 0.8, 2.2, 0.2); zet('barrel', k.x - 3.6, k.z + 0.6, 2.2);
  // de roeiboten liggen op het strand
  const s = eiland.strand;
  zet('boat-row-large', s.x - 5, s.z + 1.5, 1.05, 0.4).position.y = -0.05; zet('boat-row-large', s.x + 6, s.z + 2.2, 1.05, -0.3).position.y = -0.05;
  // licht van het kampvuur
  kampObj.licht = new THREE.PointLight(0xffa040, 0, 18, 1.6); kampObj.licht.position.set(k.x, y(k.x, k.z) + 1.4, k.z); w.groep.add(kampObj.licht);
}
function werkHoutstapelBij() {
  const n = Math.min(12, Math.floor(spel.voorraad.hout / 4)), k = spel.kamp;
  while (kampObj.hout.length < n) { const i = kampObj.hout.length, o = w.kloon('log_stack'); o.scale.setScalar(2); const x = k.x + 2.8 + (i % 3) * 1.3, z = k.z - 1.2 + Math.floor(i / 3) * 0.9; o.position.set(x, eiland.hoogte(x, z) + Math.floor(i / 9) * 0.5, z); o.rotation.y = 0.1 * i; w.groep.add(o); kampObj.hout.push(o); }
}
const kistObj = new Map();
function zetKisten() {
  for (const k of spel.kisten) {
    const naam = k.open ? (k.soort === 'kist' ? 'box-large-open' : 'cargo-container-b') : k.soort === 'kist' ? 'box-large' : 'cargo-container-a';
    const o = w.kloon(naam); const sch = k.soort === 'kist' ? 2.4 : 2; o.scale.setScalar(sch); o.position.set(k.x, eiland.hoogte(k.x, k.z) - 0.05, k.z); o.rotation.y = (k.x * 1.7) % 3; w.groep.add(o);
    if (kistObj.has(k.id)) w.groep.remove(kistObj.get(k.id)); kistObj.set(k.id, o);
  }
}

// ---------- tikken ----------
let ring = null;
function kies(id) {
  gekozen = id; const kaart = $('kaartje');
  if (ring) { w.groep.remove(ring); ring = null; }
  if (!id) { kaart.classList.add('verborgen'); return; }
  const p = persoon(id), m = spel.mensen.find(x => x.id === id);
  ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 5; w.groep.add(ring);
  kaart.querySelector('img').src = BEELD['p_' + id]; kaart.querySelector('b').textContent = p.naam; kaart.querySelector('.tekst span').textContent = p.beroep;
  kaart.querySelector('.gereedschap').innerHTML = m.bijl ? `<img src="${BEELD.bijl}" alt="">` : '';
  kaart.classList.remove('verborgen'); geluid.speel('doek', { volume: 0.3 });
}
$('kaartjeDicht').addEventListener('click', () => kies(null));
function tik(x, z) {
  geluid.start();
  // een persoon?
  let best = null, bd = 1.3;
  for (const m of spel.mensen) { const d = Math.hypot(m.x - x, m.z - z); if (d < bd) { bd = d; best = m; } }
  if (best) { kies(best.id === gekozen ? null : best.id); return; }
  // een kist op het strand?
  for (const k of spel.kisten) if (!k.open && Math.hypot(k.x - x, k.z - z) < 1.8) { const r = geefHaalklus(spel, k, gekozen); if (r.persoon) { bevestig(k.x, k.z); geluid.speel('doek', { volume: 0.4 }); } return; }
  // een boom?
  let boom = null; bd = 1.6;
  for (const b of eiland.planten.bomen) { if (spel.gekapt.includes(b.id)) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; boom = b; } }
  if (boom) { const r = geefKapklus(spel, boom, gekozen); if (r.persoon) { bevestig(boom.x, boom.z); geluid.speel('bijl', { volume: 0.25 }); } else if (r.fout === 'bijl') schudKaartje(); return; }
  // ergens heen lopen
  if (gekozen && eiland.land(x, z)) { stuur(spel, gekozen, x, z); bevestig(x, z); }
}
function schudKaartje() { const k = $('kaartje'); k.classList.remove('schud'); void k.offsetWidth; k.classList.add('schud'); geluid.speel('doek'); }
function bevestig(x, z) {
  const r = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.55, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
  r.rotation.x = -Math.PI / 2; r.position.set(x, eiland.hoogte(x, z) + 0.08, z); r.renderOrder = 5; w.groep.add(r);
  let t = 0; const f = (dt) => { t += dt; const s = 1 + t * 3; r.scale.set(s, s, s); r.material.opacity = 0.9 * (1 - t / 0.6); if (t > 0.6) { w.groep.remove(r); w.elkeFrame.delete(f); } }; w.elkeFrame.add(f);
}

// ---------- vallende bomen ----------
const vallend = [];
function boomValt(ev) {
  const b = eiland.planten.bomen.find(x => x.id === ev.boom); if (!b) return;
  vallend.push({ id: b.id, t: 0, richting: ev.richting, b });
  geluid.speel('kraak', { volume: 0.7, toon: 0.8 }); setTimeout(() => geluid.speel('instort', { volume: 0.45, toon: 1.2 }), 900);
}
function stapVallend(dt) {
  for (let i = vallend.length - 1; i >= 0; i--) {
    const v = vallend[i]; v.t += dt; beeld.zetBoom(v.id, Math.min(0.999, v.t / 1.3), v.richting);
    if (v.t > 1.3 && !v.klaar) {
      v.klaar = true; beeld.verbergBoom(v.id); zetStronk(v.b);
      const st = w.kloon('log_large'); st.scale.setScalar(3); const x = v.b.x + Math.cos(v.richting) * 2.5, z = v.b.z + Math.sin(v.richting) * 2.5; st.position.set(x, eiland.hoogte(x, z), z); st.rotation.y = -v.richting; w.groep.add(st); v.stam = st;
      stof(v.b.x + Math.cos(v.richting) * 3, v.b.z + Math.sin(v.richting) * 3);
    }
    if (v.klaar && v.weg) { w.groep.remove(v.stam); vallend.splice(i, 1); }
  }
}
function zetStronk(b) { const o = w.kloon('stump_roundDetailed'); o.scale.setScalar(3); o.position.set(b.x, eiland.hoogte(b.x, b.z) - 0.05, b.z); o.rotation.y = b.draai; w.groep.add(o); }
function stof(x, z) { for (let i = 0; i < 16; i++) { const h = Math.random() * Math.PI * 2, v = Math.random() * 2; w.stof.zet({ x, y: eiland.hoogte(x, z) + 0.3, z, vx: Math.cos(h) * v, vy: 0.5 + Math.random(), vz: Math.sin(h) * v, wrijving: 2.5, maat: 0.8 + Math.random() * 0.8, groei: 1.5, vervaag: true, duur: 1.2, r: 0.75, g: 0.7, b: 0.6 }); } }

// ---------- dag en nacht ----------
const LUCHT_DAG = new THREE.Color(0x58a8e0), LUCHT_NACHT = new THREE.Color(0x0b1530), RAND_DAG = new THREE.Color(0xd2ecf5), RAND_NACHT = new THREE.Color(0x1d2a48);
function zetLicht() {
  const d = donker(spel.uur), u = spel.uur;
  const zonHoek = (u - 6) / 12 * Math.PI; // 6 uur op, 18 uur onder
  w.zon.intensity = 2.7 * (1 - d) + 0.12; w.hemel.intensity = 1.9 * (1 - d) + 0.35;
  w.zon.color.setHSL(0.1, 0.6, 0.65 + 0.25 * Math.sin(Math.max(0, Math.min(Math.PI, zonHoek))));
  w.hemel.color.copy(new THREE.Color(0xe4f1ff)).lerp(new THREE.Color(0x4a5a90), d);
  w.luchtMat.uniforms.boven.value.copy(LUCHT_DAG).lerp(LUCHT_NACHT, d); w.luchtMat.uniforms.rand.value.copy(RAND_DAG).lerp(RAND_NACHT, d);
  w.scene.fog.color.copy(RAND_DAG).lerp(RAND_NACHT, d);
  w.zonRichting = { x: -Math.cos(zonHoek) * 20, y: 8 + Math.sin(Math.max(0.15, zonHoek)) * 26, z: 10 };
  kampObj.licht.intensity = 40 * (0.25 + d) * (0.85 + Math.random() * 0.3); w.zeeMat.uniforms.uLicht.value = 1 - d * 0.72;
  const klok = $('klok'); const nacht = d > 0.5; klok.classList.toggle('nacht', nacht);
  if (klok.dataset.n !== String(nacht) + spel.dag) { klok.dataset.n = String(nacht) + spel.dag; klok.querySelector('.ic').innerHTML = ic(nacht ? 'maan' : 'zon'); klok.querySelector('b').textContent = 'Dag ' + spel.dag; }
}
function stapKampvuur(dt) {
  const k = spel.kamp, y = eiland.hoogte(k.x, k.z) + 0.3;
  if (Math.random() < dt * 22) w.vlam.zet({ x: k.x + (Math.random() - 0.5) * 0.6, y: y + Math.random() * 0.2, z: k.z + (Math.random() - 0.5) * 0.6, vy: 0.9 + Math.random() * 0.5, maat: 0.7, hoog: 1.5, krimp: true, duur: 0.6, r: 1, g: 0.5 + Math.random() * 0.3, b: 0.1 });
  if (Math.random() < dt * 4) w.rook.zet({ x: k.x, y: y + 1.2, z: k.z, vx: 0.2, vy: 0.7, maat: 0.8, groei: 2, vervaag: true, duur: 3.5, r: 0.5, g: 0.5, b: 0.5 });
}

// ---------- de spellus ----------
let rest = 0, bewaarKlok = 0;
function stapSpel(dt) {
  if (!spel) return;
  rest += dt * (window.aang.snel || 1); while (rest >= 0.05) { rest -= 0.05; for (const ev of stap(spel, eiland, 0.05)) verwerk(ev); }
  for (const m of spel.mensen) {
    const f = mensBeeld.get(m.id); if (!f) continue;
    const y = eiland.hoogte(m.x, m.z);
    f.groep.position.x += (m.x - f.groep.position.x) * Math.min(1, dt * 12); f.groep.position.z += (m.z - f.groep.position.z) * Math.min(1, dt * 12); f.groep.position.y = y;
    if (m.kijk !== undefined) { let d = m.kijk - f.groep.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.groep.rotation.y += d * Math.min(1, dt * 10); }
    const a = { loopt: ['walk', 1.2], draagt: ['walk', 0.9], hakt: ['attack-melee-right', 1], pakt: ['pick-up', 1], zit: ['sit', 1] }[m.actie] || ['idle', 1];
    speel(f, a[0], { snel: a[1] }); draag(m); zetGereedschap(m);
  }
  if (gekozen && ring) { const m = spel.mensen.find(x => x.id === gekozen); ring.position.set(m.x, eiland.hoogte(m.x, m.z) + 0.06, m.z); }
  stapVallend(dt); stapKampvuur(dt); zetLicht();
  bewaarKlok -= dt; if (bewaarKlok <= 0) { bewaarKlok = 5; bewaar(); }
}
function verwerk(ev) {
  switch (ev.t) {
    case 'slag': geluid.speel('bijl', { volume: 0.4, variatie: 0.15 }); { const b = eiland.planten.bomen.find(x => x.id === ev.boom); if (b) for (let i = 0; i < 4; i++) w.stof.zet({ x: b.x, y: eiland.hoogte(b.x, b.z) + 0.9, z: b.z, vx: (Math.random() - 0.5) * 2, vy: 1.5 + Math.random(), vz: (Math.random() - 0.5) * 2, zw: 8, maat: 0.08, duur: 0.8, r: 0.85, g: 0.65, b: 0.4 }); } break;
    case 'valt': boomValt(ev); break;
    case 'pakt': { const v = vallend.find(x => x.id === spel.mensen.find(m => m.id === ev.id)?.taak?.boom); if (v) v.weg = true; break; }
    case 'hout': geluid.speel('kraak', { volume: 0.4 }); werkVoorraadBij(true); werkHoutstapelBij(); break;
    case 'open': geluid.speel('kraak', { volume: 0.5, toon: 1.3 }); zetKisten(); break;
    case 'uitgepakt': geluid.speel('munten', { volume: 0.4 }); werkVoorraadBij(true); for (const m of spel.mensen) zetGereedschap(m); if (gekozen) kies(gekozen); break;
    case 'dag': geluid.speel('juich', { volume: 0.2 }); break;
  }
}
function werkVoorraadBij(plop) {
  for (const el of document.querySelectorAll('#voorraad .gs')) {
    const g = el.dataset.g, b = el.querySelector('b'), oud = +b.dataset.n || 0, n = spel.voorraad[g] || 0;
    b.textContent = n; b.dataset.n = n; if (plop && n > oud) { el.classList.remove('plop'); void el.offsetWidth; el.classList.add('plop'); }
  }
}

// ---------- opslaan ----------
function bewaar() { if (spel) localStorage.setItem(OPSLAG, JSON.stringify(spel)); }
function laad() { try { const s = JSON.parse(localStorage.getItem(OPSLAG)); if (s?.versie === 1) return s; } catch { } return null; }
addEventListener('pagehide', bewaar); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') bewaar(); });

// ---------- het eiland opzetten ----------
function bouwWereld() {
  w.leeg(); mensBeeld.clear(); kampObj.hout = []; kistObj.clear(); vallend.length = 0;
  beeld = new EilandBeeld(w, eiland);
  for (const id of spel.gekapt) { beeld.verbergBoom(id); const b = eiland.planten.bomen.find(x => x.id === id); if (b) zetStronk(b); }
  zetKamp(); zetKisten(); werkHoutstapelBij();
  for (const m of spel.mensen) { const f = maakMens(m); f.groep.position.set(m.x, eiland.hoogte(m.x, m.z), m.z); }
  w.kijk.min = 10; w.kijk.max = 140; w.kijk.grens = 85; w.kijk.mx = 0; w.kijk.mz = 0; w.kijk.hoek = 0.78;
  w.zetKijk(spel.kamp.x, spel.kamp.z - 2, innerWidth < innerHeight ? 34 : 26, true);
  w.elkeFrame.add(stapSpel); w.tik = tik;
  werkVoorraadBij(); zetLicht();
}

// =====================================================================
// INTRO: de schipbreuk
// =====================================================================
let intro = null;
function speelIntro(klaar) {
  toon('boven', false); kies(null); w.tik = () => {};
  const el = $('intro'); el.classList.remove('verborgen', 'weg'); $('introTitel').classList.remove('aan'); $('introTekst').classList.remove('aan');
  geluid.start();
  const s = eiland.strand, k = spel.kamp, oudUur = spel.uur, mensenWeg = [];
  // de mensen zitten nog in de boten: even onzichtbaar
  for (const f of mensBeeld.values()) { f.groep.visible = false; mensenWeg.push(f); }
  const schip = w.kloon('ship-ocean-liner'); schip.scale.setScalar(3); schip.position.set(s.x - 18, -0.5, s.z + 75); schip.rotation.y = 1.25; w.groep.add(schip);
  const boten = [0, 1].map(i => { const b = w.kloon('boat-row-large'); b.scale.setScalar(1.05); w.groep.add(b); return { b, van: { x: s.x - 14 + i * 6, z: s.z + 66 }, naar: { x: s.x - 5 + i * 11, z: s.z + 2 + i * 0.7 } }; });
  const teksten = [[0.8, 5, 'Een storm op zee.'], [5.5, 10.5, 'Het schip zinkt. Acht mensen redden zich in de reddingsboten.'], [11, 15.5, 'Bij zonsopgang spoelen ze aan op een onbekend eiland.']];
  const oud = { hoek: w.kijk.hoek, draai: w.kijk.draai, grens: w.kijk.grens }; w.kijk.grens = 400;
  const punten = [[0, s.x - 16, s.z + 74, 120, 0.16, 0.4], [6, s.x - 6, s.z + 50, 55, 0.28, 0.15], [11, s.x, s.z + 16, 34, 0.45, 0.05], [16, k.x, k.z - 2, innerWidth < innerHeight ? 34 : 26, oud.hoek, oud.draai]];
  const zacht = (f) => f * f * (3 - 2 * f);
  let t = 0, tekst = -1, flits = 0, volgendeFlits = 1.2;
  const stapIntro = (dt) => {
    t += dt * (window.aang.introSnel || 1); window.aang.introTijd = t;
    let a = punten[0], b = punten[punten.length - 1];
    for (let i = 0; i < punten.length - 1; i++) if (t >= punten[i][0] && t <= punten[i + 1][0]) { a = punten[i]; b = punten[i + 1]; }
    const f = t >= b[0] ? 1 : zacht((t - a[0]) / (b[0] - a[0] || 1)), m = (j) => a[j] + (b[j] - a[j]) * f;
    w.kijk.x = m(1); w.kijk.z = m(2); w.kijk.afstand = m(3); w.kijk.hoek = m(4); w.kijk.draai = m(5);
    // nacht en storm, daarna zonsopgang
    spel.uur = t < 10 ? 1 : 1 + Math.min(6, (t - 10) / 5 * 6);
    // het schip helt over en zinkt
    const z = Math.min(1, t / 6.5); schip.rotation.z = z * 0.9; schip.position.y = -0.5 - z * z * 12; schip.rotation.x = Math.sin(t * 0.8) * 0.05;
    if (t > 6.8) schip.visible = false;
    // reddingsboten
    for (const [i, bt] of boten.entries()) { const g = Math.max(0, Math.min(1, (t - 3 - i * 0.6) / 10)), e = 1 - Math.pow(1 - g, 2); bt.b.position.set(bt.van.x + (bt.naar.x - bt.van.x) * e, Math.sin(t * 2 + i) * 0.15 * (1 - e), bt.van.z + (bt.naar.z - bt.van.z) * e); bt.b.rotation.set(Math.sin(t * 1.7 + i) * 0.12 * (1 - e), Math.atan2(bt.naar.x - bt.van.x, bt.naar.z - bt.van.z) + Math.PI, 0); }
    // regen en bliksem
    if (t < 11) {
      for (let i = 0; i < 6; i++) w.stof.zet({ x: w.kijk.x + (Math.random() - 0.5) * 40, y: 14, z: w.kijk.z + (Math.random() - 0.5) * 40, vx: -3, vy: -26, vz: 0, maat: 0.06, hoog: 22, duur: 0.6, r: 0.75, g: 0.82, b: 0.95 });
      volgendeFlits -= dt; if (volgendeFlits <= 0) { volgendeFlits = 1.8 + Math.random() * 2.5; flits = 0.25; geluid.speel('donder', { volume: 0.8, variatie: 0.1 }); }
    }
    if (flits > 0) { flits -= dt; w.hemel.intensity = 4 * (Math.random() < 0.6 ? 1 : 0.3); }
    const nu = teksten.findIndex(([v, tot]) => t >= v && t < tot);
    if (nu !== tekst) { tekst = nu; const p = $('introTekst'); if (nu < 0) p.classList.remove('aan'); else { p.textContent = teksten[nu][2]; p.classList.add('aan'); } }
    if (t > 7 && !intro.roei) { intro.roei = true; geluid.speel('roei', { volume: 0.7 }); }
    if (t > 13.5 && !intro.mensen) { intro.mensen = true; for (const f of mensenWeg) f.groep.visible = true; geluid.speel('plons', { volume: 0.5 }); }
    if (t > 14.5) $('introTitel').classList.add('aan');
    if (t > 17.5) el.classList.add('weg');
    if (t > 19) stop();
  };
  const stop = () => {
    if (!intro) return; w.elkeFrame.delete(stapIntro); intro = null;
    w.groep.remove(schip); for (const bt of boten) w.groep.remove(bt.b);
    for (const f of mensenWeg) f.groep.visible = true;
    w.kijk.hoek = oud.hoek; w.kijk.draai = oud.draai; w.kijk.grens = oud.grens; spel.uur = Math.max(7, oudUur);
    el.classList.add('verborgen'); localStorage.setItem('aangespoeld-intro-gezien', '1');
    w.zetKijk(k.x, k.z - 2, innerWidth < innerHeight ? 34 : 26, true); w.tik = tik; toon('boven', true); klaar?.();
  };
  intro = { stop }; w.elkeFrame.add(stapIntro);
}
$('introOver').addEventListener('click', () => intro?.stop());

// =====================================================================
// BEGIN, MENU, MAKERS, UPDATES
// =====================================================================
const toon = (id, aan) => $(id).classList.toggle('verborgen', !aan);
$('versieKnop').textContent = $('versieKnop2').textContent = 'Versie ' + VERSIE;
$('menuKnop').innerHTML = ic('menu'); $('kaartjeDicht').innerHTML = ic('x'); $('bladDicht').innerHTML = ic('x');
$('bladDicht').addEventListener('click', () => toon('blad', false));
async function start() {
  try { await w.laad(f => { $('laden').querySelector('i').style.width = Math.round(f * 100) + '%'; }); }
  catch (e) { $('laden').outerHTML = '<p>Laden lukt niet. Probeer het later opnieuw.</p>'; throw e; }
  maakPlaatjes(); document.querySelectorAll('#voorraad .gs').forEach(el => { el.querySelector('img').src = BEELD[el.dataset.g]; });
  spel = laad() || nieuwSpel(eiland);
  bouwWereld();
  toon('laden', false); toon('beginKnoppen', true);
  toonWijzigingenNaUpdate(); window.aang.klaar = true;
}
$('spelen').addEventListener('click', () => { geluid.start(); toon('begin', false); if (!localStorage.getItem('aangespoeld-intro-gezien') && spel.dag === 1 && !spel.gekapt.length) speelIntro(); else toon('boven', true); });
$('menuKnop').addEventListener('click', () => { $('menuGeluid').textContent = geluid.aan ? 'Geluid uit' : 'Geluid aan'; $('menuOpnieuw').classList.remove('zeker'); $('menuOpnieuw').textContent = 'Opnieuw beginnen'; toon('menu', true); });
$('menuVerder').addEventListener('click', () => toon('menu', false));
$('menuGeluid').addEventListener('click', () => { geluid.start(); geluid.zetAan(!geluid.aan); $('menuGeluid').textContent = geluid.aan ? 'Geluid uit' : 'Geluid aan'; });
$('menuMakers').addEventListener('click', () => toonTekst(MAKERS));
$('menuIntro').addEventListener('click', () => { toon('menu', false); speelIntro(); });
$('menuOpnieuw').addEventListener('click', (e) => {
  const k = e.currentTarget; if (!k.classList.contains('zeker')) { k.classList.add('zeker'); k.textContent = 'Zeker? Tik nog een keer'; return; }
  spel = nieuwSpel(eiland); bewaar(); toon('menu', false); kies(null); bouwWereld(); speelIntro();
});
for (const id of ['versieKnop', 'versieKnop2']) $(id).addEventListener('click', () => toonTekst(wijzigingenHtml()));
$('tekstDicht').addEventListener('click', () => { if ($('nietMeer').checked) localStorage.setItem('aangespoeld-niet-meer', '1'); toon('tekstVenster', false); });
function toonTekst(html, nietMeer = false) { $('tekstInhoud').innerHTML = html; toon('nietMeerRij', nietMeer); toon('tekstVenster', true); }
function wijzigingenHtml() { return '<h2>Wat is er nieuw</h2>' + VERSIES.map(v => `<h3>${v.versie} · ${v.datum}</h3><ul>${v.tekst.map(t => `<li>${t}</li>`).join('')}</ul>`).join(''); }
function toonWijzigingenNaUpdate() {
  const gezien = localStorage.getItem('aangespoeld-versie-gezien'); localStorage.setItem('aangespoeld-versie-gezien', VERSIE);
  if (gezien && gezien !== VERSIE && !localStorage.getItem('aangespoeld-niet-meer')) toonTekst(wijzigingenHtml(), true);
}
const MAKERS = `<h2>Makers</h2>
<p><b>Mensen:</b> Mini Characters van Kenney (CC0).</p>
<p><b>Bomen, planten, bloemen, rotsen, stronken:</b> Nature Kit van Kenney (CC0).</p>
<p><b>Kamp, gereedschap, kisten, tenten:</b> Survival Kit van Kenney (CC0).</p>
<p><b>Schip, roeiboten, containers:</b> Watercraft Kit van Kenney (CC0).</p>
<p><b>Vuur en rook:</b> Particle Pack van Kenney (CC0).</p>
<p><b>Geluid:</b> Freesound (CC0): ReflektWave (zee en meeuwen), ldezem (bijl), craigsmith (omvallen), Kinoton (donder), Atrius1 (plons), StevenMyat_ (vuur), mglennsound (gejuich), aidansamuel (hamer), magnuswaker (val). Freesound (CC BY): juskiddink (roeien). Kenney RPG Audio en Impact Sounds (CC0).</p>
<p><b>Iconen:</b> Lucide (ISC). <b>Techniek:</b> three.js, meshoptimizer (MIT).</p>`;
// updates: kijk bij openen, bij terugkomen en elk halfuur. Nooit vanzelf herladen.
const nieuwer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let nieuweVersie = null;
async function kijkUpdate() {
  if (nieuweVersie || document.visibilityState !== 'visible' || !navigator.onLine) return;
  try { const v = (await (await fetch('versie.json?t=' + Date.now(), { cache: 'no-store' })).json()).versie; if (v && nieuwer(v, VERSIE)) { nieuweVersie = v; $('menuKnop').classList.add('bolletje'); toon('bijwerken', true); if (!$('bijwerkenBegin')) { const k = $('bijwerken').cloneNode(true); k.id = 'bijwerkenBegin'; k.addEventListener('click', bijwerken); $('beginKnoppen').prepend(k); } } } catch { }
}
function bijwerken() { bewaar(); location.replace(location.pathname + '?v=' + nieuweVersie + '&bijgewerkt=' + Date.now()); }
$('bijwerken').addEventListener('click', bijwerken);
kijkUpdate(); document.addEventListener('visibilitychange', kijkUpdate); setInterval(kijkUpdate, 30 * 60 * 1000);
if (location.search.includes('bijgewerkt')) history.replaceState(null, '', location.pathname);

start();
