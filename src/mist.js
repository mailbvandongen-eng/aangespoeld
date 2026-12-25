// De mist: één kaartje (64x54) dat elk materiaal in de wereld leest. Wat je nog niet gezien hebt wordt een wolkendek.
import * as THREE from '../lib/three.module.js';
const wit = new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat); wit.needsUpdate = true;
export const MIST = { uMist: { value: wit }, uMistB: { value: new THREE.Vector4(0, 0, 1, 1) }, uMistT: { value: 0 }, uMistL: { value: 1 }, uNabij: { value: 0 } };
export const MIST_GLSL = `
  uniform sampler2D uMist; uniform vec4 uMistB; uniform float uMistT; uniform float uMistL;
  float mistH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float mistR(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mistH(i), mistH(i + vec2(1, 0)), f.x), mix(mistH(i + vec2(0, 1)), mistH(i + vec2(1, 1)), f.x), f.y); }
  vec3 metMist(vec3 kl, vec2 p) {
    float v = texture2D(uMist, (p - uMistB.xy) / uMistB.zw).r; if (v > 0.995) return kl;
    float a = mistR(p * 0.09 + vec2(uMistT * 0.05, 0.0)), b = mistR(p * 0.27 - vec2(0.0, uMistT * 0.08)), n = a * 0.65 + b * 0.35;
    float zicht = smoothstep(0.28, 0.72, v + (n - 0.5) * 0.4 * (1.0 - abs(v * 2.0 - 1.0)));
    return mix(mix(vec3(0.66, 0.75, 0.80), vec3(0.90, 0.94, 0.95), n) * (0.35 + 0.65 * uMistL), kl, zicht);
  }`;
// geldt voor alle gewone materialen; eigen shaders (zee, lucht) en deeltjes regelen het zelf
THREE.Material.prototype.onBeforeCompile = function (s) {
  // bomen vlak voor de camera lossen op, zodat je altijd ziet wat erachter gebeurt (zie hieronder: uNabij, in meters)
  if (this.isShaderMaterial || this.isSpriteMaterial || this.fog === false || !s.fragmentShader.includes('#include <fog_fragment>') || !s.vertexShader.includes('#include <fog_vertex>')) return;
  Object.assign(s.uniforms, MIST);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMistP;\nvarying float vVer;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvVer = 1e5;\n#ifdef USE_INSTANCING\nvVer = -mvPosition.z;\n#endif\nvec4 mistW = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nmistW = instanceMatrix * mistW;\n#endif\nvMistP = (modelMatrix * mistW).xz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMistP;\nvarying float vVer;\nuniform float uNabij;' + MIST_GLSL).replace('#include <fog_fragment>', '#include <fog_fragment>\nif (vVer < uNabij && smoothstep(uNabij * 0.9, uNabij, vVer) < 0.03 + 0.97 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard;\ngl_FragColor.rgb = metMist(gl_FragColor.rgb, vMistP);');
};
export class Mist {
  constructor(k, e, CEL) { // k = kaart uit verkennen.js
    this.n = k.nx * k.nz; this.nu = new Float32Array(this.n); this.data = new Uint8Array(this.n); this.bezig = true;
    this.tex = new THREE.DataTexture(this.data, k.nx, k.nz, THREE.RedFormat); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    MIST.uMist.value = this.tex; MIST.uMistB.value.set(e.x0, e.z0, k.nx * CEL, k.nz * CEL);
  }
  stap(gezien, dt, licht, meteen = false) { // langzaam optrekken
    MIST.uMistT.value += dt; MIST.uMistL.value = licht; if (!this.bezig && !meteen) return; let bezig = false;
    for (let i = 0; i < this.n; i++) { const d = gezien[i] - this.nu[i]; if (d) { this.nu[i] = meteen || Math.abs(d) < 0.01 ? gezien[i] : this.nu[i] + d * Math.min(1, dt * 1.6); this.data[i] = Math.round(this.nu[i] * 255); if (this.nu[i] !== gezien[i]) bezig = true; } }
    this.tex.needsUpdate = true; this.bezig = bezig;
  }
}
