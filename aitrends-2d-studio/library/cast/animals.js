// library/cast/animals.js — cartoon ANIMAL characters in the toon2d house look (flat colours, thick ink outlines,
// big white eyes with dot pupils, eyelids for half-lidded looks, expressive mouths). Deterministic from o.t.
//
//   drawLion(g, { x, y, s, facing, t, expr, talk, bib, pose, blink, look, shadow })   -> { head: [hx, hy, r] }
//   drawParrot(g, { x, y, s, facing, t, color, wing, accent, glasses, old, expr, talk, prop, pose, blink, look, shadow }) -> { head }
//   animalFace(g, kind, x, y, size, o)  // close-up: head (radius ≈ size) centred at (x, y); kind 'lion' | 'parrot'
//
// Local space (like drawToon): feet / perch line on y = 0, up is -y, the animal faces +x (facing:-1 mirrors).
// Lion at s = 1: ~355 long, ~330 tall standing (mane top), ~370 tall sitting.  Parrot at s = 1: ~245 tall + tail below the perch.
import { clamp, noise, shade, mix, alpha, rgb, rr } from '/engine/core.js';
import { INK, OL } from '/engine/toon2d.js';

const PI = Math.PI, TAU = PI * 2;
const MOUTH_IN = '#7a1b22', TONGUE = '#ee7f86', BLUSH = '#ff8f9a', TEAR = '#7cc8ff';

// ---------- tiny drawing helpers (same conventions as toon2d) ----------
function line(g, pts, w, c = INK) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); }
function ink(g, fill, ol = OL) { if (fill) { g.fillStyle = fill; g.fill(); } if (ol) { g.strokeStyle = INK; g.lineWidth = ol; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } }
function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); }
function tube(g, pts, w, fill, ol = OL) { line(g, pts, w + ol * 2, INK); line(g, pts, w, fill); }
function bez(p0, p1, p2, p3, n = 16) { const out = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; out.push([v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]); } return out; }
function hue(c) { const [r, g, b] = rgb(c).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; }

// ---------- eyes & brows (a copy of the toon2d face language, with a fur-coloured lid) ----------
// eyes: [[x, y, w, h]]; ex.eyes: open | wide | half | squint | fierce | sad | happy | closed ; ex.lid (extra droop 0..1)
function drawEyes(g, eyes, ex, o, lidCol, lw) {
  const look = o.look || ex.look || [0, 0];
  eyes.forEach(([x, ey, w, h], i) => {
    const kind = ex.eyes, inner = i ? -1 : 1;      // inner side direction (+x for the back eye)
    if (o.blink || kind === 'closed') { g.strokeStyle = INK; g.lineWidth = lw * 1.3; g.beginPath(); g.arc(x, ey - h * 0.1, w * 0.9, 0.15 * PI, 0.85 * PI); g.stroke(); return; }
    if (kind === 'happy') { g.strokeStyle = INK; g.lineWidth = lw * 1.4; g.beginPath(); g.arc(x, ey + h * 0.35, w * 0.85, 1.15 * PI, 1.85 * PI); g.stroke(); return; }
    ell(g, x, ey, w, h); ink(g, '#ffffff', lw);
    const pr = (kind === 'wide' ? 0.3 : 0.42) * w;
    const px = x + look[0] * (w - pr) * 0.75 + w * 0.06, py = ey + look[1] * (h - pr) * 0.6 + (kind === 'sad' ? h * 0.2 : 0) + (kind === 'fierce' ? h * 0.12 : 0);
    ell(g, px, py, pr, pr * 1.08); g.fillStyle = INK; g.fill();
    ell(g, px - pr * 0.35, py - pr * 0.4, pr * 0.32, pr * 0.32); g.fillStyle = '#fff'; g.fill();
    let lid = { half: 0.45, squint: 0.55, sad: 0.25, fierce: 0.32 }[kind] || 0; lid = Math.max(lid, ex.lid || 0);
    const tilt = (ex.lidTilt ?? (kind === 'fierce' ? 0.28 : kind === 'sad' ? -0.2 : 0)) * h;
    if (lid) {
      const yl = ey - h + h * 2 * lid, yo = yl - tilt, yi = yl + tilt;          // outer / inner end of the lid line
      const xo = x - inner * w * 1.05, xi = x + inner * w * 1.05;
      g.save(); ell(g, x, ey, w, h); g.clip(); g.fillStyle = lidCol;
      g.beginPath(); g.moveTo(xo, ey - h - 4); g.lineTo(xi, ey - h - 4); g.lineTo(xi, yi); g.lineTo(xo, yo); g.closePath(); g.fill();
      if (kind === 'squint') g.fillRect(x - w - 2, ey + h * 0.55, w * 2 + 4, h);
      g.restore();
      line(g, [[xo, yo], [xi, yi]], lw * 1.1);
      if (kind === 'squint') line(g, [[x - w, ey + h * 0.55], [x + w, ey + h * 0.55]], lw);
      ell(g, x, ey, w, h); ink(g, null, lw);
    }
  });
}
function drawBrows(g, eyes, ex, r, lw, o = {}) {
  eyes.forEach(([x, ey, w, h], i) => {
    const inner = i ? -1 : 1, bw = w * 1.05;
    let a = 0, y = ey - h - r * 0.1, curve = 0;
    switch (ex.brows) {
      case 'raised': y -= r * 0.08; curve = -r * 0.07; break;
      case 'worried': case 'sad': a = -0.32 * inner; y -= r * 0.02; break;
      case 'angry': a = 0.42 * inner; y += r * 0.05; break;
      case 'one': if (i) { y -= r * 0.1; curve = -r * 0.06; } else a = 0.18 * inner; break;
      case 'none': return;
    }
    const dx = Math.cos(a) * bw, dy = Math.sin(a) * bw;
    if (o.bushy) {                                   // old parrot: fluffy grey brows
      const c = o.bushy, pts = [-1.15, -0.55, 0, 0.55, 1.1].map((u, k) => [x + dx * u, y + dy * u + curve * (1 - u * u) * 0.5 - r * 0.02, r * (0.07 + ((k * 3) % 4) * 0.012)]);
      for (const [bx, by, br] of pts) { ell(g, bx, by, br + lw * 0.8, br * 0.85 + lw * 0.8); g.fillStyle = INK; g.fill(); }
      for (const [bx, by, br] of pts) { ell(g, bx, by, br, br * 0.85); g.fillStyle = c; g.fill(); }
      const [ox, oy] = pts[i ? 4 : 0];                         // a stray wispy hair at the outer end
      g.strokeStyle = INK; g.lineWidth = lw * 0.7; g.beginPath(); g.moveTo(ox, oy - r * 0.04); g.quadraticCurveTo(ox - inner * r * 0.12, oy - r * 0.14, ox - inner * r * 0.16, oy - r * 0.06); g.stroke();
      return;
    }
    g.strokeStyle = INK; g.lineWidth = lw * 1.5; g.beginPath(); g.moveTo(x - dx, y - dy); g.quadraticCurveTo(x, y + curve - r * 0.02, x + dx, y + dy); g.stroke();
  });
}
function blush(g, eyes, r) { for (const [x, ey, w, h] of eyes) { ell(g, x, ey + h + r * 0.1, w * 0.75, w * 0.35); g.fillStyle = alpha(BLUSH, 0.55); g.fill(); } }

