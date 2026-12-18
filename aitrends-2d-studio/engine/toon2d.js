// engine/toon2d.js — the CARTOON character rig: bright, flat, thick black outlines, big round heads with
// detailed expressive faces, hair, clothes and thin stick limbs (the "story skit" Reels look).
// It reuses the pose library of rig2d.js (POSES, posesAt, breathe, walkPose): any pose works here too.
// Local space: feet on y=0, up is -y, the figure faces +x (facing:-1 mirrors). Height ≈ 420 units at s = 1.
//
//   drawToon(g, { x, y, s, facing, pose, ch, expr, talk, blink, look:[x,y], front, alpha, shadow, prop })
//   toonFace(g, cx, cy, R, { ch, expr, talk, blink, look, front, tilt })   // close-up: head of radius R at (cx, cy)
//   ch (a character from cast.js) = { name, skin, hair, hairColor, top, color, color2, legs, shoes, accessory,
//          facial, lashes, lips, age, kid, build }   — see CHARACTER OPTIONS below.
import { E, clamp, lerp, noise, shade, mix, alpha, rr, ease } from './core.js';
import { POSES } from './rig2d.js';

export const INK = '#16141a';
export const OL = 6;                         // outline width (units at s = 1)
export const R = 74;                         // head radius
const K = 1.45;                              // POSES -> toon proportions
export const SKINS = { white: '#ffffff', toon: '#e4e5eb', light: '#f3d6bf', tan: '#dcae86', brown: '#a8714e', dark: '#6b4330' };
export const HAIR = { black: '#1b1a1f', brown: '#5a3a26', blonde: '#e8c165', red: '#c2512c', grey: '#b9b8c0', white: '#efeff2', blue: '#3a6ea5', pink: '#f29ac0' };
const MOUTH_IN = '#7a1b22', TONGUE = '#ee7f86', TEETH = '#ffffff', TEAR = '#7cc8ff', TEAR_D = '#3d8fd6', BLUSH = '#ff8f9a';

/* CHARACTER OPTIONS
   skin:      toon (grey-white, default) | white (pure white stickman head) | light | tan | brown | dark | any '#hex'
   hair:      none | spiky | short | buzz | side | bob | long | ponytail | pigtails | bun | curly | afro | mohawk | messy
   hairColor: black | brown | blonde | red | grey | white | '#hex'
   top:       hoodie | tshirt | shirt | sweater | jacket | suit | dress | tank | gown (hospital) | labcoat | none
   color:     main garment colour ('#hex'), color2: second colour (tie, shirt under jacket, stripes)
   legs:      trousers colour ('#hex') or null for thin stick legs;  skirt: '#hex' (adds a skirt)
   shoes:     '#hex' (default ink)
   accessory: [] of glasses | sunglasses | sunglassesUp | cap | beanie | bow | headband | earrings | necklace | tie
              | mask (burglar ski mask) | hood (hood up) | bandage (head wrap) | plaster (band-aid) | cast (near arm in a cast)
   shirtText: short text printed on the top (e.g. a brand name), textColor
              accColor: colour for cap/beanie/bow/headband
   facial:    beard | mustache | stubble | goatee      lashes: true (eyelashes)   lips: '#hex' (lipstick)
   age:       kid | adult | old (wrinkles, slight stoop)   build: slim | normal | big   height: 0.85–1.15 */

// ---------------- low-level helpers ----------------
const P = (p, k = K) => [p[0] * k, p[1] * k];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = (a) => Math.hypot(a[0], a[1]) || 1;
const nrm = (a) => mul(a, 1 / len(a));
const perp = (a) => [-a[1], a[0]];
const col = (c, table) => (c && table[c]) || c;

function line(g, pts, w, c = INK) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); }
// a limb segment with an outline (sleeve, trouser leg)
function tube(g, pts, w, fill, ol = OL) { line(g, pts, w + ol * 2, INK); line(g, pts, w, fill); }
// fill + outline the current path
function ink(g, fill, ol = OL) { if (fill) { g.fillStyle = fill; g.fill(); } if (ol) { g.strokeStyle = INK; g.lineWidth = ol; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } }
function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); }

// ---------------- expressions ----------------
// eyes: open | wide | half | closed | happy | squint | sad    brows: flat | raised | worried | angry | sad | one | none
// mouth (when not talking): line | smile | grin | frown | smirk | o | scream | grimace | wavy | lips | open
export const TEXPR = {
  neutral:    { eyes: 'open', brows: 'flat', mouth: 'line' },
  smile:      { eyes: 'open', brows: 'flat', mouth: 'smile' },
  happy:      { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: true },
  laugh:      { eyes: 'squint', brows: 'raised', mouth: 'grin', blush: true, open: 0.9 },
  sad:        { eyes: 'sad', brows: 'sad', mouth: 'frown' },
  cry:        { eyes: 'sad', brows: 'worried', mouth: 'grimace', tears: 1, wet: true, lines: true },
  sob:        { eyes: 'closed', brows: 'worried', mouth: 'scream', tears: 2, lines: true, open: 0.7 },
  worried:    { eyes: 'open', brows: 'worried', mouth: 'wavy' },
  nervous:    { eyes: 'open', brows: 'worried', mouth: 'grimace', sweat: true },
  scared:     { eyes: 'wide', brows: 'worried', mouth: 'wavy', sweat: true, small: true },
  surprised:  { eyes: 'wide', brows: 'raised', mouth: 'o' },
  shocked:    { eyes: 'wide', brows: 'raised', mouth: 'scream', small: true, lines: true, open: 1 },
  angry:      { eyes: 'open', brows: 'angry', mouth: 'grimace', vein: true },
  furious:    { eyes: 'squint', brows: 'angry', mouth: 'scream', vein: true, open: 0.8 },
  deadpan:    { eyes: 'half', brows: 'flat', mouth: 'line', look: [-0.5, 0.35] },
  bored:      { eyes: 'half', brows: 'flat', mouth: 'line' },
  smirk:      { eyes: 'half', brows: 'one', mouth: 'smirk' },
  evil:       { eyes: 'half', brows: 'angry', mouth: 'grin' },
  suspicious: { eyes: 'squint', brows: 'one', mouth: 'line' },
  thinking:   { eyes: 'open', brows: 'one', mouth: 'line', look: [0.6, -0.6] },
  confused:   { eyes: 'open', brows: 'one', mouth: 'wavy' },
  disgusted:  { eyes: 'squint', brows: 'angry', mouth: 'wavy' },
  love:       { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: true },
  embarrassed:{ eyes: 'open', brows: 'worried', mouth: 'wavy', blush: true, sweat: true, look: [0.4, 0.5] },
  sleepy:     { eyes: 'closed', brows: 'flat', mouth: 'line' },
  dead:       { eyes: 'x', brows: 'none', mouth: 'o' },
};

