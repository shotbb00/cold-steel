// State of War: 1942's Pan-Asian (Imperial Japanese Army and Navy) guns at full detail, each from its real
// dimensions and shapes (z forward, y up, +x the right side, the ground at y = 0): the anti-tank guns, the field
// gun and the howitzers on their split trails, the light flak (the Army's Type 98 on its tripod, the Navy's triple
// 25 mm), the heavy flak each on its own mount, the rocket launchers. Every gun stands deployed, its barrel laid at
// a natural elevation in the geometry. No national markings.
import * as THREE from 'three';
import { P, part, merge, pair, grime } from '../units/geometry.js';
import { meshAdder, sideProfile } from './vehicleCommon.js';
import { vehicle, wheeled } from './support.js';
import { truckUnit } from './truck.js';
import { STEEL, DARK, GLASS, WOOD, RUBBER, C } from './sow42Detail.js';

const BODY = 0x6a6a4a;
const AMMO = 0x35372f;     // shells and rockets: dark olive steel (dark and grey: keeps its own colour)
const BRASS = 0x8a7a48;    // cartridge cases
const CONCRETE = 0x8c8a80;  // (as 'deck': keeps its own colour, not the camouflage)
const PI = Math.PI;
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const camo = (color) => (color === BODY ? C : {});
const B = (o = {}) => ({ color: BODY, ...C, ...o });

// ---------------------------------------------------------------- helpers

/** A geometry built along z, set between points a and b ([x, y, z]). */
const orient = (g, a, b, color) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz))); g.rotateY(Math.atan2(dx, dz));
  return part(g, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, color, ...camo(color) });
};
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
/** A box girder w wide and h deep from a to b. */
const beam = (a, b, w, h, color = BODY) => orient(new THREE.BoxGeometry(w, h, dist(a, b)), a, b, color);
/** A round bar from a (radius r) to b (radius r2). */
const rod = (a, b, r, color = STEEL, n = 8, r2 = r) => orient(new THREE.CylinderGeometry(r2, r, dist(a, b), n).rotateX(PI / 2), a, b, color);
/** Along the bore (gun frame): a cylinder from z0 (radius r) to z1 (radius r2), its axis at (x, y). */
const bore = (r, z0, z1, y = 0, x = 0, color = BODY, r2 = r, n = 14) => P.cyl(r2, r, z1 - z0, { x, y, z: (z0 + z1) / 2, rx: PI / 2, color, ...camo(color) }, n);
/** The gun (parts in its own frame: the trunnions at the origin, the bore along +z) laid at elevation e, turned ry, at `at`. */
const aim = (parts, e, at, ry = 0) => merge(parts).rotateX(-e).rotateY(ry).translate(...at);
/** Where a point (x, y, z) of the gun frame lands in the world. */
const W = (e, at, ry = 0) => (x, y, z) => {
  const v = new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(1, 0, 0), -e).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
  return [v.x + at[0], v.y + at[1], v.z + at[2]];
};
/** A side plate from its outline [[z, y], …] t thick at x. */
const cheek = (x, pts, t = 0.04, color = BODY) => sideProfile(pts, t, { x, color, ...camo(color) }, 0.006);
/** A handwheel of radius r facing along x (its axis), with its spokes and crank handle. */
const handwheel = (x, y, z, r = 0.12) => [
  P.torus(r, 0.014, { x, y, z, ry: PI / 2, color: STEEL }, 14),
  P.box(0.02, r * 2, 0.02, { x, y, z, color: STEEL }), P.box(0.02, 0.02, r * 2, { x, y, z, color: STEEL }),
  P.cyl(0.012, 0.012, 0.08, { x: x + Math.sign(x || 1) * 0.04, y: y + r, z, rz: PI / 2, color: STEEL }, 5),
];
/** A handwheel facing along z (gun frame: on the cradle's side, turning across). */
const handwheelZ = (x, y, z, r = 0.1) => [
  P.torus(r, 0.013, { x, y, z, color: STEEL }, 14),
  P.box(r * 2, 0.02, 0.02, { x, y, z, color: STEEL }), P.box(0.02, r * 2, 0.02, { x, y, z, color: STEEL }),
];
/** A wheel at (x, y, z), axis along x: 'spoke' (wooden spokes in a steel tyre), 'disc' (pressed steel, a solid
 * rubber tyre, its bolts) or 'pneu' (a fat pneumatic tyre on a steel disc). */
const wheel = (x, y, r, w, kind = 'disc', z = 0) => {
  const s = Math.sign(x) || 1;
  if (kind === 'spoke') return [
    P.torus(r - 0.045, 0.045, { x, y, z, ry: PI / 2, sz: w / 0.09, color: STEEL }, 28),                       // the steel tyre
    P.torus(r - 0.1, 0.035, { x, y, z, ry: PI / 2, sz: (w * 0.8) / 0.07, color: WOOD }, 24),                   // the felloe
    ...Array.from({ length: 7 }, (_, k) => P.box(w * 0.45, (r - 0.08) * 2, 0.05, { x, y, z, rx: (k * PI) / 7, color: WOOD })),
    P.cyl(r * 0.2, r * 0.22, w + 0.1, { x, y, z, rz: PI / 2, color: STEEL }, 12),                              // the hub
    P.cyl(r * 0.1, r * 0.12, w + 0.2, { x: x + s * 0.05, y, z, rz: PI / 2, color: DARK }, 8),                  // the hub cap
  ];
  if (kind === 'pneu') return [
    P.torus(r - w / 2, w / 2, { x, y, z, ry: PI / 2, color: RUBBER, surf: 'rubber' }, 24),
    P.cyl(r - w * 0.65, r - w * 0.65, w * 0.7, { x, y, z, rz: PI / 2, color: DARK }, 20),
    P.cyl(r * 0.25, r * 0.28, w * 0.9, { x: x + s * 0.02, y, z, rz: PI / 2, color: STEEL }, 10),
    ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * PI * 2; return P.cyl(0.018, 0.018, w * 0.8, { x: x + s * 0.02, y: y + Math.cos(a) * r * 0.36, z: z + Math.sin(a) * r * 0.36, rz: PI / 2, color: STEEL }, 6); }),
  ];
  return [
    P.cyl(r, r, w, { x, y, z, rz: PI / 2, color: RUBBER, surf: 'rubber' }, 24),
    P.cyl(r * 0.84, r * 0.84, w + 0.02, { x, y, z, rz: PI / 2, color: DARK }, 22),
    P.cyl(r * 0.5, r * 0.62, w + 0.06, { x, y, z, rz: PI / 2, color: STEEL }, 16),                            // the dished centre
    P.cyl(r * 0.16, r * 0.2, w + 0.16, { x, y, z, rz: PI / 2, color: DARK }, 10),
    ...Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * PI * 2; return P.cyl(0.02, 0.02, w + 0.1, { x, y: y + Math.cos(a) * r * 0.36, z: z + Math.sin(a) * r * 0.36, rz: PI / 2, color: STEEL }, 6); }),
    ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * PI * 2 + 0.3; return P.cyl(r * 0.09, r * 0.09, w + 0.04, { x, y: y + Math.cos(a) * r * 0.7, z: z + Math.sin(a) * r * 0.7, rz: PI / 2, color: 0x1a1a18 }, 8); }), // the lightening holes
  ];
};
/** One leg of a split trail from the hinge `root` ([x, y, z]) back `len` along the ground, splayed `spread`
 * (s the side): the girder deeper at the root, the spade, its ribs, the handspike socket and lifting handle. */
