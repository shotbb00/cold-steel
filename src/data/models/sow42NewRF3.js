// State of War: 1942: the Comintern's railway guns and glide bombs. The railway guns (TM-1-180, TM-1-14, TM-3-12) on
// their transporters and bogies, standing on a short straight piece of Russian-gauge track, the barrel raised; the glide
// bombs (PSN-1, PSN-2: pilotless float-glider torpedoes; UPAB: an invented heavy bomb with folding wings) in flight.
// Then the atomic bombs (planned): RDS-1 (the Fat-Man-like teardrop, ring tail), RDS-2 (slimmer, eight fins), RDS-3 (slim).
// z forward, y up, the ground at y = 0 (the glide bombs: their axis at y = 0), metres. Each model is scaled at the end to
// its catalog length along z. No markings. (Nothing is built at load time: only inside the builders.)
import * as THREE from 'three';
import { P, merge, pair, grime } from '../units/geometry.js';
import { vehicle } from './support.js';
import { body, surface, fin } from './airKit.js';
import * as NB from './sow42Bomb.js';

const BODY = 0x6a6a4a, B = { color: BODY, camo: 1 }, X = Math.PI / 2;
const STEEL = 0x2b2d28, DARK = 0x2a2c28, HOLE = 0x1c1c1a, S = { color: STEEL }, D = { color: DARK };
const W = { color: 0x4a3c2c, surf: 'deck' };   // the sleepers: bare wood keeps its colour

const _up = new THREE.Vector3(0, 1, 0);
/** A square bar w thick from point a to point b ([x, y, z]), its ends a little into what it joins. */
const beam = (a, b, w, o) => {
  const A = new THREE.Vector3(...a), V = new THREE.Vector3(...b).sub(A), L = V.length();
  return P.box(w, L + w, w, o).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, V.clone().normalize())).translate(A.x + V.x / 2, A.y + V.y / 2, A.z + V.z / 2);
};
/** A dark opening facing along z at z. */
const hole = (x, y, z, r) => P.cyl(r, r, 0.02, { x, y, z, rx: X, color: HOLE }, 14);

/** Merge, centre on z and scale uniformly so the z extent is exactly L. */
function fit(parts, L) {
  const g = merge(parts.flat(Infinity));
  g.computeBoundingBox();
  const b = g.boundingBox, k = L / (b.max.z - b.min.z);
  g.translate(0, 0, -(b.max.z + b.min.z) / 2).scale(k, k, k);
  g.computeBoundingSphere();
  return g;
}

// ================================================================ railway guns

const RAIL = 0.32, GAUGE = 0.76;   // the rail tops; half the 1524 mm gauge

/** A straight piece of track L long centred on z 0: two rails on wooden sleepers. */
const track = (L) => [
  ...pair((s) => [P.box(0.07, 0.13, L, { x: s * GAUGE, y: 0.255, z: 0, ...S }), P.box(0.15, 0.03, L, { x: s * GAUGE, y: 0.175, z: 0, ...S })]),
  ...Array.from({ length: Math.floor(L / 0.6) }, (_, i) => P.box(2.6, 0.16, 0.24, { y: 0.08, z: -L / 2 + 0.3 + i * 0.6, ...W })),
];

/** A bogie of n axles sp apart centred at z: the wheelsets on the rails, the side frames and axle boxes, the bolster and
 * its pivot plate. Its top is at bogieTop(r). */
const bogieTop = (r) => RAIL + r + 0.58;
function bogie(z, n, sp = 1.4, r = 0.45) {
  const wy = RAIL + r, top = bogieTop(r), len = (n - 1) * sp;
  const parts = [
    ...pair((s) => [P.box(0.14, 0.52, len + 2 * r + 0.3, { x: s * 1.02, y: wy + 0.04, z, ...B }),
      P.box(0.1, 0.1, len + 2 * r, { x: s * 1.02, y: wy + 0.36, z, ...D })]),                        // the side frames, the spring beams
    P.box(2.3, 0.3, 0.9, { y: top - 0.21, z, ...B }), P.cyl(0.5, 0.5, 0.06, { y: top - 0.03, z, ...D }, 16),   // the bolster, the pivot
  ];
  for (let i = 0; i < n; i++) {
    const az = z - len / 2 + i * sp;
    parts.push(P.cyl(0.08, 0.08, 2.3, { y: wy, z: az, rz: X, ...S }, 8),
      ...pair((s) => [P.cyl(r, r, 0.13, { x: s * GAUGE, y: wy, z: az, rz: X, ...S }, 18),
        P.cyl(r + 0.04, r + 0.04, 0.03, { x: s * (GAUGE - 0.08), y: wy, z: az, rz: X, ...D }, 18),       // the flange
        P.cyl(r * 0.3, r * 0.3, 0.16, { x: s * GAUGE, y: wy, z: az, rz: X, ...D }, 10),                  // the hub
        P.box(0.24, 0.3, 0.36, { x: s * 1.02, y: wy, z: az, ...D })]));                                 // the axle box
  }
  return parts;
}

