// library/sets/gymFloor.js — gym workout floor (teal / dark grey, unlike red gymReception): 'FIT ZONE' wall logo, mirror wall, dumbbell rack,
// kettlebells, bench press, rubber floor; back EXIT door on the left (green sign), ENTRANCE double door on the right, one TREADMILL centre-front.
// const { GY, CX, tmX, tmTop, tmFront, doorX, exitX } = gymFloor(g, t, cam, { doorOpen: 0..1, exitOpen: 0..1, speed: 6, tmX, treadmill: false, logo: 'FIT ZONE' });
// runner: drawToon at (tmX, tmTop) inside layer(cam, 1), then tmFront(g) (near handrail + console). doorX / exitX = doorway centres (stand at GY).
// treadmill(g, x, fy, t, speed, part = 'all' | 'back' | 'front') — belt runs with speed, console shows speed; speed > 10 flashes 'MAX' in red. Deck top = fy - 62.
import { E, V, layer, shade } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const gymFloorGround = () => E.H * V(0.86, 0.8);
const TEAL = '#1fb5a8', DARK = '#2e3238', METAL = '#8a929e';
export function treadmill(g, x, fy, t, speed = 6, part = 'all') {
  const L = 420, top = fy - 62, cx = x + L / 2 - 30;
  if (part !== 'front') {
    K.ln(g, [[cx - 20, top], [cx + 30, top - 330]], OL * 2.6); K.ln(g, [[cx - 20, top], [cx + 30, top - 330]], OL * 1.2, METAL);               // far upright
    K.ln(g, [[cx + 20, top - 300], [x - 60, top - 280]], OL * 2); K.ln(g, [[cx + 20, top - 300], [x - 60, top - 280]], OL * 0.8, METAL);           // far handrail
    K.box(g, x - L / 2 - 20, top + 6, L + 60, 56, '#23262e', 16, OL); K.box(g, x - L / 2, top - 8, L + 10, 30, '#3a3e4a', 12, OL * 0.8);      // base + deck
    g.save(); g.beginPath(); g.rect(x - L / 2 + 14, top - 4, L - 20, 20); g.clip(); g.fillStyle = '#16141a'; g.fillRect(x - L / 2, top - 6, L, 24); g.strokeStyle = '#4a4f5c'; g.lineWidth = 5;
    const off = ((t * speed * 55) % 40 + 40) % 40; for (let xx = x - L / 2 - 40 + 40 - off; xx < x + L / 2 + 40; xx += 40) { g.beginPath(); g.moveTo(xx, top - 4); g.lineTo(xx - 6, top + 16); g.stroke(); } g.restore();
    for (const s of [-1, 1]) K.el(g, x + s * (L / 2 - 4), top + 6, 16, 16, METAL, OL * 0.6);
    K.box(g, x - L / 2 + 10, fy - 10, 60, 14, '#16141a', 4, 0); K.box(g, x + L / 2 - 40, fy - 10, 60, 14, '#16141a', 4, 0);
  }
  if (part !== 'back') {
    K.ln(g, [[cx + 10, top + 10], [cx + 60, top - 340]], OL * 3); K.ln(g, [[cx + 10, top + 10], [cx + 60, top - 340]], OL * 1.4, '#b9c2cc');      // near upright
    K.ln(g, [[cx + 50, top - 290], [x - 40, top - 270]], OL * 2.4); K.ln(g, [[cx + 50, top - 290], [x - 40, top - 270]], OL, '#b9c2cc');         // near handrail
    g.save(); g.translate(cx + 66, top - 370); g.rotate(-0.25); K.box(g, -80, -50, 160, 92, '#23262e', 14, OL); K.box(g, -64, -38, 128, 56, '#0e2a26', 6, OL * 0.5);
    const max = speed > 10, fl = Math.floor(t * 5) % 2 === 0; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (max && fl) { g.fillStyle = '#ff3b30'; g.fillRect(-60, -34, 120, 48); g.fillStyle = '#ffffff'; g.font = '900 38px Nunito'; g.fillText('MAX', 0, -9); }
    else { g.fillStyle = max ? '#ff5a4a' : '#5ff28a'; g.font = '900 36px Nunito'; g.fillText((+speed).toFixed(1), 0, -10); }
    for (let k = 0; k < 4; k++) K.el(g, -45 + k * 30, 32, 7, 7, ['#e8453c', '#ffd23f', TEAL, '#ffffff'][k], 2.5); g.restore();
  }
  return { top };
}
export function gymFloor(g, t, cam, o = {}) {
  const GY = gymFloorGround(), CX = E.W / 2, dk = o.doorOpen ?? 0, ek = o.exitOpen ?? 0, tmX = o.tmX ?? CX - V(60, 80), tfy = GY + V(40, 60);
  const exitX = CX - V(720, 380), doorX = CX + V(700, 360), dh = V(560, 660), dw = V(150, 125), ew = V(170, 160);
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: DARK, floor: '#26282d', trim: '#16141a', ceiling: '#1d2024', ceilingY: GY - V(1000, 1420) });
    g.fillStyle = TEAL; g.fillRect(-E.W, GY - V(330, 380), E.W * 3, 40); K.ln(g, [[-E.W, GY - V(330, 380)], [E.W * 2, GY - V(330, 380)]], OL * 0.6); K.ln(g, [[-E.W, GY - V(290, 340)], [E.W * 2, GY - V(290, 340)]], OL * 0.6);
    for (let x = -E.W + 80; x < E.W * 2; x += V(420, 360)) { K.box(g, x - 90, GY - V(990, 1410), 180, 26, '#fffbe6', 8, OL * 0.6); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,250,220,.05)'; g.beginPath(); g.moveTo(x - 80, GY - V(965, 1385)); g.lineTo(x + 80, GY - V(965, 1385)); g.lineTo(x + 240, GY - V(450, 700)); g.lineTo(x - 240, GY - V(450, 700)); g.closePath(); g.fill(); g.restore(); }
    // logo: dumbbell icon + FIT ZONE
    const ly = GY - V(860, 1150), lw = V(720, 560); K.box(g, CX - lw / 2, ly - 70, lw, 140, '#16141a', 18, OL); K.box(g, CX - lw / 2 + 10, ly - 60, lw - 20, 120, null, 12, 4); g.strokeStyle = TEAL; g.lineWidth = 4; g.stroke();
    g.fillStyle = TEAL; g.font = `900 ${V(84, 74)}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.logo || 'FIT ZONE', CX + 40, ly + 4);
    const ix = CX - lw / 2 + 62; K.ln(g, [[ix - 30, ly], [ix + 30, ly]], 10, '#ffffff'); for (const s of [-1, 1]) K.box(g, ix + s * 30 - 9, ly - 26, 18, 52, '#ffffff', 4, 0);
    // mirror wall
    const mx = CX - V(560, 250), mw = V(1120, 500), my = GY - V(720, 960), mh = V(420, 600); K.box(g, mx - 12, my - 12, mw + 24, mh + 24, '#b9c2cc', 6, OL); const mg = g.createLinearGradient(mx, my, mx + mw, my + mh); mg.addColorStop(0, '#cfe7ec'); mg.addColorStop(1, '#9fc4cc'); K.box(g, mx, my, mw, mh, mg, 2, OL * 0.6);
    g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; for (const k of [0.15, 0.5, 0.82]) { g.beginPath(); g.moveTo(mx + k * mw, my); g.lineTo(mx + k * mw + 60, my); g.lineTo(mx + k * mw - 80, my + mh); g.lineTo(mx + k * mw - 140, my + mh); g.closePath(); g.fill(); } g.restore();
    for (let k = 1; k < 3; k++) K.ln(g, [[mx + k * mw / 3, my], [mx + k * mw / 3, my + mh]], 3, 'rgba(22,20,26,.35)');
    // EXIT door (left) — hinge on the left, swings into the corridor
    K.box(g, exitX - ew / 2 - 14, GY - dh - 14, ew + 28, dh + 14, '#5a5e6a', 4, OL); K.box(g, exitX - ew / 2, GY - dh, ew, dh, '#0f3a2a', 2, OL * 0.6); g.save(); g.globalAlpha = 0.6 * ek; g.fillStyle = '#7dffb0'; g.fillRect(exitX - ew / 2, GY - dh, ew, dh); g.restore();
    { const pw = ew * Math.cos(ek * 1.25); K.box(g, exitX - ew / 2, GY - dh + ek * 10, Math.max(pw, 8), dh - ek * 20, '#7a8290', 3, OL * 0.8); if (pw > 40) { K.box(g, exitX - ew / 2 + pw * 0.15, GY - dh * 0.52, pw * 0.7, 20, '#b9c2cc', 6, OL * 0.6); K.box(g, exitX - ew / 2 + pw * 0.2, GY - dh + 50, pw * 0.6, dh * 0.22, '#a9d8f2', 3, OL * 0.5); } }
    K.box(g, exitX - 80, GY - dh - 100, 160, 64, '#1f9d55', 8, OL * 0.8); g.fillStyle = '#ffffff'; g.font = '900 40px Nunito'; g.fillText('EXIT', exitX + 10, GY - dh - 66); g.beginPath(); g.moveTo(exitX - 64, GY - dh - 68); g.lineTo(exitX - 46, GY - dh - 84); g.lineTo(exitX - 46, GY - dh - 52); g.closePath(); g.fill();
    // ENTRANCE double door (right) — bursts open with a shake
    const wob = Math.sin(t * 46) * 7 * Math.sin(Math.PI * Math.min(1, dk)), dx0 = doorX - dw;
    K.box(g, dx0 - 16, GY - dh - 16, dw * 2 + 32, dh + 16, '#5a5e6a', 4, OL); const og = g.createLinearGradient(0, GY - dh, 0, GY); og.addColorStop(0, '#fff6d0'); og.addColorStop(1, '#ffe08a'); K.box(g, dx0, GY - dh, dw * 2, dh, og, 2, OL * 0.6);
    g.fillStyle = '#9fd2f0'; g.fillRect(dx0, GY - dh, dw * 2, dh * 0.5); g.fillStyle = '#7cc56b'; g.fillRect(dx0, GY - dh * 0.5, dw * 2, dh * 0.5); g.fillStyle = '#cfcfd6'; g.fillRect(dx0, GY - dh * 0.18, dw * 2, dh * 0.18); K.box(g, dx0, GY - dh, dw * 2, dh, null, 2, OL * 0.6);
    if (dk > 0.05) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,240,190,${0.18 * dk})`; g.beginPath(); g.moveTo(dx0, GY); g.lineTo(dx0 + dw * 2, GY); g.lineTo(dx0 + dw * 2 + 160, GY + 300); g.lineTo(dx0 - 260, GY + 300); g.closePath(); g.fill(); g.restore(); }
    for (const s of [-1, 1]) { const pw = dw * Math.cos(Math.min(1, dk) * 1.35), hx = s < 0 ? dx0 : dx0 + dw * 2, x0 = s < 0 ? hx : hx - pw, sk = s * dk * 18; // panel swings toward the camera
      if (pw > 4) { g.save(); g.translate(wob * s, 0); g.beginPath(); g.moveTo(x0, GY - dh - (s < 0 ? 0 : sk)); g.lineTo(x0 + pw, GY - dh + (s < 0 ? sk : 0)); g.lineTo(x0 + pw, GY + (s < 0 ? -sk * 0.3 + dk * 14 : 0)); g.lineTo(x0, GY + (s > 0 ? sk * 0.3 + dk * 14 : 0)); g.closePath(); K.inkFill(g, TEAL, OL * 0.8);
        if (pw > 30) { K.box(g, x0 + pw * 0.15, GY - dh + 60, pw * 0.7, dh * 0.42, 'rgba(200,235,245,.9)', 3, OL * 0.5); K.box(g, x0 + (s < 0 ? pw - 26 : 12), GY - dh * 0.5, 14, 90, '#d9dee6', 6, OL * 0.5); } g.restore(); } }
    if (dk > 0.2) { g.strokeStyle = '#ffd23f'; g.lineWidth = 7; for (let k = 0; k < 6; k++) { const a = -Math.PI * 0.95 + k * 0.38, r0 = dh * 0.62, r1 = r0 + 40 + 30 * dk; g.beginPath(); g.moveTo(doorX + Math.cos(a) * r0 * 0.55, GY - dh * 0.5 + Math.sin(a) * r0); g.lineTo(doorX + Math.cos(a) * r1 * 0.55, GY - dh * 0.5 + Math.sin(a) * r1); g.stroke(); } }
    K.box(g, doorX - 110, GY - dh - 76, 220, 46, '#16141a', 8, OL * 0.6); g.fillStyle = TEAL; g.font = '900 28px Nunito'; g.fillText('ENTRANCE', doorX, GY - dh - 52);
    // dumbbell rack + kettlebells (right of centre), bench press (left of centre)
    const rx = CX + V(330, 140); for (const yy of [GY - 210, GY - 120]) { K.box(g, rx - 150, yy, 300, 16, '#3a3e4a', 4, OL * 0.6); for (let k = 0; k < 5; k++) { const x = rx - 120 + k * 60, r = 16 + k * 2; K.ln(g, [[x - 22, yy - r], [x + 22, yy - r]], 8); for (const s of [-1, 1]) K.box(g, x + s * 20 - 8, yy - r * 2, 16, r * 2, '#16141a', 5, 0); for (const s of [-1, 1]) K.ln(g, [[x + s * 20, yy - r * 1.7], [x + s * 20, yy - r * 0.4]], 3, TEAL); } }
    for (const lx of [rx - 140, rx + 140]) K.box(g, lx - 9, GY - 220, 18, 220, METAL, 4, OL * 0.6);
    for (let k = 0; k < 4; k++) { const x = rx - 120 + k * 75, s = 0.8 + k * 0.12; K.el(g, x, GY - 24 * s, 26 * s, 24 * s, ['#e8453c', TEAL, '#ffd23f', '#16141a'][k], OL * 0.7); g.beginPath(); g.arc(x, GY - 50 * s, 15 * s, Math.PI, 0); g.strokeStyle = '#16141a'; g.lineWidth = 9 * s + 6; g.stroke(); g.strokeStyle = '#3a3e4a'; g.lineWidth = 9 * s; g.stroke(); }
    const bx = CX - V(330, 170); K.box(g, bx - 150, GY - 120, 300, 30, '#16141a', 10, OL * 0.6); K.box(g, bx - 140, GY - 130, 280, 26, TEAL, 10, OL * 0.6); for (const s of [-1, 1]) K.box(g, bx + s * 110 - 10, GY - 100, 20, 100, METAL, 3, OL * 0.6);
    for (const s of [-1, 1]) K.ln(g, [[bx + 120 + s * 60, GY - 10], [bx + 120 + s * 30, GY - 330]], OL * 1.8, '#5a5e6a'); K.ln(g, [[bx - 60, GY - 300], [bx + 300, GY - 300]], 10); for (const xx of [bx - 30, bx + 270]) { K.box(g, xx - 14, GY - 360, 28, 120, '#16141a', 6, OL * 0.5); K.el(g, xx, GY - 300, 5, 22, TEAL, 0); }
  });
  layer(g, cam, 1, g => { g.save(); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 90; i++) g.fillRect(-E.W + ((i * 211) % (E.W * 3)), GY + 20 + ((i * 97) % V(300, 420)), 6, 4); g.restore();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; for (let x = -E.W; x < E.W * 2; x += 240) { g.beginPath(); g.moveTo(x, GY + 4); g.lineTo(x + (x - CX) * 0.5, E.H * 1.5); g.stroke(); } for (const y of [GY + 120, GY + 300]) { g.beginPath(); g.moveTo(-E.W, y); g.lineTo(E.W * 2, y); g.stroke(); }
    if (o.treadmill !== false) treadmill(g, tmX, tfy, t, o.speed ?? 6, 'back'); });
  const tmFront = (g2 = g) => { if (o.treadmill !== false) layer(g2, cam, 1, g => treadmill(g, tmX, tfy, t, o.speed ?? 6, 'front')); };
  return { GY, CX, tmX, tmTop: tfy - 62, tmFront, doorX, exitX };
}
