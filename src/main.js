// Aangespoeld: alles aan elkaar geknoopt. Het eiland, de mensen, opdrachten geven, dag en nacht, opslaan en updates.
import { Wereld, THREE, SkeletonUtils } from './wereld.js';
import { EilandBeeld } from './eilandbeeld.js';
import { Geluid } from './geluid.js';
import { VERSIE, VERSIES } from './versies.js';
import { maakEiland } from './terrein.js';
import { MENSEN, GEBOUWEN, nieuwSpel, stap, persoon, donker, opslag, STEEN_PER_ROTS } from './regels.js';
import { Besturing } from './besturing.js';

const $ = (id) => document.getElementById(id);
const OPSLAG = 'aangespoeld-spel';
const geluid = new Geluid();
const w = new Wereld($('spel'));
const eiland = maakEiland();
let spel = null, beeld = null, besturing = null;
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
  BEELD.bijl = w.plaatje('k_bijl', { draai: [0.2, 0.5, 0.4], kader: 0.6 });
  BEELD.houweel = w.plaatje('tool-pickaxe', { draai: [0.1, 1.5, 0.35], kader: 0.6 });
  BEELD.hamer = w.plaatje('tool-hammer', { draai: [0.2, 0.4, 0.5], kader: 0.6 });
  BEELD.steen = w.plaatje('resource-stone', { draai: [0.6, -0.5, 0], kader: 0.6 });
  BEELD.vis = BEELD.eten;
  for (const [type, d] of Object.entries(GEBOUWEN)) BEELD['g_' + type] = w.plaatje(d.model, { draai: [0.5, -0.6, 0], kader: 0.6 });
  for (const m of MENSEN) BEELD['p_' + m.id] = portret(m);
}
function huidkleur(o, kleur) { o.traverse(x => { if (x.isMesh && /Skin/i.test(x.material?.name || '')) { x.material = x.material.clone(); x.material.color.set(kleur); } }); }
function portret(m) {
  const g = w.mod[m.model], o = SkeletonUtils.clone(g.scene); huidkleur(o, m.huid); const mx = new THREE.AnimationMixer(o);
  const idle = g.animations.find(a => a.name === 'Idle'); if (idle) { mx.clipAction(idle).play(); mx.update(0.3); }
  o.rotation.y = 0.45; return w.plaatje(o, { draai: [0.15, 0, 0], kader: 0.5 });
}
document.querySelectorAll('.gs[data-g]').forEach(el => el.querySelector('img').dataset.g = el.dataset.g);

// ---------- de mensen in beeld ----------
const SCHAAL_MENS = 0.57;  // Quaternius-figuren zijn 3 hoog: zo worden ze ongeveer 1,7 meter
function maakMens(m) {
  const p = persoon(m.id), g = w.mod[p.model];
  const model = SkeletonUtils.clone(g.scene); model.scale.setScalar(p.kind ? SCHAAL_MENS * 0.82 : SCHAAL_MENS); huidkleur(model, p.huid);
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const groep = new THREE.Group(); groep.add(model); w.groep.add(groep);
  const mixer = new THREE.AnimationMixer(model); w.mixers.add(mixer);
  let arm = null; model.traverse(o => { if (/^Fist\.?R$/.test(o.name)) arm = o; });
  const f = { groep, model, mixer, clips: Object.fromEntries(g.animations.map(a => [a.name, a])), acties: {}, huidig: null, arm };
  mensBeeld.set(m.id, f); zetGereedschap(m); speel(f, 'idle');
  return f;
}
const HAND = { kap: 'k_bijl', mijn: 'tool-pickaxe', bouw: 'tool-hammer', vis: 'canoe_paddle' };
function zetGereedschap(m) {
  const f = mensBeeld.get(m.id); if (!f || !f.arm) return;
  const wat = HAND[m.taak?.soort] || (m.bijl ? 'k_bijl' : null);
  if (f.handWat === wat) return; f.handWat = wat;
  if (f.hand) { f.arm.remove(f.hand); f.hand = null; }
  if (!wat) return;
  const b = w.kloon(wat); b.position.set(0, -0.1, 0); b.rotation.set(Math.PI, 0, 0); b.scale.setScalar(wat === 'canoe_paddle' ? 2.6 : wat === 'k_bijl' ? 1.3 : 4.2); f.arm.add(b); f.hand = b;
}
const EENMAAL = new Set(['SitDown', 'StandUp', 'Death', 'Defeat']);
function speel(f, naam, { snel = 1, eenmaal = EENMAAL.has(naam) } = {}) {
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
  if (m.draagt === 'stam') { const o = w.kloon('log'); o.scale.setScalar(2.6); o.position.set(0, 1.0, 0.35); o.rotation.y = Math.PI / 2; f.groep.add(o); f.last = o; }
  if (m.draagt === 'kist') { const o = w.kloon('box'); o.scale.setScalar(2.2); o.position.set(0, 0.85, 0.35); f.groep.add(o); f.last = o; }
  if (m.draagt === 'steen') { const o = w.kloon('resource-stone'); o.scale.setScalar(2.4); o.position.set(0, 0.85, 0.35); f.groep.add(o); f.last = o; }
  if (m.draagt === 'plank') { const o = w.kloon('resource-planks'); o.scale.setScalar(2.6); o.position.set(0, 0.95, 0.35); o.rotation.y = Math.PI / 2; f.groep.add(o); f.last = o; }
  if (m.draagt === 'vis') { const o = w.kloon('fish'); o.scale.setScalar(2.4); o.position.set(0.25, 0.9, 0.3); f.groep.add(o); f.last = o; }
}

