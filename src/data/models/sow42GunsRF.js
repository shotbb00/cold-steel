// State of War: 1942's Red Army guns at full detail (the standard of sow42TanksRF.js): every gun its own builder from
// real dimensions and shapes (z forward, y up, the ground at y = 0, +x the right side), standing deployed: the trails
// opened and dug in, the AA platforms let down on their outriggers and jacks, the barrel at a natural elevation built
// into the geometry (the export shows only the rest pose). No markings, no figures.
import * as THREE from 'three';
import { P, part, merge, pair, grime, limb } from '../units/geometry.js';
import { vehicle, wheeled } from './support.js';
import { truckUnit } from './truck.js';
import { STEEL, DARK, GLASS, WOOD, C } from './sow42Detail.js';

const BODY = 0x6a6a4a;
const B = { color: BODY, ...C };
const S = { color: STEEL };
const D = { color: DARK };
const X = Math.PI / 2;
const RUBBER = 0x1f201c;
const AMMO = 0x4a4c38;
const BLACK = 0x141414;

// ================================================================ helpers

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
/** Lay a geometry built along +z (centred) from point a to point b. */
const along = (g, a, b) => g.rotateX(-Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))).rotateY(Math.atan2(b[0] - a[0], b[2] - a[2]))
  .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
/** A round rod from a to b. */
const rod = (a, b, r, o = S, n = 8) => along(P.cyl(r, r, dist(a, b), o, n).rotateX(X), a, b);
/** A square bar from a to b, w across, h deep. */
const bar = (a, b, w, h, o = B) => along(P.box(w, h, dist(a, b), o), a, b);
/** A box-section girder from a to b tapering from half sizes (w0, h0) to (w1, h1). */
const girder = (a, b, w0, h0, w1 = w0, h1 = h0, o = B) => limb(a, b, [[0, w0, h0, 5], [1, w1, h1, 5]], o, 8);
/** A gun tube along +z from z0, len long, radius r0 at the breech end and r1 at the muzzle. */
const tube = (z0, len, r0, r1, o = B, n = 14) => P.cyl(r1, r0, len, { ...o, z: (o.z ?? 0) + z0 + len / 2, rx: X }, n);
/** A flat plate cut to an outline [[x, y], …] (in its own plane, y up from its foot), t thick; o places it (rx leans it). */
const plate = (pts, t, o = B) => {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return part(new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2), o);
};
/** Where a point (y, z) of a plate leaning rx from its foot at (y0, z0) ends up. */
const lean = (y0, z0, rx, y) => [y0 + y * Math.cos(rx), z0 + y * Math.sin(rx)];

/**
 * A gun wheel at x (its centre at y = r, z) turning about x. kind: 'spoke' (the 45's car wheel: wire spokes, see
 * through), 'disc' (a lorry's pressed-steel disc wheel with its holes and nuts), 'cast' (the howitzers' cast steel
 * wheel with its solid rubber tyre and ribs).
 */
const gunWheel = (x, r, w, kind = 'disc', z = 0, holes = 6) => {
  const s = Math.sign(x) || 1, at = (o) => ({ x, y: r, z, rz: X, ...o });
  if (kind === 'spoke') {
    const t = 0.065;
    return [
      P.torus(r - t, t, { x, y: r, z, ry: X, sz: w / (2 * t), color: RUBBER, surf: 'rubber' }, 22),
      P.torus(r - t * 2.1, 0.025, { x, y: r, z, ry: X, color: DARK }, 22),
      P.cyl(r * 0.2, r * 0.24, w * 0.9, at(B), 12), P.cyl(r * 0.1, r * 0.1, w + 0.1, at(S), 8),
      ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, side = i % 2 ? 1 : -1;
        return rod([x + side * w * 0.25, r + Math.sin(a) * r * 0.16, z + Math.cos(a) * r * 0.16], [x - side * w * 0.1, r + Math.sin(a) * (r - t * 2), z + Math.cos(a) * (r - t * 2)], 0.008, D, 4); }),
    ];
  }
  const tyre = kind === 'cast' ? 0.13 : 0.2;
  return [
    P.cyl(r, r, w, at({ color: RUBBER, surf: 'rubber' }), 22),
    P.cyl(r * (1 - tyre) + 0.01, r * (1 - tyre) + 0.01, w + 0.03, at(D), 20),                                // the rim
    P.cyl(r * (1 - tyre) * 0.9, r * (1 - tyre) * 0.9, w + 0.05, at(B), 20),                                   // the face
    P.cyl(r * 0.22, r * 0.26, w + 0.12, at(D), 12), P.cyl(r * 0.1, r * 0.1, w + 0.2, at(S), 8),              // the hub and its cap
    ...(kind === 'cast'
      ? Array.from({ length: holes }, (_, i) => { const a = (i / holes) * Math.PI * 2; return P.box(0.05, r * 0.55, 0.06, { x: x + s * (w / 2 + 0.03), y: r + Math.sin(a) * r * 0.48, z: z + Math.cos(a) * r * 0.48, rx: X - a, color: DARK }); })
      : Array.from({ length: holes }, (_, i) => { const a = (i / holes) * Math.PI * 2; return P.cyl(r * 0.1, r * 0.1, w + 0.07, at({ y: r + Math.sin(a) * r * 0.5, z: z + Math.cos(a) * r * 0.5, color: BLACK }), 8); })),
    ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + 0.5; return P.cyl(0.018, 0.018, w + 0.16, at({ y: r + Math.sin(a) * r * 0.18, z: z + Math.cos(a) * r * 0.18, color: STEEL }), 6); }),
  ];
};

/**
 * Split trails opened to firing: hinged at (±hx, hy, hz), each len long and `spread` off the centre line, down to the
 * spade dug in at the end. w, h: the section's half sizes at the hinge (tapering to 0.7 / 0.6 at the end); tubular: a
 * round tube. spade [w, h]; ribs: its stiffeners; box: a toolbox on the right trail.
 */
const splitTrails = ({ hx, hy, hz, len, spread, w, h, tubular = false, spade = [0.5, 0.4], endY = 0.2, box = null }) => pair((s) => {
  const ex = s * (hx + Math.sin(spread) * len), ez = hz - Math.cos(spread) * len, a = [s * hx, hy, hz], e = [ex, endY, ez];
  const ry = -s * spread, ux = s * Math.sin(spread), uz = -Math.cos(spread);   // (ux, uz): down the trail
  const at = (t, dy = 0) => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t + dy, a[2] + (e[2] - a[2]) * t];
  const [sw, sh] = spade, sy = endY - h * 0.6 - 0.12;
  return [
    tubular ? rod(a, e, w, B, 10) : girder(a, e, w, h, w * 0.7, h * 0.6),
    ...(tubular ? [] : [bar(at(0.02, h * 0.95), at(0.98, h * 0.62), w * 2.1, 0.02, D)]),                            // the top flange's edge
    // the spade: its blade set square across the trail's end, half in the ground, and the stiffeners behind it
    P.box(sw, sh, 0.05, { x: ex + ux * 0.02, y: sy + sh / 2 - 0.08, z: ez + uz * 0.02, ry, ...B }),
    ...[-1, 1].map((k) => P.box(0.04, sh * 0.6, 0.3, { x: ex - ux * 0.13 + Math.cos(spread) * k * sw * 0.32, y: sy + sh * 0.5, z: ez - uz * 0.13 + s * Math.sin(spread) * k * sw * 0.32, ry, ...B })),
    // the lifting handles at the end, the handspike socket
    ...[-1, 1].map((k) => rod([ex - ux * 0.25 + Math.cos(spread) * k * (w + 0.015), endY + 0.05, ez - uz * 0.25 + s * Math.sin(spread) * k * (w + 0.015)],
      [ex - ux * 0.45 + Math.cos(spread) * k * (w + 0.015), endY + 0.12, ez - uz * 0.45 + s * Math.sin(spread) * k * (w + 0.015)], 0.024)),
    P.box(w * 2.4, 0.07, 0.1, { x: at(0.8)[0], y: at(0.8)[1] + h * 0.7, z: at(0.8)[2], ry, color: STEEL }),
    ...(box && s > 0 ? [P.box(box[0], box[1], box[2], { x: at(0.45)[0], y: at(0.45)[1] + h * 0.75 + box[1] / 2 - 0.02, z: at(0.45)[2], ry, color: DARK }),
      P.box(box[0] * 0.3, 0.04, 0.03, { x: at(0.45)[0], y: at(0.45)[1] + h * 0.75 + box[1] - 0.01, z: at(0.45)[2], ry, color: STEEL })] : []),
  ];
}).flat();

/** The axle, its springs and the saddle the upper carriage turns on. */
const axleOf = (r, track, k = 1, spring = 'leaf') => [
  P.box(track - 0.1, 0.12 * k, 0.14 * k, { y: r, color: STEEL }),
  ...pair((s) => spring === 'torsion'
    ? [bar([s * (track / 2 - 0.22), r + 0.12, -0.25], [s * (track / 2 - 0.22), r, 0.02], 0.1 * k, 0.1 * k, D), P.cyl(0.07 * k, 0.07 * k, 0.4, { x: s * (track / 2 - 0.38), y: r + 0.12, z: -0.25, rz: X, color: STEEL }, 8)]
    : [P.box(0.14 * k, 0.1 * k, 0.75 * k, { x: s * (track / 2 - 0.3), y: r - 0.1 * k, color: DARK }), ...[-0.3, 0.3].map((z) => P.box(0.12 * k, 0.06, 0.06, { x: s * (track / 2 - 0.3), y: r - 0.17 * k, z: z * k, color: STEEL }))]).flat(),
];

