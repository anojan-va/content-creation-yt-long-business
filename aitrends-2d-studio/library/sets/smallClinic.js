// library/sets/smallClinic.js — small, slightly shabby doctor's clinic: pale green walls (water stain, crack, flickering tube light),
// checkered lino floor, a door with a red "NEXT" light, a waiting BENCH by the door with two seated extras, an eye chart, a low cabinet
// and a cartoon SKELETON POSTER that can tilt, shake, laugh "HA HA" and slide down the wall; small wooden desk (pen holder, stethoscope).
// const r = smallClinic(g, t, cam, { behind: g => …, nextOn: true, skeleton: 0..1, extras: true });
// returns { GY, CX, deskTop, doctorSeat: {x, y, s}, patientSeat: {x, y, s}, front(g) }
//   doctorSeat: behind the desk, facing LEFT: drawToon({ ...doctorSeat, pose: 'sit', facing: -1, shadow: false }) — pass it in `behind`
//   (drawn before the desk) or draw it after the call and then call front(g) (redraws the desk over the legs).
//   patientSeat: plastic chair in front-left of the desk, facing RIGHT: drawToon({ ...patientSeat, pose: 'sit', facing: 1, shadow: false }).
//   skeleton: 0 = hangs normally (grin) · 0..0.6 tilts on one pin, shakes, starts laughing · 0.6..1 slides down the wall onto the cabinet,
//   laughing "HA HA" (1 = landed, crooked, still shaking with laughter). nextOn: red NEXT sign lit (default false).
import { E, V, layer, alpha, clamp, ease, glow } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL, drawToon } from '/engine/toon2d.js';
export const smallClinicGround = () => E.H * V(0.86, 0.8);
const WAIT = [{ skin: 'brown', hair: 'curly', hairColor: 'black', top: 'sweater', color: '#e8a33a', legs: '#4a3a6a', age: 'old', accessory: ['glasses'] },
  { skin: 'light', hair: 'spiky', hairColor: 'red', top: 'tshirt', color: '#5fb35a', legs: '#2a3a6a', accessory: ['bandage'] }];
