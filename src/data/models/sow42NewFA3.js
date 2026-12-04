// State of War: 1942's Allied railway guns and glide bombs, scaled to their catalog lengths (z forward, y up, x to
// the right; the railway guns stand on a short piece of track on y = 0, the glide bombs fly round y = 0):
//   buildFaBL12Rail    BL 12-inch railway howitzer: a short fat howitzer at 45° on a turntable top carriage, a
//                      plain girder wagon on two 2-axle bogies, side outriggers to the ground, a shell crane
//   buildFaBL18Rail    BL 18-inch railway howitzer: a huge howitzer between tall cheeks on a fish-belly girder,
//                      two 4-axle bogies, the crew's round-roofed housing over the rear
//   buildFaM1920Rail   14-inch M1920 railway gun: the long 50-calibre gun at 28° on a tall top carriage, the girder
//                      on span bolsters over four 2-axle bogies, a loading platform behind the breech
//   buildFaGB1         GB-1: a 2,000 lb bomb under a small glider wing with twin booms to a twin-fin tail
//   buildFaAzon        Azon VB-1: a 1,000 lb bomb with the radio-steered cruciform tail in its octagonal box
//   buildFaBat         Bat: a small winged glider, the radar in its round nose, endplate fins, the tail windmill
//   buildFaLittleBoy, buildFaFatMan, buildFaMkIII   the atomic bombs: the gun-type cylinder, the egg on its strutted box
//                      tail, the refined egg with fin plates in the box
import { P, merge, pair, grime, limb } from '../units/geometry.js';
import { vehicle } from './support.js';
import { body, surface, fin } from './airKit.js';
import { STEEL, C } from './sow42Detail.js';
import * as NB from './sow42Bomb.js';

const BODY = 0x6a6a4a, HOLE = 0x1c1d18, WOOD = 0x5a4a32, RADOME = 0x8a887c;
const PI = Math.PI, HP = PI / 2, D = PI / 180;
const cam = (o = {}) => ({ color: BODY, ...C, ...o });
const B = (w, h, d, o) => P.box(w, h, d, cam(o));
const S = (w, h, d, o) => P.box(w, h, d, { color: STEEL, ...o });
const tube = (z0, z1, r0, r1 = r0, o = {}, n = 16) => P.cyl(r1, r0, z1 - z0, cam({ ...o, z: (z0 + z1) / 2, rx: HP }), n);
const stube = (z0, z1, r, o = {}, n = 12) => P.cyl(r, r, z1 - z0, { color: STEEL, ...o, z: (z0 + z1) / 2, rx: HP }, n);
const pinX = (x0, x1, y, z, r, o = {}) => P.cyl(r, r, x1 - x0, { color: STEEL, ...o, x: (x0 + x1) / 2, y, z, rz: HP }, 12);
const beam = (a, b, w, h, o = {}) => limb(a, b, [[0, w / 2, h / 2, 8], [1, w / 2, h / 2, 8]], cam(o), 8);
const rod = (a, b, r, o = { color: STEEL }) => limb(a, b, [[0, r, r, 2], [1, r, r, 2]], o, 8);
/** Merge and scale the model uniformly to its real overall length L (z extent). */
function fit(parts, L) {
  const g = merge(parts.flat(Infinity));
  g.computeBoundingBox();
  const k = L / (g.boundingBox.max.z - g.boundingBox.min.z);
  g.scale(k, k, k);
  g.computeBoundingSphere();
  return g;
}

// ================================================================ railway parts