/** A cradle-mounted telescopic sight on the left: its bracket, the tube, the eyepiece pointing back. */
const telescope = (x, y, z, len = 0.45) => [P.box(0.06, 0.12, 0.12, { x, y: y - 0.08, z, color: STEEL }), P.cyl(0.035, 0.035, len, { x, y, z: z + len * 0.2, rx: X, color: STEEL }, 8),
  P.cyl(0.045, 0.03, 0.08, { x, y, z: z - len * 0.3, rx: X, color: GLASS }, 8)];
/** A panoramic sight (the howitzers' Hertz-type): a post with its round head. */
const panorama = (x, y, z) => [P.cyl(0.03, 0.03, 0.3, { x, y: y + 0.15, z, color: STEEL }, 8), P.cyl(0.07, 0.07, 0.12, { x, y: y + 0.34, z, color: STEEL }, 10),
  P.box(0.08, 0.06, 0.06, { x, y: y + 0.44, z: z + 0.03, color: GLASS }), P.cyl(0.035, 0.035, 0.12, { x: x - 0.06, y: y + 0.3, z, rz: X, color: GLASS }, 8)];
/** A handwheel turning about x, with its crank handle. */
const handwheel = (x, y, z, r = 0.12) => [P.torus(r, 0.016, { x, y, z, ry: X, color: STEEL }, 14), ...[0, 1, 2].map((k) => P.box(0.012, r * 2, 0.012, { x, y, z, rx: (k * Math.PI) / 3, color: STEEL })),
  P.cyl(0.015, 0.015, 0.09, { x: x + Math.sign(x || 1) * 0.045, y: y + r, z, rz: X, color: STEEL }, 6), P.cyl(0.025, 0.025, 0.2, { x: x - Math.sign(x || 1) * 0.1, y, z, rz: X, color: STEEL }, 6)];
/** A layer's seat on its arm: the pan, the post, the foot rest below. */
const seat = (x, y, z, arm = 0.3) => [P.box(0.3, 0.05, 0.28, { x, y, z, color: DARK }), P.box(0.05, 0.25, 0.05, { x, y: y - 0.14, z: z - 0.06, color: STEEL }),
  P.box(Math.abs(arm), 0.05, 0.05, { x: x - Math.sign(x) * Math.abs(arm) / 2, y: y - 0.25, z: z - 0.06, color: STEEL }),
  bar([x, y - 0.25, z - 0.04], [x, y - 0.46, z + 0.2], 0.03, 0.03, S), P.box(0.25, 0.03, 0.12, { x, y: y - 0.47, z: z + 0.22, color: STEEL })];
/** A screw jack standing from height y down to its pad on the ground at (x, z): its housing, the screw, the crank, the pad. */
const jack = (x, y, z, pad = 0.22) => [P.cyl(0.07, 0.07, 0.28, { x, y: y - 0.12, z, color: STEEL }, 8), P.cyl(0.035, 0.035, y, { x, y: y / 2, z, color: STEEL }, 6),
  P.cyl(pad, pad * 1.1, 0.06, { x, y: 0.03, z, color: DARK }, 14), P.box(0.22, 0.025, 0.025, { x, y: y + 0.04, z, color: STEEL }), P.cyl(0.012, 0.012, 0.08, { x: x + 0.11, y: y + 0.08, z, color: STEEL }, 5)];
/** A muzzle brake with n baffles (the 52-K's), centred at z for a tube of radius r. */
const baffles = (z, r, n, k = 1) => [P.box(r * 3.6 * k, r * 2.6, r * 1.2 * n, { z, color: STEEL }),
  ...Array.from({ length: n - 1 }, (_, i) => pair((s) => P.box(0.02, r * 1.7, r * 0.45, { x: s * r * 1.8 * k, z: z - r * 0.6 * n + r * 1.2 * (i + 1), color: BLACK }))).flat(2)];
/** A pepperbox brake (the KS-19's, the ML-20's slotted one): a fat cylinder with rows of ports. */
const pepperbox = (z, R, len, rows = 4, per = 8, slot = false) => [P.cyl(R, R, len, { z, rx: X, color: STEEL }, 16),
  ...Array.from({ length: rows }, (_, j) => Array.from({ length: per }, (_, i) => { const a = (i / per) * Math.PI * 2 + (j % 2) * (Math.PI / per), zz = z - len / 2 + (len * (j + 0.5)) / rows;
    return slot ? P.box(0.02, 0.04, (len / rows) * 0.6, { x: Math.cos(a) * R, y: Math.sin(a) * R, z: zz, rz: a, color: BLACK }) : P.cyl(R * 0.16, R * 0.16, 0.03, { x: Math.cos(a) * R, y: Math.sin(a) * R, z: zz, rz: a - X, color: BLACK }, 6); })).flat(),
  P.cyl(R * 1.04, R * 1.04, 0.05, { z: z + len / 2, rx: X, color: STEEL }, 16)];
/** The gun's built-in elevation: the parts as built along +z, pitched up p about the trunnions at the origin. */
const elevated = (parts, p) => merge(parts).rotateX(-p);
/** The trunnions: a pin across the cradle at the gun's origin, span wide. */
const trunnion = (span, r = 0.05) => P.cyl(r, r, span, { rz: X, color: STEEL }, 10);
/** Shield wings folded back phi from the plate at x = ±hx: pts the outline from the plate's edge outward. */
const wings = (hx, pts, phi, t, y, z) => pair((s) => plate(pts.map(([x, yy]) => [x * s, yy]), t, { ...B, x: s * hx, y, z, ry: s * phi })).flat();
const muzzleAt = (p, len, y = 0) => [0, Math.sin(p) * len + Math.cos(p) * y, Math.cos(p) * len - Math.sin(p) * y];

// ================================================================ anti-tank guns

// ---------------------------------------------------------------- 45 mm M1937 (53-K): wire-spoked car wheels, tubular trails, the stepped shield

export const buildRf45 = vehicle(() => {
  const r = 0.38, track = 1.24, p = 0.04, ty = 0.7, tz = 0.05, shZ = 0.34, shY = 0.45, shL = -0.1;
  return {
    hull: grime(merge([
      ...gunWheel(-track / 2, r, 0.13, 'spoke'), ...gunWheel(track / 2, r, 0.13, 'spoke'),
      ...axleOf(r, track, 0.8),
      P.box(0.36, 0.14, 0.55, { y: r + 0.1, z: -0.05, ...B }),                                                       // the lower carriage
      ...splitTrails({ hx: 0.14, hy: r + 0.08, hz: -0.3, len: 1.95, spread: 0.5, w: 0.045, h: 0.045, tubular: true, spade: [0.34, 0.3], endY: 0.15 }),
    ]), 1.0, 0.25),
    turret: { geo: grime(merge([
      ...pair((s) => P.box(0.05, 0.3, 0.5, { x: s * 0.11, y: r + 0.3, z: 0.0, ...B })).flat(),                     // the cheeks up to the trunnions
      // the shield: the main plate with its stepped top edge and the sight window, the apron folded down under the axle
      plate([[-0.62, 0], [0.62, 0], [0.62, 0.58], [0.2, 0.58], [0.2, 0.66], [-0.62, 0.66]], 0.03, { ...B, y: shY, z: shZ, rx: shL }),
      P.box(0.16, 0.1, 0.05, { x: -0.3, y: shY + 0.42, z: shZ - 0.04, color: BLACK }),
      plate([[-0.5, 0], [0.5, 0], [0.55, 0.32], [-0.55, 0.32]], 0.025, { ...B, y: 0.08, z: shZ + 0.04, rx: -0.08 }),
      ...pair((s) => P.box(0.05, 0.4, 0.05, { x: s * 0.4, y: shY + 0.05, z: shZ - 0.1, color: STEEL })).flat(),   // the shield's struts
      ...handwheel(-0.22, ty - 0.12, -0.25, 0.09), ...handwheel(0.22, ty - 0.18, -0.3, 0.08),
    ]), 0.8, 0, 0.3), at: [0, 0, 0] },
    gun: { geo: elevated([
      trunnion(0.25),
      P.box(0.15, 0.13, 1.0, { y: -0.07, z: 0.1, ...B }),                                                           // the cradle trough
      tube(-0.35, 0.95, 0.04, 0.04, { y: -0.1, color: STEEL }, 10),                                                 // the recoil cylinder in it
      P.box(0.17, 0.17, 0.32, { z: -0.52, color: STEEL }), P.box(0.03, 0.14, 0.03, { x: 0.1, y: 0.02, z: -0.6, rx: 0.5, color: STEEL }),
      tube(-0.38, 2.07, 0.058, 0.04), P.cyl(0.046, 0.046, 0.05, { z: 1.68, rx: X, color: STEEL }, 10),
      ...telescope(-0.13, 0.1, -0.05, 0.4),
    ], p), at: [0, ty, tz], pitch: 0 },
    muzzle: muzzleAt(p, 1.7),
    recoil: 0.25,
  };
});

// ---------------------------------------------------------------- 57 mm ZiS-2: the ZiS-3 carriage, the very long thin barrel

