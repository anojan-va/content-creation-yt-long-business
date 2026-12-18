// engine/toonkit.js — outlined, flat-coloured set pieces for the CARTOON style (rooms, furniture, outdoors).
// Every piece: flat fill + thick ink outline + one soft shade band, so it matches toon2d characters.
// Coordinates are logical units; `fy` = the floor line the piece stands on. Pieces never use Math.random.
import { E, V, shade, alpha, rr, mix, clamp } from './core.js';
import { INK, OL } from './toon2d.js';

const o = (g, fill, w = OL) => { if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } };
const box = (g, x, y, w, h, fill, r = 6, lw = OL) => { rr(g, x, y, w, h, r); o(g, fill, lw); };
const ln = (g, pts, w = OL, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); };
const el = (g, x, y, rx, ry, fill, lw = OL) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); o(g, fill, lw); };
export { o as inkFill, box, ln, el };

// ---------- rooms ----------
// room(g, {fy, wall, floor, ceiling, trim, tiles, stripe}) — wall + floor extended far past the frame
export function room(g, r) {
  const fy = r.fy, W = E.W * 3, x0 = -E.W;
  g.fillStyle = r.wall; g.fillRect(x0, -E.H, W, fy + E.H);
  g.fillStyle = alpha('#000', 0.05); g.fillRect(x0, fy - V(260, 420), W, V(260, 420));              // soft lower-wall shade
  if (r.stripe) { g.fillStyle = r.stripe; g.fillRect(x0, fy - V(300, 480), W, V(170, 260)); ln(g, [[x0, fy - V(300, 480)], [x0 + W, fy - V(300, 480)]], OL * 0.7); }
  if (r.ceiling) { const cy = r.ceilingY ?? fy - V(900, 1500); g.fillStyle = r.ceiling; g.fillRect(x0, -E.H, W, cy + E.H); ln(g, [[x0, cy], [x0 + W, cy]], OL);
    if (r.tiles) { g.strokeStyle = alpha(INK, 0.25); g.lineWidth = 3; for (let x = -E.W; x < E.W * 2; x += 220) { g.beginPath(); g.moveTo(x, -E.H); g.lineTo(x, cy); g.stroke(); } for (let y = cy - 140; y > -E.H; y -= 140) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + W, y); g.stroke(); } } }
  g.fillStyle = r.floor; g.fillRect(x0, fy, W, E.H * 2);
  if (r.planks) { g.strokeStyle = alpha(INK, 0.2); g.lineWidth = 3; for (let y = fy + 40, k = 0; y < E.H * 1.6; y += 46 + k * 6, k++) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + W, y); g.stroke(); } }
  if (r.floorTiles) { g.strokeStyle = alpha(INK, 0.15); g.lineWidth = 3; for (let x = -E.W; x < E.W * 2; x += 160) { g.beginPath(); g.moveTo(x, fy); g.lineTo(x + (x - E.W / 2) * 0.6, E.H * 1.5); g.stroke(); } for (let y = fy + 60, k = 1; y < E.H * 1.5; y += 60 + k * 18, k++) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + W, y); g.stroke(); } }
  g.fillStyle = r.trim || shade(r.wall, -0.25); g.fillRect(x0, fy - 26, W, 26); ln(g, [[x0, fy - 26], [x0 + W, fy - 26]], OL * 0.8); ln(g, [[x0, fy], [x0 + W, fy]], OL);
}
// window with sky, optional curtains / blinds. sky: 'day' | 'night' | 'sunset'
export function window_(g, x, y, w, h, opt = {}) {
  const sky = { day: ['#8fd0f5', '#d8f0fb'], night: ['#1c2550', '#3a4a8a'], sunset: ['#ff9a6a', '#ffd9a0'] }[opt.sky || 'day'];
  box(g, x - 14, y - 14, w + 28, h + 28, opt.frame || '#ffffff', 8);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); box(g, x, y, w, h, gr, 2);
  g.save(); rr(g, x, y, w, h, 2); g.clip();
  if (opt.sky === 'night') { g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(x + w * 0.72, y + h * 0.28, w * 0.09, 0, Math.PI * 2); g.fill(); for (let i = 0; i < 9; i++) { g.fillRect(x + ((i * 97) % w), y + ((i * 53) % (h * 0.6)), 3, 3); } }
  else { for (const [cx, cy, s] of [[0.3, 0.3, 1], [0.75, 0.5, 0.7]]) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(x + w * cx, y + h * cy, w * 0.14 * s, h * 0.06 * s, 0, 0, Math.PI * 2); g.ellipse(x + w * cx + w * 0.08 * s, y + h * cy - h * 0.03 * s, w * 0.1 * s, h * 0.05 * s, 0, 0, Math.PI * 2); g.fill(); } }
  if (opt.view === 'city') { g.fillStyle = opt.sky === 'night' ? '#2a3260' : '#a9c4d8'; for (let i = 0; i < 6; i++) { const bw = w / 6, bh = h * (0.25 + ((i * 37) % 30) / 100); g.fillRect(x + i * bw, y + h - bh, bw - 4, bh); } }
  if (opt.view === 'trees') for (let i = 0; i < 4; i++) { g.fillStyle = '#7cc56b'; g.beginPath(); g.arc(x + w * (0.15 + i * 0.25), y + h * 0.95, w * 0.16, 0, Math.PI * 2); g.fill(); }
  g.restore();
  ln(g, [[x + w / 2, y], [x + w / 2, y + h]], OL * 1.4, opt.frame || '#ffffff'); ln(g, [[x, y + h / 2], [x + w, y + h / 2]], OL * 1.4, opt.frame || '#ffffff');
  rr(g, x, y, w, h, 2); o(g, null, OL); ln(g, [[x + w / 2, y], [x + w / 2, y + h]], OL * 0.6); ln(g, [[x, y + h / 2], [x + w, y + h / 2]], OL * 0.6);
  if (opt.blinds) { g.save(); rr(g, x, y, w, h * opt.blinds, 2); g.clip(); g.fillStyle = '#f2efe6'; g.fillRect(x, y, w, h); g.strokeStyle = alpha(INK, 0.35); g.lineWidth = 3; for (let yy = y + 16; yy < y + h; yy += 18) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); } g.restore(); rr(g, x, y, w, h * opt.blinds, 2); o(g, null, OL * 0.8); }
  if (opt.curtains) for (const s of [0, 1]) { const cx = s ? x + w + 10 : x - 10, dir = s ? -1 : 1; g.beginPath(); g.moveTo(cx - dir * 40, y - 40); g.lineTo(cx + dir * w * 0.22, y - 40); g.quadraticCurveTo(cx + dir * w * 0.12, y + h * 0.5, cx + dir * w * 0.2, y + h + 50); g.lineTo(cx - dir * 40, y + h + 50); g.closePath(); o(g, opt.curtains); ln(g, [[cx + dir * 10, y], [cx + dir * 16, y + h + 30]], 3, alpha(INK, 0.3)); }
}
export function door(g, x, fy, w = 190, h = 420, color = '#c98a5a', opt = {}) {
  box(g, x - 12, fy - h - 12, w + 24, h + 12, opt.frame || '#ffffff', 4);
  box(g, x, fy - h, w, h, color, 3); box(g, x + 22, fy - h + 26, w - 44, h * 0.38, shade(color, 0.08), 3, OL * 0.6); box(g, x + 22, fy - h * 0.5, w - 44, h * 0.4, shade(color, 0.08), 3, OL * 0.6);
  el(g, x + w - 26, fy - h * 0.5, 9, 9, '#ffd23f', OL * 0.6);
  if (opt.sign) { box(g, x + w * 0.2, fy - h - 70, w * 0.6, 44, '#ffffff', 6, OL * 0.6); g.fillStyle = INK; g.font = '800 26px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(opt.sign, x + w / 2, fy - h - 48); }
}
export function frame(g, x, y, w, h, color = '#f29ac0', kind = 'hills') {
  box(g, x, y, w, h, '#ffffff', 4); box(g, x + 12, y + 12, w - 24, h - 24, color, 2, OL * 0.6);
  g.save(); rr(g, x + 12, y + 12, w - 24, h - 24, 2); g.clip();
  if (kind === 'hills') { g.fillStyle = '#7cc56b'; g.beginPath(); g.ellipse(x + w * 0.35, y + h, w * 0.5, h * 0.4, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x + w * 0.72, y + h * 0.32, w * 0.1, 0, Math.PI * 2); g.fill(); }
  if (kind === 'heart') { g.fillStyle = '#e8453c'; g.beginPath(); const cx = x + w / 2, cy = y + h / 2, s = Math.min(w, h) * 0.18; g.moveTo(cx, cy + s); g.bezierCurveTo(cx - s * 2, cy - s * 0.4, cx - s * 0.6, cy - s * 1.6, cx, cy - s * 0.5); g.bezierCurveTo(cx + s * 0.6, cy - s * 1.6, cx + s * 2, cy - s * 0.4, cx, cy + s); g.fill(); }
  g.restore();
}
export function clock(g, x, y, r = 46, t = 0) { el(g, x, y, r, r, '#ffffff'); ln(g, [[x, y], [x + Math.sin(t * 0.05) * r * 0.5, y - Math.cos(t * 0.05) * r * 0.5]], OL * 0.8); ln(g, [[x, y], [x + Math.sin(t * 0.6) * r * 0.75, y - Math.cos(t * 0.6) * r * 0.75]], OL * 0.5); el(g, x, y, 4, 4, INK, 0); }
export function shelf(g, x, y, w, color = '#c98a5a', items = 4) {
  box(g, x, y, w, 18, color, 3); const cols = ['#e8453c', '#3a6ea5', '#ffd23f', '#3fb950', '#8a5ad6'];
  for (let i = 0; i < items; i++) { const bw = 24 + (i % 2) * 8, bh = 70 + ((i * 17) % 30); box(g, x + 16 + i * (w - 32) / items, y - bh, bw, bh, cols[i % cols.length], 2, OL * 0.6); }
}
export function plant(g, x, fy, s = 1) {
  g.save(); g.translate(x, fy); g.scale(s, s);
  for (const [a, l] of [[-0.6, 120], [-0.25, 150], [0.1, 160], [0.45, 130], [0.8, 100]]) { g.save(); g.translate(0, -80); g.rotate(a); g.beginPath(); g.ellipse(0, -l / 2, 22, l / 2, 0, 0, Math.PI * 2); o(g, '#5fb35a', OL * 0.7); ln(g, [[0, -6], [0, -l + 14]], 3, '#3f8a45'); g.restore(); }
  g.beginPath(); g.moveTo(-50, -90); g.lineTo(50, -90); g.lineTo(38, 0); g.lineTo(-38, 0); g.closePath(); o(g, '#d9784a'); g.restore();
}
export function lamp(g, x, fy, h = 380, on = true) {
  ln(g, [[x, fy], [x, fy - h]], OL * 1.6); ln(g, [[x, fy], [x, fy - h]], OL * 0.5, '#7a7a84'); el(g, x, fy - 4, 46, 10, '#3a3a44');
  g.beginPath(); g.moveTo(x - 60, fy - h); g.lineTo(x + 60, fy - h); g.lineTo(x + 40, fy - h - 90); g.lineTo(x - 40, fy - h - 90); g.closePath(); o(g, on ? '#fff0b8' : '#e8dcc0');
  if (on) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, fy - h - 30, 10, x, fy - h - 30, 260); gr.addColorStop(0, 'rgba(255,240,180,.35)'); gr.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = gr; g.fillRect(x - 260, fy - h - 290, 520, 520); g.restore(); }
}
export function rug(g, x, fy, w, color = '#d97a6a') { el(g, x, fy + 70, w / 2, 46, color, OL * 0.8); el(g, x, fy + 70, w / 2 - 22, 32, null, 3); }

