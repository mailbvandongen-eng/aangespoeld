// Aangespoeld: alles aan elkaar geknoopt. Het eiland, de mensen, opdrachten geven, dag en nacht, opslaan en updates.
import { Wereld, THREE, SkeletonUtils } from './wereld.js';
import { EilandBeeld } from './eilandbeeld.js';
import { Geluid } from './geluid.js';
import { VERSIE, VERSIES } from './versies.js';
import { maakWereld, eilandBij, ZEE, toeval } from './terrein.js';
import { MENSEN, GEBOUWEN, nieuwSpel, stap, persoon, donker, opslag, STEEN_PER_ROTS, AVOND, VAK, GEREEDSCHAP, magMaken, HENK_STRAAL, VAK2, GAST_VAK, werkBij, tempo, verbeter } from './regels.js';
import { Besturing } from './besturing.js';
import { kaart, gezien, CEL } from './verkennen.js';
import { Mist } from './mist.js';
import { ZeeBeeld } from './zeebeeld.js';
import { GASTEN, aanbod, ruil, HART_MAX } from './stammen.js';
import { stapVan, STAPPEN, magVerbeteren, niveau } from './posten.js';
import { plekken } from './archipel.js';
import { StrandBeeld } from './strandbeeld.js';
import { LandBeeld } from './landbeeld.js';
import { AkkerBeeld, OOGSTBEELD } from './akkerbeeld.js';
import { OntdekBeeld } from './ontdekbeeld.js';

const $ = (id) => document.getElementById(id);
const OPSLAG = 'aangespoeld-spel';
const geluid = new Geluid();
const w = new Wereld($('spel'));
const eiland = maakWereld(); kaart(eiland); plekken(eiland); // vondsten bepalen vóór het bos in beeld komt
let mist = null, ontdek = null, akkers = null, zee = null, land = null, strand = null, zichtVers = true;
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
  maakZagerij(); maakAkkerEnHok(); maakSteigerhaven();
  BEELD.v_oost = w.plaatje('k_markt', { draai: [0.4, -0.4, 0], kader: 0.56 }); BEELD.v_west = w.plaatje('b_rover', { draai: [0.2, 0.7, 0], kader: 0.56 }); BEELD.v_overval = BEELD.v_west; BEELD.v_boot = w.plaatje('b_schip', { draai: [0.2, 0.7, 0], kader: 0.56 });
  BEELD.akker = w.plaatje('tool-hoe', { draai: [0.2, 0.4, 0.5], kader: 0.6 }); BEELD.oogst = w.plaatje('f_mais', { draai: [0.2, 0.5, 0], kader: 0.6 }); BEELD.tem = dierPortret('a_hert'); BEELD.speer = w.plaatje('z_vlees', { draai: [0.3, 0.5, 0], kader: 0.6 });
  BEELD.ijzer = w.plaatje('z_erts', { draai: [0.4, -0.5, 0], kader: 0.6 }); BEELD.gewond = w.plaatje('z_ehbo', { draai: [0.5, -0.5, 0], kader: 0.6 });
  BEELD.ijzerbijl = w.plaatje('tool-axe-upgraded', { draai: [0.1, 1.5, 0.35], kader: 0.6 }); BEELD.ijzerhouweel = w.plaatje('tool-pickaxe-upgraded', { draai: [0.1, 1.5, 0.35], kader: 0.6 }); BEELD.ijzerhamer = w.plaatje('tool-hammer-upgraded', { draai: [0.2, 0.4, 0.5], kader: 0.6 }); BEELD.kompas = w.plaatje('z_kompas', { draai: [0.4, 0.2, 0], kader: 0.6 });
  BEELD.v_mijn = w.plaatje('k_mijn', { draai: [0.35, -0.4, 0], kader: 0.6 }); BEELD.v_wrak = w.plaatje('o_wrak', { draai: [0.3, 0.7, 0], kader: 0.6 }); BEELD.v_sporen = w.plaatje('o_ring', { draai: [0.3, 0.4, 0], kader: 0.6 }); BEELD.v_herten = dierPortret('a_bok'); BEELD.v_bron = w.plaatje('lily_large', { draai: [0.9, 0.3, 0], kader: 0.6 });
  BEELD.planken = w.plaatje('resource-planks', { draai: [0.6, -0.5, 0], kader: 0.6 });
  BEELD.hout = w.plaatje('resource-wood', { draai: [0.45, -1.05, 0], kader: 0.6 });
  BEELD.eten = w.plaatje('fish', { draai: [0.5, -0.6, 0], kader: 0.6 });
  BEELD.water = w.plaatje('bottle', { draai: [0.25, -0.4, 0], kader: 0.6 });
  BEELD.bijl = w.plaatje('k_bijl', { draai: [0.2, 0.5, 0.4], kader: 0.6 });
  BEELD.houweel = w.plaatje('tool-pickaxe', { draai: [0.1, 1.5, 0.35], kader: 0.6 });
  BEELD.hamer = w.plaatje('tool-hammer', { draai: [0.2, 0.4, 0.5], kader: 0.6 });
  BEELD.steen = w.plaatje('resource-stone', { draai: [0.6, -0.5, 0], kader: 0.6 });
  BEELD.vis = BEELD.eten;
  for (const [type, d] of Object.entries(GEBOUWEN)) BEELD['g_' + type] = w.plaatje(d.model, { draai: [0.5, -0.6, 0], kader: 0.6 });
  for (const [type, l] of Object.entries(STAPMODEL)) l.forEach((n, i) => { BEELD[type + (i + 1)] = w.plaatje(n, { draai: [0.35, -0.5, 0], kader: 0.6 }); }); BEELD.klei = w.plaatje('z_klei', { draai: [0.6, -0.5, 0], kader: 0.6 }); BEELD.v_klei = BEELD.klei;
  BEELD.kamp = w.plaatje('r_toren', { draai: [0.25, 0.5, 0], kader: 0.56 }); BEELD.wolk = w.plaatje('k_wolk', { draai: [0.35, 0.2, 0], kader: 0.52, maat: 220 }); BEELD.banaan = BEELD.v_eten = w.plaatje('z_banaan', { draai: [0.1, 0.3, 0.3], kader: 0.58 }); BEELD.g_kist = w.plaatje('b_kist', { draai: [0.4, -0.5, 0], kader: 0.58 }); BEELD.palm = w.plaatje('t_palm_2', { draai: [0.2, 0.3, 0], kader: 0.56 }); BEELD.kistje = w.plaatje('box-large', { draai: [0.5, -0.6, 0], kader: 0.6 }); BEELD.v_ijzer = BEELD.ijzer; BEELD.v_steen = BEELD.steen; BEELD.v_zeekist = BEELD.kistje; BEELD.v_schat = BEELD.g_kist; BEELD.v_kaart = BEELD.v_boot;
  BEELD.rum = BEELD.s_rum = w.plaatje('a_rum', { draai: [0.45, -0.5, 0], kader: 0.58 }); BEELD.s_fles = w.plaatje('bottle', { draai: [0.2, 0.3, 0.7], kader: 0.6 }); BEELD.s_schildpad = w.plaatje('a_schildpad', { draai: [0.7, 0.5, 0], kader: 0.56 }); BEELD.s_net = w.plaatje('a_net', { draai: [0.8, 0.4, 0], kader: 0.54 }); BEELD.s_strandkist = BEELD.g_kist; for (const k of ['rum', 'fles', 'schildpad', 'net', 'strandkist']) BEELD['v_' + k] = BEELD['s_' + k];
  for (const [k, teken, kl] of [['vraag', '?', '#c98a00'], ['alarm', '!', '#d8402c'], ['schatkruis', '✕', '#c8321f']]) { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.font = '900 138px -apple-system, "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = kl; g.fillText(teken, 80, 90); BEELD[k] = c.toDataURL(); } BEELD.v_kruis = BEELD.schatkruis;
  for (const m of [...MENSEN, ...GASTEN]) BEELD['p_' + m.id] = portret(m);
}
function huidkleur(o, kleur) { o.traverse(x => { if (x.isMesh && /Skin/i.test(x.material?.name || '')) { x.material = x.material.clone(); x.material.color.set(kleur); } }); }
function dierPortret(naam) { const g = w.mod[naam], o = SkeletonUtils.clone(g.scene), mx = new THREE.AnimationMixer(o); mx.clipAction(g.animations.find(a => a.name === 'Idle')).play(); mx.update(0.3); o.updateMatrixWorld(true); o.rotation.y = 0.9; return w.plaatje(o, { draai: [0.12, 0, 0], kader: 0.52 }); }
function portret(m) {
  const g = w.mod[m.model], o = SkeletonUtils.clone(g.scene); huidkleur(o, m.huid); const mx = new THREE.AnimationMixer(o);
  const idle = g.animations.find(a => a.name === 'Idle'); if (idle) { mx.clipAction(idle).play(); mx.update(0.3); }
  o.rotation.y = 0.45; return w.plaatje(o, { draai: [0.15, 0, 0], kader: 0.5 });
}
document.querySelectorAll('.gs[data-g]').forEach(el => el.querySelector('img').dataset.g = el.dataset.g);

// ---------- de mensen in beeld ----------
const SCHAAL_MENS = 0.57;  // Quaternius-figuren zijn 3 hoog: zo worden ze ongeveer 1,7 meter
// Een bewegend figuur (mens of haai): eigen skelet, eigen mixer. Nog niet in de wereld gezet.
function figuur(naam, huid, kind) {
  const g = w.mod[naam], model = SkeletonUtils.clone(g.scene);
  if (huid != null) { model.scale.setScalar(kind ? SCHAAL_MENS * 0.82 : SCHAAL_MENS); huidkleur(model, huid); }
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const groep = new THREE.Group(); groep.add(model);
  const mixer = new THREE.AnimationMixer(model); w.mixers.add(mixer);
  let arm = null; model.traverse(o => { if (/^Fist\.?R$/.test(o.name)) arm = o; });
  return { groep, model, mixer, clips: Object.fromEntries(g.animations.map(a => [a.name, a])), acties: {}, huidig: null, arm };
}
function maakMens(m) {
  const p = persoon(m.id), f = figuur(p.model, p.huid, p.kind); w.groep.add(f.groep);
  mensBeeld.set(m.id, f); zetGereedschap(m); speel(f, 'Idle');
  return f;
}
const HAND = { kap: 'k_bijl', mijn: 'tool-pickaxe', bouw: 'tool-hammer', vis: 'z_speer', jaag: 'z_speer', erts: 'tool-pickaxe', akker: 'tool-hoe', post: 'tool-pickaxe' };
const IJZEREN = { kap: ['ijzerbijl', 'tool-axe-upgraded'], mijn: ['ijzerhouweel', 'tool-pickaxe-upgraded'], erts: ['ijzerhouweel', 'tool-pickaxe-upgraded'], bouw: ['ijzerhamer', 'tool-hammer-upgraded'] };
const SPEER_M = 2.1; // lengte van de visspeer in meter
function zetGereedschap(m) {
  const f = mensBeeld.get(m.id); if (!f || !f.arm) return;
  const ijzer = IJZEREN[m.taak?.soort], wat = (ijzer && m[ijzer[0]] && ijzer[1]) || HAND[m.taak?.soort] || (m.bijl ? 'k_bijl' : null);
  if (f.handWat === wat) return; f.handWat = wat;
  if (f.hand) { f.arm.remove(f.hand); f.hand = null; }
  if (!wat) return;
  if (wat === 'z_speer') { f.arm.add(f.hand = speerInHand()); return; }
  const b = w.kloon(wat); b.position.set(0, -0.1, 0); b.rotation.set(Math.PI, 0, 0); b.scale.setScalar(wat === 'k_bijl' ? 1.3 : 4.2); f.arm.add(b); f.hand = b;
}
// de speer: 2,1 m, vastgehouden op 40% van onderen. In de hand is de schaal relatief aan het bot, dus meten we in de wereld.
function speer(lengte = SPEER_M) { const o = w.kloon('z_speer'); o.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y; o.scale.multiplyScalar(lengte / h); return o; }
function speerInHand() {
  const g = new THREE.Group(), s = speer(1); g.add(s); s.position.y = -0.4; g.userData.speer = s;
  g.position.set(0, -0.1, 0); g.rotation.set(0.45, 0, 0); // punt omhoog en iets naar voren (Bob: de vis hing onder water)
  // schaal: de bot-ruimte omrekenen naar meters (na het ophangen, zie zetSpeerSchaal)
  g.userData.nogSchalen = true; return g;
}
function zetSpeerSchaal(f) {
  const g = f.hand; if (!g?.userData.nogSchalen) return; g.userData.nogSchalen = false;
  g.updateMatrixWorld(true); const sc = new THREE.Vector3(); g.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc); g.scale.multiplyScalar(SPEER_M / sc.y);
}
const EENMAAL = new Set(['SitDown', 'StandUp', 'Death', 'Defeat', 'Victory', 'PickUp']);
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
  { const los = { water: ['bucket', 2.6], erts: ['z_erts', 1.1], vlees: ['z_vlees', 1.3], melk: ['bucket', 2.6], rum: ['a_rum', 0.6], net: ['a_net', 0.5], klei: ['z_klei', 1.7], ijzer: ['z_erts', 1.1], eten: ['f_pompoen', 0.45], oogst: ['f_pompoen', 0.45] }[m.draagt]; if (los) { const o = w.kloon(los[0]); o.scale.setScalar(los[1]); o.position.set(0, 0.85, 0.4); f.groep.add(o); f.last = o; } }
  if (m.draagt === 'vis') { const o = w.kloon('fish'); o.scale.setScalar(2.4); o.position.set(0.25, 0.9, 0.3); f.groep.add(o); f.last = o; }
}

