// library/sets/dentalClinic.js — dental clinic: mint walls, window, smiling-tooth poster ('BRUSH 2X A DAY'), cabinet with tools,
// big blue reclined DENTIST CHAIR centre-left with a lit round overhead lamp on a ceiling arm, tray table with instruments.
// const { GY, CX, chair, front } = dentalClinic(g, t, cam, { chairX, lamp: true, sky: 'day' });
// patient: drawToon({ x: chair.x, y: chair.y, s: chair.s, pose: chair.pose, facing: 1, shadow: false }) (chair.pose = RECLINE, head to the
// left on the headrest, feet on the leg rest; head at chair.head = [x, y, r]); then front(g) for the near armrest.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const dentalGround = () => E.H * V(0.86, 0.8);
export const RECLINE = { head: [-76, -136], sh: [-58, -118], hip: [0, -72], eF: [-26, -92], hF: [6, -86], eB: [-38, -96], hB: [-6, -88], kF: [46, -86], fF: [92, -66], kB: [42, -84], fB: [88, -64] };
const BLUE = '#3a8fd6';
function tooth(g, x, y, s, t) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-60, -40); g.bezierCurveTo(-70, -100, -10, -100, 0, -76); g.bezierCurveTo(10, -100, 70, -100, 60, -40); g.bezierCurveTo(56, 10, 40, 30, 36, 80); g.quadraticCurveTo(30, 96, 20, 80); g.lineTo(8, 30); g.quadraticCurveTo(0, 20, -8, 30); g.lineTo(-20, 80); g.quadraticCurveTo(-30, 96, -36, 80); g.bezierCurveTo(-40, 30, -56, 10, -60, -40); g.closePath(); K.inkFill(g, '#ffffff', OL * 0.9);
  const b = (Math.sin(t * 2.2) > 0.96) ? 0.15 : 1; K.el(g, -22, -38, 8, 11 * b, '#16141a', 0); K.el(g, 22, -38, 8, 11 * b, '#16141a', 0); g.beginPath(); g.arc(0, -16, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.strokeStyle = '#16141a'; g.lineWidth = 5; g.stroke(); K.el(g, -36, -18, 9, 6, '#ff9aa8', 0); K.el(g, 36, -18, 9, 6, '#ff9aa8', 0);
  const k = (Math.sin(t * 3) + 1) / 2, r = 10 + k * 8; g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(58, -94 - r); g.lineTo(61, -97); g.lineTo(58 + r, -94); g.lineTo(61, -91); g.lineTo(58, -94 + r); g.lineTo(55, -91); g.lineTo(58 - r, -94); g.lineTo(55, -97); g.closePath(); g.fill(); g.restore(); }