const trailLeg = (s, root, len, spread, { w = 0.14, h0 = 0.2, h1 = 0.12, endY = 0.12, spade = [0.4, 0.32], tube = false, eye = false } = {}) => {
  const dx = s * Math.sin(spread), dz = -Math.cos(spread);
  const at = (t, y) => [root[0] + dx * len * t, y, root[2] + dz * len * t];
  const mid = at(0.45, root[1] + (endY - root[1]) * 0.45), end = at(1, endY), ry = -s * spread;
  const px = Math.cos(spread), pz = s * Math.sin(spread);        // across the trail
  const parts = tube
    ? [rod(root, end, w / 2, BODY, 10, w * 0.4)]
    : [beam(root, mid, w, h0), beam([mid[0] - dx * 0.05, mid[1], mid[2] - dz * 0.05], end, w * 0.9, h1)];
  const hp = at(0.9, endY + (root[1] - endY) * 0.1 + 0.02);
  parts.push(
    P.box(spade[0], spade[1], 0.04, { x: end[0], y: spade[1] / 2, z: end[2], ry, color: STEEL }),               // the spade
    ...[-1, 1].map((j) => P.box(0.03, spade[1] * 0.8, 0.18, { x: end[0] + j * px * spade[0] * 0.3 - dx * 0.08, y: spade[1] * 0.4, z: end[2] + j * pz * spade[0] * 0.3 - dz * 0.08, ry, color: STEEL })),
    P.box(w * 1.4, 0.08, 0.1, { x: hp[0], y: hp[1] + h1 * 0.4, z: hp[2], ry, color: STEEL }),                    // the handspike socket
    rod([hp[0] - px * w, hp[1] + 0.02, hp[2] - pz * w], [hp[0] + px * w, hp[1] + 0.02, hp[2] + pz * w], 0.018),   // the lifting handle
  );
  if (eye) parts.push(P.torus(0.07, 0.02, { x: end[0] - dx * 0.12, y: end[1] + h1 * 0.3, z: end[2] - dz * 0.12, color: STEEL }, 10)); // the towing eye
  return parts;
};
/** A toothed elevating arc (gun frame): teeth of radius R round the trunnions from angle a0 to a1 (0: straight down, + towards the breech). */
const arc = (R, a0, a1, x = 0, n = 10, t = 0.05) => Array.from({ length: n }, (_, k) => {
  const a = a0 + ((a1 - a0) * k) / (n - 1);
  return P.box(t, 0.07, 0.09, { x, y: -Math.cos(a) * R, z: -Math.sin(a) * R, rx: a, color: STEEL });
}).concat(P.box(t * 0.8, 0.05, 0.06, { x, y: 0, z: 0, color: STEEL }));
/** A shell standing on its base (r, length l): the case and the nose. */
const shell = (x, z, r, l, color = AMMO, y = 0) => [P.cyl(r, r, l * 0.62, { x, y: y + l * 0.31, z, color }, 10), P.cone(r, l * 0.38, { x, y: y + l * 0.62 + l * 0.19, z, color }, 10),
  P.cyl(r * 1.04, r * 1.04, 0.03, { x, y: y + l * 0.2, z, color: 0x6a4a30 }, 10)];
/** A layer's seat: the pan and a short back, at (x, y, z). */
const seat = (x, y, z, ry = 0) => [P.box(0.26, 0.05, 0.24, { x, y, z, ry, color: DARK }), P.box(0.24, 0.18, 0.04, { x: x - Math.sin(ry) * 0.12, y: y + 0.1, z: z - Math.cos(ry) * 0.12, ry, color: DARK })];
/** The static model of a gun: one mesh. */
const statics = (key, make, clean = 1, dirty = 0.15) => (mats) => {
  const root = new THREE.Group();
  meshAdder(root)(once(key, () => grime(merge(make()), clean, dirty, 0.8)), mats.body);
  return { root };
};

// ================================================================ anti-tank guns

// ---------------------------------------------------------------- Type 94 37 mm: the low little gun, tubular trails,
// pressed-steel wheels, a thin shield with its folding apron, the plain slim barrel

export const buildSlT94At = statics('t94at', () => {
  const e = 0.05, ty = 0.66, tz = 0.06, r = 0.34, hx = 0.52;
  return [
    ...pair((s) => wheel(s * hx, r, r, 0.09, 'disc')).flat(),
    P.box(hx * 2, 0.07, 0.08, { y: r, color: STEEL }),                                                        // the axle
    P.box(0.38, 0.15, 0.36, B({ y: r + 0.06, z: -0.06 })),                                                    // the lower carriage
    P.cyl(0.1, 0.12, 0.12, { y: r + 0.18, z: 0.0, color: DARK }, 12),                                         // the pivot
    P.box(0.28, 0.04, 0.42, B({ y: 0.58, z: 0.02 })),                                                         // the top carriage
    ...pair((s) => cheek(s * 0.1, [[-0.18, 0.56], [0.22, 0.56], [0.16, 0.72], [-0.05, 0.74]], 0.03)),
    P.cyl(0.03, 0.03, 0.26, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 8),
    ...pair((s) => trailLeg(s, [s * 0.12, r + 0.05, -0.18], 1.5, 0.33, { w: 0.08, tube: true, endY: 0.08, spade: [0.24, 0.2], eye: s > 0 })).flat(),
    // the shield: the plate leaning back, the top edge turned back, the folding apron under it, the brackets
    P.box(0.92, 0.6, 0.025, B({ y: 0.62, z: 0.24, rx: -0.12 })),
    P.box(0.92, 0.025, 0.08, B({ y: 0.92, z: 0.2 })),
    P.box(0.78, 0.22, 0.025, B({ y: 0.25, z: 0.28, rx: 0.12 })),
    P.box(0.62, 0.05, 0.2, B({ y: 0.5, z: 0.16 })),
    P.box(0.1, 0.07, 0.04, { x: -0.18, y: 0.76, z: 0.23, color: GLASS }),                                     // the sight port
    P.box(0.07, 0.07, 0.04, { x: 0.32, y: 0.55, z: 0.26, color: STEEL }),
    ...handwheel(-0.13, 0.62, -0.12, 0.08), ...handwheel(0.13, 0.6, -0.14, 0.07),
    aim([
      P.box(0.1, 0.09, 0.9, B({ y: -0.06, z: 0.15 })),                                                        // the cradle
      bore(0.033, -0.22, 0.66, -0.12, 0, STEEL),                                                               // the recoil buffer under it
      bore(0.05, -0.22, 0.36, 0, 0, BODY, 0.045), bore(0.032, 0.3, 1.48, 0, 0, BODY, 0.026), bore(0.031, 1.42, 1.5, 0, 0, STEEL),
      P.box(0.13, 0.13, 0.22, { z: -0.32, color: DARK }), P.box(0.03, 0.03, 0.14, { x: 0.08, y: 0.02, z: -0.4, color: STEEL }), // the breech, its lever
      P.box(0.03, 0.15, 0.03, { x: -0.07, y: -0.1, z: -0.36, color: STEEL }),                                  // the firing grip
      bore(0.022, -0.16, 0.14, 0.08, -0.08, STEEL), P.box(0.06, 0.05, 0.06, { x: -0.06, y: 0.04, z: 0, color: STEEL }), // the sight
    ], e, [0, ty, tz]),
  ];
}, 0.7, 0.05);

// ---------------------------------------------------------------- Type 1 47 mm: longer and heavier, for motor towing:
// pneumatic tyres on steel discs, box trails, a wider shield in two plates with the sloped top

export const buildSlT1At = statics('t1at', () => {
  const e = 0.05, ty = 0.76, tz = 0.05, r = 0.4, hx = 0.64;
  return [
    ...pair((s) => wheel(s * hx, r, r, 0.17, 'pneu')).flat(),
    P.box(hx * 2, 0.08, 0.09, { y: r, color: STEEL }),
    ...pair((s) => P.box(0.16, 0.16, 0.36, { x: s * (hx - 0.2), y: r - 0.02, color: DARK })).flat(),          // the springs
    P.box(0.5, 0.18, 0.42, B({ y: r + 0.06, z: -0.06 })),
    P.cyl(0.13, 0.15, 0.12, { y: r + 0.2, color: DARK }, 12),
    P.box(0.36, 0.05, 0.6, B({ y: 0.64, z: 0.0 })),
    ...pair((s) => cheek(s * 0.13, [[-0.26, 0.62], [0.3, 0.62], [0.22, 0.82], [-0.08, 0.86]], 0.035)),
    P.cyl(0.035, 0.035, 0.32, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 8),
    ...pair((s) => trailLeg(s, [s * 0.18, r + 0.04, -0.2], 2.05, 0.38, { w: 0.1, h0: 0.17, h1: 0.11, endY: 0.1, spade: [0.32, 0.28], eye: s > 0 })).flat(),
    // the shield: two plates meeting in a shallow vee, the sloped top plate, the apron, the brackets
    ...pair((s) => P.box(0.68, 0.66, 0.03, B({ x: s * 0.32, y: 0.7, z: 0.3, rx: -0.1, ry: -s * 0.12 }))).flat(),
    P.box(1.22, 0.2, 0.03, B({ y: 1.07, z: 0.22, rx: -0.75 })),
    P.box(1.0, 0.26, 0.03, B({ y: 0.3, z: 0.36, rx: 0.12 })),
    P.box(0.8, 0.06, 0.3, B({ y: 0.6, z: 0.18 })),
    P.box(0.11, 0.08, 0.05, { x: -0.22, y: 0.86, z: 0.29, color: GLASS }),
    ...handwheel(-0.16, 0.7, -0.16, 0.1), ...handwheel(0.16, 0.68, -0.18, 0.09),
    ...seat(-0.3, 0.62, -0.38), P.box(0.04, 0.12, 0.04, { x: -0.3, y: 0.56, z: -0.36, color: STEEL }),
    P.box(0.08, 0.1, 0.25, { x: -0.3, y: 0.5, z: -0.3, color: STEEL }),
    aim([
      P.box(0.13, 0.11, 1.2, B({ y: -0.08, z: 0.28 })),
      bore(0.045, -0.26, 0.95, -0.16, 0, STEEL), bore(0.035, -0.1, 0.8, -0.1, 0.07, STEEL),
      bore(0.062, -0.24, 0.55, 0, 0, BODY, 0.055), bore(0.042, 0.5, 2.22, 0, 0, BODY, 0.034), bore(0.04, 2.14, 2.24, 0, 0, STEEL),
      P.box(0.17, 0.17, 0.26, { z: -0.36, color: DARK }), P.box(0.03, 0.03, 0.16, { x: 0.1, y: 0.03, z: -0.44, color: STEEL }),
      P.box(0.03, 0.16, 0.03, { x: -0.09, y: -0.11, z: -0.4, color: STEEL }),
      bore(0.025, -0.2, 0.18, 0.1, -0.1, STEEL), P.box(0.07, 0.06, 0.08, { x: -0.07, y: 0.05, z: 0, color: STEEL }),
    ], e, [0, ty, tz]),
  ];
}, 0.8, 0.05);

