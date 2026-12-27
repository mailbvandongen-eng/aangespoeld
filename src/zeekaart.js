// De zeekaart: tik op de boot en kies een eiland. De eilanden hebben hun echte vorm; wat je nog niet kent ligt onder de wolken (Bob 27-12, naar Boom Beach).
import { EILANDEN, KLEIN, ZEE } from './terrein.js';
import { bekend, kistOp, WOLKEN } from './archipel.js';
import { kampVan } from './landen.js';
import { postOp, niveau } from './posten.js';
import { kaart } from './verkennen.js';
let plaat = null;
function tekenKaart(e) { // één keer: zee, ondiep water, strand en gras uit het echte raster
  if (plaat) return plaat; const c = document.createElement('canvas'); c.width = e.nx; c.height = e.nz; const g = c.getContext('2d'), d = g.createImageData(e.nx, e.nz);
  const kl = (y, bos, h) => y < ZEE - 0.9 ? [70, 150, 186] : y < ZEE + 0.05 ? [126, 200, 214] : y < 0.45 ? [240, 220, 166] : bos > 0.45 ? [98, 164, 72] : h > 0.8 ? [176, 190, 120] : [143, 202, 98];
  for (let j = 0; j < e.nz; j++) for (let i = 0; i < e.nx; i++) { const n = j * e.nx + i, y = e.h[n], licht = j > 0 ? Math.max(-14, Math.min(14, (e.h[n - e.nx] - y) * 26)) : 0, k = kl(y, e.bos[n], y / 6), a = n * 4; d.data[a] = k[0] - licht; d.data[a + 1] = k[1] - licht; d.data[a + 2] = k[2] - licht; d.data[a + 3] = 255; }
  g.putImageData(d, 0, 0);
  // de kleine eilanden iets groter getekend, anders verdwijnen ze achter hun plaatje
  const kopie = document.createElement('canvas'); kopie.width = e.nx; kopie.height = e.nz; kopie.getContext('2d').drawImage(c, 0, 0);
  for (const k of KLEIN) { const x = k.x - e.x0, y = k.z - e.z0, R = 36, G = 60; g.save(); g.beginPath(); g.ellipse(x, y, G, G * 0.92, 0, 0, 6.3); g.clip(); g.fillStyle = 'rgb(70,150,186)'; g.fillRect(x - G, y - G, G * 2, G * 2); g.drawImage(kopie, x - R, y - R, R * 2, R * 2, x - G, y - G, G * 2, G * 2); g.restore(); }
  return plaat = c.toDataURL('image/png');
}
export function kaartHtml(spel, e, BEELD, ploeg, hier, max) {
  const pos = (x, z) => `left:${((x - e.x0) / e.nx * 100).toFixed(1)}%;top:${((z - e.z0) / e.nz * 100).toFixed(1)}%`, b = spel.boot, over = spel.stam.over;
  const beeld = (id) => { const van = kampVan(spel, id), g = spel.mensen; if (id === 'thuis') return niveau(spel) ? 'dorpshuis' + niveau(spel) : 'g_kampvuur'; if (id === 'oost' || id === 'west') return 'v_' + id; if (van === 'west') return 'kamp'; if (van) return kaart(e).bronnen[id].wat; if (id === 'schat') return spel.schat ? 'g_kist' : 'schatkruis'; if (id === 'rif') return g.some(m => m.id === 'yara') ? 'palm' : 'p_yara'; return 'banaan'; };
  const knop = EILANDEN.map(id => { const i = e.eilanden[id];
    if (!bekend(spel, id)) return `<button class="wolk" data-wolk="${WOLKEN[id]}" style="${pos(i.x, i.z)}"><img src="${BEELD.wolk}" alt="Clouds"></button>`;
    const badge = [kistOp(spel, id) && 'kistje', postOp(spel, id)?.klaar && 'g_post', id === over?.naar && 'v_overval'].filter(Boolean).map(k => `<img class="badge" src="${BEELD[k]}" alt="">`).join('');
    return `<button class="eiland ${WOLKEN[id] !== undefined ? 'klein' : ''} ${id === b.plaats ? 'hier' : ''} ${kampVan(spel, id) === 'west' ? 'kamp' : ''} ${id === over?.naar ? 'gevaar' : ''}" data-k="${id}" style="${pos(i.x, i.z)}"><img src="${BEELD[beeld(id)]}" alt="${id}"><span class="badges">${badge}</span></button>`; }).join('');
  return `<div id="zeekaart" style="background-image:url(${tekenKaart(e)})">${knop}<img id="kaartBoot" src="${BEELD.v_boot}" alt="" style="${pos(b.x, b.z + 14)}"></div>
    <div class="ploeg">${hier.map(m => `<button data-mens="${m.id}" class="${ploeg.includes(m.id) ? 'mee' : ''}"><img src="${BEELD['p_' + m.id]}" alt="${m.id}"></button>`).join('')}<b>${ploeg.length}/${max}</b></div>`;
}