const RT = 0.33, GA = 0.7175;   // rail top, half the standard gauge
/** Straight track from z0 to z1: sleepers and two flat-bottomed rails. */
function track(z0, z1) {
  const len = z1 - z0, zc = (z0 + z1) / 2, n = Math.max(2, Math.round(len / 0.7));
  return [
    ...Array.from({ length: n }, (_, k) => P.box(2.6, 0.16, 0.24, { y: 0.08, z: z0 + 0.12 + (k * (len - 0.24)) / (n - 1), color: WOOD, surf: 'deck' })),
    ...pair((s) => [S(0.15, 0.04, len, { x: s * GA, y: 0.18, z: zc }), S(0.075, 0.13, len, { x: s * GA, y: 0.265, z: zc })]).flat(),
  ];
}
function wheelset(z, r) {
  const y = RT + r;
  return [
    pinX(-1.06, 1.06, y, z, 0.08),
    ...pair((s) => [
      P.cyl(r, r, 0.14, { x: s * GA, y, z, rz: HP, color: STEEL }, 20),
      P.cyl(r + 0.035, r + 0.035, 0.03, { x: s * (GA - 0.085), y, z, rz: HP, color: STEEL }, 20),   // the flange
      P.cyl(r * 0.35, r * 0.35, 0.18, { x: s * GA, y, z, rz: HP, color: HOLE }, 12),
    ]).flat(),
  ];
}
/** A bogie of n axles at z: outside frames with axle boxes and springs, the bolster on top. Returns { top, parts }. */
function bogie(z, n, pitch, r) {
  const y = RT + r, fh = 0.5, len = (n - 1) * pitch + 2 * r + 0.5, top = y + fh / 2 + 0.22;
  const zs = Array.from({ length: n }, (_, k) => z + (k - (n - 1) / 2) * pitch);
  return { top, parts: [
    ...zs.map((zz) => wheelset(zz, r)),
    ...pair((s) => [
      B(0.12, fh, len, { x: s * 0.98, y, z }),
      ...zs.map((zz) => S(0.24, 0.3, 0.34, { x: s * 0.98, y, z: zz })),                                         // the axle boxes
      ...zs.map((zz) => S(0.1, 0.06, 0.9, { x: s * 1.06, y: y + fh / 2 - 0.05, z: zz })),                     // the leaf springs
    ]),
    B(2.2, 0.22, 0.7, { y: y + fh / 2 + 0.11, z }),
    pinX(-1.1, 1.1, y - fh / 2 + 0.06, z, 0.05),                                                                // the brake beam
  ] };
}
/** A plate girder from z0 to z1, bottom at yb, h deep, w wide: flanges and stiffeners on the sides, buffers at the ends. */
function girder(z0, z1, yb, h, w = 2.4) {
  const len = z1 - z0, zc = (z0 + z1) / 2, n = Math.round(len / 0.9);
  return [
    B(w, h, len, { y: yb + h / 2, z: zc }),
    ...pair((s) => [
      B(0.1, 0.08, len, { x: s * (w / 2 + 0.03), y: yb + h - 0.04, z: zc }),
      B(0.1, 0.08, len, { x: s * (w / 2 + 0.03), y: yb + 0.04, z: zc }),
      ...Array.from({ length: n + 1 }, (_, k) => B(0.06, h - 0.16, 0.1, { x: s * (w / 2 + 0.02), y: yb + h / 2, z: z0 + 0.1 + (k * (len - 0.2)) / n })),
      ...[z0, z1].map((ze) => [stube(ze - (ze < zc ? 0.45 : -0.0), ze + (ze < zc ? 0 : 0.45), 0.13, { x: s * 0.85, y: yb + 0.35 }),
        P.cyl(0.22, 0.22, 0.05, { x: s * 0.85, y: yb + 0.35, z: ze + (ze < zc ? -0.45 : 0.45), rx: HP, color: STEEL }, 14)]),   // the buffers
    ]),
    ...[z0, z1].map((ze) => S(0.22, 0.2, 0.4, { y: yb + 0.35, z: ze + (ze < zc ? -0.15 : 0.15) })),               // the couplers
  ];
}
/** A pivot plate between a bogie's (or span bolster's) top y and what sits on it. */
const pivot = (y, z) => P.cyl(0.45, 0.45, 0.12, { y: y + 0.06, z, color: STEEL }, 16);
/** A hand rail along z at x from z0 to z1 on a deck at y. */
function railing(x, y, z0, z1, h = 0.9) {
  const n = Math.max(1, Math.round((z1 - z0) / 1.2));
  return [
    ...Array.from({ length: n + 1 }, (_, k) => S(0.05, h, 0.05, { x, y: y + h / 2, z: z0 + (k * (z1 - z0)) / n })),
    S(0.05, 0.05, z1 - z0, { x, y: y + h, z: (z0 + z1) / 2 }), S(0.04, 0.04, z1 - z0, { x, y: y + h * 0.5, z: (z0 + z1) / 2 }),
  ];
}
/**
 * The ordnance, trunnions at the origin, the bore along +z: the barrel from the breech (back) to the muzzle (len),
 * the cradle round it with recoil cylinders over it, the trunnion pins out to ±(rB + 0.45).
 */
