// State of War: 1942's guns for the Allies (British and US) at full detail: the anti-tank guns, the light and heavy
// AA guns, the field and medium artillery and the Land Mattress, each its own builder from the real gun's dimensions
// and shapes (z forward, y up, the ground at y = 0), standing deployed: trails spread and spades down, AA platforms
// on their outriggers and jacks with the wheels lifted clear, the barrel laid at a natural elevation built into the
// geometry (the gun group's own pitch is 0, so the sprites show it).
import { P, merge, pair, grime, limb } from '../units/geometry.js';
import { vehicle } from './support.js';
import { STEEL, GLASS, C } from './sow42Detail.js';

const BODY = 0x6a6a4a, RUBBER = 0x1f201c, BRASS = 0x9a7c3a, PAD = 0x2e2e28, DIAL = 0x8a8a78, PI = Math.PI, HP = PI / 2;
const cam = (o = {}) => ({ color: BODY, ...C, ...o });
/** A camouflaged box; a bare steel box. */
const B = (w, h, d, o) => P.box(w, h, d, cam(o));
const S = (w, h, d, o) => P.box(w, h, d, { color: STEEL, ...o });
/** A tube along z from z0 (radius r0) to z1 (r1), camouflaged unless o.color is given. */
const tube = (z0, z1, r0, r1 = r0, o = {}, n = 14) => P.cyl(r1, r0, z1 - z0, cam({ ...o, z: (z0 + z1) / 2, rx: HP }), n);
const stube = (z0, z1, r, o = {}, n = 10) => P.cyl(r, r, z1 - z0, { color: STEEL, ...o, z: (z0 + z1) / 2, rx: HP }, n);
/** A pin across x. */
const pinX = (x0, x1, y, z, r, o = {}) => P.cyl(r, r, x1 - x0, { color: STEEL, ...o, x: (x0 + x1) / 2, y, z, rz: HP }, 10);
/** A box-section girder from a to b ([x, y, z]), w × h at a tapering to w2 × h2 at b. */
const beam = (a, b, w, h, o = {}, w2 = w, h2 = h) => limb(a, b, [[0, w / 2, h / 2, 8], [1, w2 / 2, h2 / 2, 8]], cam(o), 8);
/** A round rod or cylinder from a to b. */
const rod = (a, b, r, o = { color: STEEL }) => limb(a, b, [[0, r, r, 2], [1, r, r, 2]], o, 10);
/** Gun parts built along +z from the trunnions, laid at elevation a. */
const laid = (a, parts) => merge(parts).rotateX(-a);
/** The dark bore showing at a muzzle face at z. */
const bore = (z, r, o = {}) => P.cyl(r, r, 0.02, { ...o, z: z + 0.005, rx: HP, color: 0x1c1d18, surf: 'metal' }, 10);
const muzzleAt = (a, L) => [0, Math.sin(a) * L, Math.cos(a) * L];

/** A wheel on an axle along x: the tyre with its tread, the pressed disc, the hub, the wheel nuts. */
function wheel(x, y, z, r, w, { tread = 16, nuts = 6, rim = 0.6, lugs = false } = {}) {
  return [
    P.cyl(r, r, w, { x, y, z, rz: HP, color: RUBBER, surf: 'rubber' }, 22),
    P.cyl(r * 0.9, r * 0.9, w + 0.03, { x, y, z, rz: HP, color: RUBBER, surf: 'rubber' }, 20),          // the sidewalls' bulge
    P.cyl(r * rim, r * rim, w + 0.05, cam({ x, y, z, rz: HP }), 16),                                     // the disc
    P.cyl(r * rim * 0.55, r * rim * 0.62, w + 0.09, cam({ x, y, z, rz: HP }), 12),                      // its dished centre
    P.cyl(r * 0.12, r * 0.15, w + 0.18, { x, y, z, rz: HP, color: STEEL }, 10),                          // the hub cap
    ...Array.from({ length: nuts }, (_, k) => { const a = (k / nuts) * 2 * PI; return P.cyl(0.02, 0.02, w + 0.12, { x, y: y + Math.sin(a) * r * 0.24, z: z + Math.cos(a) * r * 0.24, rz: HP, color: STEEL }, 6); }),
    ...Array.from({ length: tread }, (_, k) => { const a = (k / tread) * 2 * PI; return P.box(w * (lugs ? 1.04 : 0.9), lugs ? 0.045 : 0.03, r * (lugs ? 0.24 : 0.18), { x, y: y + Math.sin(a) * r, z: z + Math.cos(a) * r, rx: HP - a, color: RUBBER, surf: 'rubber' }); }),
  ];
}
/** A spade at the end of a trail running along (dx, dz) from the gun, dug in: the blade, its ribs, the step. */
function spade(x, z, dx, dz, w, h) {
  const ry = Math.atan2(dx, dz), c = Math.cos(ry), s = Math.sin(ry);
  return [
    P.box(w, h, 0.05, { x, y: h / 2 - 0.14, z, ry, color: STEEL }),
    ...[-0.4, 0, 0.4].map((k) => P.box(0.04, h * 0.7, 0.24, { x: x + k * w * c - s * 0.12, y: h * 0.32, z: z - k * w * s - c * 0.12, ry, color: STEEL })),
    P.box(w * 0.9, 0.04, 0.12, { x: x - s * 0.06, y: h - 0.14, z: z - c * 0.06, ry, color: STEEL }),                // the tread on its top edge
  ];
}
/** A split or box trail from a to b ([x, y, z]) with its spade, lifting handles and (lunette) the towing eye. */
function trail(a, b, { w = 0.18, h = 0.22, w2 = w * 0.7, h2 = h * 0.7, sw = 0.5, sh = 0.4, lunette = false } = {}) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const handle = (t) => { const p = at(t), hh = h + (h2 - h) * t; return [S(0.03, 0.12, 0.03, { x: p[0] + uz * 0.12, y: p[1] + hh / 2 + 0.04, z: p[2] - ux * 0.12 }), S(0.03, 0.12, 0.03, { x: p[0] - uz * 0.12, y: p[1] + hh / 2 + 0.04, z: p[2] + ux * 0.12 }), rod([p[0] + uz * 0.12, p[1] + hh / 2 + 0.1, p[2] - ux * 0.12], [p[0] - uz * 0.12, p[1] + hh / 2 + 0.1, p[2] + ux * 0.12], 0.016)]; };
  return [
    beam(a, b, w, h, {}, w2, h2),
    ...handle(0.62), ...handle(0.86),
    ...spade(b[0] + ux * 0.02, b[2] + uz * 0.02, ux, uz, sw, sh),
    ...(lunette ? [P.torus(0.09, 0.025, { x: b[0] + ux * 0.12, y: b[1] + 0.02, z: b[2] + uz * 0.12, rx: HP, color: STEEL }, 10), S(0.06, 0.06, 0.12, { x: b[0] + ux * 0.04, y: b[1] + 0.02, z: b[2] + uz * 0.04, ry: Math.atan2(ux, uz) })] : []),
  ];
}
/** A handwheel with its spokes and crank knob, its axis along x or z. */
function handwheel(x, y, z, r, ax = 'x') {
  const X = ax === 'x';
  return [
    P.torus(r, 0.017, { x, y, z, ry: X ? HP : 0, color: STEEL }, 14),
    P.box(0.022, r * 2, 0.022, { x, y, z, color: STEEL }), P.box(X ? 0.022 : r * 2, 0.022, X ? r * 2 : 0.022, { x, y, z, color: STEEL }),
    P.cyl(0.035, 0.035, 0.1, { x, y, z, ...(X ? { rz: HP } : { rx: HP }), color: STEEL }, 8),
    P.cyl(0.016, 0.016, 0.09, { x: X ? x - Math.sign(x || 1) * 0.045 : x, y: y + r, z: X ? z : z - 0.045, ...(X ? { rz: HP } : { rx: HP }), color: STEEL }, 6),
  ];
}
/** A levelling jack under an outrigger's end at (x, z), its housing up to `top`: the foot, the screw, the crank. */
const jack = (x, z, top, r = 0.2) => [
  P.cyl(r, r * 1.12, 0.06, { x, y: 0.03, z, color: STEEL }, 16),
  P.cyl(0.045, 0.045, top * 0.5, { x, y: top * 0.3, z, color: STEEL }, 8),
  P.cyl(0.085, 0.085, top * 0.55, cam({ x, y: top * 0.72, z }), 10),
  S(0.3, 0.03, 0.03, { x, y: top + 0.02, z }), S(0.03, 0.1, 0.03, { x: x + 0.15, y: top + 0.07, z }),
];
/** A layer's seat: the pan, its back, the post down to `foot`. */
const seat = (x, y, z, foot, ry = 0) => [
  P.box(0.3, 0.05, 0.28, { x, y, z, ry, color: PAD, surf: 'cloth' }),
  P.box(0.28, 0.2, 0.04, { x: x - Math.sin(ry) * 0.15, y: y + 0.12, z: z - Math.cos(ry) * 0.15, ry, color: PAD, surf: 'cloth' }),
  S(0.05, y - foot, 0.05, { x, y: (y + foot) / 2, z }),
];
/** A telescope sight along z with its eyepiece and its bracket down to `foot`. */
const scope = (x, y, z, len, foot) => [stube(z - len / 2, z + len / 2, 0.035, { x, y }), P.cyl(0.045, 0.04, 0.08, { x, y, z: z - len / 2 - 0.03, rx: HP, color: RUBBER, surf: 'rubber' }, 8),
  P.cyl(0.04, 0.04, 0.02, { x, y, z: z + len / 2 + 0.01, rx: HP, color: GLASS }, 8), S(0.04, y - foot, 0.05, { x, y: (y + foot) / 2, z })];
