// Pakt modellen uit het spel uit voor Blender (zonder compressie). node tools/uitpakken.mjs <map> naam [...]
import { NodeIO, getBounds } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { dequantize } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import sharp from '/root/tools/homo-assets/node_modules/sharp/dist/index.cjs';
import fs from 'fs';
await MeshoptDecoder.ready; const [, , map, ...namen] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), maten = {}; fs.mkdirSync(map, { recursive: true });
for (const n of namen) {
  const doc = await io.read(new URL(`../assets/modellen/${n}.glb`, import.meta.url).pathname); await doc.transform(dequantize());
  for (const t of doc.getRoot().listTextures()) if (t.getMimeType() !== 'image/png') { t.setImage(await sharp(t.getImage()).png().toBuffer()); t.setMimeType('image/png'); }
  for (const e of doc.getRoot().listExtensionsUsed()) if (/meshopt|quantization|webp/.test(e.extensionName)) e.dispose();
  const b = getBounds(doc.getRoot().listScenes()[0]); maten[n] = [b.min, b.max]; await io.write(`${map}/${n}.glb`, doc);
}
fs.writeFileSync(`${map}/maten.json`, JSON.stringify(maten)); for (const [n, b] of Object.entries(maten)) console.log(n.padEnd(24), b.map(v => v.map(x => x.toFixed(2)).join(' ')).join('  |  '));