// ---------- het kamp en de spullen op het strand ----------
const kampObj = { hout: [], steen: [] };
function werkHoutstapelBij() {
  const o = opslag(spel);
  for (const [soort, model, per, max, dx] of [['hout', 'log_stack', 4, 12, 2.8], ['steen', 'resource-stone-large', 4, 8, -3.2]]) {
    const n = Math.min(max, Math.floor((spel.voorraad[soort] || 0) / per)), lijst = kampObj[soort];
    while (lijst.length > n) w.groep.remove(lijst.pop());
    while (lijst.length < n) { const i = lijst.length, ob = w.kloon(w.mod[model] ? model : 'resource-stone'); ob.scale.setScalar(soort === 'steen' ? 1.25 : 2); const x = o.x + dx + (i % 3) * 1.3 * Math.sign(dx), z = o.z - 1.2 + Math.floor(i / 3) * 0.9; ob.position.set(x, eiland.hoogte(x, z) + Math.floor(i / 9) * 0.5, z); ob.rotation.y = 0.1 * i; w.groep.add(ob); lijst.push(ob); }
  }
}
function zetStapelsOpnieuw() { for (const k of ['hout', 'steen']) { for (const o of kampObj[k]) w.groep.remove(o); kampObj[k] = []; } werkHoutstapelBij(); }
const wrakObj = new Map();
function zetWrak() {
  for (const wr of spel.wrak) {
    if (wr.weg) { if (wrakObj.has(wr.id)) { w.groep.remove(wrakObj.get(wr.id)); wrakObj.delete(wr.id); } continue; }
    if (wrakObj.has(wr.id)) continue;
    if (wr.stam && vallend.some(v => v.id === +wr.id.slice(1) && !v.klaar)) continue; // eerst omvallen
    const naam = 'log_large';
    const o = w.kloon(naam); o.scale.setScalar(wr.stam ? 3 : naam === 'barrel' ? 2 : 2.6); o.position.set(wr.x, eiland.hoogte(wr.x, wr.z) - 0.03, wr.z); o.rotation.set(0, wr.draai, naam === 'barrel' ? Math.PI / 2 : 0); w.groep.add(o); wrakObj.set(wr.id, o);
  }
}
// metaalglans zonder omgeving wordt zwart: mat maken
function mat(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; for (const m of [].concat(c.material)) if (m.metalness > 0.2) { m.metalness = 0.1; m.roughness = Math.max(0.5, m.roughness); } } }); }
// ---------- gebouwen: bouwen in fases ----------
const gebouwObj = new Map();
const SCHAAL_GEB = { kampvuur: 2.6, schuilplek: 4.2, werkbank: 4.4, regenton: 1.75, zagerij: 4.4, hut: 4.4, smidse: 4.6, akker: 1, hok: 1, werf: 1, toren: 3.2, dorpshuis: 4.4, steenhuis: 4.4, post: 2.5 };
// gebouwen die in stappen groeien: per stap een eigen model en maat
const STAPMODEL = { dorpshuis: ['k_hal1', 'k_hal2', 'k_hal3'], toren: ['k_toren', 'k_toren2', 'k_toren3'] }, STAPMAAT = { dorpshuis: [4.4, 3.9, 3.4], toren: [3.2, 3.2, 3.2] };
const modelVan = (g, n = stapVan(g)) => STAPMODEL[g.type]?.[n - 1] || GEBOUWEN[g.type].model, maatVan = (g, n = stapVan(g)) => STAPMAAT[g.type]?.[n - 1] || SCHAAL_GEB[g.type];
const VLAK = { akker: [2.7, 2.2], hok: [4.5, 3] }; // ligt met de grond mee en wordt van links naar rechts gebouwd
// gebouwen met een geraamte: hetzelfde grondvlak als het eindgebouw. hoog = hoogte in meters, vloer = hoogte van de fundering
const GERAAMTE = { schuilplek: 'd_schuil_geraamte', zagerij: 'd_hut_geraamte', hut: 'd_hut_geraamte' };
// de zagerij is een open loods met de zaagbok en stammen ervoor
function maakZagerij() { const g = new THREE.Group(), l = w.kloon('d_loods'), b = w.kloon('d_zaagbok'); b.scale.setScalar(0.34); b.position.set(0.3, 0.02, 0.72); b.rotation.y = 1.57; g.add(l, b); w.mod.d_zagerij = { scene: g, animations: [] }; }
// de steiger: drie stukken achter elkaar de zee in (de zee ligt aan de +z-kant)
function maakSteigerhaven() { const h = new THREE.Group(); for (let i = 0; i < 3; i++) { const o = w.kloon('b_steiger'); o.scale.set(1, 1, 1.15); o.position.set(0, -0.75, 1 + i * 2.85); h.add(o); } w.mod.d_steiger = { scene: h, animations: [] }; }
// het hok: een hek met een poort aan de voorkant (9 x 6 m), hooi en een drinkbak. De akker als plaatje: grond met gewas.
function maakAkkerEnHok() {
  const h = new THREE.Group(), zet = (naam, x, z, draai, s = 3) => { const o = w.kloon(naam); o.scale.setScalar(s); o.position.set(x, 0, z); o.rotation.y = draai; h.add(o); return o; };
  // elk stuk hek is 1,5 m; het model staat met zijn plank op z = -0,23 (keer schaal 3), dus schuif het naar de rand
  for (let i = 0; i < 6; i++) { const x = -3.75 + i * 1.5; zet('f_hek', x, -3 + 0.7, 0); if (i !== 3) zet('f_hek', x, 3 - 0.7, Math.PI); else zet('f_poort', x, 3 - 0.7, Math.PI); }
  for (let i = 0; i < 4; i++) { const z = -2.25 + i * 1.5; zet('f_hek', -4.5 + 0.7, z, Math.PI / 2); zet('f_hek', 4.5 - 0.7, z, -Math.PI / 2); }
  for (let i = 0; i < 7; i++) zet('f_tarwe', -3.4 + (i % 3) * 0.28, -2.1 + Math.floor(i / 3) * 0.25, i, 0.75); zet('bucket', -2.4, -2.1, 0.4, 3);
  w.mod.d_hok = { scene: h, animations: [] };
  const a = new THREE.Group(), grond = w.kloon('f_aarde'); grond.scale.set(3, 2.4, 2.9); a.add(grond); for (let i = 0; i < 8; i++) { const p = w.kloon(i % 2 ? 'f_mais' : 'f_pompoen'); p.scale.setScalar(i % 2 ? 0.9 : 0.6); p.position.set(-1.9 + (i % 4) * 1.25, 0.05, -1 + Math.floor(i / 4) * 1.9); a.add(p); } w.mod.d_akker = { scene: a, animations: [] };
  const g = new THREE.Group(), g2 = w.kloon('f_aarde'); g2.scale.set(3, 2.4, 2.9); g2.position.z = -0.1; g.add(g2); w.mod.d_akkergrond = { scene: g, animations: [] };
}
// alleen tonen wat onder een bepaalde hoogte zit (eigen kopie van het materiaal, anders verdwijnen alle hutten half)
function snij(o, opzij = false, boven = false) { const vlak = new THREE.Plane(new THREE.Vector3(opzij ? -1 : 0, opzij ? 0 : boven ? 1 : -1, 0), 0); o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.clippingPlanes = [vlak]; m.material.clipShadows = true; m.castShadow = true; } }); return (y) => { vlak.constant = boven ? -y : y; o.visible = boven || opzij || y > o.parent.position.y; }; }
const PAALMAT = new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.9 });
function maakSteiger(b, d, h) { // palen, liggers en een loopplank rondom
  const g = new THREE.Group(), balk = (x, y, z, lx, ly, lz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(lx, ly, lz), PAALMAT); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
  for (const z of [-d / 2, d / 2]) { for (let i = 0; i <= 3; i++) balk(-b / 2 + b * i / 3, h / 2, z, 0.11, h, 0.11); for (const y of [h * 0.42, h * 0.84]) { balk(0, y, z, b + 0.3, 0.08, 0.08); balk(0, y + 0.06, z + Math.sign(z) * 0.22, b + 0.2, 0.06, 0.45); } }
  for (const x of [-b / 2, b / 2]) for (const y of [h * 0.42, h * 0.84]) balk(x, y, 0, 0.08, 0.08, d);
  return g;
}
function zetGebouw(g) {
  const oud = gebouwObj.get(g.id); if (oud) w.groep.remove(oud.groep); ruimStronken(g);
  const d = GEBOUWEN[g.type], groep = new THREE.Group(), s = maatVan(g); groep.position.set(g.x, eiland.hoogte(g.x, g.z), g.z); groep.rotation.y = g.draai || 0;
  if (VLAK[g.type]) { const [a, b] = VLAK[g.type], h = (x, z) => eiland.hoogte(g.x + x, g.z + z); beeld.ruimOp(g.x, g.z, d.straal); groep.position.y = (h(-a, 0) + h(a, 0) + h(0, -b) + h(0, b)) / 4; groep.rotation.z = Math.atan2(h(a, 0) - h(-a, 0), 2 * a); groep.rotation.x = -Math.atan2(h(0, b) - h(0, -b), 2 * b); }
  if (GERAAMTE[g.type] || ['smidse', 'dorpshuis', 'steenhuis', 'post', 'toren'].includes(g.type)) beeld.ruimOp(g.x, g.z, d.straal);
  const model = w.kloon(g.type === 'akker' ? 'd_akkergrond' : modelVan(g)); model.scale.setScalar(s); groep.add(model); w.groep.add(groep);
  const o = { groep, model, g }; gebouwObj.set(g.id, o);
  if (!g.klaar) {
    const b = new THREE.Box3().setFromObject(model), m = b.getSize(new THREE.Vector3()); o.hoog = m.y + 0.05; o.snijModel = snij(model, !!VLAK[g.type]);
    if (['smidse', 'dorpshuis', 'steenhuis', 'toren'].includes(g.type)) { o.steiger = maakSteiger(m.x + 0.6, m.z + 0.4, m.y * 0.8); groep.add(o.steiger); }
    if (GERAAMTE[g.type]) { o.geraamte = w.kloon(GERAAMTE[g.type]); o.geraamte.scale.setScalar(s * 0.998); groep.add(o.geraamte); o.snijGeraamte = snij(o.geraamte); o.steiger = maakSteiger((g.type === 'schuilplek' ? 0.86 : 1.46) * s + 0.9, 1.18 * s + 0.9, m.y * 0.9); groep.add(o.steiger); }
    // materiaal op de bouwplaats: slinkt terwijl er gebouwd wordt
    o.stapel = [['resource-planks', 0], ['resource-wood', 1], ...(d.kosten.steen ? [['resource-stone', 2]] : [])].map(([n, i]) => { const p = w.kloon(n); p.scale.setScalar(2.4); p.position.set(d.straal * 0.55 - i * 1.1, 0, d.straal + 0.2); p.rotation.y = i; groep.add(p); return p; });
  }
  // naar de volgende stap: het nieuwe gebouw komt van onderen op, het oude blijft er zolang bovenuit steken
  if (g.klaar && g.verbouw !== undefined) {
    const n = stapVan(g) + 1, nieuw = w.kloon(modelVan(g, n)); nieuw.scale.setScalar(maatVan(g, n)); groep.add(nieuw); const m = new THREE.Box3().setFromObject(nieuw).getSize(new THREE.Vector3()); o.hoog = m.y + 0.05; o.groei = snij(nieuw); o.krimp = snij(model, false, true);
    o.steiger = maakSteiger(m.x + 0.6, m.z + 0.5, m.y * 0.62); groep.add(o.steiger);
  }
  werkGebouwBij(o); return o;
}
const stuk = (f, van, tot) => Math.max(0, Math.min(1, (f - van) / (tot - van)));
function werkGebouwBij(o) {
  const g = o.g, f = g.klaar ? 1 : g.voortgang, y = o.groep.position.y;
  if (g.klaar && (o.snijModel || !!o.groei !== (g.verbouw !== undefined))) { zetGebouw(g); return; }
  if (o.groei) { const h = y + o.hoog * stuk(g.verbouw, 0.03, 0.98); o.groei(h); o.krimp(h); } // steiger weg, het echte gebouw staat
  if (o.snijModel) {
    if (VLAK[g.type]) o.snijModel(g.x - VLAK[g.type][0] - 0.3 + (VLAK[g.type][0] * 2 + 0.6) * stuk(f, 0.05, 0.98));
    else if (o.geraamte) {
      // fundering → geraamte met steiger → wanden en dak van onderen af
      const vloer = o.hoog * 0.13, plaat = stuk(f, 0, 0.18); o.geraamte.position.y = -vloer * (1 - plaat); // de vloer komt als dichte plaat omhoog
      o.snijGeraamte(y + vloer * Math.max(0.02, plaat) + (o.hoog - vloer) * stuk(f, 0.18, 0.5));
      o.snijModel(f > 0.5 ? y + vloer + (o.hoog - vloer) * stuk(f, 0.5, 0.97) : y - 1); o.steiger.visible = f > 0.3;
    } else { o.snijModel(y + o.hoog * stuk(f, 0.08, 0.97)); if (o.steiger) o.steiger.visible = f > 0.12; }
    o.stapel.forEach((p, i) => { p.visible = f < [0.95, 0.6, 0.35][i]; });
  }
  if (g.klaar && g.type === 'kampvuur' && !o.vuur) { o.vuur = true; const k = w.kloon('campfire_logs'); k.scale.setScalar(2.8); o.groep.add(k); const l = new THREE.PointLight(0xffa040, 0, 18, 1.6); l.position.set(0, 1.4, 0); o.groep.add(l); o.licht = l; }
}
const kistObj = new Map();
function zetKisten() {
  for (const [id, o] of kistObj) if (!spel.kisten.some(k => k.id === id)) { w.groep.remove(o); kistObj.delete(id); }
  for (const k of spel.kisten) {
    // Bob 21-12: geen zeecontainers (die leken een huis); alles zijn houten scheepskisten, de grote iets groter
    const naam = k.open ? 'box-large-open' : 'box-large';
    const o = w.kloon(naam); const sch = k.soort === 'kist' ? 2.4 : 3.2; o.scale.setScalar(sch); o.position.set(k.x, eiland.hoogte(k.x, k.z) - 0.05, k.z); o.rotation.y = (k.x * 1.7) % 3; w.groep.add(o);
    if (kistObj.has(k.id)) w.groep.remove(kistObj.get(k.id)); kistObj.set(k.id, o);
  }
}

