// Haai en rommel voor de intro en het strand (Quaternius Pirate Kit en Survival Pack, CC0). Bron: /tmp/aang-dl/glb (zie README).
// node tools/zee.mjs
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt, textureCompress } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const BRON = '/tmp/aang-dl/glb', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
// plus scheepsrommel uit Quaternius' Survival Pack (CC0): vlot, rugzak, jerrycan, blikjes, EHBO-doos, waterfles
for (const [bron, naam] of [['Pirate_Shark', 'z_haai'], ['Pirate_Prop_Bottle', 'z_fles'], ['Pirate_Barrel', 'z_ton'], ['Surviv_Raft', 'z_vlot'], ['Surviv_Backpack', 'z_rugzak'], ['Surviv_Gas_Can', 'z_jerrycan'], ['Surviv_Can', 'z_blik'], ['Surviv_Can_Broken', 'z_blikkapot'], ['Surviv_First_Aid_Kit', 'z_ehbo'], ['Surviv_Water_Bottle', 'z_waterfles']]) {
  const doc = await io.read(`${BRON}/${bron}.glb`);
  for (const a of doc.getRoot().listAnimations()) a.setName(a.getName().split('|').pop());
  await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(UIT + naam + '.glb', doc); console.log(naam, Math.round(fs.statSync(UIT + naam + '.glb').size / 1024), 'kB');
}
fs.writeFileSync(new URL('../assets/modellen.json', import.meta.url).pathname, JSON.stringify(fs.readdirSync(UIT).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort()));
