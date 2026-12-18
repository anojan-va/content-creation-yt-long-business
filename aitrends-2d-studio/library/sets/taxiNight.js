// library/sets/taxiNight.js — inside a yellow TAXI at night, seen from the hood THROUGH the windshield: driver front-left, passenger in the
// BACK seat (centre-right, smaller, between the front seats); rear window behind them shows the wet night street receding (street lamps,
// city bokeh, a following car's headlights); rain drops + streaks running down the glass, swinging wipers, glowing TAXI roof sign,
// red-LED taxi meter on the dashboard, swinging air freshener, passing street-light sweeps across the cabin.
// const r = taxiNight(g, t, cam, { speed: 1, rain: true, swerve: 0, stopped: false, fare: 12.4, behind: g => … });
// returns { GY, CX, cam, seat, driver: {x, y, s}, passenger: {x, y, s}, front(g) }
//   Draw people with r.cam (it carries the swerve rock), facing camera, BEFORE front(g):
//   passenger first: drawToon({ ...r.passenger, front: true, pose: 'sit', shadow: false }), then the driver: drawToon({ ...r.driver, front: true,
//   pose: withArms('sit', …) }); then r.front(g) (empty front-right seat back, dashboard, wheel, meter, windshield, rain, wipers).
//   swerve: -1..1 (tilts/rocks the interior, the street slides the other way — animate it for a screech). stopped: street stops moving.
//   behind: drawn after the back seat (before the driver's seat back) — e.g. the passenger, with layer depth 1.
import { E, V, layer, alpha, clamp, glow } from '/engine/core.js';
import * as K from '/engine/toonkit.js';
import { OL } from '/engine/toon2d.js';
export const taxiGround = () => E.H * V(0.92, 0.88);
const fr = x => x - Math.floor(x), H = n => fr(Math.sin(n * 127.1 + 311.7) * 43758.5453);
export function taxiNight(g, t, cam, o = {}) {
  const CX = E.W / 2, GY = taxiGround(), seat = GY - V(300, 380), sw = o.swerve ?? 0, sp = o.stopped ? 0 : (o.speed ?? 1), rain = o.rain !== false;
  const c2 = { ...cam, r: (cam.r || 0) + sw * 0.09, x: (cam.x || 0) + sw * 26 }, back = seat - V(150, 200), VP = back - V(260, 360);
  const driver = { x: CX - V(320, 250), y: seat + 104 * 1.3, s: 1.3 }, passenger = { x: CX + V(90, 60), y: back + 109, s: 1.05 }, fx = CX + V(380, 310);
  const wT = seat - V(600, 840), wB = seat + V(200, 330), wtw = V(680, 480), wbw = V(900, 640);     // windshield top/bottom y + half widths
  layer(g, c2, 0.3, g => {                                                      // the street behind, seen through the rear window
    g.save(); g.translate(-sw * 180, 0);
    const gr = g.createLinearGradient(0, VP - 600, 0, VP + 300); gr.addColorStop(0, '#0e1230'); gr.addColorStop(1, '#3a2a5a'); g.fillStyle = gr; g.fillRect(-E.W * 2, -E.H, E.W * 5, E.H * 3);
    for (let i = -9; i <= 9; i++) { if (!i) continue; const s = Math.sign(i), d = Math.abs(i), w = 150 + H(i) * 90, h = 260 + H(i + 3) * 420, x = CX + s * (120 + d * 150);   // building silhouettes
      K.box(g, x - w / 2, VP + 40 - h, w, h + 400, d % 2 ? '#1c2148' : '#252a58', 3, 0); g.fillStyle = '#ffd77a'; for (let a = 0; a < 3; a++) for (let b = 0; b < h / 60 - 1; b++) if (H(i * 7 + a * 3 + b) > 0.45) g.fillRect(x - w / 2 + 16 + a * (w - 32) / 3, VP + 60 - h + b * 60, 16, 22); }
    g.fillStyle = '#20223a'; g.beginPath(); g.moveTo(CX - 40, VP); g.lineTo(CX + 40, VP); g.lineTo(CX + 1600, VP + 900); g.lineTo(CX - 1600, VP + 900); g.closePath(); g.fill();   // wet road
    const mv = t * sp * 0.55; g.fillStyle = '#e8e2a0'; for (let k = 0; k < 6; k++) { const u = fr(k / 6 - mv), sc = u * u; g.beginPath(); g.moveTo(CX - 3 - 20 * sc, VP + 6 + 760 * sc); g.lineTo(CX + 3 + 20 * sc, VP + 6 + 760 * sc); g.lineTo(CX + 2 + 14 * sc, VP + 6 + 760 * (sc * 0.8)); g.lineTo(CX - 2 - 14 * sc, VP + 6 + 760 * (sc * 0.8)); g.fill(); }   // lane dashes recede
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) { const x = CX + (H(i) - 0.5) * 1700, y = VP - 40 - H(i + 9) * 380, r = 14 + H(i + 4) * 30, c = ['#ff9a4a', '#ffd77a', '#ff5a8a', '#7ad8ff'][i % 4]; g.fillStyle = alpha(c, 0.18 + 0.1 * Math.sin(t * 2 + i)); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }   // city bokeh
    for (let k = 0; k < 8; k++) { const u = fr(k / 8 - mv * 0.5), sc = 0.06 + u * u * 1.6, s = k % 2 ? 1 : -1, x = CX + s * (50 + 620 * sc), y = VP + 260 * sc, h = 520 * sc;   // street lamps
      g.globalCompositeOperation = 'source-over'; K.ln(g, [[x, y], [x, y - h], [x - s * 70 * sc, y - h - 20 * sc]], Math.max(2, 12 * sc), '#0a0c1e'); g.globalCompositeOperation = 'lighter';
      glow(g, x - s * 70 * sc, y - h - 10 * sc, 40 + 160 * sc, '#ffcf6a', 0.55); g.fillStyle = 'rgba(255,200,110,.18)'; g.fillRect(x - s * 70 * sc - 8 * sc, y - h, 16 * sc, h + 200 * sc); }
    const bob = Math.sin(t * 3) * 3; for (const s of [-1, 1]) glow(g, CX + 70 + s * 46, VP + 120 + bob, 90, '#fff2c0', 0.75);   // following car's headlights
    g.restore(); g.globalCompositeOperation = 'source-over';
    if (rain) { g.strokeStyle = 'rgba(200,220,255,.35)'; g.lineWidth = 3; for (let i = 0; i < 60; i++) { const x = (H(i) * 2.6 - 0.8) * E.W + Math.sin(t) * 5, y = fr(H(i + 5) + t * 1.4) * E.H * 1.4 - E.H * 0.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 12, y + 60); g.stroke(); } }
  });
  layer(g, c2, 0.8, g => {                                                      // cabin: roof lining, rear window, back seat
    const rx = CX - V(420, 380), rw = V(840, 760), ry = VP - V(150, 200), rh = V(300, 400);
    g.fillStyle = '#1b1d2c'; g.beginPath(); g.rect(-E.W * 2, -E.H, E.W * 5, E.H * 3); g.roundRect(rx, ry, rw, rh, 50); g.fill('evenodd');
    K.box(g, rx, ry, rw, rh, null, 50, OL * 1.2); for (let k = 1; k < 5; k++) K.ln(g, [[rx + 40, ry + k * rh / 5], [rx + rw - 40, ry + k * rh / 5]], 2, 'rgba(255,90,70,.45)');   // defroster lines
    K.box(g, CX - 90, ry - 140, 180, 46, '#2c2f44', 20, OL * 0.6); K.box(g, CX - 60, ry - 132, 120, 30, '#fff3c8', 12, OL * 0.4);   // dome light
    K.box(g, CX - V(620, 520), back - V(150, 180), V(1240, 1040), V(210, 240), '#3a3f58', 60);                      // back seat back
    for (const d of [-0.33, 0, 0.33]) K.ln(g, [[CX + d * V(1240, 1040), back - V(130, 160)], [CX + d * V(1240, 1040), back]], 4, 'rgba(0,0,0,.35)');
    K.box(g, -E.W, back, E.W * 3, 160, '#30344a', 30);
  });
  if (o.behind) layer(g, c2, 1, o.behind);
  layer(g, c2, 0.95, g => {                                                     // driver's seat back + headrest (behind the driver)
    K.ln(g, [[driver.x - 40, seat - V(420, 470)], [driver.x - 40, seat - V(380, 430)]], 12, '#8a8fa3'); K.ln(g, [[driver.x + 40, seat - V(420, 470)], [driver.x + 40, seat - V(380, 430)]], 12, '#8a8fa3');
    K.box(g, driver.x - 90, seat - V(500, 560), 180, 110, '#454a64', 40); K.box(g, driver.x - V(170, 150), seat - V(400, 440), V(340, 300), V(460, 520), '#454a64', 60);
    for (const d of [-0.25, 0.25]) K.ln(g, [[driver.x + d * V(340, 300), seat - V(380, 420)], [driver.x + d * V(340, 300), seat]], 4, 'rgba(0,0,0,.3)');
  });
  const front = (g2 = g) => {
    layer(g2, c2, 0.95, g => {                                                  // empty front passenger seat (covers the back passenger a bit)
      const ft = seat - V(260, 290); K.ln(g, [[fx - 40, ft - 50], [fx - 40, ft + 10]], 12, '#8a8fa3'); K.ln(g, [[fx + 40, ft - 50], [fx + 40, ft + 10]], 12, '#8a8fa3');
      K.box(g, fx - 90, ft - 140, 180, 100, '#454a64', 40); K.box(g, fx - V(170, 150), ft, V(340, 300), V(460, 560), '#454a64', 60);
      for (const d of [-0.25, 0.25]) K.ln(g, [[fx + d * V(340, 300), ft + 20], [fx + d * V(340, 300), seat + 100]], 4, 'rgba(0,0,0,.3)');
    });
    layer(g2, c2, 1.05, g => {
      if (sp > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const u = fr(t * sp * 0.45), x = CX - E.W * 1.2 + u * E.W * 2.6, gr = g.createLinearGradient(x - 260, 0, x + 260, 0);   // passing street-light sweep
        gr.addColorStop(0, 'rgba(255,170,80,0)'); gr.addColorStop(0.5, 'rgba(255,170,80,.16)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gr; g.fillRect(x - 260, -E.H, 520, E.H * 3); g.restore(); }
      const dy = seat + V(70, 90); K.box(g, -E.W, dy, E.W * 3, E.H, '#262838', 30); K.ln(g, [[-E.W, dy + 22], [E.W * 2, dy + 22]], 4, '#3a3d52');   // dashboard
      const mx = CX + V(60, 40); K.box(g, mx - 90, dy - 70, 180, 76, '#16141a', 10, OL * 0.6); K.box(g, mx - 76, dy - 58, 152, 40, '#3a0a0e', 4, 0);   // taxi meter
      g.fillStyle = '#ff3b30'; g.font = '900 32px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$' + ((o.fare ?? 12.4) + (sp ? t * 0.1 : 0)).toFixed(2), mx, dy - 37); glow(g, mx, dy - 38, 120, '#ff3b30', 0.25);
      K.box(g, mx - 60, dy - 14, 120, 12, '#2a2833', 3, 0); g.fillStyle = '#ffd23f'; g.font = '900 11px Nunito'; g.fillText('HIRED', mx, dy - 8);
      const wy = seat + V(20, 30); g.lineWidth = 24 + OL * 2; g.strokeStyle = '#16141a'; g.beginPath(); g.ellipse(driver.x, wy, V(150, 135), V(58, 52), 0, 0, Math.PI * 2); g.stroke();   // steering wheel
      g.lineWidth = 24; g.strokeStyle = '#2a2a33'; g.stroke(); K.ln(g, [[driver.x, wy + 30], [driver.x, dy + 40]], 30); K.ln(g, [[driver.x, wy + 30], [driver.x, dy + 40]], 18, '#2a2a33'); K.el(g, driver.x, wy + 30, 26, 16, '#3a3a48', OL * 0.6);
      const my = wT + 40; K.ln(g, [[CX, wT - 20], [CX, my]], 10); K.box(g, CX - 110, my, 220, 50, '#2a2e3a', 14, OL * 0.8); K.box(g, CX - 98, my + 8, 196, 34, '#4a5a8a', 10, OL * 0.4);   // mirror
      const a = Math.sin(t * 2.2 + sw * 3) * 0.18 + sw * 0.35; g.save(); g.translate(CX + 50, my + 50); g.rotate(a); K.ln(g, [[0, 0], [0, 50]], 3);   // air freshener
      g.beginPath(); g.moveTo(0, 46); g.lineTo(26, 80); g.lineTo(12, 80); g.lineTo(30, 112); g.lineTo(-30, 112); g.lineTo(-12, 80); g.lineTo(-26, 80); g.closePath(); K.inkFill(g, '#3fb950', OL * 0.5); g.restore();
    });
    layer(g2, c2, 1.08, g => {                                                  // windshield glass, rain, wipers, yellow body, hood, roof sign
      const hole = () => { g.moveTo(CX - wtw, wT); g.lineTo(CX + wtw, wT); g.quadraticCurveTo(CX + wbw + 20, (wT + wB) / 2, CX + wbw, wB); g.quadraticCurveTo(CX, wB + 40, CX - wbw, wB); g.quadraticCurveTo(CX - wbw - 20, (wT + wB) / 2, CX - wtw, wT); g.closePath(); };
      g.save(); g.beginPath(); hole(); g.clip(); g.fillStyle = 'rgba(120,160,255,.06)'; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3);
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 26; for (const x of [CX - 260, CX + 340]) { g.beginPath(); g.moveTo(x, wT); g.lineTo(x - 160, wB); g.stroke(); }   // glass glare
      const wa = rain ? -0.05 - (0.5 - 0.5 * Math.cos(t * 2.8)) * 2.3 : -0.04, wl = V(420, 330);
      if (rain) for (let i = 0; i < 46; i++) { const x = CX + (H(i * 3) - 0.5) * 2 * wbw, v = 0.05 + H(i + 1) * 0.12, y = wT - 60 + fr(H(i + 2) + t * v) * (wB - wT + 120), r = 6 + H(i + 7) * 9, L = 30 + H(i + 4) * 90;
        g.strokeStyle = 'rgba(210,230,255,.28)'; g.lineWidth = r * 0.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + Math.sin(i) * 4, y - L); g.lineTo(x, y); g.stroke();
        g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(200,225,255,.5)'; g.fill(); g.strokeStyle = 'rgba(22,20,26,.35)'; g.lineWidth = 2; g.stroke(); K.el(g, x - r * 0.3, y - r * 0.35, r * 0.22, r * 0.22, 'rgba(255,255,255,.9)', 0); }
      if (rain) for (let i = 0; i < 70; i++) K.el(g, CX + (H(i + 50) - 0.5) * 2 * wbw, wT + H(i + 80) * (wB - wT), 2.5, 3, 'rgba(220,235,255,.55)', 0);
      g.restore();
      for (const [px, py] of [[CX - V(380, 330), wB - 30], [CX + V(80, 20), wB - 30]]) { g.save(); g.translate(px, py); g.rotate(wa); K.ln(g, [[0, 0], [wl * 0.25, -8], [wl, -6]], 16); K.ln(g, [[0, 0], [wl * 0.25, -8], [wl, -6]], 8, '#2a2a33'); K.ln(g, [[wl * 0.18, 4], [wl * 1.02, 2]], 7, '#16141a'); g.restore(); K.el(g, px, py, 16, 16, '#2a2a33', OL * 0.6); }
      g.fillStyle = '#ffc61a'; g.beginPath(); g.rect(-E.W * 2, -E.H, E.W * 5, E.H * 3); hole(); g.fill('evenodd'); g.beginPath(); hole(); K.inkFill(g, null, OL * 1.4);   // yellow body
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-E.W * 2, wT - 70, E.W * 5, 30);
      for (let k = 0, y = wB + 70; k < 2; k++) for (let x = -E.W, c = 0; x < E.W * 2; x += 40, c++) { g.fillStyle = (c + k) % 2 ? '#16141a' : '#ffffff'; g.fillRect(x, y + k * 40, 40, 40); }   // checker stripe on the hood
      K.ln(g, [[-E.W, wB + 70], [E.W * 2, wB + 70]], OL); K.ln(g, [[-E.W, wB + 150], [E.W * 2, wB + 150]], OL);
      const sy = wT - V(150, 170); g.beginPath(); g.moveTo(CX - 170, sy + 90); g.lineTo(CX - 140, sy); g.lineTo(CX + 140, sy); g.lineTo(CX + 170, sy + 90); g.closePath(); K.inkFill(g, '#fff2a8', OL);   // TAXI roof sign
      glow(g, CX, sy + 45, 360, '#ffd23f', 0.45 + 0.05 * Math.sin(t * 5)); g.fillStyle = '#16141a'; g.font = '900 64px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', CX, sy + 48);
      if (rain) { g.fillStyle = 'rgba(220,235,255,.6)'; for (let i = 0; i < 24; i++) { const x = (H(i + 30) * 2.6 - 0.8) * E.W, y = fr(H(i + 33) + t * 1.8) * E.H * 1.3 - E.H * 0.15; if (y < wT - 20 || y > wB + 20) g.fillRect(x, y, 3, 34); } }
    });
  };
  return { GY, CX, cam: c2, seat, driver, passenger, front };
}