/** A group of bogies under a span bolster (zs: their centres); returns [parts, its top]. */
function group(zs, n, sp) {
  const t = bogieTop(0.45), len = zs[zs.length - 1] - zs[0] + 2.6;
  return [[...zs.flatMap((z) => bogie(z, n, sp)), P.box(2.5, 0.5, len, { y: t + 0.25, z: (zs[0] + zs[zs.length - 1]) / 2, ...B }),
    P.cyl(0.7, 0.7, 0.06, { y: t + 0.53, z: (zs[0] + zs[zs.length - 1]) / 2, ...D }, 16)], t + 0.56];
}

/** The transporter's main girder from z0 to z1, its deck at y0 + h: side ribs, buffers and couplers at both ends,
 * railings along the deck (posts every 2 m, skipping zs of the gun's well). */
function girder(z0, z1, y0, h, hw, skip = [0, 0]) {
  const L = z1 - z0, zc = (z0 + z1) / 2, top = y0 + h, ribs = Math.floor(L / 1.5);
  const parts = [P.box(hw * 2, h, L, { y: y0 + h / 2, z: zc, ...B }),
    ...pair((s) => [P.box(0.06, 0.12, L, { x: s * (hw + 0.03), y: top - 0.06, z: zc, ...B }),
      ...Array.from({ length: ribs + 1 }, (_, i) => P.box(0.06, h - 0.1, 0.1, { x: s * (hw + 0.03), y: y0 + h / 2, z: z0 + 0.2 + (i * (L - 0.4)) / ribs, ...B }))]),
  ];
  for (const [z, d] of [[z1, 1], [z0, -1]]) parts.push(
    ...pair((s) => [P.cyl(0.12, 0.12, 0.55, { x: s * 0.85, y: y0 + 0.4, z: z + d * 0.25, rx: X, ...S }, 10), P.cyl(0.22, 0.22, 0.06, { x: s * 0.85, y: y0 + 0.4, z: z + d * 0.52, rx: X, ...S }, 12)]),
    P.box(0.25, 0.25, 0.5, { y: y0 + 0.4, z: z + d * 0.22, ...D }));
  const posts = [];
  for (let z = z0 + 0.3; z <= z1 - 0.2; z += 2) if (z < skip[0] || z > skip[1]) posts.push(z);
  const rails = posts.slice(1).map((z, i) => [posts[i], z]).filter(([p, q]) => q - p < 2.1);   // (a top rail between neighbouring posts)
  parts.push(...pair((s) => [...posts.map((z) => P.box(0.05, 0.95, 0.05, { x: s * (hw - 0.05), y: top + 0.47, z, ...S })),
    ...rails.map(([p, q]) => P.box(0.05, 0.05, q - p + 0.05, { x: s * (hw - 0.05), y: top + 0.92, z: (p + q) / 2, ...S }))]));
  return parts;
}

/** The gun in its own frame (trunnion at the origin, the bore along +z, from -back to len), raised a and set at (y, z):
 * the tapered barrel, the muzzle's opening, the breech ring, the cradle cw wide around it, the trunnion pin pw long, and
 * extra parts in the same frame. */