// ======================================================================================
// LION
// ======================================================================================
export const LION_EXPR = {
  neutral:   { eyes: 'open', brows: 'flat', mouth: 'w' },
  smile:     { eyes: 'open', brows: 'raised', mouth: 'smile', blush: true },
  happy:     { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: true },
  hungry:    { eyes: 'half', brows: 'raised', mouth: 'lick', look: [0.55, -0.25], drool: true },
  roar:      { eyes: 'fierce', brows: 'angry', mouth: 'roar' },
  angry:     { eyes: 'fierce', brows: 'angry', mouth: 'w' },
  surprised: { eyes: 'wide', brows: 'raised', mouth: 'o' },
  sad:       { eyes: 'sad', brows: 'sad', mouth: 'w' },
};
const LION = { fur: '#f2ac45', belly: '#fbd99a', face: '#f7b94f', muzzle: '#fff0cf', mane: '#b8562b', mane2: '#dd7f35', tuft: '#9a4420', nose: '#5a2a22', ear: '#c96a3a' };
const LION_HEAD = { stand: [112, -232, 60], sit: [40, -268, 60] };

function mane(g, hx, hy, r, t, C) {
  for (const [Rm, n, c, off] of [[1.74, 15, C.mane, 0], [1.44, 13, C.mane2, 0.5]]) {
    const P = (a, rad) => [hx + Math.cos(a) * rad, hy + r * 0.14 + Math.sin(a) * rad * 1.05];
    g.beginPath();
    const strands = [];
    for (let i = 0; i < n; i++) {
      const a0 = ((i + off) / n) * TAU - PI / 2, a1 = ((i + 1 + off) / n) * TAU - PI / 2, am = (a0 + a1) / 2;
      const sw = Math.sin(t * 2.2 + i * 1.7) * 0.05, Rb = Rm * 0.8 * r, Rt = Rm * r * (1 + ((i * 7) % 3) * 0.04);
      const b0 = P(a0, Rb), b1 = P(a1, Rb), tip = P(am + 0.16 + sw, Rt);
      if (!i) g.moveTo(...b0);
      const c1 = P(a0 + 0.02, Rt * 1.02), c2 = P(am + 0.22 + sw, Rb * 1.0);
      g.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]); g.quadraticCurveTo(c2[0], c2[1], b1[0], b1[1]);
      strands.push([P(am - 0.05, Rb * 0.92), P(am + 0.06 + sw, Rt * 0.86)]);
    }
    g.closePath(); ink(g, c, OL);
    for (const [a, b] of strands) line(g, [a, b], 3, alpha(INK, 0.35));
  }
}
function lionBib(g, hx, hy, r, t) {
  g.save(); g.translate(hx, hy + r * 0.7); g.rotate(Math.sin(t * 2.1) * 0.03);
  const path = () => { g.beginPath(); g.moveTo(-r * 0.66, 0); g.quadraticCurveTo(0, r * 0.32, r * 0.66, 0); g.bezierCurveTo(r * 0.82, r * 0.4, r * 0.95, r * 0.9, r * 0.82, r * 1.18);
    g.quadraticCurveTo(0, r * 1.42, -r * 0.82, r * 1.18); g.bezierCurveTo(-r * 0.95, r * 0.9, -r * 0.82, r * 0.4, -r * 0.66, 0); g.closePath(); };
  path(); g.fillStyle = '#ffffff'; g.fill();
  g.save(); path(); g.clip(); g.strokeStyle = '#e23b35'; g.lineWidth = r * 0.2; path(); g.stroke(); g.restore();
  path(); ink(g, null, OL);
  // fork & knife
  const cy = r * 0.78, k = r * 0.012;
  g.save(); g.translate(-r * 0.15, cy); g.rotate(-0.12);
  line(g, [[0, -24 * k], [0, 26 * k]], 6 * k, '#9aa3ad'); for (const dx of [-6, 0, 6]) line(g, [[dx * k, -28 * k], [dx * k, -12 * k]], 3.5 * k, '#9aa3ad');
  line(g, [[-6 * k, -12 * k], [6 * k, -12 * k]], 3.5 * k, '#9aa3ad'); g.restore();
  g.save(); g.translate(r * 0.15, cy); g.rotate(0.12);
  line(g, [[0, -4 * k], [0, 26 * k]], 6 * k, '#9aa3ad'); g.beginPath(); g.moveTo(-3 * k, 0); g.lineTo(-3 * k, -28 * k); g.quadraticCurveTo(6 * k, -22 * k, 4 * k, 0); g.closePath(); g.fillStyle = '#9aa3ad'; g.fill(); g.restore();
  // red ties at the neck corners
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * r * 0.66, 0); g.rotate(sx * (0.5 + Math.sin(t * 3 + sx) * 0.08)); ell(g, sx * r * 0.08, -r * 0.02, r * 0.11, r * 0.06); ink(g, '#e23b35', OL * 0.6); line(g, [[0, 0], [sx * r * 0.06, r * 0.2]], r * 0.05, '#e23b35'); g.restore(); }
  g.restore();
}
function lionHead(g, hx, hy, r, o, ex, C, t) {
  const lw = r * 0.05, turn = 0.15, fx = hx + turn * r * 0.3;
  // ears
  for (const a of [-2.25, -0.88]) { const ex_ = hx + Math.cos(a) * r * 0.86, ey_ = hy + Math.sin(a) * r * 0.86; ell(g, ex_, ey_, r * 0.3, r * 0.3); ink(g, C.face); ell(g, ex_, ey_ + r * 0.03, r * 0.15, r * 0.15); g.fillStyle = C.ear; g.fill(); }
  // head
  ell(g, hx, hy, r * 1.02, r * 0.95); ink(g, C.face);
  // cheek fluff tufts
  for (const sx of [-1, 1]) { g.beginPath(); const bx = hx + sx * r * 0.92, by = hy + r * 0.25; g.moveTo(bx, by - r * 0.3); g.lineTo(bx + sx * r * 0.22, by - r * 0.08); g.lineTo(bx + sx * 0.02 * r, by + r * 0.02); g.lineTo(bx + sx * r * 0.17, by + r * 0.2); g.lineTo(bx - sx * r * 0.08, by + r * 0.38); g.fillStyle = C.face; g.fill(); g.stroke(); }
  const ew = r * 0.235, eh = r * (ex.eyes === 'wide' ? 0.32 : 0.28), gap = r * 0.36, ey = hy - r * 0.2;
  const eyes = [[fx - gap * 0.96, ey, ew * 0.94, eh * 0.94], [fx + gap * 1.02, ey, ew, eh]];
  drawEyes(g, eyes, ex, o, C.face, lw);
  drawBrows(g, eyes, ex, r, lw);
  if (ex.blush) blush(g, eyes, r);
  // mouth (behind the muzzle)
  const talk = clamp(o.talk || 0), mT = hy + r * 0.36;
  let mouth = ex.mouth; if (talk > 0.04 && mouth !== 'roar') mouth = mouth === 'smile' ? 'smile' : 'talk';
  if (mouth === 'roar') {
    const o2 = 0.85 + 0.15 * Math.sin(t * 9) * (o.talk ?? 1);
    const path = () => { g.beginPath(); g.moveTo(fx - r * 0.42, hy + r * 0.3); g.quadraticCurveTo(fx, hy + r * 0.18, fx + r * 0.42, hy + r * 0.3);
      g.bezierCurveTo(fx + r * 0.6, hy + r * (0.3 + 0.55 * o2), fx + r * 0.32, hy + r * (0.3 + 0.95 * o2), fx, hy + r * (0.3 + 0.95 * o2));
      g.bezierCurveTo(fx - r * 0.32, hy + r * (0.3 + 0.95 * o2), fx - r * 0.6, hy + r * (0.3 + 0.55 * o2), fx - r * 0.42, hy + r * 0.3); g.closePath(); };
    path(); g.save(); g.fillStyle = MOUTH_IN; g.fill(); g.clip();
    ell(g, fx, hy + r * (0.55 + 0.3 * o2), r * 0.18, r * 0.16); g.fillStyle = shade(MOUTH_IN, -0.35); g.fill();
    ell(g, fx, hy + r * (0.32 + 0.98 * o2), r * 0.36, r * 0.26); ink(g, TONGUE, lw * 0.7);
    const fang = (x, y0, len, dir) => { g.beginPath(); g.moveTo(x - r * 0.07, y0); g.quadraticCurveTo(x - r * 0.03, y0 + dir * len * 0.7, x + r * 0.01, y0 + dir * len); g.quadraticCurveTo(x + r * 0.05, y0 + dir * len * 0.5, x + r * 0.07, y0); g.closePath(); ink(g, '#ffffff', lw * 0.7); };
    for (const sx of [-1, 1]) { fang(fx + sx * r * 0.27, hy + r * 0.3, r * 0.3, 1); fang(fx + sx * r * 0.25, hy + r * (0.3 + 0.88 * o2), r * 0.22, -1); }
    for (const dx of [-0.1, 0, 0.1]) { ell(g, fx + dx * r, hy + r * 0.44, r * 0.05, r * 0.06); ink(g, '#ffffff', lw * 0.5); }
    g.restore(); path(); ink(g, null, OL * 0.9);
  } else if (mouth === 'smile') {
    const d = 0.32 + 0.2 * talk;
    g.beginPath(); g.moveTo(fx - r * 0.32, mT); g.quadraticCurveTo(fx, mT + r * d * 2, fx + r * 0.32, mT); g.closePath();
    g.save(); g.fillStyle = MOUTH_IN; g.fill(); g.clip(); ell(g, fx, mT + r * d * 1.05, r * 0.2, r * 0.12); g.fillStyle = TONGUE; g.fill(); g.restore();
    g.beginPath(); g.moveTo(fx - r * 0.32, mT); g.quadraticCurveTo(fx, mT + r * d * 2, fx + r * 0.32, mT); g.closePath(); ink(g, null, lw);
  } else if (mouth === 'talk') {
    const w = r * 0.2 * (0.85 + 0.3 * (noise(t * 9, 4) * 0.5 + 0.5)), h = r * (0.1 + 0.36 * talk);
    g.beginPath(); g.moveTo(fx - w, mT); g.quadraticCurveTo(fx, mT - r * 0.04, fx + w, mT); g.bezierCurveTo(fx + w * 1.1, mT + h * 1.3, fx - w * 1.1, mT + h * 1.3, fx - w, mT); g.closePath();
    g.save(); g.fillStyle = MOUTH_IN; g.fill(); g.clip(); ell(g, fx, mT + h * 1.05, w * 0.7, h * 0.35); g.fillStyle = TONGUE; g.fill(); g.restore();
    g.beginPath(); g.moveTo(fx - w, mT); g.quadraticCurveTo(fx, mT - r * 0.04, fx + w, mT); g.bezierCurveTo(fx + w * 1.1, mT + h * 1.3, fx - w * 1.1, mT + h * 1.3, fx - w, mT); g.closePath(); ink(g, null, lw);
  } else if (mouth === 'o') {
    ell(g, fx, hy + r * 0.6, r * 0.1, r * 0.13); ink(g, MOUTH_IN, lw);
  }
  // muzzle: two puffs (their lower edges make the cat "w" mouth)
  const my = hy + r * 0.3 - (mouth === 'roar' ? r * 0.03 : 0);
  for (const sx of [-1, 1]) { ell(g, fx + sx * r * 0.165, my, r * 0.22, r * 0.17); ink(g, C.muzzle, lw); }
  for (const sx of [-1, 1]) { ell(g, fx + sx * r * 0.165, my, r * 0.22 - lw / 2, r * 0.17 - lw / 2); g.fillStyle = C.muzzle; g.fill(); }
  line(g, [[fx, hy + r * 0.2], [fx, my + r * 0.07]], lw);
  // whisker dots + whiskers
  for (const sx of [-1, 1]) {
    for (const [dx, dy] of [[0.12, 0.27], [0.21, 0.31], [0.14, 0.36]]) { ell(g, fx + sx * dx * r, hy + dy * r, r * 0.022, r * 0.022); g.fillStyle = alpha(INK, 0.7); g.fill(); }
    for (const [a, l] of [[-0.18, 0.62], [0.02, 0.66], [0.22, 0.58]]) { const x0 = fx + sx * r * 0.34, y0 = hy + r * 0.32; const ang = sx > 0 ? a : PI - a, sw = Math.sin(t * 2 + a * 9) * 0.03; line(g, [[x0, y0], [x0 + Math.cos(ang + sw) * r * l, y0 + Math.sin(ang + sw) * r * l]], lw * 0.55); }
  }
  // tongue licking the lips
  if (mouth === 'lick') {
    line(g, [[fx - r * 0.3, my + r * 0.1], [fx - r * 0.2, my + r * 0.18]], lw * 0.9);
    const u = Math.sin(t * 3.2) * 0.5 + 0.5, tx = fx + r * (0.02 + 0.2 * u), ty = my + r * (0.17 - 0.06 * u);
    g.save(); g.translate(tx, ty); g.rotate(-0.25 - u * 0.5); g.beginPath(); g.moveTo(-r * 0.12, -r * 0.02); g.bezierCurveTo(-r * 0.14, r * 0.2, r * 0.16, r * 0.22, r * 0.14, -r * 0.02); g.closePath(); ink(g, TONGUE, lw); line(g, [[0, r * 0.01], [0, r * 0.1]], lw * 0.6, shade(TONGUE, -0.3)); g.restore();
    if (ex.drool) { const k = (t * 0.6) % 1, dy = r * (0.05 + 0.12 * k); g.beginPath(); g.moveTo(fx - r * 0.23, my + r * 0.16); g.quadraticCurveTo(fx - r * 0.29, my + r * 0.2 + dy, fx - r * 0.24, my + r * 0.24 + dy); g.quadraticCurveTo(fx - r * 0.18, my + r * 0.2 + dy, fx - r * 0.22, my + r * 0.16); g.closePath(); ink(g, alpha(TEAR, 0.85), lw * 0.6); }
  }
  // nose
  g.beginPath(); g.moveTo(fx - r * 0.15, hy + r * 0.08); g.quadraticCurveTo(fx, hy + r * 0.03, fx + r * 0.15, hy + r * 0.08); g.quadraticCurveTo(fx + r * 0.12, hy + r * 0.18, fx, hy + r * 0.23); g.quadraticCurveTo(fx - r * 0.12, hy + r * 0.18, fx - r * 0.15, hy + r * 0.08); g.closePath(); ink(g, C.nose, lw);
  ell(g, fx - r * 0.05, hy + r * 0.1, r * 0.045, r * 0.025, -0.2); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
}
function lionTail(g, pts, t, C) {
  tube(g, pts, 13, C.fur);
  const [x, y] = pts[pts.length - 1], [px, py] = pts[pts.length - 3], a = Math.atan2(y - py, x - px);
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(-6, -10); g.quadraticCurveTo(10, -26, 22, -14); g.quadraticCurveTo(44, -16, 40, -2 + Math.sin(t * 4) * 3); g.quadraticCurveTo(46, 12, 26, 14); g.quadraticCurveTo(10, 26, -6, 10); g.closePath(); ink(g, C.tuft, OL * 0.9);
  line(g, [[6, -4], [26, -4]], 2.5, alpha(INK, 0.35)); line(g, [[6, 5], [24, 7]], 2.5, alpha(INK, 0.35));
  g.restore();
}
function lionLeg(g, top, bot, fill, paw = true) {
  tube(g, [top, bot], 44, fill);
  if (paw) { ell(g, bot[0] + 10, bot[1] + 2, 30, 15); ink(g, fill); for (const dx of [2, 16]) line(g, [[bot[0] + dx, bot[1] + 6], [bot[0] + dx, bot[1] + 15]], 3.5); }
}