/** A data-receiver dial on a face looking along s·x. */
const dial = (x, y, z, s, r = 0.09) => [P.cyl(r, r, 0.06, { x, y, z, rz: HP, color: STEEL }, 14), P.cyl(r * 0.8, r * 0.8, 0.02, { x: x + s * 0.03, y, z, rz: HP, color: DIAL }, 14)];
/** A double-baffle muzzle brake at z on a barrel of radius r. */
const brake2 = (z, r) => [stube(z - r * 0.5, z + r * 5.2, r * 1.15), ...[r * 0.9, r * 3.9].map((d) => S(r * 3.6, r * 2.4, r * 1.6, { z: z + d }))];

// ================================================================ anti-tank guns

// ---------------------------------------------------------------- Ordnance QF 2-pounder on Carriage Mk II: in action
// the gun stands on its three-legged platform (the rear leg and two legs folded forward), the wheels lifted clear,
// traversing all round on its pedestal; the flat shield with its folded top and wings, the gunner's shoulder piece
export const buildFa2pdr = vehicle(() => {
  const a = 0.04;
  return {
    hull: grime(merge([
      P.cyl(0.2, 0.27, 0.3, cam({ y: 0.3 }), 14),                                                              // the platform's hub
      ...trail([0, 0.32, -0.15], [0, 0.1, -1.45], { w: 0.14, h: 0.16, sw: 0.36, sh: 0.3 }),                     // the rear leg (the trail in travel)
      ...pair((s) => [beam([s * 0.12, 0.32, 0.1], [s * 0.86, 0.08, 0.72], 0.12, 0.15, {}, 0.09, 0.1),            // the front legs, spread
        P.cyl(0.14, 0.16, 0.05, { x: s * 0.9, y: 0.025, z: 0.75, color: STEEL }, 12), P.cone(0.04, 0.12, { x: s * 0.9, y: -0.02, z: 0.75, rx: PI, color: STEEL }),
        S(0.1, 0.06, 0.06, { x: s * 0.86, y: 0.08, z: 0.72 })]).flat(),
      S(1.36, 0.1, 0.12, { y: 0.46, z: 0 }),                                                                   // the axle across the hub
      ...pair((s) => wheel(s * 0.78, 0.45, 0, 0.36, 0.17, { tread: 14 })).flat(),                               // the wheels, lifted clear
      P.cyl(0.13, 0.16, 0.3, cam({ y: 0.6 }), 12), P.cyl(0.22, 0.22, 0.06, { y: 0.74, color: STEEL }, 16),       // the pedestal, the traverse race
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(0.56, 0.07, 0.72, { y: 0.035, z: -0.06 }),                                                             // the top carriage
      ...pair((s) => B(0.05, 0.34, 0.44, { x: s * 0.13, y: 0.2, z: 0.05 })),                                   // the cradle's side brackets
      // the shield: the flat front plate, its top folded back, the wings angled back, the apron below
      B(1.2, 0.64, 0.035, { y: 0.28, z: 0.42, rx: -0.1 }), B(1.2, 0.12, 0.035, { y: 0.63, z: 0.36, rx: -0.85 }),
      ...pair((s) => B(0.34, 0.58, 0.035, { x: s * 0.74, y: 0.26, z: 0.34, ry: s * 0.5, rx: -0.1 })),
      B(0.95, 0.32, 0.03, { y: -0.12, z: 0.45, rx: 0.08 }), S(0.1, 0.4, 0.05, { y: 0.0, z: 0.3, rx: 0.4 }),
      P.box(0.16, 0.09, 0.05, { x: -0.16, y: 0.36, z: 0.41, color: 0x1c1d18 }),                                // the sight's window
      ...[-0.5, -0.25, 0.25, 0.5].map((x) => P.sphere(0.022, cam({ x, y: 0.56, z: 0.385, sz: 0.6 }), 5, 3)),   // its bolts
      // the gunner's seat behind on the left, the ammunition rack on the right
      ...seat(-0.34, 0.06, -0.62, 0.0), S(0.36, 0.04, 0.05, { x: -0.18, y: 0.03, z: -0.45 }),
      B(0.2, 0.3, 0.36, { x: 0.36, y: 0.18, z: -0.28 }), S(0.21, 0.03, 0.37, { x: 0.36, y: 0.34, z: -0.28 }),
      ...handwheel(0.2, 0.22, -0.12, 0.08),
    ]), 0.8, 0, 0.3), at: [0, 0.77, 0] },
    gun: { geo: laid(a, [
      S(0.14, 0.12, 0.95, { z: 0.08 }), pinX(-0.16, 0.16, 0, 0, 0.04),                                          // the cradle, its trunnions
      stube(-0.3, 0.6, 0.035, { y: -0.08 }),                                                                   // the recoil cylinder under the barrel
      tube(-0.38, 1.75, 0.048, 0.032), tube(1.66, 1.75, 0.038), bore(1.75, 0.022),                                                 // the barrel, the muzzle band
      S(0.15, 0.16, 0.3, { z: -0.5 }), S(0.03, 0.14, 0.03, { x: 0.09, y: -0.02, z: -0.6, rx: 0.5 }),            // the breech, its lever
      P.box(0.05, 0.13, 0.22, { x: -0.2, y: -0.04, z: -0.55, color: PAD, surf: 'cloth' }), S(0.14, 0.03, 0.03, { x: -0.12, y: -0.04, z: -0.55 }), // the shoulder piece
      ...scope(-0.12, 0.1, 0.12, 0.42, 0.04),
    ]), at: [0, 0.3, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 1.75),
    recoil: 0.15,
  };
});

// ---------------------------------------------------------------- Ordnance QF 6-pounder 7 cwt Mk IV on Carriage Mk II:
// the longer barrel with its single-baffle brake, the spaced double shield (centre plate standing above the angled
// wings, the hinged flap under the axle), split trails with their spades
export const buildFa6pdr = vehicle(() => {
  const a = 0.05;
  return {
    hull: grime(merge([
      ...pair((s) => wheel(s * 0.74, 0.45, 0, 0.45, 0.2)).flat(), S(1.36, 0.12, 0.14, { y: 0.45 }),
      B(0.62, 0.2, 0.5, { y: 0.56, z: -0.05 }), ...pair((s) => S(0.12, 0.16, 0.3, { x: s * 0.42, y: 0.45, z: 0 })).flat(), // the bottom carriage, the spring housings
      ...pair((s) => trail([s * 0.2, 0.52, -0.25], [s * 0.88, 0.12, -2.45], { w: 0.15, h: 0.2, sw: 0.46, sh: 0.34, lunette: s > 0 })).flat(),
      ...pair((s) => S(0.06, 0.18, 0.12, { x: s * 0.24, y: 0.58, z: -0.3 })).flat(),                          // the trail hinges
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(0.56, 0.07, 0.62, { y: 0.035 }),
      ...pair((s) => B(0.05, 0.38, 0.5, { x: s * 0.14, y: 0.22, z: 0.02 })),
      // the shield: the centre plate and the spaced plate behind it, the wings, the flap
      B(0.84, 0.8, 0.035, { y: 0.28, z: 0.46, rx: -0.1 }), B(0.84, 0.52, 0.03, { y: 0.18, z: 0.37, rx: -0.1 }),
      ...[-0.3, 0, 0.3].map((x) => S(0.05, 0.05, 0.1, { x, y: 0.4, z: 0.4, rx: -0.1 })),
      ...pair((s) => [B(0.48, 0.62, 0.035, { x: s * 0.63, y: 0.2, z: 0.37, ry: s * 0.42, rx: -0.1 }),
        B(0.48, 0.1, 0.035, { x: s * 0.62, y: 0.54, z: 0.33, ry: s * 0.42, rx: -0.8 })]).flat(),
      B(1.3, 0.3, 0.03, { y: -0.22, z: 0.48, rx: 0.12 }),
      P.box(0.16, 0.09, 0.05, { x: -0.2, y: 0.38, z: 0.46, color: 0x1c1d18 }),
      ...[-0.36, -0.12, 0.12, 0.36].map((x) => P.sphere(0.022, cam({ x, y: 0.64, z: 0.425, sz: 0.6 }), 5, 3)),
      ...handwheel(-0.2, 0.2, -0.22, 0.1), ...handwheel(0.2, 0.16, -0.18, 0.09),
      S(0.08, 0.04, 0.04, { x: -0.18, y: 0.2, z: -0.22 }), S(0.08, 0.04, 0.04, { x: 0.18, y: 0.16, z: -0.18 }),
    ]), 0.8, 0, 0.3), at: [0, 0.62, 0] },
    gun: { geo: laid(a, [
      S(0.16, 0.14, 1.25, { z: 0.15, y: -0.02 }), pinX(-0.17, 0.17, 0, 0, 0.045),
      ...pair((s) => stube(-0.35, 0.75, 0.035, { x: s * 0.045, y: -0.11 })).flat(),
      tube(-0.45, 2.25, 0.062, 0.04), tube(0.6, 0.75, 0.07),
      stube(2.2, 2.36, 0.056), S(0.14, 0.08, 0.1, { z: 2.3 }), bore(2.36, 0.032),                                                 // the single-baffle brake
      S(0.2, 0.21, 0.34, { z: -0.6 }), S(0.03, 0.16, 0.03, { x: 0.12, y: -0.02, z: -0.7, rx: 0.5 }),
      P.box(0.05, 0.13, 0.22, { x: -0.21, y: -0.03, z: -0.62, color: PAD, surf: 'cloth' }), S(0.12, 0.03, 0.03, { x: -0.14, y: -0.03, z: -0.62 }),
      ...scope(-0.13, 0.08, 0.15, 0.45, 0.0),
    ]), at: [0, 0.33, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 2.36),
    recoil: 0.25,
  };
});

