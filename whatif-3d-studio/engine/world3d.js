// engine/world3d.js — cinematic 3D worlds for "What if…?" reels (Three.js).
// Space (stars, Milky Way, Earth with day/night + city lights + clouds + atmosphere, Moon, Sun, planets, rings,
// asteroid belts), disasters (debris bursts, shockwaves, smoke, fire, rain/snow/ash), and ground worlds
// (sky dome, low-poly ocean with tides, terrain, cities). Everything is procedural and a pure function of t,
// so every frame renders the same way on every machine. 1 unit = 1 metre on the ground; in space scenes
// 1 unit is free (an Earth radius of 2 reads well).
import * as THREE from 'three';
import { E, V, rng, clamp, lerp, ease, key, shade } from './core.js';
import { stage, canvasTex, mat, basic, getRenderer } from './three-kit.js';
export { THREE };

const C = (c) => new THREE.Color(c);
const TEX = new Map(); // procedural textures are expensive: cache them for the whole render
const cached = (k, fn) => { if (!TEX.has(k)) TEX.set(k, fn()); return TEX.get(k); };

// ---------- 3D value noise / fbm (deterministic) ----------
function hash3(x, y, z, s) { let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
export function noise3(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, k) => a + (b - a) * k, h = (i, j, k) => hash3(xi + i, yi + j, zi + k, s);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
export function fbm3(x, y, z, oct = 5, s = 0) { let a = 0.5, f = 1, sum = 0, n = 0; for (let i = 0; i < oct; i++) { sum += a * noise3(x * f, y * f, z * f, s + i * 17); n += a; a *= 0.5; f *= 2.03; } return sum / n; }
// paint an equirectangular texture: fn(nx, ny, nz, lat, lon) -> [r, g, b, a] (0..255)
function sphereTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const id = g.createImageData(w, h), d = id.data;
  for (let j = 0; j < h; j++) { const lat = Math.PI / 2 - (j + 0.5) / h * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
    for (let i = 0; i < w; i++) { const lon = (i + 0.5) / w * Math.PI * 2 - Math.PI; const px = cl * Math.cos(lon), pz = cl * Math.sin(lon); const col = fn(px, sl, pz, lat, lon); const o = (j * w + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = col[3] ?? 255; } }
  g.putImageData(id, 0, 0); return c;
}
const toTex = (canvas, srgb = true) => { const t = new THREE.CanvasTexture(canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
// soft round sprite texture (glows, smoke, sparks)
export const softTex = () => cached('soft', () => canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
const puffTex = () => cached('puff', () => canvasTex(128, 128, (g, w, h) => { const r = rng(9); for (let k = 0; k < 14; k++) { const x = w / 2 + (r() - 0.5) * w * 0.4, y = h / 2 + (r() - 0.5) * h * 0.4, rad = w * (0.18 + r() * 0.16); const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }));

// ---------- stages ----------
// spaceStage({ sunDir:[x,y,z], stars, milkyWay, bloom, fov, exposure }) -> three-kit stage + .stars, .sunDir (THREE.Vector3)
export function spaceStage(o = {}) {
  const sunDir = new THREE.Vector3(...(o.sunDir || [-1, 0.25, 0.6])).normalize();
  const st = stage({ sky: o.sky || '#010208', fog: false, fov: o.fov || V(35, 50), ambient: o.ambient ?? 0.06, ambientSky: '#334466', keyColor: o.sunColor || '#fff4e6', keyIntensity: o.sunIntensity ?? 3.2, keyPos: sunDir.clone().multiplyScalar(40).toArray(), bloom: o.bloom ?? 0.9, bloomThreshold: o.bloomThreshold ?? 0.7, shadowSize: o.shadowSize || 8 });
  st.sunDir = sunDir; st.camera.far = 3000; st.camera.updateProjectionMatrix();
  if (o.stars !== false) st.stars = st.add(starfield({ count: o.stars || 7000, seed: o.seed || 2 }));
  if (o.milkyWay !== false) st.milky = st.add(milkyWay({ opacity: o.milkyWay ?? 0.55 }));
  return st;
}
// groundStage({ time:'day'|'golden'|'dusk'|'night'|'storm'|'apocalypse', sun:[x,y,z], fog:[near,far], fov }) — outdoor scenes on Earth
const SKIES = {
  day: { sky: ['#3d6fb8', '#8fb8e6', '#dfe9f2'], fog: '#c8d8ea', key: '#fff3dc', amb: '#b9c9e6', ki: 2.6, ai: 1.1 },
  golden: { sky: ['#4a4f8e', '#e48a5a', '#ffd49a'], fog: '#e8a87a', key: '#ffc88a', amb: '#7a5a70', ki: 2.4, ai: 0.8 },
  dusk: { sky: ['#1b1c45', '#6a3f7a', '#e0786a'], fog: '#6a4a6a', key: '#ffb08a', amb: '#4a3a60', ki: 1.4, ai: 0.6 },
  night: { sky: ['#02040e', '#0a1430', '#1a2448'], fog: '#0d1530', key: '#9fb4ff', amb: '#28345a', ki: 0.7, ai: 0.45 },
  storm: { sky: ['#1a1e2a', '#3a4252', '#5a6272'], fog: '#3a4250', key: '#c8d2e6', amb: '#4a5262', ki: 1.0, ai: 0.8 },
  apocalypse: { sky: ['#1a0604', '#6a1a0a', '#e8641e'], fog: '#5a1c0e', key: '#ff8a3a', amb: '#5a2a1a', ki: 2.0, ai: 0.7 },
  frozen: { sky: ['#7a9ac0', '#c8dcef', '#f2f8ff'], fog: '#dce8f4', key: '#eaf2ff', amb: '#a8bcd8', ki: 2.2, ai: 1.2 },
  alien: { sky: ['#0a1a1a', '#1a5a50', '#9ae0b0'], fog: '#2a6a5a', key: '#c8ffd0', amb: '#2a5a50', ki: 1.6, ai: 0.8 },
};
export function groundStage(o = {}) {
  const P = { ...SKIES[o.time || 'day'], ...(o.palette || {}) };
  const st = stage({ sky: o.sky || P.sky, fog: o.fog || [30, 220], fogColor: P.fog, fov: o.fov || V(40, 55), ambient: P.ai, ambientSky: P.amb, keyColor: P.key, keyIntensity: P.ki, keyPos: o.sun || [-30, 40, -40], bloom: o.bloom ?? 0.7, shadowSize: o.shadowSize || 40 });
  st.camera.far = 2000; st.camera.updateProjectionMatrix(); st.palette = P;
  if (o.dome !== false) st.dome = st.add(skyDome(o.sky || P.sky, { sunDir: o.sun, sunColor: P.key, sunSize: o.sunSize ?? (o.time === 'night' ? 0 : 0.05) }));
  if (o.time === 'night' && o.stars !== false) st.stars = st.add(starfield({ count: 3000, radius: 900, seed: 5 }));
  // sky reflections for water and metal: an environment map made from the same gradient
  const sk = Array.isArray(o.sky || P.sky) ? (o.sky || P.sky) : [o.sky, o.sky]; const env = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); sk.forEach((c, i) => gr.addColorStop(0.5 * i / (sk.length - 1), c)); gr.addColorStop(0.52, shade(P.fog, -0.3)); gr.addColorStop(1, shade(P.fog, -0.6)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  env.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(getRenderer()); st.scene.environment = pm.fromEquirectangular(env).texture; st.scene.environmentIntensity = o.envIntensity ?? 0.6; pm.dispose();
  return st;
}

// ---------- sky ----------
export function starfield(o = {}) {
  const { count = 7000, radius = 1200, seed = 2 } = o; const r = rng(seed); const g = new THREE.Group();
  for (const [n, size, bright] of [[count, 1.4, 0.75], [Math.round(count / 12), 2.6, 1.0]]) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); pos.set([s * Math.cos(th) * radius, u * radius, s * Math.sin(th) * radius], i * 3); const tint = r(), b = bright * (0.35 + 0.65 * r() ** 2); const c = tint < 0.15 ? [1, 0.82, 0.65] : tint < 0.3 ? [0.7, 0.8, 1] : [1, 1, 1]; col.set(c.map(v => v * b), i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Points(geo, new THREE.PointsMaterial({ size: size * E.PX * V(1, 1.2), sizeAttenuation: false, vertexColors: true, map: softTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.frustumCulled = false; g.add(m);
  }
  return g;
}
export function milkyWay(o = {}) {
  const t = cached('milky', () => toTex(sphereTex(1024, 512, (x, y, z) => { const band = Math.exp(-((y * 0.8 + x * 0.35) ** 2) / 0.02); const n = fbm3(x * 3, y * 3, z * 3, 5, 4), dust = fbm3(x * 9, y * 9, z * 9, 4, 8); const v = clamp(band * (0.4 + n) - dust * band * 0.55); return [255 * v * 0.75, 255 * v * 0.7, 255 * v * 0.95]; })));
  const m = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, opacity: o.opacity ?? 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.rotation.set(0.4, 0, 0.9); return m;
}
// gradient sky sphere for ground scenes, with an optional sun disc
export function skyDome(colors, o = {}) {
  const sd = new THREE.Vector3(...(o.sunDir || [-30, 40, -40])).normalize();
  const tex = canvasTex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); const cs = Array.isArray(colors) ? colors : [colors, colors]; cs.forEach((c, i) => gr.addColorStop(0.5 * i / (cs.length - 1), c)); gr.addColorStop(1, cs[cs.length - 1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })); const g = new THREE.Group(); g.add(dome);
  if (o.sunSize) { const sun = glow(o.sunColor || '#fff2d0', 1500 * o.sunSize * 2, 1); sun.position.copy(sd.clone().multiplyScalar(1300)); const core = glow('#ffffff', 1500 * o.sunSize * 0.6, 1); core.position.copy(sun.position); g.add(sun, core); g.sun = sun; }
  return g;
}
// additive glow sprite (sun halo, explosions, city lights, engine flares)
export function glow(color = '#ffcf8a', size = 1, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: C(color), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); return s; }

// ---------- planets ----------
const EARTH_PAL = { deep: '#0a2350', shallow: '#1d5f8f', sand: '#c9b27a', green: '#3f6b2e', forest: '#24451f', desert: '#b8894a', rock: '#6b5b4e', ice: '#eef4fa' };
function earthMaps(seed, o) {
  return cached(`earth${seed}_${o.frozen ? 'f' : ''}${o.dry ? 'd' : ''}${o.burnt ? 'b' : ''}`, () => {
    const P = Object.fromEntries(Object.entries(EARTH_PAL).map(([k, v]) => [k, hex(v)])); const sea = o.dry ? 0.35 : 0.53;
    const W = 1024, H = 512; const specCol = [];
    const day = sphereTex(W, H, (x, y, z, lat) => {
      const h = fbm3(x * 1.7 + 3, y * 1.7, z * 1.7, 6, seed), m = fbm3(x * 4, y * 4, z * 4, 4, seed + 50), alat = Math.abs(lat) / (Math.PI / 2);
      let c, spec = 0;
      if (h < sea) { const k = clamp((h - (sea - 0.12)) / 0.12); c = mixc(P.deep, P.shallow, k ** 2); spec = 255; if (o.dry) c = mixc([90, 70, 50], [140, 110, 80], k); }
      else { const e = clamp((h - sea) / 0.25); const wet = clamp(m * 1.4 - 0.2 - (1 - Math.abs(alat - 0.3) * 2) * 0.15); c = alat < 0.35 && m < 0.5 ? mixc(P.desert, P.sand, m) : mixc(P.green, P.forest, wet); c = mixc(c, P.rock, clamp(e * 1.6 - 0.6)); }
      const ice = clamp((alat - (o.frozen ? 0.15 : 0.78)) * 8 + (fbm3(x * 6, y * 6, z * 6, 3, seed + 9) - 0.5) * 2); c = mixc(c, P.ice, ice); if (ice > 0.5) spec = 120;
      if (o.burnt) c = mixc(c, h < sea ? [40, 30, 30] : [60, 30, 20], 0.7);
      specCol.push(spec); return [c[0], c[1], c[2], 255];
    });
    let si = 0; const specC = sphereTex(W, H, () => { const v = specCol[si++]; return [v, v, v]; });
    // night lights: cities on land near coasts and in temperate bands
    const night = sphereTex(W, H, (x, y, z, lat) => { const h = fbm3(x * 1.7 + 3, y * 1.7, z * 1.7, 6, seed); if (h < sea || Math.abs(lat) > 1.1) return [0, 0, 0]; const coast = clamp(1 - (h - sea) / 0.12); const n = fbm3(x * 40, y * 40, z * 40, 2, seed + 77); const v = clamp((n - 0.55) * 5) * (0.35 + coast) * (o.dark ? 0 : 1); return [255 * v, 190 * v, 110 * v]; });
    const clouds = sphereTex(W, H, (x, y, z, lat) => { const n = fbm3(x * 2.6 + 9, y * 5.2, z * 2.6, 6, seed + 31); const band = 0.8 + 0.25 * Math.cos(lat * 6); const v = clamp((n * band - 0.48) * 3.2); return [255, 255, 255, 255 * v]; });
    return { day: toTex(day), night: toTex(night), clouds: toTex(clouds), spec: toTex(specC, false) };
  });
}
const PLANET_VS = `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`;
const EARTH_FS = `uniform sampler2D dayMap; uniform sampler2D nightMap; uniform sampler2D specMap; uniform vec3 sunDir; uniform float nightK; uniform float dayK; uniform vec3 tint; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vec4 d = texture2D(dayMap, vUv); vec3 n = normalize(vN); float l = dot(n, sunDir); float lit = smoothstep(-0.12, 0.25, l) * dayK;
  vec3 col = d.rgb * (0.03 + 1.05 * max(l, 0.0) * dayK) * tint; vec3 h = normalize(sunDir + vV); col += texture2D(specMap, vUv).r * pow(max(dot(n, h), 0.0), 50.0) * 0.45 * lit;
  col += texture2D(nightMap, vUv).rgb * (1.0 - lit) * nightK * 1.6; float rim = pow(1.0 - max(dot(n, vV), 0.0), 3.0); col += vec3(0.3,0.55,1.0) * rim * 0.5 * smoothstep(-0.3, 0.4, l);
  gl_FragColor = vec4(col, 1.0); }`;
const ATMO_FS = `uniform vec3 color; uniform vec3 sunDir; uniform float power; uniform float strength; uniform float edge; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vec3 n = normalize(vN); float f = pow(clamp(-dot(n, vV) / edge, 0.0, 1.0), power); float sun = smoothstep(-0.45, 0.5, dot(n, sunDir)); gl_FragColor = vec4(color * f * strength * (0.08 + sun), 1.0); }`;
// atmosphere halo shell (fresnel, additive): atmosphere(r, '#5ab0ff', sunDir)
export function atmosphere(r, color = '#5aa8ff', sunDir = new THREE.Vector3(-1, 0.2, 0.6), o = {}) {
  const sc = o.scale || 1.15, edge = Math.sqrt(1 - 1 / (sc * sc));
  const m = new THREE.Mesh(new THREE.SphereGeometry(r * sc, 64, 32), new THREE.ShaderMaterial({ vertexShader: PLANET_VS, fragmentShader: ATMO_FS, uniforms: { color: { value: C(color) }, sunDir: { value: sunDir }, power: { value: o.power ?? 3.0 }, strength: { value: o.strength ?? 1.4 }, edge: { value: edge } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }));
  m.renderOrder = 2; return m;
}
// earth({ r, sunDir, clouds, night, seed, frozen, dry, burnt, dark, tilt }) -> Group; .update(t) spins it.
// .surface .cloudLayer .atmo; set .uniforms.nightK / dayK / tint for "lights out", "sun gone", "burning" looks.
export function earth(o = {}) {
  const r = o.r || 2, sunDir = o.sunDir || new THREE.Vector3(-1, 0.25, 0.6).normalize(), maps = earthMaps(o.seed || 7, o);
  const uniforms = { dayMap: { value: maps.day }, nightMap: { value: maps.night }, specMap: { value: maps.spec }, sunDir: { value: sunDir }, nightK: { value: o.night ?? 1 }, dayK: { value: o.day ?? 1 }, tint: { value: C(o.tint || '#ffffff') } };
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin); g.rotation.z = o.tilt ?? 0.41;
  const surface = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 48), new THREE.ShaderMaterial({ vertexShader: PLANET_VS, fragmentShader: EARTH_FS, uniforms })); spin.add(surface);
  let cloudLayer = null; if (o.clouds !== false) { cloudLayer = new THREE.Mesh(new THREE.SphereGeometry(r * 1.012, 96, 48), new THREE.MeshStandardMaterial({ map: maps.clouds, transparent: true, opacity: o.clouds ?? 0.9, depthWrite: false, roughness: 1 })); spin.add(cloudLayer); }
  const atmo = o.atmosphere === false ? null : atmosphere(r, o.atmoColor || '#4f9dff', sunDir, { strength: o.atmoStrength ?? 1.3 }); if (atmo) g.add(atmo);
  Object.assign(g, { surface, cloudLayer, atmo, uniforms, spin, r });
  g.update = (t, speed = o.spin ?? 0.05) => { spin.rotation.y = (o.phase || 0) + t * speed; if (cloudLayer) cloudLayer.rotation.y = t * speed * 0.25; };
  g.update(0); return g;
}
function moonTex(seed) {
  return cached('moon' + seed, () => { const r = rng(seed); const craters = [...Array(320)].map(() => { const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); return [s * Math.cos(th), u, s * Math.sin(th), 0.01 + r() ** 4 * 0.2]; });
    const c = sphereTex(1024, 512, (x, y, z) => { let v = 0.55 + (fbm3(x * 3, y * 3, z * 3, 6, seed) - 0.5) * 0.7; const mare = fbm3(x * 1.3 + 5, y * 1.3, z * 1.3, 4, seed + 3); if (mare > 0.58) v -= 0.22;
      for (const [cx, cy, cz, cr] of craters) { const d = Math.acos(clamp(x * cx + y * cy + z * cz, -1, 1)); if (d < cr * 1.5) { const k = d / cr; v += (k < 1 ? -0.11 * (1 - k * k) : 0) + 0.07 * Math.exp(-(((k - 1) / 0.14) ** 2)); } }
      v = clamp(v) * 230; return [v, v * 0.98, v * 0.95]; });
    return toTex(c); });
}
// moon({ r, seed }) -> Mesh lit by the stage sun (MeshStandard with a bump map); .update(t) slow spin
export function moon(o = {}) {
  const t = moonTex(o.seed || 3); const m = new THREE.Mesh(new THREE.SphereGeometry(o.r || 0.55, 96, 48), new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.2, roughness: 1, metalness: 0, color: C(o.color || '#ffffff') }));
  m.castShadow = m.receiveShadow = true; m.update = (tt) => { m.rotation.y = (o.phase || 0) + tt * (o.spin ?? 0.02); }; return m;
}
// sun({ r, color }) -> Group with a hot core + layered additive halos; .update(t) pulses the corona
export function sun(o = {}) {
  const r = o.r || 3, col = o.color || '#ffb648'; const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshBasicMaterial({ color: C('#fff6e0').multiplyScalar(3), fog: false })); g.add(core);
  const halos = [[2.6, '#fff1c8', 0.9], [5, col, 0.55], [11, shade(col, -0.2), 0.25]].map(([k, c, a]) => { const s = glow(c, r * k, a); g.add(s); return s; });
  g.update = (t) => { halos.forEach((h, i) => h.scale.setScalar(r * [2.6, 5, 11][i] * (1 + 0.03 * Math.sin(t * (1.3 + i) + i)))); }; g.core = core; return g;
}
// planet({ r, type:'mars'|'ice'|'gas'|'lava'|'jupiter'|'neptune', rings, seed }) generic textured planet
export function planet(o = {}) {
  const type = o.type || 'mars', seed = o.seed || 11;
  const PAL = { mars: ['#5a2a1a', '#b5532a', '#e09a64'], ice: ['#7aa0c8', '#cfe2f2', '#ffffff'], lava: ['#1a0a08', '#3a1a10', '#ff6a1a'], jupiter: ['#7a5a3a', '#d8b48a', '#f2e2c8'], neptune: ['#1a3a8a', '#3a6ad8', '#9ac0ff'], gas: ['#6a5a8a', '#b89ad8', '#f2e2ff'] }[type];
  const cs = PAL.map(hex);
  const tex = cached(`planet_${type}_${seed}`, () => toTex(sphereTex(1024, 512, (x, y, z, lat) => { const banded = ['jupiter', 'neptune', 'gas'].includes(type);
    const n = banded ? fbm3(x * 2, y * 14 + fbm3(x * 3, y * 3, z * 3, 3, seed) * 3, z * 2, 5, seed) : fbm3(x * 2.5, y * 2.5, z * 2.5, 6, seed);
    let c = n < 0.5 ? mixc(cs[0], cs[1], clamp(n * 2)) : mixc(cs[1], cs[2], clamp(n * 2 - 1)); if (type === 'lava') { const crack = clamp(1 - Math.abs(fbm3(x * 6, y * 6, z * 6, 4, seed + 4) - 0.5) * 18); c = mixc(c, [255, 140, 40], crack); } if (type === 'mars' && Math.abs(lat) > 1.25) c = mixc(c, [240, 235, 230], 0.8); return c; })));
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(o.r || 1.5, 96, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, emissive: type === 'lava' ? C('#ff5a10') : C('#000'), emissiveMap: type === 'lava' ? tex : null, emissiveIntensity: type === 'lava' ? 0.6 : 0 })); g.add(body); g.body = body;
  if (o.atmosphere) g.add(atmosphere(o.r || 1.5, o.atmosphere === true ? PAL[2] : o.atmosphere, o.sunDir, { strength: 0.9 }));
  if (o.rings) g.add(rings({ inner: (o.r || 1.5) * 1.35, outer: (o.r || 1.5) * 2.3, color: o.ringColor || PAL[2] }));
  g.update = (t) => { body.rotation.y = t * (o.spin ?? 0.08); }; return g;
}
export function rings(o = {}) {
  const { inner = 2, outer = 3.6, color = '#d8c8a8', seed = 5 } = o; const r = rng(seed);
  const tex = canvasTex(512, 8, (g, w) => { for (let i = 0; i < w; i++) { const a = (0.2 + 0.8 * r()) * (Math.sin(i * 0.11) * 0.3 + 0.7); g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.fillRect(i, 0, 1, 8); } });
  const geo = new THREE.RingGeometry(inner, outer, 128, 1); const pos = geo.attributes.position, uv = geo.attributes.uv; const v = new THREE.Vector3(); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5); }
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color: C(color), transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })); m.rotation.x = -Math.PI / 2 + 0.3; m.receiveShadow = true; return m;
}
export function orbitLine(radius, o = {}) { const pts = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius)); } const geo = new THREE.BufferGeometry().setFromPoints(pts); const m = o.dashed ? new THREE.LineDashedMaterial({ color: C(o.color || '#9fc4ff'), dashSize: radius * 0.05, gapSize: radius * 0.04, transparent: true, opacity: o.opacity ?? 0.6, fog: false }) : new THREE.LineBasicMaterial({ color: C(o.color || '#9fc4ff'), transparent: true, opacity: o.opacity ?? 0.6, fog: false }); const l = new THREE.Line(geo, m); if (o.dashed) l.computeLineDistances(); return l; }
// asteroidBelt({ inner, outer, count, thickness, seed, color }) instanced rocks; .update(t) orbits them
export function asteroidBelt(o = {}) {
  const { inner = 6, outer = 9, count = 1500, thickness = 0.4, seed = 21, color = '#7a6a5e', size = 0.08 } = o; const r = rng(seed);
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat(color, { flat: true }), count); mesh.castShadow = true; mesh.receiveShadow = true;
  const data = [...Array(count)].map(() => ({ rad: lerp(inner, outer, r()), a: r() * Math.PI * 2, y: (r() - 0.5) * thickness, s: size * (0.3 + r() ** 3 * 3), rot: [r() * 6, r() * 6, r() * 6], spin: r() }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  mesh.update = (t) => { data.forEach((d, i) => { const a = d.a + t * 0.6 / Math.sqrt(d.rad); p.set(Math.cos(a) * d.rad, d.y, Math.sin(a) * d.rad); e.set(d.rot[0] + t * d.spin, d.rot[1], d.rot[2] + t * d.spin * 0.5); q.setFromEuler(e); sc.setScalar(d.s); mesh.setMatrixAt(i, m4.compose(p, q, sc)); }); mesh.instanceMatrix.needsUpdate = true; };
  mesh.update(0); return mesh;
}
// shatter a body: n chunks flying outward from centre; .update(t) with t = seconds since the break
export function debris(o = {}) {
  const { count = 400, radius = 0.5, speed = 1.2, spread = 1, seed = 13, color = '#8a8078', hot = '#ff7a2a', size = 0.06, gravity = 0, dir = null } = o; const r = rng(seed);
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: C(color), flatShading: true, roughness: 1, emissive: C(hot), emissiveIntensity: 1 }), count); mesh.castShadow = true;
  const bias = dir ? new THREE.Vector3(...dir).normalize() : null;
  const data = [...Array(count)].map(() => { const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); const d = new THREE.Vector3(s * Math.cos(th), u * spread, s * Math.sin(th)).normalize(); if (bias) d.lerp(bias, 0.6).normalize(); return { d, start: d.clone().multiplyScalar(radius * Math.cbrt(r())), v: speed * (0.25 + r() ** 2 * 1.5), s: size * (0.4 + r() ** 4 * 4), rot: [r() * 6, r() * 6], spin: (r() - 0.5) * 6 }; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  mesh.update = (t) => { const tt = Math.max(0, t); data.forEach((d, i) => { p.copy(d.d).multiplyScalar(d.v * tt).add(d.start); p.y -= 0.5 * gravity * tt * tt; e.set(d.rot[0] + d.spin * tt, d.rot[1] + d.spin * tt * 0.7, 0); q.setFromEuler(e); sc.setScalar(t < 0 ? 0 : d.s); mesh.setMatrixAt(i, m4.compose(p, q, sc)); }); mesh.instanceMatrix.needsUpdate = true; mesh.material.emissiveIntensity = clamp(1.4 - tt * 0.5) * 1.2; };
  mesh.update(-1); return mesh;
}
// expanding ring + flash: shockwave({ color, r0, r1, dur, thickness }) ; .update(t) t = seconds since the blast
export function shockwave(o = {}) {
  const { color = '#ffd6a0', r0 = 0.2, r1 = 8, dur = 2, flash = true } = o; const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 128), new THREE.MeshBasicMaterial({ color: C(color), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); ring.rotation.x = -Math.PI / 2; g.add(ring);
  const fl = flash ? glow('#ffffff', 1, 1) : null; if (fl) g.add(fl);
  g.update = (t) => { const k = clamp(t / dur), vis = t >= 0 && t <= dur; ring.visible = vis; ring.scale.setScalar(lerp(r0, r1, ease.out(k))); ring.material.opacity = (1 - k) ** 1.5; if (fl) { fl.visible = t >= 0 && t < dur * 0.4; fl.scale.setScalar(r1 * 0.7 * ease.out(clamp(t / 0.2))); fl.material.opacity = clamp(1 - t / (dur * 0.4)) ** 2; } };
  g.update(-1); return g;
}