export function drawLion(g, o = {}) {
  const s = o.s ?? 1, f = o.facing ?? 1, t = o.t ?? 0, pose = o.pose === 'sit' ? 'sit' : 'stand';
  const C = { ...LION, ...(o.colors || {}) };
  if (o.fur) C.fur = o.fur; if (o.mane) { C.mane = o.mane; C.mane2 = shade(o.mane, 0.2); }
  const ex = { ...(LION_EXPR[o.expr] || LION_EXPR.neutral), ...(o.override || {}) };
  const br = Math.sin(t * 2.2);
  let [hx, hy, r] = LION_HEAD[pose]; hy += br * 1.5 + (ex.mouth === 'roar' ? -6 : 0); hx += ex.mouth === 'roar' ? 4 : 0;
  g.save(); g.translate(o.x ?? 0, o.y ?? 0);
  if (o.shadow !== false) { g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(pose === 'sit' ? 0 : -5 * f, 4, (pose === 'sit' ? 120 : 190) * s, 16 * s, 0, 0, TAU); g.fill(); }
  g.scale(s * f, s);
  const far = shade(C.fur, -0.12), sw = Math.sin(t * 2.2) * 22;
  if (pose === 'stand') {
    lionLeg(g, [-80, -115], [-78, -20], far); lionLeg(g, [80, -115], [88, -20], far);
    lionTail(g, bez([-132, -150], [-200, -150], [-205 + sw * 0.3, -250], [-168 + sw, -282]), t, C);
    ell(g, -10, -140, 134, 64 * (1 + br * 0.012)); ink(g, C.fur);
    g.save(); ell(g, -10, -140, 134 - 3, 64 - 3); g.clip(); ell(g, 5, -82, 100, 26); g.fillStyle = C.belly; g.fill(); g.restore();
    g.strokeStyle = INK; g.lineWidth = OL * 0.7; g.beginPath(); g.arc(-92, -122, 52, -2.7, -0.55); g.stroke();
    lionLeg(g, [-102, -110], [-108, -20], C.fur); lionLeg(g, [50, -110], [56, -20], C.fur);
  } else {
    lionTail(g, bez([-100, -34], [-170, -6], [-10, 8], [75 + sw * 0.4, -10 - Math.abs(sw) * 0.5]), t, C);
    ell(g, -45, -74, 80, 72); ink(g, C.fur);
    lionLeg(g, [62, -120], [72, -20], far);
    ell(g, 25, -152, 60, 102, 0.12); ink(g, C.fur);
    g.save(); ell(g, 25, -152, 57, 99, 0.12); g.clip(); ell(g, 52, -130, 30, 70, 0.12); g.fillStyle = C.belly; g.fill(); g.restore();
    g.strokeStyle = INK; g.lineWidth = OL * 0.7; g.beginPath(); g.arc(-40, -66, 50, -2.4, -0.35); g.stroke();
    ell(g, -8, -14, 40, 16); ink(g, C.fur); for (const dx of [-2, 12]) line(g, [[dx, -8], [dx, 1]], 3.5);
    lionLeg(g, [30, -112], [36, -20], C.fur);
    g.save(); ell(g, 25, -152, 57, 99, 0.12); g.clip(); line(g, [[30, -150], [33, -60]], 44, C.fur); g.restore();
    line(g, [[54, -120], [56, -64]], 3, alpha(INK, 0.3));
  }
  mane(g, hx, hy, r, t, C);
  if (o.bib) lionBib(g, hx, hy, r, t);
  lionHead(g, hx, hy, r, o, ex, C, t);
  g.restore();
  return { head: [(o.x ?? 0) + hx * s * f, (o.y ?? 0) + hy * s, r * s] };
}

