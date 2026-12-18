// library/sets/bank.js — old government-style BANK hall: beige wall over a green dado, tube lights, ceiling fan, wall clock, red LED TOKEN board
// ('NOW SERVING' + big number), 'PLEASE TAKE A TOKEN' sign + red token machine, notice board; long wooden COUNTER with glass teller windows.
// const { GY, CX, windowX, counterTop, seats, front } = bank(g, t, cam, { view: 'counter' | 'waiting', serving: 12, counterNo: 2, flash: false, behind: g => …, empty: [1, 2], labels: [...] });
// view 'counter' (default): counter close, teller window centred at windowX. behind: drawn after the back wall, before counter + glass (the cashier:
//   drawToon at (windowX, GY - 40), s ≈ 1.2, facing -1 → head + shoulders show above counterTop through the glass). Customer stands at GY + 40 left of windowX.
//   front(g) redraws counter + glass (use it instead of `behind` if you draw the cashier after the set).
// view 'waiting': rows of orange plastic chairs facing right (counter in the background, right), 6 seated extras; seats = the EMPTY front-row seats
//   [{x, y, s}] → drawToon({ x, y, s, pose: 'sit', facing: 1, shadow: false }). empty = which front-row seats (0..3) stay empty. flash: number blinks.
import { E, V, layer, glow as glowAt, alpha, shade } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL, drawToon } from '/engine/toon2d.js';
import { POSES } from '/engine/rig2d.js';
export const bankGround = () => E.H * V(0.86, 0.8);
const WALL = '#efe2bf', DADO = '#5e9c78', WOOD = '#9a6236', RED = '#ff2a2a', CHAIR = '#f08a24';
const tx = (g, s, x, y, px, c = '#16141a', w = 900) => { g.fillStyle = c; g.font = `${w} ${px}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const EXTRAS = [{ skin: 'tan', hair: 'buzz', hairColor: 'grey', top: 'shirt', color: '#cfd8e8', legs: '#4a4a56', age: 'old', accessory: ['glasses'] }, { skin: 'brown', hair: 'bun', top: 'dress', color: '#2fa36b', lashes: true },
  { skin: 'light', hair: 'side', top: 'sweater', color: '#8a5ad6', legs: '#2a3a6a' }, { skin: 'dark', hair: 'short', top: 'shirt', color: '#e8c165', legs: '#3a3a44', facial: 'mustache' },
  { skin: 'tan', hair: 'long', hairColor: 'brown', top: 'tshirt', color: '#e85a7a', legs: '#2a3a6a', lashes: true }, { skin: 'light', hair: 'none', top: 'suit', color: '#5a5e6a', legs: '#3a3e4a', age: 'old', facial: 'beard' }];
const SITP = { ...POSES.sit, eF: [14, -112], hF: [22, -146], head: [6, -180] }, SLEEP = { ...POSES.sit, head: [16, -170] }, SITX = { ...POSES.sit, eF: [14, -116], hF: [-4, -92], eB: [10, -112], hB: [-8, -90] };
function fan(g, x, y, t) { K.ln(g, [[x, -E.H], [x, y - 20]], 12); K.ln(g, [[x, -E.H], [x, y - 20]], 5, '#8a8f98');
  for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.094; g.save(); g.translate(x, y); g.scale(1, 0.24); g.rotate(a); g.beginPath(); g.ellipse(100, 0, 100, 24, 0, 0, Math.PI * 2); g.restore(); K.inkFill(g, '#8a6a48', OL * 0.6); }
  K.box(g, x - 36, y - 26, 72, 42, '#c9ced6', 16, OL * 0.7); }
function tube(g, x, y) { K.box(g, x - 110, y - 10, 220, 22, '#d9dee6', 8, OL * 0.6); K.box(g, x - 96, y + 6, 192, 14, '#fffef0', 7, OL * 0.4); glowAt(g, x, y + 20, 200, '#fff6d0', 0.25); }
function wallClock(g, x, y, r, t) { K.el(g, x, y, r + 10, r + 10, '#3a3a44', OL); K.clock(g, x, y, r, t + 600); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; K.ln(g, [[x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8], [x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92]], 3); } }
function tokenBoard(g, x, y, w, h, n, cn, t, flash) { K.box(g, x - w / 2 - 14, y - 14, w + 28, h + 28, '#3a3a44', 14, OL); K.box(g, x - w / 2, y, w, h, '#170b0d', 6, OL * 0.5);
  g.fillStyle = 'rgba(255,40,40,.07)'; for (let yy = y + 8; yy < y + h - 4; yy += 11) for (let xx = x - w / 2 + 8; xx < x + w / 2 - 4; xx += 11) g.fillRect(xx, yy, 5, 5);
  glowAt(g, x, y + h * 0.55, w * 0.55, RED, 0.22); tx(g, 'NOW SERVING', x, y + h * 0.15, h * 0.14, '#ff6a3a');
  if (!flash || Math.floor(t * 3) % 2 === 0) { g.save(); g.shadowColor = RED; g.shadowBlur = 24; tx(g, String(n), x, y + h * 0.54, h * 0.52, RED); g.restore(); }
  tx(g, `COUNTER ${cn}  ▶`, x, y + h * 0.88, h * 0.11, '#ffb43a'); }
function tokenSign(g, x, y) { K.box(g, x - 130, y, 260, 120, '#ffffff', 10, OL * 0.8); K.box(g, x - 120, y + 10, 240, 100, null, 6, 4); g.strokeStyle = '#d8343a'; g.lineWidth = 4; g.stroke();
  tx(g, 'PLEASE TAKE', x, y + 40, 30, '#d8343a'); tx(g, 'A TOKEN', x, y + 80, 34, '#16141a'); }
function tokenMachine(g, x, fy, t) { K.box(g, x - 86, fy - 22, 172, 22, '#3a3a44', 6, OL * 0.6); K.box(g, x - 70, fy - 390, 140, 370, '#d8343a', 16, OL); K.box(g, x - 54, fy - 362, 108, 72, '#1d2b2a', 6, OL * 0.6);
  tx(g, 'TOKEN', x, fy - 336, 22, '#5ff28a'); tx(g, '↓', x, fy - 306, 20, '#5ff28a'); K.box(g, x - 42, fy - 262, 84, 14, '#16141a', 4, 0);
  K.box(g, x - 28, fy - 256, 56, 46 + 8 * Math.sin(t * 2), '#fffbe6', 2, OL * 0.4); K.el(g, x, fy - 160, 24, 24, '#ffd23f', OL * 0.6); K.ln(g, [[x - 50, fy - 90], [x + 50, fy - 90]], 3, alpha('#16141a', 0.4)); }
function notices(g, x, y) { K.box(g, x - 150, y, 300, 220, '#c9955a', 8, OL * 0.8); K.box(g, x - 136, y + 14, 272, 192, '#e8c48f', 4, OL * 0.4);
  for (const [dx, dy, w, h, c, a] of [[-120, 26, 120, 150, '#ffffff', -0.05], [12, 22, 108, 80, '#ffe98a', 0.04], [16, 110, 104, 84, '#bfe4f6', -0.03]]) { g.save(); g.translate(x + dx + w / 2, y + dy + h / 2); g.rotate(a); K.box(g, -w / 2, -h / 2, w, h, c, 2, OL * 0.4); for (let k = 0; k < 4; k++) K.ln(g, [[-w / 2 + 12, -h / 2 + 22 + k * 18], [w / 2 - 12 - (k % 2) * 20, -h / 2 + 22 + k * 18]], 3, alpha('#16141a', 0.35)); K.el(g, 0, -h / 2 + 6, 6, 6, '#e8453c', 2); g.restore(); }
  tx(g, 'NOTICES', x - 60, y + 46, 18, '#e8453c'); }
// counter + glass teller windows. x0..x1 = extent, wX = a window centre, ws = window spacing, cT = counter top, gT = glass top (fascia above it)
function counter(g, x0, x1, fy, cT, gT, wX, ws, labels) {
  const nL = Math.ceil((wX - x0) / ws) + 1, nR = Math.ceil((x1 - wX) / ws) + 1;
  g.save(); g.beginPath(); g.rect(x0, -E.H * 2, x1 - x0, E.H * 5); g.clip();
  K.box(g, x0, gT - 80, x1 - x0, 80, '#2e6a4e', 0, OL); g.fillStyle = '#ffd23f'; g.fillRect(x0, gT - 14, x1 - x0, 6);
  for (let k = -nL; k <= nR; k++) { const cx = wX + k * ws, gx = cx - ws / 2 + 12, gw = ws - 24;
    g.save(); g.beginPath(); g.rect(gx, gT, gw, cT - gT); g.fillStyle = 'rgba(190,232,245,.22)'; g.fill(); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)';
    for (const u of [0.12, 0.62]) { g.beginPath(); g.moveTo(gx + u * gw, gT); g.lineTo(gx + u * gw + 46, gT); g.lineTo(gx + u * gw - 90, cT); g.lineTo(gx + u * gw - 136, cT); g.closePath(); g.fill(); } g.restore();
    K.box(g, gx, gT, gw, cT - gT, null, 2, OL * 0.5); g.beginPath(); g.ellipse(cx, cT, 70, 36, 0, Math.PI, 0); K.inkFill(g, '#2a2228', OL * 0.5);   // tray slot
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K.el(g, cx - 14 + i * 14, cT - 190 + j * 14, 3, 3, alpha('#16141a', 0.45), 0);   // speak holes
    const lb = labels[((k % labels.length) + labels.length) % labels.length]; K.box(g, cx - 110, gT - 66, 220, 48, '#ffffff', 8, OL * 0.6); tx(g, `${((k % 4) + 4) % 4 + 1}  ${lb}`, cx, gT - 41, 26, '#2e6a4e'); }
  for (let k = -nL; k <= nR + 1; k++) { const px = wX + (k - 0.5) * ws; K.box(g, px - 12, gT, 24, cT - gT, WOOD, 3, OL * 0.7); }
  K.box(g, x0, cT + 10, x1 - x0, fy - cT - 10, WOOD, 0, OL); g.fillStyle = alpha('#000', 0.12); g.fillRect(x0, fy - 60, x1 - x0, 60);
  for (let x = wX - nL * ws; x < x1; x += ws / 2) { K.box(g, x + 18, cT + 46, ws / 2 - 36, fy - cT - 100, shade(WOOD, 0.08), 6, OL * 0.5); }
  K.box(g, x0, cT - 8, x1 - x0, 30, '#e3d9c4', 4, OL * 0.9); g.fillStyle = alpha('#16141a', 0.12); g.fillRect(x0, cT + 14, x1 - x0, 8); g.restore();
}
function chairRow(g, xs, fy, s) {   // orange bucket chairs on a steel beam, facing right
  K.box(g, xs[0] - 70 * s, fy - 66 * s, xs[xs.length - 1] - xs[0] + 150 * s, 14 * s, '#8a929e', 4, OL * 0.6);
  for (const x of [xs[0], xs[xs.length - 1]]) { K.ln(g, [[x, fy - 60 * s], [x - 30 * s, fy]], 10 * s + 6); K.ln(g, [[x, fy - 60 * s], [x - 30 * s, fy]], 10 * s, '#8a929e'); K.ln(g, [[x + 20 * s, fy - 60 * s], [x + 50 * s, fy]], 10 * s + 6); K.ln(g, [[x + 20 * s, fy - 60 * s], [x + 50 * s, fy]], 10 * s, '#8a929e'); }
  for (const x of xs) { g.beginPath(); g.moveTo(x - 46 * s, fy - 96 * s); g.lineTo(x - 62 * s, fy - 236 * s); g.quadraticCurveTo(x - 60 * s, fy - 252 * s, x - 42 * s, fy - 246 * s); g.lineTo(x - 24 * s, fy - 112 * s); g.closePath(); K.inkFill(g, shade(CHAIR, -0.12), OL * 0.7);
    K.ln(g, [[x, fy - 70 * s], [x, fy - 90 * s]], 8 * s); g.beginPath(); g.moveTo(x - 52 * s, fy - 104 * s); g.lineTo(x + 76 * s, fy - 104 * s); g.quadraticCurveTo(x + 86 * s, fy - 84 * s, x + 64 * s, fy - 80 * s); g.lineTo(x - 40 * s, fy - 82 * s); g.closePath(); K.inkFill(g, CHAIR, OL * 0.7); }
}
export function bank(g, t, cam, o = {}) {
  const GY = bankGround(), CX = E.W / 2, wait = o.view === 'waiting', n = o.serving ?? 12, cn = o.counterNo ?? 2, labels = o.labels || ['CASH', 'DEPOSITS', 'LOANS', 'ENQUIRY'];
  const fy = wait ? GY - V(130, 150) : GY, windowX = CX + V(90, 60), ws = V(420, 380), cT = GY - 300, gT = GY - V(680, 660);
  const seats = [], fX = [-345, -115, 115, 345].map(d => CX + d * V(1.6, 1)), bX = [-460, -230, 0, 230, 460].map(d => CX + d * V(1.6, 1)), fS = 1.25, bS = 1.0, fY = GY + V(60, 70), bY = GY - V(70, 70);
  layer(g, cam, 0.85, g => {
    K.room(g, { fy, wall: WALL, floor: '#c9c2b2', trim: '#3d6e55', ceiling: '#f6efdc', ceilingY: GY - V(1000, 1330), floorTiles: true });
    g.fillStyle = DADO; g.fillRect(-E.W, fy - V(420, 470), E.W * 3, V(394, 444)); K.ln(g, [[-E.W, fy - V(420, 470)], [E.W * 2, fy - V(420, 470)]], OL * 0.7); g.fillStyle = '#d9c99c'; g.fillRect(-E.W, fy - V(436, 486), E.W * 3, 16);
    g.fillStyle = alpha('#16141a', 0.06); for (let x = -E.W; x < E.W * 2; x += 120) g.fillRect(x, fy - V(420, 470), 4, V(394, 444));
    for (let x = CX - 1440; x < CX + 1500; x += 480) tube(g, x, GY - V(960, 1290));
    if (!wait) { tokenBoard(g, CX + V(160, 110), GY - V(960, 955), V(480, 440), V(190, 180), n, cn, t, o.flash); wallClock(g, CX + V(620, 420), GY - V(870, 870), 52, t); tokenSign(g, CX - V(560, 300), GY - V(930, 930)); notices(g, CX - V(980, 760), GY - V(980, 980));
    }
    else { tokenBoard(g, CX + V(80, 60), GY - V(960, 960), V(560, 520), V(250, 250), n, cn, t, o.flash); wallClock(g, CX + V(560, 420), GY - V(880, 880), 56, t); notices(g, CX - V(640, 370), GY - V(900, 900));
      tokenSign(g, CX - V(760, 440), GY - V(660, 660)); tokenMachine(g, CX - V(760, 440), fy, t);
      g.save(); g.translate(CX + V(620, 420), fy); g.scale(0.8, 0.8); counter(g, 0, E.W * 2, 0, -300, -660, 300, ws, labels); g.restore(); }
  });
  if (!wait && o.behind) layer(g, cam, 1, o.behind);
  const front = (g2 = g) => { if (!wait) layer(g2, cam, 1, g => { counter(g, -E.W, E.W * 2, GY + 4, cT, gT, windowX, ws, labels); }); };
  if (!wait) { front(); layer(g, cam, 1, g => tokenMachine(g, CX - V(560, 440), GY + 40, t)); layer(g, cam, 1, g => fan(g, CX - V(500, 300), GY - V(930, 1200), t)); }
  if (wait) {
    layer(g, cam, 0.92, g => fan(g, CX + V(300, 220), GY - V(950, 1260), t));
    const emp = o.empty || [1, 2], F = V(1.6, 1);
    layer(g, cam, 1, g => {
      chairRow(g, bX, bY, bS); chairRow(g, [CX - 920 * F, CX - 690 * F], bY, bS); chairRow(g, [CX + 690 * F, CX + 920 * F], bY, bS);
      bX.forEach((x, i) => { if (i === 2) return; const c = EXTRAS[(i + 2) % 6]; drawToon(g, { x, y: bY, s: bS, ch: c, pose: i === 3 ? SLEEP : i === 0 ? SITP : SITX, expr: i === 3 ? 'sleepy' : i === 0 ? 'neutral' : 'sad', facing: 1, shadow: false, t: t + i }); });
      chairRow(g, [CX - 805 * F, CX - 575 * F, ...fX, CX + 575 * F, CX + 805 * F], fY, fS);
      [CX - 805 * F, CX - 575 * F, ...fX, CX + 575 * F].forEach((x, i) => { const j = i - 2; if (j >= 0 && emp.includes(j)) { seats.push({ x, y: fY, s: fS }); return; }
        drawToon(g, { x, y: fY + Math.sin(t * 1.3 + i) * 1.5, s: fS, ch: EXTRAS[(i + 5) % 6], pose: i % 2 ? SITX : SITP, expr: ['worried', 'neutral', 'sad', 'sleepy', 'angry', 'neutral'][i % 6], facing: 1, shadow: false, t: t + i * 0.7 }); });
    });
  }
  return { GY, CX, windowX, counterTop: cT, seats, front };
}