// ---------------------------------------------------------------- Ordnance QF 17-pounder on Carriage Mk I: the long
// barrel with its big double-baffle brake, the wide low double shield, the long split trails, big wheels
export const buildFa17pdr = vehicle(() => {
  const a = 0.05;
  return {
    hull: grime(merge([
      ...pair((s) => wheel(s * 0.96, 0.5, 0, 0.5, 0.24, { tread: 18 })).flat(), S(1.78, 0.14, 0.16, { y: 0.5 }),
      B(0.8, 0.24, 0.62, { y: 0.63, z: -0.05 }), ...pair((s) => S(0.14, 0.2, 0.36, { x: s * 0.55, y: 0.5 })).flat(),
      ...pair((s) => trail([s * 0.26, 0.58, -0.3], [s * 1.18, 0.14, -3.25], { w: 0.2, h: 0.26, sw: 0.6, sh: 0.4, lunette: s > 0 })).flat(),
      ...pair((s) => S(0.07, 0.22, 0.14, { x: s * 0.3, y: 0.66, z: -0.34 })).flat(),
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(0.72, 0.1, 0.82, { y: 0.05 }),
      ...pair((s) => B(0.06, 0.46, 0.7, { x: s * 0.19, y: 0.27, z: 0.02 })),
      // the shield: the centre plate standing tallest, its spaced inner plate, the wings sloping back, the apron
      B(1.0, 0.92, 0.04, { y: 0.38, z: 0.56, rx: -0.15 }), B(0.95, 0.58, 0.03, { y: 0.24, z: 0.44, rx: -0.15 }),
      ...[-0.36, 0, 0.36].map((x) => S(0.05, 0.05, 0.12, { x, y: 0.45, z: 0.48, rx: -0.15 })),
      ...pair((s) => [B(0.66, 0.74, 0.04, { x: s * 0.8, y: 0.3, z: 0.45, ry: s * 0.36, rx: -0.15 }),
        B(0.66, 0.12, 0.04, { x: s * 0.79, y: 0.69, z: 0.4, ry: s * 0.36, rx: -0.75 })]).flat(),
      S(1.0, 0.05, 0.07, { y: 0.84, z: 0.49, rx: -0.15 }),                                                    // the stiffener along the top
      B(1.85, 0.32, 0.035, { y: -0.2, z: 0.59, rx: 0.12 }),
      P.box(0.18, 0.1, 0.05, { x: -0.26, y: 0.44, z: 0.55, color: 0x1c1d18 }), B(0.24, 0.1, 0.16, { x: -0.26, y: 0.86, z: 0.52 }), // the sight's window and hood
      ...[-0.42, -0.14, 0.14, 0.42].map((x) => P.sphere(0.025, cam({ x, y: 0.72, z: 0.52, sz: 0.6 }), 5, 3)),
      ...handwheel(-0.26, 0.26, -0.28, 0.11), ...handwheel(0.26, 0.2, -0.24, 0.1),
      S(0.08, 0.04, 0.04, { x: -0.24, y: 0.26, z: -0.28 }), S(0.08, 0.04, 0.04, { x: 0.24, y: 0.2, z: -0.24 }),
      ...seat(-0.45, 0.12, -0.55, 0.0), S(0.3, 0.04, 0.05, { x: -0.3, y: 0.06, z: -0.4 }),
    ]), 0.8, 0, 0.3), at: [0, 0.75, 0] },
    gun: { geo: laid(a, [
      S(0.24, 0.2, 1.7, { z: 0.25, y: -0.02 }), pinX(-0.24, 0.24, 0, 0, 0.055),
      ...pair((s) => stube(-0.5, 1.0, 0.05, { x: s * 0.065, y: -0.16 })).flat(),
      tube(-0.62, 3.6, 0.088, 0.055), tube(0.9, 1.1, 0.1),
      ...brake2(3.58, 0.06), bore(3.58 + 0.06 * 5.2, 0.042),
      S(0.28, 0.3, 0.44, { z: -0.82 }), S(0.035, 0.2, 0.035, { x: 0.17, y: -0.03, z: -0.95, rx: 0.5 }),
      ...pair((s) => S(0.03, 0.03, 0.55, { x: s * 0.16, y: -0.12, z: -1.15 })).flat(), S(0.35, 0.03, 0.03, { y: -0.12, z: -1.42 }), // the recoil guard
      ...scope(-0.2, 0.1, 0.2, 0.5, 0.02),
    ]), at: [0, 0.4, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 3.9),
    recoil: 0.35,
  };
});

// ================================================================ AA guns

// ---------------------------------------------------------------- Bofors 40 mm L/60 on its four-wheeled platform
// (Carriage No. 2): lowered on its four levelling jacks, the side outriggers swung out, the wheels lifted under
// their mudguards; the two layers' seats with their handwheels and reflector sights, the auto-loader's clip of
// four rounds over the breech casing, the recoil spring and the conical flash hider
export const buildFaBofors = vehicle(() => {
  const a = 0.65;
  return {
    hull: grime(merge([
      B(0.5, 0.24, 3.5, { y: 0.48 }),                                                                         // the chassis
      ...[1.45, -1.45].flatMap((z) => [S(1.46, 0.1, 0.12, { y: 0.47, z }), ...pair((s) => wheel(s * 0.8, 0.47, z, 0.41, 0.2, { tread: 14 })).flat(),
        ...pair((s) => [B(0.32, 0.03, 0.5, { x: s * 0.8, y: 0.95, z }), B(0.32, 0.03, 0.32, { x: s * 0.8, y: 0.83, z: z + 0.37, rx: 0.65 }),
          B(0.32, 0.03, 0.32, { x: s * 0.8, y: 0.83, z: z - 0.37, rx: -0.65 }), S(0.44, 0.04, 0.05, { x: s * 0.47, y: 0.93, z }), S(0.05, 0.36, 0.05, { x: s * 0.27, y: 0.76, z })]).flat()]),
      // the side outriggers swung out and the end jacks
      ...pair((s) => [beam([s * 0.22, 0.48, 0], [s * 1.75, 0.34, 0], 0.16, 0.18, {}, 0.12, 0.12), ...jack(s * 1.82, 0, 0.36)]).flat(),
      ...[1, -1].flatMap((d) => [beam([0, 0.48, d * 1.7], [0, 0.36, d * 2.02], 0.2, 0.18), ...jack(0, d * 2.08, 0.38)]),
      P.torus(0.1, 0.028, { y: 0.46, z: 2.28, rx: HP, color: STEEL }, 10), S(0.08, 0.08, 0.2, { y: 0.46, z: 2.16 }),   // the towing eye
      P.cyl(0.62, 0.66, 0.14, cam({ y: 0.66 }), 22), P.cyl(0.58, 0.58, 0.04, { y: 0.75, color: STEEL }, 22),    // the base ring
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(0.9, 0.08, 1.0, { y: 0.04 }), ...pair((s) => B(0.6, 0.04, 0.7, { x: s * 0.7, y: 0.02, z: 0.05 })),     // the upper carriage and the layers' footboards
      ...pair((s) => B(0.08, 0.66, 0.62, { x: s * 0.27, y: 0.4, z: 0.05 })),                                   // the side frames up to the trunnions
      ...pair((s) => [...seat(s * 0.78, 0.42, -0.2, 0.04), ...handwheel(s * 0.7, 0.62, 0.25, 0.12, 'z'),
        S(0.14, 0.16, 0.14, { x: s * 0.7, y: 0.62, z: 0.36 }), S(Math.abs(0.7 - 0.31), 0.05, 0.05, { x: s * 0.5, y: 0.62, z: 0.36 }),
        S(0.04, 0.5, 0.04, { x: s * 0.62, y: 0.95, z: 0.38 }), S(0.1, 0.13, 0.18, { x: s * 0.62, y: 1.25, z: 0.38 }),             // the reflector sight on its post
        P.box(0.08, 0.08, 0.02, { x: s * 0.62, y: 1.33, z: 0.47, rx: -0.6, color: GLASS })]).flat(),
    ]), 0.8, 0, 0.3), at: [0, 0.77, 0] },
    gun: { geo: laid(a, [
      B(0.3, 0.34, 1.05, { z: -0.12 }), pinX(-0.33, 0.33, 0, 0, 0.05),                                         // the breech casing, the trunnions
      ...pair((s) => S(0.03, 0.46, 0.06, { x: s * 0.09, y: 0.4, z: -0.28 })).flat(),                          // the auto-loader's guides
      ...[0, 1, 2, 3].map((k) => P.cyl(0.028, 0.028, 0.5, { y: 0.22 + k * 0.065, z: -0.24, rx: HP, color: BRASS, surf: 'metal' }, 8)), // a clip of four rounds
      S(0.2, 0.03, 0.08, { y: 0.47, z: -0.24 }),
      S(0.2, 0.06, 0.42, { y: -0.25, z: -0.55, rx: 0.35 }),                                                    // the spent-case chute
      S(0.05, 0.3, 0.42, { y: -0.3, z: 0.0 }),                                                                 // the elevating arc
      stube(0.4, 0.95, 0.075), tube(0.4, 2.62, 0.05, 0.042), stube(1.2, 1.3, 0.055),                           // the recoil spring, the barrel
      P.cyl(0.085, 0.048, 0.32, { z: 2.76, rx: HP, color: STEEL }, 12), bore(2.62, 0.025), P.cyl(0.07, 0.07, 0.02, { z: 2.915, rx: HP, color: 0x1c1d18, surf: 'metal' }, 12),                                         // the conical flash hider
    ]), at: [0, 0.66, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 2.92),
    recoil: 0.1,
  };
});

