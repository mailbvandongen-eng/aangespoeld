// Modellen voor het verkennen. KayKit Medieval Hexagon Pack (mijn, smidse), Kenney Pirate/Nature/Survival Kit (wrak, resten, ijzeren gereedschap),
// Quaternius (herten: Animated Animal Pack; kompas: Survival Pack; erts: Pirate Kit). Alles CC0. node tools/ontdek.mjs
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt, textureCompress, resample } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder, MeshoptDecoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import sharp from '/root/tools/homo-assets/node_modules/sharp/dist/index.cjs';
import fs from 'fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const K = '/root/aang-test/kand/', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
const BEWEEG = new Set(['Idle', 'Idle_Headlow', 'Walk', 'Gallop', 'Eating', 'Death', 'Attack_Headbutt']);
for (const [bron, naam] of [['mine_blue', 'k_mijn'], ['blacksmith_blue', 'k_smidse'], ['ship-wreck', 'o_wrak'], ['statue_ring', 'o_ring'], ['statue_columnDamaged', 'o_zuil'], ['lily_large', 'lily_large'], ['Animat_Deer', 'a_hert'], ['Animat_Stag', 'a_bok'], ['Surviv_Compass', 'z_kompas'], ['pz_i1ic0r7FUI', 'z_erts'], ['Pirate_Chicken_Leg', 'z_vlees'], ['tool-axe-upgraded', 'tool-axe-upgraded'], ['tool-pickaxe-upgraded', 'tool-pickaxe-upgraded'], ['tool-hammer-upgraded', 'tool-hammer-upgraded']]) {
  const doc = await io.read(K + bron + '.glb'), gehad = new Set();
  for (const a of doc.getRoot().listAnimations()) { const n = a.getName().split('|').pop(); if (!BEWEEG.has(n) || gehad.has(n)) { for (const c of a.listChannels()) c.dispose(); for (const s of a.listSamplers()) s.dispose(); a.dispose(); } else { gehad.add(n); a.setName(n); } }
  await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), resample(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 88 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(UIT + naam + '.glb', doc); console.log(naam, Math.round(fs.statSync(UIT + naam + '.glb').size / 1024), 'kB', [...gehad].join(','));
}