function ordnance({ len, back, rB, rM, cradle, hoop = 0.55 }) {
  return [
    tube(-back, len * hoop, rB, rB * 0.9, {}, 18),
    tube(len * hoop - 0.3, len * hoop, rB * 0.97, rB * 0.97, {}, 18),                                           // the hoop's step
    tube(len * hoop, len - 0.45, rB * 0.8, rM, {}, 16),
    tube(len - 0.45, len, rM * 1.18, rM * 1.12, {}, 16),                                                        // the muzzle swell
    P.cyl(rM * 0.62, rM * 0.62, 0.02, { z: len + 0.005, rx: HP, color: HOLE, surf: 'metal' }, 14),
    S(rB * 1.7, rB * 1.7, 0.5, { z: -back - 0.2 }), S(0.12, rB * 1.2, 0.12, { x: rB * 0.6, z: -back - 0.5 }),  // the breech block, its lever
    B(rB * 2 + 0.3, rB * 2 + 0.25, cradle, { z: cradle * 0.15 }),
    ...pair((s) => stube(-0.4, cradle * 0.7, 0.13, { x: s * rB * 0.5, y: rB + 0.2 })),                         // the recoil cylinders
    pinX(-(rB + 0.45), rB + 0.45, 0, 0, 0.2),
  ];
}
/** Parts built round the trunnions (at the origin) raised a and set at (y, z). */
const raise = (a, y, z, parts) => parts.flat(Infinity).map((g) => g.rotateX(-a).translate(0, y, z));

// ---------------------------------------------------------------- BL 12-inch railway howitzer
export const buildFaBL12Rail = vehicle(() => {
  const bg = [-4.0, 4.0].map((z) => bogie(z, 2, 1.65, 0.42)), yb = bg[0].top + 0.12, h = 1.0, deck = yb + h;
  const rB = 0.45, tz = -1.2, ty = deck + 2.1, cw = rB + 0.15;
  return { hull: grime(fit([
    track(-6.3, 6.3),
    bg.map((b, i) => [b.parts, pivot(b.top, [-4.0, 4.0][i])]),
    girder(-5.7, 5.5, yb, h),
    P.cyl(1.7, 1.8, 0.2, { y: deck + 0.1, z: tz, color: STEEL }, 24),                                            // the turntable
    B(2.4, 0.3, 3.0, { y: deck + 0.35, z: tz }),
    ...pair((s) => B(0.25, ty + 0.45 - deck - 0.5, 2.2, { x: s * (cw + 0.125), y: (ty + 0.45 + deck + 0.5) / 2, z: tz })), // the cheeks
    ...pair((s) => beam([s * (cw + 0.125), deck + 0.6, tz + 1.4], [s * (cw + 0.125), ty - 0.1, tz + 0.5], 0.22, 0.2)),
    raise(45 * D, ty, tz, ordnance({ len: 5.2, back: 1.3, rB, rM: 0.3, cradle: 2.2 })),
    ...pair((s) => [-3.2, 1.6].map((z) => [                                                                   // the outriggers
      beam([s * 1.1, yb + 0.3, z], [s * 2.6, 0.12, z], 0.22, 0.22),
      S(0.6, 0.08, 0.6, { x: s * 2.6, y: 0.04, z }), S(0.1, 0.5, 0.1, { x: s * 2.6, y: 0.3, z }),
    ])),
    S(0.4, 0.15, 0.4, { x: 0.8, y: deck + 0.075, z: -4.9 }),
    P.cyl(0.1, 0.12, 2.4, { x: 0.8, y: deck + 1.2, z: -4.9, color: STEEL }, 10),                                // the shell crane
    rod([0.8, deck + 2.3, -4.9], [0.3, deck + 2.0, -3.3], 0.07), S(0.03, 0.7, 0.03, { x: 0.3, y: deck + 1.65, z: -3.3 }),
    P.cyl(0.18, 0.18, 0.7, { x: 0.3, y: deck + 0.95, z: -3.3, color: STEEL }, 10),                              // a shell on the hook
    ...pair((s) => railing(s * 1.15, deck, -5.6, -3.0)),
    ...pair((s) => railing(s * 1.15, deck, 2.0, 5.4)),
  ], 13.0), 1.6, 0.25) };
});