export const buildRfZiS2 = vehicle(() => {
  const r = 0.42, track = 1.47, p = 0.035, ty = 0.82, tz = -0.05, shY = 0.5, shZ = 0.38, shL = -0.1;
  const [topY, topZ] = lean(shY, shZ, shL, 0.6);
  return {
    hull: grime(merge([
      ...gunWheel(-track / 2, r, 0.17, 'disc'), ...gunWheel(track / 2, r, 0.17, 'disc'),
      ...axleOf(r, track, 0.9),
      P.box(0.42, 0.18, 0.7, { y: r + 0.12, z: -0.1, ...B }),
      ...splitTrails({ hx: 0.18, hy: r + 0.1, hz: -0.4, len: 2.55, spread: 0.48, w: 0.07, h: 0.09, spade: [0.46, 0.38], endY: 0.18, box: [0.16, 0.14, 0.5] }),
    ]), 1.0, 0.25),
    turret: { geo: grime(merge([
      ...pair((s) => P.box(0.06, 0.36, 0.7, { x: s * 0.15, y: r + 0.32, z: -0.05, ...B })).flat(),
      // the ZiS-3 shield: the main plate with its corners cut, the upper plate over the barrel leaning back, the apron
      plate([[-0.74, 0], [0.74, 0], [0.74, 0.44], [0.6, 0.6], [-0.6, 0.6], [-0.74, 0.44]], 0.03, { ...B, y: shY, z: shZ, rx: shL }),
      plate([[-0.42, 0], [0.42, 0], [0.32, 0.16], [-0.32, 0.16]], 0.03, { ...B, y: topY, z: topZ, rx: -0.55 }),
      P.box(0.14, 0.1, 0.05, { x: -0.32, y: shY + 0.4, z: shZ - 0.03, color: BLACK }),
      plate([[-0.62, 0], [0.62, 0], [0.6, 0.34], [-0.6, 0.34]], 0.025, { ...B, y: shY - 0.34, z: shZ + 0.01, rx: -0.06 }),
      ...pair((s) => P.box(0.05, 0.45, 0.05, { x: s * 0.5, y: shY + 0.05, z: shZ - 0.12, color: STEEL })).flat(),
      // the elevating arc on the left, the handwheels
      P.box(0.04, 0.32, 0.36, { x: -0.21, y: ty - 0.18, z: -0.1, color: STEEL }), ...handwheel(-0.27, ty - 0.2, -0.38, 0.1), ...handwheel(0.24, ty - 0.24, -0.4, 0.09),
    ]), 0.8, 0, 0.3), at: [0, 0, 0] },
    gun: { geo: elevated([
      trunnion(0.33),
      // the long cradle reaching out in front of the shield, the recoil brake and recuperator in it
      P.box(0.18, 0.12, 1.75, { y: -0.08, z: 0.3, ...B }), ...[-0.045, 0.045].map((x) => tube(-0.4, 1.7, 0.042, 0.042, { x, y: -0.12, color: STEEL }, 10)),
      P.box(0.2, 0.2, 0.4, { z: -0.72, color: STEEL }), P.box(0.03, 0.16, 0.03, { x: 0.12, y: 0.02, z: -0.82, rx: 0.5, color: STEEL }),
      tube(-0.52, 4.16, 0.07, 0.042), P.cyl(0.05, 0.05, 0.08, { z: 3.6, rx: X, color: STEEL }, 10),
      ...telescope(-0.15, 0.12, -0.25, 0.45),
    ], p), at: [0, ty, tz], pitch: 0 },
    muzzle: muzzleAt(p, 3.64),
    recoil: 0.35,
  };
});

// ---------------------------------------------------------------- 100 mm BS-3: torsion-bar suspension, the big shield, the double-baffle brake

export const buildRfBS3 = vehicle(() => {
  const r = 0.5, track = 1.8, p = 0.05, ty = 1.0, tz = -0.15, shY = 0.6, shZ = 0.42, shL = -0.12;
  const [topY, topZ] = lean(shY, shZ, shL, 0.66);
  return {
    hull: grime(merge([
      ...gunWheel(-track / 2, r, 0.24, 'disc', 0, 8), ...gunWheel(track / 2, r, 0.24, 'disc', 0, 8),
      ...axleOf(r, track, 1.1, 'torsion'),
      P.box(0.55, 0.24, 0.9, { y: r + 0.16, z: -0.15, ...B }),
      ...splitTrails({ hx: 0.24, hy: r + 0.12, hz: -0.55, len: 3.7, spread: 0.45, w: 0.1, h: 0.13, spade: [0.68, 0.55], endY: 0.22, box: [0.2, 0.18, 0.7] }),
    ]), 1.0, 0.25),
    turret: { geo: grime(merge([
      ...pair((s) => P.box(0.08, 0.5, 0.95, { x: s * 0.22, y: r + 0.42, z: -0.12, ...B })).flat(),
      // the shield: the wide lower plate, the upper one leaning back with its corners cut, the side wings, the apron
      plate([[-0.98, 0], [0.98, 0], [0.98, 0.66], [-0.98, 0.66]], 0.035, { ...B, y: shY, z: shZ, rx: shL }),
      plate([[-0.98, 0], [0.98, 0], [0.8, 0.34], [-0.8, 0.34]], 0.035, { ...B, y: topY, z: topZ, rx: -0.5 }),
      ...wings(0.98, [[0, 0], [0.22, 0], [0.22, 0.5], [0, 0.66]], 0.6, 0.03, shY, shZ - 0.01),
      P.box(0.16, 0.12, 0.06, { x: -0.4, y: shY + 0.5, z: shZ - 0.05, color: BLACK }),
      plate([[-0.75, 0], [0.75, 0], [0.75, 0.38], [-0.75, 0.38]], 0.03, { ...B, y: shY - 0.38, z: shZ + 0.01, rx: -0.05 }),
      ...pair((s) => bar([s * 0.26, r + 0.45, 0.1], [s * 0.6, shY + 0.3, shZ - 0.06], 0.06, 0.06, S)).flat(),
      // the pneumatic equilibrators either side of the cradle, the handwheels
      ...pair((s) => [rod([s * 0.32, r + 0.3, -0.55], [s * 0.32, ty + 0.05, 0.15], 0.06, B, 10), rod([s * 0.32, ty + 0.02, 0.1], [s * 0.27, ty, 0.2], 0.03)]).flat(),
      ...handwheel(-0.36, ty - 0.25, -0.5, 0.12), ...handwheel(0.36, ty - 0.3, -0.55, 0.11),
    ]), 0.8, 0, 0.3), at: [0, 0, 0] },
    gun: { geo: elevated([
      trunnion(0.5),
      P.box(0.3, 0.2, 2.5, { y: -0.13, z: 0.35, ...B }), ...[-0.07, 0.07].map((x) => tube(-0.6, 2.6, 0.065, 0.065, { x, y: -0.2, color: STEEL }, 10)),
      ...[-0.07, 0.07].map((x) => P.cyl(0.075, 0.075, 0.06, { x, y: -0.2, z: 2.0, rx: X, color: STEEL }, 10)),
      P.box(0.32, 0.34, 0.5, { z: -0.95, color: STEEL }), P.box(0.04, 0.2, 0.04, { x: 0.19, y: 0.03, z: -1.1, rx: 0.5, color: STEEL }),
      tube(-0.72, 5.35, 0.12, 0.075), P.cyl(0.085, 0.085, 0.1, { z: 4.6, rx: X, color: STEEL }, 12),
      // the double-baffle brake
      P.box(0.34, 0.2, 0.13, { z: 4.75, color: STEEL }), P.box(0.34, 0.2, 0.13, { z: 5.02, color: STEEL }), P.cyl(0.09, 0.09, 0.44, { z: 4.88, rx: X, color: STEEL }, 12),
      ...telescope(-0.2, 0.15, -0.45, 0.5),
    ], p), at: [0, ty, tz], pitch: 0 },
    muzzle: muzzleAt(p, 5.1),
    recoil: 0.45,
  };
});

// ================================================================ field artillery

// ---------------------------------------------------------------- M-30 122 mm: the recuperator over the barrel, cast wheels, the stepped shield

