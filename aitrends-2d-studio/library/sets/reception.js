// library/sets/reception.js — hotel reception: long front desk (hides the lower body), key rack, shelves, desk phone, bell.
// const { GY, CX, deskTop, front } = reception(g, t, cam, { sign: 'HOTEL' }); draw the receptionist standing behind, then front(g)
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const receptionGround = () => E.H * V(0.86, 0.8);
export function reception(g, t, cam, o = {}) {
  const GY = receptionGround(), CX = E.W / 2, top = GY - V(330, 380);
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#e8d2b0', floor: '#b98a62', planks: true, trim: '#7a5236' });
    for (const dx of [-1, 1]) K.shelf(g, CX + dx * V(420, 300) - 150, GY - V(760, 1060), 300, '#7a5236', 5);
    K.box(g, CX - 160, GY - V(900, 1260), 320, 70, '#7a5236', 10); g.fillStyle = '#ffe9b8'; g.font = '900 40px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign || 'RECEPTION', CX, GY - V(865, 1225));
    for (let i = 0; i < 8; i++) { K.box(g, CX - 200 + (i % 4) * 100, GY - V(700, 980) + Math.floor(i / 4) * 90, 70, 60, '#a8693e', 4, OL * 0.5); K.ln(g, [[CX - 165 + (i % 4) * 100, GY - V(690, 970) + Math.floor(i / 4) * 90], [CX - 165 + (i % 4) * 100, GY - V(660, 940) + Math.floor(i / 4) * 90]], 3, '#ffd23f'); }
  });
  const front = (g2 = g) => layer(g2, cam, 1.05, g => {
    K.counterBar(g, CX, GY + V(130, 150), V(1300, 1000), '#a8693e');
    const dt = GY + V(130, 150) - 320; K.box(g, CX + V(300, 230), dt - 44, 90, 44, '#2a2833', 8, OL * 0.6); K.el(g, CX - V(300, 230), dt - 10, 30, 16, '#ffd23f', OL * 0.6); K.box(g, CX - V(120, 80), dt - 14, 140, 14, '#ffffff', 3, OL * 0.5);
  });
  return { GY, CX, deskTop: GY + V(130, 150) - 320, front };
}