// ---------- particles (billboards) ----------
// smoke / fire / dust plumes: plume({ count, origin, area, rise, color, additive, size, life, seed }); .update(t)
export function plume(o = {}) {
  const { count = 60, origin = [0, 0, 0], area = 2, rise = 1.2, drift = [0.3, 0, 0], color = '#4a4448', additive = false, size = 2.5, life = 4, seed = 3, opacity = 0.6, grow = 2 } = o; const r = rng(seed); const g = new THREE.Group();
  const parts = [...Array(count)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: additive ? softTex() : puffTex(), color: C(Array.isArray(color) ? color[Math.floor(r() * color.length)] : color), transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 })); g.add(s); return { s, off: r() * life, x: (r() - 0.5) * area, z: (r() - 0.5) * area, sp: 0.6 + r() * 0.8, rot: r() * 6 }; });
  g.update = (t) => { parts.forEach(p => { const a = ((t + p.off) % life) / life; p.s.position.set(origin[0] + p.x * (1 + a) + drift[0] * a * life, origin[1] + rise * a * life * p.sp, origin[2] + p.z * (1 + a) + drift[2] * a * life); p.s.scale.setScalar(size * (0.4 + grow * a)); p.s.material.opacity = opacity * Math.sin(Math.PI * a) ** 0.8; p.s.material.rotation = p.rot + a; }); };
  g.update(0); return g;
}
export const fire = (o = {}) => plume({ color: ['#ff8a2a', '#ffb648', '#ff5a1a'], additive: true, rise: 0.9, size: 1.4, life: 1.6, opacity: 0.85, grow: 0.6, ...o });
export const smoke = (o = {}) => plume({ color: ['#2a2628', '#3a3436', '#4a4446'], rise: 1.4, size: 3, life: 6, opacity: 0.55, ...o });
// precip({ type:'rain'|'snow'|'ash'|'embers', count, area, height, wind }) falling particles; .update(t)
export function precip(o = {}) {
  const { type = 'rain', count = 4000, area = 60, height = 30, wind = 2, seed = 8, center = [0, 0, 0] } = o; const r = rng(seed);
  const fall = { rain: 22, snow: 1.6, ash: 1.0, embers: -1.5 }[type], col = { rain: '#a8b8d8', snow: '#ffffff', ash: '#6a6260', embers: '#ff8a3a' }[type];
  const base = [...Array(count)].map(() => [r() * area - area / 2, r() * height, r() * area - area / 2, r()]); const pos = new Float32Array(count * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: C(col), size: (type === 'rain' ? 0.08 : type === 'embers' ? 0.12 : 0.18), map: softTex(), transparent: true, depthWrite: false, blending: type === 'embers' ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: type === 'rain' ? 0.7 : 0.9 })); m.frustumCulled = false;
  m.update = (t) => { base.forEach((b, i) => { let y = (b[1] - t * fall * (0.8 + b[3] * 0.4)) % height; if (y < 0) y += height; pos[i * 3] = center[0] + b[0] + wind * (height - y) * 0.05 + (type !== 'rain' ? Math.sin(t + b[3] * 9) * 0.4 : 0); pos[i * 3 + 1] = center[1] + y; pos[i * 3 + 2] = center[2] + b[2]; }); geo.attributes.position.needsUpdate = true; };
  m.update(0); return m;
}

