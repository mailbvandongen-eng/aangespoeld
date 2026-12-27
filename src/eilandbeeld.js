// Het eiland in beeld: doorlopende grond (gras, zand, rots) met reliëf, en alle planten in één keer per soort getekend.
import { THREE } from './wereld.js';
import { MIST } from './mist.js';
import { ZEE, STAP, helling, kiesModel } from './terrein.js';

// Welk Kenney-model hoort bij welke plant, en hoe groot (1 eenheid = 1 meter)
export const PLANT = {
  palm:        { modellen: ['q_palm_0', 'q_palm_2', 'q_palm_3', 'q_palm_4'], schaal: 1.15 },
  gras:        { modellen: ['q_gras_0', 'q_gras_1'], schaal: 1.8 },
  bloemen:     { modellen: ['q_bloem_0', 'q_bloem_1', 'q_bloem_2', 'q_bloem_3', 'q_bloem_5'], schaal: 2.4 },
  varen:       { modellen: ['q_struik_0'], schaal: 1.6 },
  struik:      { modellen: ['q_struik_1', 'q_struik_2'], schaal: 1.6 },
  bloemstruik: { modellen: ['q_bloemstruik_0', 'q_bloemstruik_2', 'q_struik_2'], schaal: 1.7 },
  steen:       { modellen: ['k_rock_single_A', 'k_rock_single_C'], schaal: 2.4 },
  blad:        { modellen: ['t_blad'], schaal: 0.65 },
  tvaren:      { modellen: ['t_varen'], schaal: 0.75 },
  paddenstoel: { modellen: ['mushroom_redGroup', 'mushroom_tanGroup'], schaal: 2.2 },
  rots:        { modellen: ['k_rock_single_E', 'k_rock_single_C', 'k_rock_single_A'], schaal: 4.2 },
};
// Kenney's bladeren zijn blauwgroen; voor een tropisch eiland iets frisser en warmer groen (per materiaal één keer)
const groenCache = new Map();
function groener(mat) {
  if (Array.isArray(mat)) return mat.map(groener);
  if (groenCache.has(mat)) return groenCache.get(mat);
  let m = mat; const c = mat.color;
  if (c && c.g > c.r * 1.4 && c.b > c.r) { m = mat.clone(); const hsl = {}; c.getHSL(hsl); m.color.setHSL(0.27 + (hsl.h - 0.45) * 0.3, Math.min(0.75, hsl.s * 0.9), Math.min(0.5, hsl.l * 1.05)); }
  groenCache.set(mat, m); return m;
}
const kies = kiesModel;

