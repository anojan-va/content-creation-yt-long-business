// library/sets/callCenter.js — helpline call centre: blue wall with logo, cubicle dividers, desk with a monitor; agents wear headsets.
// const { GY, CX, desk } = callCenter(g, t, cam, { behind: g => …, sign });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const callGround = () => E.H * V(0.86, 0.8);
export function callCenter(g, t, cam, o = {}) {
  const GY = callGround(), CX = E.W / 2;
  let desk;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#bfe0f2', floor: '#8a9aaa', trim: '#3a6ea5', stripe: '#9fcbe6' });
    K.box(g, CX - 230, GY - V(980, 1380), 460, 80, '#3a6ea5', 10); g.fillStyle = '#ffffff'; g.font = '900 40px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign || 'HELPLINE 24/7', CX, GY - V(940, 1340));
    for (const x of [-620, 620]) { K.box(g, CX + V(x, x * 0.7) - 160, GY - V(560, 760), 320, V(560, 760), '#7a8a9a', 8); K.box(g, CX + V(x, x * 0.7) - 70, GY - V(540, 730), 140, 90, '#2a2833', 6, OL * 0.6); }
    K.clock(g, CX + V(380, 300), GY - V(860, 1220), 46, t);
  });
  if (o.behind) layer(g, cam, 1, o.behind);
  layer(g, cam, 1.05, g => { desk = K.desk(g, CX, GY + V(60, 80), V(560, 480), '#c9c2b8'); K.computer(g, CX + V(170, 150), desk.top + 4, { screen: '#bfe4f6' }); });
  return { GY, CX, desk };
}