// ---------- het kamp en de spullen op het strand ----------
const kampObj = { hout: [], steen: [] };
function werkHoutstapelBij() {
  const o = opslag(spel);
  for (const [soort, model, per, max, dx] of [['hout', 'log_stack', 4, 12, 2.8], ['steen', 'resource-stone-large', 4, 8, -3.2]]) {
    const n = Math.min(max, Math.floor((spel.voorraad[soort] || 0) / per)), lijst = kampObj[soort];
    while (lijst.length > n) w.groep.remove(lijst.pop());
    while (lijst.length < n) { const i = lijst.length, ob = w.kloon(w.mod[model] ? model : 'resource-stone'); ob.scale.setScalar(2); const x = o.x + dx + (i % 3) * 1.3 * Math.sign(dx), z = o.z - 1.2 + Math.floor(i / 3) * 0.9; ob.position.set(x, eiland.hoogte(x, z) + Math.floor(i / 9) * 0.5, z); ob.rotation.y = 0.1 * i; w.groep.add(ob); lijst.push(ob); }
  }
}
function zetStapelsOpnieuw() { for (const k of ['hout', 'steen']) { for (const o of kampObj[k]) w.groep.remove(o); kampObj[k] = []; } werkHoutstapelBij(); }
const wrakObj = new Map();
function zetWrak() {
  for (const wr of spel.wrak) {
    if (wr.weg) { if (wrakObj.has(wr.id)) { w.groep.remove(wrakObj.get(wr.id)); wrakObj.delete(wr.id); } continue; }
    if (wrakObj.has(wr.id)) continue;
    const naam = ['resource-planks', 'log', 'resource-wood', 'barrel'][Math.abs(Math.round(wr.x * 3)) % 4];
    const o = w.kloon(naam); o.scale.setScalar(naam === 'barrel' ? 2 : 2.6); o.position.set(wr.x, eiland.hoogte(wr.x, wr.z) - 0.03, wr.z); o.rotation.set(0, wr.draai, naam === 'barrel' ? Math.PI / 2 : 0); w.groep.add(o); wrakObj.set(wr.id, o);
  }
}
// ---------- gebouwen: bouwen in fases ----------
const gebouwObj = new Map();
const SCHAAL_GEB = { kampvuur: 2.6, schuilplek: 5, werkbank: 4.4 };
function zetGebouw(g) {
  const oud = gebouwObj.get(g.id); if (oud) w.groep.remove(oud.groep);
  const d = GEBOUWEN[g.type], groep = new THREE.Group(); groep.position.set(g.x, eiland.hoogte(g.x, g.z), g.z); groep.rotation.y = g.draai || 0;
  const model = w.kloon(d.model); model.scale.setScalar(SCHAAL_GEB[g.type]); groep.add(model);
  const plek = w.kloon('resource-planks'); plek.scale.setScalar(2.4); plek.position.set(d.straal * 0.7, 0, d.straal * 0.4); groep.add(plek);
  w.groep.add(groep); const o = { groep, model, plek, g }; gebouwObj.set(g.id, o); werkGebouwBij(o); return o;
}
function werkGebouwBij(o) {
  const g = o.g, f = g.klaar ? 1 : g.voortgang;
  // fase 1: alleen materiaal; daarna groeit het gebouw op
  o.model.visible = f > 0.15; o.plek.visible = !g.klaar;
  const s = SCHAAL_GEB[g.type]; o.model.scale.set(s, s * Math.max(0.05, Math.min(1, (f - 0.1) / 0.9)), s);
  if (g.klaar && g.type === 'kampvuur' && !o.vuur) { o.vuur = true; const k = w.kloon('campfire_logs'); k.scale.setScalar(2.8); o.groep.add(k); const l = new THREE.PointLight(0xffa040, 0, 18, 1.6); l.position.set(0, 1.4, 0); o.groep.add(l); o.licht = l; }
}
const kistObj = new Map();
function zetKisten() {
  for (const k of spel.kisten) {
    const naam = k.open ? (k.soort === 'kist' ? 'box-large-open' : 'cargo-container-b') : k.soort === 'kist' ? 'box-large' : 'cargo-container-a';
    const o = w.kloon(naam); const sch = k.soort === 'kist' ? 2.4 : 2; o.scale.setScalar(sch); o.position.set(k.x, eiland.hoogte(k.x, k.z) - 0.05, k.z); o.rotation.y = (k.x * 1.7) % 3; w.groep.add(o);
    if (kistObj.has(k.id)) w.groep.remove(kistObj.get(k.id)); kistObj.set(k.id, o);
  }
}