// ---------------------------------------------------------------- BL 18-inch railway howitzer
export const buildFaBL18Rail = vehicle(() => {
  const bz = [-8.6, 8.6], bg = bz.map((z) => bogie(z, 4, 1.5, 0.45)), yb = bg[0].top + 0.12, h = 1.1, deck = yb + h;
  const rB = 0.62, tz = -2.4, ty = deck + 2.3, cw = rB + 0.15;
  return { hull: grime(fit([
    track(-12.2, 12.2),
    bg.map((b, i) => [b.parts, pivot(b.top, bz[i])]),
    girder(-11.6, 11.4, yb, h),
    B(2.0, yb - 0.6, 8.0, { y: (yb + 0.6) / 2 + 0.02, z: 0 }),                                                  // the fish belly
    ...pair((s) => B(2.0, 0.55, 1.8, { y: yb - 0.18, z: s * 4.7, rx: -s * 0.32 })),
    ...pair((s) => [-3.0, -1.0, 1.0, 3.0].map((z) => B(0.06, yb - 0.7, 0.1, { x: s * 1.02, y: (yb + 0.6) / 2, z }))),
    ...pair((s) => [
      B(0.3, ty + 0.5 - deck, 4.6, { x: s * (cw + 0.15), y: (ty + 0.5 + deck) / 2, z: tz }),                 // the cheeks
      beam([s * (cw + 0.15), deck + 0.2, tz + 4.0], [s * (cw + 0.15), ty - 0.2, tz + 1.8], 0.28, 0.3),
      beam([s * (cw + 0.15), deck + 0.2, tz - 3.6], [s * (cw + 0.15), ty - 0.3, tz - 1.8], 0.28, 0.3),
    ]),
    raise(38 * D, ty, tz, ordnance({ len: 8.0, back: 1.6, rB, rM: 0.42, cradle: 3.2 })),
    // the crew's housing over the rear: round roof, windows, a door at the back
    B(2.6, 2.2, 4.6, { y: deck + 1.1, z: -9.1 }),
    P.cyl(1.3, 1.3, 4.6, cam({ y: deck + 2.2, z: -9.1, rx: HP, sz: 0.4 }), 20),
    ...pair((s) => [-10.4, -8.9, -7.6].map((z) => P.box(0.04, 0.5, 0.7, { x: s * 1.3, y: deck + 1.5, z, color: HOLE }))),
    P.box(0.8, 1.7, 0.04, { y: deck + 0.85, z: -11.41, color: HOLE }),
    P.cyl(0.12, 0.12, 0.6, { x: 0.7, y: deck + 2.9, z: -10.2, color: STEEL }, 10),                              // the stove pipe
    ...pair((s) => railing(s * 1.15, deck, -6.6, -4.6)),
    ...pair((s) => railing(s * 1.15, deck, 1.0, 11.2)),
    ...[2.6, 3.2].map((z) => P.cyl(0.3, 0.3, 1.0, { x: 0.6, y: deck + 0.5, z, color: STEEL }, 12)),             // shells by the cheeks
  ], 25.0), 1.6, 0.25) };
});

