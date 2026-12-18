// library/sets/petShop.js — bright PET SHOP: yellow wall with paw prints over a turquoise dado, 'PET PARADISE' sign, shelves of pet food bags + cans,
// counter with a cash register (left, behind the people), bubbling FISH TANKS with swimming fish (right), and THREE BIRD CAGES on stands in a row
// (centre-right) with PRICE TAGS hanging below them. Leaves the left/centre floor free for 2 standing people.
// const { GY, CX, cages, cageFront } = petShop(g, t, cam, { prices: ['$1,000', '$5,000', '$20,000'], spotlight: -1, sign: 'PET PARADISE', banner: 'EXOTIC BIRDS' });
// cages = [{ x, y, s }] — perch point (where a parrot's feet go) + suggested scale. Draw the parrots in layer(cam, 1), THEN cageFront(g) (bars + tags).
// spotlight: index 0..2 of a cage to light with a warm cone. People: owner (CX - 360, GY + 40, facing 1), customer (CX - 150, GY + 60, facing 1/-1).
import { E, V, layer, glow as glowAt, alpha, shade } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const petShopGround = () => E.H * V(0.86, 0.8);
const GOLD = '#e8b030', TQ = '#3fc1b0';
const tx = (g, s, x, y, px, c = '#16141a', w = 900) => { g.fillStyle = c; g.font = `${w} ${px}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
function paw(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2); g.fill(); for (const [dx, dy] of [[-1, -1.2], [-0.35, -1.65], [0.35, -1.65], [1, -1.2]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, r * 0.38, 0, Math.PI * 2); g.fill(); } }
function bag(g, x, by, w, h, c, kind) { g.beginPath(); g.moveTo(x - w / 2 + 6, by - h); g.lineTo(x + w / 2 - 6, by - h); g.lineTo(x + w / 2, by); g.lineTo(x - w / 2, by); g.closePath(); K.inkFill(g, c, OL * 0.6);
  K.box(g, x - w / 2 + 4, by - h - 10, w - 8, 16, shade(c, -0.2), 3, OL * 0.5); K.el(g, x, by - h * 0.5, w * 0.3, w * 0.3, '#ffffff', OL * 0.4);
  if (kind) paw(g, x, by - h * 0.45, w * 0.1, shade(c, -0.3)); else { g.fillStyle = shade(c, -0.3); g.beginPath(); g.ellipse(x - 2, by - h * 0.5, w * 0.16, w * 0.09, 0, 0, Math.PI * 2); g.moveTo(x + w * 0.12, by - h * 0.5); g.lineTo(x + w * 0.24, by - h * 0.58); g.lineTo(x + w * 0.24, by - h * 0.42); g.fill(); } }
function can(g, x, by, c) { K.box(g, x - 22, by - 52, 44, 52, c, 6, OL * 0.5); K.box(g, x - 22, by - 34, 44, 18, '#ffffff', 0, OL * 0.3); K.el(g, x, by - 52, 22, 5, '#c9ced6', OL * 0.4); }
function tank(g, x, y, w, h, t, seed) {
  K.box(g, x - 10, y - 24, w + 20, 28, '#2e3238', 4, OL * 0.8); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#7fdcf2'); gr.addColorStop(1, '#2f8fc8'); K.box(g, x, y, w, h, gr, 4, OL);
  g.save(); g.beginPath(); g.rect(x + 4, y + 4, w - 8, h - 8); g.clip(); g.fillStyle = '#f2d9a0'; g.beginPath(); g.moveTo(x, y + h); for (let k = 0; k <= 8; k++) g.lineTo(x + k * w / 8, y + h - 24 - Math.sin(k * 1.7 + seed) * 8); g.lineTo(x + w, y + h); g.fill();
  for (let k = 0; k < 4; k++) { const px = x + 30 + ((k * 137 + seed * 53) % (w - 60)), sw = Math.sin(t * 1.5 + k) * 8; g.strokeStyle = k % 2 ? '#3fb950' : '#2f9a4a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, y + h - 20); g.quadraticCurveTo(px + sw, y + h - 70, px - sw * 0.5, y + h - 110 - (k % 3) * 20); g.stroke(); }
  for (let k = 0; k < 4; k++) { const c = ['#ff8a24', '#ffd23f', '#e85a9a', '#5ff2ff'][(k + seed) % 4], sp = 0.35 + k * 0.08, u = (t * sp + k * 0.37 + seed * 0.21) % 2, dir = u < 1 ? 1 : -1, fx = x + 40 + (w - 80) * (u < 1 ? u : 2 - u), fy = y + 50 + ((k * 61 + seed * 29) % (h - 120)) + Math.sin(t * 2 + k) * 8;
    g.save(); g.translate(fx, fy); g.scale(dir, 1); g.beginPath(); g.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2); g.moveTo(-18, 0); g.lineTo(-36, -12 + Math.sin(t * 9 + k) * 3); g.lineTo(-36, 12 + Math.sin(t * 9 + k) * 3); g.closePath(); K.inkFill(g, c, OL * 0.45); K.el(g, 10, -3, 3.5, 3.5, '#16141a', 0); g.restore(); }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; for (let k = 0; k < 7; k++) { const u = (t * 0.45 + k / 7) % 1, bx = x + w - 34 + Math.sin(u * 12 + k) * 7, byy = y + h - 30 - u * (h - 50), r = 4 + k % 3 * 2; g.beginPath(); g.arc(bx, byy, r, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x + w * 0.1, y); g.lineTo(x + w * 0.22, y); g.lineTo(x + w * 0.05, y + h); g.lineTo(x - w * 0.07, y + h); g.closePath(); g.fill(); g.restore(); K.box(g, x, y, w, h, null, 4, OL); }
function cageBack(g, x, cb, w) { const h = 250, top = cb - h;
  g.beginPath(); g.moveTo(x - w / 2, cb); g.lineTo(x - w / 2, top); g.quadraticCurveTo(x, top - 120, x + w / 2, top); g.lineTo(x + w / 2, cb); g.closePath(); g.fillStyle = 'rgba(255,250,230,.35)'; g.fill();
  g.strokeStyle = alpha(shade(GOLD, -0.35), 0.8); g.lineWidth = 3; for (let k = 1; k < 8; k++) { const xx = x - w / 2 + k * w / 8; g.beginPath(); g.moveTo(xx, cb); g.lineTo(xx, top - 20); g.lineTo(x, top - 62); g.stroke(); }
  K.ln(g, [[x - w / 2 + 14, cb - 80], [x + w / 2 - 14, cb - 80]], 10); K.ln(g, [[x - w / 2 + 14, cb - 80], [x + w / 2 - 14, cb - 80]], 6, '#a8693e');   // perch
  K.box(g, x + w / 2 - 44, cb - 40, 36, 26, '#e8453c', 6, OL * 0.5); K.el(g, x + w / 2 - 26, cb - 40, 14, 4, '#f2d06a', 0);   // seed cup
  g.fillStyle = alpha('#a8693e', 0.5); g.fillRect(x - w / 2 + 6, cb - 10, w - 12, 8); }
function cageBars(g, x, cb, w, tag) { const h = 250, top = cb - h;
  g.strokeStyle = '#16141a'; g.lineWidth = 7; for (let k = 0; k <= 6; k++) { const xx = x - w / 2 + k * w / 6; g.beginPath(); g.moveTo(xx, cb); g.lineTo(xx, top); g.quadraticCurveTo(xx + (x - xx) * 0.3, top - 70 + Math.abs(x - xx) * 0.5, x, top - 62); g.stroke(); }
  g.strokeStyle = GOLD; g.lineWidth = 3.5; for (let k = 0; k <= 6; k++) { const xx = x - w / 2 + k * w / 6; g.beginPath(); g.moveTo(xx, cb); g.lineTo(xx, top); g.quadraticCurveTo(xx + (x - xx) * 0.3, top - 70 + Math.abs(x - xx) * 0.5, x, top - 62); g.stroke(); }
  for (const yy of [top, top + h * 0.5]) K.box(g, x - w / 2 - 4, yy - 5, w + 8, 10, GOLD, 4, OL * 0.5);
  K.el(g, x, top - 64, 14, 14, GOLD, OL * 0.6); g.beginPath(); g.arc(x, top - 90, 18, Math.PI * 0.75, Math.PI * 2.25); g.strokeStyle = '#16141a'; g.lineWidth = 9; g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 4; g.stroke();
  K.box(g, x - w / 2 - 10, cb - 6, w + 20, 34, '#c9473a', 6, OL * 0.8);   // base tray
  K.ln(g, [[x - 18, cb + 28], [x, cb + 58], [x + 18, cb + 28]], 3); g.save(); g.translate(x, cb + 58); g.rotate(Math.sin(cb + x) * 0.06);
  const tw = Math.max(126, tag.length * 22 + 24); g.beginPath(); g.moveTo(-tw / 2 + 18, 0); g.lineTo(tw / 2, 0); g.lineTo(tw / 2, 56); g.lineTo(-tw / 2 + 18, 56); g.lineTo(-tw / 2, 28); g.closePath(); K.inkFill(g, '#fffbe6', OL * 0.6); K.el(g, -tw / 2 + 18, 28, 5, 5, '#16141a', 0);
  tx(g, tag, 8, 30, tag.length > 7 ? 30 : 34, '#d8343a'); g.restore(); }
export function petShop(g, t, cam, o = {}) {
  const GY = petShopGround(), CX = E.W / 2, P = o.prices || ['$1,000', '$5,000', '$20,000'], sp = o.spotlight ?? -1, cw = V(170, 160), cb = GY - V(450, 470);
  const xs = [0, 1, 2].map(i => CX + V(260, 30) + i * V(250, 186)), cages = xs.map(x => ({ x, y: cb - 80, s: 1 }));
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#ffd96a', floor: '#e8e2d4', trim: '#2a8f84', ceiling: '#ffffff', ceilingY: GY - V(1060, 1420) });
    for (let i = 0; i < 40; i++) paw(g, -E.W + (i * 337) % (E.W * 3), GY - V(1040, 1380) + (i * 211) % V(560, 860), 16, alpha('#f0a830', 0.45));
    g.fillStyle = TQ; g.fillRect(-E.W, GY - V(380, 400), E.W * 3, V(354, 374)); K.ln(g, [[-E.W, GY - V(380, 400)], [E.W * 2, GY - V(380, 400)]], OL * 0.7); g.fillStyle = '#ff7a9a'; g.fillRect(-E.W, GY - V(396, 416), E.W * 3, 16);
    g.save(); g.beginPath(); g.rect(-E.W, GY, E.W * 3, E.H * 2); g.clip(); for (let r = 0; r < 14; r++) for (let c = -12; c < 24; c++) if ((r + c) % 2) { const y0 = GY + r * 70, x0 = CX + c * 120; g.fillStyle = '#7fd6cc'; g.beginPath(); g.moveTo(x0 + (x0 - CX) * r * 0.05, y0); g.lineTo(x0 + 120 + (x0 + 120 - CX) * r * 0.05, y0); g.lineTo(x0 + 120 + (x0 + 120 - CX) * (r + 1) * 0.05, y0 + 70); g.lineTo(x0 + (x0 - CX) * (r + 1) * 0.05, y0 + 70); g.closePath(); g.fill(); } g.restore();
    K.ln(g, [[-E.W, GY], [E.W * 2, GY]], OL);
    const sy = GY - V(1000, 950), sw = V(640, 470), sx = CX - V(0, 250); K.box(g, sx - sw / 2, sy, sw, 112, '#e8453c', 20, OL); K.box(g, sx - sw / 2 + 12, sy + 12, sw - 24, 88, null, 14, 4); g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.stroke();
    paw(g, sx - sw / 2 + 36, sy + 66, 11, '#ffffff'); paw(g, sx + sw / 2 - 36, sy + 66, 11, '#ffffff'); tx(g, o.sign || 'PET PARADISE', sx, sy + 58, (o.sign || 'PET PARADISE').length > 12 ? 36 : 44, '#ffffff');
    const lx = CX - V(560, 330); for (const [k, yy] of [[0, GY - V(800, 700)], [1, GY - V(620, 560)]]) { K.box(g, lx - V(380, 300), yy, V(760, 600), 20, '#a8693e', 3, OL * 0.8); for (const s of [-1, 1]) K.box(g, lx + s * V(340, 260) - 8, yy + 20, 16, 30, '#7a4426', 3, OL * 0.5);
      if (k === 0) [['#e8453c', 1], ['#3a6ea5', 0], ['#3fb950', 1], ['#8a5ad6', 0], ['#f08a24', 1], ['#1fb5a8', 0], ['#e85a9a', 1], ['#ffd23f', 0]].forEach(([c, kd], i) => bag(g, lx - V(340, 260) + 40 + i * V(96, 74), yy, V(84, 66), V(130, 120), c, kd));
      else for (let i = 0; i < V(15, 12); i++) can(g, lx - V(340, 260) + 34 + i * 48, yy, ['#e8453c', '#3a6ea5', '#ffd23f', '#3fb950'][i % 4]); }
    const kx = CX - V(420, 270); K.box(g, kx - V(260, 230), GY - 250, V(520, 460), 250, '#ff7a9a', 6, OL); K.box(g, kx - V(280, 250), GY - 270, V(560, 500), 30, '#ffffff', 6, OL * 0.9); paw(g, kx, GY - 120, 30, alpha('#ffffff', 0.7));   // counter + register
    const rx = kx + V(140, 120); K.box(g, rx - 70, GY - 370, 140, 100, '#3a3e4a', 10, OL * 0.8); K.box(g, rx - 54, GY - 356, 108, 40, '#5ff28a', 4, OL * 0.5); tx(g, '$', rx, GY - 336, 28, '#16141a'); for (let k = 0; k < 3; k++) K.box(g, rx - 50 + k * 36, GY - 308, 28, 20, '#d9dee6', 4, OL * 0.4);
    const tx0 = CX + V(80, -20), tw = V(560, 600); K.box(g, tx0 - 10, GY - 230, tw + 20, 230, '#2a8f84', 6, OL); for (let k = 0; k < 3; k++) K.box(g, tx0 + 10 + k * tw / 3, GY - 200, tw / 3 - 20, 170, shade('#2a8f84', 0.12), 6, OL * 0.5);
    tank(g, tx0, GY - V(560, 590), tw * 0.48, V(320, 350), t, 1); tank(g, tx0 + tw * 0.52, GY - V(560, 590), tw * 0.48, V(320, 350), t, 3);
    const by = GY - V(900, 920), bx = xs[1] + V(0, 30); K.box(g, bx - V(210, 180), by, V(420, 360), 76, '#3a6ea5', 14, OL * 0.8); tx(g, o.banner || 'EXOTIC BIRDS', bx, by + 40, 36, '#ffffff');
    K.plant(g, CX + V(760, 520), GY, 1.1);
  });
  layer(g, cam, 1, g => {
    if (sp >= 0 && sp < 3) { const x = xs[sp]; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, -E.H * 0.2, 0, GY); gr.addColorStop(0, 'rgba(255,240,170,.5)'); gr.addColorStop(1, 'rgba(255,240,170,.08)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - 40, -E.H * 0.2); g.lineTo(x + 40, -E.H * 0.2); g.lineTo(x + 200, GY + 40); g.lineTo(x - 200, GY + 40); g.closePath(); g.fill(); g.restore(); glowAt(g, x, cb - 140, 260, '#fff0a0', 0.45); g.fillStyle = 'rgba(255,240,170,.35)'; g.beginPath(); g.ellipse(x, GY + 20, 200, 40, 0, 0, Math.PI * 2); g.fill(); }
    xs.forEach(x => { K.el(g, x, GY + 6, 70, 14, '#3a3e4a', OL * 0.6); K.box(g, x - 9, cb + 20, 18, GY - cb - 20, '#c9ced6', 4, OL * 0.7); for (const s of [-1, 1]) K.ln(g, [[x, GY - 40], [x + s * 60, GY + 4]], 8); cageBack(g, x, cb, cw); });
  });
  const cageFront = (g2 = g) => layer(g2, cam, 1, g => xs.forEach((x, i) => cageBars(g, x, cb, cw, P[i] ?? '')));
  return { GY, CX, cages, cageFront };
}