// ---------- gekozen mensen: ringen onder de voeten en het kaartje ----------
let ringen = [];
function toonGekozen(ids) {
  for (const r of ringen) w.groep.remove(r.mesh); ringen = [];
  for (const id of ids) { const mesh = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.9, depthWrite: false })); mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 5; w.groep.add(mesh); ringen.push({ id, mesh }); }
  const kaart = $('kaartje'); if (!ids.length) { kaart.classList.add('verborgen'); return; }
  const p = persoon(ids[0]), m = spel.mensen.find(x => x.id === ids[0]);
  kaart.querySelector('img').src = BEELD['p_' + ids[0]];
  kaart.querySelector('b').textContent = ids.length > 1 ? `${p.naam} + ${ids.length - 1}` : p.naam;
  kaart.querySelector('.tekst span').textContent = ids.length > 1 ? 'Group' : p.beroep;
  kaart.querySelector('.gereedschap').innerHTML = (m.bijl ? `<img src="${BEELD.bijl}" alt="">` : '') + (m.houweel ? `<img src="${BEELD.houweel}" alt="">` : '');
  kaart.classList.remove('verborgen');
}
$('kaartjeDicht').addEventListener('click', () => besturing?.wis());
// ---------- stemmen en klikjes ----------
const ZINNEN = { kies: ['yes', 'ready', 'whatdo'], opdracht: ['command', 'commandsir', 'quickly', 'yes', 'hurry'], klaar: ['klaar'], meer: ['meer'] };
let stemBron = null, stemTijd = 0;
function zeg(id, soort) {
  const p = persoon(id) || MENSEN[0], lijst = ZINNEN[soort]; if (!lijst) return;
  if (soort !== 'klaar' && performance.now() - stemTijd < 350) return; stemTijd = performance.now();
  try { stemBron?.stop(); } catch { }
  stemBron = geluid.speel(`stem_${p.stem}_${lijst[Math.floor(Math.random() * lijst.length)]}`, { volume: 0.9, variatie: 0.02 });
}
const klik = (naam) => geluid.speel('ui_' + naam, { volume: 0.5, variatie: 0.03 });
function tekort(k) { for (const [g, v] of Object.entries(k)) if ((spel.voorraad[g] || 0) < v) { const el = document.querySelector(`#voorraad .gs[data-g="${g}"]`); if (el) { el.classList.remove('tekort'); void el.offsetWidth; el.classList.add('tekort'); } } }
const prijsHtml = (k) => `<span class="prijsRij">${Object.entries(k).map(([g, v]) => `<span class="${(spel.voorraad[g] || 0) < v ? 'te' : ''}"><img src="${BEELD[g]}" alt="">${v}</span>`).join('')}</span>`;
function openBlad(html) { $('bladInhoud').innerHTML = html; toon('blad', true); bladOpen = performance.now(); }
function sluitBlad() { toon('blad', false); }
let bladOpen = 0;
$('blad').addEventListener('click', (e) => { if (performance.now() - bladOpen < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
function bevestig(x, z) {
  const r = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.55, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
  r.rotation.x = -Math.PI / 2; r.position.set(x, eiland.hoogte(x, z) + 0.08, z); r.renderOrder = 5; w.groep.add(r);
  let t = 0; const f = (dt) => { t += dt; const s = 1 + t * 3; r.scale.set(s, s, s); r.material.opacity = 0.9 * (1 - t / 0.6); if (t > 0.6) { w.groep.remove(r); w.elkeFrame.delete(f); } }; w.elkeFrame.add(f);
}

// ---------- vallende bomen ----------
const vallend = [], trillen = new Map();
function stapTrillen(dt) { for (const [id, t] of trillen) { const b = eiland.planten.bomen.find(x => x.id === id); const r = Math.max(0, t - dt); trillen.set(id, r); if (b && !spel.gekapt.includes(id)) beeld.zetBoom(id, Math.sin(r * 40) * 0.012 * (r / 0.35), b.draai); if (r <= 0) trillen.delete(id); } }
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
  for (const o of gebouwObj.values()) if (o.licht) o.licht.intensity = 40 * (0.25 + d) * (0.85 + Math.random() * 0.3); w.zeeMat.uniforms.uLicht.value = 1 - d * 0.72;
  const klok = $('klok'); const nacht = d > 0.5; klok.classList.toggle('nacht', nacht);
  if (klok.dataset.n !== String(nacht) + spel.dag) { klok.dataset.n = String(nacht) + spel.dag; klok.querySelector('.ic').innerHTML = ic(nacht ? 'maan' : 'zon'); klok.querySelector('b').textContent = 'Day ' + spel.dag; }
}
function stapKampvuur(dt) {
  const v = spel.gebouwen.find(g => g.type === 'kampvuur' && g.klaar); if (!v) return;
  const y = eiland.hoogte(v.x, v.z) + 0.3;
  if (Math.random() < dt * 22) w.vlam.zet({ x: v.x + (Math.random() - 0.5) * 0.6, y: y + Math.random() * 0.2, z: v.z + (Math.random() - 0.5) * 0.6, vy: 0.9 + Math.random() * 0.5, maat: 0.7, hoog: 1.5, krimp: true, duur: 0.6, r: 1, g: 0.5 + Math.random() * 0.3, b: 0.1 });
  if (Math.random() < dt * 4) w.rook.zet({ x: v.x, y: y + 1.2, z: v.z, vx: 0.2, vy: 0.7, maat: 0.8, groei: 2, vervaag: true, duur: 3.5, r: 0.5, g: 0.5, b: 0.5 });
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
    const a = { loopt: ['Walk', 1.25], draagt: ['Walk_Carry', 1], hakt: [null, 1], pakt: ['PickUp', 1], zit: ['SitDown', 1], bouwt: ['Punch', 1], vist: ['Idle', 1] }[m.actie] || ['Idle', 1];
    if (a[0]) speel(f, a[0], { snel: a[1] }); draag(m); zetGereedschap(m);
  }
  for (const r of ringen) { const m = spel.mensen.find(x => x.id === r.id); r.mesh.position.set(m.x, eiland.hoogte(m.x, m.z) + 0.06, m.z); }
  for (const o of gebouwObj.values()) if (!o.g.klaar || !o.klaarGezien) { werkGebouwBij(o); if (o.g.klaar) o.klaarGezien = true; }
  stapVallend(dt); stapTrillen(dt); stapKampvuur(dt); zetLicht();
  bewaarKlok -= dt; if (bewaarKlok <= 0) { bewaarKlok = 5; bewaar(); }
}
function verwerk(ev) {
  switch (ev.t) {
    case 'slag': geluid.speel('bijl', { volume: 0.4, variatie: 0.15 }); { const f = mensBeeld.get(ev.id); if (f) { const c = f.clips.SwordSlash; if (c) { const ac = f.acties.SwordSlash || (f.acties.SwordSlash = f.mixer.clipAction(c)); ac.reset(); ac.setLoop(THREE.LoopOnce); ac.clampWhenFinished = false; ac.timeScale = Math.max(1, c.duration / 0.85); if (f.huidig && f.huidig !== ac) ac.crossFadeFrom(f.huidig, 0.1, false); ac.play(); f.huidig = ac; } } trillen.set(ev.boom, 0.35); } { const b = eiland.planten.bomen.find(x => x.id === ev.boom); if (b) for (let i = 0; i < 4; i++) w.stof.zet({ x: b.x, y: eiland.hoogte(b.x, b.z) + 0.9, z: b.z, vx: (Math.random() - 0.5) * 2, vy: 1.5 + Math.random(), vz: (Math.random() - 0.5) * 2, zw: 8, maat: 0.08, duur: 0.8, r: 0.85, g: 0.65, b: 0.4 }); } break;
    case 'tik': geluid.speel('steen', { volume: 0.45, variatie: 0.15 }); for (let i = 0; i < 4; i++) w.stof.zet({ x: ev.x, y: eiland.hoogte(ev.x, ev.z) + 0.8, z: ev.z, vx: (Math.random() - 0.5) * 2, vy: 1.5 + Math.random(), vz: (Math.random() - 0.5) * 2, zw: 8, maat: 0.08, duur: 0.8, r: 0.6, g: 0.6, b: 0.6 }); break;
    case 'timmer': geluid.speel('hamer', { volume: 0.35, variatie: 0.12 }); break;
    case 'valt': boomValt(ev); break;
    case 'pakt': {
      if (ev.boom) { const v = vallend.find(x => x.id === ev.boom); if (v) v.weg = true; }
      if (ev.wrak) zetWrak();
      if (ev.rots && (spel.gemijnd[ev.rots] || 0) >= STEEN_PER_ROTS) { beeld.verbergBoom(ev.rots); stof(...(r => [r.x, r.z])(eiland.rotsen.find(r => r.id === ev.rots))); }
      break;
    }
    case 'vis': geluid.speel('plons', { volume: 0.35 }); break;
    case 'gebracht': geluid.speel(ev.wat === 'steen' ? 'steen' : 'kraak', { volume: 0.4 }); werkVoorraadBij(true); werkHoutstapelBij(); break;
    case 'open': geluid.speel('kraak', { volume: 0.5, toon: 1.3 }); zetKisten(); break;
    case 'uitgepakt': geluid.speel('munten', { volume: 0.4 }); werkVoorraadBij(true); if (besturing?.gekozen.length) toonGekozen(besturing.gekozen); break;
    case 'klaar': { const o = gebouwObj.get(ev.gebouw); if (o) { werkGebouwBij(o); stof(o.g.x, o.g.z); } zeg(ev.id, 'klaar'); geluid.speel('juich', { volume: 0.25 }); if (ev.type === 'kampvuur') zetStapelsOpnieuw(); break; }
    case 'dag': break;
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
function laad() { try { const s = JSON.parse(localStorage.getItem(OPSLAG)); if (s?.versie === 2) return s; } catch { } return null; }
addEventListener('pagehide', bewaar); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') bewaar(); });

// ---------- het eiland opzetten ----------
function bouwWereld() {
  w.leeg(); mensBeeld.clear(); kampObj.hout = []; kampObj.steen = []; kistObj.clear(); wrakObj.clear(); gebouwObj.clear(); vallend.length = 0; ringen = [];
  beeld = new EilandBeeld(w, eiland);
  for (const id of spel.gekapt) { beeld.verbergBoom(id); const b = eiland.planten.bomen.find(x => x.id === id); if (b) zetStronk(b); }
  zetKisten(); zetWrak(); werkHoutstapelBij(); for (const g of spel.gebouwen) zetGebouw(g);
  for (const r of eiland.rotsen) if ((spel.gemijnd[r.id] || 0) >= STEEN_PER_ROTS) beeld.verbergBoom(r.id);
  for (const m of spel.mensen) { const f = maakMens(m); f.groep.position.set(m.x, eiland.hoogte(m.x, m.z), m.z); }
  w.kijk.min = 10; w.kijk.max = 140; w.kijk.grens = 85; w.kijk.mx = 0; w.kijk.mz = 0; w.kijk.hoek = 0.78;
  w.zetKijk(spel.kamp.x, spel.kamp.z - 2, innerWidth < innerHeight ? 34 : 26, true);
  w.elkeFrame.add(stapSpel); w.hoogte = eiland.hoogte;
  if (besturing) { besturing.herstart(); return; }
  besturing = new Besturing({ w, eiland, spel: () => spel, BEELD, zeg, klik, geluidStart: () => geluid.start(), bevestig, toonGekozen, openBlad, sluitBlad, prijs: prijsHtml, tekort, schaalVan: (t) => SCHAAL_GEB[t], nieuwGebouw: (g) => { zetGebouw(g); } });
  window.aang.besturing = besturing;
  werkVoorraadBij(); zetLicht();
}

// =====================================================================
// INTRO: de schipbreuk
// =====================================================================
let intro = null;
function speelIntro(klaar) {
  toon('boven', false); besturing?.wis(); w.tik = () => {}; document.body.classList.add('inIntro');
  const el = $('intro'); el.classList.remove('verborgen', 'weg'); $('introTitel').classList.remove('aan'); $('introTekst').classList.remove('aan');
  geluid.start();
  const s = eiland.strand, k = spel.kamp, oudUur = spel.uur, mensenWeg = [];
  // de mensen zitten nog in de boten: even onzichtbaar
  for (const f of mensBeeld.values()) { f.groep.visible = false; mensenWeg.push(f); }
  const schip = w.kloon('ship-ocean-liner'); schip.scale.setScalar(3); schip.position.set(s.x - 18, -0.5, s.z + 75); schip.rotation.y = 1.25; w.groep.add(schip);
  const boten = [0, 1].map(i => { const b = w.kloon('boat-row-large'); b.scale.setScalar(1.05); w.groep.add(b); return { b, van: { x: s.x - 14 + i * 6, z: s.z + 66 }, naar: { x: s.x - 5 + i * 11, z: s.z + 2 + i * 0.7 } }; });
  const teksten = [[0.8, 5, 'A storm at sea.'], [5.5, 10.5, 'The ship goes down. Eight people make it into the lifeboats.'], [11, 15.5, 'At dawn they wash up on an unknown island.']];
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
    w.zetKijk(k.x, k.z - 2, innerWidth < innerHeight ? 34 : 26, true); besturing.herstart(); toon('boven', true); document.body.classList.remove('inIntro'); klaar?.();
  };
  intro = { stop }; w.elkeFrame.add(stapIntro);
}
$('introOver').addEventListener('click', () => intro?.stop());

// =====================================================================
// BEGIN, MENU, MAKERS, UPDATES
// =====================================================================
const toon = (id, aan) => $(id).classList.toggle('verborgen', !aan);
$('versieKnop').textContent = $('versieKnop2').textContent = 'Version ' + VERSIE;
$('menuKnop').innerHTML = ic('menu'); $('kaartjeDicht').innerHTML = ic('x'); $('bladDicht').innerHTML = ic('x');
$('bladDicht').addEventListener('click', () => toon('blad', false));
async function start() {
  try { await w.laad(f => { $('laden').querySelector('i').style.width = Math.round(f * 100) + '%'; }); }
  catch (e) { $('laden').outerHTML = '<p>Could not load. Please try again later.</p>'; throw e; }
  maakPlaatjes(); document.querySelectorAll('#voorraad .gs').forEach(el => { el.querySelector('img').src = BEELD[el.dataset.g]; });
  spel = laad() || nieuwSpel(eiland);
  bouwWereld();
  toon('laden', false); toon('beginKnoppen', true);
  toonWijzigingenNaUpdate(); window.aang.klaar = true;
}
$('spelen').addEventListener('click', () => { geluid.start(); toon('begin', false); if (!localStorage.getItem('aangespoeld-intro-gezien') && spel.dag === 1 && !spel.gekapt.length) speelIntro(); else toon('boven', true); });
$('menuKnop').addEventListener('click', () => { $('menuGeluid').textContent = geluid.aan ? 'Sound off' : 'Sound on'; $('menuOpnieuw').classList.remove('zeker'); $('menuOpnieuw').textContent = 'Start over'; toon('menu', true); });
$('menuVerder').addEventListener('click', () => toon('menu', false));
$('menuGeluid').addEventListener('click', () => { geluid.start(); geluid.zetAan(!geluid.aan); $('menuGeluid').textContent = geluid.aan ? 'Sound off' : 'Sound on'; });
$('menuMakers').addEventListener('click', () => toonTekst(MAKERS));
$('menuIntro').addEventListener('click', () => { toon('menu', false); speelIntro(); });
$('menuOpnieuw').addEventListener('click', (e) => {
  const k = e.currentTarget; if (!k.classList.contains('zeker')) { k.classList.add('zeker'); k.textContent = 'Sure? Tap again'; return; }
  spel = nieuwSpel(eiland); bewaar(); toon('menu', false); bouwWereld(); speelIntro();
});
for (const id of ['versieKnop', 'versieKnop2']) $(id).addEventListener('click', () => toonTekst(wijzigingenHtml()));
$('tekstDicht').addEventListener('click', () => { if ($('nietMeer').checked) localStorage.setItem('aangespoeld-niet-meer', '1'); toon('tekstVenster', false); });
function toonTekst(html, nietMeer = false) { $('tekstInhoud').innerHTML = html; toon('nietMeerRij', nietMeer); toon('tekstVenster', true); }
function wijzigingenHtml() { return '<h2>What\'s new</h2>' + VERSIES.map(v => `<h3>${v.versie} · ${v.datum}</h3><ul>${v.tekst.map(t => `<li>${t}</li>`).join('')}</ul>`).join(''); }
function toonWijzigingenNaUpdate() {
  const gezien = localStorage.getItem('aangespoeld-versie-gezien'); localStorage.setItem('aangespoeld-versie-gezien', VERSIE);
  if (gezien && gezien !== VERSIE && !localStorage.getItem('aangespoeld-niet-meer')) toonTekst(wijzigingenHtml(), true);
}
const MAKERS = `<h2>Credits</h2>
<p><b>People:</b> Ultimate Animated Character Pack by Quaternius (CC0).</p>
<p><b>Trees, rocks, clouds, axe:</b> KayKit Medieval Hexagon Pack and Adventurers by Kay Lousberg (CC0).</p>
<p><b>Palms, flowers, bushes, grass:</b> Ultimate Stylized Nature Pack by Quaternius (CC0).</p>
<p><b>Stumps, logs, mushrooms:</b> Nature Kit by Kenney (CC0).</p>
<p><b>Camp, tools, crates, driftwood:</b> Survival Kit by Kenney (CC0).</p>
<p><b>Ship, lifeboats, containers:</b> Watercraft Kit by Kenney (CC0).</p>
<p><b>Fire and smoke:</b> Particle Pack by Kenney (CC0). <b>Interface sounds:</b> Interface Sounds by Kenney (CC0).</p>
<p><b>Voices:</b> "RTS commands 2" by Scribe, OpenGameArt (CC0).</p>
<p><b>Sounds:</b> Freesound (CC0): ReflektWave (sea and gulls), ldezem (axe), craigsmith (falling), Kinoton (thunder), Atrius1 (splash), mglennsound (cheer), aidansamuel (hammer), magnuswaker (fall). Freesound (CC BY): juskiddink (rowing). Kenney RPG Audio and Impact Sounds (CC0).</p>
<p><b>Icons:</b> Lucide (ISC). <b>Engine:</b> three.js, meshoptimizer (MIT).</p>`;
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
