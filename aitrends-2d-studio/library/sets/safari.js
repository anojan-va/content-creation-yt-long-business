// library/sets/safari.js — African savanna in daylight: warm sky + big sun, distant hills, flat-topped ACACIA trees, tall dry golden grass
// swaying in layers, a green SAFARI JEEP parked in the back, rocks; foreground grass tips over the characters' feet.
// const { GY, CX, front } = safari(g, t, cam, { sky: 'day' | 'sunset', jeep: true, dust: { x, y, size, dir } | false });
// characters: drawToon inside layer(cam, 1) at y = GY + 40, then call front(g) (foreground grass, depth 1.2) so the grass tips cover the feet.
// dustCloud(g, x, y, t, size = 1, dir = 1) — 'running away' dust trail: billowing puffs at (x, y) (ground) + speed lines streaking behind
//   a runner moving in direction dir (+1 = to the right). Place it ~120*size behind the runner's feet: dustCloud(g, runX - dir * 130, GY + 40, t).
import { E, V, layer, alpha, shade, glow } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const safariGround = () => E.H * V(0.86, 0.8);
const h_ = (i, s = 0) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
const PAL = { day: { sky: ['#5fb4e6', '#a9dcf0', '#ffe2a0'], sun: '#fff1a0', hill: '#c9a07a', hill2: '#b8896a', far: '#e9c47c', mid: '#e0ad55', near: '#d9a043', grass: ['#e8c066', '#dcae4c', '#f0c75a'], leaf: '#6f9a3a', tint: null },
  sunset: { sky: ['#6a3a7a', '#ff7a4a', '#ffc66a'], sun: '#ffb43a', hill: '#9a4a5a', hill2: '#7a3a52', far: '#d8925a', mid: '#cf8a46', near: '#c8803c', grass: ['#e0a050', '#d08a3c', '#eab25a'], leaf: '#4f6a32', tint: 'rgba(255,120,60,.12)' } };
