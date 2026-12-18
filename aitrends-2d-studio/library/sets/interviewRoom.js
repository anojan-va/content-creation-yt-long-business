// library/sets/interviewRoom.js — modern corporate interview room: floor-to-ceiling GLASS WALL (frosted stripes, company logo) with a
// busy open-plan office behind it (desks, monitors, people silhouettes, plants, pendant lamps); a long white DESK seen from the side across
// the middle (open laptop, two water glasses, a folder) and two office chairs facing each other (candidate LEFT, interviewer RIGHT).
// const r = interviewRoom(g, t, cam, { behind: g => …, logo: 'NOVACORP', rug: '#5f7290' (optional rug), deskW });
// returns { GY, CX, deskTop, deskL, deskR, seatL: {x, y, s}, seatR: {x, y, s}, front(g) }
//   seatL / seatR: where seated people go: drawToon({ x, y, s, pose: 'sit', facing: 1 (L) / -1 (R), shadow: false }).
//   deskTop = y of the flat desk surface (from deskL to deskR) — e.g. the candidate's FEET ON THE DESK land at y = deskTop.
//   behind: drawn after the chairs, before the desk (the desk then hides their legs). Or draw people after the call and call front(g)
//   (redraws the desk over their legs); for feet-on-desk draw the candidate AFTER front(g).
import { E, V, layer, alpha, shade } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const interviewGround = () => E.H * V(0.86, 0.8);
const SIL = ['#8fa3bd', '#9cb0c6', '#a6b7cc', '#8798b2'];
function silhouette(g, x, fy, s, c, sit) { const h = sit ? 150 : 230; K.box(g, x - 34 * s, fy - h * s, 68 * s, (h - 40) * s, c, 26 * s, 0); K.el(g, x, fy - (h + 34) * s, 30 * s, 32 * s, c, 0); if (!sit) { g.fillStyle = c; g.fillRect(x - 24 * s, fy - 60 * s, 18 * s, 60 * s); g.fillRect(x + 6 * s, fy - 60 * s, 18 * s, 60 * s); } }
function officeChair(g, x, fy, f, c = '#2b3442') {
  g.save(); g.translate(x, fy); g.scale(f, 1);
  K.ln(g, [[-80, -14], [80, -14]], 14); K.ln(g, [[-80, -14], [80, -14]], 6, '#5a6272'); for (const wx of [-74, 0, 74]) K.el(g, wx, -8, 11, 11, '#16141a', 0);
  K.box(g, -9, -104, 18, 92, '#8a93a3', 4, OL * 0.6);                                   // gas lift
  g.beginPath(); g.moveTo(-58, -150); g.quadraticCurveTo(-110, -230, -84, -350); g.lineTo(-54, -350); g.quadraticCurveTo(-74, -240, -30, -150); g.closePath(); K.inkFill(g, c, OL * 0.8);   // curved backrest
  K.box(g, -76, -132, 150, 30, shade(c, 0.15), 14); g.restore();                         // seat cushion
}
export function interviewRoom(g, t, cam, o = {}) {
  const GY = interviewGround(), CX = E.W / 2, sx = V(420, 330), dw = o.deskW ?? V(700, 520), dL = CX - dw / 2, dR = CX + dw / 2, deskTop = GY - V(230, 225);
  const seatL = { x: CX - sx, y: GY, s: 1.3 }, seatR = { x: CX + sx, y: GY, s: 1.3 }, top = GY - V(1080, 1400);
  layer(g, cam, 0.55, g => {                                                              // open-plan office behind the glass
    const fy = GY - V(240, 320);
    g.fillStyle = '#eef3f7'; g.fillRect(-E.W, -E.H, E.W * 3, fy + E.H); g.fillStyle = '#c7d3dd'; g.fillRect(-E.W, fy, E.W * 3, E.H * 2);
    for (let x = -E.W + 100; x < E.W * 2; x += 520) { K.box(g, x, top + 80, 360, V(560, 760), '#cfe9f7', 4, OL * 0.6); K.ln(g, [[x + 180, top + 80], [x + 180, top + 80 + V(560, 760)]], 4, '#ffffff'); }   // far windows
    for (let x = -E.W + 160, i = 0; x < E.W * 2; x += 300, i++) { K.ln(g, [[x, -E.H], [x, top + 30]], 3, '#9aa6b2'); K.box(g, x - 46, top + 30, 92, 30, '#ffd23f', 14, OL * 0.6); }   // pendant lamps
    for (let i = -4; i < 9; i++) { const x = CX + i * V(330, 270), sit = i % 3 !== 1, c = SIL[(i + 8) % 4];
      silhouette(g, x - 40, fy - 4, 0.9, c, sit);
      K.box(g, x - 140, fy - 150, 230, 20, '#ffffff', 4, OL * 0.6); for (const lx of [x - 130, x + 70]) g.fillRect(lx, fy - 130, 10, 130);
      K.box(g, x - 10, fy - 230, 90, 64, '#33394a', 6, OL * 0.6); K.box(g, x, fy - 222, 70, 48, i % 2 ? '#9fe0ff' : '#c6f0d8', 3, 0); K.ln(g, [[x + 35, fy - 166], [x + 35, fy - 150]], 8, '#33394a');
      if ((i + 8) % 3 === 0) K.plant(g, x + 150, fy, 0.65); }
    g.fillStyle = alpha('#ffffff', 0.28); g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);       // seen through glass: soften
  });
  layer(g, cam, 0.85, g => {                                                              // glass wall, frosted stripes, logo
    g.fillStyle = '#f6f7f9'; g.fillRect(-E.W, -E.H, E.W * 3, top + E.H); K.ln(g, [[-E.W, top], [E.W * 2, top]], OL);   // ceiling
    for (let x = -E.W + 60; x < E.W * 2; x += 360) K.box(g, x, top - 70, 220, 22, '#fffbe6', 8, OL * 0.5);
    g.fillStyle = alpha('#bfe6ff', 0.16); g.fillRect(-E.W, top, E.W * 3, GY - top);
    for (const [y, h] of [[GY - V(560, 640), V(56, 64)], [GY - V(470, 550), 16]]) { g.fillStyle = alpha('#ffffff', 0.72); g.fillRect(-E.W, y, E.W * 3, h); for (let x = -E.W; x < E.W * 2; x += 30) K.el(g, x, y + h / 2, 3, 3, alpha('#cfd8e2', 0.9), 0); }
    g.strokeStyle = alpha('#ffffff', 0.55); g.lineWidth = 14; for (let x = -E.W; x < E.W * 2; x += 360) { g.beginPath(); g.moveTo(x + 40, top + 40); g.lineTo(x + 140, top + 260); g.stroke(); }   // glare
    for (let x = CX - V(1800, 1620); x < E.W * 2; x += V(600, 540)) { K.box(g, x - 12, top, 24, GY - top, '#5a6474', 2, OL * 0.6); }   // mullions
    const lx = CX + V(240, 150), ly = top + V(220, 240), name = o.logo || 'NOVACORP';            // logo on glass
    g.save(); g.translate(lx, ly); g.beginPath(); g.moveTo(0, -46); g.lineTo(40, 0); g.lineTo(0, 46); g.lineTo(-40, 0); g.closePath(); K.inkFill(g, '#ff7a3a', OL * 0.7); K.el(g, 0, 0, 14, 14, '#ffffff', OL * 0.5);
    g.fillStyle = '#2a3346'; g.font = '900 46px Nunito'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(name, 56, 2); g.restore();
    g.fillStyle = '#8e99a6'; g.fillRect(-E.W, GY, E.W * 3, E.H * 2); g.strokeStyle = alpha('#16141a', 0.12); g.lineWidth = 3;   // carpet tiles
    for (let x = -E.W; x < E.W * 2; x += 180) { g.beginPath(); g.moveTo(x, GY); g.lineTo(x + (x - CX) * 0.7, E.H * 1.6); g.stroke(); } for (let y = GY + 70, k = 1; y < E.H * 1.6; y += 70 + k * 22, k++) { g.beginPath(); g.moveTo(-E.W, y); g.lineTo(E.W * 2, y); g.stroke(); }
    if (o.rug) { K.box(g, CX - V(560, 440), GY + V(40, 50), V(1120, 880), V(150, 170), o.rug, 18, OL * 0.8); K.box(g, CX - V(530, 410), GY + V(58, 68), V(1060, 820), V(114, 134), null, 12, 3); }
    g.fillStyle = '#c9ced6'; g.fillRect(-E.W, GY - 22, E.W * 3, 22); K.ln(g, [[-E.W, GY - 22], [E.W * 2, GY - 22]], OL * 0.8); K.ln(g, [[-E.W, GY], [E.W * 2, GY]], OL);
    K.plant(g, CX - V(780, 470), GY, 1.05);
  });
  layer(g, cam, 1, g => { officeChair(g, seatL.x, GY, 1, '#2b3442'); officeChair(g, seatR.x, GY, -1, '#2b3442'); });
  if (o.behind) layer(g, cam, 1, o.behind);
  const front = (g2 = g) => layer(g2, cam, 1, g => {
    g.fillStyle = alpha('#eef6fb', 0.55); g.fillRect(dL + 30, deskTop + 24, dw - 60, V(110, 120)); g.strokeStyle = alpha('#16141a', 0.35); g.lineWidth = 3; g.strokeRect(dL + 30, deskTop + 24, dw - 60, V(110, 120));   // frosted modesty panel
    for (const x of [dL + 40, dR - 40]) { g.beginPath(); g.moveTo(x - 28, deskTop + 20); g.lineTo(x + 28, deskTop + 20); g.lineTo(x + 14, GY); g.lineTo(x - 14, GY); g.closePath(); K.inkFill(g, '#c9ced6', OL * 0.8); K.box(g, x - 40, GY - 12, 80, 14, '#8a93a3', 6, OL * 0.6); }
    K.box(g, dL, deskTop, dw, 26, '#ffffff', 10); K.ln(g, [[dL + 14, deskTop + 18], [dR - 14, deskTop + 18]], 4, '#d6dde6');
    const fx = CX - V(40, 30); K.box(g, fx - 80, deskTop - 12, 160, 14, '#3a8ad6', 4, OL * 0.6); K.box(g, fx - 64, deskTop - 18, 120, 8, '#ffffff', 2, OL * 0.4);   // folder + paper
    const lp = dR - V(230, 190); K.box(g, lp, deskTop - 12, V(150, 130), 14, '#c9ced6', 4, OL * 0.6);                      // laptop base (hinge at lp)
    g.save(); g.translate(lp + 8, deskTop - 8); g.rotate(-1.35); K.box(g, 0, -8, V(150, 130), 16, '#c9ced6', 5, OL * 0.6); K.box(g, 10, 6, V(130, 110), 6, '#8fe0ff', 2, 0); g.restore();
    g.save(); g.globalAlpha = 0.18; g.fillStyle = '#8fe0ff'; g.beginPath(); g.moveTo(lp + 20, deskTop - 150); g.lineTo(lp + 180, deskTop - 190); g.lineTo(lp + 180, deskTop - 14); g.lineTo(lp + 20, deskTop - 14); g.fill(); g.restore();   // screen glow
    for (const gx of [dL + V(110, 80), dR - V(60, 44)]) { g.beginPath(); g.moveTo(gx - 22, deskTop - 76); g.lineTo(gx + 22, deskTop - 76); g.lineTo(gx + 17, deskTop); g.lineTo(gx - 17, deskTop); g.closePath(); K.inkFill(g, 'rgba(220,240,255,.75)', OL * 0.6);
      g.fillStyle = 'rgba(110,190,245,.7)'; g.fillRect(gx - 18, deskTop - 46, 36, 42); K.ln(g, [[gx - 13, deskTop - 66], [gx - 11, deskTop - 14]], 4, 'rgba(255,255,255,.85)'); }
  });
  front(g);
  return { GY, CX, deskTop, deskL: dL, deskR: dR, seatL, seatR, front };
}