// ---------------- face ----------------
// draws on a head centred at (hx, hy) with radius r; turn: -1..1 (0 = front, 1 = 3/4 toward +x)
function drawFace(g, hx, hy, r, ch, o) {
  const ex = { ...(TEXPR[o.expr] || TEXPR.neutral), ...(o.override || {}) };
  const turn = o.turn ?? 0.22, look = o.look || ex.look || [0, 0];
  const fx = hx + turn * r * 0.3, ey = hy - r * 0.12;
  const ew = r * 0.25, eh = r * (ex.eyes === 'wide' ? 0.33 : 0.29), gap = r * 0.38;
  const eyes = [[fx - gap * (1 - turn * 0.25), 1 - turn * 0.18], [fx + gap * (1 - turn * 0.1), 1 + turn * 0.04]];
  const lw = r * 0.045, skin = col(ch.skin || 'toon', SKINS);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // stress lines / wrinkles
  if (ex.lines || ch.age === 'old') for (const [x, s] of eyes) { g.strokeStyle = INK; g.lineWidth = lw * 0.6; g.beginPath(); g.arc(x, ey + eh * 0.9, ew * 0.8 * s, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke(); }
  if (ch.age === 'old') { g.strokeStyle = INK; g.lineWidth = lw * 0.5; for (const k of [0, 1]) { g.beginPath(); g.moveTo(fx - r * 0.3, hy - r * (0.52 + k * 0.1)); g.quadraticCurveTo(fx, hy - r * (0.58 + k * 0.1), fx + r * 0.3, hy - r * (0.52 + k * 0.1)); g.stroke(); } }
  // eyes
  eyes.forEach(([x, s], i) => {
    const w = ew * s, h = eh * s, blink = o.blink && ex.eyes !== 'closed';
    if (blink || ex.eyes === 'closed') { g.strokeStyle = INK; g.lineWidth = lw * 1.2; g.beginPath(); g.arc(x, ey - h * 0.1, w * 0.9, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    else if (ex.eyes === 'happy') { g.strokeStyle = INK; g.lineWidth = lw * 1.3; g.beginPath(); g.arc(x, ey + h * 0.35, w * 0.85, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
    else if (ex.eyes === 'x') { g.strokeStyle = INK; g.lineWidth = lw * 1.3; line(g, [[x - w * 0.6, ey - w * 0.6], [x + w * 0.6, ey + w * 0.6]], lw * 1.3); line(g, [[x + w * 0.6, ey - w * 0.6], [x - w * 0.6, ey + w * 0.6]], lw * 1.3); }
    else {
      ell(g, x, ey, w, h); ink(g, '#ffffff', lw);
      if (ex.wet) { g.save(); ell(g, x, ey, w, h); g.clip(); g.fillStyle = alpha(TEAR, 0.75); g.fillRect(x - w, ey + h * 0.35, w * 2, h); g.restore(); ell(g, x, ey, w, h); ink(g, null, lw); }
      const pr = (ex.small ? 0.22 : ex.eyes === 'wide' ? 0.3 : 0.4) * w;
      const px = x + look[0] * (w - pr) * 0.75 + turn * w * 0.15, py = ey + look[1] * (h - pr) * 0.6 + (ex.eyes === 'sad' ? h * 0.2 : 0);
      ell(g, px, py, pr, pr * 1.08); g.fillStyle = INK; g.fill();
      ell(g, px - pr * 0.35, py - pr * 0.4, pr * 0.3, pr * 0.3); g.fillStyle = '#fff'; g.fill();
      // lids
      const lid = ex.eyes === 'half' ? 0.45 : ex.eyes === 'squint' ? 0.55 : ex.eyes === 'sad' ? 0.25 : 0;
      if (lid) {
        g.save(); ell(g, x, ey, w, h); g.clip(); g.fillStyle = skin; g.fillRect(x - w - 2, ey - h - 2, w * 2 + 4, h * 2 * lid + 2);
        if (ex.eyes === 'squint') g.fillRect(x - w - 2, ey + h * 0.55, w * 2 + 4, h); g.restore();
        line(g, [[x - w * 1.02, ey - h + h * 2 * lid], [x + w * 1.02, ey - h + h * 2 * lid]], lw * 1.1);
        if (ex.eyes === 'squint') line(g, [[x - w, ey + h * 0.55], [x + w, ey + h * 0.55]], lw);
        ell(g, x, ey, w, h); ink(g, null, lw);
      }
      if (ch.lashes) { const sgn = i ? 1 : -1; for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + sgn * (0.55 + k * 0.28); line(g, [[x + Math.cos(a) * w, ey + Math.sin(a) * h], [x + Math.cos(a) * w * 1.35, ey + Math.sin(a) * h * 1.3]], lw * 0.8); } }
    }
  });
  // brows
  const by = ey - eh - r * 0.1, bw = ew * 1.05, bl = lw * 1.5;
  eyes.forEach(([x], i) => {
    const inner = i ? -1 : 1;            // +x for left eye's inner end
    let a = 0, y = by, curve = 0;
    switch (ex.brows) {
      case 'raised': y -= r * 0.08; curve = -r * 0.07; break;
      case 'worried': case 'sad': a = -0.32 * inner; y -= r * 0.02; break;
      case 'angry': a = 0.36 * inner; y += r * 0.04; break;
      case 'one': if (i) { y -= r * 0.1; curve = -r * 0.06; } else a = 0.15 * inner; break;
      case 'none': return;
    }
    const dx = Math.cos(a) * bw, dy = Math.sin(a) * bw;
    g.strokeStyle = INK; g.lineWidth = bl; g.beginPath(); g.moveTo(x - dx, y - dy); g.quadraticCurveTo(x, y + curve - r * 0.02, x + dx, y + dy); g.stroke();
  });
  // nose
  const nx = fx + turn * r * 0.12, ny = hy + r * 0.24;
  g.strokeStyle = INK; g.lineWidth = lw * 0.9; g.beginPath(); g.moveTo(nx - r * 0.02, ny - r * 0.1); g.quadraticCurveTo(nx + r * 0.1, ny, nx - r * 0.03, ny + r * 0.05); g.stroke();
  // blush / tears / sweat / vein
  if (ex.blush) for (const [x] of eyes) { ell(g, x, ey + eh + r * 0.12, ew * 0.75, ew * 0.35); g.fillStyle = alpha(BLUSH, 0.55); g.fill(); }
  if (ex.tears) for (const [x, s] of eyes) {
    const n = ex.tears, w = r * 0.07 * n;
    g.beginPath(); g.moveTo(x - w, ey + eh * s * 0.75); g.quadraticCurveTo(x - w * 1.3, ey + r * (0.5 + 0.15 * n), x - w * 0.2, ey + r * (0.62 + 0.2 * n));
    g.quadraticCurveTo(x + w * 1.1, ey + r * 0.45, x + w, ey + eh * s * 0.75); g.closePath(); ink(g, TEAR, lw * 0.6);
  }
  if (ex.sweat) { const sx = hx - r * 0.62, sy = hy - r * 0.4; g.beginPath(); g.moveTo(sx, sy - r * 0.15); g.quadraticCurveTo(sx + r * 0.1, sy + r * 0.02, sx, sy + r * 0.07); g.quadraticCurveTo(sx - r * 0.1, sy + r * 0.02, sx, sy - r * 0.15); ink(g, TEAR, lw * 0.6); }
  if (ex.vein) { const vx = hx + r * 0.45, vy = hy - r * 0.55, v = r * 0.08; g.strokeStyle = '#d23a3a'; g.lineWidth = lw; for (const [a, b] of [[[-v, -v * 0.3], [-v * 0.3, -v * 0.3]], [[v * 0.3, -v], [v * 0.3, -v * 0.3]], [[v, v * 0.3], [v * 0.3, v * 0.3]], [[-v * 0.3, v], [-v * 0.3, v * 0.3]]]) line(g, [[vx + a[0], vy + a[1]], [vx + b[0], vy + b[1]]], lw, '#d23a3a'); }
  // mouth
  const mx = fx + turn * r * 0.06, my = hy + r * 0.52;
  const talk = clamp(o.talk || 0), t = o.t || 0;
  let shape = ex.mouth, open = ex.open ?? 0;
  if (talk > 0.04) { open = Math.max(open, talk); if (!['scream', 'grin', 'grimace'].includes(shape)) shape = 'open'; }
  drawMouth(g, mx, my, r, shape, open, lw, ch, t, talk > 0.04);
  g.restore();
}

function drawMouth(g, mx, my, r, shape, open, lw, ch, t, talking) {
  const lip = ch.lips;
  const wob = talking ? 0.85 + 0.3 * (noise(t * 9, 4) * 0.5 + 0.5) : 1;   // width varies while talking (viseme feel)
  switch (shape) {
    case 'line': line(g, [[mx - r * 0.13, my], [mx + r * 0.13, my + r * 0.01]], lw); if (lip) lips(g, mx, my, r, lip, lw); break;
    case 'lips': lips(g, mx, my, r, lip || '#e2737a', lw); break;
    case 'smile': g.strokeStyle = INK; g.lineWidth = lw * 1.1; g.beginPath(); g.arc(mx, my - r * 0.18, r * 0.24, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke(); break;
    case 'frown': g.strokeStyle = INK; g.lineWidth = lw * 1.1; g.beginPath(); g.arc(mx, my + r * 0.2, r * 0.2, 1.25 * Math.PI, 1.75 * Math.PI); g.stroke(); break;
    case 'smirk': g.strokeStyle = INK; g.lineWidth = lw * 1.1; g.beginPath(); g.moveTo(mx - r * 0.15, my + r * 0.02); g.quadraticCurveTo(mx + r * 0.05, my + r * 0.06, mx + r * 0.2, my - r * 0.08); g.stroke(); break;
    case 'wavy': { g.strokeStyle = INK; g.lineWidth = lw * 1.1; g.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16, x = mx - r * 0.2 + u * r * 0.4, y = my + Math.sin(u * Math.PI * 3) * r * 0.035; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); break; }
    case 'o': ell(g, mx, my + r * 0.02, r * 0.08, r * 0.11); ink(g, MOUTH_IN, lw); break;
    case 'grin': { const w = r * 0.3, h = r * (0.14 + 0.1 * open);
      g.beginPath(); g.moveTo(mx - w, my - r * 0.04); g.quadraticCurveTo(mx, my - r * 0.1, mx + w, my - r * 0.04); g.quadraticCurveTo(mx + w * 0.7, my + h * 1.6, mx, my + h * 1.5); g.quadraticCurveTo(mx - w * 0.7, my + h * 1.6, mx - w, my - r * 0.04); g.closePath();
      g.save(); g.fillStyle = MOUTH_IN; g.fill(); g.clip(); g.fillStyle = TEETH; g.fillRect(mx - w, my - r * 0.12, w * 2, r * 0.11); ell(g, mx, my + h * 1.5, w * 0.6, h * 0.5); g.fillStyle = TONGUE; g.fill(); g.restore();
      g.beginPath(); g.moveTo(mx - w, my - r * 0.04); g.quadraticCurveTo(mx, my - r * 0.1, mx + w, my - r * 0.04); g.quadraticCurveTo(mx + w * 0.7, my + h * 1.6, mx, my + h * 1.5); g.quadraticCurveTo(mx - w * 0.7, my + h * 1.6, mx - w, my - r * 0.04); g.closePath(); ink(g, null, lw); break; }
    case 'grimace': { const w = r * 0.24 * wob, h = r * (0.06 + 0.16 * open);
      g.beginPath(); g.moveTo(mx - w, my); g.bezierCurveTo(mx - w * 0.5, my - h * 0.9 - r * 0.02, mx + w * 0.5, my - h * 0.7 - r * 0.02, mx + w, my - r * 0.01);
      g.bezierCurveTo(mx + w * 0.5, my + h * 1.1, mx - w * 0.5, my + h * 1.2, mx - w, my); g.closePath();
      g.save(); g.fillStyle = MOUTH_IN; g.fill(); g.clip(); g.fillStyle = TEETH; g.fillRect(mx - w, my - h - r * 0.03, w * 2, h * 0.75 + r * 0.03); g.fillRect(mx - w, my + h * 0.55, w * 2, h); g.restore();
      g.beginPath(); g.moveTo(mx - w, my); g.bezierCurveTo(mx - w * 0.5, my - h * 0.9 - r * 0.02, mx + w * 0.5, my - h * 0.7 - r * 0.02, mx + w, my - r * 0.01); g.bezierCurveTo(mx + w * 0.5, my + h * 1.1, mx - w * 0.5, my + h * 1.2, mx - w, my); g.closePath();
      ink(g, null, lw); if (lip) { g.strokeStyle = lip; g.lineWidth = lw * 1.4; g.stroke(); ink(g, null, lw * 0.6); } break; }
    case 'scream': case 'open': default: {
      const big = shape === 'scream';
      const w = r * (big ? 0.19 : 0.2) * (big ? 1 : wob), h = r * (big ? 0.17 + 0.2 * open : 0.04 + 0.2 * open);
      const top = my - r * (big ? 0.14 : 0.08);
      const path = () => { g.beginPath(); g.moveTo(mx - w, top); g.quadraticCurveTo(mx, top - h * (big ? 0.45 : 0.15), mx + w, top); if (big) { g.bezierCurveTo(mx + w * 1.45, top + h * 0.55, mx + w * 1.2, top + h * 1.35, mx, top + h * 1.35); g.bezierCurveTo(mx - w * 1.2, top + h * 1.35, mx - w * 1.45, top + h * 0.55, mx - w, top); } else g.bezierCurveTo(mx + w * 1.05, top + h * 1.4, mx - w * 1.05, top + h * 1.4, mx - w, top); g.closePath(); };
      path(); g.save(); g.fillStyle = MOUTH_IN; g.fill(); g.clip();
      g.fillStyle = TEETH; g.fillRect(mx - w, top - h * 0.3, w * 2, h * 0.32 + r * 0.02);
      ell(g, mx, top + h * 1.15, w * 0.7, h * 0.42); g.fillStyle = TONGUE; g.fill(); g.restore();
      path(); ink(g, null, lw); if (lip) { g.strokeStyle = lip; g.lineWidth = lw * 1.6; g.stroke(); path(); ink(g, null, lw * 0.6); }
    }
  }
}
function lips(g, mx, my, r, c, lw) {
  const w = r * 0.13; g.beginPath(); g.moveTo(mx - w, my); g.quadraticCurveTo(mx - w * 0.4, my - r * 0.07, mx, my - r * 0.03); g.quadraticCurveTo(mx + w * 0.4, my - r * 0.07, mx + w, my);
  g.quadraticCurveTo(mx, my + r * 0.09, mx - w, my); g.closePath(); ink(g, c, lw * 0.8); line(g, [[mx - w * 0.9, my], [mx + w * 0.9, my]], lw * 0.6);
}

// ---------------- hair & headwear ----------------
// pass 'back' = behind the head, 'front' = over it
function drawHair(g, hx, hy, r, ch, pass, turn) {
  const style = ch.hair || 'none', c = col(ch.hairColor || 'black', HAIR), hl = shade(c, 0.25), lw = OL;
  const back = pass === 'back';
  const sh = (fn) => { g.beginPath(); fn(); ink(g, c, lw); };
  switch (style) {
    case 'bob':
      if (back) sh(() => { g.moveTo(hx - r * 1.08, hy + r * 0.62); g.bezierCurveTo(hx - r * 1.4, hy - r * 0.6, hx - r * 0.7, hy - r * 1.3, hx, hy - r * 1.2); g.bezierCurveTo(hx + r * 0.75, hy - r * 1.3, hx + r * 1.4, hy - r * 0.6, hx + r * 1.08, hy + r * 0.62); g.quadraticCurveTo(hx + r * 0.8, hy + r * 0.72, hx + r * 0.66, hy + r * 0.55); g.lineTo(hx - r * 0.66, hy + r * 0.55); g.quadraticCurveTo(hx - r * 0.8, hy + r * 0.72, hx - r * 1.08, hy + r * 0.62); });
      else sh(() => { g.moveTo(hx - r * 0.98, hy + r * 0.2); g.bezierCurveTo(hx - r * 1.05, hy - r * 0.9, hx - r * 0.3, hy - r * 1.12, hx + r * 0.2, hy - r * 1.08); g.bezierCurveTo(hx + r * 0.8, hy - r * 1.02, hx + r * 1.05, hy - r * 0.6, hx + r * 0.98, hy + r * 0.05);
        g.quadraticCurveTo(hx + r * 0.7, hy - r * 0.68, hx + r * 0.1, hy - r * 0.72); g.quadraticCurveTo(hx - r * 0.5, hy - r * 0.68, hx - r * 0.72, hy - r * 0.3); g.quadraticCurveTo(hx - r * 0.85, hy, hx - r * 0.98, hy + r * 0.2); });
      break;
    case 'long':
      if (back) sh(() => { g.moveTo(hx - r * 1.05, hy + r * 1.5); g.bezierCurveTo(hx - r * 1.35, hy - r * 0.5, hx - r * 0.8, hy - r * 1.3, hx, hy - r * 1.2); g.bezierCurveTo(hx + r * 0.8, hy - r * 1.3, hx + r * 1.35, hy - r * 0.5, hx + r * 1.05, hy + r * 1.5); g.quadraticCurveTo(hx, hy + r * 1.62, hx - r * 1.05, hy + r * 1.5); });
      else sh(() => { g.moveTo(hx - r * 0.95, hy + r * 0.3); g.bezierCurveTo(hx - r * 1.05, hy - r * 0.9, hx - r * 0.2, hy - r * 1.12, hx + r * 0.3, hy - r * 1.05); g.bezierCurveTo(hx + r * 0.9, hy - r * 0.95, hx + r * 1.02, hy - r * 0.4, hx + r * 0.96, hy + r * 0.3); g.quadraticCurveTo(hx + r * 0.75, hy - r * 0.4, hx + r * 0.2, hy - r * 0.75); g.quadraticCurveTo(hx - r * 0.6, hy - r * 0.3, hx - r * 0.95, hy + r * 0.3); });
      break;
    case 'ponytail': case 'pigtails': case 'bun':
      if (back) {
        if (style === 'ponytail') sh(() => { g.moveTo(hx - r * 0.7, hy - r * 0.7); g.bezierCurveTo(hx - r * 1.7, hy - r * 0.9, hx - r * 1.6, hy + r * 0.4, hx - r * 1.25, hy + r * 1.1); g.bezierCurveTo(hx - r * 1.2, hy + r * 0.3, hx - r * 1.0, hy - r * 0.2, hx - r * 0.6, hy - r * 0.3); g.closePath(); });
        if (style === 'pigtails') for (const s of [-1, 1]) sh(() => { g.moveTo(hx + s * r * 0.8, hy - r * 0.4); g.bezierCurveTo(hx + s * r * 1.6, hy - r * 0.4, hx + s * r * 1.5, hy + r * 0.6, hx + s * r * 1.2, hy + r * 0.9); g.bezierCurveTo(hx + s * r * 1.1, hy + r * 0.3, hx + s * r * 0.95, hy, hx + s * r * 0.8, hy - r * 0.1); g.closePath(); });
        if (style === 'bun') { ell(g, hx - r * 0.2, hy - r * 1.15, r * 0.42, r * 0.36); ink(g, c, lw); }
      } else sh(() => { g.moveTo(hx - r * 0.97, hy - r * 0.05); g.bezierCurveTo(hx - r * 1.0, hy - r * 0.95, hx - r * 0.2, hy - r * 1.1, hx + r * 0.3, hy - r * 1.02); g.bezierCurveTo(hx + r * 0.85, hy - r * 0.92, hx + r * 1.02, hy - r * 0.45, hx + r * 0.97, hy - r * 0.05); g.quadraticCurveTo(hx + r * 0.5, hy - r * 0.62, hx - r * 0.1, hy - r * 0.6); g.quadraticCurveTo(hx - r * 0.7, hy - r * 0.55, hx - r * 0.97, hy - r * 0.05); });
      break;
    case 'spiky': case 'messy':
      if (!back) sh(() => {
        const n = style === 'spiky' ? 9 : 7; g.moveTo(hx - r * 0.98, hy - r * 0.05);
        for (let i = 0; i <= n; i++) { const u = i / n, a = Math.PI * (1.0 + u * 1.0), rr2 = r * (style === 'spiky' ? 1.32 : 1.18) + (i % 2 ? 0 : -r * 0.06), tip = [hx + Math.cos(a - 0.1) * rr2 + turn * r * 0.1, hy + Math.sin(a - 0.1) * rr2 - r * 0.05]; const base = [hx + Math.cos(a + 0.12) * r * 0.98, hy + Math.sin(a + 0.12) * r * 0.98]; g.lineTo(tip[0], tip[1]); if (i < n) g.lineTo(base[0], base[1]); }
        g.lineTo(hx + r * 0.98, hy - r * 0.15); g.quadraticCurveTo(hx + r * 0.75, hy - r * 0.45, hx + r * 0.35, hy - r * 0.5); g.lineTo(hx + r * 0.2, hy - r * 0.35); g.lineTo(hx, hy - r * 0.52); g.lineTo(hx - r * 0.25, hy - r * 0.38); g.lineTo(hx - r * 0.45, hy - r * 0.55); g.quadraticCurveTo(hx - r * 0.85, hy - r * 0.4, hx - r * 0.98, hy - r * 0.05);
      });
      break;
    case 'short': case 'side':
      if (!back) sh(() => { g.moveTo(hx - r * 0.99, hy - r * 0.05); g.bezierCurveTo(hx - r * 1.08, hy - r * 1.0, hx - r * 0.2, hy - r * 1.18, hx + r * 0.35, hy - r * 1.08); g.bezierCurveTo(hx + r * 0.9, hy - r * 0.98, hx + r * 1.05, hy - r * 0.55, hx + r * 0.99, hy - r * 0.15);
        if (style === 'side') { g.quadraticCurveTo(hx + r * 0.6, hy - r * 0.75, hx - r * 0.4, hy - r * 0.5); } else { g.quadraticCurveTo(hx + r * 0.5, hy - r * 0.65, hx, hy - r * 0.68); g.quadraticCurveTo(hx - r * 0.6, hy - r * 0.62, hx - r * 0.85, hy - r * 0.35); }
        g.quadraticCurveTo(hx - r * 0.95, hy - r * 0.2, hx - r * 0.99, hy - r * 0.05); });
      break;
    case 'buzz': if (!back) { g.save(); g.beginPath(); g.arc(hx, hy, r, 0, Math.PI * 2); g.clip(); g.beginPath(); g.ellipse(hx, hy - r * 0.95, r * 1.2, r * 0.62, 0, 0, Math.PI * 2); g.fillStyle = alpha(c, 0.85); g.fill(); g.restore(); } break;
    case 'curly': case 'afro': {
      const big = style === 'afro' ? 1.45 : 1.15, n = style === 'afro' ? 12 : 9;
      if (back && style === 'afro') { ell(g, hx, hy - r * 0.35, r * big, r * 1.15); ink(g, c, lw); }
      if (!back) for (let i = 0; i < n; i++) { const a = Math.PI * (1.0 + (i / (n - 1)) * 1.0), d = r * (style === 'afro' ? 1.05 : 0.92); ell(g, hx + Math.cos(a) * d, hy + Math.sin(a) * d * 0.95 - r * 0.08, r * 0.3, r * 0.3); ink(g, c, lw * 0.8); }
      break; }
    case 'mohawk': if (!back) sh(() => { g.moveTo(hx - r * 0.25, hy - r * 0.85); for (let i = 0; i <= 5; i++) { const x = hx - r * 0.5 + i * r * 0.22; g.lineTo(x, hy - r * (1.55 - Math.abs(i - 2.5) * 0.08)); g.lineTo(x + r * 0.11, hy - r * 0.95); } g.closePath(); }); break;
  }
  if (!back && c !== HAIR.black && !['none', 'buzz'].includes(style)) { g.strokeStyle = alpha(hl, 0.8); g.lineWidth = lw * 0.8; g.beginPath(); g.arc(hx - r * 0.1, hy - r * 0.2, r * 0.75, 1.25 * Math.PI, 1.5 * Math.PI); g.stroke(); }
}

function drawAccessories(g, hx, hy, r, ch, pass, turn, o2t = 0) {
  const acc = ch.accessory || [], ac = ch.accColor || '#d64a33', lw = OL;
  const has = (k) => acc.includes(k);
  if (pass === 'front') {
    if ((has('glasses') || has('sunglasses')) && (ch.glassesDrop || 0) < 1) {
      const dr = ch.glassesDrop || 0; g.save(); g.translate(hx, hy - r * 0.12 + dr * r * 0.95); g.rotate(dr * 0.35); g.translate(-hx, -(hy - r * 0.12));
      const fx = hx + turn * r * 0.3, ey = hy - r * 0.12, gap = r * 0.38, sun = has('sunglasses');
      for (const s of [-1, 1]) { rr(g, fx + s * gap - r * 0.3, ey - r * 0.25, r * 0.6, r * 0.5, r * 0.16); if (sun) ink(g, '#23202a', lw); else { g.strokeStyle = INK; g.lineWidth = lw * 1.1; g.stroke(); } }
      line(g, [[fx - gap + r * 0.3, ey - r * 0.08], [fx + gap - r * 0.3, ey - r * 0.08]], lw);
      if (sun) for (const s of [-1, 1]) line(g, [[fx + s * gap - r * 0.14, ey - r * 0.12], [fx + s * gap - r * 0.02, ey - r * 0.12]], lw * 0.7, alpha('#ffffff', 0.5));
      if (has('glassesChain')) { g.strokeStyle = '#d4a017'; g.lineWidth = 2.5; g.setLineDash([4, 3]); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(fx + s * (gap + r * 0.3), ey); g.quadraticCurveTo(hx + s * r * 1.15, hy + r * 0.8, hx + s * r * 0.4, hy + r * 1.25); g.stroke(); } g.setLineDash([]); }
      g.restore();
    }
    if (has('sunglassesUp')) {            // glasses pushed up on the head (sample look)
      const fx = hx + turn * r * 0.2, y = hy - r * 0.86, gap = r * 0.42, frame = ch.accColor || '#4a3a7a';
      for (const s of [-1, 1]) { g.save(); g.translate(fx + s * gap, y + Math.abs(s) * r * 0.02); g.rotate(s * 0.12); rr(g, -r * 0.33, -r * 0.2, r * 0.66, r * 0.4, r * 0.16); g.fillStyle = '#1d1a24'; g.fill(); g.strokeStyle = frame; g.lineWidth = lw * 1.4; g.stroke(); rr(g, -r * 0.33, -r * 0.2, r * 0.66, r * 0.4, r * 0.16); g.strokeStyle = INK; g.lineWidth = lw * 0.5; g.stroke(); g.restore(); }
      line(g, [[fx - gap + r * 0.33, y - r * 0.02], [fx + gap - r * 0.33, y - r * 0.02]], lw * 1.2, frame);
    }
    if (has('chefHat')) { g.beginPath(); g.moveTo(hx - r * 0.75, hy - r * 0.62); g.lineTo(hx - r * 0.8, hy - r * 1.05); g.bezierCurveTo(hx - r * 1.3, hy - r * 1.4, hx - r * 0.7, hy - r * 1.95, hx - r * 0.2, hy - r * 1.6); g.bezierCurveTo(hx, hy - r * 2.1, hx + r * 0.6, hy - r * 2.0, hx + r * 0.45, hy - r * 1.5); g.bezierCurveTo(hx + r * 1.2, hy - r * 1.7, hx + r * 1.2, hy - r * 1.05, hx + r * 0.8, hy - r * 1.0); g.lineTo(hx + r * 0.75, hy - r * 0.62); g.closePath(); ink(g, '#ffffff', lw); line(g, [[hx - r * 0.78, hy - r * 0.85], [hx + r * 0.78, hy - r * 0.85]], lw * 0.7); }
    if (has('nurseCap')) { g.beginPath(); g.moveTo(hx - r * 0.7, hy - r * 0.78); g.lineTo(hx - r * 0.55, hy - r * 1.18); g.lineTo(hx + r * 0.55, hy - r * 1.18); g.lineTo(hx + r * 0.7, hy - r * 0.78); g.quadraticCurveTo(hx, hy - r * 0.95, hx - r * 0.7, hy - r * 0.78); ink(g, '#ffffff', lw); g.fillStyle = '#e8453c'; g.fillRect(hx - r * 0.07, hy - r * 1.13, r * 0.14, r * 0.26); g.fillRect(hx - r * 0.13, hy - r * 1.07, r * 0.26, r * 0.14); }
    if (has('hardHat')) { const hc = ch.hatColor || '#ffc21a'; g.beginPath(); g.moveTo(hx - r * 1.0, hy - r * 0.42); g.bezierCurveTo(hx - r * 1.0, hy - r * 1.42, hx + r * 1.0, hy - r * 1.42, hx + r * 1.0, hy - r * 0.42); g.closePath(); ink(g, hc, lw); rr(g, hx - r * 1.18, hy - r * 0.5, r * 2.36, r * 0.18, r * 0.08); ink(g, shade(hc, -0.12), lw); line(g, [[hx, hy - r * 1.16], [hx, hy - r * 0.55]], lw * 0.8, shade(hc, -0.25)); }
    if (has('policeCap')) { const pc = ch.hatColor || '#1f2a4a'; g.beginPath(); g.moveTo(hx - r * 0.95, hy - r * 0.55); g.lineTo(hx - r * 1.15, hy - r * 1.05); g.quadraticCurveTo(hx, hy - r * 1.42, hx + r * 1.15, hy - r * 1.05); g.lineTo(hx + r * 0.95, hy - r * 0.55); g.closePath(); ink(g, pc, lw); rr(g, hx - r * 0.98, hy - r * 0.7, r * 1.96, r * 0.18, r * 0.06); ink(g, '#16141a', lw * 0.6); g.beginPath(); g.moveTo(hx - r * 0.2, hy - r * 0.52); g.quadraticCurveTo(hx + r * 0.8, hy - r * 0.6, hx + r * 1.15, hy - r * 0.42); g.lineTo(hx + r * 0.2, hy - r * 0.45); g.closePath(); ink(g, '#16141a', lw * 0.6); ell(g, hx, hy - r * 0.9, r * 0.13, r * 0.15); ink(g, '#ffd23f', lw * 0.5); }
    if (has('headset')) { g.strokeStyle = INK; g.lineWidth = lw * 2.2; g.beginPath(); g.arc(hx, hy - r * 0.1, r * 1.04, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); for (const sd of [-1, 1]) { ell(g, hx + sd * r * 0.98, hy - r * 0.05, r * 0.16, r * 0.24); ink(g, '#2a2833', lw); } g.beginPath(); g.moveTo(hx + r * 0.98, hy + r * 0.1); g.quadraticCurveTo(hx + r * 0.9, hy + r * 0.62, hx + r * 0.42, hy + r * 0.58); g.strokeStyle = INK; g.lineWidth = lw * 1.1; g.stroke(); ell(g, hx + r * 0.38, hy + r * 0.58, r * 0.07, r * 0.07); ink(g, '#2a2833', lw * 0.6); }
    if (has('cap')) { g.beginPath(); g.moveTo(hx - r * 1.02, hy - r * 0.35); g.bezierCurveTo(hx - r * 1.0, hy - r * 1.35, hx + r * 1.0, hy - r * 1.35, hx + r * 1.02, hy - r * 0.35); g.closePath(); ink(g, ac, lw);
      g.beginPath(); g.moveTo(hx + r * 0.2, hy - r * 0.42); g.quadraticCurveTo(hx + r * 1.2, hy - r * 0.5, hx + r * 1.55, hy - r * 0.3); g.quadraticCurveTo(hx + r * 1.1, hy - r * 0.22, hx + r * 0.2, hy - r * 0.3); g.closePath(); ink(g, shade(ac, -0.2), lw); }
    if (has('beanie')) { g.beginPath(); g.moveTo(hx - r * 1.04, hy - r * 0.3); g.bezierCurveTo(hx - r * 1.05, hy - r * 1.45, hx + r * 1.05, hy - r * 1.45, hx + r * 1.04, hy - r * 0.3); g.closePath(); ink(g, ac, lw); rr(g, hx - r * 1.08, hy - r * 0.5, r * 2.16, r * 0.26, r * 0.1); ink(g, shade(ac, -0.2), lw); }
    if (has('headband')) { g.save(); g.beginPath(); g.arc(hx, hy, r, 0, Math.PI * 2); g.clip(); g.fillStyle = ac; g.fillRect(hx - r * 1.1, hy - r * 0.75, r * 2.2, r * 0.2); g.restore(); }
    if (has('bow')) { const bx = hx - r * 0.55, by = hy - r * 0.9; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * r * 0.35, by - r * 0.2); g.lineTo(bx + s * r * 0.35, by + r * 0.2); g.closePath(); ink(g, ac, lw * 0.8); } ell(g, bx, by, r * 0.09, r * 0.09); ink(g, shade(ac, -0.2), lw * 0.8); }
    if (has('veil')) { for (let i = 0; i < 5; i++) { ell(g, hx - r * 0.5 + i * r * 0.25, hy - r * 0.92 - Math.sin(i / 4 * Math.PI) * r * 0.12, r * 0.07, r * 0.07); ink(g, '#ffffff', lw * 0.5); } }
    if (has('soot')) { g.fillStyle = alpha('#2a2228', 0.45); for (const [dx, dy, a, b] of [[-0.45, 0.25, 0.22, 0.12], [0.5, -0.4, 0.18, 0.1], [0.2, 0.6, 0.16, 0.09], [-0.2, -0.55, 0.12, 0.08]]) { g.beginPath(); g.ellipse(hx + dx * r, hy + dy * r, a * r, b * r, 0.4, 0, 7); g.fill(); } }
    if (has('fireHelmet')) { const fc = ch.hatColor || '#ffc21a'; g.beginPath(); g.moveTo(hx - r * 1.35, hy - r * 0.32); g.quadraticCurveTo(hx, hy - r * 0.62, hx + r * 1.55, hy - r * 0.2); g.lineTo(hx + r * 1.5, hy - r * 0.42); g.quadraticCurveTo(hx, hy - r * 0.8, hx - r * 1.3, hy - r * 0.5); g.closePath(); ink(g, shade(fc, -0.1), lw); g.beginPath(); g.moveTo(hx - r * 1.0, hy - r * 0.5); g.bezierCurveTo(hx - r * 1.0, hy - r * 1.55, hx + r * 1.0, hy - r * 1.55, hx + r * 1.0, hy - r * 0.5); g.closePath(); ink(g, fc, lw); line(g, [[hx, hy - r * 1.28], [hx, hy - r * 0.55]], lw * 0.8, shade(fc, -0.25)); g.beginPath(); g.moveTo(hx + r * 0.12, hy - r * 1.02); g.lineTo(hx + r * 0.42, hy - r * 0.98); g.lineTo(hx + r * 0.38, hy - r * 0.62); g.lineTo(hx + r * 0.27, hy - r * 0.55); g.lineTo(hx + r * 0.16, hy - r * 0.62); g.closePath(); ink(g, '#e8453c', lw * 0.6); }
    if (has('curlers')) { const cc = ['#f29ac0', '#7cc8ff', '#ffd23f', '#f29ac0', '#7cc8ff']; for (let i = 0; i < 5; i++) { const a = Math.PI * (1.12 + i * 0.19), x = hx + Math.cos(a) * r * 0.98, y = hy + Math.sin(a) * r * 0.98; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); rr(g, -r * 0.2, -r * 0.13, r * 0.4, r * 0.26, r * 0.08); ink(g, cc[i], lw * 0.6); line(g, [[-r * 0.08, -r * 0.13], [-r * 0.08, r * 0.13]], 2); line(g, [[r * 0.08, -r * 0.13], [r * 0.08, r * 0.13]], 2); g.restore(); } }
    if (has('sunHat')) { const sc2 = ch.hatColor || '#f2d58a'; ell(g, hx, hy - r * 0.62, r * 1.75, r * 0.36); ink(g, sc2, lw); g.beginPath(); g.moveTo(hx - r * 0.85, hy - r * 0.66); g.bezierCurveTo(hx - r * 0.85, hy - r * 1.5, hx + r * 0.85, hy - r * 1.5, hx + r * 0.85, hy - r * 0.66); g.closePath(); ink(g, sc2, lw); g.save(); g.beginPath(); g.moveTo(hx - r * 0.85, hy - r * 0.66); g.bezierCurveTo(hx - r * 0.85, hy - r * 1.5, hx + r * 0.85, hy - r * 1.5, hx + r * 0.85, hy - r * 0.66); g.closePath(); g.clip(); g.fillStyle = ac; g.fillRect(hx - r, hy - r * 0.95, r * 2, r * 0.2); g.restore(); }
    if (has('bigHat')) { const bc = ch.hatColor || '#8a5ad6'; ell(g, hx, hy - r * 0.7, r * 2.3, r * 0.45); ink(g, bc, lw); g.beginPath(); g.moveTo(hx - r * 0.95, hy - r * 0.75); g.bezierCurveTo(hx - r * 1.0, hy - r * 1.8, hx + r * 1.0, hy - r * 1.8, hx + r * 0.95, hy - r * 0.75); g.closePath(); ink(g, bc, lw); for (const [dx, c2] of [[-0.5, '#f25a7a'], [-0.15, '#ffd23f'], [0.2, '#f25a7a']]) { ell(g, hx + dx * r, hy - r * 0.95, r * 0.2, r * 0.2); ink(g, c2, lw * 0.6); } g.beginPath(); g.moveTo(hx + r * 0.6, hy - r * 1.1); g.quadraticCurveTo(hx + r * 1.6, hy - r * 2.4, hx + r * 2.1, hy - r * 1.9); g.quadraticCurveTo(hx + r * 1.4, hy - r * 1.7, hx + r * 0.75, hy - r * 0.95); g.closePath(); ink(g, '#ffffff', lw * 0.7); }
    if (has('headscarf')) { const hc = ac; g.beginPath(); g.moveTo(hx - r * 1.08, hy - r * 0.05); g.bezierCurveTo(hx - r * 1.2, hy - r * 1.55, hx + r * 1.2, hy - r * 1.55, hx + r * 1.08, hy - r * 0.05); g.quadraticCurveTo(hx, hy - r * 0.75, hx - r * 1.08, hy - r * 0.05); g.closePath(); ink(g, hc, lw); for (let i = 0; i < 6; i++) { ell(g, hx - r * 0.75 + i * r * 0.3, hy - r * 0.5 - Math.sin(i / 5 * Math.PI) * r * 0.22, r * 0.06, r * 0.06); ink(g, '#ffd23f', lw * 0.4); } g.beginPath(); g.moveTo(hx - r * 0.9, hy - r * 0.2); g.quadraticCurveTo(hx - r * 1.6, hy + r * 0.4, hx - r * 1.3, hy + r * 1.1); g.lineTo(hx - r * 1.0, hy + r * 0.4); g.closePath(); ink(g, shade(hc, -0.15), lw * 0.8); }
    if (has('halo')) { g.save(); g.shadowColor = '#ffe680'; g.shadowBlur = 24; g.strokeStyle = '#ffd23f'; g.lineWidth = r * 0.14; g.beginPath(); g.ellipse(hx, hy - r * 1.35, r * 0.75, r * 0.2, 0, 0, 7); g.stroke(); g.restore(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(hx, hy - r * 1.35, r * 0.75 + r * 0.07, r * 0.2 + r * 0.07, 0, 0, 7); g.stroke(); }
    if (has('medMask')) { g.beginPath(); g.moveTo(hx - r * 0.55, hy + r * 0.72); g.quadraticCurveTo(hx, hy + r * 1.22, hx + r * 0.55, hy + r * 0.72); g.lineTo(hx + r * 0.5, hy + r * 1.0); g.quadraticCurveTo(hx, hy + r * 1.4, hx - r * 0.5, hy + r * 1.0); g.closePath(); ink(g, '#8fd0e8', lw * 0.7); line(g, [[hx - r * 0.55, hy + r * 0.78], [hx - r * 0.95, hy + r * 0.2]], 2.5); line(g, [[hx + r * 0.55, hy + r * 0.78], [hx + r * 0.95, hy + r * 0.2]], 2.5); }
    if (has('hoops')) for (const s of [-1, 1]) { g.strokeStyle = '#ffd23f'; g.lineWidth = r * 0.07; g.beginPath(); g.arc(hx + s * r * 0.95, hy + r * 0.45, r * 0.2, 0, 7); g.stroke(); }
    if (has('shine')) { g.save(); g.globalAlpha = 0.9; g.strokeStyle = '#9fd4f2'; g.lineWidth = r * 0.1; g.lineCap = 'round'; g.beginPath(); g.arc(hx, hy, r * 0.78, Math.PI * 1.18, Math.PI * 1.42); g.stroke(); g.lineWidth = r * 0.07; g.beginPath(); g.arc(hx, hy, r * 0.78, Math.PI * 1.5, Math.PI * 1.56); g.stroke(); const sx = hx - r * 0.2, sy = hy - r * 0.95, sz = r * 0.16 * (0.8 + 0.3 * Math.sin((o2t || 0) * 6)); g.fillStyle = '#ffe680'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? sz * 0.35 : sz; g.lineTo(sx + Math.cos(a) * d, sy + Math.sin(a) * d); } g.closePath(); g.fill(); g.restore(); }
    if (has('astroHelmet')) { g.save(); ell(g, hx, hy, r * 1.42, r * 1.42); g.fillStyle = 'rgba(190,225,255,.22)'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * 0.09; g.lineCap = 'round'; g.beginPath(); g.arc(hx, hy, r * 1.22, Math.PI * 1.15, Math.PI * 1.4); g.stroke(); g.beginPath(); g.arc(hx, hy, r * 1.22, Math.PI * 1.48, Math.PI * 1.53); g.stroke(); g.restore(); rr(g, hx - r * 0.9, hy + r * 1.22, r * 1.8, r * 0.28, r * 0.1); ink(g, '#c9ced6', lw * 0.8); }
    if (has('earrings')) for (const s of [-1, 1]) { ell(g, hx + s * r * 0.92, hy + r * 0.3, r * 0.06, r * 0.06); ink(g, '#ffd23f', lw * 0.6); }
  }
}