function gun({ y, z, a, len, back, rb, rm, cw, cl, pw, extra = [] }) {
  const g = [
    P.cyl(rm, rb, len - cl * 0.5, { z: cl * 0.5 + (len - cl * 0.5) / 2, rx: X, ...S }, 16), hole(0, 0, len + 0.005, rm * 0.62),
    P.cyl(rm * 1.25, rm * 1.25, 0.35, { z: len - 0.2, rx: X, ...S }, 16),                                // the muzzle swell
    P.cyl(rb * 1.15, rb * 1.15, back + cl * 0.5, { z: (cl * 0.5 - back) / 2, rx: X, ...S }, 16),         // the jacket and breech ring
    P.box(cw, cw, cl, { z: cl * 0.25, ...B }),                                                          // the cradle
    P.cyl(0.16, 0.16, pw, { rz: X, ...S }, 10),                                                         // the trunnions
    ...extra,
  ];
  return merge(g.flat(Infinity)).rotateX(-a).translate(0, y, z);
}

// ---------------------------------------------------------------- TM-1-180: the 180 mm on an open turntable mount with its shield, two 4-axle bogies, outriggers down

export const buildRfTM1_180 = vehicle(() => {
  const T = 24, top = bogieTop(0.45), y0 = top, h = 1.0, deck = y0 + h, tt = deck + 0.3, pl = tt + 0.2, ty = pl + 1.25, tz = -0.4;
  const parts = [
    track(T), bogie(-6.0, 4), bogie(6.0, 4), girder(-9.2, 9.2, y0, h, 1.4, [-2.6, 2.6]),
    P.cyl(2.1, 2.2, 0.3, { y: deck + 0.15, z: 0, ...D }, 24), P.cyl(2.25, 2.25, 0.08, { y: deck + 0.04, z: 0, ...S }, 24),   // the turntable, its racer
    P.box(3.8, 0.2, 5.4, { y: tt + 0.1, z: -0.5, ...B }),                                               // the revolving platform
    ...pair((s) => P.box(0.22, ty - pl + 0.35, 2.0, { x: s * 0.72, y: (pl + ty + 0.35) / 2, z: tz, ...B })),   // the cheeks
    // the shield: front, sides, the lip over the top, open at the back
    P.box(3.3, 2.7, 0.08, { y: pl + 1.35, z: 1.5, ...B }), P.box(3.3, 0.08, 1.0, { y: pl + 2.66, z: 1.0, rx: 0.12, ...B }),
    ...pair((s) => P.box(0.08, 2.7, 3.6, { x: s * 1.62, y: pl + 1.35, z: -0.26, ...B })),
    P.box(1.1, 0.7, 0.14, { y: pl + 2.2, z: 1.56, ...S }),                                              // the mantlet plate around the barrel
    // the loading tray and the crew step behind the breech, the shell tray on the deck
    P.box(1.6, 0.12, 1.4, { y: pl + 0.7, z: -2.6, ...S }), ...pair((s) => P.box(0.08, 0.6, 0.08, { x: s * 0.7, y: pl + 0.35, z: -2.6, ...S })),
    P.box(1.2, 0.35, 0.8, { x: 1.0, y: deck + 0.17, z: -5.5, ...D }), P.box(1.2, 0.35, 0.8, { x: -1.0, y: deck + 0.17, z: 4.5, ...D }),
    gun({ y: ty, z: tz, a: 0.45, len: 9.0, back: 1.6, rb: 0.24, rm: 0.13, cw: 0.8, cl: 3.0, pw: 1.66,
      extra: [...pair((s) => P.cyl(0.1, 0.1, 2.4, { x: s * 0.32, y: 0.42, z: 0.9, rx: X, ...S }, 8))] }),    // the recoil cylinders
  ];
  // the four outriggers let down to their pads beside the track
  for (const z of [-3.4, 3.4]) parts.push(...pair((s) => [beam([s * 1.35, y0 + 0.3, z], [s * 3.4, 0.12, z], 0.18, B),
    beam([s * 1.35, y0 + 0.3, z - 0.6], [s * 3.4, 0.12, z], 0.12, S), P.box(0.7, 0.12, 0.7, { x: s * 3.4, y: 0.06, z, ...S })]));
  return { hull: fit([grime(merge(parts.flat(Infinity)), 2.5, 0.2)], 24.0) };
});

// ---------------------------------------------------------------- TM-1-14: the long 356 mm on an open mount between tall side girders, four 4-axle bogies on two span bolsters