// ---------------------------------------------------------------- Ordnance QF 3.7-inch Mk II on the mobile mounting:
// the long chassis with its front and rear axles, lowered on four jacks with the side outriggers swung out (a plain
// cross); the high mount with its two big equilibrator springs in front of the trunnions, the layers' seats side by
// side on the left with their handwheels and follow-the-pointer dials, the fuze setter No. 11 on the right
export const buildFa37AA = vehicle(() => {
  const a = 0.7;
  return {
    hull: grime(merge([
      B(0.72, 0.36, 4.5, { y: 0.66, z: 0.05 }), B(0.6, 0.06, 4.3, { y: 0.87, z: 0.05 }),
      ...[2.0, -1.85].flatMap((z) => [S(2.0, 0.12, 0.14, { y: 0.56, z }), ...pair((s) => wheel(s * 1.02, 0.56, z, 0.5, 0.26, { tread: 18 })).flat()]),
      ...pair((s) => [beam([s * 0.36, 0.62, 0.2], [s * 2.3, 0.44, 0.2], 0.2, 0.24, {}, 0.15, 0.16), ...jack(s * 2.38, 0.2, 0.46, 0.24)]).flat(),
      ...[1, -1].flatMap((d) => [beam([0, 0.6, d * 2.2], [0, 0.44, d * 2.55], 0.24, 0.22), ...jack(0, d * 2.62, 0.46, 0.24)]),
      ...pair((s) => Array.from({ length: 9 }, (_, k) => P.sphere(0.025, cam({ x: s * 0.36, y: 0.76, z: -2.0 + k * 0.5, sx: 0.6 }), 5, 3))).flat(),
      P.cyl(0.46, 0.56, 0.42, cam({ y: 1.1 }), 18), P.cyl(0.5, 0.5, 0.05, { y: 1.33, color: STEEL }, 20),
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(1.0, 0.26, 1.5, { y: 0.13 }),
      ...pair((s) => B(0.08, 0.8, 1.0, { x: s * 0.36, y: 0.6, z: 0.0 })),
      ...pair((s) => [P.cyl(0.12, 0.12, 1.0, cam({ x: s * 0.52, y: 0.62, z: 0.42, rx: 0.35 }), 12), P.cyl(0.13, 0.13, 0.06, { x: s * 0.52, y: 1.09, z: 0.59, rx: 0.35, color: STEEL }, 12)]).flat(), // the equilibrators
      // the layers' platform on the left: two seats side by side, their handwheels, the dials on the side frame
      B(0.75, 0.05, 1.3, { x: -0.86, y: 0.1, z: -0.05 }),
      ...[-0.32, 0.28].flatMap((z) => [...seat(-1.0, 0.5, z, 0.12, -HP), ...handwheel(-0.68, 0.66, z, 0.13), S(0.25, 0.05, 0.05, { x: -0.53, y: 0.66, z })]),
      ...[-0.25, 0.2].flatMap((z) => dial(-0.43, 0.95, z, -1)),
      // the fuze setter No. 11 on the right: its body, the two sockets for the shells' noses, the crank
      B(0.4, 0.55, 0.5, { x: 0.68, y: 0.55, z: -0.62 }), S(0.3, 0.05, 0.08, { x: 0.45, y: 0.6, z: -0.62 }),
      ...[-0.1, 0.1].map((z) => P.cyl(0.07, 0.06, 0.12, { x: 0.68, y: 0.88, z: z - 0.62, color: STEEL }, 10)),
      ...handwheel(0.9, 0.55, -0.62, 0.1),
      B(0.6, 0.05, 0.9, { x: 0.75, y: 0.1, z: -0.6 }),                                                         // the loaders' footboard
    ]), 0.8, 0, 0.3), at: [0, 1.36, 0] },
    gun: { geo: laid(a, [
      P.cyl(0.18, 0.18, 2.3, cam({ z: 0.35, rx: HP }), 14), pinX(-0.42, 0.42, 0, 0, 0.08),                     // the cradle sleeve
      stube(-0.5, 1.4, 0.085, { y: 0.24 }), stube(-0.45, 1.2, 0.08, { y: -0.23 }),                             // the recuperator above, the buffer below
      tube(-0.5, 1.4, 0.16, 0.15), tube(-0.5, 4.3, 0.12, 0.085), tube(4.2, 4.3, 0.095), bore(4.3, 0.05),                        // the barrel
      B(0.44, 0.46, 0.5, { z: -0.78 }), S(0.04, 0.26, 0.04, { x: 0.25, y: -0.05, z: -0.9, rx: 0.5 }),          // the breech ring, its lever
      S(0.3, 0.05, 0.75, { y: -0.2, z: -1.4 }), ...pair((s) => S(0.03, 0.08, 0.75, { x: s * 0.15, y: -0.16, z: -1.4 })).flat(), // the loading tray
    ]), at: [0, 0.82, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 4.3),
    recoil: 0.4,
  };
});