export function dentalClinic(g, t, cam, o = {}) {
  const GY = dentalGround(), CX = E.W / 2, x = o.chairX ?? CX + V(-80, 40), y = GY - V(110, 120), s = 1.3, hip = [x, y - 136], th = -0.9;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#c9f0e2', floor: '#e6edf2', floorTiles: true, stripe: '#ffffff', trim: '#6cbfa6', ceiling: '#f4fbf8', ceilingY: GY - V(1100, 1480) });
    K.window_(g, CX - V(560, 470), GY - V(960, 1250), V(360, 300), V(340, 360), { sky: o.sky || 'day', view: 'city', blinds: true });
    const px = CX + V(420, 200), py = GY - V(1000, 1230); K.box(g, px, py, 280, 380, '#ffffff', 10, OL); K.box(g, px + 16, py + 16, 248, 260, '#bfe4f6', 6, OL * 0.6); tooth(g, px + 140, py + 150, 1.15, t);
    g.fillStyle = '#e8453c'; g.font = '900 34px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BRUSH', px + 140, py + 306); g.fillStyle = '#1d5fa0'; g.fillText('2X A DAY', px + 140, py + 346);
    const cx = CX + V(640, 400), cr = K.cabinet(g, cx, GY, 300, 330, '#ffffff', 3); g.fillStyle = '#7cc8ff'; g.fillRect(cx - 150, cr.top - 4, 300, 6);
    K.box(g, cx - 110, cr.top - 90, 60, 90, 'rgba(200,235,255,.8)', 8, OL * 0.6); for (const [dx, c] of [[-100, '#e8453c'], [-80, '#3fb950'], [-62, '#ffd23f']]) { K.ln(g, [[cx + dx, cr.top - 60], [cx + dx + 4, cr.top - 140]], 10); K.ln(g, [[cx + dx, cr.top - 60], [cx + dx + 4, cr.top - 140]], 5, c); K.box(g, cx + dx - 2, cr.top - 160, 12, 26, '#ffffff', 3, 3); }
    K.box(g, cx - 10, cr.top - 70, 120, 70, '#f2f4f7', 8, OL * 0.6); K.box(g, cx + 5, cr.top - 60, 90, 18, '#7cc8ff', 4, 3); K.el(g, cx + 50, cr.top - 26, 14, 10, '#e8453c', 3);
    K.clock(g, CX + V(300, 340), GY - V(640, 720), 46, t);
  });
  layer(g, cam, 1, g => {
    // overhead lamp on a ceiling arm (lit)
    const lx = hip[0] + 40, ly = hip[1] - V(330, 380), ax = CX + V(220, 130);
    if (o.lamp !== false) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,245,200,.22)'; g.beginPath(); g.moveTo(lx - 80, ly + 30); g.lineTo(lx + 80, ly + 30); g.lineTo(lx + 120, hip[1] - 60); g.lineTo(lx - 260, hip[1] - 60); g.closePath(); g.fill(); g.restore(); }
    K.ln(g, [[ax, -E.H], [ax, ly - 260], [lx + 30, ly - 120], [lx, ly - 30]], 26); K.ln(g, [[ax, -E.H], [ax, ly - 260], [lx + 30, ly - 120], [lx, ly - 30]], 14, '#dfe6ee'); K.el(g, ax, ly - 260, 20, 20, '#b9c2cc', OL * 0.6); K.el(g, lx + 30, ly - 120, 16, 16, '#b9c2cc', OL * 0.6);
    g.save(); g.translate(lx, ly); g.rotate(0.25); g.beginPath(); g.ellipse(0, 0, 120, 58, 0, Math.PI, 0); g.lineTo(120, 10); g.lineTo(-120, 10); g.closePath(); K.inkFill(g, '#f2f4f7'); K.el(g, 0, 14, 104, 26, o.lamp !== false ? '#fff3a8' : '#cfd6de', OL * 0.8); if (o.lamp !== false) K.el(g, 0, 14, 60, 12, '#ffffff', 0); g.restore();
    // tray table with instruments (swings over the legs)
    const tx = x + V(190, 170), ty = y - V(320, 330); K.ln(g, [[x + 20, y - 60], [x + 90, y - 60], [tx + 40, ty]], 22); K.ln(g, [[x + 20, y - 60], [x + 90, y - 60], [tx + 40, ty]], 12, '#b9c2cc');
    K.box(g, tx - 70, ty - 14, 180, 22, '#dfe6ee', 6, OL * 0.8); K.ln(g, [[tx - 50, ty - 22], [tx + 4, ty - 30]], 5); K.el(g, tx - 56, ty - 22, 10, 10, '#d8f4ff', 3); K.ln(g, [[tx + 14, ty - 22], [tx + 50, ty - 32]], 5); K.box(g, tx + 50, ty - 40, 44, 18, '#ffffff', 6, 4); K.ln(g, [[tx + 94, ty - 31], [tx + 106, ty - 31]], 4);
    // chair: pedestal, seat, leg rest, reclined back + headrest
    K.box(g, x - 120, GY - 34, 260, 34, '#5a5e6a', 12, OL * 0.8); K.box(g, x - 30, y - 110, 60, GY - y + 80, '#dfe6ee', 8, OL * 0.8);
    g.beginPath(); g.moveTo(x + 70, y - 132); g.lineTo(x + 230, y - 98); g.lineTo(x + 222, y - 58); g.lineTo(x + 60, y - 90); g.closePath(); K.inkFill(g, BLUE);
    K.box(g, x - 80, y - 132, 170, 52, BLUE, 18);
    g.save(); g.translate(hip[0], hip[1]); g.rotate(th); K.box(g, -112, -200, 64, 240, BLUE, 26); K.box(g, -100, -330, 22, 120, '#b9c2cc', 6, OL * 0.6); K.box(g, -150, -330, 66, 120, BLUE, 30); g.restore();
  });
  const front = (g2 = g) => layer(g2, cam, 1, g => { K.box(g, x - 14, y - 150, 24, 62, '#b9c2cc', 4, OL * 0.6); K.box(g, x - 70, y - 176, 130, 30, '#2a6fb0', 14, OL * 0.8); });
  const hd = [hip[0] - 186, hip[1] - 163];
  return { GY, CX, chair: { x, y, s, pose: RECLINE, facing: 1, head: [hd[0], hd[1], 96] }, front };
}