export const buildRfTM1_14 = vehicle(() => {
  const [ga, ta] = group([-12.4, -6.6], 4, 1.4), [gb] = group([6.6, 12.4], 4, 1.4);
  const y0 = ta, h = 1.4, deck = y0 + h, ty = deck + 2.2, tz = -3.2;
  const parts = [
    track(30), ga, gb, girder(-14.0, 14.0, y0, h, 1.5, [-7.2, 1.0]),
    // the gun well's side girders, braced, the elevating arc between them
    ...pair((s) => [P.box(0.3, ty - deck + 0.6, 7.0, { x: s * 1.2, y: (deck + ty + 0.6) / 2, z: tz, ...B }),
      beam([s * 1.2, deck, tz - 4.0], [s * 1.2, ty - 0.4, tz - 2.8], 0.22, B), beam([s * 1.2, deck, tz + 3.8], [s * 1.2, ty - 0.4, tz + 2.6], 0.22, B)]),
    P.box(2.1, 0.3, 1.0, { y: deck + 0.15, z: tz - 1.5, ...S }),
    // the loading platform behind the breech, its ladder, the ammunition crane and the crew's shelter at the rear
    P.box(3.0, 0.15, 2.4, { y: deck + 1.3, z: -8.6, ...S }), ...pair((s) => P.box(0.1, 1.3, 0.1, { x: s * 1.3, y: deck + 0.65, z: -8.6, ...S })),
    P.cyl(0.18, 0.18, 3.2, { x: 0.9, y: deck + 1.6, z: -10.3, ...S }, 10), beam([0.9, deck + 3.0, -10.3], [0.3, deck + 2.6, -7.6], 0.16, S),
    P.box(2.8, 2.2, 3.2, { y: deck + 1.1, z: -12.2, ...B }), P.box(3.0, 0.1, 3.4, { y: deck + 2.25, z: -12.2, ...B }),
    P.box(0.7, 1.4, 0.04, { x: -0.6, y: deck + 0.8, z: -10.59, ...D }),
    P.box(2.2, 0.6, 2.2, { y: deck + 0.3, z: 6.0, ...B }),                                              // the travel lock's pedestal
    gun({ y: ty, z: tz, a: 0.4, len: 16.0, back: 2.4, rb: 0.5, rm: 0.24, cw: 1.5, cl: 5.0, pw: 2.7,
      extra: [...pair((s) => P.cyl(0.2, 0.2, 4.0, { x: s * 0.45, y: 0.8, z: 1.4, rx: X, ...S }, 10)), P.box(1.0, 0.4, 3.0, { y: -0.85, z: 0.8, ...S })] }),
  ];
  return { hull: fit([grime(merge(parts.flat(Infinity)), 2.5, 0.2)], 30.0) };
});

// ---------------------------------------------------------------- TM-3-12: the 305 mm in an armoured gun house on a long carriage, six 3-axle bogies on two span bolsters