export const buildRfM30 = vehicle(() => {
  const r = 0.57, track = 1.6, p = 0.38, ty = 1.1, tz = -0.35, shY = 0.66, shZ = 0.4, shL = -0.1;
  return {
    hull: grime(merge([
      ...gunWheel(-track / 2, r, 0.2, 'cast', 0, 8), ...gunWheel(track / 2, r, 0.2, 'cast', 0, 8),
      ...axleOf(r, track, 1.1),
      P.box(0.5, 0.26, 1.0, { y: r + 0.15, z: -0.25, ...B }),
      ...splitTrails({ hx: 0.22, hy: r + 0.1, hz: -0.7, len: 3.0, spread: 0.42, w: 0.1, h: 0.15, spade: [0.62, 0.5], endY: 0.24, box: [0.2, 0.16, 0.6] }),
    ]), 1.0, 0.25),
    turret: { geo: grime(merge([
      ...pair((s) => stationHull2(s * 0.24, [[0.25, r + 0.15, r + 0.4], [-0.35, r + 0.15, ty + 0.12], [-0.9, r + 0.15, r + 0.45]])).flat(),   // the cheeks
      // the shield: the stepped top with the sliding plate over the barrel slot, the apron under the axle in two halves
      plate([[-0.86, 0], [0.86, 0], [0.86, 0.5], [0.58, 0.74], [0.2, 0.74], [0.2, 0.86], [-0.2, 0.86], [-0.2, 0.74], [-0.58, 0.74], [-0.86, 0.5]], 0.035, { ...B, y: shY, z: shZ, rx: shL }),
      P.box(0.5, 0.3, 0.03, { y: shY + 0.95, z: shZ - 0.06, rx: -0.3, ...B }),
      P.box(0.16, 0.1, 0.06, { x: -0.38, y: shY + 0.58, z: shZ - 0.06, color: BLACK }),
      ...pair((s) => plate([[0, 0], [0.6, 0], [0.6, 0.42], [0.05, 0.42]], 0.03, { ...B, x: s * 0.1 - (s < 0 ? 0.6 : 0), y: shY - 0.42, z: shZ + 0.01, rx: -0.05 })).flat(),
      ...pair((s) => P.box(0.06, 0.6, 0.06, { x: s * 0.55, y: shY + 0.1, z: shZ - 0.15, color: STEEL })).flat(),
      // the spring equilibrators standing either side of the cradle, the elevating arc, the panoramic sight, the handwheels
      ...pair((s) => [rod([s * 0.36, r + 0.25, 0.05], [s * 0.36, ty + 0.25, -0.15], 0.075, B, 10), rod([s * 0.36, ty + 0.2, -0.15], [s * 0.3, ty + 0.15, -0.3], 0.03)]).flat(),
      P.box(0.05, 0.5, 0.55, { x: -0.3, y: ty - 0.2, z: -0.5, color: STEEL }),
      ...panorama(-0.45, ty - 0.05, -0.75), P.box(0.1, 0.1, 0.1, { x: -0.42, y: ty - 0.1, z: -0.75, color: STEEL }), P.box(0.14, 0.05, 0.14, { x: -0.36, y: ty - 0.12, z: -0.75, color: STEEL }),
      ...handwheel(-0.38, ty - 0.35, -0.8, 0.12), ...handwheel(0.34, ty - 0.4, -0.75, 0.12),
    ]), 0.8, 0, 0.3), at: [0, 0, 0] },
    gun: { geo: elevated([
      trunnion(0.5),
      // the cradle and the recoil brake under the barrel, the recuperator riding over it, the big breech ring
      P.box(0.3, 0.24, 1.6, { y: -0.18, z: 0.15, ...B }), tube(-0.65, 1.7, 0.08, 0.08, { y: -0.27, ...B }, 12),
      tube(-0.55, 1.95, 0.085, 0.085, { y: 0.2, ...B }, 12), P.cyl(0.07, 0.07, 0.06, { y: 0.2, z: 1.42, rx: X, color: STEEL }, 10),
      ...[-0.3, 0.6].map((z) => P.box(0.08, 0.14, 0.12, { y: 0.1, z, color: STEEL })),
      P.box(0.36, 0.36, 0.45, { z: -0.78, color: STEEL }), P.box(0.04, 0.24, 0.04, { x: 0.21, y: 0.05, z: -0.9, rx: 0.5, color: STEEL }),
      tube(-0.55, 2.85, 0.125, 0.095), P.cyl(0.11, 0.11, 0.12, { z: 2.24, rx: X, color: STEEL }, 12),
    ], p), at: [0, ty, tz], pitch: 0 },
    muzzle: muzzleAt(p, 2.3),
    recoil: 0.4,
  };
});

/** A side cheek of a carriage at x: a plate whose outline runs [[z, bottom, top], …] front to back. */
function stationHull2(x, st) {
  const pts = [...st.map(([z, b]) => [z, b]), ...st.slice().reverse().map(([z, , t]) => [z, t])];
  return [plate(pts.map(([z, y]) => [-z, y]), 0.07, { ...B }).rotateY(X).translate(x, 0, 0)];
}

// ---------------------------------------------------------------- ML-20 152 mm: the slotted brake, the long box trails, the wide shield

export const buildRfML20 = vehicle(() => {
  const r = 0.62, track = 1.95, p = 0.32, ty = 1.28, tz = -0.55, shY = 0.72, shZ = 0.48, shL = -0.12;
  const [topY, topZ] = lean(shY, shZ, shL, 0.78);
  return {
    hull: grime(merge([
      ...gunWheel(-track / 2, r, 0.3, 'cast', 0, 10), ...gunWheel(track / 2, r, 0.3, 'cast', 0, 10),
      ...axleOf(r, track, 1.3),
      P.box(0.62, 0.3, 1.3, { y: r + 0.16, z: -0.35, ...B }),
      ...splitTrails({ hx: 0.28, hy: r + 0.12, hz: -0.95, len: 4.1, spread: 0.4, w: 0.13, h: 0.19, spade: [0.8, 0.62], endY: 0.28, box: [0.24, 0.2, 0.8] }),
    ]), 1.0, 0.25),
    turret: { geo: grime(merge([
      ...pair((s) => stationHull2(s * 0.3, [[0.3, r + 0.2, r + 0.45], [-0.55, r + 0.2, ty + 0.15], [-1.25, r + 0.2, r + 0.5]])).flat(),
      // the shield: the wide lower plate, the upper one leaning back with its sight notch, the apron
      plate([[-1.08, 0], [1.08, 0], [1.08, 0.78], [-1.08, 0.78]], 0.04, { ...B, y: shY, z: shZ, rx: shL }),
      plate([[-1.08, 0], [1.08, 0], [0.95, 0.36], [-0.3, 0.36], [-0.3, 0.28], [-0.62, 0.28], [-0.62, 0.36], [-0.95, 0.36]], 0.035, { ...B, y: topY, z: topZ, rx: -0.42 }),
      P.box(0.18, 0.12, 0.06, { x: -0.46, y: shY + 0.62, z: shZ - 0.08, color: BLACK }),
      plate([[-0.85, 0], [0.85, 0], [0.85, 0.42], [-0.85, 0.42]], 0.03, { ...B, y: shY - 0.42, z: shZ + 0.01, rx: -0.05 }),
      ...pair((s) => P.box(0.07, 0.7, 0.07, { x: s * 0.7, y: shY + 0.1, z: shZ - 0.18, color: STEEL })).flat(),
      // the big spring equilibrators, the elevating arc, the panoramic sight, the handwheels, the loading tray's rail
      ...pair((s) => [rod([s * 0.46, r + 0.3, 0.05], [s * 0.46, ty + 0.32, -0.3], 0.1, B, 12), P.cyl(0.11, 0.11, 0.08, { x: s * 0.46, y: r + 0.33, z: 0.05, color: STEEL }, 12),
        rod([s * 0.46, ty + 0.28, -0.3], [s * 0.38, ty + 0.18, -0.52], 0.04)]).flat(),
      P.box(0.06, 0.6, 0.7, { x: -0.38, y: ty - 0.25, z: -0.7, color: STEEL }),
      ...panorama(-0.56, ty - 0.05, -1.0), P.box(0.12, 0.1, 0.12, { x: -0.52, y: ty - 0.1, z: -1.0, color: STEEL }), P.box(0.2, 0.05, 0.16, { x: -0.44, y: ty - 0.13, z: -1.0, color: STEEL }),
      ...handwheel(-0.46, ty - 0.42, -1.1, 0.14), ...handwheel(0.42, ty - 0.48, -1.05, 0.13),
    ]), 0.8, 0, 0.3), at: [0, 0, 0] },
    gun: { geo: elevated([
      trunnion(0.62),
      // the long cradle, the recuperator over the barrel and the recoil brake under it, the breech ring, the slotted brake
      P.box(0.4, 0.3, 2.3, { y: -0.24, z: 0.35, ...B }), tube(-0.8, 2.6, 0.1, 0.1, { y: -0.36, ...B }, 12),
      tube(-0.75, 2.75, 0.11, 0.11, { y: 0.27, ...B }, 12), P.cyl(0.09, 0.09, 0.06, { y: 0.27, z: 2.02, rx: X, color: STEEL }, 10),
      ...[-0.4, 0.5, 1.4].map((z) => P.box(0.1, 0.16, 0.14, { y: 0.13, z, color: STEEL })),
      P.box(0.46, 0.46, 0.55, { z: -1.05, color: STEEL }), P.box(0.05, 0.3, 0.05, { x: 0.27, y: 0.05, z: -1.2, rx: 0.5, color: STEEL }),
      tube(-0.8, 4.15, 0.17, 0.125), P.cyl(0.145, 0.145, 0.12, { z: 3.05, rx: X, color: STEEL }, 12),
      ...pepperbox(3.65, 0.2, 0.6, 3, 6, true),
    ], p), at: [0, ty, tz], pitch: 0 },
    muzzle: muzzleAt(p, 3.95),
    recoil: 0.5,
  };
});

// ================================================================ anti-aircraft

// ---------------------------------------------------------------- DShK on the GAZ-AA: the AA tripod in the bed, the ring sight