// ---------------------------------------------------------------- 90 mm Gun M1 on Mount M1A1: the platform on its
// rear bogie (dual tyres each side) and front drawbar, lowered on four outriggers splayed in an X; the box cradle,
// the spring equilibrators along the side frames, tracking seats left and right with telescopes, the fuze
// setter-rammer M8 riding beside the breech
export const buildFa90mm = vehicle(() => {
  const a = 0.75;
  return {
    hull: grime(merge([
      B(0.95, 0.38, 3.2, { y: 0.8, z: 0.15 }), B(0.8, 0.06, 3.0, { y: 1.02, z: 0.15 }),
      S(2.5, 0.14, 0.16, { y: 0.56, z: -1.35 }), ...pair((s) => [...wheel(s * 0.78, 0.56, -1.35, 0.5, 0.24), ...wheel(s * 1.06, 0.56, -1.35, 0.5, 0.24)]).flat(),
      ...pair((s) => B(0.3, 0.04, 1.2, { x: s * 0.92, y: 1.12, z: -1.35 })).flat(), ...pair((s) => S(0.55, 0.06, 0.06, { x: s * 0.74, y: 1.08, z: -1.35 })).flat(),
      beam([0, 0.8, 1.7], [0, 0.55, 2.5], 0.22, 0.2, {}, 0.12, 0.12), P.torus(0.1, 0.03, { y: 0.55, z: 2.6, rx: HP, color: STEEL }, 10), // the drawbar, the lunette
      ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].flatMap(([sx, sz]) => [beam([sx * 0.45, 0.78, sz * 0.9 + 0.15], [sx * 2.0, 0.44, sz * 1.75 + 0.15], 0.2, 0.24, {}, 0.15, 0.16), ...jack(sx * 2.06, sz * 1.8 + 0.15, 0.46, 0.26)]),
      P.cyl(0.5, 0.6, 0.38, cam({ y: 1.2 }), 18), P.cyl(0.55, 0.55, 0.05, { y: 1.41, color: STEEL }, 20),
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(1.15, 0.3, 1.6, { y: 0.15 }),
      ...pair((s) => B(0.1, 0.78, 1.25, { x: s * 0.36, y: 0.62 })),
      ...pair((s) => [P.cyl(0.11, 0.11, 1.3, cam({ x: s * 0.52, y: 0.62, z: -0.05, rx: HP - 0.3 }), 12),         // the spring equilibrators
        S(0.08, 0.12, 0.12, { x: s * 0.47, y: 0.83, z: 0.55 }), S(0.08, 0.12, 0.12, { x: s * 0.47, y: 0.42, z: -0.65 })]).flat(),
      ...pair((s) => [B(0.6, 0.05, 0.9, { x: s * 0.95, y: 0.12, z: 0.25 }), ...seat(s * 1.05, 0.48, 0.15, 0.14), ...handwheel(s * 0.8, 0.66, 0.45, 0.13, 'z'),
        S(0.05, 0.05, 0.4, { x: s * 0.8, y: 0.66, z: 0.65 }), S(0.4, 0.05, 0.05, { x: s * 0.6, y: 0.66, z: 0.45 }),
        ...scope(s * 0.95, 1.0, 0.45, 0.5, 0.66)]).flat(),
      ...[-0.2, 0.2].flatMap((z) => dial(0.42, 1.0, z, 1)),
    ]), 0.8, 0, 0.3), at: [0, 1.44, 0] },
    gun: { geo: laid(a, [
      B(0.38, 0.38, 2.1, { z: 0.3 }), pinX(-0.46, 0.46, 0, 0, 0.08),
      ...pair((s) => stube(-0.4, 1.3, 0.07, { x: s * 0.1, y: -0.25 })).flat(),
      tube(-0.3, 1.2, 0.14), tube(-0.3, 4.7, 0.11, 0.072), tube(4.58, 4.7, 0.082), bore(4.7, 0.048),
      B(0.36, 0.4, 0.46, { z: -0.95 }), S(0.04, 0.24, 0.04, { x: -0.21, y: -0.05, z: -1.05, rx: 0.5 }),
      // the fuze setter-rammer on the right of the breech: its housing, the tray, the fuze-setter cups
      B(0.34, 0.4, 1.15, { x: 0.36, y: 0.02, z: -1.0 }), S(0.3, 0.05, 1.0, { x: 0.36, y: 0.24, z: -1.05 }),
      ...[0, 1].map((k) => P.cyl(0.08, 0.07, 0.12, { x: 0.36, y: 0.08, z: -0.35 + k * 0.0, rx: HP, color: STEEL }, 10)),
      S(0.12, 0.05, 0.05, { x: 0.22, y: 0.0, z: -0.6 }),
    ]), at: [0, 0.8, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 4.7),
    recoil: 0.45,
  };
});

// ---------------------------------------------------------------- 120 mm Gun M1 on Mount M1: the heaviest; the long
// platform on two four-tyred bogies, the side outriggers and end jacks with broad feet, a railed loading platform
// round the mount, the tall side frames with their two big equilibrators, the very long barrel with recuperators
// above and the buffer below, the power-rammer and fuze setter behind the breech, the power unit, seats both sides
export const buildFa120mm = vehicle(() => {
  const a = 0.8;
  return {
    hull: grime(merge([
      B(1.25, 0.46, 5.6, { y: 0.88 }), B(1.0, 0.06, 5.4, { y: 1.14 }),
      ...[2.1, -2.1].flatMap((z) => [S(2.6, 0.16, 0.18, { y: 0.6, z }), S(1.4, 0.2, 1.4, { y: 0.66, z }),
        ...pair((s) => [...wheel(s * 0.88, 0.6, z, 0.55, 0.26, { tread: 18 }), ...wheel(s * 1.18, 0.6, z, 0.55, 0.26, { tread: 18 })]).flat()]),
      ...pair((s) => [beam([s * 0.6, 0.85, 0], [s * 3.0, 0.5, 0], 0.28, 0.32, {}, 0.2, 0.2), ...jack(s * 3.1, 0, 0.52, 0.32)]).flat(),
      ...[1, -1].flatMap((d) => [beam([0, 0.8, d * 2.75], [0, 0.5, d * 3.2], 0.3, 0.28), ...jack(0, d * 3.28, 0.52, 0.32)]),
      // the loading platform round the mount, its railings
      B(2.7, 0.06, 2.5, { y: 1.18 }), ...[[-1.32, -1.2], [-1.32, 1.2], [1.32, -1.2], [1.32, 1.2], [-1.32, 0], [1.32, 0]].map(([x, z]) => S(0.04, 0.6, 0.04, { x, y: 1.5, z })),
      ...pair((s) => [S(0.04, 0.04, 2.44, { x: s * 1.32, y: 1.8, z: 0 }), S(0.04, 0.04, 2.44, { x: s * 1.32, y: 1.5, z: 0 })]).flat(),
      S(2.64, 0.04, 0.04, { y: 1.8, z: -1.2 }),
      P.cyl(0.62, 0.72, 0.3, cam({ y: 1.36 }), 20), P.cyl(0.66, 0.66, 0.06, { y: 1.53, color: STEEL }, 22),
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(1.5, 0.4, 2.1, { y: 0.2 }),
      ...pair((s) => B(0.14, 1.05, 1.7, { x: s * 0.5, y: 0.88 })),
      ...pair((s) => [P.cyl(0.16, 0.16, 1.45, cam({ x: s * 0.73, y: 0.8, z: 0.5, rx: 0.35 }), 14), P.cyl(0.17, 0.17, 0.07, { x: s * 0.73, y: 1.48, z: 0.75, rx: 0.35, color: STEEL }, 14)]).flat(),
      ...pair((s) => [...seat(s * 1.0, 0.72, 0.35, 0.4), S(0.5, 0.05, 0.05, { x: s * 0.82, y: 0.42, z: 0.35 }), ...handwheel(s * 0.75, 0.9, 0.75, 0.15, 'z'),
        S(0.05, 0.05, 0.3, { x: s * 0.75, y: 0.9, z: 0.6 }), S(0.2, 0.05, 0.05, { x: s * 0.66, y: 0.9, z: 0.48 }), ...scope(s * 0.9, 1.3, 0.55, 0.55, 0.9)]).flat(),
      ...[-0.35, 0.05, 0.45].flatMap((z) => dial(-0.57, 1.2, z, -1)),
      B(0.55, 0.5, 0.7, { x: 1.0, y: 0.25, z: -0.75 }), ...[-0.2, 0, 0.2].map((z) => S(0.02, 0.38, 0.05, { x: 1.28, y: 0.25, z: z - 0.75 })),   // the power unit, its cooling fins
    ]), 0.8, 0, 0.3), at: [0, 1.56, 0] },
    gun: { geo: laid(a, [
      B(0.55, 0.52, 3.0, { z: 0.4 }), pinX(-0.64, 0.64, 0, 0, 0.1),
      ...pair((s) => stube(-0.7, 2.0, 0.09, { x: s * 0.15, y: 0.34 })).flat(), stube(-0.6, 1.8, 0.12, { y: -0.35 }),
      tube(-0.5, 2.0, 0.21, 0.2), tube(-0.5, 6.7, 0.16, 0.105), tube(6.56, 6.7, 0.12), bore(6.7, 0.064),
      B(0.52, 0.58, 0.6, { z: -0.8 }), S(0.05, 0.3, 0.05, { x: -0.3, y: -0.05, z: -0.95, rx: 0.5 }),
      // the power rammer and the fuze setter behind the breech
      S(0.4, 0.06, 1.5, { y: -0.18, z: -1.8 }), ...pair((s) => S(0.04, 0.12, 1.5, { x: s * 0.2, y: -0.12, z: -1.8 })).flat(),
      B(0.42, 0.48, 1.6, { x: 0.5, y: 0.02, z: -1.6 }), ...[0, 1].map((k) => P.cyl(0.1, 0.085, 0.14, { x: 0.5, y: 0.3, z: -1.2 - k * 0.3, color: STEEL }, 10)),
      S(0.08, 0.08, 0.6, { x: 0.27, y: 0.02, z: -1.0 }),
    ]), at: [0, 1.15, 0.0], pitch: 0 },
    muzzle: muzzleAt(a, 6.7),
    recoil: 0.55,
  };
});

// ================================================================ artillery