// ---------------------------------------------------------------- Type 90 75 mm field gun: the Schneider double-baffle
// muzzle brake, the long recoil cylinder under the barrel, the tall shield with its folding top, long split trails

export const buildSlT90 = statics('t90', () => {
  const e = 0.12, ty = 1.0, tz = 0.0, r = 0.5, hx = 0.8;
  const brake = (z) => [P.box(0.3, 0.22, 0.05, { z, color: STEEL })];
  return [
    ...pair((s) => wheel(s * hx, r, r, 0.2, 'pneu')).flat(),
    P.box(hx * 2, 0.1, 0.11, { y: r, color: STEEL }),
    ...pair((s) => P.box(0.18, 0.2, 0.44, { x: s * (hx - 0.26), y: r - 0.03, color: DARK })).flat(),
    P.box(0.72, 0.24, 0.52, B({ y: r + 0.08, z: -0.08 })),
    P.cyl(0.17, 0.2, 0.14, { y: r + 0.26, color: DARK }, 14),
    P.box(0.56, 0.06, 0.9, B({ y: 0.76, z: -0.02 })),
    ...pair((s) => cheek(s * 0.2, [[-0.45, 0.74], [0.42, 0.74], [0.3, 1.02], [0.05, 1.12], [-0.2, 1.06]], 0.04)),
    P.cyl(0.05, 0.05, 0.5, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 10),
    ...pair((s) => trailLeg(s, [s * 0.26, r + 0.05, -0.28], 2.95, 0.4, { w: 0.15, h0: 0.24, h1: 0.14, endY: 0.13, spade: [0.5, 0.36], eye: s > 0 })).flat(),
    // the shield: two halves in a shallow vee, the folding top leaned back, the apron between the wheels
    ...pair((s) => P.box(0.8, 0.8, 0.035, B({ x: s * 0.38, y: 0.95, z: 0.4, rx: -0.08, ry: -s * 0.1 }))).flat(),
    P.box(1.5, 0.32, 0.035, B({ y: 1.48, z: 0.34, rx: -0.32 })),
    P.box(1.24, 0.34, 0.035, B({ y: 0.42, z: 0.44, rx: 0.1 })),
    P.box(1.0, 0.07, 0.4, B({ y: 0.78, z: 0.22 })),
    P.box(0.14, 0.1, 0.06, { x: -0.3, y: 1.12, z: 0.39, color: GLASS }),
    ...pair((s) => [...seat(s * 0.55, 0.88, -0.25), P.box(0.05, 0.3, 0.05, { x: s * 0.55, y: 0.7, z: -0.25, color: STEEL })]).flat(),
    ...handwheel(-0.24, 0.92, -0.32, 0.12), ...handwheel(0.24, 0.86, -0.36, 0.11),
    P.box(0.3, 0.06, 0.06, { x: -0.24, y: 0.88, z: -0.26, color: STEEL }), P.box(0.3, 0.06, 0.06, { x: 0.24, y: 0.84, z: -0.3, color: STEEL }),
    aim([
      P.box(0.22, 0.16, 1.6, B({ y: -0.14, z: 0.3 })),                                                       // the cradle
      bore(0.085, -0.42, 1.5, -0.27, 0, STEEL), bore(0.09, 1.42, 1.5, -0.27, 0, DARK),                        // the recoil cylinder
      bore(0.05, -0.3, 1.1, -0.2, 0.12, STEEL),
      bore(0.09, -0.45, 0.3, 0, 0, BODY, 0.08), bore(0.068, 0.25, 2.3, 0, 0, BODY, 0.058),
      // the double-baffle brake: three plates on a core, the top and bottom straps
      bore(0.07, 2.25, 2.66, 0, 0, STEEL), ...brake(2.34), ...brake(2.48), ...brake(2.62),
      P.box(0.3, 0.03, 0.34, { y: 0.1, z: 2.48, color: STEEL }), P.box(0.3, 0.03, 0.34, { y: -0.1, z: 2.48, color: STEEL }),
      P.box(0.25, 0.25, 0.36, { z: -0.6, color: DARK }), P.box(0.04, 0.04, 0.22, { x: 0.15, y: 0.06, z: -0.72, color: STEEL }),
      ...arc(0.42, 0.05, 0.75, -0.13, 9),                                                                     // the elevating arc
      P.box(0.12, 0.1, 0.14, { x: -0.16, y: 0.1, z: -0.12, color: STEEL }), P.cyl(0.04, 0.035, 0.16, { x: -0.16, y: 0.22, z: -0.12, color: STEEL }, 8),
      P.box(0.08, 0.08, 0.12, { x: -0.16, y: 0.32, z: -0.12, color: STEEL }),                                // the panoramic sight
    ], e, [0, ty, tz]),
  ];
}, 1.0, 0.1);

// ================================================================ air defence

// ---------------------------------------------------------------- Type 98 20 mm: the Army's machine cannon off its
// wheels on its tripod: three splayed legs with their feet, the pedestal, the gunner's seat behind, the top magazine

/** The Type 98's mount from the hub up (the hub's foot at y = 0.31): pedestal, carriage, the gunner's seat, the gun. */
const t98Mount = () => {
  const e = 0.6, ty = 1.1, tz = 0.02;
  return [
    P.cyl(0.18, 0.2, 0.22, { y: 0.42, color: DARK }, 12),                                                      // the hub
    P.cyl(0.11, 0.15, 0.46, { y: 0.74, color: BODY, ...C }, 12),                                               // the pedestal
    P.cyl(0.22, 0.22, 0.06, { y: 0.98, color: DARK }, 16),                                                      // the traverse ring
    P.box(0.42, 0.05, 0.42, B({ y: 1.02, z: 0.0 })),
    ...pair((s) => cheek(s * 0.16, [[-0.18, 1.0], [0.2, 1.0], [0.1, 1.18], [-0.08, 1.18]], 0.03)),
    P.cyl(0.025, 0.025, 0.36, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 8),
    // the gunner's seat on its arm behind, the foot rests, the elevating handwheel
    beam([0, 1.02, -0.15], [0, 0.78, -0.62], 0.06, 0.06, STEEL), ...seat(0, 0.8, -0.66),
    ...pair((s) => beam([0, 0.9, -0.4], [s * 0.25, 0.55, -0.35], 0.04, 0.04, STEEL)).flat(),
    ...handwheel(0.2, 1.06, -0.12, 0.09),
    aim([
      P.box(0.14, 0.18, 0.62, { z: -0.04, color: STEEL }),                                                     // the receiver
      bore(0.042, 0.25, 0.58, 0, 0, STEEL), bore(0.024, 0.55, 1.5, 0, 0, STEEL, 0.022),
      bore(0.035, 1.46, 1.62, 0, 0, STEEL, 0.045),                                                              // the flash hider
      P.box(0.06, 0.24, 0.16, { y: 0.2, z: -0.05, color: AMMO }),                                               // the 20-round magazine on top
      P.box(0.04, 0.16, 0.05, { y: -0.16, z: -0.25, color: STEEL }), P.box(0.06, 0.05, 0.22, { y: -0.08, z: -0.38, color: DARK }), // grip, shoulder piece
      P.box(0.02, 0.18, 0.02, { y: 0.17, z: 0.3, color: STEEL }), P.torus(0.11, 0.008, { y: 0.32, z: 0.3, color: STEEL }, 16),   // the ring sight
      P.box(0.02, 0.22, 0.02, { y: 0.17, z: 0.3, rz: PI / 2, color: STEEL }),
      P.box(0.02, 0.1, 0.02, { y: 0.12, z: -0.3, color: STEEL }),
    ], e, [0, ty, tz]),
  ];
};
export const buildSlT98Aa = statics('t98aa', () => {
  const legs = [0, 2.2, -2.2].map((a) => [Math.sin(a) * 1.25, 0.05, Math.cos(a) * 1.25]);
  return [
    ...legs.flatMap((f) => [beam([0, 0.44, 0], f, 0.08, 0.1, BODY), P.cyl(0.11, 0.13, 0.05, { x: f[0], y: 0.025, z: f[2], color: STEEL }, 10),
      P.cyl(0.025, 0.025, 0.22, { x: f[0], y: 0.13, z: f[2], color: STEEL }, 6), P.box(0.06, 0.04, 0.12, { x: f[0], y: 0.24, z: f[2], color: STEEL })]),
    ...t98Mount(),
    P.box(0.3, 0.22, 0.2, { x: 0.85, y: 0.11, z: -0.65, color: AMMO }), P.box(0.06, 0.03, 0.2, { x: 0.85, y: 0.235, z: -0.65, color: STEEL }), // a magazine box
  ];
}, 1.0, 0.05);