export const buildRfDShKGaz = vehicle(() => {
  const t = truckUnit({ length: 5.335, width: 2.03, color: BODY, dark: DARK, camo: 1, bonnet: 'round', body: 'flat', r: 0.42, axles: [4.29, 0.95] }), L = t.layout;
  const bedZ = (L.bodyFront + L.rear) / 2, bedL = L.bodyFront - L.rear, sideH = 0.45, p = 1.0, my = 1.25;
  return {
    wheels: wheeled(L.axles, t.track, 0.42),
    hull: grime(merge([
      ...t.parts,
      // the bed's plank sides, the front board and the tailgate, their stakes
      ...pair((s) => P.box(0.05, sideH, bedL, { x: s * (L.hw - 0.02), y: L.deck + 0.08 + sideH / 2, z: bedZ, ...B })).flat(),
      P.box(L.hw * 2, sideH, 0.05, { y: L.deck + 0.08 + sideH / 2, z: L.bodyFront - 0.03, ...B }), P.box(L.hw * 2, sideH, 0.05, { y: L.deck + 0.08 + sideH / 2, z: L.rear + 0.03, ...B }),
      ...pair((s) => [0.15, 0.4].map((y) => P.box(0.06, 0.025, bedL, { x: s * (L.hw + 0.005), y: L.deck + 0.08 + y, z: bedZ, color: DARK }))).flat(2),
      ...pair((s) => [-0.9, 0, 0.9].map((z) => P.box(0.07, sideH, 0.06, { x: s * (L.hw + 0.01), y: L.deck + 0.08 + sideH / 2, z: bedZ + z, color: DARK }))).flat(2),
      // the ammunition boxes on the bed
      ...[-0.55, -0.3].map((x) => P.box(0.18, 0.2, 0.36, { x, y: L.deck + 0.18, z: bedZ - 0.7, color: AMMO })),
    ]), 1.0, 0.4),
    turret: { geo: grime(merge([
      // the AA tripod raised to full height: three legs to the bed, the pivot head
      ...[0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2 + Math.PI; return rod([Math.sin(a) * 0.85, 0.02, Math.cos(a) * 0.85], [0, my - 0.12, 0], 0.03, B, 8); }),
      ...[0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2 + Math.PI; return P.box(0.12, 0.03, 0.12, { x: Math.sin(a) * 0.85, y: 0.02, z: Math.cos(a) * 0.85, color: STEEL }); }),
      P.cyl(0.06, 0.08, 0.25, { y: my - 0.12, color: STEEL }, 10), P.cyl(0.04, 0.04, 0.7, { y: my - 0.5, color: STEEL }, 8),
    ]), 0.8, 0, 0.3), at: [0, L.deck + 0.08, bedZ - 0.3] },
    gun: { geo: elevated([
      // the cradle fork, the receiver with its feed drum, the spade grips, the finned barrel, the flat muzzle brake
      ...pair((s) => P.box(0.03, 0.2, 0.16, { x: s * 0.08, y: 0.02, z: 0.0, color: STEEL })).flat(),
      P.box(0.12, 0.15, 0.6, { y: 0.1, z: -0.08, color: STEEL }), P.cyl(0.085, 0.085, 0.12, { y: 0.2, z: 0.05, rx: X, color: STEEL }, 12),
      ...pair((s) => P.box(0.03, 0.12, 0.03, { x: s * 0.07, y: 0.08, z: -0.42, color: STEEL })).flat(), P.box(0.18, 0.025, 0.03, { y: 0.03, z: -0.42, color: STEEL }),
      ...pair((s) => P.box(0.12, 0.03, 0.03, { x: s * 0.12, y: 0.06, z: -0.45, color: STEEL })).flat(),           // the shoulder rests
      tube(0.2, 1.1, 0.03, 0.025, { y: 0.1, color: STEEL }, 8), ...Array.from({ length: 7 }, (_, k) => P.cyl(0.05, 0.05, 0.02, { y: 0.1, z: 0.3 + k * 0.06, rx: X, color: STEEL }, 10)),
      P.box(0.16, 0.05, 0.08, { y: 0.1, z: 1.32, color: STEEL }),
      // the AA ring foresight on its post, the rear sight; the 50-round belt box hung on the left
      P.box(0.02, 0.12, 0.02, { y: 0.19, z: 0.85, color: STEEL }), P.torus(0.12, 0.008, { y: 0.32, z: 0.85, color: STEEL }, 18), P.box(0.24, 0.008, 0.008, { y: 0.32, z: 0.85, color: STEEL }),
      P.box(0.008, 0.24, 0.008, { y: 0.32, z: 0.85, color: STEEL }), P.box(0.03, 0.08, 0.03, { y: 0.21, z: -0.15, color: STEEL }),
      P.box(0.12, 0.2, 0.28, { x: -0.13, y: 0.05, z: 0.0, color: AMMO }),
    ], p), at: [0, my, 0], pitch: 0 },
    muzzle: muzzleAt(p, 1.35, 0.1),
    recoil: 0.05,
  };
});

/**
 * An AA gun's travelling carriage let down for firing: the frame along z on its two axles (four wheels), the front
 * and rear legs and the two side outriggers swung out, a jack and pad at each of the four ends, the pedestal on top.
 * o: len (frame), w (frame width), fy (frame height), wr (wheel radius), wz (axles' z), track, out (outriggers' reach
 * from the centre), legs (front/rear reach), ped [r0, r1, h] (the pedestal), wheels kind.
 */
function aaPlatform({ len, w, fy, wr, ww = 0.2, wz, track, out, legs, ped, kind = 'disc', pad = 0.24, k = 1 }) {
  const top = fy + 0.12 * k;
  return [
    ...wz.flatMap((z) => [...gunWheel(-track / 2, wr, ww, kind, z), ...gunWheel(track / 2, wr, ww, kind, z), P.box(track - 0.1, 0.1 * k, 0.12 * k, { y: wr, z, color: STEEL }),
      ...pair((s) => P.box(0.12, fy - wr + 0.05, 0.2, { x: s * (w / 2 - 0.1), y: (fy + wr) / 2, z, color: DARK })).flat()]),
    // the frame: two side members, the deck plate, the cross members
    ...pair((s) => P.box(0.12 * k, 0.24 * k, len, { x: s * (w / 2 - 0.06), y: fy, ...B })).flat(),
    P.box(w, 0.04, len * 0.55, { y: top - 0.02, ...B }), ...[-len / 2 + 0.1, len / 2 - 0.1].map((z) => P.box(w, 0.2 * k, 0.1, { y: fy, z, ...B })),
    // the front and rear legs, the side outriggers swung out square, a jack at each end
    ...[-1, 1].flatMap((s) => [girder([0, fy, s * len * 0.3], [0, fy - 0.05, s * legs], 0.12 * k, 0.11 * k, 0.08 * k, 0.07 * k), ...jack(0, fy - 0.05, s * legs, pad)]),
    ...[-1, 1].flatMap((s) => [girder([s * w * 0.3, fy, 0], [s * out, fy - 0.08, 0], 0.11 * k, 0.11 * k, 0.07 * k, 0.07 * k), ...jack(s * out, fy - 0.08, 0, pad),
      bar([s * w * 0.45, fy - 0.08, 0.35], [s * out * 0.65, fy - 0.08, 0.02], 0.05, 0.05, S), bar([s * w * 0.45, fy - 0.08, -0.35], [s * out * 0.65, fy - 0.08, -0.02], 0.05, 0.05, S)]),
    // the pedestal and the ring the mount turns on
    P.cyl(ped[1], ped[0], ped[2], { y: top + ped[2] / 2, ...B }, 18), P.cyl(ped[1] * 1.12, ped[1] * 1.12, 0.06, { y: top + ped[2], color: STEEL }, 20),
    ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return P.box(0.04, ped[2] * 0.8, 0.12, { x: Math.cos(a) * (ped[0] + ped[1]) * 0.48, y: top + ped[2] * 0.4, z: Math.sin(a) * (ped[0] + ped[1]) * 0.48, ry: -a, ...B }); }),
  ];
}

// ---------------------------------------------------------------- 61-K 37 mm: the ZU-7 four-wheel carriage, the clip-fed automatic, the flash hider

/** The 61-K's mount above its pedestal: the turntable, the cheeks up to the trunnions at ty, the shield, the layers'
 * seats and handwheels, the sight post. clip: rounds in the clip (the 72-K's took seven). */
const k61Upper = (ty) => [
  P.cyl(0.55, 0.55, 0.06, { y: 0.03, ...B }, 20),
  ...pair((s) => stationHull2(s * 0.2, [[0.35, 0.05, 0.3], [0.0, 0.05, ty + 0.12], [-0.4, 0.05, 0.35]])).flat(),
  // the shield on the mount: the front plate with the slot for the barrel, the side wings folded back
  plate([[-0.62, 0], [0.62, 0], [0.62, 0.62], [0.12, 0.62], [0.12, 0.4], [-0.12, 0.4], [-0.12, 0.62], [-0.62, 0.62]], 0.025, { ...B, y: 0.1, z: 0.58, rx: -0.08 }),
  ...wings(0.62, [[0, 0], [0.42, 0], [0.42, 0.5], [0, 0.62]], 0.9, 0.025, 0.1, 0.58),
  // the layers' seats left and right with their handwheels, the sight post on the left
  ...seat(-0.55, 0.55, -0.35, 0.3), ...seat(0.55, 0.55, -0.35, 0.3),
  ...handwheel(-0.33, 0.52, -0.05, 0.11), ...handwheel(0.33, 0.48, -0.05, 0.11),
  P.box(0.05, 0.5, 0.05, { x: -0.42, y: 0.55, z: 0.15, color: STEEL }), P.box(0.18, 0.12, 0.25, { x: -0.42, y: 0.85, z: 0.15, color: STEEL }),
  P.torus(0.08, 0.008, { x: -0.42, y: 1.0, z: 0.3, color: STEEL }, 14),
];
/** The 61-K's gun about its trunnions (built along +z): the cradle, the receiver, the clip in its guide, the spring
 * casing, the barrel (L long from z 0.4) and the slotted flash hider, the ring sight. */