// ---------------------------------------------------------------- Ordnance QF 25-pounder Mk II on Carriage Mk I: on
// its wheels (no turntable), the box trail with the slot that lets the breech recoil at high elevation, the small
// shield with its top folded back and the flap below, the double-baffle brake, the dial sight on the left
export const buildFa25pdr = vehicle(() => {
  const a = 0.35;
  return {
    hull: grime(merge([
      ...pair((s) => wheel(s * 0.84, 0.55, 0, 0.55, 0.24, { tread: 18 })).flat(), S(1.56, 0.12, 0.14, { y: 0.55 }),
      B(0.66, 0.3, 0.56, { y: 0.72, z: 0.04 }),
      // the box trail: the two side girders rising over the slot, closed behind it, down to the spade
      ...pair((s) => [beam([s * 0.17, 0.66, 0.0], [s * 0.17, 0.74, -0.7], 0.06, 0.26), beam([s * 0.17, 0.74, -0.7], [s * 0.1, 0.24, -2.6], 0.06, 0.26, {}, 0.06, 0.18)]).flat(),
      B(0.4, 0.05, 1.2, { y: 0.66, z: -1.75, rx: 0.27 }), B(0.38, 0.05, 2.2, { y: 0.42, z: -1.4, rx: 0.2 }),
      S(0.34, 0.08, 0.08, { y: 0.8, z: -0.9 }),
      ...spade(0, -2.66, 0, -1, 0.5, 0.36),
      S(0.26, 0.2, 0.25, { y: 0.3, z: -2.6 }), P.torus(0.09, 0.025, { y: 0.32, z: -2.72, rx: HP, color: STEEL }, 10),    // the trail's end, the trail eye
      rod([0.0, 0.36, -2.55], [0.0, 0.82, -3.25], 0.025),                                                     // the traversing handspike
      ...seat(-0.4, 0.68, -0.5, 0.55), S(0.3, 0.04, 0.05, { x: -0.25, y: 0.56, z: -0.5 }),                     // the layer's seat on the trail
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      ...pair((s) => B(0.05, 0.34, 0.5, { x: s * 0.15, y: 0.15, z: 0.0 })),
      B(0.42, 0.06, 0.55, { y: 0.0 }),
      // the shield: the plate, its top folded back, the cut corners, the flap below the axle
      B(1.36, 0.6, 0.035, { y: 0.18, z: 0.38, rx: -0.12 }), B(1.36, 0.16, 0.035, { y: 0.53, z: 0.31, rx: -0.75 }),
      ...pair((s) => B(0.2, 0.2, 0.035, { x: s * 0.7, y: 0.46, z: 0.34, rz: s * 0.7, rx: -0.12 })),
      B(1.2, 0.3, 0.03, { y: -0.26, z: 0.42, rx: 0.12 }),
      P.box(0.15, 0.1, 0.05, { x: -0.22, y: 0.3, z: 0.39, color: 0x1c1d18 }),
      ...[-0.5, -0.17, 0.17, 0.5].map((x) => P.sphere(0.022, cam({ x, y: 0.43, z: 0.37, sz: 0.6 }), 5, 3)),
      // the dial sight on its bracket (left), the elevating handwheel left, the traverse handwheel right
      S(0.05, 0.4, 0.05, { x: -0.3, y: 0.3, z: -0.1 }), P.cyl(0.07, 0.07, 0.1, { x: -0.3, y: 0.53, z: -0.1, color: STEEL }, 12), P.cyl(0.035, 0.035, 0.08, { x: -0.3, y: 0.6, z: -0.06, rx: 0.6, color: RUBBER, surf: 'rubber' }, 8),
      S(0.18, 0.04, 0.04, { x: -0.22, y: 0.3, z: -0.1 }),
      ...handwheel(-0.28, 0.1, -0.2, 0.1), ...handwheel(0.26, 0.08, -0.15, 0.09),
      S(0.1, 0.04, 0.04, { x: -0.21, y: 0.1, z: -0.2 }), S(0.1, 0.04, 0.04, { x: 0.2, y: 0.08, z: -0.15 }),
    ]), 0.8, 0, 0.3), at: [0, 0.88, 0.08] },
    gun: { geo: laid(a, [
      B(0.2, 0.2, 1.35, { z: 0.15, y: -0.07 }), pinX(-0.18, 0.18, 0, 0, 0.05),
      stube(-0.3, 0.85, 0.065, { y: -0.22 }), stube(-0.2, 0.7, 0.045, { y: -0.12, x: 0.07 }),                 // the buffer and recuperator under the barrel
      tube(-0.3, 2.06, 0.078, 0.058), tube(0.65, 0.8, 0.085),
      ...brake2(2.04, 0.062), bore(2.04 + 0.062 * 5.2, 0.046),
      S(0.27, 0.3, 0.32, { z: -0.48 }), S(0.035, 0.3, 0.04, { x: 0.16, y: 0.0, z: -0.62 }),                     // the breech ring, the sliding block's lever
    ]), at: [0, 0.27, 0.0], pitch: 0 },
    muzzle: muzzleAt(a, 2.36),
    recoil: 0.4,
  };
});

// ---------------------------------------------------------------- 105 mm Howitzer M2A1 on Carriage M2A2: the split
// trails with their big spades, combat-tyred wheels, the flat shield with its top folded forward, the heavy recoil
// cylinder under the short barrel, the equilibrators beside the cradle, the panoramic sight on the left
export const buildFa105 = vehicle(() => {
  const a = 0.42;
  return {
    hull: grime(merge([
      ...pair((s) => wheel(s * 0.96, 0.5, 0, 0.5, 0.27, { tread: 14, lugs: true })).flat(), S(1.8, 0.13, 0.15, { y: 0.5 }),
      B(0.95, 0.24, 0.6, { y: 0.62, z: -0.05 }), ...pair((s) => S(0.14, 0.2, 0.36, { x: s * 0.58, y: 0.5 })).flat(),
      ...pair((s) => trail([s * 0.3, 0.6, -0.3], [s * 1.22, 0.12, -3.55], { w: 0.2, h: 0.28, w2: 0.13, h2: 0.17, sw: 0.66, sh: 0.48, lunette: s < 0 })).flat(),
      ...pair((s) => S(0.08, 0.22, 0.16, { x: s * 0.34, y: 0.68, z: -0.34 })).flat(),
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(0.8, 0.1, 0.8, { y: 0.05 }),
      ...pair((s) => B(0.07, 0.5, 0.7, { x: s * 0.22, y: 0.3, z: 0.0 })),
      // the shield: the flat plate, its top folded forward, the apron below
      B(1.62, 0.6, 0.035, { y: 0.26, z: 0.46, rx: -0.06 }), B(1.62, 0.14, 0.035, { y: 0.6, z: 0.5, rx: 0.6 }),
      B(1.5, 0.32, 0.03, { y: -0.2, z: 0.48, rx: 0.15 }), S(0.1, 0.5, 0.05, { y: 0.1, z: 0.3, rx: 0.5 }),
      P.box(0.18, 0.1, 0.05, { x: -0.32, y: 0.38, z: 0.46, color: 0x1c1d18 }),
      ...[-0.65, -0.22, 0.22, 0.65].map((x) => P.sphere(0.022, cam({ x, y: 0.5, z: 0.44, sz: 0.6 }), 5, 3)),
      ...pair((s) => [P.cyl(0.07, 0.07, 0.62, { x: s * 0.34, y: 0.38, z: 0.16, rx: 0.35, color: STEEL }, 10), P.cyl(0.05, 0.05, 0.3, cam({ x: s * 0.34, y: 0.75, z: 0.3, rx: 0.35 }), 8)]).flat(), // the equilibrators
      // the panoramic telescope (left), the elevating and traversing handwheels (left)
      S(0.05, 0.42, 0.05, { x: -0.36, y: 0.3, z: -0.25 }), P.cyl(0.06, 0.06, 0.14, { x: -0.36, y: 0.58, z: -0.25, color: STEEL }, 10), P.box(0.06, 0.06, 0.12, { x: -0.36, y: 0.66, z: -0.2, color: STEEL }),
      S(0.14, 0.04, 0.04, { x: -0.29, y: 0.3, z: -0.25 }),
      ...handwheel(-0.33, 0.24, -0.05, 0.11), ...handwheel(-0.33, 0.06, -0.32, 0.1), S(0.1, 0.04, 0.04, { x: -0.27, y: 0.24, z: -0.05 }), S(0.1, 0.04, 0.04, { x: -0.27, y: 0.06, z: -0.32 }),
    ]), 0.8, 0, 0.3), at: [0, 0.68, 0] },
    gun: { geo: laid(a, [
      B(0.26, 0.12, 1.55, { y: -0.08, z: 0.2 }), pinX(-0.26, 0.26, 0, 0, 0.06),
      P.cyl(0.12, 0.12, 1.75, cam({ y: -0.22, z: 0.25, rx: HP }), 14), S(0.18, 0.18, 0.06, { y: -0.22, z: 1.14 }),  // the recoil cylinder
      tube(-0.5, 2.0, 0.095, 0.078), tube(1.88, 2.0, 0.088), bore(2.0, 0.055),
      B(0.32, 0.34, 0.38, { z: -0.7 }), S(0.04, 0.04, 0.3, { x: 0.18, y: 0.1, z: -0.8 }),
    ]), at: [0, 0.44, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 2.0),
    recoil: 0.4,
  };
});

