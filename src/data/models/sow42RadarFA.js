// State of War: 1942's radar stations for the Allies (free_alliance), in the guns' part style (sow42GunsFA.js), each
// from the real set's dimensions (z forward: the way the antenna looks, y up, the ground at y = 0):
//   SCR-270   the mobile early-warning set: the 'bedspring' array of 4 × 8 dipoles before its reflector screen,
//             on the turning lattice pedestal of its K-22 trailer set down on outriggers; the K-30 operating van
//   SCR-584   the K-78 van with the 6 ft dish raised out of its roof well on the mast, its feed on a rod
//   AN/CPS-1  MEW: the two 25 × 8 ft parabolic-cylinder reflectors stacked on the turntable, their line feeds on
//             struts, over the equipment shelter
// The antennas are the turret (they turn). Parts that take the doctrine's camouflage are cam(). No markings.
import { P, merge, pair, grime, limb } from '../units/geometry.js';
import { vehicle } from './support.js';
import { STEEL, DARK, GLASS, RUBBER, C } from './sow42Detail.js';

const BODY = 0x6a6a4a, MESH = 0x56584e, PI = Math.PI, HP = PI / 2;
const cam = (o = {}) => ({ color: BODY, ...C, ...o });
const B = (w, h, d, o) => P.box(w, h, d, cam(o));
const S = (w, h, d, o) => P.box(w, h, d, { color: STEEL, ...o });
/** A round bar from a to b. */
const rod = (a, b, r, o = { color: STEEL }) => limb(a, b, [[0, r, r, 2], [1, r, r, 2]], o, 8);
/** A box girder from a to b, w × h. */
const beam = (a, b, w, h, o = cam()) => limb(a, b, [[0, w / 2, h / 2, 8], [1, w / 2, h / 2, 8]], o, 4);
/** A road wheel on an axle along x: the tyre, the disc, the hub. */
const wheel = (x, y, z, r, w) => [P.cyl(r, r, w, { x, y, z, rz: HP, color: RUBBER, surf: 'rubber' }, 18),
  P.cyl(r * 0.6, r * 0.6, w + 0.04, cam({ x, y, z, rz: HP }), 14), P.cyl(r * 0.15, r * 0.15, w + 0.12, { x, y, z, rz: HP, color: STEEL }, 8)];
/** A levelling jack at (x, z) up to `top`. */
const jack = (x, z, top, r = 0.2) => [P.cyl(r, r * 1.1, 0.06, { x, y: 0.03, z, color: STEEL }, 12), P.cyl(0.05, 0.05, top, { x, y: top / 2, z, color: STEEL }, 8),
  P.cyl(0.09, 0.09, top * 0.4, cam({ x, y: top * 0.8, z }), 10)];
/**
 * A box van on its chassis: body w × h × len standing from y0, its axles [z, …] (dual: twin wheels), the door at
 * the back with its steps, louvres on the sides, the corner jacks let down.
 */
function van({ w, h, len, y0, axles, r, z = 0, x = 0, cab = false }) {
  const zc = z, back = z - len / 2;
  return [
    B(w, h, len, { x, y: y0 + h / 2, z: zc }), B(w + 0.06, 0.06, len + 0.06, { x, y: y0 + h + 0.03, z: zc }),          // the body, its roof's rim
    S(w * 0.7, 0.2, len * 0.9, { x, y: y0 - 0.12, z: zc }),                                                             // the chassis under it
    ...axles.flatMap((az) => [S(w + 0.1, 0.1, 0.12, { x, y: r, z: az }), ...pair((s) => wheel(x + s * (w / 2 - 0.05), r, az, r, 0.28)).flat(),
      ...pair((s) => B(0.36, 0.03, r * 2.4, { x: x + s * (w / 2 - 0.05), y: r * 2 + 0.06, z: az })).flat()]),
    P.box(0.8, h * 0.8, 0.03, { x, y: y0 + h * 0.42, z: back - 0.015, color: DARK }), S(0.04, 0.04, 0.12, { x: x + 0.3, y: y0 + h * 0.45, z: back - 0.06 }), // the door, its handle
    ...[0.2, 0.45].map((y) => S(0.7, 0.04, 0.3, { x, y, z: back - 0.2 })), ...pair((s) => S(0.04, 0.6, 0.04, { x: x + s * 0.36, y: 0.35, z: back - 0.32 })).flat(), // the steps
    ...pair((s) => [0.2, 0.32, 0.44].map((k) => P.box(0.03, 0.05, 0.6, { x: x + s * (w / 2 + 0.01), y: y0 + h * (0.5 + k), z: zc + len * 0.25, color: DARK }))).flat(2), // the vents
    ...pair((s) => P.box(0.03, 0.4, 0.5, { x: x + s * (w / 2 + 0.01), y: y0 + h * 0.6, z: zc - len * 0.2, color: GLASS })).flat(), // the windows (blacked out)
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([sx, sz]) => jack(x + sx * (w / 2 - 0.1), zc + sz * (len / 2 - 0.25), y0 - 0.1, 0.15)),
    ...(cab ? [B(w, 1.1, 1.3, { x, y: y0 + 0.55, z: z + len / 2 + 0.75 }), P.box(w - 0.3, 0.5, 0.03, { x, y: y0 + 0.75, z: z + len / 2 + 1.41, color: GLASS }),
      B(w * 0.75, 0.6, 1.2, { x, y: y0 + 0.1, z: z + len / 2 + 1.95 })] : []),                                         // a lorry's cab and bonnet (the K-30)
    rod([x, y0 + 0.2, back - 0.1], [x, 0.4, back - 1.2], 0.05),                                                         // (the drawbar / cable stub)
  ];
}