// ======================================================================================
// PARROT
// ======================================================================================
export const PARROT_EXPR = {
  neutral:   { eyes: 'open', brows: 'flat', beak: 0, corner: 0 },
  happy:     { eyes: 'happy', brows: 'raised', beak: 0.35, corner: 1, blush: true },
  grumpy:    { eyes: 'half', brows: 'angry', beak: 0, corner: -1 },
  smug:      { eyes: 'half', brows: 'one', beak: 0, corner: 1, look: [0.4, 0] },
  surprised: { eyes: 'wide', brows: 'raised', beak: 0.55, corner: 0 },
  angry:     { eyes: 'fierce', brows: 'angry', beak: 0.3, corner: -1 },
  sad:       { eyes: 'sad', brows: 'sad', beak: 0, corner: -1 },
};
const P_HEAD = [12, -192, 52];
const P_SKIN = '#e9d3c3';

// a wing in its own frame: root at (0,0), reaching along +x; feather tips on the +y edge
function wing(g, root, ang, len, wid, fill, tip, o = {}) {
  g.save(); g.translate(root[0], root[1]); g.rotate(ang); if (o.flip) g.scale(1, -1);
  const tips = [[1.06, 0], [0.86, 0.3], [0.71, 0.48], [0.56, 0.62]], notches = [[0.8, 0.12], [0.65, 0.3], [0.5, 0.45]];
  if (o.old) tips[2] = [0.6, 0.4];                                  // a missing feather
  const path = () => {
    g.beginPath(); g.moveTo(0, -wid * 0.45);
    g.bezierCurveTo(len * 0.35, -wid * 0.75, len * 0.8, -wid * 0.4, len, 0);
    for (let k = 0; k < 3; k++) { const n = notches[k], tp = tips[k + 1]; g.quadraticCurveTo(len * (n[0] + 0.04), wid * (n[1] - 0.06), len * n[0], wid * n[1]); g.quadraticCurveTo(len * (tp[0] + 0.02), wid * (tp[1] - 0.02), len * tp[0], wid * tp[1]); }
    g.bezierCurveTo(len * 0.35, wid * 0.66, len * 0.1, wid * 0.55, 0, wid * 0.45);
    g.quadraticCurveTo(-wid * 0.5, 0, 0, -wid * 0.45); g.closePath();
  };
  path(); g.fillStyle = fill; g.fill();
  g.save(); path(); g.clip(); g.fillStyle = tip; g.beginPath(); g.moveTo(len * 0.62, -wid); g.quadraticCurveTo(len * 0.5, 0, len * 0.4, wid); g.lineTo(len * 1.2, wid); g.lineTo(len * 1.2, -wid); g.closePath(); g.fill();
  if (o.shoulder) { ell(g, len * 0.12, -wid * 0.1, len * 0.18, wid * 0.42); g.fillStyle = o.shoulder; g.fill(); }
  g.restore();
  for (const n of notches) line(g, [[len * n[0], wid * n[1]], [len * (n[0] - 0.22), wid * (n[1] - 0.18)]], 3, alpha(INK, 0.45));
  line(g, [[len * 0.2, -wid * 0.05], [len * 0.55, -wid * 0.12]], 3, alpha(INK, 0.25));
  path(); ink(g, null, OL);
  g.restore();
  return [root[0] + Math.cos(ang) * len, root[1] + Math.sin(ang) * len];
}
function mug(g, x, y, sz, t, steam = true) {
  g.save(); g.translate(x, y);
  g.beginPath(); g.arc(sz * 0.55, -sz * 0.55, sz * 0.28, -PI * 0.5, PI * 0.5); g.strokeStyle = INK; g.lineWidth = sz * 0.16 + OL * 1.2; g.stroke(); g.strokeStyle = '#f4f0e8'; g.lineWidth = sz * 0.16; g.stroke();
  rr(g, -sz * 0.5, -sz * 1.1, sz, sz * 1.1, sz * 0.14); ink(g, '#f4f0e8', OL * 0.8);
  g.save(); rr(g, -sz * 0.5, -sz * 1.1, sz, sz * 1.1, sz * 0.14); g.clip(); g.fillStyle = '#e8453c'; g.fillRect(-sz, -sz * 0.7, sz * 2, sz * 0.26); g.restore();
  rr(g, -sz * 0.5, -sz * 1.1, sz, sz * 1.1, sz * 0.14); ink(g, null, OL * 0.8);
  ell(g, 0, -sz * 1.06, sz * 0.4, sz * 0.09); g.fillStyle = '#5a3420'; g.fill();
  if (steam) for (let k = 0; k < 3; k++) {
    const ph = (t * 0.7 + k / 3) % 1, a = Math.sin(ph * PI) * 0.8, x0 = (k - 1) * sz * 0.28, y0 = -sz * 1.2 - ph * sz * 0.5;
    g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = sz * 0.1; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= 10; i++) { const u = i / 10, xx = x0 + Math.sin(u * 5 + t * 3 + k * 2) * sz * 0.12, yy = y0 - u * sz * 0.9; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
  }
  g.restore();
}
function leaf(g, x, y, ang, len, wid, fill, lw = OL) {
  g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -wid, len, 0); g.quadraticCurveTo(len * 0.5, wid, 0, 0); g.closePath(); ink(g, fill, lw);
  line(g, [[len * 0.12, 0], [len * 0.8, 0]], 2.5, alpha(INK, 0.3)); g.restore();
}