const bone = (g, pts, w = 9) => { K.ln(g, pts, w + OL * 0.9); K.ln(g, pts, w, '#f6f2e6'); };
function skeletonPoster(g, w, h, L, t) {                                // drawn at local (0,0) = top-left; L = laugh amount 0..1
  K.box(g, 0, 0, w, h, '#2a3a6a', 6, OL * 0.8); K.box(g, 10, h - 46, w - 20, 34, '#ffd23f', 4, OL * 0.5);
  g.fillStyle = '#16141a'; g.font = '900 20px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SKELETON', w / 2, h - 28);
  const cx = w / 2, j = Math.sin(t * 22) * 3 * L, hy = 62 + j * 0.5;
  bone(g, [[cx, hy + 30], [cx, 190]], 8); for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(cx, 116 + k * 18, 36 - k * 4, 9, 0, Math.PI * 0.05, Math.PI * 0.95); g.strokeStyle = '#16141a'; g.lineWidth = 7 + OL * 0.9; g.stroke(); g.strokeStyle = '#f6f2e6'; g.lineWidth = 7; g.stroke(); }
  g.beginPath(); g.ellipse(cx, 200, 30, 16, 0, 0, Math.PI * 2); K.inkFill(g, '#f6f2e6', OL * 0.7);
  const arm = L > 0.3 ? [[[cx - 30, 104], [cx - 50, 140], [cx - 22, 168]], [[cx + 30, 104], [cx + 50, 140], [cx + 22, 168]]] : [[[cx - 30, 104], [cx - 46, 150], [cx - 50, 196]], [[cx + 30, 104], [cx + 46, 150], [cx + 50, 196]]];
  for (const a of arm) bone(g, a, 7);                                    // laughing: hands on the belly
  for (const s of [-1, 1]) bone(g, [[cx + s * 14, 210], [cx + s * 22 + s * L * 8, 250], [cx + s * 20 + s * L * 14, h - 56]], 8);
  K.el(g, cx, hy, 34, 32, '#f6f2e6', OL * 0.8);                          // skull
  if (L > 0.3) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 22, hy - 4); g.lineTo(cx + s * 12, hy - 12); g.lineTo(cx + s * 4, hy - 4); g.strokeStyle = '#16141a'; g.lineWidth = 5; g.stroke(); }
  else for (const s of [-1, 1]) K.el(g, cx + s * 13, hy - 6, 9, 10, '#16141a', 0);
  K.el(g, cx, hy + 7, 3, 4, '#16141a', 0);
  const mo = 4 + L * 22 + Math.abs(j) * 1.5, my = hy + 16;                // grin → big open laugh
  g.beginPath(); g.moveTo(cx - 22, my); g.lineTo(cx + 22, my); g.quadraticCurveTo(cx + 20, my + mo * 1.3, cx, my + mo * 1.3); g.quadraticCurveTo(cx - 20, my + mo * 1.3, cx - 22, my); g.closePath(); K.inkFill(g, L > 0.2 ? '#5a1a2a' : '#f6f2e6', OL * 0.6);
  if (L > 0.2) { g.save(); g.clip(); g.fillStyle = '#f6f2e6'; g.fillRect(cx - 24, my - 1, 48, 7); g.fillStyle = '#e8606a'; g.beginPath(); g.ellipse(cx, my + mo * 1.3, 12, 7, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  for (let k = -2; k <= 2; k++) K.ln(g, [[cx + k * 8, my], [cx + k * 8, my + (L > 0.2 ? 6 : 6)]], 2);
}
function ha(g, x, y, s, a, txt) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.font = '900 54px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#16141a'; g.strokeText(txt, 0, 0); g.fillStyle = '#ffd23f'; g.fillText(txt, 0, 0); g.restore(); }
export function smallClinic(g, t, cam, o = {}) {
  const GY = smallClinicGround(), CX = E.W / 2, sk = clamp(o.skeleton ?? 0), dx = CX + V(200, 150), dw = V(500, 400), dfy = GY + V(34, 40), deskTop = GY - V(210, 220);
  const doctorSeat = { x: dx + V(50, 30), y: GY, s: 1.3 }, patientSeat = { x: CX - V(250, 120), y: GY + V(100, 110), s: 1.3 };
  const pw = V(240, 220), ph = V(350, 330), px = CX + V(500, 230), py = GY - V(960, 1060), cabTop = GY - V(290, 300);
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#d6ead2', floor: '#e9e2c8', stripe: '#b9d8b3', trim: '#8aa88a' });
    for (let r = 0, y = GY; y < E.H * 1.6; r++) { const h = 50 + r * 16; for (let x = -E.W, c = 0; x < E.W * 2; x += 110, c++) if ((c + r) % 2) { g.fillStyle = '#b9c7a8'; g.fillRect(x, y, 110, h); } y += h; }   // checkered lino
    K.ln(g, [[-E.W, GY], [E.W * 2, GY]], OL);
    const cy = GY - V(1100, 1220); K.box(g, CX - 260, cy, 520, 34, '#ffffff', 14, OL * 0.8); if (Math.sin(t * 9) + Math.sin(t * 23) > -1.2) glow(g, CX, cy + 20, 420, '#f4fff0', 0.35);   // flickering tube light
    g.fillStyle = alpha('#9a8a5a', 0.22); g.beginPath(); g.ellipse(CX - V(250, 300), GY - V(1000, 1180), 90, 60, 0.3, 0, Math.PI * 2); g.ellipse(CX - V(200, 250), GY - V(950, 1120), 60, 50, 0, 0, Math.PI * 2); g.fill();   // water stain
    K.ln(g, [[CX + V(80, 10), GY - V(1100, 1300)], [CX + V(60, -10), GY - V(1040, 1230)], [CX + V(90, 20), GY - V(990, 1170)], [CX + V(70, 0), GY - V(930, 1100)]], 3, alpha('#16141a', 0.5));   // crack
    K.box(g, CX + V(160, 30), GY - V(380, 470), 70, 40, '#e4f0e0', 6, 3); K.ln(g, [[CX + V(160, 30), GY - V(342, 432)], [CX + V(230, 100), GY - V(380, 470)]], 2, alpha('#16141a', 0.3));   // peeled paint
    const ex = CX + V(10, 40), ey = GY - V(940, 1010); K.box(g, ex - 70, ey, 140, 200, '#ffffff', 4, OL * 0.7);   // eye chart
    g.fillStyle = '#16141a'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['E', 46], ['F P', 30], ['T O Z', 22], ['L P E D', 16], ['P E C F D', 12]].forEach(([s, f], i) => { g.font = `900 ${f}px Nunito`; g.fillText(s, ex, ey + 30 + i * 36 - (i ? 0 : 4)); });
    const drX = CX - V(470, 190); K.door(g, drX, GY, 170, 400, '#8fb0c8');           // door + NEXT light
    K.box(g, drX + 30, GY - 360, 110, 110, '#e8f4fa', 4, OL * 0.6); const nx = drX + 85, ny = GY - 470, on = !!o.nextOn;
    K.box(g, nx - 80, ny - 32, 160, 64, on ? '#ff3b30' : '#6a2a2a', 10, OL * 0.8); g.fillStyle = on ? '#ffffff' : '#8a4a4a'; g.font = '900 38px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NEXT', nx, ny + 2);
    if (on) glow(g, nx, ny, 190, '#ff3b30', 0.45 * (0.85 + 0.15 * Math.sin(t * 6)));
    K.box(g, px - 30, cabTop, pw + 80, GY - cabTop, '#e8eef2', 6); K.box(g, px - 40, cabTop - 14, pw + 100, 20, '#c9d3dc', 5);   // low cabinet
    for (const k of [0, 1]) K.box(g, px - 14 + k * (pw + 50) / 2, cabTop + 30, (pw + 30) / 2 - 10, GY - cabTop - 60, '#dfe7ec', 4, OL * 0.6);
    K.box(g, px + pw - 30, cabTop - 64, 56, 50, 'rgba(220,240,255,.8)', 8, OL * 0.6); K.el(g, px + pw - 2, cabTop - 34, 18, 12, '#ffffff', 2);   // cotton jar
    // skeleton poster
    const tilt = sk < 0.6 ? ease.inOut(sk / 0.6) * 0.32 : 0.32 - ease.out((sk - 0.6) / 0.4) * 0.5, fall = sk < 0.6 ? 0 : ease.in((sk - 0.6) / 0.4) * (cabTop - 14 - (py + ph) + 6);
    const L = clamp((sk - 0.15) / 0.35), shk = (sk > 0 && sk < 0.6 ? Math.sin(t * 38) * 0.035 * sk / 0.6 : 0) + (sk >= 0.95 ? Math.sin(t * 18) * 0.015 : 0);
    for (const k of [0, 1]) K.el(g, px + 16 + k * (pw - 32), py + 14, 7, 7, sk > 0.6 || (k && sk > 0) ? '#8a7a6a' : '#e8453c', 2);   // pins (red = still holding)
    g.save(); if (sk < 0.6) { g.translate(px + 16, py + 14); g.rotate(tilt + shk); g.translate(-16, -14); } else { g.translate(px + pw / 2 + fall * 0.08, py + ph + fall); g.rotate(tilt + shk); g.translate(-pw / 2, -ph); }
    skeletonPoster(g, pw, ph, L, t); g.restore();
    if (sk > 0.3) { const a = clamp((sk - 0.3) / 0.1), b = clamp((sk - 0.65) / 0.1), bb = Math.sin(t * 16) * 4;
      ha(g, px - 80, py + 30 + bb, 0.7 + 0.3 * a, -0.25, 'HA'); if (b > 0) ha(g, px + pw * 0.5 + 20, py + fall - 50 - bb, 0.8 + 0.4 * b, 0.12, 'HA HA!'); }
    if (o.extras !== false) {                                              // waiting bench + extras
      const bx = CX - V(700, 350), r = K.bench(g, bx, GY, '#a8693e');
      WAIT.forEach((ch, i) => drawToon(g, { x: bx + (i ? 100 : -90), y: r.seat + 99, s: 0.95, pose: 'sit', front: true, ch, expr: i ? 'worried' : 'bored', shadow: false, t: t + i }));}
  });
  layer(g, cam, 1, g => { K.chair(g, doctorSeat.x, GY, '#5a6a7a', -1); });
  if (o.behind) layer(g, cam, 1, o.behind);
  const front = (g2 = g) => layer(g2, cam, 1, g => {
    const x0 = dx - dw / 2; K.box(g, x0, deskTop + 14, dw, dfy - deskTop - 14, '#a87a4a', 4); K.box(g, x0 + dw - 150, deskTop + 40, 120, 60, '#b98b5a', 4, OL * 0.6); K.box(g, x0 + dw - 112, deskTop + 64, 44, 12, '#5a3a26', 4, 2);
    K.ln(g, [[x0 + 30, deskTop + 120], [x0 + 140, deskTop + 150]], 3, alpha('#16141a', 0.35)); K.box(g, x0 - 16, deskTop, dw + 32, 22, '#c4935e', 6);   // scuff + top
    const ph_ = x0 + dw - 70; K.box(g, ph_ - 26, deskTop - 64, 52, 64, '#3a6ea5', 6, OL * 0.7); for (const [a, c] of [[-0.25, '#e8453c'], [0.05, '#16141a'], [0.3, '#3fb950']]) { g.save(); g.translate(ph_, deskTop - 60); g.rotate(a); K.box(g, -5, -46, 10, 50, c, 3, OL * 0.4); g.restore(); }   // pen holder
    const sx = x0 + V(150, 120), sy = deskTop - 6; g.strokeStyle = '#16141a'; g.lineWidth = 11; g.beginPath(); g.moveTo(sx - 70, sy); g.bezierCurveTo(sx - 70, sy - 40, sx + 20, sy - 40, sx + 30, sy - 4); g.moveTo(sx - 40, sy); g.quadraticCurveTo(sx - 10, sy - 26, sx + 10, sy); g.stroke();
    g.strokeStyle = '#3a3a44'; g.lineWidth = 6; g.stroke(); K.el(g, sx + 36, sy - 4, 15, 9, '#c9ced6', OL * 0.6); K.box(g, sx + 70, deskTop - 8, 70, 8, '#ffffff', 2, OL * 0.4);   // stethoscope + pad
  });
  front(g);
  layer(g, cam, 1, g => K.chair(g, patientSeat.x, patientSeat.y, '#e0a040', 1));
  return { GY, CX, deskTop, doctorSeat, patientSeat, front };
}