// ---------------------------------------------------------------- SCR-270: the 'bedspring'

export const buildFaSCR270 = vehicle(() => {
  const cols = 4, rows = 8, dw = 1.3, dh = 1.0, aw = cols * dw, ah = rows * dh, y0 = 3.2, top = 2.7;
  // the K-22 trailer let down on its cross of outriggers, the pyramid pedestal of the mast to the turntable
  const hull = [
    B(1.8, 0.3, 4.2, { y: 0.7 }), ...[1.3, -1.3].flatMap((z) => [S(2.0, 0.1, 0.12, { y: 0.45, z }), ...pair((s) => wheel(s * 1.0, 0.45, z, 0.45, 0.26)).flat()]),
    ...pair((s) => [beam([s * 0.9, 0.7, 0], [s * 3.0, 0.35, 0], 0.18, 0.2), ...jack(s * 3.1, 0, 0.36, 0.25)]).flat(),
    ...[1, -1].flatMap((d) => [beam([0, 0.7, d * 2.0], [0, 0.35, d * 3.0], 0.2, 0.2), ...jack(0, d * 3.1, 0.36, 0.25)]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([sx, sz]) => [beam([sx * 0.8, 0.85, sz * 0.8], [sx * 0.25, top, sz * 0.25], 0.12, 0.12),
      rod([sx * 0.8, 0.9, sz * 0.8], [-sx * 0.42, 1.9, sz * 0.42], 0.03), rod([sx * 0.8, 0.9, sz * 0.8], [sx * 0.42, 1.9, -sz * 0.42], 0.03)]),
    P.cyl(0.4, 0.45, 0.25, cam({ y: top }), 16), P.cyl(0.42, 0.42, 0.05, { y: top + 0.14, color: STEEL }, 16),
    S(0.6, 0.04, 0.6, { y: 1.9 }), ...[0.9, 1.3, 1.7, 2.1, 2.5].map((y) => S(0.4, 0.03, 0.04, { x: 0.62 - (y - 0.9) * 0.2, y, z: 0.62 - (y - 0.9) * 0.2 })), // a platform, the ladder
    // the K-30 operating van alongside, the PE-74 power unit behind it, the cables on the ground
    ...van({ w: 2.2, h: 2.0, len: 3.6, y0: 1.0, axles: [0.9, -1.0], r: 0.48, x: 5.2, z: -0.8, cab: true }),
    B(1.4, 1.1, 2.0, { x: 5.2, y: 0.9, z: -4.6 }), ...pair((s) => wheel(5.2 + s * 0.75, 0.38, -4.6, 0.38, 0.2)).flat(), S(0.06, 0.4, 0.06, { x: 5.2, y: 1.6, z: -5.2 }),
    rod([0.9, 0.06, -0.5], [4.0, 0.06, -0.8], 0.04, { color: RUBBER, surf: 'rubber' }), rod([4.5, 0.06, -3.6], [5.0, 0.06, -2.8], 0.04, { color: RUBBER, surf: 'rubber' }),
  ];
  // the array on the turntable: the mast up through the frame, the frame of girders, the reflector screen behind,
  // the dipoles in front on their stand-offs, the bracing back to the mast
  const zf = 0.55, cy = y0 + ah / 2;
  const turret = [
    P.cyl(0.38, 0.38, 0.1, { y: 0.05, color: DARK }, 16), S(0.5, 0.4, 0.5, { y: 0.3 }),
    beam([0, 0.4, 0], [0, y0 + ah * 0.75, 0], 0.22, 0.22),                                                       // the mast
    ...pair((s) => [beam([s * aw / 2, y0, 0], [s * aw / 2, y0 + ah, 0], 0.14, 0.14), rod([0, 0.6, -0.15], [s * aw / 2, y0 + 0.2, 0], 0.05)]).flat(),
    ...Array.from({ length: rows + 1 }, (_, j) => beam([-aw / 2, y0 + j * dh, 0], [aw / 2, y0 + j * dh, 0], 0.08, j % rows ? 0.06 : 0.12)),
    ...Array.from({ length: cols - 1 }, (_, i) => beam([-aw / 2 + (i + 1) * dw, y0, 0], [-aw / 2 + (i + 1) * dw, y0 + ah, 0], 0.08, 0.08)),
    P.box(aw, ah, 0.03, { y: cy, z: -0.08, color: MESH, surf: 'metal' }),                                        // the reflector screen
    ...Array.from({ length: rows * 2 }, (_, j) => P.box(aw, 0.025, 0.03, { y: y0 + (j + 0.5) * dh / 2, z: -0.12, color: STEEL })), // its wires
    ...Array.from({ length: cols * rows }, (_, k) => {
      const i = k % cols, j = Math.floor(k / cols), x = -aw / 2 + (i + 0.5) * dw, y = y0 + (j + 0.5) * dh;
      return [P.cyl(0.03, 0.03, dw * 0.88, { x, y, z: zf, rz: HP, color: STEEL }, 6),                           // the dipole
        S(0.05, 0.05, zf, { x, y, z: zf / 2 }), P.box(0.1, 0.1, 0.06, { x, y, z: zf, color: 0x8a8a78 })];          // its stand-off, the insulator
    }).flat(),
    rod([0, 0.6, 0.1], [0, y0 + 0.2, zf], 0.04), rod([0, y0, zf], [0, y0 + ah, zf], 0.035),                     // the feed line up the front
    ...pair((s) => rod([0, y0 + ah * 0.75, 0], [s * aw / 2, y0 + ah, 0], 0.04)).flat(),
  ];
  return {
    hull: grime(merge(hull), 1, 0.3),
    turret: { geo: grime(merge(turret), 0.9, 0.2, 0.3), at: [0, top + 0.17, 0] },
    muzzle: [0, 6, 0],
  };
});

