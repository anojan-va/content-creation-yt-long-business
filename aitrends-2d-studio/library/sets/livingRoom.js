// library/sets/livingRoom.js — living room (cartoon): sofa, TV on a stand, window with curtains, lamp, plant, rug.
// const { GY, CX, sofa } = livingRoom(g, t, cam, { sky, wall, sofaColor, tvOn });
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
export const livingGround = () => E.H * V(0.84, 0.78);
export function livingRoom(g, t, cam, o = {}) {
  const GY = livingGround(), CX = E.W / 2;
  let sofa;
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: o.wall || '#f6dfb8', floor: '#c9915e', planks: true, trim: '#ffffff' });
    K.window_(g, CX - V(560, 330), GY - V(800, 1150), V(340, 300), V(380, 420), { sky: o.sky || 'day', view: 'city', curtains: '#e8706a' });
    K.frame(g, CX + V(80, 60), GY - V(800, 1180), V(260, 220), V(180, 160), '#bfe4f6', 'hills');
    K.shelf(g, CX + V(420, 250), GY - V(620, 880), V(300, 260), '#a8693e', 4);
    K.lamp(g, CX + V(620, 400), GY, V(420, 520), true);
  });
  layer(g, cam, 0.95, g => { K.rug(g, CX, GY, V(900, 800), '#d97a6a'); sofa = K.sofa(g, CX + V(40, 0), GY, V(720, 640), o.sofaColor || '#5a8fd0'); K.plant(g, CX - V(520, 410), GY, V(1, 0.9)); });
  return { GY, CX, sofa };
}
