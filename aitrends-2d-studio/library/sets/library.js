// library/sets/library.js — quiet public LIBRARY: tall wooden bookshelves packed with colourful books, a tall arched window, big 'SILENCE' sign,
// reading tables with green banker's lamps in the back, patterned carpet, and a wooden FRONT DESK (centre-right) with a book stack, a small bell
// and a 'RETURNS' tray.
// const { GY, CX, deskX, deskTop, front } = libraryHall(g, t, cam, { sign: 'SILENCE', behind: g => …, deskX, sky: 'day' | 'night' });
// behind: drawn after the room, before the desk (the librarian: drawToon at (deskX, GY - 20), s ≈ 1.25, facing -1 → waist up above the desk).
// Visitor stands left of the desk at (CX - 270, GY + 60), facing 1. front(g) redraws the desk (if you draw the librarian after the set instead).
import { E, V, layer, glow as glowAt, alpha, shade } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const libraryGround = () => E.H * V(0.86, 0.8);
const WOOD = '#8a5230', BOOKS = ['#e8453c', '#3a6ea5', '#ffd23f', '#3fb950', '#8a5ad6', '#f08a24', '#1fb5a8', '#e85a9a', '#5a3a26', '#f2efe6'];
const tx = (g, s, x, y, px, c = '#16141a', w = 900) => { g.fillStyle = c; g.font = `${w} ${px}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
function books(g, x0, x1, by, hMax, seed) {   // one shelf row of books standing on y = by
  for (let x = x0 + 6, i = seed; x < x1 - 20; i++) { const r = (i * 7919) % 97, w = 18 + r % 16, h = hMax * (0.68 + (r % 30) / 100), c = BOOKS[(i * 7) % BOOKS.length];
    if (r % 11 === 0 && x < x1 - 70) { g.save(); g.translate(x + 2, by); g.rotate(-0.32); K.box(g, 0, -h, w, h, c, 2, OL * 0.45); g.restore(); x += h * 0.33 + w; continue; }
    K.box(g, x, by - h, w, h, c, 2, OL * 0.45); K.ln(g, [[x + 4, by - h * 0.82], [x + w - 4, by - h * 0.82]], 3, alpha('#ffffff', 0.55)); K.ln(g, [[x + 4, by - h * 0.22], [x + w - 4, by - h * 0.22]], 3, alpha('#16141a', 0.3)); x += w; } }
function bookcase(g, x, fy, w, top, seed) { K.box(g, x - 12, top - 30, w + 24, fy - top + 30, WOOD, 4, OL); K.box(g, x, top, w, fy - top - 40, '#4a2a18', 2, OL * 0.6);
  const n = Math.round((fy - top - 40) / 160), sh = (fy - top - 40) / n; for (let k = 1; k <= n; k++) { const by = top + k * sh; books(g, x, x + w, by - 4, sh - 34, seed + k * 13); K.box(g, x - 4, by - 6, w + 8, 18, shade(WOOD, 0.12), 2, OL * 0.6); }
  K.box(g, x - 22, top - 52, w + 44, 30, shade(WOOD, -0.1), 4, OL * 0.8); }
function bankerLamp(g, x, y) { K.ln(g, [[x, y], [x, y - 70]], 8); K.el(g, x, y - 4, 34, 9, '#c9a24a', OL * 0.5); g.beginPath(); g.moveTo(x - 62, y - 66); g.quadraticCurveTo(x, y - 116, x + 62, y - 66); g.closePath(); K.inkFill(g, '#1f8a4a', OL * 0.7);
  glowAt(g, x, y - 40, 150, '#ffe08a', 0.32); g.fillStyle = 'rgba(255,240,180,.35)'; g.beginPath(); g.moveTo(x - 60, y - 64); g.lineTo(x + 60, y - 64); g.lineTo(x + 110, y); g.lineTo(x - 110, y); g.closePath(); g.fill(); }
function readTable(g, x, fy, w) { for (const s of [-1, 1]) { K.box(g, x + s * (w / 2 + 40) - 40, fy - 250, 22, 250, '#6a3a20', 4, OL * 0.6); K.box(g, x + s * (w / 2 + 40) - 50, fy - 120, 100, 18, '#6a3a20', 4, OL * 0.6); }
  K.box(g, x - w / 2 + 20, fy - 160, 20, 160, '#5a3018', 3, OL * 0.6); K.box(g, x + w / 2 - 40, fy - 160, 20, 160, '#5a3018', 3, OL * 0.6); K.box(g, x - w / 2, fy - 178, w, 24, '#7a4426', 6, OL * 0.8);
  bankerLamp(g, x - w * 0.25, fy - 178); bankerLamp(g, x + w * 0.25, fy - 178); K.box(g, x - 40, fy - 192, 90, 14, '#ffffff', 2, OL * 0.4); K.box(g, x + 70, fy - 196, 70, 18, '#3a6ea5', 2, OL * 0.4); }
function desk(g, x, fy, w, t) { const top = fy - 310;
  K.box(g, x - w / 2, top + 20, w, fy - top - 20, '#a8693e', 6, OL); for (let k = 0; k < 3; k++) K.box(g, x - w / 2 + 24 + k * (w - 48) / 3, top + 56, (w - 48) / 3 - 20, fy - top - 110, shade('#a8693e', 0.1), 6, OL * 0.5);
  g.fillStyle = alpha('#000', 0.12); g.fillRect(x - w / 2, fy - 40, w, 40); K.box(g, x - w / 2 - 24, top, w + 48, 32, '#6a3a20', 6, OL);
  for (let k = 0; k < 5; k++) { const bw = 150 - (k % 2) * 16 + (k === 4 ? -20 : 0); K.box(g, x - w / 2 + 20 + (k % 2) * 8, top - 30 * (k + 1), bw, 30, BOOKS[k * 3 % 10], 4, OL * 0.6); K.ln(g, [[x - w / 2 + 30 + (k % 2) * 8, top - 30 * k - 15], [x - w / 2 + 12 + bw + (k % 2) * 8, top - 30 * k - 15]], 3, alpha('#ffffff', 0.5)); }   // book stack
  const bx = x - w / 2 + 230; K.el(g, bx, top - 4, 34, 8, '#8a929e', OL * 0.5); g.beginPath(); g.arc(bx, top - 8, 26, Math.PI, 0); K.inkFill(g, '#d9dee6', OL * 0.6); K.el(g, bx, top - 40, 6, 6, '#8a929e', OL * 0.4); K.el(g, bx - 8, top - 22, 6, 4, '#ffffff', 0);   // bell
  const rx = x + w / 2 - 100; K.box(g, rx - 40, top - 64, 20, 54, '#3fb950', 2, OL * 0.4); K.box(g, rx - 14, top - 70, 22, 60, '#e8453c', 2, OL * 0.4); g.save(); g.translate(rx + 40, top - 10); g.rotate(0.25); K.box(g, -10, -58, 20, 58, '#3a6ea5', 2, OL * 0.4); g.restore();
  K.box(g, rx - 90, top - 52, 180, 50, '#f2d06a', 6, OL * 0.8); tx(g, 'RETURNS', rx, top - 26, 28, '#16141a');   // returns tray
  return top; }
export function libraryHall(g, t, cam, o = {}) {
  const GY = libraryGround(), CX = E.W / 2, by = GY - V(170, 200), deskX = o.deskX ?? CX + V(220, 150), dw = V(620, 520);
  layer(g, cam, 0.7, g => {
    K.room(g, { fy: by, wall: '#e9d7b0', floor: '#9a4a42', trim: '#5a3018', ceiling: '#d9c49a', ceilingY: GY - V(1060, 1420) });
    const wx = CX - V(560, 330), ww = V(300, 250), wT = GY - V(940, 1060), wB = by - 260;   // arched window
    g.beginPath(); g.moveTo(wx - ww / 2, wB); g.lineTo(wx - ww / 2, wT + ww / 2); g.arc(wx, wT + ww / 2, ww / 2, Math.PI, 0); g.lineTo(wx + ww / 2, wB); g.closePath(); g.save(); g.clip(); K.skyBg(g, o.sky || 'day', t); if (o.sky !== 'night') K.tree(g, wx - 40, wB + 200, 0.9); g.restore();
    g.beginPath(); g.moveTo(wx - ww / 2, wB); g.lineTo(wx - ww / 2, wT + ww / 2); g.arc(wx, wT + ww / 2, ww / 2, Math.PI, 0); g.lineTo(wx + ww / 2, wB); g.closePath(); g.lineWidth = 22; g.strokeStyle = '#16141a'; g.stroke(); g.lineWidth = 12; g.strokeStyle = '#f6efdc'; g.stroke();
    K.ln(g, [[wx, wT], [wx, wB]], 10, '#f6efdc'); for (const y of [wT + ww / 2, (wT + ww / 2 + wB) / 2]) K.ln(g, [[wx - ww / 2, y], [wx + ww / 2, y]], 10, '#f6efdc'); K.box(g, wx - ww / 2 - 26, wB - 6, ww + 52, 26, '#f6efdc', 4, OL * 0.8);
    const cw = V(320, 290); for (let x = wx + ww / 2 + 50; x < E.W * 2; x += cw + 24) bookcase(g, x, by, cw, GY - V(1000, 1250), Math.round(x));
    for (let x = wx - ww / 2 - 50 - cw; x > -E.W - cw; x -= cw + 24) bookcase(g, x, by, cw, GY - V(1000, 1250), Math.round(-x) + 5);
    const sy = GY - V(960, 960), sw = V(520, 470); K.ln(g, [[CX + V(80, 90) - sw * 0.35, GY - 1600], [CX + V(80, 90) - sw * 0.35, sy]], 4); K.ln(g, [[CX + V(80, 90) + sw * 0.35, GY - 1600], [CX + V(80, 90) + sw * 0.35, sy]], 4);   // SILENCE sign
    K.box(g, CX + V(80, 90) - sw / 2, sy, sw, 140, '#ffffff', 14, OL); K.box(g, CX + V(80, 90) - sw / 2 + 12, sy + 12, sw - 24, 116, null, 8, 5); g.strokeStyle = '#d8343a'; g.lineWidth = 5; g.stroke();
    const sx = CX + V(80, 90) - sw / 2 + 64; K.el(g, sx, sy + 70, 38, 38, '#ffd23f', OL * 0.6); K.ln(g, [[sx - 16, sy + 84], [sx + 16, sy + 84]], 5); K.el(g, sx - 13, sy + 60, 4, 4, '#16141a', 0); K.el(g, sx + 13, sy + 60, 4, 4, '#16141a', 0); K.box(g, sx - 6, sy + 52, 13, 44, '#ffd9b0', 6, OL * 0.4);   // shh face
    tx(g, o.sign || 'SILENCE', CX + V(80, 90) + 34, sy + 72, (o.sign || 'SILENCE').length > 8 ? 56 : 80, '#d8343a');
  });
  layer(g, cam, 0.85, g => { g.fillStyle = '#9a4a42'; g.fillRect(-E.W, by + 30, E.W * 3, E.H * 2); g.strokeStyle = alpha('#16141a', 0.12); g.lineWidth = 3;   // carpet pattern
    for (let x = -E.W; x < E.W * 2; x += 120) { g.beginPath(); g.moveTo(x, by + 30); g.lineTo(x + (x - CX) * 0.8, E.H * 1.6); g.stroke(); } for (let y = by + 90, k = 0; y < E.H * 1.6; y += 70 + k * 16, k++) { g.beginPath(); g.moveTo(-E.W, y); g.lineTo(E.W * 2, y); g.stroke(); }
    g.fillStyle = alpha('#ffd23f', 0.18); for (let i = 0; i < 40; i++) { const x = -E.W + (i * 263) % (E.W * 3), y = by + 60 + (i * 151) % 700; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 20, y); g.lineTo(x, y + 14); g.lineTo(x - 20, y); g.closePath(); g.fill(); }
    readTable(g, CX - V(380, 250), by + 90, V(480, 400)); readTable(g, CX + V(620, 560), by + 90, V(480, 400)); readTable(g, CX - V(1300, 1000), by + 90, V(480, 400)); });
  if (o.behind) layer(g, cam, 1, o.behind);
  let deskTop; const front = (g2 = g) => layer(g2, cam, 1.05, g => { deskTop = desk(g, deskX, GY + V(70, 90), dw, t); });
  front();
  return { GY, CX, deskX, deskTop, front };
}