// ---------------------------------------------------------------- SCR-584: the van and its dish

export const buildFaSCR584 = vehicle(() => {
  const y0 = 1.05, h = 2.0, len = 5.6, top = y0 + h;
  const hull = [
    ...van({ w: 2.4, h, len, y0, axles: [1.9, -1.5, -2.3], r: 0.5 }),
    P.box(1.8, 0.04, 1.8, { y: top + 0.04, z: 1.6, color: DARK }),                                               // the roof well the mast rises from
    ...pair((s) => B(0.1, 0.4, 1.8, { x: s * 0.95, y: top + 0.2, z: 1.6, rz: s * 0.25 })).flat(),               // its hinged covers, opened
    beam([0, y0 + 0.2, len / 2], [0, 0.45, len / 2 + 1.3], 0.12, 0.12), P.torus(0.09, 0.025, { y: 0.45, z: len / 2 + 1.4, rx: HP, color: STEEL }, 10), // the drawbar
    ...[[-0.6, -1.5], [0.4, 0.2]].map(([x, z]) => S(0.5, 0.3, 0.4, { x, y: top + 0.15, z })),                   // the roof's ventilators
    S(0.05, 1.0, 0.05, { x: -1.0, y: top + 0.5, z: -2.5 }),                                                      // the IFF whip's base
  ];
  const e = 0.55, R = 0.92;
  const dish = [P.cyl(R, 0.2, 0.32, cam({ y: 0.16, z: 0 }), 22), P.cyl(R * 0.96, R * 0.96, 0.02, { y: 0.33, color: MESH, surf: 'metal' }, 22), // the dish, its face
    P.torus(R, 0.03, cam({ y: 0.32, rx: HP }), 24),
    ...[0, 1, 2, 3].map((k) => rod([Math.cos(k * HP) * R * 0.7, 0.33, Math.sin(k * HP) * R * 0.7], [0, 0.95, 0], 0.015)), // the feed's spider
    rod([0, 0.0, 0], [0, 1.0, 0], 0.03), S(0.2, 0.06, 0.06, { y: 1.0 }),                                          // the feed rod and its dipole
    S(0.5, 0.35, 0.45, { y: -0.15 })];                                                                           // the spin motor housing behind
  const turret = [
    P.cyl(0.35, 0.4, 1.3, cam({ y: 0.65 }), 14), P.cyl(0.42, 0.42, 0.06, { y: 1.3, color: STEEL }, 14),           // the mast out of the well
    S(0.9, 0.12, 0.35, { y: 1.38 }), ...pair((s) => B(0.08, 0.7, 0.3, { x: s * 0.42, y: 1.7 })).flat(),         // the yoke
    merge(dish).rotateX(HP - e).translate(0, 1.85, 0.2),
  ];
  return {
    hull: grime(merge(hull), 1, 0.3),
    turret: { geo: grime(merge(turret), 0.9, 0.2, 0.3), at: [0, top, 1.6] },
    muzzle: [0, 3, 0],
  };
});