function drawFacial(g, hx, hy, r, ch, turn) {
  const f = ch.facial, c = col(ch.hairColor || 'black', HAIR); if (!f) return;
  const fx = hx + turn * r * 0.3, my = hy + r * 0.52;
  if (f === 'beard' || f === 'goatee') { g.beginPath(); if (f === 'beard') { g.moveTo(hx - r * 0.86, hy + r * 0.35); g.quadraticCurveTo(hx - r * 0.6, hy + r * 1.15, fx, hy + r * 1.1); g.quadraticCurveTo(hx + r * 0.6 + turn * r * 0.2, hy + r * 1.15, hx + r * 0.86, hy + r * 0.35); g.quadraticCurveTo(fx + r * 0.3, my + r * 0.2, fx, my + r * 0.16); g.quadraticCurveTo(fx - r * 0.3, my + r * 0.2, hx - r * 0.86, hy + r * 0.35); } else { g.moveTo(fx - r * 0.18, my + r * 0.16); g.quadraticCurveTo(fx, my + r * 0.55, fx + r * 0.18, my + r * 0.16); g.closePath(); } ink(g, c, OL * 0.8); }
  if (f === 'mustache' || f === 'beard') { g.beginPath(); g.moveTo(fx - r * 0.3, my - r * 0.02); g.quadraticCurveTo(fx, my - r * 0.2, fx + r * 0.3, my - r * 0.02); g.quadraticCurveTo(fx, my - r * 0.08, fx - r * 0.3, my - r * 0.02); ink(g, c, OL * 0.7); }
  if (f === 'longBeard') { g.beginPath(); g.moveTo(hx - r * 0.85, hy + r * 0.3); g.quadraticCurveTo(hx - r * 0.9, hy + r * 1.6, fx - r * 0.1, hy + r * 2.5); g.quadraticCurveTo(fx + r * 0.2, hy + r * 2.0, fx + r * 0.25, hy + r * 2.2); g.quadraticCurveTo(hx + r * 0.9, hy + r * 1.4, hx + r * 0.85, hy + r * 0.3); g.quadraticCurveTo(fx, hy + r * 0.85, hx - r * 0.85, hy + r * 0.3); g.closePath(); ink(g, c, OL); g.beginPath(); g.moveTo(fx - r * 0.38, my - r * 0.02); g.quadraticCurveTo(fx, my - r * 0.22, fx + r * 0.38, my - r * 0.02); g.quadraticCurveTo(fx, my - r * 0.06, fx - r * 0.38, my - r * 0.02); ink(g, c, OL * 0.7); }
  if (f === 'stubble') { g.fillStyle = alpha(INK, 0.35); for (let i = 0; i < 26; i++) { const a = 0.15 * Math.PI + (i / 25) * 0.7 * Math.PI, d = r * (0.62 + (i % 3) * 0.1); g.fillRect(hx + Math.cos(a) * d, hy + Math.sin(a) * d, r * 0.025, r * 0.025); } }
}

