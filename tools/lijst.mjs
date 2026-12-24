// Welke modellen gebruikt het spel echt? Schrijft assets/modellen.json en gooit weg wat nergens genoemd wordt.
// node tools/lijst.mjs [--weg]   (draai dit na modellen/natuur/mensen/bomen/tropisch/zee.mjs: die zetten alles in de lijst)
import fs from 'fs';
import { maakEiland } from '../src/terrein.js';
const MAP = new URL('../assets/modellen/', import.meta.url).pathname, SRC = new URL('../src/', import.meta.url).pathname;
const code = fs.readdirSync(SRC).filter(f => f.endsWith('.js') && !['bosjes.js', 'tropisch.js', 'versies.js'].includes(f)).map(f => fs.readFileSync(SRC + f, 'utf8')).join('\n');
const bomen = new Set(maakEiland().planten.bomen.map(b => b.model));
const bron = /^k_trees_/; // alleen bron voor tools/bomen.mjs, niet laden
const alle = fs.readdirSync(MAP).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort();
const nodig = alle.filter(n => !bron.test(n) && (bomen.has(n) || new RegExp(`['"\`]${n}['"\`]`).test(code)));
if (process.argv.includes('--weg')) for (const n of alle) if (!nodig.includes(n) && !bron.test(n)) fs.unlinkSync(MAP + n + '.glb');
fs.writeFileSync(MAP + '../modellen.json', JSON.stringify(nodig));
console.log(alle.length, '→', nodig.length, 'modellen,', (nodig.reduce((t, n) => t + fs.statSync(MAP + n + '.glb').size, 0) / 1e6).toFixed(1), 'MB');