// ---------------------------------------------------------------- Type 96 25 mm: the Navy's triple mount ashore: the
// pedestal on its concrete pad, the carriage with the trainer's and layer's seats and handwheels either side, three
// Hotchkiss barrels with their conical flash hiders, the 15-round magazines standing on top, the big ring sight

export const buildSlT96Aa = statics('t96aa', () => {
  const e = 0.7, ty = 1.48, tz = 0.05, at = [0, ty, tz];
  const xs = [-0.26, 0, 0.26];
  return [
    P.cyl(1.4, 1.5, 0.2, { y: 0.1, color: CONCRETE, surf: 'deck' }, 20),
    P.cyl(0.5, 0.52, 0.08, { y: 0.24, color: DARK }, 18),
    ...Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * PI * 2; return P.cyl(0.03, 0.03, 0.06, { x: Math.sin(a) * 0.44, y: 0.29, z: Math.cos(a) * 0.44, color: STEEL }, 6); }),
    P.cyl(0.28, 0.36, 0.7, { y: 0.62, color: BODY, ...C }, 16),                                               // the pedestal
    P.cyl(0.44, 0.44, 0.1, { y: 1.0, color: DARK }, 20),                                                       // the training ring
    P.box(1.5, 0.06, 0.62, B({ y: 1.08, z: -0.05 })),                                                          // the carriage platform
    ...pair((s) => cheek(s * 0.46, [[-0.28, 1.06], [0.3, 1.06], [0.22, 1.56], [-0.18, 1.56]], 0.05)),
    P.cyl(0.05, 0.05, 1.0, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 10),
    // the trainer (left) and the layer (right): seat, back, shoulder rest, the handwheels on their columns
    ...pair((s) => [
      ...seat(s * 0.62, 1.16, -0.22), P.box(0.05, 0.24, 0.24, { x: s * 0.66, y: 1.42, z: -0.3, color: DARK }),
      P.box(0.06, 0.34, 0.06, { x: s * 0.62, y: 1.27, z: 0.18, color: STEEL }), ...handwheel(s * 0.62, 1.44, 0.18, 0.13),
      P.box(0.16, 0.04, 0.3, { x: s * 0.62, y: 1.11, z: 0.12, color: DARK }),
    ]).flat(),
    P.box(0.4, 0.3, 0.3, { x: 1.0, y: 0.33, z: -0.74, color: AMMO }), P.box(0.4, 0.3, 0.3, { x: 1.0, y: 0.33, z: -0.45, color: AMMO }), // ready magazine boxes
    aim([
      P.box(0.86, 0.2, 0.52, B({ y: -0.04, z: 0.0 })),                                                         // the cradle block
      ...xs.flatMap((x) => [
        P.box(0.12, 0.18, 0.75, { x, y: 0.05, z: -0.2, color: STEEL }),                                         // the receivers
        bore(0.04, 0.17, 0.48, 0.04, x, STEEL), bore(0.024, 0.45, 1.6, 0.04, x, STEEL, 0.022),
        bore(0.028, 1.55, 1.8, 0.04, x, STEEL, 0.062, 12),                                                      // the conical flash hiders
        P.box(0.05, 0.26, 0.17, { x, y: 0.26, z: -0.1, color: AMMO }),                                         // the magazines
      ]),
      P.box(0.8, 0.04, 0.06, { y: 0.06, z: 0.42, color: STEEL }),                                              // the barrel clamp
      P.box(0.04, 0.3, 0.04, { x: -0.5, y: 0.12, z: 0.0, color: STEEL }), P.box(0.14, 0.04, 0.04, { x: -0.45, y: 0.0, z: 0.0, color: STEEL }),
      P.torus(0.22, 0.01, { x: -0.5, y: 0.3, z: 0.05, color: STEEL }, 20), P.box(0.44, 0.015, 0.015, { x: -0.5, y: 0.3, z: 0.05, color: STEEL }),
      P.box(0.015, 0.44, 0.015, { x: -0.5, y: 0.3, z: 0.05, color: STEEL }),                                  // the ring sight
      P.box(0.86, 0.06, 0.08, { y: -0.08, z: -0.55, color: STEEL }),                                           // the firing bar
    ], e, at),
  ];
}, 1.3, 0.1);

// ---------------------------------------------------------------- Type 88 75 mm: the five-legged platform (its legs
// out to the levelling jacks), the tall pedestal, the open carriage, the recuperator over the long barrel

export const buildSlT88 = statics('t88', () => {
  const e = 0.9, ty = 1.85, tz = 0.05, at = [0, ty, tz], w = W(e, at);
  const feet = Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * PI * 2 + PI / 5; return [Math.sin(a) * 2.25, Math.cos(a) * 2.25]; });
  return [
    P.cyl(0.55, 0.62, 0.36, { y: 0.4, color: BODY, ...C }, 5),                                                 // the five-sided base
    ...feet.flatMap(([x, z]) => [beam([0, 0.42, 0], [x, 0.16, z], 0.16, 0.2, BODY), P.cyl(0.04, 0.04, 0.36, { x, y: 0.2, z, color: STEEL }, 8),
      P.cyl(0.18, 0.2, 0.06, { x, y: 0.03, z, color: STEEL }, 10), P.box(0.1, 0.05, 0.2, { x, y: 0.36, z, ry: Math.atan2(x, z), color: STEEL })]),
    P.cyl(0.3, 0.42, 0.8, { y: 0.98, color: BODY, ...C }, 16),                                                 // the pedestal
    P.cyl(0.52, 0.52, 0.08, { y: 1.42, color: DARK }, 20),
    P.box(1.1, 0.07, 1.0, B({ y: 1.49, z: -0.1 })),
    ...pair((s) => cheek(s * 0.26, [[-0.5, 1.46], [0.45, 1.46], [0.32, 1.85], [0.05, 2.0], [-0.25, 1.9]], 0.05)),
    P.cyl(0.07, 0.07, 0.66, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 10),
    // the equilibrators from the carriage up to the cradle's lug
    ...pair((s) => rod([s * 0.38, 1.52, 0.42], w(s * 0.38, -0.22, 0.6), 0.06, STEEL, 10)).flat(),
    // the layer (left) and trainer (right) with their handwheels, the fuze setter at the back
    ...pair((s) => [...seat(s * 0.7, 1.55, -0.4), P.box(0.3, 0.06, 0.08, { x: s * 0.62, y: 1.51, z: -0.4, color: STEEL }), ...handwheel(s * 0.36, 1.66, -0.2, 0.12)]).flat(),
    P.box(0.3, 0.42, 0.3, { x: 0.3, y: 1.73, z: -0.55, color: DARK }), P.box(0.2, 0.06, 0.2, { x: 0.3, y: 1.97, z: -0.55, color: STEEL }),
    aim([
      P.box(0.24, 0.22, 2.0, { y: -0.18, z: 0.2, color: STEEL }),                                              // the slide
      bore(0.075, -0.65, 1.3, 0.2, 0, STEEL), bore(0.082, 1.24, 1.32, 0.2, 0, DARK),                          // the recuperator over the barrel
      bore(0.065, -0.7, 0.9, -0.34, 0, STEEL),
      bore(0.1, -0.68, 0.4, 0, 0, BODY, 0.09), bore(0.078, 0.35, 2.62, 0, 0, BODY, 0.064), bore(0.07, 2.55, 2.64, 0, 0, STEEL),
      P.box(0.28, 0.28, 0.38, { z: -0.86, color: DARK }), P.box(0.04, 0.04, 0.22, { x: 0.16, y: 0.08, z: -0.98, color: STEEL }),
      P.box(0.85, 0.1, 0.12, { y: -0.22, z: 0.6, color: STEEL }),                                              // the equilibrators' lug
      P.box(0.24, 0.05, 0.5, { y: -0.12, z: -1.25, color: STEEL }),                                            // the loading tray
      bore(0.035, -0.4, 0.05, 0.2, -0.25, STEEL), P.box(0.14, 0.05, 0.05, { x: -0.18, y: 0.18, z: -0.2, color: STEEL }),       // the sight
    ], e, at),
  ];
}, 1.6, 0.1);

