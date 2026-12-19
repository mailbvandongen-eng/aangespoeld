// Zet de Quaternius Ultimate Animated Character Pack-figuren (CC0) om naar kleine glb's: m_<naam>.glb
// node tools/mensen.mjs   (bron: /root/aang-test/uac/glTF, zie README)
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, resample, meshopt } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const BRON = '/root/aang-test/uac/glTF/', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
for (const f of fs.readdirSync(BRON).filter(f => f.endsWith('.gltf'))) {
  const doc = await io.read(BRON + f);
  await doc.transform(resample({ tolerance: 1e-3 }), dedup(), prune({ keepAttributes: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const uit = UIT + 'm_' + f.replace('.gltf', '') + '.glb'; await io.write(uit, doc);
  console.log(f, Math.round(fs.statSync(uit).size / 1024) + ' kB');
}
fs.writeFileSync(new URL('../assets/modellen.json', import.meta.url).pathname, JSON.stringify(fs.readdirSync(UIT).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort()));
