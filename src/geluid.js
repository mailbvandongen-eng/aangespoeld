// Echte opnames (Freesound, Kenney), afgespeeld met Web Audio. Bronnen in README en in het Makers-scherm.
const NAMEN = ['zee', 'bijl', 'kraak', 'instort', 'plons', 'doek', 'vuur', 'donder', 'roei', 'juich', 'hamer', 'steen', 'val', 'munten', 'sis', 'spartel', 'zoef', 'zaag', 'aambeeld', 'water', 'schep', 'melk', 'hoorn', 'bel', 'feest',
  ...['klik', 'open', 'dicht', 'bevestig', 'fout', 'kies'].map(n => 'ui_' + n),
  ...['a', 'b', 'c'].flatMap(v => ['yes', 'ready', 'whatdo', 'command', 'commandsir', 'quickly', 'hurry', 'klaar', 'meer', 'stop'].map(z => `stem_${v}_${z}`))];
export class Geluid {
  constructor() { this.buf = {}; this.aan = localStorage.getItem('aangespoeld-geluid') !== 'uit'; this.ctx = null; this.sfeerBron = null; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.uit = this.ctx.createGain(); this.uit.gain.value = this.aan ? 1 : 0; this.uit.connect(this.ctx.destination);
    for (const n of NAMEN) fetch(`./assets/geluid/${n}.mp3`).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(d => { this.buf[n] = d; if (n === 'zee' || n === 'winter') this.sfeer(); }).catch(() => {});
  }
  zetAan(aan) { this.aan = aan; localStorage.setItem('aangespoeld-geluid', aan ? 'aan' : 'uit'); if (this.uit) this.uit.gain.setTargetAtTime(aan ? 1 : 0, this.ctx.currentTime, 0.05); }
  speel(naam, { volume = 1, toon = 1, variatie = 0.06, x = null, camX = null } = {}) {
    const b = this.buf[naam]; if (!b || !this.ctx) return;
    const bron = this.ctx.createBufferSource(); bron.buffer = b; bron.playbackRate.value = toon * (1 + (Math.random() - 0.5) * variatie * 2);
    const g = this.ctx.createGain(); g.gain.value = volume; let laatste = g;
    if (x !== null && camX !== null && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, (x - camX) / 500)); g.connect(p); laatste = p; }
    bron.connect(g); laatste.connect(this.uit); bron.start(); return bron;
  }
  // Een geluid dat blijft lopen (brand); volume 0 = stil
  lus(naam, volume) {
    if (!this.ctx) return; const b = this.buf[naam]; if (!b) return;
    const l = (this.lopend ||= {}); let s = l[naam];
    if (!s) { if (volume <= 0) return; const bron = this.ctx.createBufferSource(); bron.buffer = b; bron.loop = true; const g = this.ctx.createGain(); g.gain.value = 0; bron.connect(g); g.connect(this.uit); bron.start(); s = l[naam] = { bron, g }; }
    s.g.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.4);
  }
  // Sfeer: zee en meeuwen in de zomer, wind in de winter. Zacht in elkaar overvloeien.
  sfeer(winter = this.winter || false) {
    this.winter = winter; if (!this.ctx) return;
    for (const [naam, aan] of [['zee', !winter], ['winter', winter]]) {
      const b = this.buf[naam]; if (!b) continue;
      let s = (this.lussen ||= {})[naam];
      if (!s) { const bron = this.ctx.createBufferSource(); bron.buffer = b; bron.loop = true; const g = this.ctx.createGain(); g.gain.value = 0; bron.connect(g); g.connect(this.uit); bron.start(); s = this.lussen[naam] = { bron, g }; }
      s.g.gain.setTargetAtTime(aan ? 0.45 : 0, this.ctx.currentTime, 0.8);
    }
  }
}