// ---------------- head (used by body + close-up) ----------------
function drawHead(g, hx, hy, r, ch, o) {
  const turn = o.front ? 0 : 0.22;
  const skin = col(ch.skin || 'toon', SKINS);
  const acc = ch.accessory || [], hoodC = shade(ch.color || '#222228', -0.08);
  if (acc.includes('veil')) { g.beginPath(); g.moveTo(hx - r * 0.6, hy - r * 0.9); g.bezierCurveTo(hx - r * 1.6, hy - r * 0.4, hx - r * 1.5, hy + r * 1.6, hx - r * 1.3, hy + r * 2.4); g.lineTo(hx + r * 1.3, hy + r * 2.4); g.bezierCurveTo(hx + r * 1.5, hy + r * 1.6, hx + r * 1.6, hy - r * 0.4, hx + r * 0.6, hy - r * 0.9); g.closePath(); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); g.strokeStyle = alpha(INK, 0.5); g.lineWidth = OL * 0.6; g.stroke(); }
  if (acc.includes('hood')) { ell(g, hx, hy - r * 0.04, r * 1.24, r * 1.22); ink(g, hoodC, OL * (r / R)); }
  else drawHair(g, hx, hy, r, ch, 'back', turn);
  ell(g, hx, hy, r, r); ink(g, skin, OL * (r / R));
  // soft form shading on the back side
  g.save(); ell(g, hx, hy, r - OL * 0.5, r - OL * 0.5); g.clip(); ell(g, hx + r * 0.25, hy + r * 0.1, r * 1.0, r * 1.02); g.fillStyle = alpha(shade(skin, -0.25), 0.35); g.rect(hx - r * 2, hy - r * 2, r * 4, r * 4); g.fill('evenodd'); g.restore();
  const sc = r / R; g.save(); g.translate(hx, hy); g.scale(sc, sc); g.translate(-hx, -hy);
  drawFacial(g, hx, hy, R, ch, turn);
  drawFace(g, hx, hy, R, ch, { ...o, turn });
  if (!acc.includes('hood') && !acc.includes('mask')) drawHair(g, hx, hy, R, ch, 'front', turn);
  if (acc.includes('mask')) {                        // ski mask: black over the head, an open slot for the eyes
    const ey = hy - R * 0.12, fx = hx + turn * R * 0.3, sx = fx - R * 0.72, sw = R * 1.44, st = ey - R * 0.4, sh2 = R * 0.72;
    g.beginPath(); g.arc(hx, hy, R, 0, Math.PI * 2); rr(g, sx, st, sw, sh2, R * 0.3); g.fillStyle = '#1d1b22'; g.fill('evenodd');
    g.strokeStyle = INK; g.lineWidth = OL; g.beginPath(); g.arc(hx, hy, R, 0, Math.PI * 2); g.stroke(); rr(g, sx, st, sw, sh2, R * 0.3); g.stroke();
    g.strokeStyle = alpha('#ffffff', 0.12); g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(hx, hy + R * 0.7, R * (0.25 + k * 0.12), 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); }
  }
  if (acc.includes('hood')) { g.strokeStyle = INK; g.lineWidth = R * 0.26 + OL * 2; g.beginPath(); g.arc(hx, hy + R * 0.05, R * 1.04, Math.PI * 0.82, Math.PI * 2.18); g.stroke(); g.strokeStyle = hoodC; g.lineWidth = R * 0.26; g.stroke(); }
  if (acc.includes('bandage')) { g.save(); g.beginPath(); g.arc(hx, hy, R - OL * 0.5, 0, Math.PI * 2); g.clip(); g.fillStyle = '#f6f4ee'; g.fillRect(hx - R * 1.1, hy - R * 0.82, R * 2.2, R * 0.3); g.strokeStyle = alpha(INK, 0.35); g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(hx - R + k * R * 0.5, hy - R * 0.82); g.lineTo(hx - R * 0.8 + k * R * 0.5, hy - R * 0.52); g.stroke(); } g.restore(); line(g, [[hx - R * 0.98, hy - R * 0.82], [hx + R * 0.98, hy - R * 0.82]], OL * 0.6); line(g, [[hx - R * 0.99, hy - R * 0.52], [hx + R * 0.99, hy - R * 0.52]], OL * 0.6); }
  if (acc.includes('plaster')) { const px = hx + turn * R * 0.3 + R * 0.38, py = hy - R * 0.62; for (const a of [0.6, -0.6]) { g.save(); g.translate(px, py); g.rotate(a); rr(g, -R * 0.26, -R * 0.08, R * 0.52, R * 0.16, R * 0.06); ink(g, '#e8b07a', OL * 0.5); g.restore(); } }
  drawAccessories(g, hx, hy, R, ch, 'front', turn, o.t);
  g.restore();
}

