// library/sets/artGallery.js — modern art gallery: white walls, wood floor, spotlights, framed abstract art and one big BLANK canvas.
// const { GY, CX, canvas } = artGallery(g, t, cam, { tag: '$5', blankX }); canvas = {x, y, w, h} of the blank canvas.
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const galleryGround = () => E.H * V(0.84, 0.78);
export function artGallery(g, t, cam, o = {}) {
  const GY = galleryGround(), CX = E.W / 2, cw = V(460, 400), ch = V(560, 500), bx = o.blankX ?? CX, by = GY - V(880, 1180);
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#f6f4ee', floor: '#b98a62', planks: true, trim: '#e3ded2', ceiling: '#ffffff', ceilingY: GY - V(1060, 1480) });
    const art = (x, y, w, h, fn) => { K.box(g, x, y, w, h, '#16141a', 4, OL); K.box(g, x + 14, y + 14, w - 28, h - 28, '#ffffff', 2, 3); g.save(); g.beginPath(); g.rect(x + 14, y + 14, w - 28, h - 28); g.clip(); fn(x + 14, y + 14, w - 28, h - 28); g.restore(); };
    art(CX - V(760, 520), GY - V(820, 1080), 220, 280, (x, y, w, h) => { g.fillStyle = '#e8453c'; g.fillRect(x, y, w * 0.6, h * 0.5); g.fillStyle = '#3a6ea5'; g.fillRect(x + w * 0.6, y + h * 0.5, w * 0.4, h * 0.5); g.fillStyle = '#ffd23f'; g.fillRect(x, y + h * 0.7, w * 0.3, h * 0.3); });
    art(CX + V(560, 330), GY - V(800, 1060), 220, 260, (x, y, w, h) => { g.fillStyle = '#16141a'; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.3, 0, 7); g.fill(); g.fillStyle = '#e8453c'; g.beginPath(); g.arc(x + w * 0.6, y + h * 0.4, w * 0.12, 0, 7); g.fill(); });
    K.box(g, bx - cw / 2 - 16, by - 16, cw + 32, ch + 32, '#d9cbb0', 4, OL);           // the BLANK canvas
    K.box(g, bx - cw / 2, by, cw, ch, '#ffffff', 2, OL * 0.6);
    if (o.tag !== false) { g.save(); g.translate(bx + cw * 0.18, by + ch * 0.62); g.rotate(-0.12); K.box(g, -26, -16, 52, 32, '#fff6c8', 4, 3); g.fillStyle = '#16141a'; g.font = '900 20px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.tag || '$5', 0, 1); g.restore(); }
    K.box(g, bx - 90, by + ch + 50, 180, 50, '#ffffff', 4, OL * 0.5); g.fillStyle = '#16141a'; g.font = '800 20px Nunito'; g.textAlign = 'center'; g.fillText('"Untitled"', bx, by + ch + 80);
    for (const lx of [CX - V(640, 420), bx, CX + V(670, 420)]) { K.box(g, lx - 30, GY - V(1060, 1480), 60, 40, '#16141a', 6, OL * 0.5); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,240,200,.12)'; g.beginPath(); g.moveTo(lx - 20, GY - V(1020, 1440)); g.lineTo(lx + 20, GY - V(1020, 1440)); g.lineTo(lx + 260, GY - V(400, 560)); g.lineTo(lx - 260, GY - V(400, 560)); g.closePath(); g.fill(); g.restore(); }
    K.box(g, CX - V(160, 140), GY - 120, V(320, 280), 120, '#e3ded2', 6, OL * 0.7);   // bench / plinth
  });
  return { GY, CX, canvas: { x: bx - cw / 2, y: by, w: cw, h: ch } };
}
