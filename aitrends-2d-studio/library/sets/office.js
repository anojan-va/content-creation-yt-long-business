// library/sets/office.js — office (cartoon): desk with computer, window with city, plant, shelf, door with sign.
// const { GY, CX, desk } = office(g, t, cam, { sign: 'BOSS', sky, wall, deskX, computerDX, computer: false, behind: g => … });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const officeGround = () => E.H * V(0.86, 0.8);
export function office(g, t, cam, o = {}) {
  const GY = officeGround(), CX = E.W / 2;
  let deskInfo;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: o.wall || '#dfe8e6', floor: '#8a9aaa', trim: '#5a6a7a' });
    K.window_(g, CX - V(300, 260), GY - V(900, 1260), V(620, 480), V(380, 420), { sky: o.sky || 'day', view: 'city', blinds: 0.25 });
    K.door(g, CX + V(520, 330), GY, 190, 420, '#a8693e', { sign: o.sign });
    K.shelf(g, CX - V(700, 450), GY - V(560, 800), 260, '#a8693e', 4);
    K.plant(g, CX - V(660, 430), GY, 1);
  });
  if (o.behind) layer(g, cam, 1, o.behind);          // people behind the desk (drawn before it)
  layer(g, cam, 1.05, g => { deskInfo = K.desk(g, o.deskX ?? CX, GY + V(60, 80), V(560, 480), '#a8693e'); if (o.computer !== false) K.computer(g, (o.deskX ?? CX) + (o.computerDX ?? -80), deskInfo.top + 4); });
  return { GY, CX, desk: deskInfo };
}
