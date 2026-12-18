// library/sets/barberShop.js — local barber shop: rotating striped barber pole, mint tiled walls, BIG MIRROR over a counter with a comb jar,
// bottles + clippers, black/white checker floor, red hydraulic BARBER CHAIR centre, hair clippings (growing pile), WAITING BENCH on the right.
// const { GY, CX, chair, bench, mirror, inMirror, front } = barberShop(g, t, cam, { hairPile: 0..1, sign: 'BARBER', open: true });
// chair = { x, y, s }: drawToon(g, { x, y, s, pose: 'sit', facing: 1 }) inside layer(cam, 1) seats the customer (barber stands at chair.x - 230*s/1.3, GY + 40).
// bench = { x, y, s }: seated waiting person (pose 'sit', facing -1 looks at the chair). Standing people: y = GY + 40.
// mirror = { x, y, w, h } (glass rect, back-wall layer 0.85). inMirror(g, drawFn, { k: 0.8, hy, dx: 0 }) — runs drawFn(g) clipped to the glass,
//   mirrored left↔right around the mirror centre and shrunk by k toward eye level hy (reflections sit deeper in the room), then adds the glass
//   tint + glare. Pass the SAME world coords you use for the real character: inMirror(g, g => drawToon(g, { ...customer })).
// Draw order: barberShop → inMirror(reflections) → characters (layer cam 1) → front(g) (near armrest of the chair + foreground plant).
import { E, V, layer, alpha, shade } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const barberGround = () => E.H * V(0.86, 0.8);
const RED = '#d8282f', CHROME = '#c9ced6', WOOD = '#a8693e', MINT = '#9fd8c8';
function glass(g, m, a = 1) { g.save(); g.beginPath(); g.rect(m.x, m.y, m.w, m.h); g.clip(); g.fillStyle = `rgba(170,215,230,${0.16 * a})`; g.fillRect(m.x, m.y, m.w, m.h);
  g.fillStyle = `rgba(255,255,255,${0.32 * a})`; for (const [k, w] of [[0.12, 70], [0.24, 26], [0.7, 50], [0.8, 18]]) { g.beginPath(); g.moveTo(m.x + k * m.w, m.y); g.lineTo(m.x + k * m.w + w, m.y); g.lineTo(m.x + k * m.w + w - m.h * 0.5, m.y + m.h); g.lineTo(m.x + k * m.w - m.h * 0.5, m.y + m.h); g.closePath(); g.fill(); } g.restore(); }
function pole(g, x, y0, y1, t) { const w = 56; K.box(g, x - 46, y0 - 10, 92, 30, CHROME, 8, OL * 0.7); K.box(g, x - 46, y1 - 20, 92, 30, CHROME, 8, OL * 0.7); K.el(g, x, y0 - 30, 34, 26, CHROME, OL * 0.7); K.el(g, x - 8, y0 - 38, 10, 7, '#ffffff', 0);
  K.box(g, x + 46, (y0 + y1) / 2 - 12, 40, 24, '#8a929e', 4, OL * 0.6);
  g.save(); g.beginPath(); g.rect(x - w / 2, y0 + 20, w, y1 - y0 - 40); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(x - w / 2, y0, w, y1 - y0);
  const P = 120, off = (t * 90) % P; for (let y = y0 - P * 2 + off; y < y1 + P; y += P) for (const [c, d] of [[RED, 0], ['#2f5fb0', P / 2]]) { g.beginPath(); g.moveTo(x - w / 2, y + d); g.lineTo(x + w / 2, y + d - 50); g.lineTo(x + w / 2, y + d - 50 + 30); g.lineTo(x - w / 2, y + d + 30); g.closePath(); g.fillStyle = c; g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + w * 0.18, y0, w * 0.32, y1 - y0); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x - w * 0.34, y0, 8, y1 - y0); g.restore();
  K.box(g, x - w / 2, y0 + 20, w, y1 - y0 - 40, null, 4, OL * 0.8); }