const k61Gun = (clip = 5, L = 2.3) => [
  trunnion(0.42),
  P.box(0.28, 0.26, 0.9, { z: 0.05, ...B }), P.box(0.18, 0.22, 0.7, { z: -0.6, color: STEEL }),
  P.box(0.1, 0.07, 0.3, { y: 0.15, z: -0.45, color: STEEL }), P.box(0.06, 0.36, 0.06 + clip * 0.036, { y: 0.34, z: -0.45, color: AMMO }),
  ...[-0.08, 0, 0.08].map((dz) => P.cone(0.025, 0.06, { y: 0.55, z: -0.45 + dz, color: 0x8a7a4a }, 6)),   // the top rounds' noses
  tube(0.45, 0.8, 0.075, 0.075, S, 12), tube(0.4, L, 0.05, 0.04, S, 10),
  P.cyl(0.07, 0.042, 0.38, { z: L + 0.58, rx: X, color: STEEL }, 10), ...Array.from({ length: 4 }, (_, i) => P.box(0.016, 0.1, 0.22, { x: Math.cos((i * Math.PI) / 2) * 0.06, y: Math.sin((i * Math.PI) / 2) * 0.06, z: L + 0.6, color: BLACK })),
  P.box(0.03, 0.03, 0.5, { x: -0.2, y: 0.18, z: 0.6, color: STEEL }), P.torus(0.07, 0.007, { x: -0.2, y: 0.25, z: 0.85, color: STEEL }, 14),
];

export const buildRf61K = vehicle(() => {
  const fy = 0.5, ped = [0.36, 0.3, 0.3], base = fy + 0.06 + ped[2] + 0.03, p = 0.75, ty = 0.62;
  return {
    hull: grime(merge(aaPlatform({ len: 3.3, w: 0.95, fy, wr: 0.36, ww: 0.17, wz: [-1.2, 1.2], track: 1.55, out: 1.6, legs: 1.95, ped, pad: 0.18, k: 0.8 })), 1.0, 0.25),
    turret: { geo: grime(merge(k61Upper(ty)), 0.8, 0, 0.3), at: [0, base, 0] },
    gun: { geo: elevated(k61Gun(), p), at: [0, ty, 0.05], pitch: 0 },
    muzzle: muzzleAt(p, 3.07),
    recoil: 0.1,
  };
});

// ---------------------------------------------------------------- 72-K (M1940) 25 mm: the smaller ZU-7 carriage, the
// 61-K's layout cut down (the mount and gun at 0.8 scale, the seven-round clip, the longer, thinner L/82 barrel)

export const buildRf72K = vehicle(() => {
  const fy = 0.42, ped = [0.3, 0.25, 0.24], base = fy + 0.05 + ped[2] + 0.03, p = 0.8, ty = 0.62, k = 0.8;
  return {
    hull: grime(merge(aaPlatform({ len: 2.8, w: 0.8, fy, wr: 0.3, ww: 0.15, wz: [-1.0, 1.0], track: 1.35, out: 1.35, legs: 1.65, ped, pad: 0.15, k: 0.7 })), 1.0, 0.25),
    turret: { geo: grime(merge(k61Upper(ty)).scale(k, k, k), 0.8, 0, 0.3), at: [0, base, 0] },
    gun: { geo: elevated(k61Gun(7, 2.55), p).scale(k, k, k), at: [0, ty * k, 0.04], pitch: 0 },
    muzzle: muzzleAt(p, 3.32 * k),
    recoil: 0.08,
  };
});

// ---------------------------------------------------------------- DShK AA mount: the 12.7 mm DShK on the Kolesnikov
// universal mount set up for air targets: the wheels' axle stays on the front leg, the trail opened into a tripod,
// the column raised to full height, the shield left off; the gun at a steep angle, the AA ring foresight, the belt box

export const buildRfDShKMount = vehicle(() => {
  const my = 1.42, p = 0.95, hy = 0.55;
  return {
    hull: grime(merge([
      // the tripod: the front leg (the axle with the two small spoked wheels on it) and the two rear legs opened out
      P.cyl(0.11, 0.13, 0.22, { y: hy, ...B }, 12),
      girder([0, hy, 0.08], [0, 0.26, 0.85], 0.04, 0.035, 0.03, 0.03),
      P.box(0.9, 0.06, 0.06, { y: 0.26, z: 0.85, color: STEEL }),
      ...gunWheel(-0.5, 0.26, 0.07, 'spoke', 0.85), ...gunWheel(0.5, 0.26, 0.07, 'spoke', 0.85),
      ...pair((s) => [girder([s * 0.06, hy, -0.06], [s * 0.85, 0.04, -0.85], 0.035, 0.03, 0.025, 0.025),
        P.box(0.16, 0.12, 0.03, { x: s * 0.86, y: 0.02, z: -0.86, ry: s * 0.78, color: STEEL }),                 // the spades
        rod([s * 0.03, hy - 0.12, 0.25], [s * 0.42, 0.25, -0.42], 0.015)]).flat(),                              // the bracing stays
      // the column raised to full height, its clamp ring and the locking handle
      P.cyl(0.055, 0.065, my - hy - 0.08, { y: (my + hy) / 2 - 0.04, color: STEEL }, 10),
      P.cyl(0.08, 0.08, 0.1, { y: hy + 0.2, color: STEEL }, 10), P.box(0.24, 0.02, 0.02, { x: 0.12, y: hy + 0.2, color: STEEL }),
      P.box(0.22, 0.32, 0.12, { x: -0.25, y: 0.16, z: 0.2, color: AMMO }), P.box(0.22, 0.32, 0.12, { x: -0.25, y: 0.16, z: 0.36, color: AMMO }), // spare belt boxes
    ]), 1.0, 0.3),
    turret: { geo: merge([
      P.cyl(0.07, 0.07, 0.12, { y: -0.06, color: STEEL }, 10),
      ...pair((s) => P.box(0.03, 0.24, 0.18, { x: s * 0.09, y: 0.08, color: STEEL })).flat(),                    // the cradle fork
      // the gunner's shoulder rests and the AA grips swung back on their arms
      ...pair((s) => rod([s * 0.09, 0.1, 0], [s * 0.3, 0.05, -0.5], 0.015)).flat(),
      ...pair((s) => P.box(0.16, 0.05, 0.05, { x: s * 0.3, y: 0.05, z: -0.52, color: DARK })).flat(),
    ]), at: [0, my, 0] },
    gun: { geo: elevated([
      P.box(0.12, 0.15, 0.62, { y: 0.1, z: -0.06, color: STEEL }), P.cyl(0.085, 0.085, 0.12, { y: 0.2, z: 0.07, rx: X, color: STEEL }, 12), // the receiver, the feed cover's drum
      ...pair((s) => P.box(0.03, 0.12, 0.03, { x: s * 0.07, y: 0.08, z: -0.42, color: STEEL })).flat(), P.box(0.18, 0.025, 0.03, { y: 0.03, z: -0.42, color: STEEL }),
      tube(0.25, 1.1, 0.03, 0.025, { y: 0.1, color: STEEL }, 8), ...Array.from({ length: 8 }, (_, k) => P.cyl(0.05, 0.05, 0.02, { y: 0.1, z: 0.32 + k * 0.06, rx: X, color: STEEL }, 10)), // the finned barrel
      P.box(0.16, 0.05, 0.08, { y: 0.1, z: 1.38, color: STEEL }),                                                // the flat muzzle brake
      P.box(0.02, 0.14, 0.02, { y: 0.2, z: 0.9, color: STEEL }), P.torus(0.14, 0.009, { y: 0.34, z: 0.9, color: STEEL }, 18),
      P.box(0.28, 0.009, 0.009, { y: 0.34, z: 0.9, color: STEEL }), P.box(0.009, 0.28, 0.009, { y: 0.34, z: 0.9, color: STEEL }), // the AA ring foresight
      P.box(0.03, 0.08, 0.03, { y: 0.21, z: -0.15, color: STEEL }),
      P.box(0.13, 0.22, 0.3, { x: -0.14, y: 0.04, z: 0.02, color: AMMO }),                                        // the 50-round belt box on the left
    ], p), at: [0, 0.12, 0], pitch: 0 },
    muzzle: muzzleAt(p, 1.4, 0.22),
    recoil: 0.05,
  };
});

// ---------------------------------------------------------------- 61-K on the ZiS-5: the gun's mount bolted on a
// pedestal in the middle of the flat bed, the side boards and the tailgate let down flat to give the crew room

export const buildRf61KZiS5 = vehicle(() => {
  const t = truckUnit({ length: 6.06, width: 2.24, color: BODY, dark: DARK, camo: 1, bonnet: 'square', body: 'flat', r: 0.45, axles: [4.6, 1.2] }), L = t.layout;
  const bedZ = (L.bodyFront + L.rear) / 2, bedL = L.bodyFront - L.rear, fl = L.deck + 0.08, p = 0.75, ty = 0.62, sideH = 0.5;
  return {
    wheels: wheeled(L.axles, t.track, 0.45),
    hull: grime(merge([
      ...t.parts,
      P.box(L.hw * 2, 0.06, bedL, { y: fl - 0.03, z: bedZ, ...B }),                                              // the plank floor
      // the front board up, the side boards and the tailgate hanging down on their hinges
      P.box(L.hw * 2, sideH, 0.05, { y: fl + sideH / 2, z: L.bodyFront - 0.03, ...B }),
      ...pair((s) => [P.box(0.05, sideH, bedL - 0.1, { x: s * (L.hw + 0.03), y: fl - sideH / 2, z: bedZ, ...B }),
        ...[-1.2, 0, 1.2].map((z) => P.box(0.07, 0.06, 0.1, { x: s * (L.hw + 0.02), y: fl - 0.02, z: bedZ + z, color: STEEL }))]).flat(2),
      P.box(L.hw * 2, sideH, 0.05, { y: fl - sideH / 2, z: L.rear - 0.03, ...B }),
      // the pedestal on its cross-braced base plate, the ready rounds in their racks along the bed
      P.box(1.2, 0.08, 1.2, { y: fl + 0.04, z: bedZ - 0.2, color: STEEL }),
      P.cyl(0.3, 0.36, 0.32, { y: fl + 0.24, z: bedZ - 0.2, ...B }, 18), P.cyl(0.34, 0.34, 0.05, { y: fl + 0.42, z: bedZ - 0.2, color: STEEL }, 20),
      ...pair((s) => [0, 1, 2].map((k) => P.box(0.35, 0.22, 0.5, { x: s * 0.82, y: fl + 0.11, z: bedZ - 1.4 + k * 0.6, color: AMMO }))).flat(2),
    ]), 1.0, 0.4),
    turret: { geo: grime(merge(k61Upper(ty)), 0.8, 0, 0.3), at: [0, fl + 0.45, bedZ - 0.2] },
    gun: { geo: elevated(k61Gun(), p), at: [0, ty, 0.05], pitch: 0 },
    muzzle: muzzleAt(p, 3.07),
    recoil: 0.1,
  };
});

