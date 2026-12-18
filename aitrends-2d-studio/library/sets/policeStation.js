// library/sets/policeStation.js — police station: blue wall with badge sign, wanted posters, a desk, a cell with bars at the side.
// const { GY, CX, desk } = policeStation(g, t, cam, { behind: g => …, fan: true (spinning ceiling fan), wall, deskX });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const policeGround = () => E.H * V(0.86, 0.8);
export function policeStation(g, t, cam, o = {}) {
  const GY = policeGround(), CX = E.W / 2;
  let desk;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: o.wall || '#b8c8e0', floor: '#8a96a8', floorTiles: true, stripe: '#9ab0d0', trim: '#2f4a8a' });
    K.box(g, CX - 200, GY - V(980, 1380), 400, 80, '#2f4a8a', 8); g.fillStyle = '#ffd23f'; g.font = '900 42px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', CX, GY - V(940, 1340));
    for (const x of [-160, 40]) { K.box(g, CX + x, GY - V(820, 1160), 140, 180, '#f4ead0', 3, OL * 0.6); g.fillStyle = '#16141a'; g.font = '900 22px Nunito'; g.fillText('WANTED', CX + x + 70, GY - V(795, 1135)); g.beginPath(); g.arc(CX + x + 70, GY - V(730, 1070), 30, 0, 7); K.inkFill(g, '#ffffff', 3); }
    if (o.fan) { const fx = CX - V(300, 230), fy = GY - V(1060, 1420); K.ln(g, [[fx, fy - 200], [fx, fy]], OL * 1.4, '#3a3e4a'); for (let k = 0; k < 3; k++) { const a = t * 7 + k * 2.09, c = Math.cos(a); g.beginPath(); g.ellipse(fx + c * 110, fy + 4, Math.abs(c) * 110 + 8, 16, 0, 0, 7); K.inkFill(g, '#a8693e', OL * 0.6); } K.el(g, fx, fy, 30, 20, '#5a5e6a', OL * 0.7); }
    const cx0 = CX + V(520, 300); K.box(g, cx0, GY - V(700, 960), 420, V(700, 960), '#6a7488', 4); for (let k = 0; k < 7; k++) K.ln(g, [[cx0 + 30 + k * 60, GY - V(700, 960)], [cx0 + 30 + k * 60, GY]], 10, '#3a3e4a');
  });
  if (o.behind) layer(g, cam, 1, o.behind);
  layer(g, cam, 1.05, g => { desk = K.desk(g, o.deskX ?? CX - V(120, 80), GY + V(40, 60), V(560, 480), '#5a6a8a'); K.computer(g, (o.deskX ?? CX - V(120, 80)) - 140, desk.top + 4); });
  return { GY, CX, desk };
}