// ---------------------------------------------------------------- 14-inch M1920 railway gun
export const buildFaM1920Rail = vehicle(() => {
  const bz = [-13.4, -9.6, 9.6, 13.4], bg = bz.map((z) => bogie(z, 2, 1.75, 0.46)), bt = bg[0].top;
  const sb = bt + 0.45, yb = sb + 0.12, h = 1.4, deck = yb + h;
  const rB = 0.55, tz = -3.0, ty = deck + 2.3, cw = rB + 0.15;
  return { hull: grime(fit([
    track(-15.6, 15.6),
    bg.map((b) => b.parts),
    ...pair((s) => [B(2.3, 0.45, 6.6, { y: bt + 0.225, z: s * 11.5 }), pivot(sb, s * 11.5)]),                    // the span bolsters
    girder(-14.4, 14.4, yb, h),
    B(2.7, 0.35, 6.0, { y: deck + 0.175, z: tz }),                                                               // the top carriage
    ...pair((s) => [
      B(0.3, ty + 0.5 - deck - 0.35, 3.4, { x: s * (cw + 0.15), y: (ty + 0.5 + deck + 0.35) / 2, z: tz }),
      beam([s * (cw + 0.15), deck + 0.4, tz + 2.9], [s * (cw + 0.15), ty - 0.2, tz + 1.4], 0.26, 0.26),
      beam([s * (cw + 0.15), deck + 0.4, tz - 2.9], [s * (cw + 0.15), ty - 0.2, tz - 1.4], 0.26, 0.26),
      S(0.2, 0.5, 5.6, { x: s * 1.2, y: deck + 0.25, z: tz }),                                                  // the slide rails
    ]),
    raise(28 * D, ty, tz, ordnance({ len: 15.5, back: 2.2, rB, rM: 0.33, cradle: 3.4, hoop: 0.4 })),
    // the loading platform behind the breech: a raised deck on legs, the shell tray, ladders, rails
    B(2.6, 0.12, 4.2, { y: deck + 1.4, z: -9.6 }),
    ...pair((s) => [-11.4, -7.8].map((z) => S(0.14, 1.34, 0.14, { x: s * 1.1, y: deck + 0.67, z }))),
    S(0.5, 0.12, 2.2, { y: deck + 1.52, z: -6.9, rx: -0.38 }),                                                // the shell tray
    ...pair((s) => railing(s * 1.25, deck + 1.46, -11.6, -7.6)),
    ...pair((s) => railing(s * 1.15, deck, 3.0, 14.0)),
    ...[-10.9, -10.4].map((z) => P.cyl(0.18, 0.18, 1.6, { y: deck + 1.46 + 0.18, z, rz: HP, color: STEEL }, 12)), // shells on the platform
  ], 32.0), 1.6, 0.25) };
});

// ================================================================ glide bombs

/** A bomb body along z from the nose n to the tail t, radius r (fuze at the nose, lugs on top). */
const bomb = (n, t, r, c) => [
  body([[n, 0, 0.03, 0.03], [n - r * 0.4, 0, r * 0.62, r * 0.62], [n - r * 1.2, 0, r * 0.97, r * 0.97], [n - r * 2.2, 0, r, r], [t + (n - t) * 0.32, 0, r * 0.95, r * 0.95], [t + r * 0.5, 0, r * 0.45, r * 0.45], [t, 0, r * 0.3, r * 0.3]], c, 18),
  stube(n - 0.02, n + 0.06, 0.035), P.box(0.08, 0.06, 0.14, { y: r * 0.98, z: (n + t) / 2 + 0.25, color: STEEL }),
  P.cyl(r * 1.02, r * 1.02, 0.06, { z: n - r * 2.2, rx: HP, color: STEEL }, 18),                               // the band
];

// ---------------------------------------------------------------- GB-1
export const buildFaGB1 = vehicle(() => {
  const c = cam(), wy = 0.58, bx = 0.72;
  return { hull: fit([
    bomb(1.75, -0.95, 0.3, c),
    ...[PI / 4, -PI / 4].map((rz) => P.box(0.78, 0.02, 0.42, cam({ z: -0.78, rz }))),                          // the bomb's tail fins
    B(0.14, 0.34, 0.7, { y: 0.42, z: 0.3 }),                                                                     // the pylon
    surface([[-1.85, wy + 0.05, 0.25, 0.27, 0.025], [-0.6, wy, 0.3, 0.4, 0.045], [0.6, wy, 0.3, 0.4, 0.045], [1.85, wy + 0.05, 0.25, 0.27, 0.025]], c),
    ...pair((s) => [
      rod([s * 0.2, 0.12, 0.35], [s * 1.0, wy, 0.3], 0.025),                                                    // the struts
      body([[0.62, wy, 0.04, 0.04], [0.45, wy, 0.065, 0.065], [-1.6, wy, 0.055, 0.055], [-1.85, wy, 0.04, 0.04]], { x: s * bx, ...c }, 10), // the booms
      fin([[wy - 0.22, -1.62, 0.15, 0.02, s * bx], [wy, -1.66, 0.19, 0.025, s * bx], [wy + 0.36, -1.76, 0.12, 0.018, s * bx]], c),
    ]),
    surface([[-bx, wy, -1.66, 0.16, 0.02], [bx, wy, -1.66, 0.16, 0.02]], c),
  ], 3.6) };
});