// ---------------------------------------------------------------- 76 mm 3-K (M1938): the ZU-8 platform, the balancing cylinders, no shield

export const buildRf3K = vehicle(() => {
  const fy = 0.6, ped = [0.55, 0.42, 0.5], base = fy + 0.12 + ped[2] + 0.03, p = 0.85, ty = 0.82, tz = -0.1;
  return {
    hull: grime(merge(aaPlatform({ len: 4.2, w: 1.1, fy, wr: 0.45, wz: [-1.55, 1.55], track: 1.75, out: 2.2, legs: 2.45, ped, pad: 0.24 })), 1.0, 0.25),
    turret: { geo: grime(merge([
      P.cyl(0.62, 0.62, 0.08, { y: 0.04, ...B }, 20),
      ...pair((s) => stationHull2(s * 0.26, [[0.45, 0.06, 0.35], [0.05, 0.06, ty + 0.14], [-0.25, 0.06, ty + 0.1], [-0.6, 0.06, 0.3]])).flat(),
      // the two balancing spring cylinders standing in front of the trunnions
      ...pair((s) => [rod([s * 0.36, 0.1, 0.45], [s * 0.36, ty + 0.35, 0.55], 0.08, B, 12), P.cyl(0.1, 0.1, 0.06, { x: s * 0.36, y: 0.13, z: 0.45, color: STEEL }, 12)]).flat(),
      // the layers' seats and handwheels, the director's data receivers on the left, the fuze setter on the right
      ...seat(-0.72, 0.62, -0.4, 0.4), ...seat(0.72, 0.62, -0.4, 0.4),
      ...handwheel(-0.4, 0.62, -0.15, 0.13), ...handwheel(0.4, 0.58, -0.15, 0.13),
      P.box(0.2, 0.26, 0.2, { x: -0.42, y: ty + 0.05, z: 0.05, color: STEEL }), P.cyl(0.07, 0.07, 0.04, { x: -0.53, y: ty + 0.08, z: 0.05, rz: X, color: GLASS }, 10),
      P.cyl(0.13, 0.13, 0.35, { x: 0.5, y: 0.4, z: 0.15, color: DARK }, 12), P.box(0.05, 0.3, 0.05, { x: 0.38, y: 0.2, z: 0.15, color: STEEL }),
    ]), 0.8, 0, 0.3), at: [0, base, 0] },
    gun: { geo: elevated([
      trunnion(0.55),
      // the cradle, the two recoil cylinders over the barrel, the breech and its loading tray, the plain barrel
      P.box(0.3, 0.28, 2.0, { y: -0.03, z: 0.55, ...B }), ...[-0.08, 0.08].map((x) => tube(-0.3, 1.75, 0.06, 0.06, { x, y: 0.18, ...B }, 10)),
      P.box(0.3, 0.3, 0.45, { z: -0.6, color: STEEL }), P.box(0.24, 0.08, 0.6, { y: -0.12, z: -1.05, color: STEEL }),
      ...pair((s) => P.box(0.03, 0.1, 0.6, { x: s * 0.12, y: -0.06, z: -1.05, color: STEEL })).flat(),
      tube(-0.4, 4.2, 0.105, 0.07), P.cyl(0.08, 0.08, 0.08, { z: 3.75, rx: X, color: STEEL }, 12),
      P.box(0.04, 0.2, 0.04, { x: 0.18, y: 0.05, z: -0.75, rx: 0.5, color: STEEL }),
    ], p), at: [0, ty, tz], pitch: 0 },
    muzzle: muzzleAt(p, 3.8),
    recoil: 0.3,
  };
});

// ---------------------------------------------------------------- 85 mm 52-K: the bigger ZU-8 platform, the shield with its wings, the multi-baffle brake

export const buildRf52K = vehicle(() => {
  const fy = 0.62, ped = [0.6, 0.45, 0.55], base = fy + 0.12 + ped[2] + 0.03, p = 0.85, ty = 0.88, tz = -0.15;
  return {
    hull: grime(merge(aaPlatform({ len: 4.6, w: 1.2, fy, wr: 0.47, wz: [-1.75, 1.75], track: 1.8, out: 2.45, legs: 2.7, ped, pad: 0.27 })), 1.0, 0.25),
    turret: { geo: grime(merge([
      P.cyl(0.68, 0.68, 0.08, { y: 0.04, ...B }, 20),
      ...pair((s) => stationHull2(s * 0.28, [[0.5, 0.06, 0.35], [0.05, 0.06, ty + 0.15], [-0.3, 0.06, ty + 0.1], [-0.7, 0.06, 0.3]])).flat(),
      // the shield: a front plate with the slot for the elevating barrel, the wings round the sides
      plate([[-0.85, 0], [0.85, 0], [0.85, 0.95], [0.6, 1.05], [0.16, 1.05], [0.16, 0.5], [-0.16, 0.5], [-0.16, 1.05], [-0.6, 1.05], [-0.85, 0.95]], 0.03, { ...B, y: 0.08, z: 0.72, rx: -0.06 }),
      ...wings(0.85, [[0, 0], [0.7, 0], [0.7, 0.75], [0, 0.95]], 1.05, 0.03, 0.08, 0.72),
      ...pair((s) => bar([s * 0.3, 0.1, 0.3], [s * 0.6, 0.6, 0.69], 0.05, 0.05, S)).flat(),
      // the recuperator-side balancing cylinders, the seats and handwheels, the data receivers, the fuze setter with its tray
      ...pair((s) => rod([s * 0.4, 0.1, 0.4], [s * 0.4, ty + 0.3, 0.5], 0.075, B, 12)).flat(),
      ...seat(-0.78, 0.65, -0.45, 0.47), ...seat(0.78, 0.65, -0.45, 0.47),
      ...handwheel(-0.44, 0.65, -0.2, 0.14), ...handwheel(0.44, 0.6, -0.2, 0.14),
      P.box(0.22, 0.3, 0.24, { x: -0.48, y: ty + 0.05, z: 0.0, color: STEEL }), P.cyl(0.08, 0.08, 0.04, { x: -0.6, y: ty + 0.1, z: 0.0, rz: X, color: GLASS }, 10),
      P.cyl(0.15, 0.15, 0.45, { x: 0.62, y: 0.45, z: 0.1, color: DARK }, 14), P.box(0.2, 0.06, 0.5, { x: 0.62, y: 0.7, z: 0.1, color: STEEL }), P.box(0.06, 0.4, 0.06, { x: 0.5, y: 0.2, z: 0.1, color: STEEL }),
    ]), 0.8, 0, 0.3), at: [0, base, 0] },
    gun: { geo: elevated([
      trunnion(0.6),
      // the cradle, the recuperator over the barrel and the recoil brake under it, the breech and tray, the brake
      P.box(0.34, 0.3, 2.2, { y: -0.03, z: 0.6, ...B }), tube(-0.35, 2.0, 0.075, 0.075, { y: 0.2, ...B }, 12), tube(-0.35, 1.8, 0.07, 0.07, { y: -0.22, ...B }, 12),
      P.box(0.34, 0.34, 0.5, { z: -0.65, color: STEEL }), P.box(0.26, 0.08, 0.65, { y: -0.13, z: -1.15, color: STEEL }),
      ...pair((s) => P.box(0.03, 0.1, 0.65, { x: s * 0.13, y: -0.07, z: -1.15, color: STEEL })).flat(),
      tube(-0.45, 4.7, 0.12, 0.08), ...baffles(4.45, 0.08, 6, 0.95),
      P.box(0.04, 0.22, 0.04, { x: 0.2, y: 0.05, z: -0.82, rx: 0.5, color: STEEL }),
    ], p), at: [0, ty, tz], pitch: 0 },
    muzzle: muzzleAt(p, 4.75),
    recoil: 0.35,
  };
});

// ---------------------------------------------------------------- 100 mm KS-19: the heavy GM-2 platform, the wrap-round shield, rammer and fuze setter, the pepperbox brake

