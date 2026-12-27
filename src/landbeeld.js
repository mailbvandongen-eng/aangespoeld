// De kleine eilanden in beeld: kampen met wachters en hun blikveld, de vlag, de bronnen, de schat, en wie er op je wacht (Bob 27-12).
import { THREE } from './wereld.js';
import { kaart, gezien } from './verkennen.js';
import { KAMPEN, VLAG_R } from './kampen.js';
import { plekVan, kampVan, kijkers, zicht } from './landen.js';
import { plekken } from './archipel.js';
import { GASTEN } from './stammen.js';
import { ZEE } from './terrein.js';
const ROVERHUID = [0xe0ac84, 0x7a4a2e, 0xc68a62, 0xf0c8a8], STRAAL = 16, RIJ = 5, MAXKIJK = 7;
export class LandBeeld {
  constructor(w, e, api) {
    this.w = w; this.e = e; this.a = api; this.groep = new THREE.Group(); w.groep.add(this.groep); this.delen = {}; this.wacht = new Map(); this.kampen = {}; this.klok = 0;
    for (const id of Object.keys(KAMPEN)) this.maakKamp(id); for (const b of Object.values(kaart(e).bronnen)) if (b.wat !== 'klei') this.maakBron(b);
    const p = plekken(e); // de schat: een rood kruis op de grond, later de open kist
    this.kruis = new THREE.Group(); for (const h of [0.785, -0.785]) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.34), new THREE.MeshStandardMaterial({ color: 0xc8321f, roughness: 0.9 })); m.rotation.y = h; m.receiveShadow = true; this.kruis.add(m); } this.leg(this.kruis, p.schat.x, p.schat.z, 0.05, 'schat');
    this.kist = this.zet('b_kist', p.schat.x, p.schat.z, 0.85, 0.5, 'schat', -0.1);
    this.gasten = GASTEN.filter(g => p[g.van]).map(g => { const f = api.figuur(g.model, g.huid), q = p[g.van]; f.groep.position.set(q.x, e.hoogte(q.x, q.z), q.z); this.groep.add(f.groep); api.speel(f, 'Victory', { snel: 0.7, eenmaal: false }); return { g, f, q }; });
    // het blikveld van de wachters: een waaier over de grond, die stopt bij alles waar ze niet overheen kunnen kijken
    const n = MAXKIJK * STRAAL * RIJ * 6; this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    this.waaier = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); this.waaier.frustumCulled = false; this.waaier.renderOrder = 4; this.waaier.visible = false; this.groep.add(this.waaier);
    this.boog = new THREE.Mesh(new THREE.RingGeometry(VLAG_R, VLAG_R + 0.28, 48), new THREE.MeshBasicMaterial({ color: 0xf2b632, transparent: true, depthWrite: false, depthTest: false })); this.boog.rotation.x = -Math.PI / 2; this.boog.renderOrder = 6; this.boog.visible = false; this.groep.add(this.boog);
    this.aas = [];
  }
  leg(o, x, z, dy, deel) { o.position.set(x, this.e.hoogte(x, z) + dy, z); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); let g = this.delen[deel]; if (!g) { g = this.delen[deel] = new THREE.Group(); g.userData.p = { x, z }; this.groep.add(g); } g.add(o); return o; }
  zet(naam, x, z, s, draai, deel, dy = -0.05) { const o = this.w.kloon(naam); o.scale.setScalar(s); o.rotation.y = draai; return this.leg(o, x, z, dy, deel); }
  maakKamp(id) {
    const p = plekVan(this.e, id); for (const d of p.dingen) this.zet(d.model, d.x, d.z, d.s, d.draai, id, d.model === 'r_muur' ? -0.02 : -0.06);
    this.kampen[id] = { rood: this.zet('b_vlag', p.x, p.z, 2.6, 0.4, id), blauw: this.zet('b_vlagblauw', p.x, p.z, 2.6, 0.4, id) }; this.zet('campfire-pit', p.x + 1.7, p.z + 1.9, 2.3, 0, id);
  }
  maakBron(b) {
    if (b.wat === 'eten') { for (const [x, z, s] of [[0, 0, 0.33], [-2.6, -1.8, 0.27], [2.7, -1.5, 0.3], [-1.7, 2.8, 0.24], [2.3, 2.6, 0.26]]) this.zet('o_fruit', b.x + x, b.z + z, s, x * 3 + z, b.id, -0.1); return; }
    this.zet(b.wat === 'ijzer' ? 'o_ertsbron' : 'o_steenbron', b.x, b.z, 2.4, 0.4, b.id, -0.08);
  }
  zetWaaier(spel, l) {
    const pos = this.geo.attributes.position.array, kl = this.geo.attributes.color.array; let n = 0; const q = kijkers(spel, l.id).slice(0, MAXKIJK);
    const punt = (x, z, r, g, b, a) => { pos[n * 3] = x; pos[n * 3 + 1] = Math.max(ZEE + 0.02, this.e.hoogte(x, z)) + 0.2; pos[n * 3 + 2] = z; kl[n * 4] = r; kl[n * 4 + 1] = g; kl[n * 4 + 2] = b; kl[n * 4 + 3] = a; n++; };
    for (const k of q) {
      const ziet = l.door === k.w, [r, g, b] = ziet ? [1, 0.02, 0.06] : [1, 0.34, 0.03], stralen = []; for (let i = 0; i <= STRAAL; i++) { const h = k.kijk - k.half + 2 * k.half * i / STRAAL; stralen.push([Math.sin(h), Math.cos(h), zicht(spel, k.x, k.z, h, k.ver, k.begin)]); }
      for (let i = 0; i < STRAAL; i++) for (let j = 0; j < RIJ; j++) {
        const p = (s, u) => { const d = Math.max(0.35, s[2] * u); return [k.x + s[0] * d, k.z + s[1] * d, r, g, b, (ziet ? 0.8 : 0.52) * (u > 0.99 ? 1.25 : 1 - 0.35 * u)]; }, A = stralen[i], B = stralen[i + 1], a = p(A, j / RIJ), c = p(B, j / RIJ), d = p(A, (j + 1) / RIJ), f = p(B, (j + 1) / RIJ); for (const v of [a, d, c, c, d, f]) punt(...v); }
    }
    this.geo.setDrawRange(0, n); this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true;
  }
  stap(spel, dt) {
    const k = this.w.kijk, l = spel.landing, t = performance.now() / 1000;
    for (const [id, g] of Object.entries(this.delen)) g.visible = Math.hypot(g.userData.p.x - k.x, g.userData.p.z - k.z) < 60 + k.afstand;
    for (const [id, v] of Object.entries(this.kampen)) { // de vlag: rood zakt, blauw gaat omhoog
      const p = plekVan(this.e, id), y = this.e.hoogte(p.x, p.z), f = l?.id === id ? l.vlag : 0, west = kampVan(spel, id) === 'west'; v.rood.visible = west; v.blauw.visible = !west; v.rood.position.y = y - 0.05 - f * 1.4; v.rood.rotation.y = 0.4 + Math.sin(t * 1.2) * 0.06; v.blauw.rotation.y = 0.4 + Math.sin(t * 1.3) * 0.08;
    }
    this.kruis.visible = !spel.schat; this.kist.visible = !!spel.schat;
    for (const { g, f, q } of this.gasten) { f.groep.visible = !spel.mensen.some(m => m.id === g.id) && gezien(spel, this.e, q.x, q.z) && Math.hypot(q.x - k.x, q.z - k.z) < 90 && kampVan(spel, g.van) !== 'west'; }
    // de wachters
    const er = new Set(); for (const [id, kamp] of Object.entries(spel.kampen || {})) for (const [i, w] of (kamp.wacht || []).entries()) {
      const naam = id + w.id; if (kamp.van !== 'west') { if (w.fase !== 'bang') continue; w.weg = (w.weg || 0) + dt; if (w.weg > 3.5) { w.fase = 'weg'; continue; } const p = plekVan(this.e, id), h = Math.atan2(w.x - p.x, w.z - p.z); w.kijk = h; w.x += Math.sin(h) * dt * 4; w.z += Math.cos(h) * dt * 4; w.actie = 'rent'; } // ze vluchten het bos in
      if (Math.hypot(w.x - k.x, w.z - k.z) > 80 || !gezien(spel, this.e, w.x, w.z)) continue; er.add(naam);
      let f = this.wacht.get(naam); if (!f) { f = this.a.figuur(i % 2 ? 'm_Pirate_Female' : 'm_Pirate_Male', ROVERHUID[i % 4]); f.groep.position.set(w.x, 0, w.z); this.groep.add(f.groep); this.wacht.set(naam, f); }
      const p = f.groep.position, s = Math.min(1, dt * 10); p.x += (w.x - p.x) * s; p.z += (w.z - p.z) * s; p.y = Math.max(ZEE - 0.4, this.e.hoogte(p.x, p.z)); let d = w.kijk - f.groep.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.groep.rotation.y += d * Math.min(1, dt * 9);
      const [n, v] = { loopt: ['Walk', 0.95], rent: ['Run', 1.2], pakt: ['PickUp', 1] }[w.actie] || ['Idle', 1]; this.a.speel(f, n, { snel: v });
      const wat = w.fase === 'zoek' ? 'vraag' : w.fase === 'jaag' ? 'alarm' : w.fase === 'eet' ? 'speer' : null; if (!f.wolk) { f.wolk = new THREE.Sprite(); f.wolk.center.set(0.5, 0); f.wolk.position.y = 2.1; f.wolk.scale.set(0.95, 0.95, 1); f.wolk.renderOrder = 9; f.groep.add(f.wolk); } f.wolk.visible = !!wat; if (wat) f.wolk.material = this.a.wolkje(wat, wat !== 'speer');
    }
    for (const [naam, f] of this.wacht) if (!er.has(naam)) { this.groep.remove(f.groep); this.w.mixers.delete(f.mixer); this.wacht.delete(naam); }
    // landen: blikvelden, rook, loketen, voortgang bij de vlag
    const aan = !!l && l.fase !== 'terug' && l.fase !== 'vlucht'; this.waaier.visible = aan; if (aan) { this.klok -= dt; if (this.klok <= 0) { this.klok = 0.07; this.zetWaaier(spel, l); } }
    this.boog.visible = aan && l.vlag > 0.01; if (this.boog.visible) { const p = plekVan(this.e, l.id), n = Math.round(l.vlag * 40); if (this.boog.n !== n) { this.boog.n = n; this.boog.geometry.dispose(); this.boog.geometry = new THREE.RingGeometry(VLAG_R, VLAG_R + 0.3, 48, 1, Math.PI / 2, -Math.max(0.02, l.vlag) * 6.283); } this.boog.material.side = THREE.DoubleSide; this.boog.position.set(p.x, this.e.hoogte(p.x, p.z) + 0.2, p.z); }
    for (const r of l?.rook || []) for (let i = 0; i < 2; i++) if (Math.random() < dt * 26) { const h = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r.r * 0.85, x = r.x + Math.cos(h) * d, z = r.z + Math.sin(h) * d; this.w.rook.zet({ x, y: this.e.hoogte(x, z) + 0.4 + Math.random() * 0.8, z, vx: 0.1, vy: 0.25, maat: 2.1, groei: 0.7, vervaag: true, duur: 2, r: 0.93, g: 0.94, b: 0.95 }); }
    if (l?.doel && l.fase === 'land' && Math.random() < dt * 26) this.w.vlam.zet({ x: l.doel.x + (Math.random() - 0.5) * 0.12, y: this.e.hoogte(l.doel.x, l.doel.z) + 0.15, z: l.doel.z, vx: (Math.random() - 0.5) * 0.3, vy: 1.6, maat: 0.5, krimp: true, duur: 0.7, r: 1, g: 0.18, b: 0.1 });
    const aas = l?.aas || []; while (this.aas.length > aas.length) this.groep.remove(this.aas.pop()); aas.forEach((a, i) => { let o = this.aas[i]; if (!o) { o = this.w.kloon('z_vlees'); o.scale.setScalar(1.7); this.groep.add(o); this.aas.push(o); } o.position.set(a.x, this.e.hoogte(a.x, a.z) + 0.1, a.z); });
  }
  golf(x, z) { for (let i = 0; i < 3; i++) setTimeout(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, depthTest: false })); r.rotation.x = -Math.PI / 2; r.position.set(x, this.e.hoogte(x, z) + 0.3, z); r.renderOrder = 6; this.groep.add(r); let t = 0; const f = (dt) => { t += dt; r.scale.setScalar(1 + t * 14); r.material.opacity = Math.max(0, 0.8 - t * 0.7); if (t > 1.15) { this.groep.remove(r); this.w.elkeFrame.delete(f); } }; this.w.elkeFrame.add(f); }, i * 260); } // de hoorn
}
