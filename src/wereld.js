// De 3D-wereld: renderer, camera met vingerbediening, zee, lucht, licht, modellen laden, deeltjes en plaatjes voor knoppen.
import * as THREE from '../lib/three.module.js';
import { GLTFLoader, SkeletonUtils } from '../lib/three-addons.js';
import { MIST, MIST_GLSL } from './mist.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.mjs';

export { THREE, SkeletonUtils };

// Alle modellen staan in assets/modellen; de lijst komt uit assets/modellen.json (tools/modellen.mjs)
let MODELLEN = [];

// Sneeuw: elk materiaal van het eiland krijgt een witte laag op alles wat naar boven kijkt (winter)
export const sneeuw = { value: 0 };
export function metSneeuw(mat, { zonderWater = false } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSneeuw = sneeuw;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;\nvarying vec3 vWP;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvec4 wpI = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwpI = instanceMatrix * wpI;\n#endif\nvWP = (modelMatrix * wpI).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSneeuw;\nvarying vec3 vWN;\nvarying vec3 vWP;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${zonderWater ? 'if (vWP.y < -0.02) { vec4 tw = texture2D(map, vMapUv); if (tw.b > tw.r + 0.12 && tw.b > tw.g) discard; }' : ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float boven = smoothstep(0.45, 0.85, normalize(vWN).y);
        float korrel = fract(sin(dot(floor(vWP.xz * 9.0), vec2(12.9898, 78.233))) * 43758.5453);
        float s = uSneeuw * boven * (0.7 + 0.2 * korrel) * step(-0.15, vWP.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 1.0), s);`);
  };
  mat.customProgramCacheKey = () => 'sneeuw' + (zonderWater ? '-w' : '');
  return mat;
}

// Zachte rondjes voor stof, rook, vuur en vonken
// Zelf uitgerekend (geen canvas): op de iPhone gaf een canvas-textuur gekleurde ruis in de rook.
function rondjeTex() {
  const N = 64, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2), i = (y * N + x) * 4;
    const a = r >= 1 ? 0 : r < 0.45 ? 1 - r / 0.45 * 0.3 : 0.7 * (1 - (r - 0.45) / 0.55);
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(Math.max(0, a) * 255);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export class Deeltjes {
  constructor(scene, camera, max, additief, tex = null) {
    this.camera = camera; this.max = max; this.d = [];
    this.mat = new THREE.MeshBasicMaterial({ map: tex || rondjeTex(), transparent: true, depthWrite: false, blending: additief ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), this.mat, max); this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.renderOrder = additief ? 6 : 5; scene.add(this.mesh); this.m4 = new THREE.Matrix4(); this.kl = new THREE.Color(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  zet(p) { if (this.d.length >= this.max) this.d.shift(); this.d.push({ t: 0, zw: 0, groei: 0, wrijving: 0, vx: 0, vy: 0, vz: 0, ...p }); }
  stap(dt) {
    const q = this.camera.quaternion; let n = 0;
    for (let i = this.d.length - 1; i >= 0; i--) {
      const p = this.d[i]; p.t += dt; if (p.t >= p.duur) { this.d.splice(i, 1); continue; }
      p.vy -= p.zw * dt; const w = 1 - p.wrijving * dt; p.vx *= w; p.vy *= w; p.vz *= w; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.zw && p.y < 0.02) { p.y = 0.02; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
    }
    for (const p of this.d) {
      const f = p.t / p.duur, s = p.maat * (1 + p.groei * f) * (p.krimp ? 1 - f : 1) * (p.vervaag ? Math.min(1, (1 - f) * 2.2) : 1) * Math.min(1, p.t * 12);
      this.m4.compose(this.v.set(p.x, p.y, p.z), q, this.s.set(s * (p.breed || 1), s * (p.hoog || 1), s)); this.mesh.setMatrixAt(n, this.m4);
      this.kl.setRGB(p.r, p.g, p.b); if (p.helder) this.kl.multiplyScalar(1 - f * 0.7); this.mesh.setColorAt(n, this.kl); n++;
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
  leeg() { this.d.length = 0; this.mesh.count = 0; }
}

// ---------- de zee ----------
const ZEE_VS = `
  uniform float uTijd; uniform float uWinter;
  varying vec3 vWP; varying float vGolf;
  #include <fog_pars_vertex>
  void main() {
    vec3 p = position;
    vec4 w = modelMatrix * vec4(p, 1.0);
    float g = sin(w.x * 0.9 + uTijd * 1.3) * 0.5 + sin(w.z * 1.3 - uTijd * 1.1) * 0.35 + sin((w.x + w.z) * 2.1 + uTijd * 2.0) * 0.15;
    w.y += g * 0.02 * (1.0 - uWinter);
    vGolf = g; vWP = w.xyz;
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const ZEE_FS = `
  uniform float uTijd; uniform float uWinter; uniform sampler2D uMasker; uniform vec4 uBereik; uniform vec3 uZon; uniform float uLicht;
  varying vec3 vWP; varying float vGolf;
  #include <fog_pars_fragment>
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruis(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  ` + MIST_GLSL + `
  void main() {
    vec2 uv = (vWP.xz - uBereik.xy) / uBereik.zw;
    float m = (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) ? 0.0 : texture2D(uMasker, uv).r;
    float n1 = ruis(vWP.xz * 0.9 + vec2(uTijd * 0.12, uTijd * 0.08));
    float n2 = ruis(vWP.xz * 2.7 - vec2(uTijd * 0.2, -uTijd * 0.15));
    vec3 diep = vec3(0.07, 0.29, 0.45), midden = vec3(0.11, 0.45, 0.6), ondiep = vec3(0.27, 0.72, 0.74);
    float ond = smoothstep(0.05, 0.75, m);
    vec3 kl = mix(diep, midden, smoothstep(0.0, 0.25, m + n1 * 0.08));
    kl = mix(kl, ondiep, ond);
    // schuimranden langs de kust, die langzaam heen en weer gaan
    float rand = smoothstep(0.62, 0.8, m) * (1.0 - smoothstep(0.9, 1.0, m));
    float golfjes = smoothstep(0.55, 0.95, sin(m * 34.0 - uTijd * 1.6 + n2 * 2.5) * 0.5 + 0.5) * smoothstep(0.3, 0.7, m) * (1.0 - smoothstep(0.82, 0.92, m));
    float schuim = clamp(rand * (0.55 + 0.45 * n2) + golfjes * 0.55, 0.0, 1.0);
    // lichtschittering
    float glans = smoothstep(0.78, 0.95, n2 * 0.6 + n1 * 0.4);
    kl += vec3(1.0, 0.97, 0.9) * glans * 0.12 * (1.0 - ond);
    kl = mix(kl, vec3(0.96, 0.98, 1.0), schuim * 0.85);
    // winter: ijs
    vec3 ijs = mix(vec3(0.78, 0.88, 0.94), vec3(0.93, 0.97, 1.0), n1 * 0.6 + n2 * 0.4);
    float scheur = smoothstep(0.02, 0.0, abs(ruis(vWP.xz * 0.6) - 0.5)) * 0.25;
    ijs -= scheur;
    kl = mix(kl, ijs, uWinter);
    kl *= uLicht; kl = mix(kl, kl * vec3(0.55, 0.65, 1.1), 1.0 - uLicht); // 's nachts donker en blauwer
    gl_FragColor = vec4(kl, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

export class Wereld {
  constructor(houder) {
    this.houder = houder;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.localClippingEnabled = true; // gebouwen in aanbouw: van onderen af zichtbaar
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    houder.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 700);
    this.kijk = { x: 0, z: 0, afstand: 26, min: 9, max: 40, hoek: 0.98, draai: 0.32, grens: 14 };
    this.doelKijk = null;
    this.maakLicht(); this.maakLucht(); this.maakZee();
    this.stof = new Deeltjes(this.scene, this.camera, 700, false);
    this.gloed = new Deeltjes(this.scene, this.camera, 500, true);
    this.groep = new THREE.Group(); this.scene.add(this.groep);
    this.mod = {}; this.mixers = new Set(); this.elkeFrame = new Set();
    this.klok = new THREE.Clock(); this.tijd = 0;
    this.maat(); addEventListener('resize', () => this.maat()); window.visualViewport?.addEventListener('resize', () => this.maat());
    if (window.ResizeObserver) new ResizeObserver(() => this.maat()).observe(houder);
    addEventListener('orientationchange', () => setTimeout(() => this.maat(), 300));
    this.bediening();
    r.setAnimationLoop(() => this.frame());
  }
  maat() {
    const b = this.houder.clientWidth || innerWidth, h = this.houder.clientHeight || innerHeight; this.b = b; this.h = h;
    this.renderer.setSize(b, h); this.camera.aspect = b / h;
    // staand scherm: iets verder weg zodat het eiland past
    this.camera.fov = b < h ? 46 : 36; this.camera.updateProjectionMatrix();
  }
  maakLicht() {
    this.hemel = new THREE.HemisphereLight(0xe4f1ff, 0x7a8a5a, 1.9); this.scene.add(this.hemel);
    const zon = this.zon = new THREE.DirectionalLight(0xfff0d8, 2.6);
    zon.position.set(-14, 26, 12); zon.castShadow = true; zon.shadow.mapSize.set(2048, 2048);
    const c = zon.shadow.camera; c.left = -32; c.right = 32; c.top = 32; c.bottom = -32; c.near = 1; c.far = 140; zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.03;
    this.scene.add(zon); this.scene.add(zon.target);
  }
  maakLucht() {
    this.scene.fog = new THREE.Fog(0xbcd9ea, 110, 280);
    const geo = new THREE.SphereGeometry(500, 32, 16);
    this.luchtMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { boven: { value: new THREE.Color(0x4f8fcf) }, rand: { value: new THREE.Color(0xcde4f0) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 boven; uniform vec3 rand; varying vec3 vP; void main(){ float h = clamp(vP.y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(rand, boven, pow(h, 0.7)), 1.0);\n#include <colorspace_fragment>\n}',
    });
    this.lucht = new THREE.Mesh(geo, this.luchtMat); this.scene.add(this.lucht);
  }
  maakZee() {
    const geo = new THREE.PlaneGeometry(700, 700, 200, 200); geo.rotateX(-Math.PI / 2);
    const c = document.createElement('canvas'); c.width = c.height = 4; this.masker = new THREE.CanvasTexture(c);
    this.zeeMat = new THREE.ShaderMaterial({
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTijd: { value: 0 }, uWinter: { value: 0 }, uMasker: { value: null }, uBereik: { value: new THREE.Vector4(-20, -20, 40, 40) }, uZon: { value: new THREE.Vector3(0, 1, 0) }, uLicht: { value: 1 } }]),
      vertexShader: ZEE_VS, fragmentShader: ZEE_FS,
    });
    this.zeeMat.uniforms.uMasker.value = this.masker; Object.assign(this.zeeMat.uniforms, MIST);
    this.zee = new THREE.Mesh(geo, this.zeeMat); // zeehoogte net boven de randjes van de kusttegels (-0.1) en onder het strand
    this.zee.position.y = -0.13; this.zee.receiveShadow = false; this.scene.add(this.zee);
  }
  // Masker voor ondiep water en schuim: land wit, zacht aflopend naar zee
  zetKust(punten, bereik) { // punten: [{x,z,straal}], bereik: {x,z,b}
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter';
    const s = N / bereik.b;
    for (const p of punten) {
      const x = (p.x - bereik.x) * s, y = (p.z - bereik.z) * s, r = (p.straal || 2.3) * s;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    this.masker.image = c; this.masker.needsUpdate = true; this.masker.flipY = false;
    this.zeeMat.uniforms.uBereik.value.set(bereik.x, bereik.z, bereik.b, bereik.b);
  }
  // Masker uit een kant-en-klaar canvas (wit = land/ondiep, zwart = diepe zee)
  zetMasker(c, bereik) {
    this.masker.image = c; this.masker.needsUpdate = true; this.masker.flipY = false;
    this.zeeMat.uniforms.uBereik.value.set(bereik.x, bereik.z, bereik.b, bereik.b);
  }
  zetSeizoen(winter) {
    this.winterDoel = winter ? 1 : 0;
  }

  // ---------- modellen ----------
  async laad(voortgang) {
    const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
    const kenmerk = await (await fetch('./assets/modelkenmerk.json?v=' + (window.AANG_V || Date.now()))).json(); MODELLEN = Object.keys(kenmerk);
    // KayKit-natuur (zoals in Fjordvuur): één gedeelde kleurenkaart
    const atlas = await new THREE.TextureLoader().loadAsync('./assets/beeld/hexagons_medieval.png'); atlas.colorSpace = THREE.SRGBColorSpace; atlas.flipY = false;
    this.atlasMat = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.85, metalness: 0 }); const atlasKleur = this.atlasMat.clone(); atlasKleur.vertexColors = true; // met de schaduw uit Blender (tools/blender/gebouwen.py)
    let klaar = 0;
    await Promise.all(MODELLEN.map(async (naam) => {
      const g = await l.loadAsync(`./assets/modellen/${naam}.glb?v=${kenmerk[naam]}`);
      g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material.name === 'atlas') { o.material = atlasKleur; return; } for (const m of [].concat(o.material)) if (m.metalness > 0.2) { m.metalness = 0.05; m.roughness = Math.max(0.6, m.roughness); } /* metaal zonder omgeving wordt zwart */ if (naam.startsWith('k_') && naam !== 'k_bijl' && !o.material.map) o.material = this.atlasMat; } });
      this.mod[naam] = g; voortgang?.(++klaar / MODELLEN.length);
    }));
    // echte vlam- en rookplaatjes (Kenney Particle Pack, CC0)
    const tl = new THREE.TextureLoader(), tex = async (n) => { const t = await tl.loadAsync(`./assets/beeld/${n}.png`); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const [vlam, vuur, rook] = await Promise.all(['vlam', 'vuur', 'rook'].map(tex));
    this.vlam = new Deeltjes(this.scene, this.camera, 600, true, vlam);
    this.vuurgloed = new Deeltjes(this.scene, this.camera, 200, true, vuur);
    this.rook = new Deeltjes(this.scene, this.camera, 300, false, rook);
  }
  kloon(naam) { const o = this.mod[naam].scene.clone(); return o; }

  // ---------- camera ----------
  zetKijk(x, z, afstand, direct = false) {
    if (direct) { this.kijk.x = x; this.kijk.z = z; if (afstand) this.kijk.afstand = afstand; this.doelKijk = null; }
    else this.doelKijk = { x, z, afstand: afstand || this.kijk.afstand };
  }
  plaatsCamera() {
    const k = this.kijk, c = this.camera;
    const h = k.hoek - (k.afstand - k.min) / (k.max - k.min) * 0.12; // ver weg iets meer van boven
    const y = k.y || 0; // de intro kijkt soms naar iets hoogs (de reling)
    c.position.set(k.x + Math.sin(k.draai) * Math.cos(h) * k.afstand, y + Math.sin(h) * k.afstand, k.z + Math.cos(k.draai) * Math.cos(h) * k.afstand);
    c.lookAt(k.x, y, k.z); MIST.uNabij.value = k.afstand > 60 ? 0 : k.afstand * Math.max(0.46, 0.75 - k.afstand * 0.0085); // dichtbij meer, van veraf minder
    const zr = this.zonRichting || { x: -14, y: 26, z: 12 }; this.zon.target.position.set(k.x, 0, k.z); this.zon.position.set(k.x + zr.x * 1.6, zr.y * 1.6, k.z + zr.z * 1.6);
    this.lucht.position.set(c.position.x, 0, c.position.z);
  }
  // straal vanuit de camera door een punt op het scherm
  straal(px, py) { const r = this.renderer.domElement.getBoundingClientRect(); this.ray2 ||= new THREE.Raycaster(); this.ray2.setFromCamera(new THREE.Vector2((px - r.left) / r.width * 2 - 1, -(py - r.top) / r.height * 2 + 1), this.camera); return this.ray2; }
  naarGrond(px, py, y = 0) {
    const v = new THREE.Vector3((px / this.b) * 2 - 1, -(py / this.h) * 2 + 1, 0.5).unproject(this.camera);
    const d = v.sub(this.camera.position).normalize(), c = this.camera.position;
    let t = (y - c.y) / d.y;
    // met reliëf: een paar keer bijstellen tot de straal de grond raakt
    if (this.hoogte) for (let i = 0; i < 6; i++) { const x = c.x + d.x * t, z = c.z + d.z * t, h = Math.max(-0.15, this.hoogte(x, z)); t = (h - c.y) / d.y; }
    return { x: c.x + d.x * t, z: c.z + d.z * t };
  }
  naarScherm(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); return { x: (v.x + 1) / 2 * this.b, y: (1 - v.y) / 2 * this.h, voor: v.z < 1 }; }
  bediening() {
    const el = this.renderer.domElement, vingers = new Map(); let sleep = null, knijp = null, vaart = { x: 0, z: 0 };
    this.tik = null; // functie (x, z, px, py)
    let vak = null, vakKlok = null; // lang drukken en slepen: een groep kiezen
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId); vingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
      vaart = { x: 0, z: 0 }; this.doelKijk = null;
      clearTimeout(vakKlok); vak = null;
      if (vingers.size === 1 && this.vak) { const v = vingers.get(e.pointerId); vakKlok = setTimeout(() => { if (!sleep && vingers.size === 1 && Math.hypot(v.x - v.x0, v.y - v.y0) <= 9) { vak = { x: v.x0, y: v.y0 }; navigator.vibrate?.(15); this.vak(vak, { x: v.x, y: v.y }, false); } }, 380); }
      if (vingers.size === 2) { const [a, b] = [...vingers.values()]; knijp = { d: Math.hypot(a.x - b.x, a.y - b.y), af: this.kijk.afstand }; sleep = null; }
    });
    el.addEventListener('pointermove', e => {
      const v = vingers.get(e.pointerId); if (!v) return;
      const vorig = { x: v.x, y: v.y }; v.x = e.clientX; v.y = e.clientY;
      if (vingers.size === 2 && knijp) {
        const [a, b] = [...vingers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.kijk.afstand = Math.max(this.kijk.min, Math.min(this.kijk.max, knijp.af * knijp.d / Math.max(20, d)));
        // ook schuiven met het midden van de twee vingers
        const g0 = this.naarGrond(vorig.x, vorig.y), g1 = this.naarGrond(v.x, v.y);
        this.kijk.x -= (g1.x - g0.x) / 2; this.kijk.z -= (g1.z - g0.z) / 2; this.grens();
        return;
      }
      if (vak) { this.vak(vak, { x: v.x, y: v.y }, false); return; }
      if (!sleep && Math.hypot(v.x - v.x0, v.y - v.y0) > 9) { sleep = true; clearTimeout(vakKlok); }
      if (sleep) {
        const g0 = this.naarGrond(vorig.x, vorig.y), g1 = this.naarGrond(v.x, v.y);
        const dx = g0.x - g1.x, dz = g0.z - g1.z; this.volg = null; this.sleepTijd = performance.now(); this.kijk.x += dx; this.kijk.z += dz; this.grens();
        vaart = { x: dx * 60, z: dz * 60 };
      }
    });
    const los = e => {
      const v = vingers.get(e.pointerId); if (!v) return; vingers.delete(e.pointerId); clearTimeout(vakKlok);
      if (vak) { this.vak(vak, { x: v.x, y: v.y }, true); vak = null; sleep = null; return; }
      if (vingers.size < 2) knijp = null;
      if (!sleep && vingers.size === 0 && performance.now() - v.t0 < 600 && Math.hypot(v.x - v.x0, v.y - v.y0) <= 9) {
        const g = this.naarGrond(v.x, v.y); this.tik?.(g.x, g.z, v.x, v.y);
      }
      if (vingers.size === 0) { if (sleep) this.vaart = vaart; sleep = null; }
    };
    el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
    el.addEventListener('wheel', e => { e.preventDefault(); this.kijk.afstand = Math.max(this.kijk.min, Math.min(this.kijk.max, this.kijk.afstand * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
  }
  grens() { if (this.kijk.breed) { const k = this.kijk; k.x = Math.max(-k.breed, Math.min(k.breed, k.x)); k.z = Math.max(-185, Math.min(190, k.z)); return; } const g = this.kijk.grens, k = this.kijk; const l = Math.hypot(k.x - (k.mx || 0), k.z - (k.mz || 0)); if (l > g) { k.x = (k.mx || 0) + (k.x - (k.mx || 0)) * g / l; k.z = (k.mz || 0) + (k.z - (k.mz || 0)) * g / l; } }

  // ---------- elke frame ----------
  frame() {
    const dt = Math.min(0.05, this.klok.getDelta()); this.tijd += dt;
    if (this.vaart) { this.kijk.x += this.vaart.x * dt; this.kijk.z += this.vaart.z * dt; this.vaart.x *= Math.pow(0.02, dt); this.vaart.z *= Math.pow(0.02, dt); this.grens(); if (Math.hypot(this.vaart.x, this.vaart.z) < 0.05) this.vaart = null; }
    if (this.volg) { const p = this.volg(); if (!p) this.volg = null; else { const f = 1 - Math.pow(0.05, dt); this.kijk.x += (p.x - this.kijk.x) * f; this.kijk.z += (p.z - this.kijk.z) * f; } }
    if (this.doelKijk) {
      const d = this.doelKijk, f = 1 - Math.pow(0.03, dt);
      this.kijk.x += (d.x - this.kijk.x) * f; this.kijk.z += (d.z - this.kijk.z) * f; this.kijk.afstand += (d.afstand - this.kijk.afstand) * f;
      if (Math.hypot(d.x - this.kijk.x, d.z - this.kijk.z) < 0.02 && Math.abs(d.afstand - this.kijk.afstand) < 0.02) this.doelKijk = null;
    }
    // seizoen langzaam laten overgaan
    const w = this.winterDoel ?? 0, u = this.zeeMat.uniforms.uWinter;
    if (Math.abs(u.value - w) > 0.001) { u.value += (w - u.value) * Math.min(1, dt * 1.5); sneeuw.value = u.value; this.kleurSeizoen(u.value); }
    this.zeeMat.uniforms.uTijd.value = this.tijd;
    for (const m of this.mixers) m.update(dt);
    for (const f of this.elkeFrame) f(dt, this.tijd);
    this.stof.stap(dt); this.gloed.stap(dt); this.vlam?.stap(dt); this.vuurgloed?.stap(dt); this.rook?.stap(dt);
    this.plaatsCamera();
    this.renderer.render(this.scene, this.camera);
  }
  kleurSeizoen(w) {
    const z = new THREE.Color(0x4f8fcf), wi = new THREE.Color(0x9fb4c8);
    this.luchtMat.uniforms.boven.value.copy(z).lerp(wi, w);
    this.luchtMat.uniforms.rand.value.copy(new THREE.Color(0xcde4f0)).lerp(new THREE.Color(0xe6edf2), w);
    this.scene.fog.color.copy(new THREE.Color(0xbcd9ea)).lerp(new THREE.Color(0xdfe7ee), w);
    this.zon.color.copy(new THREE.Color(0xfff0d8)).lerp(new THREE.Color(0xdde8ff), w); this.zon.intensity = 2.6 - w * 0.6;
  }
  leeg() {
    for (const c of [...this.groep.children]) { this.groep.remove(c); }
    this.mixers.clear(); this.elkeFrame.clear(); this.stof.leeg(); this.gloed.leeg(); this.vlam?.leeg(); this.vuurgloed?.leeg(); this.rook?.leeg();
  }

  // ---------- plaatjes van echte modellen (voor knoppen) ----------
  plaatje(naam, { draai = [0.5, -0.7, 0], maat = 160, kader = 0.56, voorbereid } = {}) {
    const r = this.plaatjeR ||= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(maat, maat); r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping;
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x887766, 2.2)); const zon = new THREE.DirectionalLight(0xffffff, 2.2); zon.position.set(1, 3, 3); sc.add(zon);
    let o = typeof naam === 'string' ? this.mod[naam].scene.clone() : naam;
    if (voorbereid) voorbereid(o);
    const houder = new THREE.Group(); houder.add(o); houder.rotation.set(draai[0], draai[1], draai[2]); sc.add(houder);
    houder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(houder), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3());
    houder.position.sub(c); const m = Math.max(z.x, z.y) * kader;
    const cam = new THREE.OrthographicCamera(-m, m, m, -m, -100, 100); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
    r.render(sc, cam); return r.domElement.toDataURL('image/png');
  }
}