// ---------------------------------------------------------------- Azon VB-1
export const buildFaAzon = vehicle(() => {
  const c = cam(), R = 0.36, tz = -1.05, td = 0.52;
  return { hull: fit([
    bomb(1.45, -0.62, 0.24, c),
    tube(-1.38, -0.6, 0.12, 0.08),                                                                               // the Azon tail unit's body
    P.box(2 * R, 0.025, td, cam({ z: tz })), P.box(0.025, 2 * R, td, cam({ z: tz })),                          // the cruciform fins
    ...Array.from({ length: 8 }, (_, k) => {                                                                     // the octagonal box
      const t = (k * PI) / 4;
      return P.box(2 * R * Math.tan(PI / 8) + 0.01, 0.02, td, cam({ x: Math.cos(t) * R, y: Math.sin(t) * R, z: tz, rz: t - HP }));
    }),
    ...[0, HP, PI, -HP].map((t) => S(0.2, 0.02, 0.14, { x: Math.cos(t) * 0.22, y: Math.sin(t) * 0.22, z: tz - td / 2 - 0.06, rz: t })), // the rudders
    stube(-1.5, -1.38, 0.07), P.cyl(0.05, 0.05, 0.02, { z: -1.51, rx: HP, color: 0xb8b0a0, surf: 'glass' }, 10), // the gyro case, the tracking flare
  ], 3.6) };
});

// ---------------------------------------------------------------- Bat
export const buildFaBat = vehicle(() => {
  const c = cam(), wy = 0.2, tx = 0.66;
  return { hull: fit([
    body([[1.05, 0, 0.29, 0.31], [0.4, 0.02, 0.31, 0.33], [-0.6, 0.04, 0.27, 0.28], [-1.3, 0.06, 0.15, 0.15], [-1.62, 0.07, 0.06, 0.06]], c, 16),
    body([[1.8, 0, 0.02, 0.02], [1.75, 0, 0.14, 0.14], [1.6, 0, 0.25, 0.25], [1.35, 0, 0.3, 0.31], [1.03, 0, 0.29, 0.31]], { color: RADOME, surf: 'cloth' }, 16), // the radar nose
    surface([[-1.5, wy + 0.06, 0.0, 0.24, 0.025], [-0.3, wy, 0.15, 0.42, 0.05], [0.3, wy, 0.15, 0.42, 0.05], [1.5, wy + 0.06, 0.0, 0.24, 0.025]], c),
    surface([[-tx, 0.08, -1.45, 0.17, 0.018], [tx, 0.08, -1.45, 0.17, 0.018]], c),
    ...pair((s) => fin([[-0.12, -1.44, 0.15, 0.018, s * tx], [0.08, -1.46, 0.19, 0.02, s * tx], [0.38, -1.52, 0.12, 0.015, s * tx]], c)), // the endplate fins
    P.box(0.3, 0.05, 0.3, { y: -0.3, z: 0.2, color: STEEL }),                                                    // the release lug
    stube(-1.73, -1.6, 0.03), P.box(0.5, 0.03, 0.06, { z: -1.73, rz: 0.4, color: STEEL }),                     // the windmill generator
  ], 3.6) };
});

// ================================================================ atomic bombs (sow42Bomb.js: the shared parts; the axis on y = 0)

