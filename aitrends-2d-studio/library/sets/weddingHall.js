// library/sets/weddingHall.js — elegant wedding hall: cream walls, pink drapes, crystal chandelier (sparkles), white/pink FLOWER ARCH
// centre-back, red aisle carpet toward camera, white bow chairs in rows with seated guests (side view, facing the aisle).
// const { GY, CX, archX, frontRowSeat, front } = weddingHall(g, t, cam, { guests: true, frontRow: true, rows: 2 });
// couple stands at archX ± 115 on GY (s 1.3). frontRow: true leaves the front-left aisle seat EMPTY → draw your character there:
// drawToon({ x: frontRowSeat.x, y: frontRowSeat.y, s: frontRowSeat.s, pose: 'sit', facing: 1, shadow: false }). Draw people, then front(g).
import { E, V, layer } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL, drawToon } from '/engine/toon2d.js';
export const weddingGround = () => E.H * V(0.8, 0.72);
const GUESTS = [
  { skin: 'light', hair: 'bun', hairColor: 'brown', top: 'dress', color: '#7cc0e8', lashes: true, lips: '#e2737a', accessory: ['earrings'] },
  { skin: 'tan', hair: 'short', hairColor: 'black', top: 'suit', color: '#2a3a5a', color2: '#ffffff', legs: '#2a3a5a', accessory: ['tie'] },
  { skin: 'brown', hair: 'curly', hairColor: 'black', top: 'dress', color: '#f2c94c', lashes: true },
  { skin: 'white', hair: 'side', hairColor: 'blonde', top: 'suit', color: '#6a6a78', legs: '#3a3a44' },
  { skin: 'light', hair: 'long', hairColor: 'red', top: 'dress', color: '#3fb97a', lashes: true, lips: '#e2737a' },
  { skin: 'dark', hair: 'buzz', top: 'shirt', color: '#9b6ad8', legs: '#2a2a34', facial: 'beard' },
  { skin: 'light', hair: 'short', hairColor: 'grey', top: 'suit', color: '#6a4030', legs: '#4a2a20', age: 'old', accessory: ['glasses'] },
  { skin: 'tan', hair: 'ponytail', hairColor: 'black', top: 'dress', color: '#e8453c', lashes: true },
];
// white wedding chair with a pink bow on the back; back post on the left (facing 1 = sitter faces +x)
export function bowChair(g, x, fy, s = 1, facing = 1) {
  g.save(); g.translate(x, fy); g.scale(s * facing, s);
  K.box(g, -66, -300, 24, 300, '#ffffff', 8, OL * 0.8); K.box(g, -70, -116, 136, 22, '#ffffff', 7, OL * 0.8); for (const lx of [-62, 44]) K.box(g, lx, -96, 18, 96, '#f1ece6', 4, OL * 0.6);
  g.beginPath(); g.moveTo(-54, -250); g.lineTo(-92, -276); g.lineTo(-92, -222); g.closePath(); g.moveTo(-54, -250); g.lineTo(-16, -276); g.lineTo(-16, -222); g.closePath(); K.inkFill(g, '#f29ac0', OL * 0.5);
  K.el(g, -54, -250, 9, 9, '#e0679a', OL * 0.5); K.ln(g, [[-56, -244], [-66, -200]], 8, '#f29ac0'); K.ln(g, [[-52, -244], [-42, -204]], 8, '#f29ac0');
  g.restore();
}
const flower = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.moveTo(x + Math.cos(a) * r * 0.55 + r * 0.5, y + Math.sin(a) * r * 0.55); g.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, 0, 7); } g.fill(); g.strokeStyle = '#16141a'; g.lineWidth = 3; g.stroke(); K.el(g, x, y, r * 0.24, r * 0.24, '#ffd23f', 0); };
export function weddingHall(g, t, cam, o = {}) {
  const GY = weddingGround(), CX = E.W / 2, ax = o.archX ?? CX, ar = V(300, 235), ah = V(560, 600), ay = GY - ah;
  const rows = o.rows ?? 2, rowY = r => GY + V(100, 110) + r * V(170, 190), rowS = r => 1.36 + r * 0.12, seatX = (r, k, sd) => CX + sd * (V(300, 255) + r * 30 + k * V(200, 185));
  layer(g, cam, 0.85, g => {
    K.room(g, { fy: GY, wall: '#fbf0e2', floor: '#efe0e3', floorTiles: true, stripe: '#f7d6df', trim: '#e6c7a4', ceiling: '#fff7ec', ceilingY: GY - V(1000, 1180) });
    for (const sd of [-1, 1]) for (const k of [0, 1, 2]) { const wx = CX + sd * (V(560, 430) + k * V(520, 420)), wy = GY - V(820, 860); K.box(g, wx - 90, wy, 180, V(560, 600), '#d8eefa', 90, OL); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(wx - 6, wy + 10, 12, V(540, 580)); K.box(g, wx - 110, wy + V(560, 600) - 6, 220, 26, '#ffffff', 6, OL * 0.7); }
    for (const sd of [-1, 1]) for (const k of [0, 1, 2]) { const px = CX + sd * (V(820, 640) + k * V(520, 420)); g.beginPath(); g.moveTo(px - 70, GY - V(1000, 1180)); g.quadraticCurveTo(px - 20, GY - 500, px - 60, GY - 26); g.lineTo(px + 60, GY - 26); g.quadraticCurveTo(px + 20, GY - 500, px + 70, GY - V(1000, 1180)); g.closePath(); K.inkFill(g, '#f4b6c9', OL * 0.8); K.ln(g, [[px, GY - V(980, 1150)], [px, GY - 40]], 3, 'rgba(22,20,26,.25)'); K.box(g, px - 76, GY - 560, 152, 22, '#e6c7a4', 10, OL * 0.6); }
    const cy = GY - V(1000, 1180); g.beginPath(); g.moveTo(-E.W, cy); for (let x = -E.W; x < E.W * 2; x += 180) g.quadraticCurveTo(x + 90, cy + 90, x + 180, cy); g.lineTo(E.W * 2, cy - 10); g.lineTo(-E.W, cy - 10); g.closePath(); K.inkFill(g, '#f7c6d4', OL * 0.7);
    // chandelier (sparkling crystals)
    const chy = cy + V(170, 230); K.ln(g, [[CX, -E.H], [CX, chy - 60]], 6, '#c9a24a'); K.ln(g, [[CX, -E.H], [CX, chy - 60]], 2);
    g.beginPath(); g.ellipse(CX, chy, 150, 36, 0, 0, Math.PI); K.inkFill(g, null, 8); g.strokeStyle = '#e8c35a'; g.lineWidth = 4; g.stroke();
    g.beginPath(); g.ellipse(CX, chy - 40, 95, 22, 0, 0, Math.PI); g.strokeStyle = '#16141a'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#e8c35a'; g.lineWidth = 4; g.stroke();
    K.el(g, CX, chy - 60, 22, 22, '#e8c35a', OL * 0.6);
    for (const [k, rx, ry, by] of [[7, 150, 36, chy], [5, 95, 22, chy - 40]]) for (let i = 0; i < k; i++) { const a = Math.PI * (i + 0.5) / k, x = CX + Math.cos(a) * rx, y = by + Math.sin(a) * ry; K.box(g, x - 7, y - 34, 14, 30, '#ffffff', 4, OL * 0.4); K.el(g, x, y - 42, 6, 10, '#ffd23f', 0); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 9, y + 16); g.lineTo(x, y + 34); g.lineTo(x + 9, y + 16); g.closePath(); K.inkFill(g, '#d8f4ff', 2.5); }
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(CX, chy, 0, CX, chy, 320); gr.addColorStop(0, 'rgba(255,240,190,.35)'); gr.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = gr; g.fillRect(CX - 320, chy - 320, 640, 640); g.restore();
    for (let i = 0; i < 6; i++) { const k = (Math.sin(t * 3 + i * 2.1) + 1) / 2, x = CX + Math.cos(i * 1.7) * 140, y = chy + 10 + (i % 3) * 18, r = 6 + k * 14; g.fillStyle = `rgba(255,255,255,${0.3 + k * 0.7})`; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.25, y - r * 0.25); g.lineTo(x + r, y); g.lineTo(x + r * 0.25, y + r * 0.25); g.lineTo(x, y + r); g.lineTo(x - r * 0.25, y + r * 0.25); g.lineTo(x - r, y); g.lineTo(x - r * 0.25, y - r * 0.25); g.closePath(); g.fill(); }
    // flower arch (posts + arc covered in white/pink flowers)
    for (const sd of [-1, 1]) K.box(g, ax + sd * ar - 16, ay, 32, ah, '#ffffff', 6, OL * 0.8);
    g.beginPath(); g.arc(ax, ay, ar, Math.PI, 0); g.strokeStyle = '#16141a'; g.lineWidth = 40; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 28; g.stroke();
    const pts = []; for (let i = 0; i <= 22; i++) { const a = Math.PI + Math.PI * i / 22; pts.push([ax + Math.cos(a) * ar, ay + Math.sin(a) * ar]); } for (const sd of [-1, 1]) for (let k = 1; k <= 7; k++) pts.push([ax + sd * ar, ay + k * ah * 0.105]);
    pts.forEach(([x, y], i) => { g.save(); g.translate(x, y); g.rotate(i * 1.3); g.beginPath(); g.ellipse(26, 0, 22, 10, 0, 0, 7); K.inkFill(g, '#5fb35a', 3); g.restore(); });
    pts.forEach(([x, y], i) => flower(g, x + ((i * 37) % 13 - 6), y + ((i * 23) % 11 - 5), 26 + (i % 3) * 6, ['#ffffff', '#f7a8c4', '#ffffff', '#f29ac0', '#ffe3ec'][i % 5]));
    for (const sd of [-1, 1]) { const bx = ax + sd * (ar + 30); K.box(g, bx - 34, GY - 110, 68, 110, '#ffffff', 8, OL * 0.8); for (let k = 0; k < 6; k++) flower(g, bx + (k % 3 - 1) * 28, GY - 140 - Math.floor(k / 3) * 30, 24, k % 2 ? '#f29ac0' : '#ffffff'); }
  });
  layer(g, cam, 1, g => {
    g.beginPath(); g.moveTo(ax - V(170, 150), GY - 6); g.lineTo(ax + V(170, 150), GY - 6); g.lineTo(CX + V(520, 360), E.H * 2); g.lineTo(CX - V(520, 360), E.H * 2); g.closePath(); K.inkFill(g, '#c8283c', OL * 0.8);
    g.beginPath(); g.moveTo(ax - V(140, 124), GY); g.lineTo(CX - V(460, 316), E.H * 2); g.moveTo(ax + V(140, 124), GY); g.lineTo(CX + V(460, 316), E.H * 2); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.stroke();
    for (let i = 0; i < 9; i++) { const y = GY + 40 + i * 70, x = ax + Math.sin(i * 2.3) * 70 * (1 + i * 0.15); g.save(); g.translate(x, y); g.rotate(i); g.beginPath(); g.ellipse(0, 0, 12, 7, 0, 0, 7); g.fillStyle = i % 2 ? '#ffffff' : '#f7a8c4'; g.fill(); g.restore(); }
    let gi = 0;
    for (let r = rows - 1; r >= 0; r--) for (const sd of [-1, 1]) for (const k of [1, 0]) {
      const x = seatX(r, k, sd), y = rowY(r), s = rowS(r) * 0.78, empty = o.frontRow !== false && r === 0 && k === 0 && sd === -1;
      bowChair(g, x, y, s * 1.12, -sd);
      if (o.guests !== false && !empty) drawToon(g, { x, y, s, pose: 'sit', facing: -sd, ch: GUESTS[(gi++ * 3 + r) % GUESTS.length], expr: (gi % 3) ? 'smile' : 'happy', shadow: false, t: t + gi * 0.7 });
      else if (o.guests !== false) gi++;
    }
  });
  const front = (g2 = g) => layer(g2, cam, 1.12, g => { const y = rowY(rows) + V(60, 80); for (const sd of [-1, 1]) for (const k of [0, 1]) bowChair(g, seatX(rows, k, sd), y, rowS(rows) * 0.95, -sd); });
  return { GY, CX, archX: ax, frontRowSeat: { x: seatX(0, 0, -1), y: rowY(0), s: rowS(0) * 0.78 }, front };
}