// ---------- furniture ----------
// bed: side view, head at the left (flip with sx:-1). Returns {top} = mattress top y. Use bedFront() after characters for the blanket.
export function bed(g, x, fy, w = 620, opt = {}) {
  const sx = opt.sx || 1, hosp = !!opt.hospital, top = fy - (hosp ? 260 : 220);
  g.save(); g.translate(x, 0); g.scale(sx, 1); g.translate(-x, 0);
  const metal = hosp ? '#dfe6ee' : opt.wood || '#a8693e';
  box(g, x - w / 2 - 10, top - (hosp ? 210 : 260), 46, (hosp ? 210 : 260) + (fy - top), metal, 10);            // headboard
  box(g, x + w / 2 - 36, top - 90, 46, 90 + (fy - top), metal, 10);                                              // footboard
  box(g, x - w / 2, top + 30, w, 60, hosp ? '#c7d2de' : shade(metal, -0.1), 6);                                   // frame
  if (hosp) for (const lx of [x - w / 2 + 40, x + w / 2 - 50]) { ln(g, [[lx, top + 90], [lx, fy - 22]], OL * 2.2); ln(g, [[lx, top + 90], [lx, fy - 22]], OL, '#c7d2de'); el(g, lx, fy - 14, 16, 16, '#3a3a44', OL * 0.7); }
  else box(g, x - w / 2 + 6, top + 90, 30, fy - top - 90, shade(metal, -0.15), 4), box(g, x + w / 2 - 40, top + 90, 30, fy - top - 90, shade(metal, -0.15), 4);
  box(g, x - w / 2 + 20, top - 10, w - 40, 48, opt.sheet || '#ffffff', 18);                                      // mattress
  g.beginPath(); g.ellipse(x - w / 2 + 110, top - 26, 90, 34, -0.08, 0, Math.PI * 2); o(g, opt.pillow || '#ffffff');  // pillow
  g.restore();
  return { top: top - 10, headX: x - sx * (w / 2 - 110), footX: x + sx * (w / 2 - 60) };
}
// blanket over the bed (draw AFTER the character so it covers the legs). k = how far up it reaches (0..1 of bed length)
export function bedFront(g, x, fy, w = 620, opt = {}) {
  const sx = opt.sx || 1, hosp = !!opt.hospital, top = fy - (hosp ? 260 : 220) - 10, c = opt.blanket || '#7cc0e8', from = opt.from ?? 0.38;
  g.save(); g.translate(x, 0); g.scale(sx, 1); g.translate(-x, 0);
  const x0 = x - w / 2 + w * from, x1 = x + w / 2 + 6;
  g.beginPath(); g.moveTo(x0, top + 70); g.bezierCurveTo(x0 - 10, top - 40, x0 + 60, top - 70, x0 + 140, top - 52);
  g.bezierCurveTo(x0 + 260, top - 30, x1 - 160, top - 70, x1 - 60, top - 40); g.quadraticCurveTo(x1, top - 30, x1, top + 20); g.lineTo(x1, top + 100); g.lineTo(x0 - 6, top + 100); g.closePath(); o(g, c);
  ln(g, [[x0 + 30, top - 10], [x0 + 120, top + 40]], 3.5, alpha(INK, 0.35)); ln(g, [[x0 + 220, top - 20], [x0 + 300, top + 50]], 3.5, alpha(INK, 0.35));
  g.beginPath(); g.moveTo(x0 + 6, top - 18); g.quadraticCurveTo(x0 + 60, top - 46, x0 + 150, top - 36); g.lineTo(x0 + 152, top - 8); g.quadraticCurveTo(x0 + 60, top - 18, x0 + 8, top + 10); g.closePath(); o(g, shade(c, 0.45), OL * 0.7);   // turned-down edge
  if (hosp) { box(g, x0 + 40, top - 6, w * 0.45, 34, '#eef3f8', 8); for (let i = 1; i < 5; i++) ln(g, [[x0 + 40 + i * w * 0.09, top - 6], [x0 + 40 + i * w * 0.09, top + 28]], OL * 0.6); }   // side rail
  g.restore();
}
export function ivStand(g, x, fy, h = 820, t = 0) {
  ln(g, [[x, fy - 10], [x, fy - h]], OL * 2); ln(g, [[x, fy - 10], [x, fy - h]], OL * 0.7, '#c7d2de');
  for (const d of [-50, 50]) ln(g, [[x, fy - 14], [x + d, fy]], OL * 1.2);
  ln(g, [[x - 50, fy - h], [x + 50, fy - h]], OL * 1.2); ln(g, [[x + 40, fy - h], [x + 40, fy - h + 20]], OL);
  box(g, x + 14, fy - h + 20, 56, 110, 'rgba(210,235,255,.9)', 14); g.fillStyle = 'rgba(150,200,240,.8)'; g.fillRect(x + 18, fy - h + 70, 48, 54);
  for (let k = 0; k < 5; k++) ln(g, [[x + 46, fy - h + 40 + k * 14], [x + 62, fy - h + 40 + k * 14]], 2);
  ln(g, [[x + 42, fy - h + 130], [x + 42, fy - h + 180]], OL * 0.8); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 42, fy - h + 180); g.quadraticCurveTo(x + 60, fy - h * 0.5, x + 140, fy - h * 0.35); g.stroke();
}
export function heartMonitor(g, x, y, t = 0, opt = {}) {
  box(g, x - 120, y - 90, 240, 170, '#d9dee6', 14); box(g, x - 100, y - 72, 200, 120, '#1d2b2a', 6, OL * 0.7);
  g.save(); rr(g, x - 100, y - 72, 200, 120, 6); g.clip(); g.strokeStyle = opt.flat ? '#ff5a5a' : '#5ff28a'; g.lineWidth = 4; g.beginPath();
  for (let i = 0; i <= 60; i++) { const u = i / 60, xx = x - 100 + u * 200, ph = (u * 2 + t * 0.8) % 1; let yy = y - 12; if (!opt.flat && ph > 0.45 && ph < 0.6) yy += [0, -46, 30, -10][Math.floor((ph - 0.45) / 0.0375)] || 0; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
  g.stroke(); g.restore(); box(g, x - 20, y + 80, 40, 40, '#b9c2cc', 4, OL * 0.7); box(g, x - 70, y + 116, 140, 16, '#b9c2cc', 6, OL * 0.7);
}
export function cabinet(g, x, fy, w = 220, h = 230, color = '#c98a5a', drawers = 2) {
  box(g, x - w / 2, fy - h, w, h, color, 6); box(g, x - w / 2 - 8, fy - h - 16, w + 16, 22, shade(color, -0.1), 5);
  for (let i = 0; i < drawers; i++) { const dy = fy - h + 24 + i * ((h - 40) / drawers); box(g, x - w / 2 + 16, dy, w - 32, (h - 40) / drawers - 14, shade(color, 0.08), 4, OL * 0.6); box(g, x - 26, dy + ((h - 40) / drawers - 14) / 2 - 5, 52, 10, '#5a3a26', 4, OL * 0.4); }
  return { top: fy - h - 16 };
}
export function table(g, x, fy, w = 420, color = '#c98a5a', opt = {}) {
  const top = fy - (opt.h || 200);
  for (const lx of [x - w / 2 + 30, x + w / 2 - 30]) box(g, lx - 12, top + 10, 24, fy - top - 10, shade(color, -0.15), 4);
  if (opt.cloth) { g.beginPath(); g.moveTo(x - w / 2 - 20, top); g.lineTo(x + w / 2 + 20, top); g.lineTo(x + w / 2 + 34, top + 90); g.lineTo(x - w / 2 - 34, top + 90); g.closePath(); o(g, opt.cloth); }
  box(g, x - w / 2 - 20, top - 10, w + 40, 26, color, 8);
  return { top: top - 10 };
}
export function chair(g, x, fy, color = '#c98a5a', facing = 1) {
  g.save(); g.translate(x, fy); g.scale(facing, 1);
  box(g, -70, -360, 26, 360, shade(color, -0.1), 6); box(g, -70, -130, 140, 24, color, 6); box(g, 46, -110, 22, 110, shade(color, -0.15), 4); box(g, -64, -110, 22, 110, shade(color, -0.15), 4);
  g.restore(); return { seat: fy - 130 };
}
export function sofa(g, x, fy, w = 640, color = '#d9784a') {
  box(g, x - w / 2, fy - 330, w, 230, shade(color, -0.08), 40);                                   // back
  box(g, x - w / 2 + 40, fy - 170, w - 80, 90, color, 24);                                        // seat
  for (const sx of [-1, 1]) box(g, x + sx * (w / 2 - 30) - 50, fy - 230, 100, 170, shade(color, 0.06), 30);
  box(g, x - w / 2 + 30, fy - 70, w - 60, 40, shade(color, -0.2), 10);
  for (const lx of [x - w / 2 + 50, x + w / 2 - 70]) box(g, lx, fy - 34, 20, 34, '#3a2a20', 4, OL * 0.6);
  return { seat: fy - 170 };
}
export function tv(g, x, y, w = 380, t = 0, on = true) {
  box(g, x - w / 2, y - w * 0.3, w, w * 0.6, '#23202a', 12); box(g, x - w / 2 + 16, y - w * 0.3 + 16, w - 32, w * 0.6 - 32, on ? '#6ac0f0' : '#3a3846', 4, OL * 0.6);
  if (on) { g.save(); rr(g, x - w / 2 + 16, y - w * 0.3 + 16, w - 32, w * 0.6 - 32, 4); g.clip(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - w / 2 + ((t * 120) % w), y - w * 0.3, 40, w); g.restore(); }
}
export function desk(g, x, fy, w = 520, color = '#c98a5a') { const r = table(g, x, fy, w, color, { h: 220 }); box(g, x + w / 2 - 160, fy - 210, 140, 200, shade(color, -0.05), 4); box(g, x + w / 2 - 140, fy - 180, 100, 50, shade(color, 0.08), 4, OL * 0.6); return r; }
export function computer(g, x, y, opt = {}) { box(g, x - 110, y - 170, 220, 140, '#2a2833', 8); box(g, x - 96, y - 156, 192, 112, opt.screen || '#bfe4f6', 3, OL * 0.6); box(g, x - 14, y - 34, 28, 30, '#2a2833', 3, OL * 0.7); box(g, x - 60, y - 8, 120, 12, '#2a2833', 6, OL * 0.7); }
export function fridge(g, x, fy, color = '#f2f4f7') { box(g, x - 110, fy - 560, 220, 560, color, 18); ln(g, [[x - 110, fy - 360], [x + 110, fy - 360]], OL); for (const y of [fy - 470, fy - 260]) box(g, x + 70, y, 14, 80, '#b9c2cc', 6, OL * 0.6); }
export function counter(g, x, fy, w = 700, color = '#7cc0e8', top = '#f2efe6') {
  box(g, x - w / 2, fy - 260, w, 260, color, 4); box(g, x - w / 2 - 14, fy - 284, w + 28, 30, top, 6);
  const n = Math.max(2, Math.round(w / 180)); for (let i = 0; i < n; i++) { const dx = x - w / 2 + 14 + i * (w - 28) / n; box(g, dx, fy - 240, (w - 28) / n - 14, 220, shade(color, 0.1), 4, OL * 0.6); box(g, dx + ((w - 28) / n - 14) / 2 - 20, fy - 220, 40, 10, '#5a5a66', 4, OL * 0.4); }
  return { top: fy - 284 };
}
export function stove(g, x, fy) { box(g, x - 140, fy - 270, 280, 270, '#e8e8ee', 6); box(g, x - 110, fy - 210, 220, 150, '#2a2833', 6, OL * 0.7); box(g, x - 150, fy - 290, 300, 26, '#3a3a44', 6); for (const d of [-60, 60]) el(g, x + d, fy - 300, 46, 10, '#23202a', OL * 0.6); }
export function pot(g, x, y, color = '#e8453c', steam = 0) { box(g, x - 70, y - 90, 140, 90, color, 18); box(g, x - 80, y - 100, 160, 20, shade(color, -0.15), 8); for (const s of [-1, 1]) box(g, x + s * 92 - 14, y - 70, 28, 14, '#3a3a44', 6, OL * 0.5); if (steam) { g.strokeStyle = alpha('#ffffff', 0.8); g.lineWidth = 6; for (let i = -1; i <= 1; i++) { g.beginPath(); for (let k = 0; k < 10; k++) { const yy = y - 110 - k * 14, xx = x + i * 30 + Math.sin(k * 0.8 + steam * 4 + i) * 10; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } } }
export function whiteboard(g, x, y, w = 600, h = 330, lines = []) { box(g, x - w / 2, y, w, h, '#ffffff', 8); box(g, x - w / 2 - 6, y + h - 4, w + 12, 18, '#b9c2cc', 4, OL * 0.6); g.fillStyle = INK; g.font = '800 40px Nunito'; g.textAlign = 'left'; g.textBaseline = 'top'; lines.forEach((l, i) => g.fillText(l, x - w / 2 + 30, y + 30 + i * 56)); }
export function schoolDesk(g, x, fy, color = '#c98a5a') { box(g, x - 120, fy - 190, 240, 22, color, 5); box(g, x - 100, fy - 168, 200, 60, shade(color, -0.1), 4); for (const lx of [x - 96, x + 84]) box(g, lx, fy - 108, 14, 108, '#7a7a84', 3, OL * 0.6); }
export function counterBar(g, x, fy, w = 800, color = '#a8693e') { box(g, x - w / 2, fy - 300, w, 300, color, 6); box(g, x - w / 2 - 20, fy - 320, w + 40, 30, shade(color, 0.2), 8); for (let i = 0; i < 6; i++) ln(g, [[x - w / 2 + 40 + i * (w - 80) / 5, fy - 270], [x - w / 2 + 40 + i * (w - 80) / 5, fy - 30]], 3, alpha(INK, 0.3)); }

// ---------- outdoors ----------
export function skyBg(g, kind = 'day', t = 0) {
  const c = { day: ['#6fc1f2', '#cfeefb'], sunset: ['#ff8a6a', '#ffd9a0'], night: ['#121a44', '#3a4a8a'], cloudy: ['#a9b8c8', '#dfe6ee'] }[kind] || ['#6fc1f2', '#cfeefb'];
  const gr = g.createLinearGradient(0, -E.H, 0, E.H); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
  if (kind === 'night') { g.fillStyle = '#fff6c8'; for (let i = 0; i < 60; i++) g.fillRect(-E.W + ((i * 173) % (E.W * 3)), ((i * 97) % (E.H * 0.6)), 3, 3); el(g, E.W * 0.75, E.H * 0.12, V(60, 70), V(60, 70), '#fff6c8', 0); }
  else if (kind !== 'cloudy') el(g, E.W * 0.78, E.H * V(0.15, 0.1), V(70, 80), V(70, 80), kind === 'sunset' ? '#ffcf6a' : '#fff3a8', OL * 0.8);
  for (let i = 0; i < 5; i++) cloud(g, -E.W * 0.3 + i * E.W * 0.45 + ((t * 6) % 80), E.H * V(0.12, 0.08) + (i % 2) * 90, 0.8 + (i % 3) * 0.2, kind === 'night' ? '#4a5a9a' : '#ffffff');
}
export function cloud(g, x, y, s = 1, color = '#ffffff') { g.beginPath(); for (const [dx, dy, r] of [[-60, 10, 40], [-15, -15, 55], [40, 0, 45], [80, 15, 32]]) { g.moveTo(x + (dx + r) * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); } g.fillStyle = color; g.fill(); }
export function ground(g, fy, kind = 'grass') {
  const c = { grass: '#7cc56b', sidewalk: '#cfcfd6', road: '#6a6a74', sand: '#f2d9a0', floor: '#c9a27a' }[kind] || kind;
  g.fillStyle = c; g.fillRect(-E.W, fy, E.W * 3, E.H * 2); ln(g, [[-E.W, fy], [E.W * 2, fy]], OL);
  if (kind === 'sidewalk') { g.strokeStyle = alpha(INK, 0.25); g.lineWidth = 3; for (let x = -E.W; x < E.W * 2; x += 200) { g.beginPath(); g.moveTo(x, fy); g.lineTo(x - 60, fy + 160); g.stroke(); } g.fillStyle = '#6a6a74'; g.fillRect(-E.W, fy + 160, E.W * 3, E.H * 2); ln(g, [[-E.W, fy + 160], [E.W * 2, fy + 160]], OL); g.fillStyle = '#ffffff'; for (let x = -E.W; x < E.W * 2; x += 240) g.fillRect(x, fy + 300, 120, 12); }
  if (kind === 'grass') { g.strokeStyle = shade(c, -0.25); g.lineWidth = 4; for (let x = -E.W, i = 0; x < E.W * 2; x += 70, i++) { const y = fy + 40 + (i * 37) % 300; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y - 16); g.moveTo(x + 10, y); g.lineTo(x + 18, y - 12); g.stroke(); } }
}
export function tree(g, x, fy, s = 1, color = '#5fb35a') { g.save(); g.translate(x, fy); g.scale(s, s); box(g, -26, -300, 52, 300, '#a8693e', 10); g.beginPath(); for (const [dx, dy, r] of [[0, -420, 130], [-100, -340, 95], [100, -340, 95], [-60, -480, 90], [70, -470, 90]]) { g.moveTo(dx + r, dy); g.arc(dx, dy, r, 0, Math.PI * 2); } o(g, color); g.restore(); }
export function house(g, x, fy, w = 520, color = '#f2c27a', opt = {}) {
  const h = opt.h || 460; box(g, x - w / 2, fy - h, w, h, color, 4);
  g.beginPath(); g.moveTo(x - w / 2 - 40, fy - h + 4); g.lineTo(x, fy - h - 220); g.lineTo(x + w / 2 + 40, fy - h + 4); g.closePath(); o(g, opt.roof || '#c0503a');
  door(g, x - 70, fy, 140, 260, opt.door || '#3a6ea5'); for (const s of [-1, 1]) window_(g, x + s * (w * 0.3) - 60, fy - h + 90, 120, 120, { sky: opt.night ? 'night' : 'day' });
}
export function building(g, x, fy, w, h, color = '#c9d3e0', opt = {}) { box(g, x - w / 2, fy - h, w, h, color, 4); const cols = Math.max(2, Math.floor(w / 110)), rows = Math.max(2, Math.floor(h / 140)); for (let i = 0; i < cols; i++) for (let j = 0; j < rows - 1; j++) box(g, x - w / 2 + 24 + i * (w - 48) / cols, fy - h + 30 + j * 140, (w - 48) / cols - 24, 90, opt.night && (i + j) % 3 ? '#ffe08a' : '#a9d8f2', 3, OL * 0.6); }
export function streetLamp(g, x, fy, on = false) { ln(g, [[x, fy], [x, fy - 620], [x + 80, fy - 660]], OL * 2.2); ln(g, [[x, fy], [x, fy - 620], [x + 80, fy - 660]], OL * 0.8, '#5a5a66'); box(g, x + 50, fy - 670, 80, 30, on ? '#fff0b8' : '#dfe6ee', 8, OL * 0.8); }
export function bench(g, x, fy, color = '#a8693e') { for (const yy of [fy - 230, fy - 190]) box(g, x - 200, yy, 400, 26, color, 6); box(g, x - 210, fy - 130, 420, 30, color, 6); for (const lx of [x - 170, x + 150]) box(g, lx, fy - 104, 20, 104, '#3a3a44', 4, OL * 0.6); return { seat: fy - 130 }; }
export function car(g, x, fy, color = '#e8453c', facing = 1) {
  g.save(); g.translate(x, fy); g.scale(facing, 1);
  g.beginPath(); g.moveTo(-300, -60); g.lineTo(-290, -160); g.lineTo(-170, -170); g.lineTo(-100, -270); g.lineTo(120, -270); g.lineTo(200, -170); g.lineTo(300, -150); g.lineTo(310, -60); g.closePath(); o(g, color);
  g.beginPath(); g.moveTo(-80, -255); g.lineTo(10, -255); g.lineTo(10, -175); g.lineTo(-145, -175); g.closePath(); o(g, '#a9d8f2', OL * 0.7); g.beginPath(); g.moveTo(30, -255); g.lineTo(110, -255); g.lineTo(175, -175); g.lineTo(30, -175); g.closePath(); o(g, '#a9d8f2', OL * 0.7);
  for (const wx of [-180, 190]) { el(g, wx, -50, 56, 56, '#23202a'); el(g, wx, -50, 24, 24, '#b9c2cc', OL * 0.6); }
  g.restore();
}

// ---------- comic FX (outlined) ----------
// thought cloud above a head: thought(g, headX, headTopY, t, {w, h, side, draw:(g, cx, cy) => {...}})
export function thought(g, x, y, t = 0, o = {}) {
  const w = o.w || 200, h = o.h || 120, side = o.side || 1, cx = x + side * (o.dx ?? 90), cy = y - (o.dy ?? 150) + Math.sin(t * 2) * 4, k = Math.min(1, (o.appear ?? 1));
  g.save(); g.globalAlpha *= k;
  for (const [d, r] of [[0.25, 9], [0.5, 14]]) el(g, x + side * (o.dx ?? 90) * d, y - (o.dy ?? 150) * d + 20, r, r, '#ffffff', OL * 0.7);
  g.beginPath(); const n = 8; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, px = cx + Math.cos(a) * w * 0.42, py = cy + Math.sin(a) * h * 0.38; g.moveTo(px + h * 0.26, py); g.arc(px, py, h * 0.26, 0, Math.PI * 2); }
  o_(g, '#ffffff'); g.beginPath(); g.ellipse(cx, cy, w * 0.46, h * 0.42, 0, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
  if (o.draw) o.draw(g, cx, cy); else if (o.text) { g.fillStyle = INK; g.font = `800 ${o.size || 34}px Nunito, "Noto Color Emoji"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.text, cx, cy); }
  g.restore();
}
const o_ = (g, fill) => { g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = OL * 0.8; g.stroke(); };
// speech bubble with a tail pointing at (tx, ty)
export function speech(g, x, y, w, h, tx, ty, text, o = {}) {
  g.beginPath(); rr(g, x - w / 2, y - h / 2, w, h, h * 0.35); g.moveTo(x - w * 0.1, y + h / 2 - 2); g.lineTo(tx, ty); g.lineTo(x + w * 0.08, y + h / 2 - 2); o_(g, '#ffffff');
  g.fillStyle = '#ffffff'; g.fillRect(x - w * 0.1 + 4, y + h / 2 - 8, w * 0.18 - 8, 10);
  g.fillStyle = INK; g.font = `800 ${o.size || 34}px Nunito, "Noto Color Emoji"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y);
}
// floating music notes (happy walking, humming, singing)
export function notes(g, x, y, t = 0, o = {}) {
  const cols = o.colors || ['#2f8cff', '#e8453c', '#3fb950', '#8a5ad6'];
  for (let i = 0; i < (o.n || 4); i++) {
    const u = ((t * 0.6 + i / (o.n || 4)) % 1), nx = x + Math.sin(u * 6 + i) * 30 + i * 22, ny = y - u * 160, a = Math.sin(u * Math.PI);
    g.save(); g.globalAlpha *= a; g.translate(nx, ny); g.rotate(Math.sin(t * 3 + i) * 0.2);
    el(g, 0, 0, 10, 7, cols[i % cols.length], 3); ln(g, [[9, -2], [9, -34], [22, -26]], 4);
    g.restore();
  }
}
// ringing marks around a phone / head
export function ringing(g, x, y, t = 0, s = 1) { const k = (t * 3) % 1; for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { g.strokeStyle = alpha(INK, 1 - k * 0.6); g.lineWidth = 4 * s; g.beginPath(); g.arc(x, y, (30 + i * 16 + k * 10) * s, sd > 0 ? -0.6 : Math.PI - 0.6, sd > 0 ? 0.6 : Math.PI + 0.6); g.stroke(); } }