// ---------------------------------------------------------------- Type 99 88 mm: the copy of the German naval 8.8 cm:
// a fixed pedestal mount bolted to its concrete pad, the curved shield, the cradle sleeve with its cylinders above and
// below, the longer barrel, a ready-round locker

export const buildSlT99 = statics('t99', () => {
  const e = 0.85, ty = 2.0, tz = -0.05, at = [0, ty, tz];
  const shieldPts = Array.from({ length: 7 }, (_, k) => { const a = -0.9 + (k * 1.8) / 6; return [Math.sin(a) * 1.0, Math.cos(a) * 1.0 - 0.45]; });
  return [
    P.cyl(1.95, 2.05, 0.3, { y: 0.15, color: CONCRETE, surf: 'deck' }, 8),
    ...Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * PI * 2; return P.cyl(0.035, 0.035, 0.08, { x: Math.sin(a) * 0.72, y: 0.36, z: Math.cos(a) * 0.72, color: STEEL }, 6); }),
    P.cyl(0.8, 0.82, 0.1, { y: 0.34, color: DARK }, 24),
    P.cyl(0.42, 0.72, 0.9, { y: 0.83, color: BODY, ...C }, 20),                                               // the cone pedestal
    P.cyl(0.6, 0.6, 0.1, { y: 1.32, color: DARK }, 24),
    P.cyl(0.82, 0.82, 0.07, { y: 1.4, color: BODY, ...C }, 24),                                               // the turning platform
    ...pair((s) => cheek(s * 0.3, [[-0.55, 1.38], [0.6, 1.38], [0.45, 1.85], [0.1, 2.15], [-0.35, 2.0]], 0.06)),
    P.cyl(0.08, 0.08, 0.72, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 12),
    // the shield: curved plates round the front of the platform, under the barrel
    ...shieldPts.slice(0, -1).map(([x, z], k) => { const [x2, z2] = shieldPts[k + 1];
      return P.box(Math.hypot(x2 - x, z2 - z) + 0.02, 0.85, 0.03, B({ x: (x + x2) / 2, y: 1.84, z: (z + z2) / 2, ry: Math.atan2(-(z2 - z), x2 - x) })); }),
    ...pair((s) => P.box(0.06, 0.06, 0.6, { x: s * 0.6, y: 1.46, z: 0.2, color: STEEL })).flat(),
    ...pair((s) => [...seat(s * 0.6, 1.58, -0.45), P.box(0.06, 0.15, 0.06, { x: s * 0.6, y: 1.5, z: -0.45, color: STEEL }), ...handwheel(s * 0.38, 1.7, -0.25, 0.13)]).flat(),
    P.box(0.32, 0.45, 0.32, { x: -0.35, y: 1.65, z: -0.72, color: DARK }),                                    // the fuze setter
    P.box(0.9, 0.7, 0.5, { x: 1.3, y: 0.65, z: -1.0, ry: 0.5, color: AMMO }), P.box(0.92, 0.05, 0.52, { x: 1.3, y: 1.02, z: -1.0, ry: 0.5, color: DARK }), // the ready-round locker
    aim([
      bore(0.17, -0.75, 1.05, 0, 0, BODY, 0.17, 18),                                                          // the cradle sleeve
      bore(0.075, -0.8, 1.25, 0.24, 0, STEEL), bore(0.085, 1.2, 1.3, 0.24, 0, DARK),
      bore(0.075, -0.8, 1.0, -0.24, 0, STEEL),
      bore(0.1, 0.9, 3.15, 0, 0, BODY, 0.08), bore(0.09, 3.05, 3.17, 0, 0, STEEL),
      P.box(0.36, 0.36, 0.45, { z: -0.98, color: DARK }), P.box(0.05, 0.05, 0.28, { x: 0.2, y: 0.1, z: -1.1, color: STEEL }),
      P.box(0.3, 0.05, 0.6, { y: -0.14, z: -1.45, color: STEEL }), P.box(0.06, 0.12, 0.6, { x: 0.15, y: -0.1, z: -1.45, color: STEEL }), // the loading tray
      bore(0.04, -0.5, 0.1, 0.12, -0.32, STEEL), P.box(0.18, 0.06, 0.06, { x: -0.24, y: 0.1, z: -0.2, color: STEEL }),
      bore(0.04, -0.5, 0.1, 0.12, 0.32, STEEL), P.box(0.18, 0.06, 0.06, { x: 0.24, y: 0.1, z: -0.2, color: STEEL }),
    ], e, at),
  ];
}, 1.8, 0.2);

// ---------------------------------------------------------------- Type 3 12 cm: the biggest, in its concrete pit: the
// low parapet with the ammunition lockers, the big pedestal and roller path, the heavy carriage with its platforms,
// twin recuperators over the 6.7 m barrel, the loading tray and power rammer behind the breech

export const buildSlT3_12 = statics('t3_12', () => {
  const e = 0.8, ty = 2.55, tz = -0.3, at = [0, ty, tz], w = W(e, at);
  const ring = 18, R = 3.2;
  return [
    P.cyl(R + 0.1, R + 0.15, 0.16, { y: 0.08, color: CONCRETE, surf: 'deck' }, 28),
    ...Array.from({ length: ring }, (_, k) => { const a = (k / ring) * PI * 2;
      return P.box(2 * R * Math.sin(PI / ring) + 0.08, 0.7, 0.45, { x: Math.sin(a) * R, y: 0.45, z: Math.cos(a) * R, ry: a, color: CONCRETE, surf: 'deck' }); }),
    ...[2.4, 2.75, 3.1].map((a) => P.box(0.9, 0.5, 0.5, { x: Math.sin(a) * (R - 0.5), y: 0.41, z: Math.cos(a) * (R - 0.5), ry: a, color: AMMO })), // ready-round lockers
    ...[2.4, 2.75, 3.1].map((a) => P.box(0.92, 0.05, 0.52, { x: Math.sin(a) * (R - 0.5), y: 0.68, z: Math.cos(a) * (R - 0.5), ry: a, color: DARK })),
    ...[-2.4, -2.7, -3.0].flatMap((a) => shell(Math.sin(a) * (R - 0.4), Math.cos(a) * (R - 0.4), 0.065, 1.0, AMMO, 0.16)),
    P.cyl(0.85, 1.05, 0.9, { y: 0.61, color: BODY, ...C }, 24),                                               // the pedestal
    P.cyl(1.25, 1.25, 0.12, { y: 1.12, color: DARK }, 28),                                                     // the roller path
    P.box(1.9, 0.22, 2.6, B({ y: 1.29, z: -0.4 })),                                                           // the carriage
    ...pair((s) => cheek(s * 0.46, [[-1.2, 1.36], [0.8, 1.36], [0.6, 2.2], [0.05, 2.8], [-0.6, 2.7], [-1.0, 2.0]], 0.09)).flat(),
    P.cyl(0.13, 0.13, 1.1, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 12),
    ...pair((s) => rod([s * 0.62, 1.42, 0.6], w(s * 0.62, -0.3, 0.9), 0.1, STEEL, 12)).flat(),               // the equilibrators
    // the layers' platforms and seats either side, their handwheels and sights; the fuze setter at the back right
    ...pair((s) => [P.box(0.7, 0.06, 1.3, B({ x: s * 1.25, y: 1.36, z: -0.5 })), ...seat(s * 1.2, 1.62, -0.85), P.box(0.06, 0.24, 0.06, { x: s * 1.2, y: 1.5, z: -0.85, color: STEEL }),
      P.box(0.08, 0.5, 0.08, { x: s * 1.2, y: 1.64, z: -0.25, color: STEEL }), ...handwheel(s * 1.2, 1.92, -0.25, 0.16),
      P.box(0.12, 0.14, 0.5, { x: s * 0.62, y: 2.3, z: -0.4, color: STEEL }), P.box(0.1, 0.4, 0.1, { x: s * 0.62, y: 2.05, z: -0.4, color: STEEL }),
      P.box(0.3, 0.04, 0.1, { x: s * 0.52, y: 1.86, z: -0.4, color: STEEL })]).flat(),
    P.box(0.4, 0.55, 0.4, { x: 0.9, y: 1.68, z: -1.5, color: DARK }), P.box(0.3, 0.08, 0.3, { x: 0.9, y: 1.99, z: -1.5, color: STEEL }),
    P.box(1.0, 0.06, 0.06, { x: 0.0, y: 1.42, z: -1.65, color: STEEL }),
    aim([
      bore(0.25, -1.05, 1.45, 0, 0, BODY, 0.25, 20),                                                          // the cradle sleeve
      ...pair((s) => [bore(0.1, -1.0, 1.75, 0.32, s * 0.15, STEEL), bore(0.11, 1.7, 1.8, 0.32, s * 0.15, DARK)]).flat(), // the twin recuperators
      bore(0.11, -1.1, 1.4, -0.32, 0, STEEL),
      bore(0.15, 1.3, 5.55, 0, 0, BODY, 0.115, 16), bore(0.13, 5.45, 5.6, 0, 0, STEEL),
      P.box(0.5, 0.5, 0.6, { z: -1.35, color: DARK }), P.box(0.06, 0.06, 0.4, { x: 0.28, y: 0.15, z: -1.5, color: STEEL }),
      P.box(0.4, 0.06, 1.3, { y: -0.18, z: -2.2, color: STEEL }), ...pair((s) => P.box(0.05, 0.14, 1.3, { x: s * 0.2, y: -0.12, z: -2.2, color: STEEL })).flat(), // the loading tray
      bore(0.08, -2.85, -1.6, 0.06, 0.34, STEEL), P.box(0.3, 0.12, 0.16, { x: 0.2, y: 0.02, z: -1.7, color: STEEL }), // the power rammer
      P.box(1.4, 0.14, 0.18, { y: -0.3, z: 0.9, color: STEEL }),                                              // the equilibrators' lug
    ], e, at),
  ];
}, 2.4, 0.3);