// ---------------------------------------------------------------- AN/CPS-1 MEW: two wide troughs over the shelter

export const buildFaCPS1 = vehicle(() => {
  const hy = 3.0;
  const hull = [
    B(6.4, hy, 4.2, { y: hy / 2 }), B(6.6, 0.12, 4.4, { y: hy + 0.06 }),                                         // the equipment shelter, its roof
    P.box(0.9, 2.0, 0.03, { x: -2.0, y: 1.0, z: 2.11, color: DARK }), ...[0.25, 0.5].map((y) => S(1.0, 0.05, 0.3, { x: -2.0, y: y - 0.1, z: 2.3 })),
    ...pair((s) => [0.4, 1.4].map((z) => P.box(0.03, 0.6, 0.8, { x: s * 3.21, y: 2.0, z: z - 0.9, color: GLASS }))).flat(2),
    ...[-2.5, 2.5].map((x) => S(0.7, 0.5, 0.7, { x, y: hy + 0.37, z: -1.4 })),                                   // the roof ventilators
    // the antenna's tower on the roof: four legs to the turntable, braced
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([sx, sz]) => [beam([sx * 1.3, hy + 0.1, sz * 1.3], [sx * 0.6, hy + 1.6, sz * 0.6], 0.16, 0.16),
      rod([sx * 1.3, hy + 0.2, sz * 1.3], [-sx * 0.9, hy + 1.0, sz * 0.9], 0.03)]),
    P.cyl(0.9, 1.0, 0.3, cam({ y: hy + 1.7 }), 20), P.cyl(0.95, 0.95, 0.05, { y: hy + 1.87, color: STEEL }, 20),
    // the generator hut beside it, the cables
    B(2.4, 2.0, 2.4, { x: 5.0, y: 1.0, z: -0.8 }), S(0.2, 1.0, 0.2, { x: 5.6, y: 2.5, z: -1.4 }),
    rod([3.2, 0.06, -0.8], [3.8, 0.06, -0.8], 0.04, { color: RUBBER, surf: 'rubber' }),
  ];
  // a parabolic-cylinder reflector W wide: the trough's slats along a parabola in side view (focus f in front), its
  // ribs behind, the line feed across the focus on its struts
  const trough = (W, H, f, yc, tilt) => {
    const n = 9, pts = Array.from({ length: n + 1 }, (_, k) => { const y = -H / 2 + (k * H) / n; return [y, (y * y) / (4 * f)]; });
    return merge([
      ...pts.slice(0, -1).map(([y, z], k) => { const [y1, z1] = pts[k + 1]; return P.box(W, Math.hypot(y1 - y, z1 - z) + 0.02, 0.04, { y: (y + y1) / 2, z: -(z + z1) / 2, rx: Math.atan2(-(z1 - z), y1 - y), color: MESH, surf: 'metal' }); }),
      ...[-0.5, -0.25, 0, 0.25, 0.5].map((k) => k * W).flatMap((x) => pts.slice(0, -1).map(([y, z], k) => { const [y1, z1] = pts[k + 1]; return beam([x, y, -z - 0.06], [x, y1, -z1 - 0.06], 0.08, 0.1); })), // the ribs
      beam([-W / 2, 0, -0.2], [W / 2, 0, -0.2], 0.14, 0.2),                                                       // the backbone
      S(W * 0.95, 0.12, 0.18, { z: f }), ...[-0.4, 0, 0.4].flatMap((k) => [rod([k * W, H / 2 - 0.1, -(H * H) / (16 * f)], [k * W, 0.06, f], 0.03), rod([k * W, -H / 2 + 0.1, -(H * H) / (16 * f)], [k * W, -0.06, f], 0.03)]),
    ]).rotateX(-tilt).translate(0, yc, 0);
  };
  const turret = [
    P.cyl(0.8, 0.8, 0.12, { y: 0.06, color: DARK }, 18), B(1.4, 0.5, 1.2, { y: 0.35 }),                          // the turntable, the drive housing
    beam([0, 0.5, -0.6], [0, 5.8, -0.6], 0.3, 0.3),                                                               // the post the reflectors hang on
    ...pair((s) => beam([s * 0.6, 0.5, -0.4], [s * 2.6, 3.0, -0.6], 0.14, 0.14)).flat(),
    trough(7.6, 2.4, 1.1, 1.85, 0.05), trough(7.6, 2.4, 1.1, 4.45, 0.15),
  ];
  return {
    hull: grime(merge(hull), 1, 0.3),
    turret: { geo: grime(merge(turret), 0.9, 0.2, 0.3), at: [0, hy + 1.9, 0] },
    muzzle: [0, 6, 0],
  };
});
