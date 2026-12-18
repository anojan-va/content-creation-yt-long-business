// library/sets/hotelRoom.js — hotel room: big bed, bedside table with a phone and lamp, framed art, curtains.
// const { GY, CX, bed, front, phoneAt } = hotelRoom(g, t, cam, { sky, ringing }); phoneAt = [x, y] of the desk phone
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const hotelGround = () => E.H * V(0.86, 0.8);
export function hotelRoom(g, t, cam, o = {}) {
  const GY = hotelGround(), CX = E.W / 2, bx = o.bedX ?? CX + V(40, 60), bw = V(700, 640);
  let bedInfo, phoneAt;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#e9dcc8', floor: '#8a6a52', stripe: '#d8c6ac', trim: '#5a4030' });
    K.window_(g, CX + V(380, 250), GY - V(880, 1240), V(300, 240), V(380, 420), { sky: o.sky || 'day', view: 'city', curtains: '#b8433a' });
    K.frame(g, CX - V(160, 140), GY - V(820, 1160), V(300, 260), V(180, 160), '#bfe4f6', 'hills');
    const nx = bx - bw / 2 - 130; const c = K.cabinet(g, nx, GY, 170, 210, '#a8693e', 1); K.lamp(g, nx + 40, c.top, 70, true);
    phoneAt = [nx - 40, c.top]; K.box(g, nx - 80, c.top - 40, 80, 40, '#2a2833', 8, OL * 0.6); K.box(g, nx - 86, c.top - 58, 92, 22, '#2a2833', 10, OL * 0.6);
    if (o.ringing) K.ringing(g, nx - 40, c.top - 60, t, 1);
  });
  layer(g, cam, 1, g => { bedInfo = K.bed(g, bx, GY, bw, { wood: '#5a4030', sheet: '#ffffff', pillow: '#ffffff' }); });
  const front = (g2 = g) => layer(g2, cam, 1, g => K.bedFront(g, bx, GY, bw, { blanket: o.blanket || '#f2efe6', from: 0.3 }));
  return { GY, CX, bed: { ...bedInfo, x: bx, w: bw }, front, phoneAt };
}