export const buildRfTM3_12 = vehicle(() => {
  const [ga, ta] = group([-13.3, -9.5, -5.7], 3, 1.4), [gb] = group([5.7, 9.5, 13.3], 3, 1.4);
  const y0 = ta, h = 1.3, deck = y0 + h, hb = deck + 0.35, hh = 3.0, z0 = -5.0, z1 = 2.6, ty = hb + 1.55, tz = 1.3;
  const parts = [
    track(33), ga, gb, girder(-15.0, 15.0, y0, h, 1.55, [z0 - 0.4, z1 + 0.4]),
    P.cyl(2.6, 2.6, 0.35, { y: deck + 0.17, z: (z0 + z1) / 2 + 0.3, ...D }, 24),                       // the barbette ring
    // the gun house: the walls, the sloped front plate, the roof, the rangefinder hood and periscopes, the rear door
    P.box(4.4, hh, z1 - z0 - 0.6, { y: hb + hh / 2, z: (z0 + z1) / 2 - 0.3, ...B }),
    P.box(4.4, hh, 0.12, { y: hb + hh / 2 - 0.05, z: z1 - 0.45, rx: 0.32, ...B }),
    P.box(4.6, 0.14, z1 - z0, { y: hb + hh + 0.07, z: (z0 + z1) / 2 - 0.15, ...B }),
    P.box(3.6, 0.45, 0.9, { y: hb + hh + 0.3, z: z0 + 1.2, ...B }), ...pair((s) => P.cyl(0.25, 0.25, 0.5, { x: s * 2.0, y: hb + hh + 0.3, z: z0 + 1.2, rz: X, ...D }, 10)),
    ...[-1.2, 1.2].map((x) => P.box(0.3, 0.35, 0.4, { x, y: hb + hh + 0.3, z: z1 - 1.6, ...D })),
    P.box(1.0, 1.8, 0.05, { x: 1.0, y: hb + 0.95, z: z0 + 0.28, ...D }),
    P.box(1.4, 1.2, 0.5, { y: ty + 0.3, z: z1 - 0.1, rx: 0.32, ...S }),                                  // the mantlet
    // the shell crane at the rear, the ammunition trolley track, the ladders to the roof
    P.cyl(0.16, 0.16, 2.6, { x: -1.0, y: deck + 1.3, z: -8.2, ...S }, 10), beam([-1.0, deck + 2.4, -8.2], [-0.6, deck + 2.0, -5.0], 0.14, S),
    ...pair((s) => P.box(0.08, 0.08, 6.0, { x: s * 0.5, y: deck + 0.04, z: -9.0, ...S })), P.box(1.3, 0.5, 1.2, { y: deck + 0.33, z: -10.5, ...D }),
    ...pair((s) => [P.box(0.06, hh + 0.4, 0.06, { x: s * 2.24, y: deck + hh / 2 + 0.35, z: z0 + 2.0, ...S }), P.box(0.06, hh + 0.4, 0.06, { x: s * 2.24, y: deck + hh / 2 + 0.35, z: z0 + 2.45, ...S })]),
    P.box(2.6, 1.4, 2.6, { y: deck + 0.7, z: 10.5, ...B }),                                             // the generator house up front
    gun({ y: ty, z: tz, a: 0.33, len: 14.6, back: 1.2, rb: 0.42, rm: 0.21, cw: 1.2, cl: 3.0, pw: 2.0 }),
  ];
  return { hull: fit([grime(merge(parts.flat(Infinity)), 2.5, 0.2)], 33.0) };
});

// ================================================================ glide bombs, in flight (nose +z, axis at y = 0)

// ---------------------------------------------------------------- PSN-1: the float glider: a fat fuselage, the high straight wing, twin floats on struts, the bomb under the belly

export const buildRfPSN1 = vehicle(() => ({ hull: fit([
  body([[4.0, 0, 0.06, 0.06], [3.6, 0, 0.36, 0.4], [2.2, 0, 0.5, 0.56], [-0.5, 0.05, 0.46, 0.52], [-3.0, 0.22, 0.2, 0.26], [-4.0, 0.32, 0.06, 0.08]], B),
  ...pair((s) => surface([[s * 0.3, 0.48, 0.6, 0.95, 0.12], [s * 4.0, 0.56, 0.45, 0.55, 0.05]], B)),
  ...pair((s) => surface([[s * 0.1, 0.32, -3.45, 0.45, 0.05], [s * 1.5, 0.34, -3.55, 0.28, 0.03]], B)),
  fin([[0.25, -3.4, 0.5, 0.05], [1.4, -3.75, 0.35, 0.035], [1.7, -3.85, 0.2, 0.025]], B),
  ...pair((s) => [
    body([[2.4, -1.3, 0.05, 0.05], [2.0, -1.3, 0.22, 0.2], [0.5, -1.32, 0.25, 0.24], [-1.5, -1.25, 0.12, 0.12]], { x: s * 1.4, ...B }),   // the floats
    ...[1.3, -0.4].flatMap((z) => [beam([s * 1.4, -1.12, z], [s * 1.4, 0.48, z - 0.2], 0.08, S), beam([s * 1.4, -1.12, z], [s * 0.3, -0.25, z], 0.07, S)]),
  ]),
  body([[1.8, -0.78, 0.04, 0.04], [1.4, -0.78, 0.28, 0.28], [-0.9, -0.78, 0.28, 0.28], [-1.7, -0.78, 0.1, 0.1]], B),    // the 1000 kg bomb
  ...[0, X].map((r) => P.box(0.02, 0.6, 0.35, { y: -0.78, z: -1.55, rz: r + X / 2, ...B })),
  P.cyl(0.015, 0.015, 0.5, { z: 4.2, rx: X, ...S }, 6),                                                        // the pitot
], 8.0) }));

