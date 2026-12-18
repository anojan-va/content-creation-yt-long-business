// library/sets/houseFire.js — suburban street at NIGHT: a house ON FIRE (flickering flames from windows + roof, rising smoke, orange glow),
// dim neighbour houses, red FIRE TRUCK with flashing red/blue lights, hose on the sidewalk, road in the foreground.
// const { GY, CX } = houseFire(g, t, cam, { fire: 1 }); fire = 0..1 flame / glow / smoke intensity (0 = smouldering house).
import { E, V, layer, glow, alpha, noise } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const fireGround = () => E.H * V(0.86, 0.8);
// one tongue of fire, base at (x, y), height h; wobbles with t
function tongue(g, x, y, w, h, t, seed) { const f = (ww, hh, c) => { const tip = noise(t * 3 + seed, seed) * ww * 0.6; g.beginPath(); g.moveTo(x - ww, y); g.bezierCurveTo(x - ww * 1.1, y - hh * 0.45, x - ww * 0.2 + tip * 0.5, y - hh * 0.6, x + tip, y - hh); g.bezierCurveTo(x + ww * 0.3 + tip * 0.5, y - hh * 0.6, x + ww * 1.1, y - hh * 0.45, x + ww, y); g.closePath(); K.inkFill(g, c, c === '#ff6a1e' ? OL * 0.7 : 0); };
  const k = 1 + 0.18 * Math.sin(t * 9 + seed * 3) + 0.1 * noise(t * 5, seed + 4); f(w, h * k, '#ff6a1e'); f(w * 0.62, h * k * 0.68, '#ffb627'); f(w * 0.3, h * k * 0.38, '#fff1a0'); }