function parrotHead(g, hx, hy, r, o, ex, C, t) {
  const lw = r * 0.05, old = !!o.old;
  // crest (young) / scraggly feathers (old)
  if (!old) for (const [a, k] of [[-2.25, 0], [-1.95, 1], [-1.65, 2]]) leaf(g, hx - r * 0.25 + k * r * 0.12, hy - r * 0.78 + k * 2, a + Math.sin(t * 2 + k) * 0.05, r * (0.62 - k * 0.08), r * 0.15, k === 1 ? C.tip : C.body);
  ell(g, hx, hy, r, r); ink(g, C.body);
  if (old) {
    g.save(); ell(g, hx, hy, r - OL / 2, r - OL / 2); g.clip();
    g.beginPath(); g.ellipse(hx - r * 0.12, hy - r * 0.95, r * 0.8, r * 0.48, 0.1, 0, TAU); g.fillStyle = P_SKIN; g.fill(); g.strokeStyle = alpha(INK, 0.5); g.lineWidth = 3; g.stroke();
    for (const [dx, dy] of [[-0.35, -0.7], [-0.1, -0.78], [0.12, -0.66]]) { ell(g, hx + dx * r, hy + dy * r, r * 0.035, r * 0.03); g.fillStyle = alpha('#a07a68', 0.6); g.fill(); }
    g.restore();
    // three sad scraggly feathers on the bald top
    for (const [dx, a, l] of [[-0.42, -2.3, 0.42], [-0.12, -1.75, 0.5], [0.16, -1.2, 0.3]]) {
      const x0 = hx + dx * r, y0 = hy - Math.sqrt(1 - dx * dx) * r * 0.95, sw = Math.sin(t * 2.5 + dx * 9) * 0.1, L = r * l, W = r * 0.075;
      g.save(); g.translate(x0, y0); g.rotate(a + sw);
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.4, -W * 1.4, L * 0.8, -W * 0.2, L, W * 1.2); g.bezierCurveTo(L * 0.75, W * 0.9, L * 0.4, W * 1.1, 0, 0); g.closePath(); ink(g, mix(C.body, '#ffffff', 0.15), 3);
      line(g, [[L * 0.62, W * 0.2], [L * 0.75, -W * 0.7]], 2.5); g.restore();
    }
  } else {
    // soft lighter cheek
    ell(g, hx + r * 0.32, hy + r * 0.22, r * 0.36, r * 0.3); g.fillStyle = alpha('#ffffff', 0.18); g.fill();
  }
  // beak
  const open = clamp(Math.max(ex.beak || 0, clamp(o.talk || 0) * (0.75 + 0.25 * (noise(t * 9, 4) * 0.5 + 0.5)))), B = (x, y) => [hx + x * r, hy + y * r];
  const beakC = C.beak, pivotL = B(0.48, 0.22), pivotU = B(0.48, 0.02);
  if (open > 0.03) {                                                  // mouth inside
    const lt = B(0.92, 0.3);
    const a = open * 0.6, dx = lt[0] - pivotL[0], dy = lt[1] - pivotL[1], lx = pivotL[0] + dx * Math.cos(a) - dy * Math.sin(a), ly = pivotL[1] + dx * Math.sin(a) + dy * Math.cos(a);
    g.beginPath(); g.moveTo(...B(0.46, 0.14)); g.lineTo(...B(1.0, 0.16)); g.lineTo(lx, ly); g.lineTo(...B(0.48, 0.34)); g.closePath(); ink(g, MOUTH_IN, lw);
    ell(g, (pivotL[0] + lx) / 2 + r * 0.04, (pivotL[1] + ly) / 2 - r * 0.02, r * 0.11, r * 0.07, open * 0.5); g.fillStyle = '#d0606a'; g.fill();
  }
  // lower mandible
  g.save(); g.translate(...pivotL); g.rotate(open * 0.6); g.translate(-pivotL[0], -pivotL[1]);
  g.beginPath(); g.moveTo(...B(0.44, 0.2)); g.quadraticCurveTo(...B(0.78, 0.14), ...B(0.95, 0.27)); g.quadraticCurveTo(...B(0.8, 0.46), ...B(0.5, 0.42)); g.closePath(); ink(g, shade(beakC, -0.18), OL * 0.9);
  g.restore();
  // upper mandible (hooked)
  g.save(); g.translate(...pivotU); g.rotate(-open * 0.12); g.translate(-pivotU[0], -pivotU[1]);
  const up = () => { g.beginPath(); g.moveTo(...B(0.42, -0.16)); g.bezierCurveTo(...B(0.78, -0.42), ...B(1.28, -0.2), ...B(1.12, 0.42)); g.quadraticCurveTo(...B(1.06, 0.16), ...B(0.86, 0.17)); g.quadraticCurveTo(...B(0.62, 0.2), ...B(0.44, 0.24)); g.quadraticCurveTo(...B(0.36, 0.04), ...B(0.42, -0.16)); g.closePath(); };
  up(); g.fillStyle = beakC; g.fill();
  g.save(); up(); g.clip(); g.strokeStyle = alpha('#ffffff', 0.45); g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(...B(0.55, -0.16)); g.quadraticCurveTo(...B(0.85, -0.28), ...B(1.02, -0.06)); g.stroke(); g.restore();
  up(); ink(g, null, OL * 0.9);
  ell(g, ...B(0.6, -0.08), r * 0.035, r * 0.025); g.fillStyle = INK; g.fill();
  g.restore();
  // mouth corner (smile / frown) at the beak base
  if (ex.corner) { const c = ex.corner; g.strokeStyle = INK; g.lineWidth = lw * 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(...B(0.44, 0.24)); g.quadraticCurveTo(...B(0.34, 0.24 + 0.02 * c), ...B(0.27, 0.24 - 0.11 * c)); g.stroke(); }
  // eyes
  const ew = r * 0.22, eh = r * (ex.eyes === 'wide' ? 0.3 : 0.26), ey = hy - r * 0.24;
  const eyes = [[hx - r * 0.16, ey, ew * 0.86, eh * 0.9], [hx + r * 0.27, ey, ew, eh]];
  const e2 = { ...ex };
  if (old && !['happy', 'closed'].includes(ex.eyes)) { e2.lid = ex.eyes === 'wide' ? 0.12 : 0.42; if (ex.lidTilt == null && ex.eyes !== 'fierce') e2.lidTilt = -0.22; }
  if (old) for (const [x, y, w, h] of eyes) { g.strokeStyle = alpha(INK, 0.7); g.lineWidth = lw * 0.6; g.beginPath(); g.arc(x, y + h * 0.75, w * 0.85, 0.2 * PI, 0.8 * PI); g.stroke(); g.beginPath(); g.arc(x, y + h * 1.05, w * 0.6, 0.3 * PI, 0.7 * PI); g.stroke(); }
  drawEyes(g, eyes, e2, o, C.body, lw);
  drawBrows(g, eyes, ex, r, lw, old ? { bushy: '#e4e4dc' } : {});
  if (ex.blush) blush(g, eyes, r);
  if (o.glasses) {
    for (const [x, y, w, h] of eyes) { const rg = Math.max(w, h) * 1.3; ell(g, x, y, rg, rg); g.fillStyle = alpha('#cfe8ff', 0.18); g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 1.25; g.stroke(); g.strokeStyle = alpha('#ffffff', 0.7); g.lineWidth = lw * 0.6; g.beginPath(); g.arc(x, y, rg * 0.75, -2.4, -1.7); g.stroke(); }
    const [a, b] = eyes, ra = Math.max(a[2], a[3]) * 1.3, rb = Math.max(b[2], b[3]) * 1.3;
    g.strokeStyle = INK; g.lineWidth = lw * 1.2; g.beginPath(); g.moveTo(a[0] + ra, a[1] - r * 0.03); g.quadraticCurveTo((a[0] + ra + b[0] - rb) / 2, a[1] - r * 0.1, b[0] - rb, b[1] - r * 0.03); g.stroke();
    line(g, [[a[0] - ra, a[1]], [hx - r * 0.78, hy - r * 0.12]], lw * 1.1);
  }
}