// ---------------------------------------------------------------- PSN-2: smaller and cleaner: a boat-hull fuselage, the mid wing with its tip floats, the twin-fin tail

export const buildRfPSN2 = vehicle(() => ({ hull: fit([
  body([[3.25, 0, 0.04, 0.04], [2.85, -0.02, 0.3, 0.34], [1.5, -0.04, 0.42, 0.5, 3], [-0.2, -0.02, 0.4, 0.48, 3], [-2.3, 0.15, 0.17, 0.2], [-3.1, 0.22, 0.05, 0.06]], B),
  P.box(0.5, 0.1, 0.12, { y: -0.47, z: -0.2, ...B }),                                                          // the hull's step
  ...pair((s) => surface([[s * 0.3, 0.05, 0.3, 0.7, 0.1], [s * 2.75, 0.2, 0.05, 0.38, 0.045]], B)),
  ...pair((s) => [body([[0.75, -0.5, 0.03, 0.03], [0.5, -0.5, 0.1, 0.1], [-0.4, -0.48, 0.08, 0.07]], { x: s * 2.4, ...B }),
    beam([s * 2.4, -0.42, 0.15], [s * 2.4, 0.17, 0.1], 0.05, S)]),                                           // the tip floats
  surface([[-1.05, 0.22, -2.8, 0.3, 0.03], [0, 0.24, -2.85, 0.34, 0.04], [1.05, 0.22, -2.8, 0.3, 0.03]], B),
  ...pair((s) => fin([[-0.15, -2.8, 0.32, 0.03, s * 1.0], [0.25, -2.8, 0.36, 0.035, s * 1.0], [0.75, -2.9, 0.22, 0.025, s * 1.0]], B)),
  P.cyl(0.12, 0.12, 0.03, { y: -0.04, z: 3.0, rx: X, color: DARK }, 10),                                       // the warhead's fuze plate
  P.cyl(0.015, 0.015, 0.45, { y: 0.1, z: 3.2, rx: X, ...S }, 6),
], 6.5) }));

// ---------------------------------------------------------------- UPAB (planned): a heavy bomb, its folding wings swung out on hinges over the back, the boxed tail and a twin-fin tailplane

export const buildRfUPAB = vehicle(() => ({ hull: fit([
  body([[2.0, 0, 0.04, 0.04], [1.7, 0, 0.22, 0.22], [1.1, 0, 0.33, 0.33], [-0.8, 0, 0.33, 0.33], [-1.5, 0, 0.19, 0.19], [-1.95, 0, 0.1, 0.1]], B, 18),
  P.cyl(0.05, 0.07, 0.12, { z: 2.04, rx: X, ...S }, 8), P.box(0.06, 0.1, 0.3, { y: 0.33, z: 0.9, ...S }),       // the fuze, the suspension lug
  P.box(0.5, 0.12, 0.9, { y: 0.34, z: 0.1, ...B }),                                                            // the wing saddle
  ...pair((s) => [P.cyl(0.05, 0.05, 0.7, { x: s * 0.22, y: 0.42, z: 0.1, rx: X, ...S }, 8),                  // the hinge knuckles
    surface([[s * 0.22, 0.42, 0.1, 0.38, 0.045], [s * 1.75, 0.46, -0.05, 0.24, 0.025]], B),
    beam([s * 0.25, 0.0, -0.1], [s * 0.9, 0.42, -0.05], 0.04, S)]),                                           // the folding struts
  ...[X / 2, 1.5 * X].map((r) => P.box(0.025, 0.64, 0.42, { z: -1.75, rz: r, ...B })),         // the cruciform tail fins
  P.torus(0.31, 0.035, { z: -1.75, ...B }, 18),                                                              // the boxed tail's ring
  ...pair((s) => [surface([[s * 0.2, 0, -1.55, 0.2, 0.03], [s * 0.85, 0, -1.62, 0.15, 0.02]], B),
    fin([[-0.22, -1.62, 0.17, 0.02, s * 0.85], [0.22, -1.65, 0.13, 0.015, s * 0.85]], B)]),
], 4.0) }));