export const buildRfKS19 = vehicle(() => {
  const fy = 0.7, ped = [0.72, 0.55, 0.45], base = fy + 0.14 + ped[2] + 0.03, p = 0.5, ty = 1.0, tz = -0.2;
  return {
    hull: grime(merge([
      ...aaPlatform({ len: 5.8, w: 1.45, fy, wr: 0.6, ww: 0.34, wz: [-2.15, 2.15], track: 2.15, out: 3.5, legs: 3.6, ped, pad: 0.4, k: 1.35 }),
      // the power drive's generator box and the director's cable reel on the deck
      P.box(0.5, 0.4, 0.7, { x: 0, y: fy + 0.34, z: -1.3, color: DARK }), P.cyl(0.22, 0.22, 0.3, { y: fy + 0.38, z: 1.3, rz: X, color: DARK }, 14),
    ]), 1.0, 0.25),
    turret: { geo: grime(merge([
      P.cyl(0.85, 0.85, 0.1, { y: 0.05, ...B }, 22),
      ...pair((s) => stationHull2(s * 0.33, [[0.6, 0.08, 0.4], [0.05, 0.08, ty + 0.18], [-0.35, 0.08, ty + 0.12], [-0.85, 0.08, 0.35]])).flat(),
      // the tall wrap-round shield: a wide flat-topped front plate, its lower corners cut away, the barrel's slot; tall wings round to the seats
      plate([[-0.9, 0], [0.9, 0], [1.35, 0.5], [1.35, 1.85], [0.3, 1.85], [0.3, 0.8], [-0.3, 0.8], [-0.3, 1.85], [-1.35, 1.85], [-1.35, 0.5]], 0.035, { ...B, y: 0.1, z: 0.85, rx: -0.1 }),
      ...wings(1.35, [[0, 0.5], [1.35, 0.5], [1.35, 1.45], [0, 1.85]], 1.25, 0.035, 0.1, 0.85),
      ...pair((s) => bar([s * 0.36, 0.12, 0.4], [s * 0.75, 0.65, 0.82], 0.06, 0.06, S)).flat(),
      // the balancing cylinders, three seats, the handwheels, the director's receivers, the power-drive housings
      ...pair((s) => rod([s * 0.46, 0.12, 0.5], [s * 0.46, ty + 0.35, 0.55], 0.09, B, 12)).flat(),
      ...seat(-0.9, 0.72, -0.35, 0.55), ...seat(0.9, 0.72, -0.35, 0.55), ...seat(-0.62, 0.62, -0.7, 0.3),
      ...handwheel(-0.5, 0.72, -0.1, 0.15), ...handwheel(0.5, 0.68, -0.1, 0.15),
      P.box(0.26, 0.34, 0.3, { x: -0.56, y: ty + 0.08, z: 0.05, color: STEEL }), P.cyl(0.09, 0.09, 0.04, { x: -0.7, y: ty + 0.12, z: 0.05, rz: X, color: GLASS }, 10),
      ...pair((s) => [P.box(0.34, 0.4, 0.55, { x: s * 0.6, y: 0.3, z: 0.15, ...B }), P.cyl(0.12, 0.12, 0.2, { x: s * 0.6, y: 0.3, z: -0.22, rx: X, color: DARK }, 12)]).flat(),   // the power-drive motors
    ]), 0.8, 0, 0.3), at: [0, base, 0] },
    gun: { geo: elevated([
      trunnion(0.7),
      // the long cradle, the recuperator over and the recoil brake under the barrel, the breech
      P.box(0.4, 0.34, 2.6, { y: -0.03, z: 0.7, ...B }), tube(-0.4, 2.4, 0.09, 0.09, { y: 0.24, ...B }, 12), tube(-0.4, 2.2, 0.085, 0.085, { y: -0.26, ...B }, 12),
      P.box(0.4, 0.4, 0.55, { z: -0.7, color: STEEL }),
      // the loading tray with the rammer behind the breech, the rammer housing over the breech
      P.box(0.42, 0.1, 1.0, { y: -0.16, z: -1.35, color: STEEL }), ...pair((s) => P.box(0.04, 0.22, 1.0, { x: s * 0.22, y: -0.06, z: -1.35, color: STEEL })).flat(),
      P.box(0.44, 0.3, 1.5, { y: 0.36, z: -0.55, ...B }), P.box(0.3, 0.08, 1.3, { y: 0.55, z: -0.55, color: DARK }),
      // the fuze setter on the right of the breech: its housing, the drum the rounds lie in, the crank
      P.box(0.4, 0.5, 0.7, { x: 0.4, y: 0.02, z: -0.95, ...B }), P.cyl(0.17, 0.17, 0.62, { x: 0.42, y: 0.36, z: -0.95, rx: X, color: DARK }, 14),
      P.box(0.3, 0.05, 0.7, { x: 0.42, y: 0.52, z: -1.05, color: STEEL }), ...handwheel(0.62, 0.1, -0.85, 0.1),
      // the long L/56 barrel and the big multi-port brake
      tube(-0.5, 6.05, 0.15, 0.095), P.cyl(0.11, 0.11, 0.1, { z: 5.42, rx: X, color: STEEL }, 12),
      ...pepperbox(5.95, 0.27, 1.1, 5, 8),
    ], p), at: [0, ty, tz], pitch: 0 },
    muzzle: muzzleAt(p, 6.37),
    recoil: 0.4,
  };
});

// ================================================================ rockets: BM-8-36 on the ZIS-6

export const buildRfBM8 = vehicle(() => {
  const t = truckUnit({ length: 6.06, width: 2.235, color: BODY, dark: DARK, camo: 1, bonnet: 'round', body: 'none', r: 0.45, axles: [5.0, 1.62, 0.56] }), L = t.layout;
  const p = 0.62, len = 3.2, n = 18, sp = 0.105, py = 0.6, pz = -0.4;
  const rocket = (x, y, z) => [P.cyl(0.041, 0.041, 0.42, { x, y, z, rx: X, color: 0x4a4c40 }, 8), P.cone(0.041, 0.16, { x, y, z: z + 0.29, rx: X, color: 0x4a4c40 }, 8),
    P.box(0.16, 0.012, 0.1, { x, y, z: z - 0.2, color: STEEL }), P.box(0.012, 0.16, 0.1, { x, y, z: z - 0.2, color: STEEL })];
  const strut = (y0, z0, gy, gz, x) => { const y1 = py + gz * Math.sin(p) + gy * Math.cos(p), z1 = pz + gz * Math.cos(p) - gy * Math.sin(p); return bar([x, y0, z0], [x, y1, z1], 0.09, 0.09, S); };
  return {
    wheels: wheeled(L.axles, t.track, 0.45),
    hull: grime(merge([
      ...t.parts,
      // the armoured shutters let down over the windscreen, the launcher's subframe on the rails, the rear jacks let down
      P.box(L.hw * 1.6, 0.42, 0.03, { y: L.cabTop - 0.33, z: L.cabFront + 0.03, rx: 0.12, ...B }),
      ...pair((s) => P.box(0.04, 0.3, 0.04, { x: s * L.hw * 0.75, y: L.cabTop - 0.12, z: L.cabFront + 0.01, color: STEEL })).flat(),
      P.box(1.4, 0.2, L.bodyFront - L.rear, { y: L.deck + 0.05, z: (L.bodyFront + L.rear) / 2, color: DARK }),
      ...pair((s) => [P.box(0.12, L.deck - 0.05, 0.12, { x: s * 0.85, y: (L.deck - 0.05) / 2 + 0.03, z: L.rear + 0.2, color: STEEL }), P.box(0.3, 0.04, 0.3, { x: s * 0.85, y: 0.02, z: L.rear + 0.2, color: STEEL })]).flat(),
      // the ready boxes behind the cab
      ...pair((s) => P.box(0.4, 0.3, 0.5, { x: s * 0.55, y: L.deck + 0.3, z: L.bodyFront - 0.35, color: AMMO })).flat(),
    ]), 1.0, 0.4),
    turret: { geo: grime(merge([
      P.box(1.6, 0.16, 1.4, { y: 0.08, color: DARK }),
      ...pair((s) => P.box(0.12, 0.55, 0.45, { x: s * 0.9, y: 0.42, z: -0.4, color: STEEL })).flat(),             // the trunnion brackets
      ...pair((s) => strut(0.15, 0.55, -0.18, 1.6, s * 0.6)).flat(),                                              // the elevating struts
      P.box(0.05, 0.35, 0.05, { x: -0.8, y: 0.3, z: 0.4, color: STEEL }), P.box(0.14, 0.1, 0.18, { x: -0.8, y: 0.5, z: 0.4, color: STEEL }), // the sight post
    ]), 0.8, 0, 0.3), at: [0, L.deck + 0.16, L.rear + 1.05] },
    gun: { geo: elevated([
      trunnion(1.86),
      // eighteen I-section rails in one plane, the side girders, the cross members of the truss under them
      ...Array.from({ length: n }, (_, k) => { const x = (k - (n - 1) / 2) * sp; return [P.box(0.02, 0.09, len, { x, z: len / 2, color: STEEL }),
        P.box(0.055, 0.015, len, { x, y: 0.045, z: len / 2, color: STEEL }), P.box(0.055, 0.015, len, { x, y: -0.045, z: len / 2, color: STEEL })]; }).flat(),
      ...pair((s) => P.box(0.07, 0.28, len, { x: s * ((n * sp) / 2 + 0.04), y: -0.12, z: len / 2, ...B })).flat(),
      ...[0.12, len / 2, len - 0.12].map((z) => P.box(n * sp + 0.15, 0.06, 0.06, { y: -0.1, z, color: STEEL })),
      ...[0.8, len - 0.8].map((z) => P.box(n * sp + 0.15, 0.05, 0.05, { y: -0.24, z, color: STEEL })),
      // the thirty-six 82 mm M-8s: one riding on top of each rail, one hanging under it
      ...Array.from({ length: n }, (_, k) => { const x = (k - (n - 1) / 2) * sp; return [...rocket(x, 0.095, 2.2), ...rocket(x, -0.095, 2.2)]; }).flat(),
    ], p), at: [0, py, pz], pitch: 0 },
    muzzle: muzzleAt(p, len),
    recoil: 0.0,
  };
});