export function drawParrot(g, o = {}) {
  const s = o.s ?? 1, f = o.facing ?? 1, t = o.t ?? 0, old = !!o.old, pose = o.pose || 'perch';
  const base = o.color || '#3fb950', h = hue(base);
  const body = old ? mix(base, '#8e978a', 0.62) : base;
  const C = {
    body, belly: shade(body, old ? 0.12 : 0.22),
    wing: o.wing || shade(body, -0.16),
    tip: o.accent ? (old ? mix(o.accent, '#8e978a', 0.55) : o.accent) : old ? mix(h > 60 && h < 190 ? '#2f6fd6' : '#ffd23f', '#8e978a', 0.55) : h > 60 && h < 190 ? '#2f6fd6' : h >= 190 && h < 260 ? '#ffd23f' : '#3fb950',
    beak: o.beak || (old ? '#d8c39c' : '#ffb52e'), feet: '#8d8996',
  };
  C.shoulder = o.shoulder || null;
  const ex = { ...(PARROT_EXPR[o.expr] || PARROT_EXPR.neutral), ...(o.override || {}) };
  const sway = Math.sin(t * 1.6) * 0.02;
  let [hx, hy, r] = P_HEAD; hy += Math.sin(t * 2.6) * 2; if (old) { hx += 3; hy += 6; }
  g.save(); g.translate(o.x ?? 0, o.y ?? 0);
  if (o.shadow) { g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(0, 4, 60 * s, 10 * s, 0, 0, TAU); g.fill(); }
  g.scale(s * f, s); g.rotate(sway);
  // tail feathers (hang below the perch)
  const ts = Math.sin(t * 1.7) * 0.04;
  leaf(g, -22, -52, 1.78 + ts, 118, 20, C.wing); leaf(g, -18, -50, 1.98 + ts, 112, 20, C.wing); leaf(g, -22, -52, 1.88 + ts, 128, 22, C.tip);
  // wings behind the body
  const flap = Math.sin(t * 7) * 0.14, mugAt = [];
  const backRoot = [-22, -162], frontRoot = [-2, -160];
  const backCoffee = o.prop === 'coffee' && pose === 'point';
  if (pose === 'wings') wing(g, backRoot, -2.2 - flap, 165, 66, shade(C.wing, -0.1), shade(C.tip, -0.1), { flip: true, old });
  else if (backCoffee) { const tp = wing(g, backRoot, -2.45 + Math.sin(t * 2) * 0.04, 100, 50, shade(C.wing, -0.1), shade(C.tip, -0.1), { flip: true, old }); mug(g, tp[0] + 4, tp[1] + 6, 30, t); }
  else wing(g, [-14, -152], 1.95, 118, 52, shade(C.wing, -0.12), shade(C.tip, -0.12), { old });
  // legs
  for (const lx of [-16, 14]) tube(g, [[lx, -44], [lx + 1, -10]], 10, C.feet, OL * 0.8);
  // body
  ell(g, -5, -108, 54, 80, 0.18); ink(g, C.body);
  g.save(); ell(g, -5, -108, 51, 77, 0.18); g.clip(); ell(g, 22, -86, 34, 62, 0.18); g.fillStyle = C.belly; g.fill();
  for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) { const x = 14 + j * 16 - k * 3, y = -120 + k * 22 + j * 8; g.strokeStyle = alpha(INK, 0.18); g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 7, 0.2 * PI, 0.8 * PI); g.stroke(); }
  g.restore();
  if (old) { // a couple of loose / missing feathers
    for (const [x, y, a] of [[40, -80, 0.2], [34, -62, 0.7], [-56, -120, 3.1]]) leaf(g, x, y, a, 18, 6, C.belly, 3);
    const fy = ((t * 0.35) % 1), fx_ = 70 + Math.sin(t * 2.2) * 18;           // one feather drifting down
    g.save(); g.globalAlpha *= Math.sin(fy * PI); leaf(g, fx_, -150 + fy * 150, 0.6 + Math.sin(t * 2.2) * 0.6, 22, 7, C.belly, 3); g.restore();
  }
  // toes gripping the perch
  for (const lx of [-16, 14]) { tube(g, [[lx, -8], [lx + 14, -6], [lx + 20, 4]], 8, C.feet, OL * 0.7); tube(g, [[lx, -8], [lx - 12, -4], [lx - 14, 5]], 8, C.feet, OL * 0.7); }
  // front wing
  const fw = pose === 'point' ? { ang: -0.12 + Math.sin(t * 3) * 0.04, len: 150, wid: 46 }
    : pose === 'wings' ? { ang: -0.95 + flap, len: 170, wid: 68, flip: true }
    : o.prop === 'coffee' ? { ang: 0.2 + Math.sin(t * 2) * 0.03, len: 92, wid: 50 }
    : { ang: 1.92, len: 122, wid: 54 };
  const tip = wing(g, frontRoot, fw.ang, fw.len, fw.wid, C.wing, C.tip, { flip: fw.flip, old, shoulder: C.shoulder });
  if (o.prop === 'coffee' && !backCoffee) mug(g, tip[0] - 4, tip[1] + 8, 30, t);
  parrotHead(g, hx, hy, r, o, ex, C, t);
  g.restore();
  // head position (rotation by sway is tiny; ignored)
  return { head: [(o.x ?? 0) + hx * s * f, (o.y ?? 0) + hy * s, r * s] };
}

// ======================================================================================
// CLOSE-UP
// ======================================================================================
// animalFace(g, 'lion' | 'parrot', x, y, size, o): draws the whole animal scaled so its head (radius ≈ size)
// is centred at (x, y); the body continues below and is cropped by the frame. o = the drawLion / drawParrot options.
export function animalFace(g, kind, x, y, size, o = {}) {
  const f = o.facing ?? 1;
  if (kind === 'parrot') {
    const [hx, hy0, r] = P_HEAD, hy = hy0 + (o.old ? 6 : 0), s = size / r, hxx = hx + (o.old ? 3 : 0);
    return drawParrot(g, { ...o, s, x: x - hxx * s * f, y: y - hy * s, shadow: false });
  }
  const pose = o.pose === 'stand' ? 'stand' : 'sit', [hx, hy, r] = LION_HEAD[pose], s = size / r;
  return drawLion(g, { ...o, pose, s, x: x - hx * s * f, y: y - hy * s, shadow: false });
}