// ---------------- clothes ----------------
const LONG = new Set(['hoodie', 'shirt', 'sweater', 'jacket', 'suit', 'labcoat', 'police']);
const SHORT = new Set(['tshirt', 'dress', 'gown', 'overalls', 'scrubs']);
function topColor(ch) { if (ch.top === 'overalls') return ch.color2 || '#f4f4f7'; return ch.top === 'labcoat' ? '#f4f4f7' : ch.top === 'gown' ? (ch.color || '#9fc7e8') : ch.color || '#3a6ea5'; }

function torsoPath(g, sh, hip, wT, wB, ext) {
  const u = nrm(sub(hip, sh)), n = perp(u);
  const a = add(add(sh, mul(n, wT)), mul(u, -6)), b = add(add(sh, mul(n, -wT)), mul(u, -6));
  const c = add(add(hip, mul(n, -wB)), mul(u, ext)), d = add(add(hip, mul(n, wB)), mul(u, ext));
  g.beginPath(); g.moveTo(b[0], b[1]);
  g.quadraticCurveTo(sh[0] - u[0] * 18, sh[1] - u[1] * 18, a[0], a[1]);
  g.quadraticCurveTo(a[0] + n[0] * 6 + u[0] * 30, a[1] + n[1] * 6 + u[1] * 30, d[0], d[1]);
  g.lineTo(c[0], c[1]);
  g.quadraticCurveTo(b[0] - n[0] * 6 + u[0] * 30, b[1] - n[1] * 6 + u[1] * 30, b[0], b[1]); g.closePath();
  return { u, n };
}
function drawTorso(g, p, ch, o) {
  const top = ch.top || 'tshirt', c = topColor(ch), d = shade(c, -0.18), big = ch.build === 'big' ? 1.25 : ch.build === 'slim' ? 0.88 : 1;
  const wT = 38 * big, wB = (top === 'dress' || top === 'gown' ? 44 : 38) * big;
  if (top === 'none') { line(g, [p.sh, p.hip], 8); return; }
  const ext = top === 'dress' ? 70 : top === 'gown' ? 80 : top === 'labcoat' ? 60 : top === 'jacket' || top === 'suit' ? 14 : 10;
  const { u, n } = torsoPath(g, p.sh, p.hip, wT, top === 'dress' || top === 'gown' ? wB * 1.35 : wB, ext); ink(g, c);
  const at = (k, side) => add(add(p.sh, mul(sub(p.hip, p.sh), k)), mul(n, side));
  g.save(); torsoPath(g, p.sh, p.hip, wT, wB, ext); g.clip();
  // back-side shade
  g.fillStyle = alpha(shade(c, -0.35), 0.25); const s0 = at(-0.2, -wT * 0.55); g.beginPath(); g.moveTo(s0[0], s0[1]); const s1 = at(1.4, -wB * 0.55); g.lineTo(s1[0], s1[1]); const s2 = at(1.4, -wB * 2); g.lineTo(s2[0], s2[1]); const s3 = at(-0.2, -wT * 2); g.lineTo(s3[0], s3[1]); g.fill();
  g.restore();
  const lw = OL * 0.8;
  switch (top) {
    case 'hoodie': {
      line(g, [at(0.05, 4), at(1.05, 4)], lw * 0.9, shade(c, -0.35));                      // zipper
      for (const s of [-1, 1]) { const a = at(0.02, 4 + s * 12), b = at(0.42, 4 + s * 14); line(g, [a, b], 3.5, '#f4f4f6'); ell(g, b[0], b[1] + 4, 3.5, 6); ink(g, '#f4f4f6', 2.5); }
      const pk1 = at(0.68, -wB * 0.7), pk2 = at(0.68, wB * 0.75); g.beginPath(); g.moveTo(pk1[0], pk1[1]); g.lineTo(pk2[0], pk2[1]); g.strokeStyle = INK; g.lineWidth = lw * 0.7; g.stroke();
      line(g, [at(1.0, -wB), at(1.0, wB)], lw * 0.7);                                       // waistband
      break; }
    case 'overalls': {                                              // shirt (color2) + bib & straps (color)
      const oc = ch.color || '#3a6ea5'; const a = at(0.34, -wT * 0.62), b = at(0.34, wT * 0.62), cc = at(1.12, wB * 1.02), dd = at(1.12, -wB * 1.02);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(cc[0], cc[1]); g.lineTo(dd[0], dd[1]); g.closePath(); ink(g, oc, lw);
      for (const sd of [-1, 1]) { line(g, [at(-0.02, sd * wT * 0.55), at(0.36, sd * wT * 0.5)], 10 + lw * 2); line(g, [at(-0.02, sd * wT * 0.55), at(0.36, sd * wT * 0.5)], 10, oc); const bt = at(0.4, sd * wT * 0.48); ell(g, bt[0], bt[1], 4, 4); ink(g, '#ffd23f', 2); }
      const pk = at(0.5, -12); g.beginPath(); g.rect(pk[0], pk[1], 26, 20); ink(g, shade(oc, -0.12), lw * 0.6); break; }
    case 'police': case 'scrubs': {
      if (top === 'scrubs') { const a = at(-0.02, -16), b = at(-0.02, 16), m = at(0.3, 1); line(g, [a, m, b], lw); const pk = at(0.35, 8); g.beginPath(); g.rect(pk[0], pk[1], 18, 16); ink(g, null, lw * 0.6); break; }
      const a = at(-0.02, -16), b = at(-0.02, 16), m = at(0.22, 2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(m[0], m[1]); g.lineTo(b[0], b[1]); g.closePath(); ink(g, shade(c, 0.35), lw);
      line(g, [at(0.05, 2), at(1.08, 2)], lw * 0.7); for (const sd of [-1, 1]) line(g, [at(-0.04, sd * wT * 0.4), at(-0.04, sd * wT * 0.9)], 9, shade(c, -0.3));
      const st = at(0.38, -wT * 0.45); g.save(); g.translate(st[0], st[1]); g.beginPath(); for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? 5 : 11, ag = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(ag) * rr2, Math.sin(ag) * rr2); } g.closePath(); ink(g, '#ffd23f', 2); g.restore();
      line(g, [at(1.02, -wB), at(1.02, wB)], 9, '#1d1b22'); break; }
    case 'shirt': case 'jacket': case 'suit': case 'labcoat': {
      const inner = ch.color2 || (top === 'suit' ? '#f4f4f7' : shade(c, 0.5));
      g.beginPath(); const v1 = at(-0.02, -16), v2 = at(-0.02, 16), v3 = at(0.45, 2); g.moveTo(v1[0], v1[1]); g.lineTo(v3[0], v3[1]); g.lineTo(v2[0], v2[1]); g.closePath(); ink(g, top === 'shirt' ? c : inner, lw);
      if (top === 'suit' || (ch.accessory || []).includes('tie')) { const t1 = at(0.02, 2), t2 = at(0.4, 2); g.beginPath(); g.moveTo(t1[0] - 5, t1[1]); g.lineTo(t1[0] + 5, t1[1]); g.lineTo(t2[0] + 7, t2[1]); g.lineTo(t2[0], t2[1] + 10); g.lineTo(t2[0] - 7, t2[1]); g.closePath(); ink(g, ch.tieColor || '#c0392b', lw * 0.7); }
      line(g, [at(0.05, 2), at(1.08, 2)], lw * 0.7);
      for (const s of [-1, 1]) { const l1 = at(-0.02, s * 18), l2 = at(0.42, s * 5), l3 = at(0.2, s * 26); g.beginPath(); g.moveTo(l1[0], l1[1]); g.lineTo(l2[0], l2[1]); g.lineTo(l3[0], l3[1]); g.closePath(); ink(g, top === 'shirt' ? c : d, lw * 0.8); }
      if (top === 'shirt') for (let k = 0; k < 3; k++) { const b = at(0.55 + k * 0.17, 8); ell(g, b[0], b[1], 2.6, 2.6); g.fillStyle = INK; g.fill(); }
      break; }
    case 'tshirt': case 'tank': { const a = at(-0.02, -14), b = at(-0.02, 14), m = at(0.12, 1); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1] + 8, b[0], b[1]); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); if (ch.color2) line(g, [at(0.45, -wT), at(0.45, wT)], 10, ch.color2); break; }
    case 'sweater': { for (const k of [0.98]) line(g, [at(k, -wB), at(k, wB)], 8, d); const a = at(-0.02, -16), b = at(-0.02, 16); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(p.sh[0], p.sh[1] + 16, b[0], b[1]); g.strokeStyle = INK; g.lineWidth = lw * 1.4; g.stroke(); break; }
    case 'dress': case 'gown': { const a = at(-0.02, -14), b = at(-0.02, 14); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(p.sh[0], p.sh[1] + 14, b[0], b[1]); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
      if (top === 'gown') for (let i = 0; i < 6; i++) { const q = at(0.2 + i * 0.22, -20 + (i % 3) * 18); ell(g, q[0], q[1], 3, 3); g.fillStyle = shade(c, -0.3); g.fill(); } break; }
  }
}