// ---------------------------------------------------------------- 155 mm Gun M1 'Long Tom' on Carriage M1: the
// long barrel, the twin-axle bogie with dual tyres, the firing jack under the front, the very long split trails
// with their great spades, the two big upright equilibrators, recuperators above and the buffer below the barrel
export const buildFaLongTom = vehicle(() => {
  const a = 0.3;
  return {
    hull: grime(merge([
      ...[0.15, -0.95].flatMap((z) => [S(2.3, 0.14, 0.16, { y: 0.56, z }), ...pair((s) => [...wheel(s * 0.84, 0.56, z, 0.56, 0.24, { tread: 16, lugs: true }), ...wheel(s * 1.1, 0.56, z, 0.56, 0.24, { tread: 16, lugs: true })]).flat()]),
      S(1.4, 0.24, 1.5, { y: 0.66, z: -0.4 }), B(1.45, 0.46, 2.3, { y: 1.0, z: -0.2 }), B(1.2, 0.06, 2.1, { y: 1.25, z: -0.2 }),
      // the firing jack under the front
      P.cyl(0.11, 0.11, 0.7, cam({ y: 0.45, z: 1.2 }), 10), P.cyl(0.4, 0.44, 0.08, { y: 0.04, z: 1.2, color: STEEL }, 18), S(0.3, 0.3, 0.3, { y: 0.85, z: 1.1 }),
      ...pair((s) => trail([s * 0.55, 0.9, -1.2], [s * 2.0, 0.18, -6.3], { w: 0.3, h: 0.42, w2: 0.2, h2: 0.24, sw: 0.95, sh: 0.62, lunette: s < 0 })).flat(),
      ...pair((s) => S(0.12, 0.3, 0.3, { x: s * 0.6, y: 0.95, z: -1.25 })).flat(),
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(1.25, 0.2, 1.9, { y: 0.1 }),
      ...pair((s) => B(0.12, 0.85, 1.5, { x: s * 0.4, y: 0.5, z: 0.05 })),
      ...pair((s) => [P.cyl(0.15, 0.15, 1.3, cam({ x: s * 0.6, y: 0.62, z: 0.55, rx: 0.22 }), 14), P.cyl(0.16, 0.16, 0.07, { x: s * 0.6, y: 1.25, z: 0.7, rx: 0.22, color: STEEL }, 14), S(0.1, 0.14, 0.18, { x: s * 0.5, y: 0.15, z: 0.42 })]).flat(),
      ...pair((s) => B(0.55, 0.05, 1.1, { x: s * 0.85, y: 0.12, z: -0.4 })).flat(),                           // the layers' footboards
      S(0.06, 0.6, 0.06, { x: -0.6, y: 0.5, z: -0.45 }), P.cyl(0.07, 0.07, 0.16, { x: -0.6, y: 0.86, z: -0.45, color: STEEL }, 10), P.box(0.07, 0.07, 0.14, { x: -0.6, y: 0.96, z: -0.4, color: STEEL }), // the panoramic sight
      S(0.16, 0.05, 0.05, { x: -0.52, y: 0.5, z: -0.45 }),
      ...handwheel(-0.6, 0.38, -0.1, 0.14), ...handwheel(0.6, 0.38, -0.1, 0.14), ...pair((s) => S(0.16, 0.05, 0.05, { x: s * 0.52, y: 0.38, z: -0.1 })).flat(),
    ]), 0.8, 0, 0.3), at: [0, 1.28, 0] },
    gun: { geo: laid(a, [
      B(0.5, 0.46, 2.9, { z: 0.3 }), pinX(-0.48, 0.48, 0, 0, 0.1),
      ...pair((s) => stube(-0.9, 1.6, 0.08, { x: s * 0.14, y: 0.3 })).flat(), stube(-0.8, 1.5, 0.12, { y: -0.32 }),
      tube(-1.2, 1.2, 0.2, 0.18), tube(-1.2, 5.8, 0.16, 0.115), tube(5.68, 5.8, 0.13), bore(5.8, 0.08),
      P.cyl(0.3, 0.3, 0.45, cam({ z: -1.4, rx: HP }), 16), S(0.05, 0.05, 0.4, { x: 0.3, y: 0.1, z: -1.5 }),   // the breech ring, the operating lever
      S(0.32, 0.05, 0.9, { y: -0.22, z: -2.0 }), ...pair((s) => S(0.04, 0.1, 0.9, { x: s * 0.16, y: -0.18, z: -2.0 })).flat(), // the loading tray
    ]), at: [0, 0.8, 0.25], pitch: 0 },
    muzzle: muzzleAt(a, 5.8),
    recoil: 0.6,
  };
});

// ================================================================ rockets

// ---------------------------------------------------------------- Land Mattress (Projector, Rocket, 3-inch, No. 8):
// 32 tubes in four rows of eight, held by end frames, on a two-wheeled carriage with a single trail; the launcher
// on its yoke, laid by the elevating arc and handwheel on the right
export const buildFaLandMattress = vehicle(() => {
  const a = 0.6, cols = 8, rows = 4, p = 0.105, hx = ((cols - 1) * p) / 2 + 0.07, hy = ((rows - 1) * p) / 2 + 0.07;
  const frame = (z) => [S(hx * 2, 0.04, 0.05, { y: hy, z }), S(hx * 2, 0.04, 0.05, { y: -hy, z }), S(0.04, hy * 2 + 0.04, 0.05, { x: hx, z }), S(0.04, hy * 2 + 0.04, 0.05, { x: -hx, z }),
    ...Array.from({ length: rows - 1 }, (_, j) => S(hx * 2, 0.02, 0.04, { y: -hy + 0.07 + (j + 0.5) * p, z }))];
  return {
    hull: grime(merge([
      ...pair((s) => wheel(s * 0.78, 0.4, 0, 0.4, 0.18, { tread: 14 })).flat(), S(1.42, 0.1, 0.12, { y: 0.4 }),
      ...trail([0, 0.42, -0.1], [0, 0.12, -2.1], { w: 0.12, h: 0.14, sw: 0.4, sh: 0.3, lunette: true }),
      P.cyl(0.09, 0.11, 0.3, cam({ y: 0.58 }), 10),                                                          // the pivot post
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(1.26, 0.07, 0.3, { y: 0.0 }), ...pair((s) => B(0.06, 0.5, 0.24, { x: s * 0.6, y: 0.27 })),          // the yoke
      S(0.04, 0.5, 0.42, { x: 0.68, y: 0.3, z: 0.0 }), ...handwheel(0.72, 0.18, -0.3, 0.1), S(0.04, 0.04, 0.2, { x: 0.68, y: 0.18, z: -0.2 }), // the elevating arc and handwheel
    ]), 0.8, 0, 0.3), at: [0, 0.73, 0] },
    gun: { geo: laid(a, [
      ...Array.from({ length: cols * rows }, (_, k) => {
        const i = k % cols, j = Math.floor(k / cols);
        return [bore(0.8, 0.034, { x: (i - (cols - 1) / 2) * p, y: (j - (rows - 1) / 2) * p }), P.cyl(0.042, 0.042, 1.5, cam({ x: (i - (cols - 1) / 2) * p, y: (j - (rows - 1) / 2) * p, z: 0.05, rx: HP, ...(k % 2 ? { color: 0x5a5a3e } : {}) }), 10)];
      }).flat(),
      ...frame(0.78), ...frame(-0.68), ...frame(0.05),
      pinX(-0.6, 0.6, 0, 0.05, 0.035),
      ...Array.from({ length: cols }, (_, i) => P.box(0.05, 0.05, 0.04, { x: (i - (cols - 1) / 2) * p, y: -hy - 0.02, z: -0.72, color: 0x1c1d18 })), // the contact boxes under the breech ends
    ]), at: [0, 0.38, 0], pitch: 0 },
    muzzle: muzzleAt(a, 0.8),
    recoil: 0.02,
  };
});

// ================================================================ light AA

/** A .50 cal M2 HB along +z with its receiver at (x, y, z): the receiver, the back plate's grips, the barrel and its
 * perforated jacket's collar, the flash hider. */
const m2hb = (x, y, z) => [
  S(0.11, 0.14, 0.62, { x, y, z }), S(0.08, 0.05, 0.08, { x, y: y - 0.03, z: z - 0.35 }),
  stube(z + 0.31, z + 1.45, 0.03, { x, y: y + 0.02 }), stube(z + 0.31, z + 0.5, 0.045, { x, y: y + 0.02 }),
  P.cyl(0.04, 0.032, 0.1, { x, y: y + 0.02, z: z + 1.48, rx: HP, color: STEEL }, 8), bore(z + 1.53, 0.016, { x, y: y + 0.02 }),
];