// ================================================================ artillery

// ---------------------------------------------------------------- Type 91 105 mm howitzer: the Schneider design on
// wooden spoked wheels, the short thick barrel over its trough cradle with two cylinders under it, the toothed arc

export const buildSlT91 = statics('t91', () => {
  const e = 0.38, ty = 1.12, tz = -0.05, at = [0, ty, tz], r = 0.62, hx = 0.82;
  return [
    ...pair((s) => wheel(s * hx, r, r, 0.12, 'spoke')).flat(),
    P.box(hx * 2, 0.1, 0.12, { y: r, color: STEEL }),
    P.box(0.78, 0.28, 0.56, B({ y: r + 0.06, z: -0.1 })),
    P.cyl(0.2, 0.22, 0.12, { y: r + 0.24, color: DARK }, 14),
    P.box(0.6, 0.06, 1.0, B({ y: 0.86, z: -0.1 })),
    ...pair((s) => cheek(s * 0.22, [[-0.6, 0.84], [0.42, 0.84], [0.3, 1.12], [0.0, 1.3], [-0.35, 1.18]], 0.045)),
    P.cyl(0.06, 0.06, 0.56, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 10),
    ...pair((s) => trailLeg(s, [s * 0.28, r + 0.02, -0.34], 3.1, 0.4, { w: 0.16, h0: 0.26, h1: 0.15, endY: 0.14, spade: [0.56, 0.4], eye: s > 0 })).flat(),
    // the shield with its cut top corners, the apron, the brackets
    P.box(1.36, 0.82, 0.035, B({ y: 1.04, z: 0.45, rx: -0.08 })),
    ...pair((s) => P.box(0.2, 0.62, 0.035, B({ x: s * 0.76, y: 0.94, z: 0.42, rx: -0.08, ry: -s * 0.35 }))).flat(),
    P.box(1.36, 0.3, 0.035, B({ y: 0.5, z: 0.48, rx: 0.1 })),
    P.box(1.0, 0.07, 0.48, B({ y: 0.86, z: 0.24 })),
    P.box(0.15, 0.1, 0.06, { x: -0.32, y: 1.2, z: 0.44, color: GLASS }),
    ...pair((s) => [...seat(s * 0.56, 0.98, -0.32), P.box(0.05, 0.3, 0.05, { x: s * 0.56, y: 0.82, z: -0.32, color: STEEL })]).flat(),
    ...handwheel(-0.27, 1.0, -0.45, 0.13), ...handwheel(0.27, 0.95, -0.5, 0.12),
    P.box(0.3, 0.06, 0.06, { x: -0.27, y: 0.95, z: -0.4, color: STEEL }), P.box(0.3, 0.06, 0.06, { x: 0.27, y: 0.92, z: -0.45, color: STEEL }),
    // the ammunition: a wooden box by the left trail, rounds standing
    P.box(0.5, 0.3, 0.7, { x: -1.2, y: 0.15, z: -1.4, ry: 0.4, color: WOOD }), P.box(0.52, 0.04, 0.72, { x: -1.2, y: 0.32, z: -1.4, ry: 0.4, color: 0x5a4a32 }),
    ...shell(-0.95, -0.9, 0.055, 0.5), ...shell(-1.06, -0.86, 0.055, 0.5),
    aim([
      P.box(0.26, 0.18, 1.9, B({ y: -0.17, z: 0.4 })),                                                       // the trough cradle
      ...pair((s) => bore(0.072, -0.5, 1.45, -0.3, s * 0.08, STEEL)).flat(), bore(0.075, 1.4, 1.48, -0.3, 0, DARK),
      bore(0.105, -0.36, 0.5, 0, 0, BODY, 0.1), bore(0.088, 0.45, 2.0, 0, 0, BODY, 0.08), bore(0.09, 1.92, 2.02, 0, 0, STEEL),
      P.box(0.3, 0.3, 0.32, { z: -0.5, color: DARK }), P.box(0.04, 0.04, 0.24, { x: 0.18, y: 0.08, z: -0.6, color: STEEL }),
      ...arc(0.5, 0.0, 0.85, -0.15, 10),
      P.box(0.12, 0.1, 0.14, { x: -0.2, y: 0.1, z: -0.12, color: STEEL }), P.cyl(0.04, 0.035, 0.16, { x: -0.2, y: 0.22, z: -0.12, color: STEEL }, 8),
      P.box(0.08, 0.08, 0.12, { x: -0.2, y: 0.32, z: -0.12, color: STEEL }),
    ], e, at),
  ];
}, 1.1, 0.1);

// ---------------------------------------------------------------- Type 96 150 mm howitzer: the heavy one: big steel
// wheels with solid tyres, the massive trails and spades, the long barrel with the recuperator over it and the buffer
// under it, the spring equilibrators, the big breech with its loading tray, shells laid out

export const buildSlT96How = statics('t96how', () => {
  const e = 0.5, ty = 1.4, tz = -0.35, at = [0, ty, tz], w = W(e, at), r = 0.68, hx = 0.95;
  return [
    ...pair((s) => wheel(s * hx, r, r, 0.24, 'disc')).flat(),
    ...pair((s) => wheel(s * (hx - 0.22), r, r * 0.96, 0.16, 'disc')).flat(),                                 // the twin rims
    P.box(hx * 2, 0.14, 0.16, { y: r, color: STEEL }),
    P.box(1.0, 0.4, 0.78, B({ y: r + 0.08, z: -0.15 })),
    P.cyl(0.3, 0.34, 0.16, { y: r + 0.34, z: -0.15, color: DARK }, 16),
    P.box(0.92, 0.08, 1.6, B({ y: 1.06, z: -0.25 })),
    ...pair((s) => cheek(s * 0.36, [[-1.0, 1.04], [0.55, 1.04], [0.4, 1.36], [-0.05, 1.62], [-0.6, 1.5]], 0.07)).flat(),
    P.cyl(0.1, 0.1, 0.84, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 12),
    ...pair((s) => trailLeg(s, [s * 0.4, r + 0.04, -0.45], 4.2, 0.45, { w: 0.22, h0: 0.34, h1: 0.2, endY: 0.17, spade: [0.78, 0.5], eye: s > 0 })).flat(),
    ...pair((s) => rod([s * 0.48, 1.08, 0.48], w(s * 0.48, -0.16, 0.7), 0.075, STEEL, 10)).flat(),             // the equilibrators
    // the small shield over the axle, the seats, the handwheels
    P.box(1.6, 0.6, 0.04, B({ y: 1.1, z: 0.62, rx: -0.12 })), P.box(1.2, 0.08, 0.3, B({ y: 1.08, z: 0.48 })),
    P.box(1.4, 0.35, 0.04, B({ y: 0.55, z: 0.62, rx: 0.1 })),
    ...pair((s) => [...seat(s * 0.68, 1.16, -0.55), P.box(0.06, 0.15, 0.06, { x: s * 0.68, y: 1.08, z: -0.55, color: STEEL })]).flat(),
    ...handwheel(-0.44, 1.26, -0.6, 0.15), ...handwheel(0.44, 1.2, -0.68, 0.14),
    P.box(0.16, 0.06, 0.06, { x: -0.4, y: 1.18, z: -0.6, color: STEEL }), P.box(0.16, 0.06, 0.06, { x: 0.4, y: 1.12, z: -0.68, color: STEEL }),
    // shells and cartridges laid out behind the right trail
    ...[0, 0.22, 0.44].flatMap((d) => shell(1.4 + d, -1.6, 0.075, 0.6)), ...[0, 0.22].flatMap((d) => [P.cyl(0.08, 0.08, 0.32, { x: 1.4 + d, y: 0.16, z: -1.75, color: BRASS }, 10)]),
    aim([
      ...pair((s) => P.box(0.05, 0.56, 2.1, B({ x: s * 0.2, y: -0.04, z: 0.05 }))).flat(),                    // the cradle's sides
      P.box(0.44, 0.06, 2.1, B({ y: -0.3, z: 0.05 })),
      bore(0.12, -1.0, 1.25, 0.3, 0, STEEL), bore(0.13, 1.18, 1.28, 0.3, 0, DARK),                           // the recuperator over the barrel
      bore(0.12, -1.0, 1.1, -0.36, 0, STEEL),                                                                  // the buffer under it
      bore(0.15, -0.85, 0.9, 0, 0, BODY, 0.14), bore(0.13, 0.85, 2.6, 0, 0, BODY, 0.118), bore(0.13, 2.52, 2.64, 0, 0, STEEL),
      P.box(0.44, 0.44, 0.5, { z: -1.1, color: DARK }), P.box(0.06, 0.06, 0.34, { x: 0.25, y: 0.12, z: -1.25, color: STEEL }),
      P.box(0.3, 0.05, 0.75, { y: -0.2, z: -1.6, color: STEEL }),                                              // the loading tray
      P.box(1.06, 0.12, 0.14, { y: -0.16, z: 0.7, color: STEEL }),                                             // the equilibrators' lug
      ...arc(0.62, 0.05, 0.95, -0.25, 12, 0.06),
      P.box(0.14, 0.12, 0.16, { x: -0.3, y: 0.18, z: -0.3, color: STEEL }), P.cyl(0.045, 0.04, 0.18, { x: -0.3, y: 0.32, z: -0.3, color: STEEL }, 8),
      P.box(0.1, 0.09, 0.14, { x: -0.3, y: 0.44, z: -0.3, color: STEEL }),
    ], e, at),
  ];
}, 1.4, 0.15);