// ================================================================ atomic bombs (planned), in flight (sow42Bomb.js: the shared parts; the axis on y = 0)

// ---------------------------------------------------------------- RDS-1 (planned): 3.3 m, the Fat-Man-like teardrop, four nose fuzes, the bolted equator, the ring tail on a fin cross

const RDS1 = [[1.65, 0.26], [1.6, 0.42], [1.45, 0.6], [1.2, 0.71], [0.85, 0.75], [0.45, 0.75], [0.05, 0.68], [-0.35, 0.52], [-0.75, 0.33], [-1.1, 0.2], [-1.25, 0.17]];
export const buildRfRDS1 = vehicle(() => ({ hull: fit([
  NB.casing(RDS1, B),
  P.cyl(0.27, 0.27, 0.04, { z: 1.65, rx: X, ...S }, 24),
  ...[0, 1, 2, 3].map((k) => NB.fuze(Math.cos(k * X) * 0.16, Math.sin(k * X) * 0.16, 1.6, 0.13, 0.04)),        // the contact fuzes
  NB.flange(RDS1, 0.65), NB.band(RDS1, -0.35, 0.04),
  NB.lug(RDS1, 0.85), NB.lug(RDS1, 0.3),
  NB.ring(0.6, 0.55, -1.3, B, 0.035), NB.cross(0.6, 0.55, -1.3, B),
  P.cyl(0.17, 0.13, 0.06, { z: -1.27, rx: X, ...S }, 14),
], 3.3) }));

// ---------------------------------------------------------------- RDS-2 (planned): 3.3 m, a slimmer casing, the pointed nose with its fuze probe, a deeper ring tail on eight fins

const RDS2 = [[1.65, 0.05], [1.58, 0.22], [1.42, 0.45], [1.15, 0.62], [0.8, 0.7], [0.35, 0.7], [-0.05, 0.64], [-0.45, 0.48], [-0.85, 0.3], [-1.15, 0.19], [-1.3, 0.16]];
export const buildRfRDS2 = vehicle(() => ({ hull: fit([
  NB.casing(RDS2, B),
  NB.fuze(0, 0, 1.6, 0.16, 0.05), NB.band(RDS2, 1.15, 0.05),
  NB.flange(RDS2, 0.55, 20), NB.band(RDS2, -0.45, 0.04),
  NB.lug(RDS2, 0.75), NB.lug(RDS2, 0.15),
  P.box(0.02, 0.26, 0.34, { x: 0.68, z: 0.15, ...D }),                                                        // the inspection hatch
  NB.ring(0.56, 0.62, -1.38, B, 0.035), NB.cross(0.56, 0.62, -1.38, B), NB.cross(0.56, 0.62, -1.38, B, X / 2),
  P.cyl(0.16, 0.12, 0.06, { z: -1.32, rx: X, ...S }, 14),
], 3.3) }));

// ---------------------------------------------------------------- RDS-3 (planned): 3.4 m, slim and long, the ogive nose, three bands, swept fins through a small ring, two aerials

const RDS3 = [[1.7, 0.04], [1.62, 0.16], [1.45, 0.34], [1.15, 0.5], [0.8, 0.57], [-0.3, 0.57], [-0.6, 0.5], [-1.0, 0.32], [-1.3, 0.2], [-1.42, 0.17]];
export const buildRfRDS3 = vehicle(() => ({ hull: fit([
  NB.casing(RDS3, B),
  NB.fuze(0, 0, 1.66, 0.14, 0.04),
  NB.band(RDS3, 1.15, 0.04), NB.band(RDS3, 0.8, 0.05), NB.band(RDS3, -0.3, 0.05),
  NB.lug(RDS3, 0.5), NB.lug(RDS3, -0.1),
  ...pair((s) => NB.strut([s * 0.53, 0.12, -0.4], [s * 0.68, 0.24, -0.75], 0.012)),
  NB.fins(4, -1.12, NB.rAt(RDS3, -1.12), 0.34, 0.26, 0.12, 0.35, B),
  NB.ring(0.48, 0.36, -1.42, B),
  P.cyl(0.17, 0.12, 0.06, { z: -1.44, rx: X, ...S }, 14),
], 3.4) }));
