// Het eiland in beeld: doorlopende grond (gras, zand, rots) met reliëf, en alle planten in één keer per soort getekend.
import { THREE } from './wereld.js';
import { ZEE, STAP, helling } from './terrein.js';

// Welk Kenney-model hoort bij welke plant, en hoe groot (1 eenheid = 1 meter)
export const PLANT = {
  palm:        { modellen: ['tree_palmTall', 'tree_palmBend', 'tree_palm'], schaal: 4.2 },
  boom:        { modellen: ['tree_oak', 'tree_default', 'tree_detailed'], schaal: 4.0 },
  boom2:       { modellen: ['tree_fat', 'tree_plateau', 'tree_simple'], schaal: 4.0 },
  krom:        { modellen: ['tree_detailed'], schaal: 4.6 },
  den:         { modellen: ['tree_pineDefaultA', 'tree_pineRoundC'], schaal: 4.4 },
  gras:        { modellen: ['grass_large', 'grass', 'grass_leafsLarge'], schaal: 2.4 },
  bloemen:     { modellen: ['flower_redA', 'flower_yellowB', 'flower_purpleC', 'flower_redC', 'flower_yellowA', 'flower_purpleA'], schaal: 2.6 },
  varen:       { modellen: ['plant_bushDetailed'], schaal: 2.6 },
  struik:      { modellen: ['plant_bushLarge', 'plant_bush'], schaal: 3 },
  bloemstruik: { modellen: ['plant_bushLarge'], schaal: 3.4 },
  steen:       { modellen: ['rock_smallA', 'rock_smallC', 'rock_largeA'], schaal: 2.2 },
  paddenstoel: { modellen: ['mushroom_redGroup', 'mushroom_tanGroup'], schaal: 2.2 },
  rots:        { modellen: ['rock_largeA', 'rock_largeC', 'stone_largeB'], schaal: 2.6 },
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
const kies = (lijst, x, z) => lijst[Math.abs(Math.floor(x * 7.31 + z * 3.17)) % lijst.length];

export class EilandBeeld {
  constructor(w, eiland) {
    this.w = w; this.e = eiland; this.groep = new THREE.Group(); w.groep.add(this.groep);
    this.maakGrond(); this.maakPlanten(); this.zetZee();
  }
  // ---------- grond ----------
  maakGrond() {
    const e = this.e, nx = e.nx, nz = e.nz;
    const geo = new THREE.PlaneGeometry((nx - 1) * STAP, (nz - 1) * STAP, nx - 1, nz - 1); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, kleur = new Float32Array(pos.count * 3);
    const zand = new THREE.Color(0xe9d39b), natZand = new THREE.Color(0xcdb27a), gras = new THREE.Color(0x7cc34f), grasDonker = new THREE.Color(0x4f9a3c), bosGrond = new THREE.Color(0x467f35), rots = new THREE.Color(0x9a958a), c = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      const i = k % nx, j = Math.floor(k / nx), x = e.x0 + i * STAP, z = e.z0 + j * STAP, y = e.h[j * nx + i];
      pos.setXYZ(k, x, y, z);
      const kust = e.kust[j * nx + i], bos = e.bos[j * nx + i];
      const ruis = (Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      if (y < 0.25 || kust < 0.05) c.copy(y < 0.05 ? natZand : zand);
      else {
        c.copy(gras).lerp(grasDonker, Math.min(1, bos * 1.3)).lerp(bosGrond, Math.max(0, bos - 0.6));
        const zandRand = Math.max(0, 1 - (kust - 0.05) / 0.04); c.lerp(zand, zandRand * 0.8);
        const hel = helling(e, x, z); if (hel > 0.45) c.lerp(rots, Math.min(1, (hel - 0.45) * 2.5));
      }
      c.offsetHSL(0, 0, (Math.abs(ruis) - 0.5) * 0.05);
      kleur[k * 3] = c.r; kleur[k * 3 + 1] = c.g; kleur[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(kleur, 3)); geo.computeVertexNormals();
    // vlakjes (zoals de Kenney-modellen): elk driehoekje één kleur
    const vlak = geo.toNonIndexed(); vlak.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 });
    this.grond = new THREE.Mesh(vlak, mat); this.grond.receiveShadow = true; this.groep.add(this.grond);
  }
  zetZee() {
    // ondiep water en schuim volgen de echte kustlijn
    const e = this.e, N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N);
    const b = Math.max(e.nx, e.nz) * STAP + 60, bx = -b / 2, bz = -b / 2;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = bx + (i + 0.5) / N * b, z = bz + (j + 0.5) / N * b;
      const fi = Math.round((x - e.x0) / STAP), fj = Math.round((z - e.z0) / STAP);
      const k = (fi < 0 || fj < 0 || fi >= e.nx || fj >= e.nz) ? -1 : e.kust[fj * e.nx + fi];
      const v = Math.max(0, Math.min(1, 0.72 + k * 3.2)); const p = (j * N + i) * 4; d.data[p] = d.data[p + 1] = d.data[p + 2] = Math.round(v * 255); d.data[p + 3] = 255;
    }
    g.putImageData(d, 0, 0); this.w.zetMasker(c, { x: bx, z: bz, b });
  }
  // ---------- planten (instancing per model) ----------
  maakPlanten() {
    const lijst = new Map(); // model -> [{m, id}]
    const q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), as = new THREE.Vector3(0, 1, 0);
    const zet = (soort, pl, id) => {
      const d = PLANT[soort]; const naam = kies(d.modellen, pl.x, pl.z), sch = d.schaal * pl.schaal;
      const m = new THREE.Matrix4().compose(p.set(pl.x, this.e.hoogte(pl.x, pl.z) - 0.05, pl.z), q.setFromAxisAngle(as, pl.draai), s.set(sch, sch, sch));
      (lijst.get(naam) || lijst.set(naam, []).get(naam)).push({ m, id });
    };
    for (const b of this.e.planten.bomen) zet(b.soort, b, b.id);
    for (const k of this.e.planten.klein) zet(k.soort, k, null);
    for (const r of this.e.rotsen) zet('rots', r, r.id);
    this.plekken = new Map(); this.inst = [];
    for (const [naam, items] of lijst) {
      const bron = this.w.mod[naam].scene; bron.updateMatrixWorld(true);
      bron.traverse(o => {
        if (!o.isMesh) return;
        const im = new THREE.InstancedMesh(o.geometry, groener(o.material), items.length);
        im.castShadow = /^tree|plant_bushLarge|rock_large/.test(naam); im.receiveShadow = true;
        items.forEach((it, i) => { im.setMatrixAt(i, it.m.clone().multiply(o.matrixWorld)); if (it.id) (this.plekken.get(it.id) || this.plekken.set(it.id, []).get(it.id)).push({ im, i, basis: it.m.clone(), lokaal: o.matrixWorld.clone() }); });
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); this.groep.add(im); this.inst.push(im);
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
  verbergBoom(id) { this.zetBoom(id, 1); }
}
