// library/sets/classroom.js — classroom (cartoon): whiteboard with writing (+ optional apple sums), chalk ledge, clock, window, school desks.
// const r = classroom(g, t, cam, { board: ['2 + 2 = ?'], desks: true, apples: [5, 6], kids: 4, kidsReact: 'neutral' | 'laugh', backRow, ledge });
// returns { GY, CX, boardX, boardY, teacherX, backBench: {x, y, s, facing}, kidSeats: [{x, y, s, facing}], front(g) }
//   apples: [a, b] draws a apples + b apples on the board (board text defaults to 'a + b = ?' when `board` is not given).
//   kids: n (0..5) seated child extras at school desks, side view, all facing kidsFacing (-1 = LEFT, default: toward the teacher who stands
//   at r.teacherX on the window side, facing right / pointing at the board), varied hair + colours;
//   kidsReact 'laugh' = laughing faces + bouncing. With `kids` (or backRow: true) a back row of desks is drawn and one back-row seat stays
//   EMPTY for your own student: drawToon({ ...r.backBench, pose: 'sit', ch: { ...STUDENT, kid: true }, shadow: false }) then r.front(g)
//   (redraws that desk over the student's legs and the front row in front of him). With kids, front-row desks are drawn only
//   where a front kid sits (kids 4–5; desks: true keeps both). kidSeats fill order: 3 back-row seats, then the front row. Teacher: x = r.teacherX, y = GY + 20, s 1.3, facing -kidsFacing.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL, drawToon } from '/engine/toon2d.js';
export const classGround = () => E.H * V(0.86, 0.8);
const KIDS = [
  { skin: 'light', hair: 'pigtails', hairColor: 'blonde', top: 'dress', color: '#f29ac0', lashes: true },
  { skin: 'brown', hair: 'afro', hairColor: 'black', top: 'tshirt', color: '#3fb950', legs: '#2a3a6a' },
  { skin: 'tan', hair: 'spiky', hairColor: 'brown', top: 'hoodie', color: '#e8a33a', legs: '#3a3a44' },
  { skin: 'white', hair: 'bob', hairColor: 'red', top: 'sweater', color: '#7cc0e8', legs: '#4a3a6a', lashes: true },
  { skin: 'dark', hair: 'short', hairColor: 'black', top: 'tshirt', color: '#e8453c', legs: '#2a2a34', accessory: ['glasses'] },
];
function apple(g, x, y, r) {
  g.beginPath(); g.moveTo(x, y - r * 0.7); g.bezierCurveTo(x + r * 0.9, y - r * 1.25, x + r * 1.5, y + r * 0.2, x + r * 0.2, y + r); g.quadraticCurveTo(x, y + r * 0.85, x - r * 0.2, y + r);
  g.bezierCurveTo(x - r * 1.5, y + r * 0.2, x - r * 0.9, y - r * 1.25, x, y - r * 0.7); g.closePath(); K.inkFill(g, '#e8453c', OL * 0.55);
  K.ln(g, [[x, y - r * 0.6], [x + r * 0.15, y - r * 1.15]], 4, '#6a4026'); g.beginPath(); g.ellipse(x + r * 0.45, y - r * 0.95, r * 0.32, r * 0.15, -0.5, 0, Math.PI * 2); K.inkFill(g, '#5fb35a', 2.5);
  K.el(g, x - r * 0.4, y - r * 0.2, r * 0.16, r * 0.24, 'rgba(255,255,255,.75)', 0);
}
function appleSum(g, x0, y0, w, h, [a, b]) {
  const ca = Math.ceil(a / 2), cb = Math.ceil(b / 2), r = Math.min(h / 4.6, w / ((ca + cb) * 2.5 + 3.5)), step = r * 2.5;
  const total = (ca + cb) * step + r * 3, sx = x0 + (w - total) / 2 + step / 2, my = y0 + h / 2;
  const cluster = (n, cx) => { const cols = Math.ceil(n / 2); for (let i = 0; i < n; i++) apple(g, cx + (i % cols) * step, my + (n > 1 ? (Math.floor(i / cols) - 0.5) * step * 0.95 : 0), r); };
  cluster(a, sx); const px = sx + ca * step - step / 2 + r * 1.5; g.fillStyle = '#16141a'; g.font = `900 ${Math.round(r * 2)}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+', px, my);
  cluster(b, px + r * 1.5 + step / 2);
}
function stoolDesk(g, x, y, s, f, desk) { if (!desk) { K.box(g, x - 40 * s, y - 82 * s, 80 * s, 14 * s, '#7a5a40', 5, OL * 0.6); for (const d of [-30, 22]) K.box(g, x + d * s, y - 70 * s, 8 * s, 70 * s, '#7a7a84', 3, OL * 0.5); }
  else kidDesk(g, x + f * 105 * s, y, s); }
const kidDesk = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s * 0.72); K.schoolDesk(g, 0, 0); g.restore(); };   // desk sized for seated kids
export function classroom(g, t, cam, o = {}) {
  const GY = classGround(), CX = E.W / 2, boardX = CX + V(0, 90), boardY = GY - V(860, 1220), bw = V(760, 520), bh = V(360, 380);
  const lines = o.board || (o.apples ? [`${o.apples[0]} + ${o.apples[1]} = ?`] : []);
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: o.wall || '#cfe8c8', floor: '#c9a27a', planks: true, stripe: '#b9dcb0', trim: '#7a5a40' });
    K.whiteboard(g, boardX, boardY, bw, bh, lines);
    if (o.apples) appleSum(g, boardX - bw / 2 + 24, boardY + 30 + lines.length * 56, bw - 48, bh - 50 - lines.length * 56, o.apples);
    if (o.ledge !== false) { const ly = boardY + bh + 14; K.box(g, boardX - bw * 0.4, ly, bw * 0.8, 20, '#a8693e', 4, OL * 0.7);
      for (const [dx, c] of [[-0.3, '#ffffff'], [-0.24, '#ffd23f'], [-0.19, '#f29ac0']]) K.box(g, boardX + dx * bw, ly - 12, 34, 12, c, 5, OL * 0.4);
      K.box(g, boardX + bw * 0.18, ly - 26, 90, 26, '#3a6ea5', 5, OL * 0.6); K.box(g, boardX + bw * 0.18, ly - 10, 90, 10, '#e6e2d8', 3, OL * 0.4); }
    K.clock(g, CX + V(560, 380), GY - V(900, 1320), 50, t);
    K.window_(g, CX - V(740, 490), GY - V(860, 1200), V(240, 190), 340, { sky: o.sky || 'day', view: 'trees' });
  });
  const nk = Math.max(0, Math.min(5, o.kids | 0)), laugh = o.kidsReact === 'laugh', back = o.kids != null || o.backRow;
  const bY = GY + V(20, 30), bS = 1.1, fY = GY + V(80, 120), fxs = o.deskXs || [-V(420, 300), V(420, 300)];
  const F = o.kidsFacing ?? -1, teacherX = CX + F * V(560, 390);
  const backSlots = [-V(560, 380), -V(190, 120), V(190, 140), V(560, 400)].map(dx => ({ x: CX + F * dx, y: bY, s: bS, facing: F }));
  const frontSlots = [...fxs].sort((a, b) => a * F - b * F).map(dx => ({ x: CX + dx - F * 130, y: fY, s: 1.3, facing: F }));
  const backBench = backSlots[2], order = [backSlots[0], backSlots[1], backSlots[3], ...frontSlots], kidSeats = order.slice(0, nk);
  const kid = (g, p, i) => { const k = laugh ? Math.abs(Math.sin(t * 9 + i * 1.7)) : 0;
    drawToon(g, { x: p.x, y: p.y - k * 12 * p.s, s: p.s, facing: p.facing, pose: 'sit', ch: { ...KIDS[i % KIDS.length], kid: true }, expr: laugh ? (i % 2 ? 'laugh' : 'happy') : (i % 3 ? 'neutral' : 'smile'), rot: laugh ? Math.sin(t * 9 + i) * 0.05 : 0, shadow: false, t: t + i }); };
  if (back) layer(g, cam, 0.95, g => { backSlots.forEach(p => stoolDesk(g, p.x, p.y, p.s, p.facing, false)); kidSeats.forEach((p, i) => p.y === bY && kid(g, p, i)); backSlots.forEach(p => stoolDesk(g, p.x, p.y, p.s, p.facing, true)); });
  const frontRow = (g2, stools) => { if (o.desks !== false) layer(g2, cam, 1.1, g => {
    if (nk) { if (stools) frontSlots.forEach(p => kidSeats.includes(p) && stoolDesk(g, p.x, p.y, p.s, p.facing, false)); kidSeats.forEach((p, i) => p.y === fY && kid(g, p, i)); }
    fxs.forEach(dx => { const k = frontSlots.find(p => Math.abs(p.x + F * 130 - CX - dx) < 1); if (!nk) K.schoolDesk(g, CX + dx, fY); else if (kidSeats.includes(k)) kidDesk(g, CX + dx, fY, 1); else if (o.desks === true) K.schoolDesk(g, CX + dx, fY); }); }); };
  frontRow(g, true);
  const front = (g2 = g) => { if (back) layer(g2, cam, 0.95, g => stoolDesk(g, backBench.x, backBench.y, backBench.s, backBench.facing, true)); frontRow(g2, false); };
  return { GY, CX, boardX, boardY, teacherX, backBench, kidSeats, front };
}