// ---------- ground worlds ----------
// ocean({ size, segs, color, deep, amp, choppy, flat }) low-poly animated sea; .update(t, {tide, amp}) — tide raises/lowers metres
export function ocean(o = {}) {
  const { size = 400, segs = 120, color = '#2a78a8', amp = 0.6 } = o; const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const base = Float32Array.from(geo.attributes.position.array); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: C(color), roughness: 0.3, metalness: 0.05, emissive: C(o.glow || color), emissiveIntensity: o.glowK ?? 0.18, envMapIntensity: 1.6, flatShading: o.flat !== false })); m.receiveShadow = true;
  m.update = (t, u = {}) => { const A = u.amp ?? amp, tide = u.tide ?? 0, p = geo.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const x = base[i], z = base[i + 2]; p[i + 1] = tide + A * (Math.sin(x * 0.08 + t * 1.1) * 0.6 + Math.sin(z * 0.11 - t * 0.9) * 0.5 + Math.sin((x + z) * 0.21 + t * 1.7) * 0.25 + Math.sin((x - z) * 0.37 - t * 2.3) * 0.12); } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); };
  m.update(0); return m;
}
// terrain({ size, segs, height, seed, palette:'green'|'desert'|'snow'|'burnt'|'alien', water }) low-poly hills with vertex colours
export function terrain(o = {}) {
  const { size = 300, segs = 100, height = 18, seed = 4, palette = 'green', flatCenter = 30 } = o;
  const PAL = { green: ['#c9b27a', '#4f7a3a', '#2f5a2a', '#6b5b4e', '#f2f4f8'], desert: ['#e0b878', '#d09a5a', '#b87a44', '#8a5a3a', '#f0d0a0'], snow: ['#c8d8e8', '#e8f0f8', '#ffffff', '#9aa8b8', '#ffffff'], burnt: ['#3a2a22', '#2a1e1a', '#1a1412', '#4a3a32', '#5a4a42'], alien: ['#3a8a7a', '#6a3a8a', '#2a5a6a', '#8ac0a0', '#e0f0ff'] }[palette].map(C);
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; const col = new Float32Array(p.count * 3); const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const d = Math.hypot(x, z); const k = clamp((d - flatCenter) / (size * 0.3)); const h = (fbm3(x * 0.012, 0, z * 0.012, 5, seed) - 0.35) * height * (0.15 + k * 1.6); p.setY(i, h); const e = clamp(h / height); c.copy(PAL[0]).lerp(PAL[1], clamp(e * 6)).lerp(PAL[2], clamp(e * 3 - 0.6)).lerp(PAL[3], clamp(e * 3 - 1.4)).lerp(PAL[4], clamp(e * 4 - 2.8)); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })); m.receiveShadow = true; m.castShadow = false; return m;
}
// city({ blocks, spacing, seed, lit, height, color }) instanced skyline with glowing windows
export function city(o = {}) {
  const { blocks = 14, spacing = 7, seed = 6, lit = 0.6, height = 40, color = '#5a6070', center = [0, 0, 0] } = o; const r = rng(seed);
  const win = cached('cityWin' + lit, () => canvasTex(64, 128, (g, w, h) => { const rr = rng(4); g.fillStyle = '#20242e'; g.fillRect(0, 0, w, h); for (let x = 0; x < 4; x++) for (let y = 0; y < 10; y++) { g.fillStyle = rr() < lit ? `rgba(255,${200 + rr() * 40 | 0},140,1)` : '#141820'; g.fillRect(4 + x * 15, 4 + y * 12, 9, 7); } }, [1, 3]));
  const n = blocks * blocks; const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: win, emissiveMap: win, emissive: C('#ffffff'), emissiveIntensity: o.glow ?? 0.8, color: C(color), roughness: 0.8 }), n); mesh.castShadow = true; mesh.receiveShadow = true;
  const m4 = new THREE.Matrix4(); let i = 0; const half = blocks * spacing / 2;
  for (let a = 0; a < blocks; a++) for (let b = 0; b < blocks; b++) { const x = a * spacing - half, z = b * spacing - half; const dc = Math.hypot(x, z) / half; const h = Math.max(3, height * (r() ** 2) * (1.3 - dc)); const w = spacing * (0.45 + r() * 0.3); m4.compose(new THREE.Vector3(center[0] + x, center[1] + h / 2, center[2] + z), new THREE.Quaternion(), new THREE.Vector3(w, h, w)); mesh.setMatrixAt(i++, m4); }
  mesh.data = { blocks, spacing, half }; return mesh;
}
// 3D text label that always faces the camera: label3D('384,400 km', { size, color, bg })
export function label3D(str, o = {}) {
  const { size = 1, color = '#ffffff', bg = 'rgba(10,14,28,.0)', font = 'Anton', weight = 400 } = o; const pad = 24; const probe = document.createElement('canvas').getContext('2d'); probe.font = `${weight} 96px "${font}"`; const w = Math.ceil(probe.measureText(str).width) + pad * 2;
  const tex = canvasTex(w, 140, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.font = `${weight} 96px "${font}"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(str, W / 2, H / 2 + 4); g.fillStyle = color; g.fillText(str, W / 2, H / 2 + 4); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); s.scale.set(size * w / 140, size, 1); s.renderOrder = 5; return s;
}

// ---------- camera + helpers ----------
const _v = new THREE.Vector3();
// project a world point (or object) to LOGICAL 2D stage coords for overlay callouts: [x, y, visible]
export function toScreen(target, camera) { camera.updateMatrixWorld(); if (target.isObject3D) target.getWorldPosition(_v); else _v.set(...target); _v.project(camera); return [(_v.x + 1) / 2 * E.W, (1 - _v.y) / 2 * E.H, _v.z < 1]; }
// add handheld/impact shake on top of the camera position after orbit()/dolly(): shake3D(camera, t, amp, freq)
export function shake3D(camera, t, amp = 0.05, freq = 9) { const n = (s) => Math.sin(t * freq * 1.3 + s) * 0.6 + Math.sin(t * freq * 2.1 + s * 3) * 0.4; camera.position.x += n(1) * amp; camera.position.y += n(5) * amp; camera.position.z += n(9) * amp * 0.5; }
// push-in camera on a target: push(camera, t, {target, from:[x,y,z], to:[x,y,z], dur, fov:[a,b]})
export function push(camera, t, o) { const k = (o.e || ease.inOut)(clamp(t / (o.dur || 4))); camera.position.set(...o.from.map((v, i) => lerp(v, o.to[i], k))); camera.lookAt(...(o.target || [0, 0, 0])); if (o.fov) { camera.fov = lerp(o.fov[0], o.fov[1], k); camera.updateProjectionMatrix(); } }
export const fade = (obj, k) => obj.traverse(x => { [].concat(x.material || []).forEach(m => { m.transparent = true; m.opacity = clamp(k); if (m.uniforms?.dayK) m.uniforms.dayK.value = clamp(k); }); });
export { key, ease, clamp, lerp };
