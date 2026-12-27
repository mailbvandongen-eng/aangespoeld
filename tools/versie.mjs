// Zet het versienummer en ?v=<versie>-<code> (cache-busting) in index.html en versie.json. Draait vóór elke commit.
import fs from 'fs'; import crypto from 'crypto'; import path from 'path';
const root = new URL('..', import.meta.url).pathname;
const VERSIE = /versie: '(\d+\.\d+\.\d+)'/.exec(fs.readFileSync(root + 'src/versies.js', 'utf8'))[1];
const lijst = (d) => fs.readdirSync(root + d).filter(f => /\.(js|mjs|css)$/.test(f)).map(f => d + '/' + f);
const bestanden = [...lijst('src'), ...lijst('lib')];
const h = crypto.createHash('sha1'); for (const f of bestanden) h.update(fs.readFileSync(root + f));
for (const d of ['assets/modellen', 'assets/geluid', 'assets/beeld']) for (const f of fs.readdirSync(root + d).sort()) h.update(f + fs.statSync(root + d + '/' + f).size);
// per model een eigen kenmerk: na een update haalt de telefoon alleen op wat veranderd is, en nooit oud en nieuw door elkaar
const kenmerk = {}; for (const n of JSON.parse(fs.readFileSync(root + 'assets/modellen.json'))) kenmerk[n] = crypto.createHash('sha1').update(fs.readFileSync(`${root}assets/modellen/${n}.glb`)).digest('hex').slice(0, 8);
fs.writeFileSync(root + 'assets/modelkenmerk.json', JSON.stringify(kenmerk) + '\n'); h.update(JSON.stringify(kenmerk));
const v = VERSIE + '-' + h.digest('hex').slice(0, 8);
const map = {}; for (const f of bestanden.filter(f => /\.m?js$/.test(f))) { map['./' + f] = './' + f + '?v=' + v; map[f.replace(/^src\//, './').replace(/^lib\//, '../lib/')] ||= undefined; }
const imports = Object.fromEntries(Object.entries(map).filter(([, x]) => x));
let html = fs.readFileSync(root + 'index.html', 'utf8');
html = html.replace(/<!-- versie -->[\s\S]*<!-- \/versie -->/, `<!-- versie -->\n<script type="importmap">${JSON.stringify({ imports })}</script>\n<script>window.AANG_V = '${v}';</script>\n<script type="module" src="./src/main.js?v=${v}"></script>\n<!-- /versie -->`);
html = html.replace(/href="src\/stijl\.css[^"]*"/, `href="src/stijl.css?v=${v}"`);
fs.writeFileSync(root + 'index.html', html);
fs.writeFileSync(root + 'versie.json', JSON.stringify({ versie: VERSIE, code: v }) + '\n');
console.log('versie', v);