// ================================================================ rockets

// ---------------------------------------------------------------- Type 4 20 cm rocket launcher: the launching tube
// on its baseplate and bipod, the elevating screw, the round's nose in the muzzle; a spare rocket in its crate

export const buildSlT4Rocket20 = statics('t4r20', () => {
  const e = 0.8, L = 1.95, rear = [0, 0.22, -0.7];
  const d = [0, Math.sin(e), Math.cos(e)], at = (t) => [rear[0], rear[1] + d[1] * t, rear[2] + d[2] * t];
  const collar = at(1.2), muzzle = at(L);
  const feet = pair((s) => [s * 0.55, 0.04, collar[2] + 0.45]);
  return [
    P.box(0.62, 0.06, 0.56, { y: 0.03, z: -0.72, color: STEEL }),                                              // the baseplate
    ...[-0.2, 0, 0.2].map((x) => P.box(0.04, 0.12, 0.5, { x, y: 0.1, z: -0.72, color: STEEL })),
    P.cyl(0.15, 0.16, 0.16, { y: 0.14, z: -0.7, color: DARK }, 12),                                            // the socket
    rod(rear, muzzle, 0.11, BODY, 16),                                                                         // the tube
    ...[0.15, 0.9, 1.6].map((t) => rod(at(t - 0.04), at(t + 0.04), 0.125, STEEL, 16)),
    rod(at(L - 0.05), at(L), 0.13, STEEL, 16),
    rod(at(L - 0.1), at(L + 0.24), 0.098, AMMO, 14, 0.035),                                                     // the rocket's nose
    // the bipod: the collar, two legs to their feet, the brace, the elevating screw
    rod(at(1.12), at(1.28), 0.135, DARK, 14),
    ...feet.flatMap((f) => [rod([f[0] * 0.15, collar[1] - 0.08, collar[2]], f, 0.03, STEEL), P.cyl(0.07, 0.08, 0.04, { x: f[0], y: 0.02, z: f[2], color: STEEL }, 8)]),
    rod([-0.36, 0.42, collar[2] + 0.3], [0.36, 0.42, collar[2] + 0.3], 0.02),
    rod([0, 0.42, collar[2] + 0.3], [0, collar[1] - 0.1, collar[2] + 0.02], 0.03),
    P.box(0.1, 0.1, 0.12, { x: -0.16, y: collar[1] + 0.02, z: collar[2] - 0.02, color: STEEL }),            // the sight
    // the firing cable to its exploder, the spare round in its open crate
    P.box(0.18, 0.14, 0.12, { x: -0.7, y: 0.07, z: -1.2, color: DARK }), rod([-0.12, 0.08, -0.95], [-0.62, 0.05, -1.18], 0.01, 0x1a1a18),
    P.box(0.4, 0.04, 1.25, { x: 0.9, y: 0.02, z: -0.6, color: WOOD }), ...pair((s) => P.box(0.04, 0.2, 1.25, { x: 0.9 + s * 0.18, y: 0.1, z: -0.6, color: WOOD })).flat(),
    rod([0.9, 0.14, -1.15], [0.9, 0.14, -0.15], 0.1, AMMO, 14), rod([0.9, 0.14, -0.15], [0.9, 0.14, 0.1], 0.1, AMMO, 14, 0.035),
    ...[-1.1, -0.5].map((z) => P.box(0.42, 0.06, 0.06, { x: 0.9, y: 0.21, z, color: WOOD })),
  ];
}, 1.2, 0.05);

// ---------------------------------------------------------------- Type 10 rocket on the Isuzu: the launcher frame
// hinged at the back of the bed, raised to firing elevation over the cab on its A-frame, rockets on the rails, the
// rear jacks down

const ISUZU = { length: 5.4, width: 1.9, bonnet: 'square', r: 0.42, axles: [4.2, 1.0] };
export const buildSlType10Isuzu = vehicle(() => {
  const t = truckUnit({ color: BODY, dark: DARK, camo: 1, ...ISUZU, body: 'flat' });
  const L = t.layout, e = 0.5, len = 3.6, pv = [0, L.deck + 0.42, L.rear + 0.45];
  const at = [pv[0], pv[1], pv[2]], w = W(e, at);
  const xs = [-0.48, -0.16, 0.16, 0.48];
  return {
    wheels: wheeled(L.axles, t.track, ISUZU.r),
    hull: grime(merge([
      ...t.parts,
      // the pivot block on the bed, the A-frame up to the frame's front cross member, the elevating screws
      P.box(1.4, 0.42, 0.4, B({ y: L.deck + 0.21, z: pv[2] })),
      ...pair((s) => [beam([s * 0.6, L.deck + 0.02, L.rear + 2.2], w(s * 0.6, -0.16, 2.0), 0.1, 0.12, BODY), beam([s * 0.6, L.deck + 0.02, L.rear + 1.4], w(s * 0.6, -0.16, 2.0), 0.08, 0.08, STEEL)]).flat(),
      P.box(1.4, 0.12, 0.14, B({ y: L.deck + 0.06, z: L.rear + 2.2 })), P.box(1.4, 0.1, 0.12, { y: L.deck + 0.05, z: L.rear + 1.4, color: STEEL }),
      // the rear jacks down to the ground
      ...pair((s) => [beam([s * 0.75, L.deck, L.rear + 0.15], [s * 0.85, 0.06, L.rear - 0.1], 0.1, 0.1, STEEL), P.cyl(0.13, 0.15, 0.05, { x: s * 0.85, y: 0.025, z: L.rear - 0.1, color: STEEL }, 10)]).flat(),
      aim([
        // the frame: side girders and cross members, the four rails, the four rockets with their fins
        ...pair((s) => P.box(0.08, 0.2, len, B({ x: s * 0.66, y: -0.1, z: len / 2 }))).flat(),
        ...[0.15, 1.2, 2.0, 3.4].map((z) => P.box(1.4, 0.1, 0.12, B({ y: -0.16, z }))),
        ...xs.map((x) => P.box(0.12, 0.08, len, { x, y: -0.08, z: len / 2, color: STEEL })),
        ...xs.flatMap((x) => [bore(0.1, 1.3, 2.75, 0.08, x, AMMO, 0.1, 12), bore(0.1, 2.75, 3.1, 0.08, x, AMMO, 0.03, 12),
          ...[0, PI / 2].map((a) => P.box(0.3, 0.02, 0.22, { x, y: 0.08, z: 1.42, rz: a, color: DARK })),
          P.box(0.04, 0.08, 0.3, { x, y: 0.0, z: 2.0, color: STEEL })]),
        P.box(1.4, 0.04, 0.5, { y: -0.04, z: 0.0, color: STEEL }),                                              // the blast plate at the back
      ], e, at),
    ]), 1.0, 0.4),
  };
});

