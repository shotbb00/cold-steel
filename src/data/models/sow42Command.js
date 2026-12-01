// Command units for State of War: 1942: one marking every doctrine's HQ units share, readable from above at map
// size, in signal yellow (kept out of the doctrine paint):
//   ground   a big signal panel on the engine deck (the air-recognition panels of the period) and a short mast with
//            the command pennant. Masts above 4.5 m (a truck's telescopic aerial) are left out: the sprite is framed
//            to the whole model, and a 10 m mast would shrink the vehicle to a speck.
//   aircraft a yellow band round the fuselage, thick yellow stripes across the wings and yellow wingtips (as theatre
//            markings were painted), plus aerials
import * as THREE from 'three';
import { P, merge } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';

const SIGNAL = 0xe0b62c;
const STEEL = 0x2b2d28;

function points(root) {
  root.updateMatrixWorld(true);
  const pts = [], v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || o.name === 'tow') return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone());
  });
  return pts;
}
const bounds = (pts) => new THREE.Box3().setFromPoints(pts);

/** Hide the masts: any mesh reaching above 4.5 m (no vehicle is that tall; a telescopic aerial with its guys is). */
function dropMasts(root) {
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.isMesh && new THREE.Box3().setFromObject(o).max.y > 4.5) o.visible = false;
  });
}

/**
 * A ground command unit. deck: [y, z, width, length] of the signal panel (on the engine deck, under any aerials);
 * without it the panel lies on the highest surface of the rear quarter (trucks: the body's roof).
 */
export const commandGround = (build, deck = null) => (mats) => {
  const r = build(mats);
  dropMasts(r.root);
  const pts = points(r.root), B = bounds(pts), L = B.max.z - B.min.z, W = B.max.x - B.min.x;
  let [y, z, w, l] = deck ?? [0, B.min.z + L * 0.22, W * 0.62, L * 0.2];
  if (!deck) y = Math.max(...pts.filter((p) => p.z > B.min.z + L * 0.12 && p.z < B.min.z + L * 0.32 && Math.abs(p.x) < W * 0.3).map((p) => p.y));
  const mx = -W * 0.32, mz = z - l / 2 - 0.1, top = B.max.y + 0.9;                                     // the pennant just over the vehicle
  meshAdder(r.root)(merge([
    P.box(w, 0.03, l, { y: y + 0.03, z, color: SIGNAL }),                                                // the signal panel
    P.cyl(0.03, 0.04, top - y, { x: mx, y: (top + y) / 2, z: mz, color: STEEL }, 6),                  // the mast…
    P.box(0.03, 0.45, 0.8, { x: mx, y: top - 0.25, z: mz - 0.4, color: SIGNAL }),                      // …the command pennant
  ]), mats.body);
  return r;
};

/** The wing at span position x: rays cast straight down every 10 cm along the length find its front and back edge
 * and its height (the first surface hit at that x, from above), so the stripe fits the real chord there. */
function wingAt(root, x, B) {
  const ray = new THREE.Raycaster(), hits = [];
  for (let z = B.min.z; z <= B.max.z; z += 0.1) {
    ray.set(new THREE.Vector3(x, B.max.y + 2, z), new THREE.Vector3(0, -1, 0));
    const h = ray.intersectObject(root, true).find((q) => q.object.visible);
    if (h) hits.push(h.point);
  }
  return hits.length ? bounds(hits) : null;
}
const pct = (a, q) => { const s = [...a].sort((u, v) => u - v); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

/** A command flight: the fuselage band a third of the way from the tail, thick stripes across both wings, the
 * yellow wingtips, two aerial masts on the spine. */
export const commandAir = (build) => (mats) => {
  const r = build(mats);
  const pts = points(r.root), B = bounds(pts), L = B.max.z - B.min.z, S = B.max.x - B.min.x;
  const zb = B.min.z + L * 0.3;
  // the fuselage there, felt with rays from the side at every height: its half width, its top and bottom (the fin
  // standing on the spine is thinner than 0.15 m a side, so it doesn't count)
  const ray = new THREE.Raycaster();
  r.root.updateMatrixWorld(true);
  const profile = (z) => {
    const out = [];
    for (let y = B.min.y; y <= B.max.y; y += 0.05) {
      ray.set(new THREE.Vector3(S, y, z), new THREE.Vector3(-1, 0, 0));
      const h = ray.intersectObject(r.root, true).find((q) => q.object.visible && Math.abs(q.point.x) < S * 0.08);
      if (h && Math.abs(h.point.x) > 0.15) out.push([y, Math.abs(h.point.x)]);
    }
    // the fuselage only: the first unbroken run from the bottom (not the upper wing of a biplane over it)
    let n = 1;
    while (n < out.length && out[n][0] - out[n - 1][0] < 0.12) n++;
    return out.slice(0, n);
  };
  const prof = profile(zb);
  const yl = prof.length ? prof[0][0] : B.min.y, yh = prof.length ? prof[prof.length - 1][0] : B.max.y;
  const hw = (prof.length ? Math.max(...prof.map((q) => q[1])) : 1) + 0.1, hh = (yh - yl) / 2 + 0.1, cy = (yh + yl) / 2;
  // the wingtips, each wing's on its own (a biplane's upper and lower tips are two boxes, not one block between them)
  const tips = [-1, 1].flatMap((s) => {
    const q = pts.filter((p) => s * p.x > S * 0.42).sort((u, v) => u.y - v.y), groups = [];
    for (const p of q) { const g = groups[groups.length - 1]; if (g && p.y - g[g.length - 1].y < 0.4) g.push(p); else groups.push([p]); }
    return groups.map(bounds);
  }).filter((t) => !t.isEmpty());
  const stripes = [-1, 1].map((s) => { const w = wingAt(r.root, s * S * 0.3, B); return w && [s * S * 0.3, w]; }).filter(Boolean);
  meshAdder(r.root)(merge([
    P.cyl(1, 1, 1.6, { y: cy, z: zb, rx: Math.PI / 2, sx: hw, sz: hh, color: SIGNAL }, 16),          // the fuselage band
    ...tips.map((t) => { const c = t.getCenter(new THREE.Vector3()), sz = t.getSize(new THREE.Vector3());
      return P.box(sz.x + 0.06, sz.y + 0.06, sz.z + 0.06, { x: c.x, y: c.y, z: c.z, color: SIGNAL }); }), // the wingtips
    ...stripes.map(([x, w]) => P.box(1.6, 0.36, w.max.z - w.min.z + 0.1, { x, y: w.max.y - 0.12, z: (w.max.z + w.min.z) / 2, color: SIGNAL })), // the wing stripes
    ...[0.45, 0.58].map((k) => { const z = B.min.z + L * k;                                            // aerial masts, standing on the spine there
      const q = profile(z), spine = q.length ? q[q.length - 1][0] : yh;
      return P.box(0.06, 0.9, 0.06, { y: spine + 0.33, z, color: STEEL }); }),
  ]), mats.body);
  return r;
};
