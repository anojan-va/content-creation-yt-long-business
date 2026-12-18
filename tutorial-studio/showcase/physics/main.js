// Domino spiral -> growing dominoes -> crate wall. Deterministic: window.step() advances one 30 fps frame (6 x 1/120 s physics steps).
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

const W = 1920, H = 1080;
await RAPIER.init();
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
world.timestep = 1 / 120;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#151826');
scene.fog = new THREE.Fog('#151826', 18, 42);
const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
scene.add(new THREE.HemisphereLight('#bcd4ff', '#2a1c14', 0.9));
const sun = new THREE.DirectionalLight('#fff1dc', 2.6);
sun.position.set(8, 14, 6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 });
sun.shadow.bias = -0.0004; scene.add(sun);
const rim = new THREE.DirectionalLight('#7aa2ff', 1.2); rim.position.set(-10, 6, -8); scene.add(rim);

// ground
const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: '#23283a', roughness: 0.85 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
world.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.1, 30).setTranslation(0, -0.1, 0).setFriction(0.8));

const bodies = [];
function box(w, h, d, pos, color, rotY = 0, dens = 1, sleep = false) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05 }));
  m.castShadow = m.receiveShadow = true; scene.add(m);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const rb = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(q).setCanSleep(true).setSleeping(sleep));
  world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setDensity(dens).setFriction(0.6).setRestitution(0.05), rb);
  bodies.push([m, rb]); return rb;
}
// domino path: spiral that curls in, then a straight run into the tower at the centre
const pal = ['#f43f5e', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#6366f1', '#d946ef'];
const pts = [];
for (let a = 0; a <= 7.6; a += 0.01) { const r = 1.6 + a * 0.68; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
const NS = pts.length;
{ const p1 = pts[NS - 1], p0 = pts[NS - 6]; const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz);
  for (let k = 1; k <= 1200; k++) pts.push([p1[0] + dx / L * k * 0.01, p1[1] + dz / L * k * 0.01]); }
const DH = 1.3, GAP = 0.62;
const doms = [];
let acc = GAP, prev = pts[0], sc = 1;
for (let i = 1; i < pts.length; i++) {
  const p = pts[i]; acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p;
  if (acc < GAP * sc) continue; acc = 0;
  if (i > NS) { sc *= 1.22; if (sc > 2.6) break; }
  const q = pts[Math.min(pts.length - 1, i + 3)], o = pts[Math.max(0, i - 3)];
  const ang = Math.atan2(q[1] - o[1], q[0] - o[0]);
  const n = doms.length;
  doms.push(box(0.18 * sc, DH * sc, 0.62 * sc, { x: p[0], y: DH * sc / 2, z: p[1] }, pal[Math.floor(n / 6) % pal.length], -ang, sc > 1 ? 3 : 1.2));
  doms[n].h0 = DH * sc / 2; doms[n].dir = [Math.cos(ang), Math.sin(ang)];
}
const N = doms.length;
const lastP = doms[N - 1].translation(), ld = doms[N - 1].dir;
const tx = lastP.x + ld[0] * 2.3, tz = lastP.z + ld[1] * 2.3;
const tang = Math.atan2(ld[1], ld[0]);
// a wall of light crates across the run, staggered like bricks
const crate = ['#e2e8f0', '#cbd5e1', '#f8fafc', '#94a3b8'];
for (let row = 0; row < 6; row++) for (const lu of [-0.31, 0.31]) {
  const cols = row % 2 ? 6 : 7;
  for (let c = 0; c < cols; c++) {
    const lv = (c - (cols - 1) / 2) * 0.62;
    const x = tx + Math.cos(tang) * lu - Math.sin(tang) * lv, z = tz + Math.sin(tang) * lu + Math.cos(tang) * lv;
    box(0.6, 0.6, 0.6, { x, y: 0.3 + row * 0.6, z }, crate[(row * 7 + c) % 4], -tang, 0.08, true);
  }
}
window._towerTop = () => bodies[bodies.length - 1][1].translation().y.toFixed(2);
let frame = 0;
const FPS = 30, SUB = 6;
window.DUR = 14;
window.fallen = () => doms.filter(d => d.translation().y < d.h0 * 0.6).length + '/' + N + ' wallTop ' + window._towerTop();
function sync() { for (const [m, rb] of bodies) { const p = rb.translation(), q = rb.rotation(); m.position.set(p.x, p.y, p.z); m.quaternion.set(q.x, q.y, q.z, q.w); } }
window.step = () => {
  const t = frame / FPS;
  if (frame === 12) { const d = doms[0], p = d.translation(); d.applyImpulseAtPoint({ x: d.dir[0] * 0.09, y: 0, z: d.dir[1] * 0.09 }, { x: p.x, y: DH * 0.95, z: p.z }, true); }
  for (let s = 0; s < SUB; s++) world.step();
  sync();
  // camera chases the wave front, then settles on the tower
  let fi = doms.findIndex(d => d.translation().y > d.h0 * 0.8);
  const tgt = fi < 0 ? new THREE.Vector3(tx, 1.2, tz) : (() => { const p = doms[Math.min(N - 1, fi + 2)].translation(); return new THREE.Vector3(p.x, 0.4 + p.y * 0.5, p.z); })();
  if (!window._look) window._look = tgt.clone();
  window._look.lerp(tgt, frame < 2 ? 1 : 0.045);
  const look = window._look;
  const ang = 2.4 + t * 0.16, rad = 9.5 + Math.min(4, fi < 0 ? 4 : fi / N * 4), hgt = 5.5 + rad * 0.25;
  if (!window._cp) window._cp = new THREE.Vector3();
  const want = new THREE.Vector3(look.x + Math.cos(ang) * rad, hgt, look.z + Math.sin(ang) * rad);
  window._cp.lerp(want, frame < 2 ? 1 : 0.06);
  cam.position.copy(window._cp);
  if (window.TOP) { cam.position.set(0.01, 26, 0); look.set(0, 0, 0); }
  cam.lookAt(look);
  renderer.render(scene, cam);
  frame++;
};
sync(); window.READY = true;