// ---------------------------------------------------------------- M55: the M45 Maxson quad .50 mount on the M20
// trailer, set down on its four corner jacks; the armoured tub, the gunner's curved shield with the reflector sight
// over it, two .50s each side in their trays with the big ammunition chests outboard, the battery box at the back
export const buildFaM55 = vehicle(() => {
  const a = 0.5, fy = 0.62;
  return {
    hull: grime(merge([
      B(1.6, 0.16, 2.4, { y: fy }), ...pair((s) => B(0.1, 0.24, 2.5, { x: s * 0.82, y: fy - 0.04 })).flat(),   // the trailer's bed and side members
      ...pair((s) => [...wheel(s * 1.02, 0.42, 0, 0.42, 0.22, { tread: 14, lugs: true }), S(0.3, 0.08, 0.1, { x: s * 0.88, y: 0.45, z: 0 }),
        B(0.3, 0.03, 1.0, { x: s * 1.02, y: 0.92, z: 0 }), B(0.3, 0.03, 0.3, { x: s * 1.02, y: 0.82, z: 0.6, rx: 0.7 }), B(0.3, 0.03, 0.3, { x: s * 1.02, y: 0.82, z: -0.6, rx: -0.7 })]).flat(), // the wheels and their mudguards
      ...[[-0.78, 1.15], [0.78, 1.15], [-0.78, -1.15], [0.78, -1.15]].flatMap(([x, z]) => jack(x * 1.12, z, fy - 0.08, 0.16)), // the corner jacks
      beam([0, fy, 1.2], [0, 0.42, 2.05], 0.12, 0.12), P.torus(0.08, 0.025, { y: 0.42, z: 2.14, rx: HP, color: STEEL }, 10), // the drawbar, the lunette
      S(0.06, 0.4, 0.06, { y: 0.22, z: 1.9 }),                                                                   // its prop stand
      P.cyl(0.5, 0.55, 0.14, cam({ y: fy + 0.15 }), 20), P.cyl(0.48, 0.48, 0.04, { y: fy + 0.24, color: STEEL }, 20), // the mount's base ring
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      P.cyl(0.42, 0.46, 0.4, { y: 0.2, color: STEEL }, 16),                                                    // the turret's armoured lower body
      B(0.62, 0.45, 0.62, { y: 0.45, z: -0.05 }),                                                              // the gunner's tub
      B(0.7, 0.45, 0.35, { y: 0.35, z: -0.48 }), S(0.6, 0.04, 0.36, { y: 0.58, z: -0.48 }),                  // the battery and charger box at the back
      ...seat(0, 0.75, -0.2, 0.5), S(0.4, 0.04, 0.15, { y: 0.42, z: 0.3 }),                                    // the gunner's seat, the foot rest
      ...pair((s) => S(0.04, 0.35, 0.06, { x: s * 0.2, y: 0.85, z: 0.15, rx: -0.4 })).flat(),                  // the control handles
      ...pair((s) => B(0.06, 0.5, 0.42, { x: s * 0.36, y: 0.85, z: 0.0 })).flat(),                              // the trunnion brackets
    ]), 0.8, 0, 0.3), at: [0, fy + 0.26, 0] },
    gun: { geo: laid(a, [
      pinX(-0.72, 0.72, 0, 0, 0.04),
      // the gunner's shield: the curved front (three plates), its top folded back, the sight's window
      B(0.56, 0.62, 0.03, { y: 0.14, z: 0.32 }), ...pair((s) => B(0.24, 0.62, 0.03, { x: s * 0.37, y: 0.14, z: 0.27, ry: s * 0.5 })).flat(),
      B(0.56, 0.14, 0.03, { y: 0.5, z: 0.27, rx: -0.6 }), P.box(0.22, 0.12, 0.035, { y: 0.28, z: 0.33, color: 0x1c1d18 }),
      S(0.04, 0.2, 0.04, { y: 0.55, z: 0.12 }), S(0.16, 0.12, 0.08, { y: 0.68, z: 0.12 }), P.box(0.14, 0.1, 0.02, { y: 0.72, z: 0.17, rx: -0.5, color: GLASS }), // the reflector sight
      // each side: the tray with its two guns one over the other, the ammunition chests outboard
      ...pair((s) => [
        B(0.05, 0.58, 0.8, { x: s * 0.5, y: 0.12, z: 0.0 }), S(0.36, 0.05, 0.75, { x: s * 0.66, y: -0.18, z: 0.0 }),
        ...m2hb(s * 0.62, 0.0, 0.0), ...m2hb(s * 0.62, 0.28, 0.0),
        B(0.22, 0.62, 0.48, { x: s * 0.86, y: 0.12, z: -0.12, color: 0x4a4c38 }), S(0.24, 0.03, 0.5, { x: s * 0.86, y: 0.44, z: -0.12 }),
        ...[0.0, 0.28].map((y) => S(0.1, 0.04, 0.16, { x: s * 0.74, y: y + 0.07, z: -0.05 })),              // the feed chutes
      ]).flat(),
    ]), at: [0, 0.82, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 1.53),
    recoil: 0.02,
  };
});

// ---------------------------------------------------------------- 37 mm Gun M1A2 on Carriage M3A1: the four-wheel
// carriage let down on its outriggers and jacks, the long thin barrel with the recoil spring round its breech end,
// the 10-round clip lying in the feed on the left, the two layers' seats with their handwheels and sights
export const buildFaM1_37 = vehicle(() => {
  const a = 0.7;
  return {
    hull: grime(merge([
      B(0.46, 0.22, 3.3, { y: 0.46 }),                                                                         // the chassis
      ...[1.3, -1.3].flatMap((z) => [S(1.36, 0.09, 0.11, { y: 0.44, z }), ...pair((s) => wheel(s * 0.74, 0.44, z, 0.38, 0.18, { tread: 14 })).flat(),
        ...pair((s) => [B(0.3, 0.03, 0.5, { x: s * 0.74, y: 0.88, z }), B(0.3, 0.03, 0.3, { x: s * 0.74, y: 0.77, z: z + 0.35, rx: 0.65 }), B(0.3, 0.03, 0.3, { x: s * 0.74, y: 0.77, z: z - 0.35, rx: -0.65 }),
          S(0.4, 0.04, 0.05, { x: s * 0.44, y: 0.86, z })]).flat()]),
      ...pair((s) => [beam([s * 0.2, 0.46, 0], [s * 1.6, 0.32, 0], 0.15, 0.16, {}, 0.11, 0.11), ...jack(s * 1.67, 0, 0.34)]).flat(),
      ...[1, -1].flatMap((d) => [beam([0, 0.46, d * 1.6], [0, 0.34, d * 1.9], 0.18, 0.16), ...jack(0, d * 1.96, 0.36)]),
      P.torus(0.09, 0.026, { y: 0.44, z: 2.12, rx: HP, color: STEEL }, 10), S(0.08, 0.08, 0.18, { y: 0.44, z: 2.0 }),
      P.cyl(0.55, 0.6, 0.12, cam({ y: 0.62 }), 20), P.cyl(0.52, 0.52, 0.04, { y: 0.7, color: STEEL }, 20),
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(0.8, 0.07, 0.9, { y: 0.035 }), ...pair((s) => B(0.55, 0.04, 0.6, { x: s * 0.62, y: 0.02, z: 0.0 })),
      ...pair((s) => B(0.07, 0.58, 0.55, { x: s * 0.22, y: 0.35, z: 0.05 })),                                  // the side frames
      ...pair((s) => [...seat(s * 0.7, 0.4, -0.25, 0.04), ...handwheel(s * 0.62, 0.58, 0.2, 0.11, 'z'),
        S(Math.abs(0.62 - 0.26), 0.05, 0.05, { x: s * 0.44, y: 0.58, z: 0.3 }),
        S(0.04, 0.45, 0.04, { x: s * 0.55, y: 0.88, z: 0.32 }), ...scope(s * 0.55, 1.12, 0.32, 0.36, 1.1)]).flat(),
    ]), 0.8, 0, 0.3), at: [0, 0.72, 0] },
    gun: { geo: laid(a, [
      B(0.24, 0.28, 1.15, { z: -0.15 }), pinX(-0.28, 0.28, 0, 0, 0.045),                                      // the receiver in its cradle, the trunnions
      S(0.36, 0.08, 0.5, { x: -0.3, y: 0.08, z: -0.2 }),                                                       // the feed tray on the left…
      ...Array.from({ length: 10 }, (_, k) => P.cyl(0.022, 0.022, 0.36, { x: -0.18 - k * 0.04, y: 0.15, z: -0.22, rx: HP, color: BRASS, surf: 'metal' }, 6)), // …a clip of ten rounds lying in it
      S(0.18, 0.06, 0.38, { y: -0.22, z: -0.6, rx: 0.4 }),                                                     // the case chute
      S(0.05, 0.28, 0.4, { y: -0.26, z: 0.05 }),                                                               // the elevating arc
      stube(0.42, 1.1, 0.07), tube(0.42, 2.45, 0.042, 0.034), P.cyl(0.042, 0.042, 0.08, { z: 2.42, rx: HP, color: STEEL }, 10), bore(2.46, 0.019),
    ]), at: [0, 0.62, 0.05], pitch: 0 },
    muzzle: muzzleAt(a, 2.46),
    recoil: 0.1,
  };
});
