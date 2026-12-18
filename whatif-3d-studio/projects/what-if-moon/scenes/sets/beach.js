// beach set: a sand slope running down into the sea, so a falling tide visibly exposes the shore
import * as W from '/engine/world3d.js';

// sand height at depth z (metres): +2 m at z = 60 (behind the camera), falling 1 m every 18 m toward the sea
export const sandY = (z) => 2 + (z - 60) / 18;

export function beach(T, o = {}) {
  const st = W.groundStage({ time: o.time || 'day', sun: o.sun || [-60, 30, -120], fog: o.fog || [60, 420], stars: o.stars, sunSize: o.sunSize });
  const sea = st.add(W.ocean({ size: 600, segs: 110, amp: o.amp ?? 0.35, color: o.water || '#2a78a8' })); sea.position.z = -200;
  const geo = new W.THREE.PlaneGeometry(260, 320, 60, 60); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 80; p.setZ(i, z); p.setY(i, sandY(z) + (W.fbm3(x * 0.05, 0, z * 0.05, 3, 7) - 0.5) * 0.8); }
  geo.computeVertexNormals();
  const sand = new W.THREE.Mesh(geo, T.mat(o.sand || '#d8c08a', { flat: true })); sand.receiveShadow = true; st.add(sand);
  const hills = st.add(W.terrain({ size: 1000, segs: 80, height: 50, seed: o.seed || 12, palette: o.palette || 'green', flatCenter: 360 })); hills.position.set(0, -6, -760);
  return { st, sea, sand, hills };
}