// tall dry grass row: jagged outlined skyline of blades (tips at y - h), filled down past the frame; sways with t
function grass(g, y, h, t, c, seed = 0, step = 26) {
  g.beginPath(); g.moveTo(-E.W, E.H * 3); g.lineTo(-E.W, y);
  for (let x = -E.W, i = 0; x < E.W * 2; x += step, i++) { const r = h_(i, seed), sw = Math.sin(t * 1.6 + x * 0.011 + seed) * h * 0.14 * (0.6 + r * 0.6); g.lineTo(x + step * 0.35, y - h * 0.12 * r); g.lineTo(x + step * 0.5 + sw, y - h * (0.5 + 0.5 * r)); g.lineTo(x + step * 0.7, y - h * 0.1); }
  g.lineTo(E.W * 2, y); g.lineTo(E.W * 2, E.H * 3); g.closePath(); K.inkFill(g, c, OL * 0.55);
  g.strokeStyle = shade(c, -0.18); g.lineWidth = 3; g.beginPath(); for (let x = -E.W, i = 0; x < E.W * 2; x += step * 2, i++) { const r = h_(i, seed + 3), sw = Math.sin(t * 1.6 + x * 0.011 + seed) * h * 0.1; g.moveTo(x + 10, y + 20 + r * 30); g.quadraticCurveTo(x + 14, y - h * 0.2, x + 18 + sw, y - h * (0.3 + 0.3 * r)); } g.stroke();
}
// flat-topped acacia: crooked trunk forking into branches, wide layered canopy (outline stroked first, fill over → one silhouette)
function acacia(g, x, fy, s = 1, leaf = '#6f9a3a') {
  g.save(); g.translate(x, fy); g.scale(s, s);
  const br = [[[0, 0], [6, -160], [-10, -250], [-110, -370]], [[6, -160], [40, -270], [130, -380]], [[-10, -250], [10, -330], [20, -400]]];
  for (const b of br) K.ln(g, b, 34); for (const [i, b] of br.entries()) K.ln(g, b, i ? 18 : 24, '#8a5a36');
  const cs = [[-120, -390, 150, 40], [110, -400, 160, 42], [0, -425, 170, 44], [-40, -460, 110, 30], [70, -455, 100, 28]];
  const path = () => { g.beginPath(); for (const [cx, cy, rx, ry] of cs) { g.moveTo(cx + rx, cy); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); } };
  path(); g.strokeStyle = '#16141a'; g.lineWidth = OL * 2; g.lineJoin = 'round'; g.stroke(); g.fillStyle = leaf; g.fill();
  g.fillStyle = shade(leaf, 0.18); for (const [cx, cy, rx, ry] of cs) { g.beginPath(); g.ellipse(cx - rx * 0.1, cy - ry * 0.35, rx * 0.7, ry * 0.4, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = alpha('#16141a', 0.18); for (const [cx, cy, rx, ry] of cs.slice(0, 3)) { g.beginPath(); g.ellipse(cx, cy + ry * 0.6, rx * 0.8, ry * 0.25, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
function rock(g, x, fy, w, h, c = '#a8957a') { g.beginPath(); g.moveTo(x - w / 2, fy); g.quadraticCurveTo(x - w * 0.52, fy - h * 0.8, x - w * 0.15, fy - h); g.quadraticCurveTo(x + w * 0.35, fy - h * 1.05, x + w * 0.5, fy - h * 0.3); g.lineTo(x + w / 2, fy); g.closePath(); K.inkFill(g, c, OL * 0.8);
  g.beginPath(); g.moveTo(x - w * 0.3, fy - h * 0.7); g.quadraticCurveTo(x - w * 0.1, fy - h * 0.95, x + w * 0.2, fy - h * 0.9); g.strokeStyle = shade(c, 0.3); g.lineWidth = 6; g.stroke(); }
// green safari jeep, side view, facing +x (open top, roll bar, spare wheel, bull bar)
function jeep(g, x, fy, s = 1, f = 1) {
  const G = '#5f8a2c', G2 = '#4a6e22'; g.save(); g.translate(x, fy); g.scale(s * f, s);
  for (const [a, b] of [[[-210, -200], [-210, -330]], [[-210, -330], [-40, -330]], [[-40, -330], [-40, -200]]]) K.ln(g, [a, b], 16); for (const [a, b] of [[[-210, -200], [-210, -330]], [[-210, -330], [-40, -330]], [[-40, -330], [-40, -200]]]) K.ln(g, [a, b], 7, '#3a3e4a');
  K.el(g, -290, -150, 50, 56, '#23202a'); K.el(g, -290, -150, 22, 24, '#b9c2cc', OL * 0.5);
  g.beginPath(); g.moveTo(-270, -70); g.lineTo(-270, -210); g.lineTo(60, -210); g.lineTo(100, -190); g.lineTo(270, -180); g.lineTo(280, -70); g.closePath(); K.inkFill(g, G);
  g.fillStyle = G2; g.fillRect(-264, -110, 538, 34); K.ln(g, [[-270, -110], [278, -110]], 3); K.ln(g, [[-30, -200], [-30, -80]], 3); K.box(g, -110, -160, 40, 10, '#2a2a30', 4, 0);
  K.ln(g, [[70, -205], [110, -310]], 14); K.box(g, 74, -300, 26, 90, '#a9d8f2', 3, 0); K.ln(g, [[70, -205], [110, -310]], 6, '#3a3e4a');
  K.box(g, 270, -150, 30, 70, '#3a3e4a', 6, OL * 0.7); K.el(g, 262, -160, 14, 14, '#fff3b0', OL * 0.6);
  for (const wx of [-160, 170]) { g.beginPath(); g.arc(wx, -70, 78, Math.PI, 0); g.closePath(); K.inkFill(g, '#2a3a1a', OL * 0.6); K.el(g, wx, -60, 60, 60, '#23202a'); K.el(g, wx, -60, 26, 26, '#c9ced6', OL * 0.6); }
  g.restore();
}
export function dustCloud(g, x, y, t, size = 1, dir = 1) {
  g.save(); g.translate(x, y); g.scale(size * dir, size);
  const P = []; for (let i = 0; i < 8; i++) { const d = i / 7, u = ((t * 1.6 + i * 0.37) % 1); P.push([-10 - d * 330 - u * 30, -18 - d * 80 - u * 18 + Math.sin(t * 5 + i) * 5, 24 + d * 58 + u * 10]); }
  g.beginPath(); for (const [px, py, r] of P) { g.moveTo(px + r, py); g.arc(px, py, r, 0, Math.PI * 2); } g.moveTo(10, 0); g.ellipse(-170, -6, 180, 22, 0, 0, Math.PI * 2);
  g.strokeStyle = '#16141a'; g.lineWidth = OL * 1.6; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#ead2a2'; g.fill();
  g.fillStyle = '#f7e6c2'; for (const [px, py, r] of P) { g.beginPath(); g.arc(px - r * 0.2, py - r * 0.3, r * 0.48, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#b08a5a'; for (let i = 0; i < 6; i++) { const u = ((t * 2.2 + i / 6) % 1); g.beginPath(); g.arc(-20 - u * 260 - i * 10, -8 - Math.sin(u * Math.PI) * (50 + i * 12), 5 + (i % 3) * 2, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#16141a'; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const ph = (t * 3 + i * 0.37) % 1, l = 150 + 110 * h_(i, 2), yy = -70 - i * 52, x0 = 70 - i * 18 - ph * 50; g.lineWidth = 11; g.globalAlpha = 1 - ph * 0.4; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 - l, yy); g.stroke(); }
  g.restore();
}
export function safari(g, t, cam, o = {}) {
  const GY = safariGround(), CX = E.W / 2, P = PAL[o.sky] || PAL.day, set = o.sky === 'sunset', HY = GY - V(300, 330);
  layer(g, cam, 0.1, g => { const gr = g.createLinearGradient(0, -E.H * 0.3, 0, HY); gr.addColorStop(0, P.sky[0]); gr.addColorStop(0.6, P.sky[1]); gr.addColorStop(1, P.sky[2]); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
    const sx = set ? CX + V(60, 40) : CX + V(420, 230), sy = set ? HY - V(150, 190) : E.H * V(0.24, 0.25), sr = set ? V(190, 210) : V(130, 140);
    glow(g, sx, sy, sr * 3.2, P.sun, 0.5); for (const k of [1.55, 1.25]) K.el(g, sx, sy, sr * k, sr * k, alpha(P.sun, 0.22), 0); K.el(g, sx, sy, sr, sr, P.sun, OL * 0.8);
    if (set) { g.strokeStyle = alpha('#ffe0a0', 0.5); g.lineWidth = 6; for (let k = 0; k < 4; k++) { const yy = sy + 40 + k * 34; g.beginPath(); g.moveTo(sx - sr * 2.4, yy); g.lineTo(sx + sr * 2.4, yy); g.stroke(); } }
    for (let i = 0; i < 4; i++) K.cloud(g, -E.W * 0.3 + i * E.W * 0.55 + ((t * 7) % 70), E.H * V(0.2, 0.17) + (i % 2) * 110, 0.9 + (i % 2) * 0.35, set ? 'rgba(255,200,170,.7)' : 'rgba(255,255,255,.85)');
    g.fillStyle = '#16141a'; for (let i = 0; i < 3; i++) { const bx = CX - V(200, 120) + i * 70 + Math.sin(t * 0.8) * 40 + t * 12, by = E.H * V(0.3, 0.3) + (i % 2) * 30 + Math.sin(t * 2 + i) * 6, w = Math.sin(t * 9 + i) * 8; g.beginPath(); g.moveTo(bx - 18, by - w); g.quadraticCurveTo(bx - 8, by - 10, bx, by); g.quadraticCurveTo(bx + 8, by - 10, bx + 18, by - w); g.lineWidth = 4; g.strokeStyle = '#16141a'; g.stroke(); } });
  layer(g, cam, 0.3, g => { // distant hills + tiny far acacias
    g.beginPath(); g.moveTo(-E.W, E.H * 2); g.lineTo(-E.W, HY - 60); for (let x = -E.W, i = 0; x <= E.W * 2; x += 60, i++) g.lineTo(x, HY - 70 - Math.sin(x * 0.004 + 1) * 90 - Math.sin(x * 0.011) * 30); g.lineTo(E.W * 2, E.H * 2); g.closePath(); K.inkFill(g, P.hill2, OL * 0.6);
    g.beginPath(); g.moveTo(-E.W, E.H * 2); g.lineTo(-E.W, HY - 20); for (let x = -E.W; x <= E.W * 2; x += 60) g.lineTo(x, HY - 20 - Math.max(0, Math.sin(x * 0.006 + 2.2)) * 110); g.lineTo(E.W * 2, E.H * 2); g.closePath(); K.inkFill(g, P.hill, OL * 0.6);
    g.fillStyle = P.far; g.fillRect(-E.W, HY, E.W * 3, E.H * 2); K.ln(g, [[-E.W, HY], [E.W * 2, HY]], OL * 0.6);
    for (const [x, s] of [[-E.W * 0.4, 0.3], [CX - V(620, 420), 0.26], [CX + V(140, 60), 0.22], [CX + V(760, 470), 0.3], [E.W * 1.6, 0.26]]) acacia(g, x, HY + 8, s, shade(P.leaf, -0.15));
  });
  layer(g, cam, 0.55, g => { // mid savanna: big acacia left, parked jeep right, back grass
    const my = HY + V(70, 80); g.fillStyle = P.mid; g.fillRect(-E.W, my - 10, E.W * 3, E.H * 2);
    acacia(g, CX - V(520, 300), my + 20, V(1.1, 1.05), P.leaf);
    if (o.jeep !== false) jeep(g, CX + V(380, 250), my + 40, V(0.75, 0.62), -1);
    grass(g, my + V(70, 70), 70, t, P.grass[1], 1, 22);
  });
  layer(g, cam, 0.8, g => { // nearer: second acacia right, rocks, mid grass
    const ny = GY - V(130, 150); acacia(g, CX + V(640, 420), ny, V(1.3, 1.2), P.leaf);
    rock(g, CX - V(380, 330), ny + 10, 150, 80); rock(g, CX - V(270, 230), ny + 14, 80, 46, '#b8a48a'); rock(g, CX + V(260, 150), ny + 6, 110, 56);
    grass(g, ny + 40, 110, t, P.grass[0], 2, 28);
  });
  layer(g, cam, 1, g => { // ground the characters stand on + low grass behind them
    g.fillStyle = P.near; g.fillRect(-E.W, GY - 50, E.W * 3, E.H * 2);
    g.fillStyle = alpha('#16141a', 0.08); for (let i = 0; i < 40; i++) g.fillRect(-E.W + ((i * 211) % (E.W * 3)), GY + ((i * 97) % 300), 30 + (i % 3) * 14, 6);
    grass(g, GY - 10, 90, t, P.grass[2], 3, 30); g.fillStyle = P.near; g.fillRect(-E.W, GY + 30, E.W * 3, E.H * 2);
    if (o.dust) { const d = o.dust === true ? {} : o.dust; dustCloud(g, d.x ?? CX - 200, d.y ?? GY + 40, t, d.size ?? 1, d.dir ?? 1); }
    if (P.tint) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = P.tint; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3); g.restore(); } });
  const front = (g2 = g) => layer(g2, cam, 1.2, g => grass(g, GY + V(110, 130), V(150, 170), t + 0.4, P.grass[0], 5, 34));
  return { GY, CX, front };
}
