// Het dorpshuis en de buitenposten (Bob 27-12: "Bouw stap 1 t/m 4"). Regels zonder three.js.
// Dorpshuis: groeit in drie stappen (huis → burcht → kasteel). Elke stap geeft nieuwe gebouwen; in de kelder ligt een deel veilig voor dieven.
// Buitenpost: op een ander eiland, naast iets dat je thuis niet hebt (klei). Twee mensen werken er, een bootje brengt het naar huis.
import { EILANDEN, eilandBij } from './terrein.js';
import { kaart } from './verkennen.js';
import { zeeRoute, vaarNaar } from './zee.js';
import { kampVan } from './landen.js';
// wat het kost om een gebouw naar de volgende stap te brengen (index = nieuwe stap)
export const STAPPEN = {
  dorpshuis: [null, null, { kosten: { planken: 40, steen: 24, ijzer: 8 }, werk: 300 }, { kosten: { klei: 60, planken: 40, ijzer: 20 }, werk: 420 }],
  toren: [null, null, { kosten: { klei: 20, steen: 20 }, werk: 160 }, { kosten: { klei: 40, planken: 20, ijzer: 10 }, werk: 240 }],
};
export const stapVan = (g) => g.niveau || 1;
export const dorpshuis = (spel) => spel.gebouwen.find(g => g.type === 'dorpshuis' && g.klaar);
export const niveau = (spel) => { const g = dorpshuis(spel); return g ? stapVan(g) : 0; };
export const KELDER = [0, 20, 50, 100], kelder = (spel) => KELDER[niveau(spel)]; // zoveel van elke soort kan niet gestolen worden
export const inBouw = (g) => !g.klaar || g.verbouw !== undefined;
export function magVerbeteren(spel, g) {
  const d = STAPPEN[g.type]?.[stapVan(g) + 1]; if (!d || !g.klaar) return 'af'; if (g.verbouw !== undefined) return 'bezig';
  if (g.type !== 'dorpshuis' && stapVan(g) >= niveau(spel)) return 'niveau'; // een toren kan niet verder dan het dorpshuis
  return Object.entries(d.kosten).every(([k, v]) => (spel.voorraad[k] || 0) >= v) ? null : 'geld';
}
// ---------- buitenposten ----------
// tijd = seconden graven per keer; n = wat één keer opbrengt
export const BRON = { klei: { tijd: 9, n: 2 }, ijzer: { tijd: 11, n: 1 }, eten: { tijd: 9, n: 4 }, steen: { tijd: 9, n: 3 } };
export const POST_MAX = 40, POST_MENSEN = 2, LADING = 16, SLOEP_SNEL = 5, POST_VER = 9;
export const bronBij = (e, x, z, r = POST_VER) => { const b = kaart(e).bronnen[eilandBij({ x, z })]; return b && Math.hypot(b.x - x, b.z - z) < r ? b : null; };
export const postOp = (spel, id) => spel.gebouwen.find(g => g.type === 'post' && eilandBij(g) === id);
const naast = (h, dx) => ({ x: h.x + dx, z: h.z }), routes = new Map();
function route(e, g, id) { // de route is elke keer dezelfde: één keer uitrekenen
  const n = EILANDEN.indexOf(id); if (!routes.has(id)) routes.set(id, zeeRoute(e, naast(e.eilanden[id].haven, 7), naast(e.eilanden.thuis.haven, -9 - n * 2)));
  const van = naast(e.eilanden[id].haven, 7); return { heen: routes.get(id).map(p => ({ ...p })), terug: [...routes.get(id).slice(0, -1).reverse().map(p => ({ ...p })), van], van };
}
export function stapPosten(spel, e, dt, ev) {
  for (const g of spel.gebouwen) if (g.type === 'post' && g.klaar) {
    const id = eilandBij(g), b = bronBij(e, g.x, g.z, 20); if (!b) continue; g.voor ||= 0; let s = g.sloep; if (!s) { const { van } = route(e, g, id); s = g.sloep = { x: van.x, z: van.z, kijk: 0, fase: 'laadt', klok: 0, n: 0, route: [] }; }
    const dicht = kampVan(spel, id) === 'west'; // de Wreckers hebben het eiland terug
    if (s.vlucht && s.fase === 'laadt') { // iedereen aan boord en naar huis
      const er = spel.mensen.filter(m => s.vlucht.includes(m.id)), st = e.eilanden[id].strand; s.klok += dt; for (const m of er) if (!m.vaart && (Math.hypot(m.x - st.x, m.z - st.z) < 3.5 || s.klok > 45)) { m.vaart = g.id; m.taak = null; }
      for (const m of er) if (m.vaart === g.id) { m.x = s.x; m.z = s.z; } if (er.every(m => m.vaart === g.id)) { s.fase = 'evac'; s.gang = 0; s.route = route(e, g, id).heen; } }
    else if (s.fase === 'evac') { const er = spel.mensen.filter(m => m.vaart === g.id), t = e.strand; const klaar = vaarNaar(s, null, SLOEP_SNEL + 2, dt); er.forEach((m, i) => { m.x = s.x; m.z = s.z; if (klaar) { delete m.vaart; m.x = t.x - 2 + i * 1.1; m.z = t.z - 1.5; m.taak = null; } }); if (klaar) { s.fase = 'wacht'; delete s.vlucht; } }
    else if (s.fase === 'wacht') { if (!dicht) { s.fase = 'terug'; s.gang = 0; s.route = route(e, g, id).terug; } }
    else if (s.fase === 'laadt' && dicht) { /* niemand werkt hier nu */ }
    else if (s.fase === 'laadt') { s.klok += dt; if (g.voor >= LADING / 2 && s.klok > 6) { s.n = Math.min(LADING, g.voor); g.voor -= s.n; s.fase = 'heen'; s.gang = 0; s.route = route(e, g, id).heen; } }
    else if (s.fase === 'heen') { if (vaarNaar(s, null, SLOEP_SNEL, dt)) { s.fase = 'lost'; s.klok = 0; } }
    else if (s.fase === 'lost') { s.klok += dt; if (s.klok > 3) { spel.voorraad[b.wat] = (spel.voorraad[b.wat] || 0) + s.n; ev.push({ t: 'lading', wat: b.wat, n: s.n, x: s.x, z: s.z }); s.n = 0; s.fase = 'terug'; s.gang = 0; s.route = route(e, g, id).terug; } }
    else if (vaarNaar(s, null, SLOEP_SNEL, dt)) { s.fase = 'laadt'; s.klok = 0; }
  }
}
