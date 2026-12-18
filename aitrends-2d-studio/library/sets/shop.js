// library/sets/shop.js — small shop / supermarket: shelves of colourful goods, a checkout counter with a till.
// const { GY, CX, counterTop, front } = shop(g, t, cam, { sign }); shopkeeper behind, then front(g) for the counter.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const shopGround = () => E.H * V(0.86, 0.8);
export function shop(g, t, cam, o = {}) {
  const GY = shopGround(), CX = E.W / 2, cols = ['#e8453c', '#3a6ea5', '#ffd23f', '#3fb950', '#8a5ad6', '#ff8a1e'];
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#f6ecd8', floor: '#d9cbb0', floorTiles: true, trim: '#a8693e' });
    for (const sx of [-1, 1]) { const x0 = CX + sx * V(460, 300) - 200; K.box(g, x0, GY - V(860, 1180), 400, V(860, 1180), '#c98a5a', 6); for (let r = 0; r < 4; r++) { const y = GY - V(820, 1120) + r * V(200, 270); K.box(g, x0 + 10, y + V(150, 210), 380, 16, '#8a5a36', 3, OL * 0.5); for (let k = 0; k < 6; k++) K.box(g, x0 + 22 + k * 60, y + V(150, 210) - 60 - (k % 2) * 20, 44, 60 + (k % 2) * 20, cols[(r + k) % 6], 4, OL * 0.5); } }
    K.box(g, CX - 180, GY - V(980, 1380), 360, 70, '#3fb950', 8); g.fillStyle = '#fff'; g.font = '900 40px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign || 'MINI MART', CX, GY - V(945, 1345));
  });
  const front = (g2 = g) => layer(g2, cam, 1.05, g => { K.counterBar(g, CX, GY + V(130, 150), V(900, 760), '#3a6ea5'); const top = GY + V(130, 150) - 320; K.box(g, CX + 120, top - 90, 150, 90, '#2a2833', 8, OL * 0.6); K.box(g, CX + 135, top - 80, 120, 40, '#7cf0a0', 3, OL * 0.4); });
  return { GY, CX, counterTop: GY + V(130, 150) - 320, front };
}