function drawArm(g, root, e, h, ch, far) {
  const top = ch.top || 'tshirt', c = topColor(ch), sc = far ? shade(c, -0.12) : c;
  const skin = col(ch.skin || 'toon', SKINS);
  if (LONG.has(top)) { const cuff = add(e, mul(sub(h, e), 0.86)); tube(g, [root, e, cuff], 24, sc); }
  else { line(g, [root, e, h], 7); if (SHORT.has(top)) tube(g, [root, add(root, mul(sub(e, root), 0.55))], 26, sc); }
  if (!far && (ch.accessory || []).includes('cast')) tube(g, [add(e, mul(sub(h, e), 0.08)), add(e, mul(sub(h, e), 0.9))], 30, '#f6f4ee');
  // hand: rounded mitten with a thumb
  const dir = nrm(sub(h, e)), ang = Math.atan2(dir[1], dir[0]);
  g.save(); g.translate(h[0], h[1]); g.rotate(ang);
  ell(g, 8, -11, 8.5, 6.5, -0.5); ink(g, skin, OL * 0.75);                   // thumb
  ell(g, 11, 0, 16, 12); ink(g, skin, OL * 0.75);
  g.restore();
}
function drawLeg(g, hip, k, f, ch, far) {
  if (ch.legs) tube(g, [hip, k, add(k, mul(sub(f, k), 0.88))], 26, far ? shade(ch.legs, -0.15) : ch.legs);
  else line(g, [hip, k, f], 7.5);
  ell(g, f[0] + 9, f[1] - 6, 15, 8); ink(g, ch.shoes || INK, OL * 0.6);
}