// ---------- gekozen mensen: ringen onder de voeten en het kaartje ----------
let ringen = [];
function toonGekozen(ids) {
  for (const r of ringen) w.groep.remove(r.mesh); ringen = [];
  for (const id of ids) { const mesh = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.9, depthWrite: false })); mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 5; w.groep.add(mesh); ringen.push({ id, mesh }); }
  if (ids.length === 1 && ids[0] === 'henk') { // wie binnen deze kring werkt, werkt sneller
    const mesh = new THREE.Mesh(new THREE.RingGeometry(HENK_STRAAL - 0.12, HENK_STRAAL, 64), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.55, depthWrite: false, depthTest: false })); mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 5; w.groep.add(mesh); ringen.push({ id: 'henk', mesh }); }
  const kaart = $('kaartje'); if (!ids.length) { kaart.classList.add('verborgen'); return; }
  const p = persoon(ids[0]), m = spel.mensen.find(x => x.id === ids[0]);
  kaart.querySelector('img').src = BEELD['p_' + ids[0]];
  kaart.querySelector('b').textContent = ids.length > 1 ? `${p.naam} + ${ids.length - 1}` : p.naam;
  kaart.querySelector('.tekst span').textContent = ids.length > 1 ? 'Group' : p.beroep;
  kaart.querySelector('.gereedschap').innerHTML = ['bijl', 'houweel', 'hamer'].filter(g => m[g]).map(g => `<img src="${BEELD[m['ijzer' + g] ? 'ijzer' + g : g]}" alt="">`).join('');
  // waar is hij goed in? het plaatje van dat werk met een gouden ster
  const VAKBEELD = { vis: 'vis', bouw: 'hamer', rooster: 'g_kampvuur', mijn: 'houweel', zaag: 'planken', kap: 'bijl', wrak: 'hout', verken: 'kompas', akker: 'akker', herder: 'tem' }, vakken = ids.length === 1 ? [VAK[p.id], VAK2[p.id], GAST_VAK[p.id], m.vak].map(v => VAKBEELD[v]).filter(Boolean) : [];
  kaart.querySelector('.vak').innerHTML = vakken.length ? vakken.map(v => `<img src="${BEELD[v]}" alt="Good at this">`).join('') + `<svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1z"/></svg>` : '';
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
const hoeveelHtml = (g) => (g.rij || []).map(r => `<img src="${BEELD[r]}" alt="${GEREEDSCHAP[r].naam}">`).join('');
// ---------- ruilen: plaatjes in plaats van tekst. Hartjes = vriendschap ----------
function ruilMenu(id) {
  const s = spel.stam[id], ding = (k, min) => Object.entries(k).map(([g, v]) => `<span class="${min && (spel.voorraad[g] || 0) < v ? 'te' : ''}"><img src="${BEELD[g]}" alt="">${v}</span>`).join(''), hart = (vol) => `<svg viewBox="0 0 24 24" class="${vol ? 'vol' : ''}"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
  openBlad(`<div class="ruilKop"><img src="${BEELD['v_' + id]}" alt=""><span class="harten">${Array.from({ length: HART_MAX }, (_, i) => hart(i < s.hart)).join('')}</span></div><div class="ruilLijst">${aanbod(spel, id).map((a, i) => `<button class="ruil ${a.op ? 'op' : ''}" data-i="${i}"><span class="prijsRij">${ding(a.geef, true)}</span><svg viewBox="0 0 24 24" class="pijl"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span class="prijsRij">${a.krijg ? ding(a.krijg) : hart(true)}</span></button>`).join('')}</div>`);
  document.querySelectorAll('.ruil').forEach(b => b.addEventListener('click', () => { const ev = [], r = ruil(spel, eiland, id, +b.dataset.i, ev); if (r.fout) { klik('fout'); if (r.fout === 'geld') { zeg('henk', 'meer'); tekort(aanbod(spel, id)[+b.dataset.i].geef); } else if (r.fout === 'ver') sluitBlad(); return; } for (const v of ev) verwerk(v); ruilMenu(id); }));
}
// ---------- een gebouw een stap verder brengen: nu → straks, wat het kost en wat je ervoor krijgt (plaatjes) ----------
const NIEUW_BIJ = { dorpshuis: { 2: ['g_werf', 'g_post', 'g_steenhuis'], 3: ['toren3'] } };
function groeiMenu(g) {
  const n = stapVan(g), d = STAPPEN[g.type][n + 1], af = !d, fout = magVerbeteren(spel, g), slot = fout === 'niveau';
  openBlad(`<div class="groei"><img src="${BEELD[g.type + n]}" alt="">${af ? '' : `<svg viewBox="0 0 24 24" class="pijl"><path d="M5 12h14M13 6l6 6-6 6"/></svg><img class="straks" src="${BEELD[g.type + (n + 1)]}" alt="">`}</div>
    ${af ? '' : `<div class="erbij">${(NIEUW_BIJ[g.type]?.[n + 1] || []).map(k => `<img src="${BEELD[k]}" alt="">`).join('')}</div>
    <button id="groeiKnop" class="ruil ${fout ? 'dicht' : ''}">${slot ? `<img src="${BEELD['dorpshuis' + (niveau(spel) + 1)]}" alt="First a bigger town hall">` : prijsHtml(d.kosten)}<span>${g.verbouw !== undefined ? 'Building…' : 'Upgrade'}</span></button>`}`);
  $('groeiKnop')?.addEventListener('click', () => { const r = verbeter(spel, g, besturing.gekozen); if (r.fout) { klik('fout'); if (r.fout === 'geld') { zeg('henk', 'meer'); tekort(d.kosten); } else if (r.fout === 'niveau') besturing.tip('First a bigger town hall'); return; } sluitBlad(); zetGebouw(g); zeg(r.bouwers[0], 'opdracht'); klik('bevestig'); werkVoorraadBij(); besturing.wis(); });
}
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
window.aang.vallend = vallend; // voor de tests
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
      v.klaar = true; beeld.verbergBoom(v.id); zetStronk(v.b); zetWrak(); // de stam ligt er nu (of is al opgepakt)
      stof(v.b.x + Math.cos(v.richting) * 3, v.b.z + Math.sin(v.richting) * 3); vallend.splice(i, 1);
    }
  }
}
// een stronk; onder een gebouw wordt hij weggehaald
const stronken = [];
function zetStronk(b) { if (spel.gebouwen.some(g => onderGebouw(g, b))) return; const o = w.kloon('stump_roundDetailed'); o.scale.setScalar(3); o.position.set(b.x, eiland.hoogte(b.x, b.z) - 0.05, b.z); o.rotation.y = b.draai; w.groep.add(o); stronken.push({ o, x: b.x, z: b.z }); }
const onderGebouw = (g, p) => { const [a, b] = VLAK[g.type] || [GEBOUWEN[g.type].straal * 0.95, GEBOUWEN[g.type].straal * 0.95]; return Math.abs(p.x - g.x) < a + 0.5 && Math.abs(p.z - g.z) < b + 0.5; };
function ruimStronken(g) { for (const s of [...stronken]) if (onderGebouw(g, s)) { w.groep.remove(s.o); stronken.splice(stronken.indexOf(s), 1); } }
function stof(x, z) { for (let i = 0; i < 16; i++) { const h = Math.random() * Math.PI * 2, v = Math.random() * 2; w.stof.zet({ x, y: eiland.hoogte(x, z) + 0.3, z, vx: Math.cos(h) * v, vy: 0.5 + Math.random(), vz: Math.sin(h) * v, wrijving: 2.5, maat: 0.8 + Math.random() * 0.8, groei: 1.5, vervaag: true, duur: 1.2, r: 0.75, g: 0.7, b: 0.6 }); } }

// ---------- dag en nacht ----------
const LUCHT_DAG = new THREE.Color(0x58a8e0), LUCHT_NACHT = new THREE.Color(0x0b1530), RAND_DAG = new THREE.Color(0xd2ecf5), RAND_NACHT = new THREE.Color(0x1d2a48);
let feestLicht = 0, muziek = null;
function zetLicht() {
  const d = Math.max(donker(spel.uur), feestLicht * 0.4), u = spel.uur; // tijdens een feest wordt het even schemerig, zodat het vuur gloeit
  const zonHoek = (u - 6) / 12 * Math.PI; // 6 uur op, 18 uur onder
  w.zon.intensity = 2.7 * (1 - d) + 0.12; w.hemel.intensity = 1.9 * (1 - d) + 0.35;
  w.zon.color.setHSL(0.1, 0.6, 0.65 + 0.25 * Math.sin(Math.max(0, Math.min(Math.PI, zonHoek))));
  w.hemel.color.copy(new THREE.Color(0xe4f1ff)).lerp(new THREE.Color(0x4a5a90), d);
  w.luchtMat.uniforms.boven.value.copy(LUCHT_DAG).lerp(LUCHT_NACHT, d); w.luchtMat.uniforms.rand.value.copy(RAND_DAG).lerp(RAND_NACHT, d);
  w.scene.fog.color.copy(RAND_DAG).lerp(RAND_NACHT, d);
  w.zonRichting = { x: -Math.cos(zonHoek) * 20, y: 8 + Math.sin(Math.max(0.15, zonHoek)) * 26, z: 10 };
  for (const o of gebouwObj.values()) if (o.licht) o.licht.intensity = 40 * (0.25 + d) * (0.85 + Math.random() * 0.3); w.zeeMat.uniforms.uLicht.value = 1 - d * 0.72;
  const klok = $('klok'); const nacht = d > 0.5; klok.classList.toggle('nacht', nacht);
  if (klok.dataset.n !== String(nacht) + spel.dag) { klok.dataset.n = String(nacht) + spel.dag; klok.querySelector('.ic').innerHTML = ic(nacht ? 'maan' : 'zon'); klok.querySelector('b').innerHTML = '<span class="dagWoord">Day </span>' + spel.dag; }
}
function stapKampvuur(dt) {
  const v = spel.gebouwen.find(g => g.type === 'kampvuur' && g.klaar); if (!v) return;
  const y = eiland.hoogte(v.x, v.z) + 0.3;
  if (Math.random() < dt * 22) w.vlam.zet({ x: v.x + (Math.random() - 0.5) * 0.6, y: y + Math.random() * 0.2, z: v.z + (Math.random() - 0.5) * 0.6, vy: 0.9 + Math.random() * 0.5, maat: 0.7, hoog: 1.5, krimp: true, duur: 0.6, r: 1, g: 0.5 + Math.random() * 0.3, b: 0.1 });
  if (Math.random() < dt * 4) w.rook.zet({ x: v.x, y: y + 1.2, z: v.z, vx: 0.2, vy: 0.7, maat: 0.8, groei: 2, vervaag: true, duur: 3.5, r: 0.5, g: 0.5, b: 0.5 });
}
// ---------- de spellus ----------
let rest = 0, bewaarKlok = 0, nachtKlok = 0;
function stapSpel(dt) {
  if (!spel) return;
  if (intro) { zetLicht(); return; } // de intro regisseert zelf
  rest += dt * (window.aang.snel || 1); while (rest >= 0.05) { rest -= 0.05; for (const ev of stap(spel, eiland, 0.05)) verwerk(ev); }
  for (const m of spel.mensen) {
    const f = mensBeeld.get(m.id); if (!f) continue;
    const y = eiland.hoogte(m.x, m.z);
    f.groep.visible = !m.binnen; // in de mijn
    f.groep.position.x += (m.x - f.groep.position.x) * Math.min(1, dt * 12); f.groep.position.z += (m.z - f.groep.position.z) * Math.min(1, dt * 12); f.groep.position.y = y;
    if (typeof m.vaart === 'string') { const o = zee?.sloepen.get(m.vaart); if (o) { f.groep.position.set(o.position.x + Math.sin(f.groep.id) * 0.2, o.position.y + 0.25, o.position.z + (f.groep.id % 3 - 1) * 0.6); f.groep.rotation.y = o.rotation.y; speel(f, 'SitDown'); zetGereedschap(m); continue; } }
    if (m.vaart && zee?.boot) { const p = zee.dek(spel.mensen.filter(q => q.vaart === true).indexOf(m)); f.groep.position.set(p.x, p.y, p.z); f.groep.rotation.y = p.kijk; speel(f, 'Idle'); zetGereedschap(m); continue; }
    if (m.kijk !== undefined) { let d = m.kijk - f.groep.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.groep.rotation.y += d * Math.min(1, dt * 10); }
    const a = { loopt: ['Walk', 1.25], draagt: ['Walk_Carry', 1], hakt: [null, 1], pakt: ['PickUp', 1.3], zit: ['SitDown', 1], bouwt: ['Punch', 1], zaagt: ['Punch', 1.4], vecht: ['Punch', 1.6], rent: ['Run', 1.2], schoffelt: ['SwordSlash', 0.9], melkt: ['SitDown', 1], vist: ['Idle', 1], waadt: ['Walk', 0.75], loert: ['Idle', 0.6], gooit: [null, 1], tilt: ['Victory', 1], danst: ['Run', 0.75], juicht: ['Victory', 1.1], duwt: ['Punch', 1.1], roostert: ['SitDown', 1] }[m.actie] || ['Idle', 1];
    const hop = m.actie === 'danst' || m.actie === 'juicht' ? Math.abs(Math.sin(performance.now() / 190 + m.id.charCodeAt(0))) * (m.actie === 'danst' ? 0.22 : 0.4) : 0; f.groep.position.y = y + hop;
    if (a[0]) speel(f, a[0], m.actie === 'juicht' ? { snel: a[1], eenmaal: false } : { snel: a[1] }); draag(m); zetGereedschap(m);
  }
  for (const r of ringen) { const m = spel.mensen.find(x => x.id === r.id); r.mesh.position.set(m.x, eiland.hoogte(m.x, m.z) + 0.06, m.z); }
  for (const o of gebouwObj.values()) if (!o.g.klaar || !o.klaarGezien || o.groei || o.g.verbouw !== undefined) { werkGebouwBij(o); if (o.g.klaar) o.klaarGezien = true; }
  // het beeld wordt al donker vlak voor de nacht wordt overgeslagen, zodat je de sprong in licht niet ziet
  if (spel.uur > AVOND - 0.03) $('nachtOver').classList.add('aan');
  stapVallend(dt); stapTrillen(dt); stapVisjes(dt); stapRooster(dt); stapNood(dt); ontdek?.stap(spel, dt); akkers?.stap(spel, dt); zee?.stap(spel, dt); land?.stap(spel, dt); strand?.stap(spel, dt); feestLicht += ((spel.feest ? 1 : 0) - feestLicht) * Math.min(1, dt * 0.9); { const h = spel.landing ? 1.04 : 0.78; if (Math.abs(w.kijk.hoek - h) > 0.002) w.kijk.hoek += (h - w.kijk.hoek) * Math.min(1, dt * 2); } /* bij een kamp meer van boven: dan zie je tussen de bomen door */ if (spel.boot && !w.kijk.breed) w.kijk.breed = 250;
  if (zichtVers) { zichtVers = false; mist.bezig = true; beeld.zetZicht((x, z) => gezien(spel, eiland, x, z)); }
  mist?.stap(spel.gezien, dt, w.zeeMat.uniforms.uLicht.value);
  for (const g of spel.gebouwen) if (g.klaar && g.type === 'smidse' && Math.random() < dt * 3) w.rook.zet({ x: g.x + 0.9, y: eiland.hoogte(g.x, g.z) + 4.4, z: g.z, vx: 0.2, vy: 0.9, maat: 0.7, groei: 2, vervaag: true, duur: 3.5, r: 0.45, g: 0.45, b: 0.47 }); for (const f of mensBeeld.values()) zetSpeerSchaal(f); stapKampvuur(dt); zetLicht();
  bewaarKlok -= dt; if (bewaarKlok <= 0) { bewaarKlok = 5; bewaar(); }
}
// ---------- honger en dorst: een wolkje boven het hoofd (geen tekst) ----------
const wolkMat = {};
function wolkje(wat, nood, ster) {
  const k = wat + nood + !!ster; if (wolkMat[k]) return wolkMat[k];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  g.fillStyle = nood ? '#ffe9e4' : '#ffffff'; g.strokeStyle = nood ? '#d8402c' : '#5d9c3c'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(50, 104); g.lineTo(64, 126); g.lineTo(78, 104); g.fill(); g.stroke(); g.beginPath(); g.arc(64, 58, 50, 0, 6.3); g.fill(); g.stroke();
  const im = new Image(); im.onload = () => { g.drawImage(im, 24, 18, 80, 80); if (ster) { g.fillStyle = '#f2b632'; g.strokeStyle = '#7a5200'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 21; g.lineTo(96 + Math.cos(a) * r, 88 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); } t.needsUpdate = true; }; im.src = BEELD[wat];
  return wolkMat[k] = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false });
}
function stapNood(dt) {
  const nu = performance.now() / 1000;
  for (const m of spel.mensen) {
    const f = mensBeeld.get(m.id); if (!f) continue;
    f.mixer.timeScale = tempo(m); // wie honger of dorst heeft beweegt ook zichtbaar trager
    const heeft = m.gewond ? 'gewond' : m.honger && m.dorst ? (Math.floor(nu / 1.5) % 2 ? 'eten' : 'water') : m.honger ? 'eten' : m.dorst ? 'water' : null;
    if (f.hap) { f.hap.t -= dt; if (f.hap.t <= 0) f.hap = null; }
    const wat = heeft || f.hap?.wat;
    if (!wat) { if (f.wolk) f.wolk.visible = false; continue; }
    if (!f.wolk) { f.wolk = new THREE.Sprite(); f.wolk.renderOrder = 9; f.wolk.center.set(0.5, 0); f.groep.add(f.wolk); }
    f.wolk.visible = true; f.wolk.material = wolkje(wat, !!heeft, !heeft && f.hap.ster); const s = heeft ? 0.95 : 0.8 * Math.min(1, f.hap.t * 3); f.wolk.scale.set(s, s, 1); f.wolk.position.y = 2 + Math.sin(nu * 2.5 + m.x) * 0.05;
  }
  // de voorraad kleurt oranje als er geen volle maaltijd meer is, en rood als er iemand tekortkomt
  for (const [g, nood] of [['eten', 'honger'], ['water', 'dorst']]) { const el = document.querySelector(`#voorraad .gs[data-g="${g}"]`), tekort = spel.mensen.some(m => m[nood]); el.classList.toggle('nood', tekort); el.classList.toggle('bijna', !tekort && (spel.voorraad[g] || 0) < spel.mensen.length); }
}
const persoonIn = (id) => spel.mensen.find(m => m.id === id);
// iets gevonden: een plaatje linksonder; tik erop en je kijkt er meteen naartoe
let vondstKlok = 0;
// een hogere toren: er zijn wolken weg op de zeekaart. Tik op het plaatje en je ziet de kaart
function toonWolken() { if (!spel.boot) return; toonVondst({ wat: 'kaart', x: 0, z: 0 }, 40000); $('vondst').onclick = () => { $('vondst').classList.add('verborgen'); besturing.bootRing(true); }; }
function toonVondst(ev, duur = 15000) { const k = $('vondst'); k.innerHTML = `<img src="${BEELD['v_' + ev.wat]}" alt="Found">`; k.onclick = () => { w.zetKijk(ev.x, ev.z + 1, 26); k.classList.add('verborgen'); }; k.classList.remove('verborgen'); clearTimeout(vondstKlok); vondstKlok = setTimeout(() => k.classList.add('verborgen'), duur); }
function verwerk(ev) {
  switch (ev.t) {
    case 'at': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: ev.wat, t: ev.wat === 'eten' ? 1.6 : 2.4 }; werkVoorraadBij(); break; }
    case 'zicht': zichtVers = true; break;
    case 'gevonden': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: 'v_' + ev.wat, t: 5 }; geluid.speel('juich', { volume: 0.4 }); zeg(ev.id, 'klaar'); toonVondst(ev); break; }
    case 'allesgezien': zeg(ev.id, 'klaar'); break;
    case 'instap': geluid.speel('kraak', { volume: 0.3 }); break;
    case 'afvaart': geluid.speel('bel', { volume: 0.5 }); w.volg = () => spel.boot.fase === 'vaart' ? spel.boot : null; w.doelKijk = null; break;
    case 'voorKust': { const p = eiland.eilanden[ev.id]; w.volg = null; besturing?.landMenu(); w.zetKijk(p.x, p.z + 4, innerWidth < innerHeight ? 74 : 52); break; }
    case 'aanLand': { geluid.speel('juich', { volume: 0.2 }); besturing?.landMenu(); w.zetKijk(ev.x, ev.z - 2, innerWidth < innerHeight ? 34 : 28); break; }
    case 'hulp': werkVoorraadBij(); if (ev.soort === 'hoorn') { geluid.speel('hoorn', { volume: 0.55, toon: 1.2 }); land.golf(ev.x, ev.z); } else geluid.speel(ev.soort === 'rook' ? 'sis' : 'val', { volume: 0.5 }); besturing?.landMenu(); break;
    case 'hoortIets': geluid.speel('ui_open', { volume: 0.4, toon: 0.7 }); break;
    case 'betrapt': geluid.speel('hoorn', { volume: 0.7 }); werkVoorraadBij(); besturing?.landMenu(); for (const [g, n] of Object.entries(ev.kwijt)) { const m = spel.mensen.find(m => m.taak?.landt); if (m && n) { const f = mensBeeld.get(m.id); if (f) f.hap = { wat: g, t: 3 }; } } break;
    case 'kampVan': geluid.speel('juich', { volume: 0.7 }); werkVoorraadBij(true); besturing?.landMenu(); zeg(spel.mensen.find(m => eilandBij(m) === ev.id)?.id || 'henk', 'klaar'); break;
    case 'kampKwijt': geluid.speel('hoorn', { volume: 0.5, toon: 0.8 }); break;
    case 'aangespoeld': geluid.speel('plons', { volume: 0.35 }); toonVondst({ wat: ev.soort, x: ev.x, z: ev.z }, 30000); break;
    case 'netUit': geluid.speel('zoef', { volume: 0.6 }); strand.net(ev.x, ev.z); setTimeout(() => plonsje(ev.x, ev.z, 16), 600); break;
    case 'netBinnen': geluid.speel('spartel', { volume: 0.7 }); plonsje(ev.x, ev.z, 14); break;
    case 'geholpen': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: 'vis', ster: true, t: 5 }; geluid.speel('plons', { volume: 0.4 }); zeg(ev.id, 'klaar'); break; }
    case 'opgegraven': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: Object.keys(ev.pak)[0], ster: true, t: 4 }; geluid.speel('juich', { volume: 0.4 }); werkVoorraadBij(true); werkHoutstapelBij(); stof(ev.x, ev.z); break; }
    case 'kruis': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: 'schatkruis', t: 5 }; geluid.speel('munten', { volume: 0.4 }); toonVondst({ wat: 'kruis', x: ev.x, z: ev.z }, 60000); break; }
    case 'feest': werkVoorraadBij(); geluid.speel('juich', { volume: 0.6 }); try { muziek?.stop(); } catch { } muziek = geluid.speel('feest', { volume: 0.75, variatie: 0 }); besturing?.wis(); w.volg = null; w.zetKijk(ev.x, ev.z - 0.5, innerWidth < innerHeight ? 22 : 18); break;
    case 'feestKlaar': try { muziek?.stop(); } catch { } muziek = null; geluid.speel('juich', { volume: 0.6 }); for (const f of mensBeeld.values()) f.hap = { wat: 'rum', ster: true, t: 4 }; break;
    case 'zeekist': toonVondst({ wat: 'zeekist', x: ev.x, z: ev.z }, 30000); zetKisten(); break;
    case 'schat': { geluid.speel('juich', { volume: 0.6 }); const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: 'v_boot', ster: true, t: 6 }; werkVoorraadBij(true); stof(ev.x, ev.z); zeg(ev.id, 'klaar'); break; }
    case 'geland': geluid.speel('juich', { volume: 0.3 }); zeg(spel.mensen.find(m => eilandBij(m) === ev.plaats)?.id, 'klaar'); break;
    case 'bezoek': ruilMenu(ev.stam); break;
    case 'geruild': geluid.speel('munten', { volume: 0.5 }); werkVoorraadBij(true); werkHoutstapelBij(); break;
    case 'vrede': geluid.speel('juich', { volume: 0.6 }); break;
    case 'erbij': { const m = persoonIn(ev.id), f = maakMens(m); f.groep.position.set(m.x, eiland.hoogte(m.x, m.z), m.z); f.hap = { wat: 'p_' + ev.id, ster: true, t: 6 }; geluid.speel('juich', { volume: 0.5 }); zeg(ev.id, 'kies'); break; }
    case 'overval': geluid.speel('hoorn', { volume: 0.7 }); toonVondst({ wat: 'overval', x: ev.x, z: ev.z - 6 }, 40000); break;
    case 'gestolen': geluid.speel('val', { volume: 0.4 }); werkVoorraadBij(); break;
    case 'terug': werkVoorraadBij(true); break;
    case 'verjaagd': geluid.speel('val', { volume: 0.6, toon: 1.2 }); stof(ev.x, ev.z); break;
    case 'torenschot': geluid.speel('zoef', { volume: 0.5 }); zee.torenschot(ev); break;
    case 'overvalKlaar': if (!ev.kwijt) geluid.speel('juich', { volume: 0.4 }); break;
    case 'zaad': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: 'oogst', ster: true, t: 5 }; geluid.speel('juich', { volume: 0.35 }); zeg(ev.id, 'klaar'); break; }
    case 'akker': geluid.speel(ev.werk === 'giet' ? 'water' : 'schep', { volume: ev.werk === 'giet' ? 0.2 : 0.35, variatie: 0.12 }); if (ev.werk !== 'giet') for (let i = 0; i < 5; i++) w.stof.zet({ x: ev.x, y: eiland.hoogte(ev.x, ev.z) + 0.15, z: ev.z, vx: (Math.random() - 0.5) * 1.6, vy: 1 + Math.random(), vz: (Math.random() - 0.5) * 1.6, zw: 8, maat: 0.09, duur: 0.6, r: 0.36, g: 0.23, b: 0.12 }); break;
    case 'gezaaid': werkVoorraadBij(); break;
    case 'verbeterd': { werkVoorraadBij(); const o = gebouwObj.get(ev.gebouw); if (o) { werkGebouwBij(o); for (let i = 0; i < 3; i++) stof(o.g.x + (i - 1) * 2, o.g.z + 2); } if (ev.type === 'toren') toonWolken(); zeg(ev.id, 'klaar'); geluid.speel('juich', { volume: 0.5 }); break; }
    case 'graaft': geluid.speel(ev.wat === 'klei' ? 'schep' : ev.wat === 'eten' ? 'kraak' : 'steen', { volume: 0.22, variatie: 0.15 }); break;
    case 'inPost': geluid.speel('kraak', { volume: 0.2, variatie: 0.1 }); break;
    case 'lading': werkVoorraadBij(true); geluid.speel('munten', { volume: 0.35 }); break;
    case 'geoogst': geluid.speel('munten', { volume: 0.3 }); break;
    case 'voert': werkVoorraadBij(); break;
    case 'melkt': geluid.speel('melk', { volume: 0.4, variatie: 0.05 }); break;
    case 'getemd': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: 'tem', ster: true, t: 4 }; geluid.speel('juich', { volume: 0.3 }); break; }
    case 'geboren': geluid.speel('juich', { volume: 0.25 }); break;
    case 'schept': geluid.speel('water', { volume: 0.4, variatie: 0.08 }); break;
    case 'diep': geluid.speel('steen', { volume: 0.18, toon: 0.7, variatie: 0.15 }); break;
    case 'jachtworp': { const f = mensBeeld.get(ev.id), m = persoonIn(ev.id); geluid.speel('zoef', { volume: 0.7, variatie: 0.1 }); if (f) { speel(f, 'SwordSlash', { snel: 1.4 }); f.huidig?.setLoop(THREE.LoopOnce); } ontdek.worp(m, ev); break; }
    case 'stoot': geluid.speel('val', { volume: 0.6 }); { const f = mensBeeld.get(ev.id); if (f) speel(f, 'RecieveHit', { eenmaal: true }); } break;
    case 'geslacht': { const d = spel.dieren.find(d => d.id === ev.dier); if (d) d.weg = true; break; }
    case 'genezen': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: 'gewond', t: 2.5 }; break; }
    case 'gemaakt': { const f = mensBeeld.get(ev.voor); if (f) { f.hap = { wat: ev.wat, t: 3 }; } geluid.speel('munten', { volume: 0.35 }); zeg(ev.id, 'klaar'); if (besturing?.gekozen.length) toonGekozen(besturing.gekozen); break; }
    case 'geleerd': { const f = mensBeeld.get(ev.id); if (f) f.hap = { wat: { vis: 'vis', bouw: 'hamer', rooster: 'g_kampvuur', zaag: 'planken', wrak: 'hout', akker: 'akker', herder: 'tem' }[ev.soort] || 'vis', ster: true, t: 5 }; geluid.speel('juich', { volume: 0.3 }); break; }
    case 'zaaghout': werkVoorraadBij(); break;
    case 'zaag': geluid.speel('zaag', { volume: 0.35, variatie: 0.08 }); for (let i = 0; i < 6; i++) w.stof.zet({ x: ev.x, y: eiland.hoogte(ev.x, ev.z) + 0.9, z: ev.z, vx: (Math.random() - 0.5) * 1.5, vy: 0.8 + Math.random(), vz: (Math.random() - 0.5) * 1.5, zw: 6, maat: 0.07, duur: 0.9, r: 0.93, g: 0.76, b: 0.48 }); break;
    case 'planken': werkVoorraadBij(true); geluid.speel('kraak', { volume: 0.25, toon: 1.2 }); break;
    case 'water': werkVoorraadBij(true); plons3(ev.x, ev.z); break;
    case 'slag': geluid.speel('bijl', { volume: 0.4, variatie: 0.15 }); { const f = mensBeeld.get(ev.id); if (f) { const c = f.clips.SwordSlash; if (c) { const ac = f.acties.SwordSlash || (f.acties.SwordSlash = f.mixer.clipAction(c)); ac.reset(); ac.setLoop(THREE.LoopOnce); ac.clampWhenFinished = false; ac.timeScale = Math.max(1, c.duration / 0.85); if (f.huidig && f.huidig !== ac) ac.crossFadeFrom(f.huidig, 0.1, false); ac.play(); f.huidig = ac; } } trillen.set(ev.boom, 0.35); } { const b = eiland.planten.bomen.find(x => x.id === ev.boom); if (b) for (let i = 0; i < 4; i++) w.stof.zet({ x: b.x, y: eiland.hoogte(b.x, b.z) + 0.9, z: b.z, vx: (Math.random() - 0.5) * 2, vy: 1.5 + Math.random(), vz: (Math.random() - 0.5) * 2, zw: 8, maat: 0.08, duur: 0.8, r: 0.85, g: 0.65, b: 0.4 }); } break;
    case 'tik': geluid.speel('steen', { volume: 0.45, variatie: 0.15 }); for (let i = 0; i < 4; i++) w.stof.zet({ x: ev.x, y: eiland.hoogte(ev.x, ev.z) + 0.8, z: ev.z, vx: (Math.random() - 0.5) * 2, vy: 1.5 + Math.random(), vz: (Math.random() - 0.5) * 2, zw: 8, maat: 0.08, duur: 0.8, r: 0.6, g: 0.6, b: 0.6 }); break;
    case 'timmer': geluid.speel(spel.gebouwen.find(g => g.id === persoonIn(ev.id)?.taak?.gebouw)?.type === 'smidse' && persoonIn(ev.id).taak.soort === 'maak' ? 'aambeeld' : 'hamer', { volume: 0.35, variatie: 0.12 }); break;
    case 'valt': boomValt(ev); break;
    case 'pakt': {
      if (ev.wrak) zetWrak();
      if (ev.rots && (spel.gemijnd[ev.rots] || 0) >= STEEN_PER_ROTS) { beeld.verbergBoom(ev.rots); stof(...(r => [r.x, r.z])(eiland.rotsen.find(r => r.id === ev.rots))); }
      break;
    }
    case 'loer': visjes(ev.id, ev.x, ev.z); break;
    case 'worp': gooiSpeer(ev); break;
    case 'vangst': case 'mis': speerTerug(ev); break;
    case 'rooster': roosterBegin(ev); werkVoorraadBij(); break;
    case 'geroosterd': roosterKlaar(ev); werkVoorraadBij(true); break;
    case 'klaarRoosteren': zeg(ev.id, 'klaar'); break;
    case 'gebracht': geluid.speel(ev.wat === 'steen' ? 'steen' : 'kraak', { volume: 0.4 }); werkVoorraadBij(true); werkHoutstapelBij(); break;
    case 'open': geluid.speel('kraak', { volume: 0.5, toon: 1.3 }); zetKisten(); break;
    case 'uitgepakt': geluid.speel('munten', { volume: 0.4 }); werkVoorraadBij(true); if (besturing?.gekozen.length) toonGekozen(besturing.gekozen); break;
    case 'klaar': { werkVoorraadBij(); const o = gebouwObj.get(ev.gebouw); if (o) { werkGebouwBij(o); stof(o.g.x, o.g.z); } zeg(ev.id, 'klaar'); geluid.speel('juich', { volume: 0.25 }); if (ev.type === 'kampvuur') zetStapelsOpnieuw(); if (ev.type === 'toren') toonWolken(); break; }
    case 'nacht': { const o = $('nachtOver'); o.classList.add('aan'); clearTimeout(nachtKlok); nachtKlok = setTimeout(() => o.classList.remove('aan'), 1100);
      // wie een bed had, laat dat 's ochtends even zien
      for (const m of spel.mensen) { const f = mensBeeld.get(m.id); if (f && m.slaap) f.hap = { wat: m.slaap === 'hut' ? 'g_hut' : 'g_schuilplek', t: 4.5 }; } break; }
  }
}
// ---------- speervissen: visjes in het water, de worp, de vangst ----------
const VISMAT = new THREE.MeshBasicMaterial({ color: 0x0b3a4a, transparent: true, opacity: 0.5, depthWrite: false });
const visBeeld = new Map(); // persoon → { visjes: [], speer, x, z }
function visjes(id, x, z) {
  let v = visBeeld.get(id); if (!v) { v = { visjes: [] }; visBeeld.set(id, v); }
  v.x = x; v.z = z;
  // één vis per visser (Bob 21-12: geen draaimolen), een schim net onder het wateroppervlak (de zee is niet doorzichtig)
  if (!v.visjes.length) {
    const o = w.kloon('fish'); o.traverse(c => { if (c.isMesh) c.material = VISMAT; }); o.scale.set(2.4, 0.15, 2.4); o.renderOrder = 3; w.groep.add(o);
    const h = Math.random() * 6.28; v.visjes.push({ o, x: x + Math.cos(h) * 3.5, z: z + Math.sin(h) * 3.5, h: h + Math.PI, sn: 0.5, draai: 0, klok: 0, vlucht: 0 });
  }
}
// een vis zwemt zoals een vis: rechtuit met kleine bochten, af en toe even stil of een spurt, en blijft in de buurt en in het water
function stapVis(f, cx, cz, dt) {
  f.klok -= dt;
  if (f.klok <= 0) { f.klok = 0.6 + Math.random() * 1.6; f.draai = (Math.random() - 0.5) * 1.6; f.doelSn = Math.random() < 0.15 ? 0.05 : 0.35 + Math.random() * 0.6; }
  const naar = Math.atan2(cz - f.z, cx - f.x), ver = Math.hypot(cx - f.x, cz - f.z);
  let d = naar - f.h; d = Math.atan2(Math.sin(d), Math.cos(d));
  f.h += (f.draai + (ver > 1.6 ? d * Math.min(2, ver - 1.6) : 0)) * dt;
  let sn = f.vlucht > 0 ? 3.2 : (f.doelSn ?? 0.5); if (f.vlucht > 0) f.vlucht -= dt; f.sn += (sn - f.sn) * Math.min(1, dt * 3);
  const nx = f.x + Math.cos(f.h) * f.sn * dt, nz = f.z + Math.sin(f.h) * f.sn * dt;
  if (eiland.hoogte(nx, nz) > ZEE - 0.15) f.h += Math.PI * dt * 4; else { f.x = nx; f.z = nz; } // te ondiep: omdraaien
  const kwispel = Math.sin(performance.now() / (f.sn > 1 ? 45 : 110)) * 0.18;
  f.o.position.set(f.x, ZEE + 0.015, f.z); f.o.rotation.y = -f.h + kwispel;
}
function stapVisjes(dt) {
  for (const [id, v] of visBeeld) {
    const m = spel.mensen.find(p => p.id === id), bezig = m?.taak?.soort === 'vis' && m.taak.fase !== 'terug';
    if (!bezig) { for (const f of v.visjes) w.groep.remove(f.o); if (v.speer) w.groep.remove(v.speer); if (v.til) w.groep.remove(v.til.sp); visBeeld.delete(id); const fb = mensBeeld.get(id); if (fb?.hand) fb.hand.visible = true; continue; }
    for (const f of v.visjes) stapVis(f, v.x, v.z, dt);
    if (v.vlucht) {
      const q = v.vlucht; q.t += dt; const p = Math.min(1, q.t / 0.45);
      const pos = new THREE.Vector3().lerpVectors(q.van, q.naar, p); pos.y += Math.sin(p * Math.PI) * 1.1;
      const voor = new THREE.Vector3().lerpVectors(q.van, q.naar, Math.min(1, p + 0.02)); voor.y += Math.sin(Math.min(1, p + 0.02) * Math.PI) * 1.1;
      const dir = voor.sub(pos).normalize(); if (dir.lengthSq() > 0) v.speer.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      v.speer.position.copy(pos).addScaledVector(dir, -SPEER_M * 0.85); // de punt vooraan
      if (p >= 1) {
        v.vlucht = null; plonsje(q.naar.x, q.naar.z, q.raak ? 18 : 10); geluid.speel('plons', { volume: q.raak ? 0.6 : 0.4, variatie: 0.2 });
        // blijft schuin in het water staan; bij raak spartelt er een vis aan de punt
        v.speer.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-dir.x * 0.4, -1, -dir.z * 0.4).normalize()); v.speer.position.set(q.naar.x + dir.x * 0.5, ZEE + SPEER_M * 0.6, q.naar.z + dir.z * 0.5);
        if (q.raak) { const vis = aanSpeer(v.speer); v.vis = vis; const weg = v.visjes.pop(); if (weg) w.groep.remove(weg.o); geluid.speel('spartel', { volume: 0.5 }); }
      }
    }
    if (v.vis) v.vis.rotation.y = Math.sin(performance.now() / 70) * 0.35;
    if (v.til) {
      const q = v.til, fb = mensBeeld.get(id); q.t += dt; const k = m.kijk || 0, op = Math.min(1, q.t / 0.4);
      q.sp.position.set(m.x + Math.sin(k) * 0.35 + Math.cos(k) * 0.25, Math.max(eiland.hoogte(m.x, m.z), ZEE - 0.4) + 0.4 + op * 0.6, m.z + Math.cos(k) * 0.35 - Math.sin(k) * 0.25); q.sp.rotation.set(0, -k, Math.sin(q.t * 6) * 0.06);
      q.vis.rotation.y = Math.sin(performance.now() / 60) * 0.4;
      if (m.taak.fase !== 'optillen') { w.groep.remove(q.sp); v.til = null; if (fb?.hand) fb.hand.visible = true; }
    }
  }
}
// de vis aan de speer rijgen: de speer gaat dwars door de zij, het midden van de vis op de as, de stenen punt steekt erboven uit
function aanSpeer(sp) {
  const sc = sp.scale.y, vis = w.kloon('fish'), g = new THREE.Group(); vis.scale.setScalar(2.7 / sc); vis.rotation.x = -Math.PI / 2;
  vis.position.z = 0.053 * 2.7 / sc; // het model staat op zijn buik: zo komt het midden op de speer
  g.add(vis); g.position.y = 0.8 * SPEER_M / sc; sp.add(g); return g;
}
function plons3(x, z) { for (let i = 0; i < 6; i++) w.stof.zet({ x, y: eiland.hoogte(x, z) + 1.1, z, vx: Math.random() - 0.5, vy: 1.5 + Math.random(), vz: Math.random() - 0.5, zw: 8, maat: 0.1, duur: 0.6, r: 0.6, g: 0.85, b: 1 }); } // druppels in de regenton
function plonsje(x, z, n) { for (let i = 0; i < n; i++) { const h = Math.random() * 6.28, s = Math.random() * 1.2; w.stof.zet({ x, y: ZEE + 0.05, z, vx: Math.cos(h) * s, vy: 1.5 + Math.random() * 2, vz: Math.sin(h) * s, zw: 9, maat: 0.15 + Math.random() * 0.2, groei: 0.5, vervaag: true, duur: 0.7, r: 0.92, g: 0.96, b: 1 }); } }
function gooiSpeer(ev) {
  const f = mensBeeld.get(ev.id), m = spel.mensen.find(p => p.id === ev.id); if (!f || !m) return;
  let v = visBeeld.get(ev.id); if (!v) { visjes(ev.id, ev.x, ev.z); v = visBeeld.get(ev.id); }
  if (f.hand) f.hand.visible = false; geluid.speel('zoef', { volume: 0.7, variatie: 0.1 });
  speel(f, 'SwordSlash', { snel: 1.4 }); f.huidig?.setLoop(THREE.LoopOnce);
  if (v.speer) w.groep.remove(v.speer); v.speer = speer(); w.groep.add(v.speer); v.vis = null;
  const vis = v.visjes[0]; if (vis) { if (ev.raak) { vis.x = ev.x; vis.z = ev.z; } else { vis.vlucht = 1.2; vis.h = Math.atan2(vis.z - ev.z, vis.x - ev.x); } }
  const k = m.kijk || 0, y = eiland.hoogte(m.x, m.z);
  v.vlucht = { t: 0, raak: ev.raak, van: new THREE.Vector3(m.x + Math.sin(k) * 0.3, Math.max(y, ZEE) + 1.6, m.z + Math.cos(k) * 0.3), naar: new THREE.Vector3(ev.x, ZEE - 0.1, ev.z) };
}
function speerTerug(ev) {
  const v = visBeeld.get(ev.id), f = mensBeeld.get(ev.id); if (!v || !f) return;
  if (v.speer) { w.groep.remove(v.speer); v.speer = null; } v.vlucht = null; v.vis = null;
  if (f.hand) {
    f.hand.visible = true;
    // gevangen: de vis aan de punt van de speer in de hand, en omhoog ermee (Victory)
    // gevangen: de speer met de vis aan de punt rechtop omhoog, goed zichtbaar (los van de hand)
    if (ev.t === 'vangst') { f.hand.visible = false; const sp = speer(), vis = aanSpeer(sp); w.groep.add(sp); v.til = { sp, vis, t: 0 }; geluid.speel('spartel', { volume: 0.6 }); }
  }
  plonsje(ev.x, ev.z, 8);
}
// ---------- roosteren aan het kampvuur ----------
const roosterBeeld = new Map();
function roosterBegin(ev) {
  const oud = roosterBeeld.get(ev.id); if (oud) w.groep.remove(oud.o);
  const g = new THREE.Group(), vis = w.kloon(ev.wat === 'vlees' ? 'z_vlees' : 'fish'); vis.scale.setScalar(ev.wat === 'vlees' ? 0.9 : 2.4); vis.rotation.z = Math.PI / 2; g.add(vis);
  const stok = w.kloon('log'); stok.scale.set(0.3, 0.3, 1.1); stok.rotation.y = Math.PI / 2; g.add(stok);
  g.position.set(ev.x, eiland.hoogte(ev.x, ev.z) + 0.75, ev.z); w.groep.add(g); roosterBeeld.set(ev.id, { o: g, vis, t: 0 });
  geluid.speel('sis', { volume: 0.55, variatie: 0.05 });
}
function roosterKlaar(ev) { const r = roosterBeeld.get(ev.id); if (r) { w.groep.remove(r.o); roosterBeeld.delete(ev.id); } geluid.speel('munten', { volume: 0.3 }); }
function stapRooster(dt) {
  for (const [id, r] of roosterBeeld) {
    const m = spel.mensen.find(p => p.id === id); if (m?.taak?.soort !== 'rooster') { w.groep.remove(r.o); roosterBeeld.delete(id); continue; }
    r.t += dt; r.o.rotation.x = r.t * 2.5; // draaien boven het vuur, en langzaam bruin worden
    r.vis.traverse(c => { if (c.isMesh) { if (!c.userData.eigen) { c.material = c.material.clone(); c.userData.eigen = true; c.userData.kleur = c.material.color.clone(); } c.material.color.copy(c.userData.kleur).lerp(new THREE.Color(0x5a3418), Math.min(1, r.t / 6)); } });
  }
}
function werkVoorraadBij(plop) {
  { const el = document.querySelector('#voorraad .gs[data-g="eten"] .rauw'), n = (spel.voorraad.vis || 0) + (spel.voorraad.vlees || 0); if (el) { el.textContent = n; el.classList.toggle('verborgen', n < 1); } }
  // planken pas in de balk als er een zagerij is
  const plank = spel.voorraad.planken > 0 || spel.gebouwen.some(g => g.type === 'zagerij' && g.klaar); document.querySelector('#voorraad .gs[data-g="planken"]').classList.toggle('verborgen', !plank); document.querySelector('#voorraad .gs[data-g="ijzer"]').classList.toggle('verborgen', !(spel.voorraad.ijzer > 0 || spel.gevonden?.mijn)); document.querySelector('#voorraad .gs[data-g="klei"]').classList.toggle('verborgen', !(spel.voorraad.klei > 0 || spel.gebouwen.some(g => g.type === 'post')));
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
  w.leeg(); mensBeeld.clear(); kampObj.hout = []; kampObj.steen = []; kistObj.clear(); wrakObj.clear(); stronken.length = 0; gebouwObj.clear(); vallend.length = 0; ringen = [];
  werkBij(spel, eiland); beeld = new EilandBeeld(w, eiland); mist = new Mist(kaart(eiland), eiland, CEL); mist.stap(spel.gezien, 0, 1, true); zichtVers = true;
  zee = new ZeeBeeld(w, eiland, { figuur, speel, wolkje }); w.kijk.breed = 0; w.volg = null;
  akkers = new AkkerBeeld(w, eiland, wolkje);
  strand = new StrandBeeld(w, eiland, { wolkje });
  land = new LandBeeld(w, eiland, { figuur, speel, wolkje });
  ontdek = new OntdekBeeld(w, eiland, { speel, speer });
  for (const id of spel.gekapt) { beeld.verbergBoom(id); const b = eiland.planten.bomen.find(x => x.id === id); if (b) zetStronk(b); }
  zetKisten(); zetWrak(); werkHoutstapelBij(); for (const g of spel.gebouwen) zetGebouw(g);
  for (const r of eiland.rotsen) if ((spel.gemijnd[r.id] || 0) >= STEEN_PER_ROTS) beeld.verbergBoom(r.id);
  for (const m of spel.mensen) { const f = maakMens(m); f.groep.position.set(m.x, eiland.hoogte(m.x, m.z), m.z); }
  w.kijk.min = 10; w.kijk.max = 140; w.kijk.grens = 85; w.kijk.mx = 0; w.kijk.mz = 0; w.kijk.hoek = 0.78;
  w.zetKijk(spel.kamp.x, spel.kamp.z - 2, innerWidth < innerHeight ? 34 : 26, true); if (spel.landing) { const p = spel.landing.strand || eiland.eilanden[spel.landing.id]; w.kijk.breed = 250; w.zetKijk(p.x, p.z - 3, innerWidth < innerHeight ? 60 : 44, true); }
  w.elkeFrame.add(stapSpel); w.hoogte = eiland.hoogte;
  if (besturing) { besturing.herstart(); return; }
  // wat staat er echt onder de vinger? een kruin, een gebouw of een hert gaat voor de grond erachter (Bob 25-12)
  const raak = (px, py) => {
    const ray = w.straal(px, py), b = beeld.raak(ray); let best = b && { afstand: b.afstand, ding: eiland.planten.bomen.find(x => x.id === b.id) || eiland.rotsen.find(x => x.id === b.id) };
    for (const o of gebouwObj.values()) { const h = ray.intersectObject(o.groep, true)[0]; if (h && (!best || h.distance < best.afstand)) best = { afstand: h.distance, ding: o.g }; }
    return best?.ding && gezien(spel, eiland, best.ding.x, best.ding.z) ? best.ding : null;
  };
  besturing = new Besturing({ raak, w, eiland, spel: () => spel, BEELD, zeg, klik, geluidStart: () => geluid.start(), bevestig, toonGekozen, openBlad, verwerk: (ev) => verwerk(ev), speel: (n, v) => geluid.speel(n, { volume: v }), sleept: () => performance.now() - (w.sleepTijd || 0) < 2500, volg: (f) => { w.volg = f; w.doelKijk = null; }, kist: () => zetKisten(), sluitBlad, groeiMenu, wolk: (id, wat) => { const f = mensBeeld.get(id); if (f && BEELD[wat]) f.hap = { wat, t: 1.8 }; }, prijs: prijsHtml, tekort, schaalVan: (t) => SCHAAL_GEB[t], voorraadBij: () => werkVoorraadBij(), hoeveel: hoeveelHtml, nieuwGebouw: (g) => { zetGebouw(g); } });
  window.aang.besturing = besturing;
  werkVoorraadBij(); zetLicht();
}