function checker(g, fy, vy, cx) { const cols = []; for (let x = -E.W * 2; x <= E.W * 3; x += 130) cols.push(x); const X = (x, y) => cx + (x - cx) * (y - vy) / (fy - vy);
  const rows = [fy]; for (let h = 46; rows[rows.length - 1] < E.H * 2.2; h *= 1.28) rows.push(rows[rows.length - 1] + h);
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < cols.length - 1; i++) { const a = rows[j], b = rows[j + 1]; g.beginPath(); g.moveTo(X(cols[i], a), a); g.lineTo(X(cols[i + 1], a), a); g.lineTo(X(cols[i + 1], b), b); g.lineTo(X(cols[i], b), b); g.closePath(); g.fillStyle = (i + j) % 2 ? '#2a2833' : '#f2efe6'; g.fill(); } }
function hair(g, x, y, n, seed = 0, spread = 1) { g.strokeStyle = '#2a1f1a'; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = (i * 2.399 + seed), r = 30 + ((i * 53 + seed * 7) % 260) * spread, hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r * 0.22, rot = i * 1.7; g.lineWidth = 3 + (i % 2); g.beginPath(); g.moveTo(hx - Math.cos(rot) * 12, hy - Math.sin(rot) * 4); g.quadraticCurveTo(hx, hy - 8, hx + Math.cos(rot) * 12, hy + Math.sin(rot) * 4); g.stroke(); } }
export function barberShop(g, t, cam, o = {}) {
  const GY = barberGround(), CX = E.W / 2, hp = Math.max(0, Math.min(1, o.hairPile ?? 0.3)), s = 1.3;
  const chair = { x: CX - V(160, 90), y: GY - 70, s }, bench = { x: CX + V(560, 340), y: GY + 10, s };
  const mirror = { x: CX - V(380, 240), y: GY - V(860, 1010), w: V(840, 540), h: V(500, 640) }, SY = chair.y - 72 * s + 18 * s;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#f6e9cc', floor: '#f2efe6', trim: '#2a2833', ceiling: '#e9dcc0', ceilingY: GY - V(1060, 1300) });
    const ty = GY - V(470, 560); g.fillStyle = MINT; g.fillRect(-E.W, ty, E.W * 3, GY - 26 - ty); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.beginPath(); for (let y = ty + 58; y < GY - 26; y += 58) { g.moveTo(-E.W, y); g.lineTo(E.W * 2, y); } for (let x = -E.W; x < E.W * 2; x += 58) { g.moveTo(x, ty); g.lineTo(x, GY - 26); } g.stroke();
    g.fillStyle = '#2a2833'; g.fillRect(-E.W, ty - 22, E.W * 3, 22); K.ln(g, [[-E.W, ty - 22], [E.W * 2, ty - 22]], OL * 0.6); K.ln(g, [[-E.W, ty], [E.W * 2, ty]], OL * 0.6);
    g.strokeStyle = alpha('#c9a86a', 0.35); g.lineWidth = 10; g.beginPath(); for (let x = -E.W; x < E.W * 2; x += 90) { g.moveTo(x, GY - V(1060, 1300)); g.lineTo(x, ty - 22); } g.stroke();   // wallpaper stripes
    g.fillStyle = '#f2efe6'; g.fillRect(-E.W, GY, E.W * 3, E.H * 2); checker(g, GY, GY - V(700, 900), CX); K.ln(g, [[-E.W, GY], [E.W * 2, GY]], OL);
    for (const lx of [CX - V(500, 300), CX + V(500, 300)]) { const ly = GY - V(1060, 1300); K.ln(g, [[lx, ly], [lx, ly + 50]], 4); K.box(g, lx - 50, ly + 50, 100, 34, '#2a2833', 14, OL * 0.6); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,240,200,.07)'; g.beginPath(); g.moveTo(lx - 46, ly + 84); g.lineTo(lx + 46, ly + 84); g.lineTo(lx + 260, GY); g.lineTo(lx - 260, GY); g.closePath(); g.fill(); g.restore(); }
    // sign
    const sw = V(420, 360), sy = mirror.y - V(150, 130), SX = mirror.x + mirror.w / 2; K.box(g, SX - sw / 2, sy, sw, 90, '#2a2833', 14, OL); K.box(g, SX - sw / 2 + 10, sy + 10, sw - 20, 70, null, 10, 3); g.strokeStyle = '#f5c542'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#f5c542'; g.font = `900 ${V(58, 54)}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign || 'BARBER', SX, sy + 47); for (const d of [-1, 1]) { K.ln(g, [[SX + d * (sw / 2 - 34), sy + 34], [SX + d * (sw / 2 - 52), sy + 56]], 5, RED); K.ln(g, [[SX + d * (sw / 2 - 52), sy + 34], [SX + d * (sw / 2 - 34), sy + 56]], 5, '#2f5fb0'); }
    // mirror: frame, reflected back room, glare
    const m = mirror; K.box(g, m.x - 26, m.y - 26, m.w + 52, m.h + 52, '#c8963e', 14, OL); K.box(g, m.x - 12, m.y - 12, m.w + 24, m.h + 24, '#e8b84e', 8, OL * 0.6);
    g.save(); g.beginPath(); g.rect(m.x, m.y, m.w, m.h); g.clip(); const mg = g.createLinearGradient(0, m.y, 0, m.y + m.h); mg.addColorStop(0, '#dfe9e6'); mg.addColorStop(1, '#bcd2d0'); g.fillStyle = mg; g.fillRect(m.x, m.y, m.w, m.h);
    const ry = m.y + m.h * 0.62; g.fillStyle = shade(MINT, 0.25); g.fillRect(m.x, ry, m.w, m.h); g.fillStyle = '#4a4650'; g.fillRect(m.x, m.y + m.h * 0.94, m.w, m.h); // reflected tiles + floor
    K.box(g, m.x + m.w * 0.62, m.y + m.h * 0.2, m.w * 0.24, m.h * 0.74, '#d7c3a0', 4, OL * 0.4); K.box(g, m.x + m.w * 0.65, m.y + m.h * 0.24, m.w * 0.18, m.h * 0.22, '#bfe4f6', 3, OL * 0.3);   // reflected entrance door
    K.box(g, m.x + m.w * 0.1, m.y + m.h * 0.24, m.w * 0.26, m.h * 0.2, '#ffffff', 3, OL * 0.3); g.fillStyle = alpha('#2a2833', 0.5); for (let k = 0; k < 4; k++) g.fillRect(m.x + m.w * 0.13, m.y + m.h * 0.27 + k * m.h * 0.04, m.w * (0.12 + (k % 2) * 0.06), 6);   // reflected price list
    g.restore(); glass(g, m, 1); K.box(g, m.x, m.y, m.w, m.h, null, 2, OL * 0.6);
    // counter + tools
    const cw = m.w + V(80, 60), ct = GY - V(290, 300), CC = m.x + m.w / 2; K.box(g, CC - cw / 2, ct + 20, cw, GY - ct - 46, WOOD, 6); const n = Math.round(cw / 200); for (let i = 0; i < n; i++) { const dx = CC - cw / 2 + 16 + i * (cw - 32) / n; K.box(g, dx, ct + 50, (cw - 32) / n - 14, GY - ct - 100, shade(WOOD, 0.08), 4, OL * 0.6); K.box(g, dx + ((cw - 32) / n - 14) / 2 - 22, ct + 80, 44, 10, '#5a3a26', 4, OL * 0.4); }
    K.box(g, CC - cw / 2 - 16, ct, cw + 32, 30, '#f2efe6', 8);
    const jx = CC - cw * 0.36; for (const [a, c] of [[-0.25, '#16141a'], [0.05, '#2f5fb0'], [0.3, '#16141a']]) { g.save(); g.translate(jx, ct - 40); g.rotate(a); K.box(g, -8, -110, 16, 110, c, 4, OL * 0.4); for (let k = 0; k < 6; k++) K.ln(g, [[-8, -100 + k * 12], [-16, -100 + k * 12]], 3, c); g.restore(); }   // combs in the jar
    g.beginPath(); g.moveTo(jx - 40, ct - 100); g.lineTo(jx + 40, ct - 100); g.lineTo(jx + 36, ct); g.lineTo(jx - 36, ct); g.closePath(); g.fillStyle = 'rgba(70,170,210,.75)'; g.fill(); K.box(g, jx - 40, ct - 100, 80, 100, null, 6, OL * 0.7); K.box(g, jx - 44, ct - 112, 88, 16, '#16141a', 4, 0);
    const cx2 = CC - cw * 0.12; K.box(g, cx2 - 60, ct - 30, 120, 30, '#2a2833', 12, OL * 0.7); K.box(g, cx2 + 50, ct - 26, 22, 22, CHROME, 3, OL * 0.5); K.ln(g, [[cx2 - 60, ct - 15], [cx2 - 110, ct - 6], [cx2 - 140, ct + 20]], 4);   // clippers + cord
    const bx = CC + cw * 0.14; for (const [dx, h, c] of [[0, 130, '#3fb950'], [56, 100, '#e8453c'], [106, 150, '#8a5ad6'], [170, 90, '#ffd23f']]) { K.box(g, bx + dx - 20, ct - h, 40, h, c, 8, OL * 0.6); K.box(g, bx + dx - 9, ct - h - 26, 18, 28, '#f2efe6', 3, OL * 0.5); K.box(g, bx + dx - 14, ct - h * 0.62, 28, h * 0.3, '#ffffff', 3, OL * 0.4); }
    K.box(g, bx + 210, ct - 18, 120, 18, '#ffffff', 6, OL * 0.6); K.box(g, bx + 210, ct - 34, 120, 18, '#7cc0e8', 6, OL * 0.6);   // folded towels
    pole(g, CX - V(760, 445), GY - V(860, 1000), GY - V(420, 560), t);
    const wx = CX + V(660, 440), ww = V(260, 150); K.window_(g, wx - ww / 2, GY - V(860, 1000), ww, V(380, 420), { view: 'city' }); if (o.open !== false) { K.box(g, wx - 55, GY - V(700, 840), 110, 46, RED, 8, OL * 0.6); g.fillStyle = '#ffffff'; g.font = '900 28px Nunito'; g.textAlign = 'center'; g.fillText('OPEN', wx, GY - V(673, 813)); }
  });
  layer(g, cam, 1, g => {
    hair(g, chair.x + 40, GY + 60, Math.round(14 + 50 * hp), 1, 0.6 + hp * 0.4);
    if (hp > 0.02) { const px = chair.x + 150, py = GY + 70, rx = 40 + 130 * hp, ry = 12 + 46 * hp; g.beginPath(); g.moveTo(px - rx, py); for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI; g.lineTo(px + Math.cos(a) * rx * (1 + (i % 2) * 0.05), py + Math.sin(a) * ry * (1 + (i % 2) * 0.18)); } g.closePath(); K.inkFill(g, '#3a2a22', OL * 0.7); hair(g, px, py - ry * 0.4, Math.round(10 * hp + 4), 3, 0.25 * hp); }
    // barber chair (side view, facing +x): base + column, backrest + headrest, seat, far armrest, footrest
    const x = chair.x; K.el(g, x, GY + 30, 120, 26, CHROME, OL * 0.8); K.el(g, x, GY + 22, 80, 14, shade(CHROME, 0.3), 0); K.box(g, x - 24, SY + 40, 48, GY + 20 - SY - 40, CHROME, 8, OL * 0.8); K.ln(g, [[x - 10, SY + 50], [x - 10, GY + 10]], 5, '#ffffff');
    K.ln(g, [[x + 10, SY + 40], [x + 90, chair.y - 8]], 16); K.ln(g, [[x + 10, SY + 40], [x + 90, chair.y - 8]], 7, CHROME); K.box(g, x + 40, chair.y - 14, 110, 18, CHROME, 6, OL * 0.7);
    K.box(g, x - 120, SY - 330, 70, 360, RED, 26); K.ln(g, [[x - 100, SY - 300], [x - 100, SY - 10]], 4, shade(RED, 0.25)); K.box(g, x - 112, SY - 400, 56, 64, '#2a2833', 18, OL * 0.8); K.box(g, x - 92, SY - 336, 16, 12, CHROME, 3, OL * 0.4);
    K.box(g, x - 100, SY - 6, 190, 54, RED, 22); K.ln(g, [[x - 80, SY + 30], [x + 70, SY + 30]], 4, shade(RED, -0.25));
    K.box(g, x - 70, SY - 96, 150, 26, '#2a2833', 12, OL * 0.8); K.ln(g, [[x + 50, SY - 70], [x + 50, SY]], 10); K.ln(g, [[x + 50, SY - 70], [x + 50, SY]], 4, CHROME);
    // waiting bench (right): back, seat, legs + magazines
    const b = bench.x, bs = bench.y - 72 * bench.s + 14 * bench.s, bw = V(420, 320);
    for (const yy of [bs - 250, bs - 190]) K.box(g, b - bw / 2, yy, bw, 40, WOOD, 10); for (const lx of [b - bw / 2 + 30, b + bw / 2 - 30]) K.box(g, lx - 10, bs - 260, 20, 260, '#5a3a26', 4, OL * 0.6);
    K.box(g, b - bw / 2 - 10, bs, bw + 20, 30, shade(WOOD, 0.1), 8); for (const lx of [b - bw / 2 + 16, b + bw / 2 - 36]) K.box(g, lx, bs + 30, 20, bench.y - bs - 20, '#3a3a44', 4, OL * 0.6);
    for (const [k, c] of [[0, '#e8453c'], [1, '#3a6ea5']]) K.box(g, b - bw / 2 + 14 + k * 6, bs - 14 - k * 12, 90, 14, c, 3, OL * 0.5);
  });
  const front = (g2 = g) => { layer(g2, cam, 1, g => { const x = chair.x; K.ln(g, [[x + 70, SY - 60], [x + 70, SY + 6]], 12); K.ln(g, [[x + 70, SY - 60], [x + 70, SY + 6]], 5, CHROME); K.box(g, x - 40, SY - 90, 140, 26, '#2a2833', 12, OL * 0.8); K.box(g, x - 30, SY - 86, 110, 8, '#4a4650', 4, 0); });
    layer(g2, cam, 1.25, g => K.plant(g, CX - V(900, 600), GY + V(420, 470), 1.3)); };
  const inMirror = (g2, fn, mo = {}) => layer(g2, cam, 0.85, g => { const m = mirror, mcx = m.x + m.w / 2, k = mo.k ?? 0.8, hy = mo.hy ?? GY - V(620, 760);
    g.save(); g.beginPath(); g.rect(m.x, m.y, m.w, m.h); g.clip(); g.save(); g.translate(mcx + (mo.dx || 0), hy); g.scale(-k, k); g.translate(-mcx, -hy); fn(g); g.restore();
    g.fillStyle = 'rgba(200,225,230,.18)'; g.fillRect(m.x, m.y, m.w, m.h); g.restore(); glass(g, m, 0.8); K.box(g, m.x, m.y, m.w, m.h, null, 2, OL * 0.6); });
  return { GY, CX, chair, bench, mirror, inMirror, front };
}