// ---------------- the figure ----------------
// o: { x, y, s, facing, pose, ch, expr, talk, blink, look, front, alpha, shadow, rot, prop, t }
export function drawToon(g, o) {
  const ch = o.ch || {}, s = (o.s ?? 1) * (ch.kid || ch.age === 'kid' ? 0.72 : 1) * (ch.height || 1), facing = o.facing ?? 1;
  const p0 = typeof o.pose === 'string' ? POSES[o.pose] : (o.pose || POSES.stand);
  const p = {}; for (const k in p0) p[k] = P(p0[k]);
  if (ch.age === 'old') { p.head = add(p.head, [8, 8]); p.sh = add(p.sh, [5, 4]); }
  const front = !!o.front, off = front ? 34 : 13;
  const rootF = add(p.sh, [off, 10]), rootB = add(p.sh, [-off * (front ? 1 : 0.6), 10]);
  const eF = add(p.eF, [front ? off : 6, 0]), hF = add(p.hF, [front ? off : 6, 0]);
  const eB = add(p.eB, [front ? -off : -2, 0]), hB = add(p.hB, [front ? -off : -2, 0]);
  const hipF = add(p.hip, [front ? 12 : 6, 0]), hipB = add(p.hip, [front ? -12 : -6, 0]);
  const kB = front ? add(p.kB, [-10, 0]) : p.kB, fB = front ? add(p.fB, [-6, 0]) : p.fB;
  const hd = add(p.sh, mul(nrm(sub(p.head, p.sh)), R + 10 * (ch.kid ? 0.6 : 1)));
  if (ch.kid || ch.age === 'kid') { /* kids: bigger head relative to body */ }
  g.save(); g.globalAlpha *= o.alpha ?? 1;
  g.translate(o.x, o.y);
  if (o.shadow !== false) { g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(0, 4, 70 * s, 12 * s, 0, 0, Math.PI * 2); g.fill(); }
  g.scale(s * facing, s); if (o.rot) g.rotate(o.rot);
  const kidHead = ch.kid || ch.age === 'kid' ? 1.18 : 1;
  if ((ch.accessory || []).includes('astroPack')) { rr(g, p.sh[0] - 66, p.sh[1] - 10, 50, 96, 10); ink(g, '#d9dce4', OL * 0.8); rr(g, p.sh[0] - 60, p.sh[1] + 10, 14, 30, 4); ink(g, '#e8453c', OL * 0.4); }
  if ((ch.accessory || []).includes('wings')) for (const k of [0.82, 1]) { g.save(); g.translate(p.sh[0] - 14, p.sh[1] + 30); g.scale(k * 0.72, k * 0.72); g.rotate(-0.25 + Math.sin((o.t ?? 0) * 3) * 0.08 + (1 - k) * 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-60, -150, -190, -170, -230, -90); g.bezierCurveTo(-190, -70, -200, -30, -170, -10); g.bezierCurveTo(-150, 10, -150, 40, -110, 50); g.bezierCurveTo(-70, 60, -30, 40, 0, 0); g.closePath(); ink(g, k < 1 ? '#e6eaf2' : '#ffffff', OL * 0.8); for (const q of [[-80, -40, -170, -70], [-60, 0, -150, -10]]) line(g, [[q[0], q[1]], [q[2], q[3]]], 3, '#c9d3e0'); g.restore(); }
  drawArm(g, rootB, eB, hB, ch, true);
  if (ch.tail) { const tc = ch.tail, w = Math.sin((o.t ?? 0) * 2.4) * 18; g.beginPath(); g.moveTo(p.hip[0] - 40, p.hip[1] - 10); g.bezierCurveTo(p.hip[0] - 50, p.hip[1] + 60, p.hip[0] + 40 + w, p.hip[1] + 90, p.hip[0] + 10 + w, p.hip[1] + 140); g.bezierCurveTo(p.hip[0] - 20 + w, p.hip[1] + 170, p.hip[0] - 50 + w, p.hip[1] + 150, p.hip[0] - 40 + w, p.hip[1] + 125); g.bezierCurveTo(p.hip[0] - 5 + w, p.hip[1] + 120, p.hip[0] + 5, p.hip[1] + 70, p.hip[0] - 10, p.hip[1] + 50); g.bezierCurveTo(p.hip[0] + 30, p.hip[1] + 40, p.hip[0] + 44, p.hip[1] + 10, p.hip[0] + 40, p.hip[1] - 10); g.closePath(); ink(g, tc, OL * 0.9); }
  else { drawLeg(g, hipB, kB, fB, ch, true);
  drawLeg(g, hipF, p.kF, p.fF, ch, false); }
  if (ch.skirt) { const { n } = torsoPath(g, p.hip, add(p.hip, [0, 60]), 36, 52, 0); ink(g, ch.skirt); }
  line(g, [p.sh, hd], 8);                                                       // neck
  drawTorso(g, p, ch, o);
  torsoOverlays(g, p, ch);
  if (ch.shirtText) { const mx = (p.sh[0] + p.hip[0]) / 2 + 4, my = lerp(p.sh[1], p.hip[1], 0.42); g.save(); g.translate(mx, my); if (g.getTransform().a < 0) g.scale(-1, 1); g.fillStyle = ch.textColor || INK; g.font = `900 ${ch.shirtText.length > 8 ? 13 : 16}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; ch.shirtText.split('\n').forEach((l, k, A) => g.fillText(l, 0, (k - (A.length - 1) / 2) * 16)); g.restore(); }
  if (ch.top === 'hoodie') { g.beginPath(); g.ellipse(p.sh[0] - 4, p.sh[1] - 4, 36, 14, 0, Math.PI * 0.95, Math.PI * 2.05); ink(g, shade(topColor(ch), -0.1), OL * 0.8); }
  if ((ch.accessory || []).includes('collar')) { rr(g, p.sh[0] - 6, p.sh[1] - 2, 16, 14, 3); ink(g, '#ffffff', OL * 0.5); }
  if ((ch.accessory || []).includes('whistle')) { g.strokeStyle = ch.cordColor || '#e8453c'; g.lineWidth = 3; g.beginPath(); g.moveTo(p.sh[0] - 14, p.sh[1] - 4); g.lineTo(p.sh[0] + 4, p.sh[1] + 46); g.lineTo(p.sh[0] + 18, p.sh[1] - 4); g.stroke(); rr(g, p.sh[0] - 4, p.sh[1] + 42, 24, 12, 5); ink(g, '#c9ced6', OL * 0.5); }
  if ((ch.accessory || []).includes('goldChain')) { g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(p.sh[0] + 2, p.sh[1] - 2, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); g.strokeStyle = '#f2c21a'; g.lineWidth = 5; g.stroke(); }
  if ((ch.accessory || []).includes('necklace')) { g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.arc(p.sh[0] + 2, p.sh[1] - 4, 16, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  const prop = o.prop === undefined ? (ch.prop && TPROPS[ch.prop]) || null : o.prop;   // ch.prop = a role's default tool
  if (prop && prop.behind) prop.draw(g, hF, hB, p, o.t ?? 0);
  drawArm(g, rootF, eF, hF, ch, false);
  if (prop && !prop.behind) prop.draw(g, hF, hB, p, o.t ?? 0);
  // head (counter-mirror so text-free faces still read correctly; hair parting follows facing)
  drawHead(g, hd[0], hd[1], R * kidHead, ch, { expr: o.expr, talk: o.talk, blink: o.blink, look: o.look, front, t: o.t ?? 0, override: o.override });
  g.restore();
  return { head: [o.x + hd[0] * s * facing, o.y + hd[1] * s, R * kidHead * s] };
}

// giant close-up: the head of radius Rr centred at (cx, cy), shoulders below (cropped by the frame)
export function toonFace(g, cx, cy, Rr, o = {}) {
  const s = Rr / R, p = POSES.stand, sh = P(p.sh), hd = add(sh, mul(nrm(sub(P(p.head), sh)), R + 10));
  g.save(); g.translate(cx, cy); if (o.tilt) g.rotate(o.tilt); g.translate(-cx, -cy);
  drawToon(g, { ...o, x: cx - hd[0] * s * (o.facing ?? 1), y: cy - hd[1] * s, s, front: o.front ?? true, shadow: false, pose: o.pose || 'stand' });
  g.restore();
}

// ---------------- props held in hand ----------------
export const TPROPS = {
  phone: { draw(g, h) { g.save(); g.translate(h[0] + 8, h[1] - 14); g.rotate(-0.2); rr(g, -10, -20, 20, 38, 4); ink(g, '#2a2833', OL * 0.7); rr(g, -7, -16, 14, 28, 2); g.fillStyle = '#8fd0ff'; g.fill(); g.restore(); } },
  cup: { draw(g, h) { g.save(); g.translate(h[0] + 6, h[1] - 8); rr(g, -11, -22, 22, 26, 4); ink(g, '#f4f0e8', OL * 0.7); g.restore(); } },
  letter: { draw(g, h) { g.save(); g.translate(h[0] + 10, h[1] - 10); g.rotate(-0.15); rr(g, -18, -24, 36, 46, 2); ink(g, '#ffffff', OL * 0.6); for (let k = 0; k < 4; k++) line(g, [[-11, -14 + k * 9], [11, -14 + k * 9]], 2, '#9aa'); g.restore(); } },
  knife: { draw(g, h) { g.save(); g.translate(h[0], h[1]); g.rotate(-0.9); rr(g, -4, -6, 26, 10, 3); ink(g, '#5a3a26', OL * 0.6); g.beginPath(); g.moveTo(22, -6); g.lineTo(70, -2); g.lineTo(22, 4); g.closePath(); ink(g, '#dfe3ea', OL * 0.6); g.restore(); } },
  flowers: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1] - 6); line(g, [[0, 0], [-6, -40]], 4, '#3f8a45'); line(g, [[0, 0], [8, -38]], 4, '#3f8a45'); for (const [x, y, c] of [[-8, -46, '#f25a7a'], [9, -44, '#ffd23f'], [0, -56, '#f29ac0']]) { ell(g, x, y, 10, 10); ink(g, c, OL * 0.6); } g.restore(); } },
  bag: { draw(g, h) { g.save(); g.translate(h[0], h[1] + 6); rr(g, -22, 0, 44, 36, 6); ink(g, '#c96a3a', OL * 0.7); g.beginPath(); g.arc(0, 2, 12, Math.PI, 0); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.restore(); } },
  wrench: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1] - 4); g.rotate(-0.8); rr(g, -4, -5, 62, 10, 4); ink(g, '#b9c2cc', OL * 0.5); g.beginPath(); g.arc(64, 0, 13, 0.6, 2 * Math.PI - 0.6); g.lineTo(58, 0); g.closePath(); ink(g, '#b9c2cc', OL * 0.5); g.restore(); } },
  spatula: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1] - 4); g.rotate(-1.0); rr(g, -4, -4, 48, 8, 3); ink(g, '#5a3a26', OL * 0.5); rr(g, 44, -12, 34, 24, 4); ink(g, '#c9ced6', OL * 0.5); g.restore(); } },
  baton: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1]); g.rotate(-0.6); rr(g, -6, -6, 80, 12, 6); ink(g, '#1d1b22', OL * 0.5); g.restore(); } },
  notebook: { draw(g, h) { g.save(); g.translate(h[0] + 14, h[1] - 18); g.rotate(-0.1); rr(g, -18, -24, 36, 46, 3); ink(g, '#f2c21a', OL * 0.5); rr(g, -14, -20, 28, 38, 2); ink(g, '#ffffff', OL * 0.3); g.restore(); } },
  tray: { draw(g, h) { g.save(); g.translate(h[0] + 10, h[1] - 8); rr(g, -50, -6, 100, 10, 4); ink(g, '#c9ced6', OL * 0.5); rr(g, -30, -36, 22, 30, 4); ink(g, 'rgba(210,235,255,.9)', OL * 0.4); g.beginPath(); g.arc(18, -8, 20, Math.PI, 0); ink(g, '#c9ced6', OL * 0.5); g.restore(); } },
  box: { draw(g, h, hB) { const x = (h[0] + hB[0]) / 2 + 6, y = (h[1] + hB[1]) / 2; g.save(); g.translate(x, y - 20); rr(g, -40, -34, 80, 64, 4); ink(g, '#c98a5a', OL * 0.6); line(g, [[-40, -14], [40, -14]], 3, '#8a5a36'); g.restore(); } },
  broom: { draw(g, h) { g.save(); g.translate(h[0], h[1]); g.rotate(0.25); line(g, [[0, -60], [0, 150]], 8, '#a8693e'); line(g, [[0, -60], [0, 150]], 2, INK); g.beginPath(); g.moveTo(-26, 150); g.lineTo(26, 150); g.lineTo(34, 200); g.lineTo(-34, 200); g.closePath(); ink(g, '#e8c165', OL * 0.5); g.restore(); } },
  metalDetector: { draw(g, h) { g.save(); g.translate(h[0], h[1]); g.rotate(0.55); line(g, [[0, 0], [0, 190]], 9); line(g, [[0, 0], [0, 190]], 4, '#b9c2cc'); rr(g, -12, 18, 24, 40, 6); ink(g, '#2a2e38', OL * 0.5); ell(g, 6, 205, 46, 16); ink(g, '#3a6ea5', OL * 0.7); g.restore(); } },
  disk: { draw(g, h) { ell(g, h[0] + 16, h[1] - 18, 20, 20); ink(g, '#c9a46a', OL * 0.6); ell(g, h[0] + 16, h[1] - 18, 12, 12); ink(g, '#a8693e', 2); g.save(); g.globalCompositeOperation = 'lighter'; ell(g, h[0] + 10, h[1] - 26, 6, 4); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); g.restore(); } },
  fork: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1] - 6); g.rotate(-0.5); rr(g, -4, 0, 8, 44, 3); ink(g, '#c9ced6', OL * 0.4); for (const x of [-8, -2, 4]) line(g, [[x + 2, 0], [x + 2, -22]], 3, '#c9ced6'); g.restore(); } },
  headset: { draw() {} },
  gun: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1] - 4); rr(g, -4, -14, 58, 18, 4); ink(g, '#2a2833', OL * 0.6); rr(g, -6, -2, 18, 30, 4); ink(g, '#2a2833', OL * 0.6); g.restore(); } },
  flashlight: { draw(g, h, hB, p, t) { g.save(); g.translate(h[0] + 4, h[1]); rr(g, -6, -9, 44, 18, 5); ink(g, '#3a3a44', OL * 0.6); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(40, 0, 340, 0); gr.addColorStop(0, 'rgba(255,245,200,.55)'); gr.addColorStop(1, 'rgba(255,245,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(40, -8); g.lineTo(340, -90); g.lineTo(340, 90); g.lineTo(40, 8); g.closePath(); g.fill(); g.restore(); } },
  match: { draw(g, h, hB, p, t) { g.save(); g.translate(h[0] + 6, h[1] - 6); g.rotate(-0.3); line(g, [[0, 0], [0, -46]], 6, '#d9a066'); line(g, [[0, 0], [0, -46]], 2, INK); ell(g, 0, -50, 6, 7); ink(g, '#c0392b', 2); flame(g, 0, -60, 1 + 0.12 * Math.sin(t * 23), t); g.restore(); } },
  oldPhone: { draw(g, h) { g.save(); g.translate(h[0] + 2, h[1] - 10); g.rotate(-1.2); rr(g, -34, -9, 68, 18, 8); ink(g, '#2a2833', OL * 0.6); ell(g, -34, 0, 12, 14); ink(g, '#2a2833', OL * 0.6); ell(g, 34, 0, 12, 14); ink(g, '#2a2833', OL * 0.6); g.restore(); g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= 30; k++) { const u = k / 30; g.lineTo(h[0] + 6 + Math.sin(u * 40) * 7, h[1] + u * 140); } g.stroke(); } },
  clipboard: { draw(g, h) { g.save(); g.translate(h[0] + 12, h[1] - 30); g.rotate(-0.12); rr(g, -26, -36, 52, 72, 4); ink(g, '#b5834e', OL * 0.6); rr(g, -20, -26, 40, 56, 2); ink(g, '#ffffff', OL * 0.4); rr(g, -10, -42, 20, 12, 3); ink(g, '#9aa3ad', OL * 0.4); for (let k = 0; k < 4; k++) line(g, [[-14, -14 + k * 11], [14, -14 + k * 11]], 2, '#9aa'); g.restore(); } },
  glass: { draw(g, h) { g.save(); g.translate(h[0] + 8, h[1] - 6); g.beginPath(); g.moveTo(-14, -40); g.lineTo(14, -40); g.lineTo(11, 4); g.lineTo(-11, 4); g.closePath(); ink(g, 'rgba(210,235,255,.85)', OL * 0.5); g.fillStyle = 'rgba(120,190,240,.75)'; g.fillRect(-11, -22, 22, 25); g.restore(); } },
  mic: { draw(g, h) { g.save(); g.translate(h[0] + 6, h[1] - 6); g.rotate(-0.5); rr(g, -5, 0, 10, 46, 4); ink(g, '#2a2833', OL * 0.5); ell(g, 0, -8, 13, 14); ink(g, '#c0392b', OL * 0.5); g.restore(); } },
  magicLamp: { draw(g, h) { g.save(); g.translate(h[0] + 10, h[1] - 6); g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(-30, -26, 10, -24); g.quadraticCurveTo(40, -24, 70, -40); g.quadraticCurveTo(52, -14, 30, 4); g.quadraticCurveTo(0, 14, -40, 0); g.closePath(); ink(g, '#f2c21a', OL * 0.6); ell(g, -6, -28, 16, 8); ink(g, '#e0a810', OL * 0.5); ell(g, -6, -38, 6, 6); ink(g, '#f2c21a', OL * 0.5); g.beginPath(); g.arc(-44, -8, 14, Math.PI * 0.5, Math.PI * 1.5); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.restore(); } },
  tickets: { draw(g, h) { g.save(); g.translate(h[0] + 12, h[1] - 16); for (const [a, dx] of [[-0.25, -8], [0.12, 8]]) { g.save(); g.translate(dx, 0); g.rotate(a); rr(g, -30, -16, 60, 32, 4); ink(g, '#7cc8ff', OL * 0.5); line(g, [[12, -16], [12, 16]], 2); g.fillStyle = INK; g.font = '900 13px Nunito'; g.textAlign = 'center'; g.fillText('✈', -8, 5); g.restore(); } g.restore(); } },
  drill: { draw(g, h, hB, p, t) { g.save(); g.translate(h[0] + 6, h[1] - 4); g.rotate(-0.5); rr(g, -10, -8, 90, 16, 7); ink(g, '#e6eaf2', OL * 0.6); rr(g, 70, -12, 20, 24, 5); ink(g, '#7cc8ff', OL * 0.5); g.save(); g.translate(98, 0); g.rotate(t * 60); line(g, [[-10, 0], [10, 0]], 4, '#9aa3ad'); g.restore(); line(g, [[88, 0], [112, 0]], 3, '#9aa3ad'); g.restore(); } },
  slipper: { draw(g, h) { g.save(); g.translate(h[0] + 8, h[1] - 10); g.rotate(-1.1); rr(g, -12, -10, 80, 34, 16); ink(g, '#3a6ea5', OL * 0.6); g.beginPath(); g.moveTo(20, -10); g.quadraticCurveTo(36, 12, 52, -10); g.strokeStyle = '#e8453c'; g.lineWidth = 7; g.stroke(); g.restore(); } },
  statement: { draw(g, h) { g.save(); g.translate(h[0] + 14, h[1] - 26); g.rotate(-0.12); rr(g, -26, -36, 52, 70, 2); ink(g, '#ffffff', OL * 0.5); g.fillStyle = '#e8453c'; g.font = '900 12px Nunito'; g.textAlign = 'center'; g.fillText('BANK', 0, -20); for (let k = 0; k < 4; k++) line(g, [[-16, -6 + k * 9], [16, -6 + k * 9]], 2, '#9aa'); g.fillStyle = '#e8453c'; g.fillText('-$$$', 0, 30); g.restore(); } },
  suitcase: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1] + 4); line(g, [[-14, 0], [-14, 14]], 5); line(g, [[14, 0], [14, 14]], 5); line(g, [[-14, 0], [14, 0]], 5); rr(g, -44, 14, 88, 110, 10); ink(g, '#f29ac0', OL * 0.6); for (const x of [-20, 20]) line(g, [[x, 18], [x, 120]], 4, '#d47aa0'); g.restore(); } },
  magazine: { draw(g, h, hB) { const x = (h[0] + hB[0]) / 2 + 10, y = (h[1] + hB[1]) / 2 - 20; g.save(); g.translate(x, y); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -30); g.lineTo(s * 48, -38); g.lineTo(s * 48, 30); g.lineTo(0, 36); g.closePath(); ink(g, s < 0 ? '#ffffff' : '#ffd23f', OL * 0.5); } g.restore(); } },
  juice: { draw(g, h) { g.save(); g.translate(h[0] + 8, h[1] - 6); g.beginPath(); g.moveTo(-15, -50); g.lineTo(15, -50); g.lineTo(11, 4); g.lineTo(-11, 4); g.closePath(); ink(g, '#ffae3a', OL * 0.5); line(g, [[4, -50], [16, -76]], 4, '#e8453c'); g.beginPath(); g.arc(-12, -50, 10, Math.PI, Math.PI * 2); ink(g, '#ffd23f', OL * 0.4); g.restore(); } },
  cane: { draw(g, h) { g.save(); g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(h[0] + 10, h[1] - 6); g.lineTo(h[0] + 26, 0); g.stroke(); g.strokeStyle = '#a8693e'; g.lineWidth = 6; g.stroke(); g.beginPath(); g.arc(h[0] - 2, h[1] - 6, 12, Math.PI, 0); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#a8693e'; g.lineWidth = 6; g.stroke(); g.restore(); } },
  book: { draw(g, h) { g.save(); g.translate(h[0] + 12, h[1] - 14); g.rotate(-0.1); rr(g, -24, -30, 48, 58, 3); ink(g, '#2a2228', OL * 0.6); line(g, [[0, -20], [0, 8]], 4, '#ffd23f'); line(g, [[-10, -10], [10, -10]], 4, '#ffd23f'); g.restore(); } },
  ruler: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1] - 4); g.rotate(-1.1); rr(g, -6, -8, 120, 16, 2); ink(g, '#e8c165', OL * 0.5); for (let k = 0; k < 10; k++) line(g, [[4 + k * 11, -8], [4 + k * 11, k % 2 ? -2 : 2]], 2); g.restore(); } },
  newspaper: { draw(g, h, hB) { const x = (h[0] + hB[0]) / 2 + 14, y = (h[1] + hB[1]) / 2 - 30; g.save(); g.translate(x, y); rr(g, -62, -48, 124, 92, 2); ink(g, '#f4f1e8', OL * 0.6); line(g, [[0, -48], [0, 44]], 2, '#9aa'); g.fillStyle = INK; g.font = '900 13px Nunito'; g.textAlign = 'center'; g.fillText('NEWS', -30, -30); for (let k = 0; k < 5; k++) { line(g, [[-54, -16 + k * 11], [-8, -16 + k * 11]], 2, '#9aa'); line(g, [[8, -36 + k * 11], [54, -36 + k * 11]], 2, '#9aa'); } g.restore(); } },
  token: { draw(g, h) { g.save(); g.translate(h[0] + 12, h[1] - 18); g.rotate(-0.15); rr(g, -22, -16, 44, 32, 3); ink(g, '#fff6c8', OL * 0.5); g.fillStyle = INK; g.font = '900 15px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('487', 0, 1); g.restore(); } },
  toyGun: { draw(g, h) { g.save(); g.translate(h[0] + 4, h[1] - 4); rr(g, -4, -14, 58, 18, 4); ink(g, '#3a3a44', OL * 0.6); rr(g, 50, -14, 10, 18, 2); ink(g, '#ff8a1e', OL * 0.5); rr(g, -6, -2, 18, 30, 4); ink(g, '#3a3a44', OL * 0.6); g.restore(); } },
  scissors: { draw(g, h, hB, p, t) { const o = 0.25 + 0.2 * Math.abs(Math.sin(t * 12)); g.save(); g.translate(h[0] + 8, h[1] - 8); for (const s of [-1, 1]) { g.save(); g.rotate(-0.6 + s * o); rr(g, 0, -3, 56, 6, 3); ink(g, '#c9ced6', OL * 0.4); ell(g, -8, 0, 9, 7); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.restore(); } g.restore(); } },
  shaver: { draw(g, h, hB, p, t) { g.save(); g.translate(h[0] + 6 + Math.sin(t * 90) * 1.5, h[1] - 10); g.rotate(-0.9); rr(g, -8, -14, 70, 28, 10); ink(g, '#2a2833', OL * 0.6); rr(g, 58, -16, 14, 32, 3); ink(g, '#c9ced6', OL * 0.5); g.restore(); } },
  teacup: { draw(g, h, hB, p, t) { g.save(); g.translate(h[0] + 8, h[1] - 10); g.beginPath(); g.ellipse(0, 6, 24, 6, 0, 0, 7); ink(g, '#ffffff', OL * 0.4); g.beginPath(); g.moveTo(-16, -18); g.lineTo(16, -18); g.quadraticCurveTo(16, 4, 0, 4); g.quadraticCurveTo(-16, 4, -16, -18); g.closePath(); ink(g, '#ffffff', OL * 0.5); g.beginPath(); g.arc(19, -10, 6, -1.4, 1.4); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (const dx of [-6, 6]) { g.beginPath(); g.moveTo(dx, -24); g.quadraticCurveTo(dx + 6 * Math.sin(t * 3 + dx), -36, dx, -48); g.stroke(); } g.restore(); } },
  flag: { draw(g, h, hB, p, t) { g.save(); g.translate(h[0] + 6, h[1]); line(g, [[0, 60], [0, -170]], 6, '#c9ced6'); g.beginPath(); g.moveTo(2, -168); for (let k = 0; k <= 8; k++) g.lineTo(2 + k * 12, -168 + Math.sin(t * 5 + k) * 5); for (let k = 8; k >= 0; k--) g.lineTo(2 + k * 12, -110 + Math.sin(t * 5 + k) * 5); g.closePath(); ink(g, '#ffffff', OL * 0.5); g.fillStyle = '#e8453c'; g.fillRect(10, -158, 28, 22); g.restore(); } },
  camcorder: { draw(g, h, hB, p, t) { g.save(); g.translate(h[0] + 10, h[1] - 20); rr(g, -20, -22, 64, 40, 8); ink(g, '#2a2833', OL * 0.6); ell(g, 50, -2, 14, 14); ink(g, '#5a6a8a', OL * 0.5); if ((t * 2) % 1 < 0.5) { ell(g, -10, -14, 4, 4); g.fillStyle = '#e8453c'; g.fill(); } g.restore(); } },
  chalk: { draw(g, h) { g.save(); g.translate(h[0] + 10, h[1] - 8); g.rotate(-0.7); rr(g, -4, -4, 30, 9, 3); ink(g, '#ffffff', OL * 0.4); g.restore(); } },
  chalkBroken: { draw(g, h) { g.save(); g.translate(h[0] + 10, h[1] - 8); g.rotate(-0.7); rr(g, -4, -4, 14, 9, 2); ink(g, '#ffffff', OL * 0.4); g.rotate(1.3); rr(g, 18, 4, 14, 9, 2); ink(g, '#ffffff', OL * 0.4); g.restore(); } },
  ring: { draw(g, h) { g.save(); g.translate(h[0] + 10, h[1] - 6); rr(g, -14, -12, 28, 22, 4); ink(g, '#c0392b', OL * 0.6); g.beginPath(); g.arc(0, -16, 7, 0, Math.PI * 2); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.stroke(); g.restore(); } },
};

// pose helpers for the cartoon rig
// sitBed: sitting up in a bed (legs straight forward under the blanket; place y = mattress top + 100*s)
export const sitBed = { ...POSES.sit, kF: [52, -74], fF: [104, -70], kB: [48, -72], fB: [100, -68] };
// withArms(base, armsPose): keep the body of `base` (e.g. sit, sitBed) and take the arms of another pose (talk, explain, point…)
export function withArms(base, arms) {
  const b = typeof base === 'string' ? POSES[base] : base, a = typeof arms === 'string' ? POSES[arms] : arms, d = [b.sh[0] - a.sh[0], b.sh[1] - a.sh[1]];
  const q = { ...b }; for (const k of ['eF', 'hF', 'eB', 'hB']) q[k] = [a[k][0] + d[0], a[k][1] + d[1]]; return q;
}

// evenly spread N characters across a width (for groups whose size changes per video): returns x positions
export function spread(n, cx, width) { if (n <= 1) return [cx]; return [...Array(n)].map((_, i) => cx - width / 2 + (width * i) / (n - 1)); }

// small animated flame (matches, candles, stoves, fire)
export function flame(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s * (1 + 0.08 * Math.sin(t * 17)));
  const f = (w, h, c) => { g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-w, 0, -w * 0.6, -h * 0.6, Math.sin(t * 11) * 3, -h); g.bezierCurveTo(w * 0.6, -h * 0.6, w, 0, 0, 6); g.fillStyle = c; g.fill(); };
  f(13, 34, '#ff8a1e'); f(8, 22, '#ffd23f'); g.restore();
}

// apron / hi-vis vest drawn over any top
function torsoOverlays(g, p, ch) {
  const acc = ch.accessory || []; if (!acc.includes('apron') && !acc.includes('hivis')) return;
  const big = ch.build === 'big' ? 1.25 : ch.build === 'slim' ? 0.88 : 1, u = nrm(sub(p.hip, p.sh)), n = perp(u);
  const at = (k, side) => add(add(p.sh, mul(sub(p.hip, p.sh), k)), mul(n, side));
  if (acc.includes('hivis')) {
    const pts = [at(-0.04, -36 * big), at(-0.04, -10), at(0.5, 0), at(-0.04, 10), at(-0.04, 36 * big), at(1.08, 39 * big), at(1.08, -39 * big)];
    g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); ink(g, ch.vestColor || '#d8f02a', OL * 0.8);
    for (const k of [0.62, 0.86]) line(g, [at(k, -37 * big), at(k, 37 * big)], 7, '#c9ced6');
  }
  if (acc.includes('apron')) {
    const a = at(0.18, -24), b = at(0.18, 24), c = at(1.55, 34 * big), d = at(1.55, -34 * big);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); ink(g, ch.apronColor || '#ffffff', OL * 0.8);
    line(g, [at(0.18, -22), at(-0.08, 0), at(0.18, 22)], 4); line(g, [at(0.72, -34 * big), at(0.72, 34 * big)], 5, shade(ch.apronColor || '#ffffff', -0.2));
    const pk = at(0.95, -16); g.beginPath(); g.rect(pk[0], pk[1], 32, 20); ink(g, null, OL * 0.5);
  }
}

// where a figure's head will be (before drawing): toonHeadPos({x, y, s, facing, pose, ch}) -> [hx, hy, r]
export function toonHeadPos(o) {
  const ch = o.ch || {}, s = (o.s ?? 1) * (ch.kid || ch.age === 'kid' ? 0.72 : 1) * (ch.height || 1), f = o.facing ?? 1;
  const p0 = typeof o.pose === 'string' ? POSES[o.pose] : (o.pose || POSES.stand);
  const sh = P(p0.sh), hd = add(sh, mul(nrm(sub(P(p0.head), sh)), R + 10));
  return [o.x + hd[0] * s * f, o.y + hd[1] * s, R * s * (ch.kid || ch.age === 'kid' ? 1.18 : 1)];
}