function flames(g, x, y, w, h, t, n, seed) { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0; tongue(g, x + u * w, y, w / n * 0.9 + 14, h * (1 - Math.abs(u) * 0.7), t, seed + i * 1.7); } }
function truck(g, x, fy, t, facing = 1) {
  g.save(); g.translate(x, fy); g.scale(facing, 1);
  K.box(g, -420, -300, 560, 250, '#d8262a', 10);                                                        // body
  for (let k = 0; k < 3; k++) K.box(g, -400 + k * 175, -270, 155, 120, '#b81e22', 6, OL * 0.6);           // lockers
  K.ln(g, [[-420, -110], [140, -110]], 10, '#e8e8ee'); K.ln(g, [[-420, -96], [140, -96]], 3);
  K.box(g, -440, -340, 600, 30, '#b9c2cc', 4, OL * 0.7); for (let k = 0; k < 9; k++) K.ln(g, [[-420 + k * 66, -340], [-420 + k * 66, -310]], 4);  // ladder
  g.beginPath(); g.moveTo(140, -50); g.lineTo(140, -330); g.lineTo(290, -330); g.lineTo(340, -200); g.lineTo(350, -50); g.closePath(); K.inkFill(g, '#e8302f');   // cab
  g.beginPath(); g.moveTo(170, -310); g.lineTo(280, -310); g.lineTo(318, -210); g.lineTo(170, -210); g.closePath(); K.inkFill(g, '#2a3a6a', OL * 0.7);
  K.box(g, 300, -130, 56, 40, '#fff3b0', 6, OL * 0.6); K.box(g, -440, -70, 800, 30, '#3a3a44', 6, OL * 0.7);
  for (const wx of [-280, 240]) { K.el(g, wx, -40, 60, 60, '#23202a'); K.el(g, wx, -40, 26, 26, '#b9c2cc', OL * 0.6); }
  const ph = Math.floor(t * 4) % 2;                                                                       // light bar: red / blue alternate
  K.box(g, 150, -372, 76, 42, ph ? '#ff3030' : '#5a1a1a', 8, OL * 0.7); K.box(g, 232, -372, 76, 42, ph ? '#1a2a5a' : '#3a7aff', 8, OL * 0.7);
  g.restore();
  glow(g, x + facing * 200, fy - 346, 260, ph ? '#ff2a2a' : '#2a6aff', 0.55);
}
export function houseFire(g, t, cam, o = {}) {
  const GY = fireGround(), CX = E.W / 2, F = o.fire ?? 1, HY = GY - V(250, 300), hw = V(560, 520), hh = V(380, 400);
  layer(g, cam, 0.1, g => { const gr = g.createLinearGradient(0, -E.H * 0.2, 0, HY); gr.addColorStop(0, '#0d1236'); gr.addColorStop(0.7, '#2a2050'); gr.addColorStop(1, '#6a3040'); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
    g.fillStyle = '#fff6c8'; for (let i = 0; i < 50; i++) g.fillRect(-E.W + ((i * 173) % (E.W * 3)), E.H * 0.12 + ((i * 97) % (E.H * 0.3)), 3, 3); K.el(g, CX + V(620, 330), E.H * V(0.2, 0.2), 54, 54, '#fff6c8', 0); });
  layer(g, cam, 0.45, g => { g.fillStyle = '#1a1838'; for (let i = -4; i < 9; i++) { const bx = CX + i * 260, bh = 200 + ((i * 53 + 400) % 160); g.fillRect(bx - 110, HY - bh - 60, 220, bh + 80); g.beginPath(); g.moveTo(bx - 130, HY - bh - 58); g.lineTo(bx, HY - bh - 150); g.lineTo(bx + 130, HY - bh - 58); g.fill(); } });
  layer(g, cam, 0.6, g => {
    g.fillStyle = '#2f4a3a'; g.fillRect(-E.W, HY, E.W * 3, E.H * 2); K.ln(g, [[-E.W, HY], [E.W * 2, HY]], OL);   // lawns
    for (const s of [-1, 1]) { const nx = CX + s * V(820, 700); K.house(g, nx, HY + 10, 480, '#5a5a7a', { roof: '#3a2f4a', door: '#2a3050', night: true, h: 360 }); }
    if (F > 0) glow(g, CX, HY - hh * 0.6, V(900, 760) * (0.7 + 0.3 * F), '#ff7a1e', (0.55 + 0.1 * Math.sin(t * 7)) * F);
    const sm = 4 + Math.round(5 * F);                                                                         // rising smoke puffs
    for (let i = 0; i < sm; i++) { const u = ((t * 0.22 + i / sm) % 1), sx = CX + Math.sin(i * 2.3) * 90 + u * 160 + Math.sin(t + i) * 20, sy = HY - hh - 200 - u * V(700, 640), r = 50 + u * 110; K.el(g, sx, sy, r, r * 0.85, alpha(u < 0.15 ? '#7a5a5a' : '#4e4858', 0.9 * (1 - u * 0.7)), 0); }
    if (F > 0) { flames(g, CX - 60, HY - hh - 60, 300, 300 * F, t, 4, 7); flames(g, CX + 170, HY - hh + 10, 170, 220 * F, t, 2, 13); }   // roof fire (rises from behind the roof)
    K.box(g, CX - hw / 2, HY - hh, hw, hh + 10, '#c9875a', 4);                                                     // the burning house
    g.beginPath(); g.moveTo(CX - hw / 2 - 40, HY - hh + 4); g.lineTo(CX, HY - hh - 230); g.lineTo(CX + hw / 2 + 40, HY - hh + 4); g.closePath(); K.inkFill(g, '#6a3a30');
    for (let k = 0; k < 4; k++) K.ln(g, [[CX - hw / 2 + 40, HY - hh + 70 + k * 80], [CX + hw / 2 - 40, HY - hh + 70 + k * 80]], 3, alpha('#16141a', 0.18));
    K.box(g, CX + V(130, 120), HY - hh - 200, 60, 130, '#8a4a3a', 3, OL * 0.8);                                      // chimney
    const wins = [[-hw * 0.3, HY - hh + 70], [hw * 0.3, HY - hh + 70], [hw * 0.3, HY - 210]];
    for (const [wx, wy] of wins) { K.box(g, CX + wx - 65, wy, 130, 120, '#2a1410', 4); K.box(g, CX + wx - 58, wy + 8, 116, 104, F > 0 ? '#ffb627' : '#3a2018', 2, 0); }
    K.box(g, CX - hw * 0.3 - 60, HY - 250, 120, 250, '#5a2a20', 3);                                                   // door
    if (F > 0) { for (const [wx, wy] of wins) flames(g, CX + wx, wy + 60, 110, 170 * F, t, 3, wx * 0.01 + wy * 0.003);
 }
  });
  layer(g, cam, 0.85, g => {
    g.fillStyle = '#3a3a44'; g.fillRect(-E.W, HY + V(80, 110), E.W * 3, E.H * 2); K.ln(g, [[-E.W, HY + V(80, 110)], [E.W * 2, HY + V(80, 110)]], OL);   // back road lane
    K.streetLamp(g, CX + V(560, 420), HY + V(80, 110), true); glow(g, CX + V(650, 510), HY + V(-580, -550), 140, '#fff0b8', 0.35);
    truck(g, CX - V(560, 300), GY - V(60, 70), t, 1);
  });
  layer(g, cam, 1, g => {
    g.fillStyle = '#8a8a96'; g.fillRect(-E.W, GY - V(60, 70), E.W * 3, E.H * 2); K.ln(g, [[-E.W, GY - V(60, 70)], [E.W * 2, GY - V(60, 70)]], OL);   // sidewalk
    g.strokeStyle = alpha('#16141a', 0.25); g.lineWidth = 3; for (let x = -E.W; x < E.W * 2; x += 220) { g.beginPath(); g.moveTo(x, GY - V(60, 70)); g.lineTo(x - 50, GY + V(110, 130)); g.stroke(); }
    g.fillStyle = '#2e2e36'; g.fillRect(-E.W, GY + V(110, 130), E.W * 3, E.H * 2); K.ln(g, [[-E.W, GY + V(110, 130)], [E.W * 2, GY + V(110, 130)]], OL * 1.2);   // foreground road
    g.fillStyle = '#e8d24a'; for (let x = -E.W; x < E.W * 2; x += 280) g.fillRect(x, GY + V(250, 300), 140, 14);
    const hx = CX - V(300, 170); g.strokeStyle = '#16141a'; g.lineWidth = 26; g.lineCap = 'round'; const hose = () => { g.beginPath(); g.moveTo(hx, GY - V(110, 120)); g.bezierCurveTo(hx + 40, GY + 40, CX + 80, GY - 10, CX + 120, GY + 60); g.bezierCurveTo(CX + 180, GY + 110, CX + 340, GY + 90, CX + V(420, 330), GY + 40); g.stroke(); };
    hose(); g.strokeStyle = '#e8c165'; g.lineWidth = 15; hose(); K.box(g, CX + V(400, 310), GY + 20, 70, 36, '#b9c2cc', 8, OL * 0.6);   // hose + brass nozzle
  });
  layer(g, cam, 1, g => { g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = alpha('#ff7a2a', 0.25 * F); g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3); g.restore();   // orange cast + flashing tint
    const ph = Math.floor(t * 4) % 2; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(CX - V(500, 280), GY - 400, 0, CX - V(500, 280), GY - 400, V(900, 700)); gr.addColorStop(0, ph ? 'rgba(255,40,40,.16)' : 'rgba(40,90,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3); g.restore(); });
  return { GY, CX };
}