export class EilandBeeld {
  constructor(w, eiland) {
    this.w = w; this.e = eiland; this.groep = new THREE.Group(); w.groep.add(this.groep);
    this.maakGrond(); this.maakPlanten(); this.zetZee();
  }
  // ---------- grond ----------
  maakGrond() { for (const d of this.e.delen) this.maakDeel(d); }
  maakDeel(d) { // alleen de eilanden zelf, niet de zeebodem ertussen
    const e = this.e, nx = d.nx, nz = d.nz, N = e.nx;
    const geo = new THREE.PlaneGeometry((nx - 1) * STAP, (nz - 1) * STAP, nx - 1, nz - 1); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, kleur = new Float32Array(pos.count * 3);
    const zand = new THREE.Color(0xf0dca6), natZand = new THREE.Color(0xd9c08a), gras = new THREE.Color(0x8fca62), grasDonker = new THREE.Color(0x6fb24e), bosGrond = new THREE.Color(0x5e9e45), rots = new THREE.Color(0xa9a59a), c = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      const i = k % nx + d.i0, j = Math.floor(k / nx) + d.j0, x = e.x0 + i * STAP, z = e.z0 + j * STAP, y = e.h[j * N + i];
      pos.setXYZ(k, x, y, z);
      const kust = e.kust[j * N + i], bos = e.bos[j * N + i];
      const ruis = (Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      if (d.nx < 110 && y >= 0.05) { // kleine eilanden: strand en gras vloeien in elkaar over
        const s = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; c.copy(gras).lerp(grasDonker, Math.min(1, bos * 1.3)).lerp(bosGrond, Math.max(0, bos - 0.6)); const hel = helling(e, x, z); if (hel > 0.6) c.lerp(rots, Math.min(1, (hel - 0.6) * 2)); c.lerp(zand, 1 - s(0.06, 0.24, kust) * s(0.2, 0.75, y));
      } else if (y < 0.25 || kust < 0.05) c.copy(y < 0.05 ? natZand : zand);
      else {
        c.copy(gras).lerp(grasDonker, Math.min(1, bos * 1.3)).lerp(bosGrond, Math.max(0, bos - 0.6));
        const zandRand = Math.max(0, 1 - (kust - 0.05) / 0.04); c.lerp(zand, zandRand * 0.8);
        const hel = helling(e, x, z); if (hel > 0.45) c.lerp(rots, Math.min(1, (hel - 0.45) * 2.5));
      }
      c.offsetHSL(0, 0, (Math.abs(ruis) - 0.5) * 0.025);
      kleur[k * 3] = c.r; kleur[k * 3 + 1] = c.g; kleur[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(kleur, 3)); geo.computeVertexNormals();
    // zacht verlopend (zoals in Fjordvuur), geen vlakjes
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    const grond = new THREE.Mesh(geo, mat); grond.receiveShadow = true; this.groep.add(grond);
  }
  zetZee() {
    // ondiep water en schuim volgen de echte kustlijn
    // 1024 punten en tussen de rasterpunten vloeiend ingevuld: een gladde kustlijn, geen trapjes (Bob 21-12)
    const e = this.e, N = 1536, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N);
    const b = Math.max(e.nx, e.nz) * STAP + 60, bx = -b / 2, bz = -b / 2;
    const kustOp = (fi, fj) => (fi < 0 || fj < 0 || fi >= e.nx || fj >= e.nz) ? -1 : e.kust[fj * e.nx + fi];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = bx + (i + 0.5) / N * b, z = bz + (j + 0.5) / N * b;
      const fx = (x - e.x0) / STAP, fz = (z - e.z0) / STAP, i0 = Math.floor(fx), j0 = Math.floor(fz), u = fx - i0, v0 = fz - j0;
      const k = (kustOp(i0, j0) * (1 - u) + kustOp(i0 + 1, j0) * u) * (1 - v0) + (kustOp(i0, j0 + 1) * (1 - u) + kustOp(i0 + 1, j0 + 1) * u) * v0;
      const v = Math.max(0, Math.min(1, 0.72 + k * 3.2)); const p = (j * N + i) * 4; d.data[p] = d.data[p + 1] = d.data[p + 2] = Math.round(v * 255); d.data[p + 3] = 255;
    }
    g.putImageData(d, 0, 0); this.w.zetMasker(c, { x: bx, z: bz, b });
  }
  // ---------- planten (instancing per model) ----------
  maakPlanten() {
    const lijst = new Map(); // model -> [{m, id}]
    const q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), as = new THREE.Vector3(0, 1, 0);
    const zet = (soort, pl, id) => {
      const d = PLANT[soort]; const naam = pl.model || kies(d.modellen, pl.x, pl.z), sch = pl.maat || d.schaal * pl.schaal;
      const m = new THREE.Matrix4().compose(p.set(pl.x, this.e.hoogte(pl.x, pl.z) - 0.05, pl.z), q.setFromAxisAngle(as, pl.draai), s.set(sch, sch, sch));
      (lijst.get(naam) || lijst.set(naam, []).get(naam)).push({ m, id });
    };
    for (const b of this.e.planten.bomen) zet(b.soort, b, b.id);
    this.e.planten.klein.forEach((k, i) => zet(k.soort, k, 'p' + i));
    for (const r of this.e.rotsen) zet('rots', r, r.id);
    this.plekken = new Map(); this.inst = [];
    // zware soorten in vakken van 25 meter: wat buiten beeld ligt hoeft de telefoon niet te tekenen (ook niet voor de schaduw).
    // Lichte soorten blijven één geheel: te veel losse tekenopdrachten is ook traag.
    const vakken = []; this.vakken = [];
    for (const [naam, items] of lijst) { let tri = 0; this.w.mod[naam].scene.traverse(o => { if (o.isMesh) tri += (o.geometry.index?.count || 0) / 3; }); if (tri * items.length < 25000) { tri = -1; }
      const VAK = tri < 0 ? 100 : 25, v = new Map(); for (const it of items) { const k = Math.floor((it.m.elements[12] + 250) / VAK) + "," + Math.floor(it.m.elements[14] / VAK); (v.get(k) || v.set(k, []).get(k)).push(it); } for (const l of v.values()) vakken.push([naam, l]); }
    for (const [naam, items] of vakken) {
      const bron = this.w.mod[naam].scene; bron.updateMatrixWorld(true);
      bron.traverse(o => {
        if (!o.isMesh) return;
        const im = new THREE.InstancedMesh(o.geometry, naam.startsWith('q_') || naam.startsWith('k_') ? o.material : groener(o.material), items.length);
        im.castShadow = /^tree|^t_(rond|scherm|groep|palm)|^k_los|^k_tree|^q_palm|plant_bushLarge|rock_large|^k_rock/.test(naam); im.receiveShadow = true;
        const tint = new THREE.Color();
        items.forEach((it, i) => { im.setMatrixAt(i, it.m.clone().multiply(o.matrixWorld));
          // elke plant een eigen tint: een levendiger bos
          const r = Math.abs(Math.sin(it.m.elements[12] * 12.9898 + it.m.elements[14] * 78.233) * 43758.5453) % 1; tint.setHSL(0.27 + (r - 0.5) * 0.08, 0.25, 0.42 + r * 0.16); tint.r = tint.g = tint.b = 1; tint.offsetHSL((r - 0.5) * 0.05, 0, (r - 0.5) * 0.18); im.setColorAt(i, tint); if (it.id) (this.plekken.get(it.id) || this.plekken.set(it.id, []).get(it.id)).push({ im, i, basis: it.m.clone(), lokaal: o.matrixWorld.clone() }); });
        im.instanceMatrix.needsUpdate = true; im.userData.ids = items.map(it => it.id); im.computeBoundingSphere(); this.vakken.push(im); this.groep.add(im); this.inst.push(im);
      });
    }
  }
  // Een boom laten omvallen (0..1) en daarna weghalen
  zetBoom(id, f, richting = 0) {
    const l = this.plekken.get(id); if (!l) return;
    const m = new THREE.Matrix4(), r = new THREE.Matrix4(), t = new THREE.Matrix4();
    for (const it of l) {
      if (f >= 1) { m.makeScale(0, 0, 0); }
      else {
        const hoek = Math.pow(f, 2.2) * Math.PI / 2;
        const pos = new THREE.Vector3().setFromMatrixPosition(it.basis);
        r.makeRotationAxis(new THREE.Vector3(Math.cos(richting), 0, Math.sin(richting)), hoek);
        t.makeTranslation(pos.x, pos.y, pos.z);
        m.copy(t).multiply(r).multiply(t.clone().invert()).multiply(it.basis).multiply(it.lokaal);
      }
      it.im.setMatrixAt(it.i, m); it.im.instanceMatrix.needsUpdate = true;
    }
  }
  // welke boom of rots zit er op dit punt van het scherm (kruin of stam)? → { id, afstand }
  raak(ray) { for (const h of ray.intersectObjects(this.inst.filter(i => i.visible), false)) { const id = h.object.userData.ids[h.instanceId]; if (id && !/^p/.test(id) && h.distance > MIST.uNabij.value * 0.95) return { id, afstand: h.distance }; } return null; }
  // bomen die helemaal in de mist staan hoeven niet getekend te worden
  zetZicht(isGezien) { for (const im of this.vakken) { const { center: c, radius: r } = im.boundingSphere; let zie = false; for (let x = c.x - r; x <= c.x + r && !zie; x += 3) for (let z = c.z - r; z <= c.z + r; z += 3) if (isGezien(x, z)) { zie = true; break; } im.visible = zie; } }
  // gras en struiken onder een gebouw weghalen
  ruimOp(x, z, straal) { this.e.planten.klein.forEach((k, i) => { if (Math.hypot(k.x - x, k.z - z) < straal) this.zetBoom('p' + i, 1); }); }
  verbergBoom(id) { this.zetBoom(id, 1); }
}