// ---------------------------------------------------------------- Type 4 40 mm: the Navy's copy of the Bofors L/60
// (from guns taken in 1942) on the four-wheel carriage let down on its jacks: the box chassis, both axles' disc
// wheels lifted clear, the side outriggers and the end legs out to their pads; the open mount (no shield), the two
// layers' seats with their handwheels, the big Japanese ring sights on posts either side instead of the reflector
// sights, the four-round clip in the auto-loader, the recoil spring, the long slim flash hider

const jackPad = (x, z, y) => [P.cyl(0.07, 0.08, 0.32, { x, y: y - 0.06, z, color: STEEL }, 10), P.cyl(0.035, 0.035, y, { x, y: y / 2, z, color: STEEL }, 6),
  P.cyl(0.2, 0.23, 0.06, { x, y: 0.03, z, color: DARK }, 14), P.box(0.24, 0.025, 0.025, { x, y: y + 0.14, z, color: STEEL })];
export const buildSlT4Aa40 = statics('t4aa40', () => {
  const e = 0.68, fy = 0.5, ty = 1.2, at = [0, ty, 0.05];
  return [
    // the chassis, the axles and their wheels hanging clear of the ground, the mudguards
    P.box(0.52, 0.26, 3.3, B({ y: fy })), P.box(0.44, 0.04, 2.0, B({ y: fy + 0.15 })),
    ...[1.3, -1.3].flatMap((z) => [P.box(1.5, 0.1, 0.12, { y: 0.46, z, color: STEEL }), ...pair((s) => [...wheel(s * 0.8, 0.46, 0.4, 0.2, 'disc', z),
      P.box(0.3, 0.03, 0.75, B({ x: s * 0.8, y: 0.92, z })), P.box(0.3, 0.03, 0.3, B({ x: s * 0.8, y: 0.82, z: z + 0.47, rx: 0.7 }))]).flat()]),
    // the outriggers swung out and the end legs, each to its jack
    ...pair((s) => [beam([s * 0.24, fy, 0], [s * 1.8, 0.36, 0], 0.16, 0.18), ...jackPad(s * 1.86, 0, 0.38),
      beam([s * 0.24, fy - 0.05, 0.45], [s * 1.2, 0.4, 0.05], 0.06, 0.06, STEEL)]).flat(),
    ...[1, -1].flatMap((d) => [beam([0, fy, d * 1.6], [0, 0.38, d * 2.05], 0.2, 0.18), ...jackPad(0, d * 2.1, 0.38)]),
    P.torus(0.1, 0.028, { y: 0.45, z: 2.3, rx: PI / 2, color: STEEL }, 10),                                    // the towing eye
    P.cyl(0.6, 0.64, 0.14, B({ y: 0.7 }), 22), P.cyl(0.56, 0.56, 0.05, { y: 0.79, color: STEEL }, 22),          // the base ring
    // the upper carriage: the turntable floor, the footboards, the side frames up to the trunnions
    P.cyl(0.62, 0.62, 0.06, B({ y: 0.84 }), 22), ...pair((s) => P.box(0.5, 0.04, 0.8, B({ x: s * 0.72, y: 0.84, z: -0.05 }))).flat(),
    ...pair((s) => cheek(s * 0.25, [[-0.4, 0.86], [0.4, 0.86], [0.18, ty + 0.1], [-0.2, ty + 0.1]], 0.05)),
    P.cyl(0.05, 0.05, 0.62, { y: ty, z: 0.05, rz: PI / 2, color: STEEL }, 10),
    // the layers: the seat on its arm, the handwheel on its column, the ring sight on a tall post
    ...pair((s) => [
      ...seat(s * 0.75, 1.15, -0.35), P.box(0.05, 0.3, 0.05, { x: s * 0.75, y: 1.0, z: -0.3, color: STEEL }),
      P.box(0.06, 0.4, 0.06, { x: s * 0.6, y: 1.06, z: 0.25, color: STEEL }), ...handwheel(s * 0.66, 1.3, 0.25, 0.12),
      P.box(0.04, 0.7, 0.04, { x: s * 0.55, y: 1.3, z: 0.42, color: STEEL }), P.torus(0.17, 0.01, { x: s * 0.55, y: 1.78, z: 0.46, color: STEEL }, 18),
      P.box(0.34, 0.015, 0.015, { x: s * 0.55, y: 1.78, z: 0.46, color: STEEL }), P.box(0.015, 0.34, 0.015, { x: s * 0.55, y: 1.78, z: 0.46, color: STEEL }),
      P.box(0.04, 0.04, 0.14, { x: s * 0.55, y: 1.74, z: 0.12, color: STEEL }),                                     // the backsight
    ]).flat(),
    ...[-0.55, -0.85].map((z) => P.box(0.3, 0.2, 0.22, { x: 1.0, y: 0.94, z, color: WOOD })),                   // ready-use clip boxes
    aim([
      P.box(0.3, 0.34, 1.05, B({ z: -0.12 })),                                                                  // the breech casing
      ...pair((s) => P.box(0.03, 0.48, 0.06, { x: s * 0.09, y: 0.4, z: -0.28, color: STEEL })).flat(),          // the auto-loader's guides
      ...[0, 1, 2, 3].map((k) => P.cyl(0.028, 0.028, 0.48, { y: 0.22 + k * 0.065, z: -0.24, rx: PI / 2, color: BRASS }, 8)), // the clip of four
      P.box(0.2, 0.03, 0.08, { y: 0.47, z: -0.24, color: STEEL }),
      P.box(0.2, 0.06, 0.4, { y: -0.25, z: -0.55, rx: 0.35, color: STEEL }),                                    // the spent-case chute
      bore(0.075, 0.4, 0.95, 0, 0, STEEL), bore(0.048, 0.4, 2.6, 0, 0, BODY, 0.04),                             // the recoil spring, the barrel
      bore(0.055, 1.15, 1.25, 0, 0, STEEL),
      bore(0.044, 2.6, 2.95, 0, 0, STEEL, 0.07, 12), P.cyl(0.05, 0.05, 0.02, { z: 2.96, rx: PI / 2, color: 0x1c1d18 }, 10), // the long flash hider
    ], e, at),
  ];
}, 1.0, 0.1);

// ---------------------------------------------------------------- Type 98 20 mm on the Type 94 truck: the six-wheeled
// lorry (two driven rear axles) with its plank sides let down, the gun's pedestal bolted on a cross-beam base in the
// middle of the bed, ammunition chests along the sides

const T94 = { length: 5.4, width: 1.9, bonnet: 'square', r: 0.42, axles: [4.1, 1.3, 0.45] };
export const buildSlT98Truck = vehicle(() => {
  const t = truckUnit({ color: BODY, dark: DARK, camo: 1, ...T94, body: 'flat' }), L = t.layout;
  const bedZ = (L.bodyFront + L.rear) / 2, bedL = L.bodyFront - L.rear, y0 = L.deck + 0.08, mz = bedZ - 0.3;
  return {
    wheels: wheeled(L.axles, t.track, T94.r),
    hull: grime(merge([
      ...t.parts,
      // the front board up, the sides and tailgate hinged down (the crew works over them)
      P.box(L.hw * 2, 0.4, 0.05, B({ y: y0 + 0.2, z: L.bodyFront - 0.03 })),
      ...pair((s) => P.box(0.05, 0.36, bedL - 0.1, B({ x: s * (L.hw + 0.04), y: y0 - 0.18, z: bedZ }))).flat(),
      P.box(L.hw * 2 - 0.1, 0.05, 0.36, B({ y: y0 - 0.18, z: L.rear - 0.04 })),
      // the base: a timber crib on crossed beams raising the gun over the cab, the bolts
      P.box(1.5, 0.1, 0.16, { y: y0 + 0.05, z: mz, color: STEEL }), P.box(0.16, 0.1, 1.5, { y: y0 + 0.05, z: mz, color: STEEL }),
      ...[0, 1, 2].map((k) => P.box(k % 2 ? 0.9 : 0.3, 0.13, k % 2 ? 0.3 : 0.9, { x: 0, y: y0 + 0.165 + k * 0.13, z: mz, color: WOOD })),
      ...[-1, 1].flatMap((a) => [-1, 1].map((b) => P.box(0.3, 0.13, 0.3, { x: a * 0.3, y: y0 + 0.295, z: mz + b * 0.3, color: WOOD }))),
      merge(t98Mount()).translate(0, y0 + 0.49 - 0.31, mz),
      // ammunition chests along the sides, a spare magazine rack
      ...pair((s) => [-0.6, 0.65].map((dz) => P.box(0.3, 0.24, 0.5, { x: s * (L.hw - 0.22), y: y0 + 0.12, z: bedZ + dz, color: WOOD }))).flat(),
      P.box(0.5, 0.3, 0.2, { x: 0.55, y: y0 + 0.15, z: L.rear + 0.25, color: AMMO }),
    ]), 1.0, 0.4),
  };
});