// =====================================================================
// INTRO: de schipbreuk
// =====================================================================
let intro = null;
// Bob 20-12: het schip vaart in de storm op een rots en zinkt. Mensen springen van de reling, haaien pakken er een paar,
// de rest zwemt naar de kust. Dan een dronebeeld bij dageraad: ze liggen tussen het wrakhout op het strand, worden wakker
// en kijken elkaar verdwaasd aan. Geen reddingsboten, niemand verschijnt uit het niets.
function speelIntro(klaar) {
  toon('boven', false); besturing?.wis(); w.tik = () => {}; document.body.classList.add('inIntro');
  const el = $('intro'), zwart = $('introZwart'); el.classList.remove('verborgen', 'weg'); $('introTitel').classList.remove('aan'); zwart.classList.remove('aan');
  geluid.start();
  const s = eiland.strand, k = spel.kamp, oudUur = spel.uur, staand = innerWidth < innerHeight;
  const oud = { hoek: w.kijk.hoek, draai: w.kijk.draai, grens: w.kijk.grens, min: w.kijk.min, max: w.kijk.max }; Object.assign(w.kijk, { grens: 400, min: 2, max: 400 });
  const weg = [], mixers = [];
  const zet = (o) => { w.groep.add(o); weg.push(o); return o; };
  const plons = (x, z, n = 14, kracht = 1) => { for (let i = 0; i < n; i++) { const h = Math.random() * 6.28, v = Math.random() * 1.6 * kracht; w.stof.zet({ x, y: ZEE + 0.1, z, vx: Math.cos(h) * v, vy: (2 + Math.random() * 3) * kracht, vz: Math.sin(h) * v, zw: 9, maat: 0.25 + Math.random() * 0.3, groei: 0.6, vervaag: true, duur: 0.9, r: 0.92, g: 0.96, b: 1 }); } };
  // ---- shot 1: het schip, de rots, de mensen aan de reling ----
  const RX = s.x + 6, RZ = s.z + 120;                       // de rots in zee
  const rots = zet(w.kloon('k_rock_single_E')); rots.scale.set(34, 30, 30); rots.position.set(RX, ZEE - 1.2, RZ); rots.rotation.y = 0.6;
  const SCH = 2, LANG = 10.64 * SCH, BREED = 2.38 * SCH, RELING = 2.9 * SCH; // dek op 2,9 (gemeten in het model)
  const schip = new THREE.Group(), romp = w.kloon('ship-ocean-liner'); romp.scale.setScalar(SCH); romp.rotation.y = Math.PI / 2; schip.add(romp); zet(schip);
  const botsX = RX - 7 - LANG, startX = botsX - 22;          // de boeg raakt de rots bij botsX
  const T_BOTS = 3.2;
  // de acht van het spel, plus drie die het niet halen
  const springers = [...MENSEN.map(m => ({ model: m.model, huid: m.huid, kind: m.kind })), { model: 'm_OldClassy_Male', huid: 0xe9c09c }, { model: 'm_Suit_Female', huid: 0xb57c55 }, { model: 'm_OldClassy_Female', huid: 0xf2cdb0 }];
  const SLACHTOFFER = new Set([3, 6, 9]);                    // wie de haai pakt (op volgorde van springen)
  const volgorde = [0, 8, 2, 5, 9, 1, 10, 4, 7, 3, 6];
  const jumpers = volgorde.map((iBron, n) => {
    const d = springers[iBron], f = figuur(d.model, d.huid, d.kind); zet(f.groep); mixers.push(f.mixer);
    const dx = (n - 5) * 1.25 + (Math.random() - 0.5) * 0.5;
    const t0 = 4.4 + n * 0.42 + Math.random() * 0.15;
    return { f, dx, t0, x: 0, z: 0, nat: false, slachtoffer: SLACHTOFFER.has(n), richting: (Math.random() - 0.5) * 0.5 };
  });
  // haaien: drie vinnen die op de slachtoffers af gaan
  const haaien = jumpers.filter(j => j.slachtoffer).map((j, i) => {
    const f = figuur('z_haai', null); f.model.scale.setScalar(1.15); zet(f.groep); mixers.push(f.mixer); speel(f, 'Swim_Fast');
    return { f, j, hap: j.t0 + 2.2 + i * 0.5, van: { dx: (i % 2 ? 1 : -1) * 16, dz: -9 } };
  });
  for (const f of mensBeeld.values()) f.groep.visible = false;   // het strand komt pas in shot 2
  // ---- shot 2: het strand bij dageraad ----
  const plekken = nieuwSpel(eiland).mensen;
  const sluit = (t) => Math.max(0, Math.min(1, t));
  const zacht = (f) => f * f * (3 - 2 * f);
  const camera = (t) => {
    // [tijd, x, z, afstand, hoek, draai]
    // de zwemmers volgen
    const zw = jumpers.filter(j => j.nat && j.gegrepen === undefined), zx = zw.length ? zw.reduce((a, j) => a + j.x, 0) / zw.length : botsX, zz = zw.length ? zw.reduce((a, j) => a + j.z, 0) / zw.length : RZ - 14;
    const P = t < 13.5 ? [
      [0, startX + 18, RZ - 4, staand ? 95 : 80, 0.26, Math.PI - 0.6, 0],      // wijd: het schip vaart op de rots af
      [3.0, botsX + LANG * 0.7, RZ - 4, staand ? 70 : 58, 0.24, Math.PI - 0.5, 0],
      [4.1, botsX + LANG * 0.6, RZ - 6, staand ? 58 : 48, 0.26, Math.PI - 0.4, 0], // de klap
      [5.0, botsX - 1, RZ - 7, staand ? 24 : 20, 0.14, Math.PI - 0.2, 3.2],    // de reling: ze springen
      [8.4, botsX - 1, RZ - 8, staand ? 26 : 22, 0.2, Math.PI - 0.12, 2.2],
      [10.0, zx, zz - 1, staand ? 15 : 13, 0.42, Math.PI - 0.05, 0],          // zwemmen, haaien
      [13.5, zx, zz - 2, staand ? 14 : 12, 0.5, Math.PI, 0],
    ] : [
      [14.5, s.x, s.z - 3, 70, 1.45, 0.05],
      [21, s.x, s.z - 3, staand ? 30 : 24, 1.05, 0.25],
      [26, s.x + 1, s.z - 4, staand ? 22 : 18, 0.7, 0.35],
      [29, k.x, k.z - 2, staand ? 34 : 26, oud.hoek, oud.draai],
    ];
    let a = P[0], b = P[P.length - 1];
    for (let i = 0; i < P.length - 1; i++) if (t >= P[i][0] && t <= P[i + 1][0]) { a = P[i]; b = P[i + 1]; }
    const f = t >= b[0] ? 1 : t <= a[0] ? 0 : zacht((t - a[0]) / (b[0] - a[0] || 1)), m = (j) => a[j] + (b[j] - a[j]) * f;
    w.kijk.x = m(1); w.kijk.z = m(2); w.kijk.afstand = m(3); w.kijk.hoek = m(4); w.kijk.draai = m(5); w.kijk.y = a[6] === undefined ? 0 : m(6);
  };
  let t = 0, flits = 0, volgendeFlits = 1.0, schud = 0, shot = 1, wakker = false;
  const stapIntro = (dt) => {
    t += dt * (window.aang.introSnel || 1); window.aang.introTijd = t; const sdt = dt * (window.aang.introSnel || 1);
    camera(t);
    if (shot === 1) {
      spel.uur = 1;
      // het schip vaart, botst, helt over en zinkt
      const g = sluit(t / T_BOTS), x = startX + (botsX - startX) * (t < T_BOTS ? g : 1), na = Math.max(0, t - T_BOTS);
      schip.position.set(x, -0.4 - Math.pow(na / 11, 2) * 16 + Math.sin(t * 1.3) * 0.15, RZ);
      schip.rotation.set(-Math.min(0.32, na * 0.05) + Math.sin(t * 0.9) * 0.03, 0, Math.min(0.18, na * 0.025) + Math.sin(t * 1.1) * 0.02);
      if (t >= T_BOTS && !intro.bots) { intro.bots = true; schud = 0.9; geluid.speel('instort', { volume: 1, toon: 0.6 }); geluid.speel('kraak', { volume: 0.9, toon: 0.5 }); geluid.speel('donder', { volume: 0.7 }); plons(botsX + LANG, RZ, 40, 1.8); for (const j of jumpers) if (!j.nat) speel(j.f, 'RecieveHit', { eenmaal: true }); }
      // de mensen
      for (const j of jumpers) {
        const reling = { x: schip.position.x + j.dx, y: schip.position.y + RELING + j.dx * Math.sin(schip.rotation.z), z: RZ - 2.2 * SCH };
        if (t < j.t0) {
          j.f.groep.position.set(reling.x, reling.y, reling.z); j.f.groep.rotation.y = Math.PI + Math.sin(t * 3 + j.dx) * 0.4;
          if (t > T_BOTS + 0.9 && !j.paniek) { j.paniek = true; speel(j.f, 'Idle'); }
        } else if (t < j.t0 + 1.1) {
          // de sprong: over de reling, met een boog naar het water
          if (!j.springt) { j.springt = true; j.x0 = reling.x; j.y0 = reling.y; j.z0 = reling.z; speel(j.f, 'Jump', { eenmaal: true }); j.f.groep.rotation.y = Math.PI + j.richting; }
          const p = (t - j.t0) / 1.1;
          j.x = j.x0 + Math.sin(j.richting) * -3 * p; j.z = j.z0 - 3.5 * p;
          j.f.groep.position.set(j.x, j.y0 + (ZEE - 0.6 - j.y0) * p * p + 2.2 * p * (1 - p), j.z);
          j.f.model.rotation.x = p * 0.6;
        } else {
          if (!j.nat) { j.nat = true; plons(j.x, j.z, 22, 1.2); geluid.speel('plons', { volume: 0.5, variatie: 0.15 }); speel(j.f, 'Run', { snel: 0.55 }); }
          if (j.gegrepen !== undefined) {
            // een haai heeft hem: even boven water spartelen, dan weg
            const q = t - j.gegrepen;
            if (!j.spartelt) { j.spartelt = true; speel(j.f, 'Jump'); j.f.model.rotation.x = 0; }
            j.f.groep.position.y = q < 0.45 ? ZEE - 0.3 + q * 1.6 : ZEE + 0.42 - (q - 0.45) * 5; j.f.groep.rotation.y += sdt * 9;
            if (q > 0.9) j.f.groep.visible = false;
          } else {
            // zwemmen naar de kust (borstcrawl: liggend, armen bewegen)
            j.f.model.rotation.x = 1.3; j.f.groep.rotation.y = Math.PI; j.z -= sdt * 1.5;
            j.f.groep.position.set(j.x, ZEE - 0.3 + Math.sin(t * 4 + j.dx) * 0.06, j.z);
          }
        }
      }
      // haaien: vin boven water, op het slachtoffer af, hap, weer weg
      for (const h of haaien) {
        const j = h.j, aan = h.hap - 2.4;
        if (t < aan || !j.nat) { h.f.groep.visible = false; continue; }
        h.f.groep.visible = true;
        const p = sluit((t - aan) / 2.4), doel = { x: j.x, z: j.z };
        const hx = doel.x + h.van.dx * (1 - p), hz = doel.z + h.van.dz * (1 - p);
        if (t < h.hap) { h.f.groep.position.set(hx, ZEE - 1.05, hz); h.f.groep.rotation.y = Math.atan2(doel.x - hx, doel.z - hz); }
        else {
          if (j.gegrepen === undefined) { j.gegrepen = t; speel(h.f, 'Swim_Bite', { eenmaal: true }); plons(j.x, j.z, 50, 2); geluid.speel('plons', { volume: 1, toon: 0.7 }); geluid.speel('instort', { volume: 0.3, toon: 1.6 }); }
          const q = t - h.hap; h.f.groep.position.y = ZEE - 1.05 - Math.max(0, q - 0.5) * 2.2; if (q > 2) h.f.groep.visible = false;
        }
      }
      // regen en bliksem
      for (let i = 0; i < 7; i++) w.stof.zet({ x: w.kijk.x + (Math.random() - 0.5) * 50, y: 16, z: w.kijk.z + (Math.random() - 0.5) * 50, vx: -4, vy: -28, vz: 0, maat: 0.06, hoog: 24, duur: 0.6, r: 0.75, g: 0.82, b: 0.95 });
      volgendeFlits -= dt; if (volgendeFlits <= 0) { volgendeFlits = 1.6 + Math.random() * 2.4; flits = 0.25; geluid.speel('donder', { volume: 0.7, variatie: 0.1 }); }
      // maanlicht: donker en blauw, maar je ziet wat er gebeurt
      w.hemel.intensity = 1.7; w.zon.intensity = 1.1; w.zon.color.setHex(0x9fb4ff); w.zeeMat.uniforms.uLicht.value = 0.55;
      if (flits > 0) { flits -= dt; w.hemel.intensity = 4 * (Math.random() < 0.6 ? 1 : 0.3); }
      if (schud > 0) { schud = Math.max(0, schud - dt); w.kijk.x += (Math.random() - 0.5) * schud * 1.6; w.kijk.z += (Math.random() - 0.5) * schud * 1.6; }
      if (t > 12.6) zwart.classList.add('aan');
      if (t > 13.9) {
        // ---- wissel naar het strand (in het zwart) ----
        shot = 2; for (const o of weg) w.groep.remove(o); weg.length = 0; for (const m of mixers) w.mixers.delete(m);
        for (const [i, p] of plekken.entries()) {
          const f = mensBeeld.get(p.id); if (!f) continue; f.groep.visible = true;
          f.groep.position.set(p.x, eiland.hoogte(p.x, p.z), p.z); f.groep.rotation.y = (i * 2.3) % 6.28;
          speel(f, 'Death', { eenmaal: true }); const a = f.huidig; a.time = a.getClip().duration; f.mixer.update(0);
        }
        geluid.speel('zee', { volume: 0.5 });
      }
    } else {
      // ---- shot 2: dageraad, ze liggen tussen de rommel ----
      spel.uur = 6.2 + sluit((t - 14) / 12) * 1.3;
      if (t > 14.6) zwart.classList.remove('aan');
      const midden = plekken.reduce((a, p) => ({ x: a.x + p.x / plekken.length, z: a.z + p.z / plekken.length }), { x: 0, z: 0 });
      for (const [i, p] of plekken.entries()) {
        const f = mensBeeld.get(p.id); if (!f) continue; const op = 19.5 + i * 0.45;
        if (t >= op && !f.introOp) { f.introOp = true; speel(f, 'StandUp', { eenmaal: true }); }
        if (t >= op + 1.6 && !f.introStaat) { f.introStaat = true; speel(f, 'Idle'); }
        if (f.introStaat) {
          // verdwaasd rondkijken: naar de anderen, en weer terug
          const ander = plekken[(i + 1 + Math.floor((t - op) / 1.4)) % plekken.length], doel = Math.atan2(ander.x - p.x, ander.z - p.z) + Math.sin(t * 1.7 + i) * 0.35;
          let d = doel - f.groep.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.groep.rotation.y += d * Math.min(1, dt * 3);
          if (t > op + 2.6 && !f.introVerbaasd && i % 3 === 0) { f.introVerbaasd = true; speel(f, 'Defeat', { eenmaal: true }); setTimeout(() => intro && speel(f, 'Idle'), 2200); }
        }
      }
      void midden;
      if (t > 20 && !wakker) { wakker = true; geluid.speel('stem_b_whatdo', { volume: 0.6 }); }
      if (t > 25) $('introTitel').classList.add('aan');
      if (t > 27.6) el.classList.add('weg');
      if (t > 29.2) stop();
    }
  };
  const stop = () => {
    if (!intro) return; w.elkeFrame.delete(stapIntro); intro = null;
    for (const o of weg) w.groep.remove(o); for (const m of mixers) w.mixers.delete(m);
    for (const m of spel.mensen) { const f = mensBeeld.get(m.id); if (!f) continue; f.groep.visible = true; f.groep.position.set(m.x, eiland.hoogte(m.x, m.z), m.z); delete f.introOp; delete f.introStaat; delete f.introVerbaasd; speel(f, 'Idle'); }
    Object.assign(w.kijk, { y: 0, hoek: oud.hoek, draai: oud.draai, grens: oud.grens, min: oud.min, max: oud.max }); spel.uur = Math.max(7, oudUur);
    el.classList.add('verborgen'); zwart.classList.remove('aan'); localStorage.setItem('aangespoeld-intro-gezien', '1');
    w.zetKijk(k.x, k.z - 2, staand ? 34 : 26, true); besturing.herstart(); toon('boven', true); document.body.classList.remove('inIntro'); klaar?.();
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
<p><b>Shark, bottle, barrel:</b> Pirate Kit by Quaternius (CC0).</p>
<p><b>Mine, smithy:</b> KayKit Medieval Hexagon Pack by Kay Lousberg (CC0). <b>Old wreck:</b> Pirate Kit by Kenney (CC0). <b>Ruins:</b> Nature Kit by Kenney (CC0).</p>
<p><b>Deer, compass, iron ore, meat:</b> by Quaternius (CC0).</p>
<p><b>Ships, dock, flag:</b> Pirate Kit by Kenney (CC0). <b>Town hall, keep, castle, towers, stone house, outpost, clay, village houses, market, well:</b> KayKit Medieval Hexagon Pack by Kay Lousberg (CC0).</p>
<p><b>Banana tree, sea turtle:</b> Poly by Google (CC BY 3.0, via Poly Pizza). <b>Banana:</b> Quaternius (CC0).</p>
<p><b>Corn, pumpkin, wheat, field:</b> by Quaternius (CC0, via Poly Pizza). <b>Carrot, leaves:</b> Nature Kit, <b>fence, hoe:</b> Survival Kit by Kenney (CC0).</p>
<p><b>Huts, shelter, sawmill:</b> by Quaternius (CC0, via Poly Pizza) and his Pirate Kit (CC0).</p>
<p><b>Tropical trees and palms:</b> by Quaternius (CC0, via Poly Pizza). <b>Fern, big leaf plant:</b> Stylized Nature MegaKit by Quaternius (CC0).</p>
<p><b>Raft, backpack, jerry can, cans, first aid kit:</b> Survival Pack by Quaternius (CC0). <b>Spear:</b> by Quaternius (CC0, via Poly Pizza).</p>
<p><b>Mushrooms:</b> Nature Kit by Kenney (CC0).</p>
<p><b>Tools, camp:</b> Survival Kit by Kenney (CC0).</p>
<p><b>Ship, buoy:</b> Watercraft Kit by Kenney (CC0).</p>
<p><b>Fire and smoke:</b> Particle Pack by Kenney (CC0). <b>Interface sounds:</b> Interface Sounds by Kenney (CC0).</p>
<p><b>Voices:</b> "RTS commands 2" by Scribe, OpenGameArt (CC0).</p>
<p><b>Sounds:</b> Freesound (CC0): ReflektWave (sea and gulls), ldezem (axe), craigsmith (falling), Kinoton (thunder), Atrius1 (splash), mglennsound (cheer), aidansamuel (hammer), magnuswaker (fall), Vital_Sounds (sizzling), ramattahatta (flapping fish), Nightflame (spear whoosh), jameswrowles (saw), vestibule-door (anvil), XiiiSamples (water), craigsmith (digging), melle_teich (milking), CZghost (horn), florianreichelt (ship bell), studioste (Irish music). Freesound (CC BY): juskiddink (rowing). Kenney RPG Audio and Impact Sounds (CC0).</p>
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
