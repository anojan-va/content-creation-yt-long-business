// library/sets/darkRoom.js — a home office in a POWER CUT: everything near-black except the glow of a phone screen.
// Draw people after the call, then call r.dark(g, [glowX, glowY], radius) to black out the room around the light source.
// const r = darkRoom(g, t, cam, {}); P.draw(g, …); r.dark(g, [x, y], 260);  phoneOnMonitor: true shows the taped phone.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const darkGround = () => E.H * V(0.86, 0.8);
export function darkRoom(g, t, cam, o = {}) {
  const GY = darkGround(), CX = E.W / 2, dx = o.deskX ?? CX + V(160, 140);
  let deskInfo;
  layer(g, cam, 0.85, g => { K.room(g, { fy: GY, wall: '#c9c2a8', floor: '#8a6a52', planks: true, trim: '#5a4030' }); K.window_(g, CX - V(560, 400), GY - V(860, 1200), 260, 300, { sky: 'night', curtains: '#5a6a8a' }); K.shelf(g, CX + V(380, 260), GY - V(760, 1060), 260, '#7a5236', 4); });
  layer(g, cam, 1.05, g => { deskInfo = K.desk(g, dx, GY + V(40, 60), V(520, 460), '#7a5236'); K.computer(g, dx + V(40, 30), deskInfo.top + 4, { screen: '#1a1c22' });
    if (o.phoneOnMonitor) { const px = dx + V(40, 30), py = deskInfo.top - 190; K.box(g, px - 22, py - 10, 44, 76, '#16141a', 6, OL * 0.6); K.box(g, px - 17, py - 4, 34, 60, '#bfe4ff', 4, 2); for (const s of [-1, 1]) { g.save(); g.translate(px + s * 26, py + 28); g.rotate(s * 0.5); K.box(g, -26, -8, 52, 16, 'rgba(230,220,180,.85)', 2, 2); g.restore(); } } });
  const dark = (g2 = g, at = [CX, GY - 400], r = 280) => layer(g2, cam, 1, g => {
    const gr = g.createRadialGradient(at[0], at[1], r * 0.15, at[0], at[1], r); gr.addColorStop(0, 'rgba(8,10,20,0)'); gr.addColorStop(1, 'rgba(8,10,20,.93)');
    g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
    g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(at[0], at[1], 0, at[0], at[1], r * 0.7); gl.addColorStop(0, 'rgba(160,210,255,.25)'); gl.addColorStop(1, 'rgba(160,210,255,0)'); g.fillStyle = gl; g.fillRect(at[0] - r, at[1] - r, r * 2, r * 2); g.restore();
  });
  return { GY, CX, desk: deskInfo, dark };
}