// ---------------------------------------------------------------- Little Boy: 3.0 m, 0.71 m across, the long gun-type casing, the box tail
const LB = [[1.5, 0.12], [1.47, 0.24], [1.4, 0.32], [1.3, 0.355], [0.3, 0.355], [0.28, 0.345], [-0.55, 0.345], [-0.75, 0.3], [-1.05, 0.18], [-1.15, 0.15]];
export const buildFaLittleBoy = vehicle(() => {
  const c = cam();
  return { hull: fit([
    NB.casing(LB, c),
    P.cyl(0.13, 0.13, 0.03, { z: 1.5, rx: HP, color: STEEL }, 14),                                              // the nose plug
    NB.band(LB, 1.3, 0.05), NB.band(LB, 0.29, 0.06), NB.band(LB, -0.55, 0.04),
    NB.lug(LB, 0.2),
    S(0.02, 0.2, 0.32, { x: 0.35, z: 0.8 }), S(0.02, 0.16, 0.22, { x: -0.345, z: -0.2 }),                        // the access plates
    ...pair((s) => [S(0.05, 0.05, 0.1, { x: s * 0.34, y: 0.06, z: -0.42 }), NB.strut([s * 0.35, 0.07, -0.42], [s * 0.47, 0.2, -0.78], 0.012)]), // the Archie aerials
    NB.boxTail(0.35, 0.46, -1.27, c), NB.cross(0.35 * Math.SQRT2 + 0.02, 0.46, -1.27, c, PI / 4),
    stube(-1.19, -1.13, 0.12),
  ], 3.0) };
});

// ---------------------------------------------------------------- Fat Man: 3.25 m, 1.52 m across, the egg, the four nose fuzes, the bolted equator, the box tail on its bracing struts
const FM = [[1.64, 0.3], [1.6, 0.45], [1.45, 0.62], [1.2, 0.72], [0.9, 0.76], [0.5, 0.76], [0.15, 0.72], [-0.2, 0.6], [-0.5, 0.42], [-0.75, 0.28], [-1.0, 0.2], [-1.05, 0.18]];
export const buildFaFatMan = vehicle(() => {
  const c = cam(), a = 0.74, rot = (p, t) => [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t), p[2]];
  return { hull: fit([
    NB.casing(FM, c),
    P.cyl(0.31, 0.31, 0.04, { z: 1.65, rx: HP, color: STEEL }, 24),
    ...pair((s) => pair((u) => NB.fuze(s * 0.18, u * 0.18, 1.6, 0.13, 0.04))),                                 // the four contact fuzes
    NB.flange(FM, 0.7), NB.band(FM, -0.2, 0.04),
    NB.lug(FM, 0.9), NB.lug(FM, 0.35),
    ...pair((s) => NB.strut([s * 0.38, 0.38, -0.3], [s * 0.5, 0.55, -0.66], 0.012)),
    NB.boxTail(a, 0.6, -1.33, c, 0.03),
    ...[0, 1, 2, 3].flatMap((k) => pair((s) => NB.strut(rot([0.32, s * 0.12, -0.6], k * HP), rot([a, s * 0.45, -1.13], k * HP), 0.025))), // the bracing struts
    stube(-1.08, -1.02, 0.17),
  ], 3.25) };
});

// ---------------------------------------------------------------- Mk III: Fat Man refined, 3.25 m: one nose fuze, two bolted joints, the box tail on fin plates
const MK3 = [[1.64, 0.28], [1.6, 0.44], [1.45, 0.62], [1.2, 0.73], [0.9, 0.76], [0.5, 0.76], [0.1, 0.71], [-0.3, 0.56], [-0.65, 0.38], [-0.95, 0.25], [-1.2, 0.17], [-1.25, 0.15]];
export const buildFaMkIII = vehicle(() => {
  const c = cam(), a = 0.72;
  return { hull: fit([
    NB.casing(MK3, c),
    P.cyl(0.3, 0.3, 0.04, { z: 1.65, rx: HP, color: STEEL }, 24), NB.fuze(0, 0, 1.64, 0.12, 0.06),
    ...pair((s) => P.cyl(0.035, 0.035, 0.05, { x: s * 0.18, z: 1.67, rx: HP, color: HOLE }, 8)),             // the barometric ports
    NB.flange(MK3, 0.7, 16), NB.flange(MK3, -0.3, 16),
    NB.lug(MK3, 0.95), NB.lug(MK3, 0.3),
    S(0.02, 0.28, 0.36, { x: 0.735, z: 0.3 }),                                                                   // the hatch
    NB.boxTail(a, 0.5, -1.38, c, 0.03), NB.cross(a * Math.SQRT2 + 0.02, 0.5, -1.38, c, PI / 4), NB.cross(a, 0.3, -1.48, c),
    stube(-1.28, -1.22, 0.14),
  ], 3.25) };
});
