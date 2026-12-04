// State of War: 1942's late-war Allied jets, rocket interceptors and (invented) vertical-launch interceptors, at
// their real overall lengths (z forward, y up, x to the right; aircraft in flight round y = 0, ground units on y = 0):
//   buildFaMeteor / buildFaP80 / buildFaVampire   the first jet fighters: the Meteor's two mid-wing nacelles and
//                                                 high cruciform tail, the P-80's wing-root intakes and tip tanks,
//                                                 the Vampire's central pod and twin booms
//   buildFaMX324 / buildFaXP79 / buildFaRocketRam the flying-wing rocket interceptors (prone pilots; the XP-79's
//                                                 armoured leading edge and twin fins; the Ram: invented, swept)
//   buildFaLark / buildFaLark2 / buildFaSkyhook   invented manned rocket interceptors with boosters on a raised
//                                                 launch rail on a mobile trailer (straight wing and H tail; swept
//                                                 wing and V tail; delta with tip fins and wingtip rocket pods)
import { P, merge, pair, grime, limb } from '../units/geometry.js';
import { vehicle } from './support.js';
import { body, surface, fin } from './airKit.js';
import { STEEL, GLASS, C } from './sow42Detail.js';

const BODY = 0x6a6a4a, RUBBER = 0x1f201c, HOLE = 0x1c1d18, JET = 0x55554a, BOOST = 0x58594c;
const PI = Math.PI, HP = PI / 2;
const cam = (o = {}) => ({ color: BODY, ...C, ...o });
const B = (w, h, d, o) => P.box(w, h, d, cam(o));
const S = (w, h, d, o) => P.box(w, h, d, { color: STEEL, ...o });
const G = { color: GLASS, surf: 'glass' };
const M = { color: JET, surf: 'metal' };
const tube = (z0, z1, r0, r1 = r0, o = {}, n = 14) => P.cyl(r1, r0, z1 - z0, { color: STEEL, ...o, z: (z0 + z1) / 2, rx: HP }, n);
const hole = (z, r, o = {}) => P.cyl(r, r, 0.02, { ...o, z, rx: HP, color: HOLE }, 12);
const beam = (a, b, w, h, o = {}) => limb(a, b, [[0, w / 2, h / 2, 8], [1, w / 2, h / 2, 8]], cam(o), 8);
const rod = (a, b, r, o = { color: STEEL }) => limb(a, b, [[0, r, r, 2], [1, r, r, 2]], o, 10);
/** A jet / rocket nozzle: a metal ring from z0 back to z1 with the dark hole at its end. */
const nozzle = (x, y, z0, z1, r) => [tube(z1, z0, r * 0.9, r, { x, y, ...M }), hole(z1 - 0.01, r * 0.75, { x, y })];
/** Merge and scale the model uniformly to its real overall length L (z extent). */
function fit(parts, L) {
  const g = merge(parts.flat(Infinity));
  g.computeBoundingBox();
  const k = L / (g.boundingBox.max.z - g.boundingBox.min.z);
  g.scale(k, k, k);
  g.computeBoundingSphere();
  return g;
}

// ================================================================ jet fighters

// ---------------------------------------------------------------- Gloster Meteor F.1: a long round fuselage, the
// straight wing with a Welland in a fat nacelle at mid-span each side, the tailplane high on the fin with its bullet
export const buildFaMeteor = vehicle(() => {
  const c = cam(), wy = -0.15, nx = 2.3;
  return { hull: fit([
    body([[6.3, -0.05, 0.05, 0.05], [5.9, -0.05, 0.35, 0.4], [5.0, 0, 0.55, 0.62], [3.5, 0.02, 0.62, 0.7], [1.0, 0.05, 0.62, 0.72], [-1.5, 0.1, 0.5, 0.6], [-4.0, 0.25, 0.3, 0.4], [-5.6, 0.35, 0.15, 0.22], [-6.0, 0.38, 0.08, 0.1]], c, 16),
    body([[4.6, 0.55, 0.05, 0.04], [4.1, 0.6, 0.38, 0.32], [2.9, 0.62, 0.36, 0.3], [2.4, 0.6, 0.1, 0.08]], G),          // the canopy
    ...pair((s) => [0.1, -0.2].map((y) => tube(4.4, 5.1, 0.045, 0.045, { x: s * 0.5, y }))).flat(),                   // the four Hispanos
    ...pair((s) => surface([[s * 0.4, wy, 0.6, 1.55, 0.18], [s * nx, wy + 0.05, 0.62, 1.35, 0.15], [s * 6.55, wy + 0.3, 0.75, 0.72, 0.06]], c)),
    ...pair((s) => [
      body([[2.95, wy, 0.5, 0.5], [2.6, wy, 0.6, 0.6], [0.5, wy, 0.62, 0.62], [-1.4, wy, 0.45, 0.45], [-1.9, wy, 0.36, 0.36]], { x: s * nx, ...c }, 16),
      hole(2.96, 0.42, { x: s * nx, y: wy }), P.cone(0.18, 0.4, { x: s * nx, y: wy, z: 2.85, rx: HP, ...M }, 10),     // the intake and its bullet
      ...nozzle(s * nx, wy, -1.8, -2.1, 0.32),
    ]).flat(),
    fin([[0.4, -4.9, 0.85, 0.08], [1.3, -5.2, 0.65, 0.06], [2.2, -5.45, 0.4, 0.04]], c),
    ...pair((s) => surface([[s * 0.05, 1.2, -5.2, 0.6, 0.06], [s * 2.4, 1.25, -5.35, 0.35, 0.03]], c)),
    body([[-4.4, 1.2, 0.03, 0.03], [-4.7, 1.2, 0.12, 0.12], [-5.9, 1.2, 0.12, 0.12], [-6.3, 1.2, 0.03, 0.03]], c, 10),   // the bullet
  ], 12.6) };
});

// ---------------------------------------------------------------- P-80A Shooting Star: one J33 in a smooth fuselage,
// the intakes at the wing roots, the teardrop canopy, the low straight wing with tip tanks, six .50s in the nose
export const buildFaP80 = vehicle(() => {
  const c = cam(), wy = -0.35;
  return { hull: fit([
    body([[5.25, 0, 0.04, 0.04], [4.7, 0, 0.35, 0.35], [3.5, 0.05, 0.6, 0.62], [1.0, 0.05, 0.65, 0.7], [-2.0, 0.1, 0.58, 0.6], [-4.3, 0.15, 0.4, 0.42], [-5.05, 0.15, 0.33, 0.33]], c, 16),
    ...nozzle(0, 0.15, -5.0, -5.25, 0.29),
    body([[3.1, 0.6, 0.04, 0.04], [2.6, 0.62, 0.32, 0.3], [1.5, 0.6, 0.3, 0.25], [0.6, 0.55, 0.05, 0.04]], G),
    ...pair((s) => [0.08, 0.18, 0.28].map((x) => P.box(0.05, 0.05, 0.12, { x: s * x, y: 0.3, z: 4.3, color: HOLE }))).flat(), // the six gun ports
    ...pair((s) => [
      body([[1.9, 0.05, 0.05, 0.05], [1.75, 0.05, 0.2, 0.3], [0.0, 0.05, 0.22, 0.32], [-1.2, 0.05, 0.05, 0.1]], { x: s * 0.66, ...c }, 12),
      P.box(0.22, 0.42, 0.03, { x: s * 0.72, y: 0.05, z: 1.76, color: HOLE }),
      surface([[s * 0.3, wy, 0.2, 1.45, 0.17], [s * 5.6, wy + 0.25, -0.2, 0.6, 0.06]], c),
      body([[1.75, wy + 0.23, 0.04, 0.04], [1.2, wy + 0.23, 0.27, 0.27], [-1.2, wy + 0.23, 0.27, 0.27], [-1.9, wy + 0.23, 0.05, 0.05]], { x: s * 5.85, ...c }, 12), // the tip tank
    ]).flat(),
    fin([[0.3, -3.9, 0.9, 0.08], [1.2, -4.3, 0.6, 0.06], [1.9, -4.6, 0.35, 0.04]], c),
    ...pair((s) => surface([[s * 0.1, 0.3, -4.2, 0.65, 0.06], [s * 2.15, 0.35, -4.45, 0.32, 0.03]], c)),
  ], 10.5) };
});

// ---------------------------------------------------------------- Vampire F.1: the short pod (cockpit, Goblin, the
// exhaust at its tail) on a thick straight wing with intakes in the roots, the booms to twin fins and a tailplane
export const buildFaVampire = vehicle(() => {
  const c = cam(), bx = 1.6;
  return { hull: fit([
    body([[4.7, 0, 0.04, 0.04], [4.3, 0, 0.35, 0.38], [3.4, 0.02, 0.58, 0.68], [1.5, 0.05, 0.65, 0.78], [0, 0.05, 0.62, 0.72], [-0.8, 0.05, 0.45, 0.5], [-1.1, 0.05, 0.36, 0.37]], c, 16),
    ...nozzle(0, 0.05, -1.05, -1.3, 0.32),
    body([[3.5, 0.55, 0.04, 0.04], [3.0, 0.62, 0.36, 0.32], [2.0, 0.62, 0.35, 0.3], [1.5, 0.6, 0.05, 0.04]], G),
    ...pair((s) => [-0.08, 0.08].map((dx) => P.box(0.05, 0.05, 0.14, { x: s * (0.25 + dx), y: -0.6, z: 2.8, color: HOLE }))).flat(), // the cannon ports
    ...pair((s) => [
      surface([[s * 0.4, 0, 0.4, 1.7, 0.22], [s * bx, 0.03, 0.35, 1.5, 0.18], [s * 6.1, 0.25, 0.0, 0.55, 0.06]], c),
      P.box(0.7, 0.12, 0.1, { x: s * 0.98, y: 0.01, z: 1.93, color: HOLE }),                                       // the root intake
      body([[1.4, 0, 0.18, 0.2], [0.5, 0.02, 0.24, 0.28], [-2.5, 0.1, 0.18, 0.2], [-4.2, 0.15, 0.14, 0.16], [-4.5, 0.15, 0.06, 0.06]], { x: s * bx, ...c }, 12),
      fin([[-0.35, -3.95, 0.5, 0.05, s * bx], [0.4, -4.05, 0.6, 0.05, s * bx], [1.2, -4.25, 0.38, 0.04, s * bx]], c),
    ]).flat(),
    surface([[-bx - 0.05, 0.45, -4.15, 0.45, 0.05], [bx + 0.05, 0.45, -4.15, 0.45, 0.05]], c),
  ], 9.4) };
});

// ================================================================ rocket interceptors

// ---------------------------------------------------------------- MX-324: Northrop's small rocket glider, the
// pilot lying in the glazed nose of a short pod, the swept wing, a little fin, the Aerojet chamber in the tail
export const buildFaMX324 = vehicle(() => {
  const c = cam();
  return { hull: fit([
    body([[2.15, 0, 0.04, 0.04], [1.9, 0, 0.3, 0.22], [1.2, 0.02, 0.45, 0.32], [-0.6, 0.02, 0.45, 0.32], [-1.6, 0.02, 0.22, 0.18]], c, 14),
    body([[2.17, 0, 0.04, 0.04], [1.9, 0, 0.31, 0.23], [1.45, 0.03, 0.42, 0.31], [1.3, 0.03, 0.2, 0.15]], G, 14),
    ...nozzle(0, 0.02, -1.55, -1.9, 0.13),
    ...pair((s) => surface([[s * 0.3, 0, 0.3, 1.25, 0.16], [s * 1.5, 0.04, -0.15, 0.95, 0.12], [s * 4.85, 0.25, -1.05, 0.35, 0.035]], c)),
    fin([[0.2, -1.1, 0.4, 0.035], [0.9, -1.4, 0.25, 0.025]], c),
    ...pair((s) => P.box(0.04, 0.12, 0.5, { x: s * 4.6, y: 0.16, z: -1.0, color: STEEL })).flat(),                 // the tip skids
  ], 4.3) };
});

// ---------------------------------------------------------------- XP-79: the rocket flying wing, its thick welded
// magnesium wing nosed in steel armour to ram, the prone pilot under the nose glazing, twin fins, two chambers
export const buildFaXP79 = vehicle(() => {
  const c = cam(), ARM = { color: 0x4a4c48, surf: 'metal' };
  return { hull: fit([
    body([[2.1, 0, 0.04, 0.04], [1.9, 0, 0.35, 0.22], [1.2, 0, 0.6, 0.35], [-0.5, 0, 0.6, 0.35], [-1.6, 0, 0.3, 0.2]], c, 14),
    body([[2.15, 0.01, 0.04, 0.04], [2.0, 0.03, 0.3, 0.18], [1.6, 0.06, 0.42, 0.27], [1.4, 0.06, 0.2, 0.12]], G, 14),
    ...pair((s) => [
      surface([[s * 0.4, 0, 0.4, 1.7, 0.28], [s * 1.4, 0.02, 0.1, 1.35, 0.2], [s * 5.8, 0.15, -1.3, 0.4, 0.05]], c),
      surface([[s * 0.4, 0, 2.03, 0.14, 0.1], [s * 1.4, 0.02, 1.38, 0.13, 0.08], [s * 5.8, 0.15, -0.97, 0.08, 0.03]], ARM), // the armoured leading edge
      fin([[-0.15, -0.75, 0.55, 0.04, s * 0.9], [0.95, -1.05, 0.35, 0.03, s * 0.9]], c),
      ...nozzle(s * 0.2, 0, -1.55, -1.85, 0.12),
      P.box(0.06, 0.07, 0.3, { x: s * 5.75, y: 0.15, z: -1.25, color: HOLE }),                                     // the tip air ducts
    ]).flat(),
  ], 4.3) };
});

// ---------------------------------------------------------------- Rocket Ram (planned): the refined flying wing,
// swept 45°, a seated pilot under a bubble on a nacelle with a steel ramming prow, winglets, a fin, twin chambers
export const buildFaRocketRam = vehicle(() => {
  const c = cam(), STL = { color: 0x4a4c48, surf: 'metal' };
  return { hull: fit([
    body([[2.45, 0, 0.04, 0.04], [2.25, 0, 0.22, 0.22], [1.4, 0.05, 0.45, 0.42], [-0.5, 0.08, 0.48, 0.45], [-2.0, 0.08, 0.32, 0.32]], c, 16),
    body([[2.5, 0, 0.03, 0.03], [2.3, 0, 0.21, 0.21], [1.95, 0.01, 0.34, 0.33]], STL, 14),                       // the ramming prow
    body([[1.5, 0.38, 0.04, 0.04], [1.2, 0.45, 0.25, 0.22], [0.5, 0.45, 0.25, 0.2], [0.1, 0.4, 0.05, 0.04]], G),
    fin([[0.4, -1.5, 0.55, 0.05], [1.3, -2.0, 0.3, 0.03]], c),
    ...pair((s) => [
      surface([[s * 0.35, 0, 0.2, 1.3, 0.13], [s * 4.2, 0.2, -2.0, 0.4, 0.04]], c),
      fin([[0.1, -2.0, 0.4, 0.03, s * 4.2], [0.75, -2.3, 0.22, 0.02, s * 4.2]], c),
      ...nozzle(s * 0.15, 0.08, -1.95, -2.5, 0.13),
      tube(1.05, 1.6, 0.035, 0.035, { x: s * 0.62, y: 0.0 }),                                                  // the wing-root cannon
    ]).flat(),
  ], 5.0) };
});

// ================================================================ vertical-launch interceptors on their trailers

function wheel(x, y, z, r, w) {
  return [
    P.cyl(r, r, w, { x, y, z, rz: HP, color: RUBBER, surf: 'rubber' }, 22),
    P.cyl(r * 0.6, r * 0.6, w + 0.05, cam({ x, y, z, rz: HP }), 16),
    P.cyl(r * 0.15, r * 0.18, w + 0.18, { x, y, z, rz: HP, color: STEEL }, 10),
    ...Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * 2 * PI; return P.box(w * 0.9, 0.03, r * 0.18, { x, y: y + Math.sin(a) * r, z: z + Math.cos(a) * r, rx: HP - a, color: RUBBER, surf: 'rubber' }); }),
  ];
}
/** The trailer: two side girders fy high from zr to zf with a deck, the A-frame drawbar to the lunette at zl, axles at z. */
function trailer({ zr, zf, zl, axles, fw = 0.6, fy = 0.85, r = 0.42 }) {
  const len = zf - zr, zc = (zf + zr) / 2, n = Math.max(2, Math.round(len / 1.2));
  return [
    ...pair((s) => B(0.14, 0.22, len, { x: s * fw, y: fy, z: zc })),
    ...Array.from({ length: n + 1 }, (_, k) => S(fw * 2, 0.1, 0.1, { y: fy, z: zr + 0.05 + (k * (len - 0.1)) / n })),
    B(fw * 2 + 0.14, 0.04, len, { y: fy + 0.13, z: zc }),
    ...pair((s) => beam([s * fw, fy, zf - 0.05], [0, 0.62, zl - 0.15], 0.1, 0.1)),
    P.torus(0.09, 0.025, { y: 0.62, z: zl - 0.05, rx: HP, color: STEEL }, 10),
    S(0.08, 0.62, 0.08, { y: 0.31, z: zl - 0.5 }), S(0.26, 0.04, 0.26, { y: 0.02, z: zl - 0.5 }),
    ...axles.flatMap((z) => [
      ...pair((s) => wheel(s * (fw + 0.28), r, z, r, 0.22)).flat(), S(fw * 2 + 0.4, 0.1, 0.1, { y: r, z }),
      ...pair((s) => S(0.12, fy - 0.11 - r + 0.06, 0.4, { x: s * fw, y: (fy - 0.11 + r) / 2, z })),
      ...pair((s) => B(0.4, 0.04, r * 2.1, { x: s * (fw + 0.28), y: r * 2 + 0.07, z })),
      ...pair((s) => S(0.04, 0.12, 0.04, { x: s * (fw + 0.1), y: r * 2 + 0.01, z })),
    ]),
    ...pair((s) => [S(0.1, fy - 0.1, 0.1, { x: s * (fw + 0.08), y: (fy - 0.1) / 2 + 0.02, z: zr + 0.2 }), S(0.28, 0.04, 0.28, { x: s * (fw + 0.08), y: 0.02, z: zr + 0.2 })]).flat(),
  ];
}
/**
 * The launch rail and the craft on it, raised at a about the pivot [py, pz]: `rail` and `craft` parts are built
 * lying along +z with the craft's axis at y = 0, the rail's foot at (0, yb, 0). Returns { parts, at(x, y, z) }
 * (at: a point of the rail's frame in the model, for the struts).
 */
function raised(a, py, pz, yb, parts) {
  const c = Math.cos(a), s = Math.sin(a), ty = py - yb * c, tz = pz + yb * s;
  const at = (x, y, z) => [x, y * c + z * s + ty, -y * s + z * c + tz];
  return { parts: parts.flat(Infinity).map((g) => g.rotateX(-a).translate(0, ty, tz)), at };
}
/** Launch shoes from the belly (radius r) down to the rail top at yt, at z. */
const shoes = (r, yt, zs) => zs.map((z) => S(0.12, -r + 0.07 - yt, 0.22, { y: (yt - r + 0.03) / 2, z }));
/** A strap-on booster beside the craft: a tube from z0 to z1 at (x, y), a pointed nose, its nozzle. */
const booster = (x, y, z0, z1, r) => [
  tube(z0, z1, r, r, { x, y, color: BOOST }, 12), body([[z1, y, r, r, 2], [z1 + r * 2.2, y, 0.02, 0.02, 2]], { x, color: BOOST }, 12),
  ...nozzle(x, y, z0 + 0.02, z0 - 0.15, r * 0.75),
];

// ---------------------------------------------------------------- Lark (planned): a stubby craft with a straight
// wing and an H tail, the pilot sitting under a bubble, two boosters on its flanks, rocket rails under the wings;
// on a single-axle trailer, its open twin-rail ladder raised at 70° and propped by two struts
/** The Lark lying along +z, its axis at y = 0, the tail at z0 (boosters: false once in flight, dropped). */
function larkCraft(z0, boosters = true) {
  const c = cam(), L = 4.0, r = 0.34;
  return [
    body([[z0 + L, 0, 0.04, 0.04], [z0 + L - 0.5, 0, 0.24, 0.24], [z0 + L - 1.2, 0, r, r], [z0 + 0.6, 0, r, r], [z0 + 0.15, 0, 0.28, 0.28]], c, 16),
    body([[z0 + L - 1.0, 0.24, 0.04, 0.04], [z0 + L - 1.3, 0.3, 0.2, 0.2], [z0 + L - 1.9, 0.3, 0.2, 0.2], [z0 + L - 2.2, 0.26, 0.05, 0.05]], G),
    ...nozzle(0, 0, z0 + 0.2, z0 - 0.05, 0.2),
    ...pair((s) => [
      surface([[s * 0.25, 0, z0 + 1.9, 0.45, 0.06], [s * 1.75, 0, z0 + 1.8, 0.3, 0.03]], c),
      ...[0.8, 1.3].map((x) => S(0.05, 0.06, 0.8, { x: s * x, y: -0.05, z: z0 + 1.85 })),                       // the rocket rails
      surface([[s * 0.2, 0.05, z0 + 0.45, 0.32, 0.04], [s * 0.95, 0.05, z0 + 0.4, 0.24, 0.03]], c),
      fin([[-0.4, z0 + 0.45, 0.28, 0.03, s * 0.92], [0.5, z0 + 0.35, 0.22, 0.02, s * 0.92]], c),
      ...(boosters ? booster(s * (r + 0.1), 0.0, z0 + 0.05, z0 + 1.4, 0.13) : []),
    ]).flat(),
  ];
}
export const buildFaLark = vehicle(() => {
  const r = 0.34, yt = -r - 0.16, rh = 0.18, RL = 4.4, fy = 0.85, zr = -2.4, zf = 1.6, craft = larkCraft;
  const rail = [
    ...pair((s) => S(0.07, rh, RL, { x: s * 0.16, y: yt - rh / 2, z: RL / 2 })),
    ...Array.from({ length: 8 }, (_, k) => S(0.36, 0.05, 0.06, { y: yt - rh + 0.04, z: 0.2 + k * ((RL - 0.4) / 7) })),
    ...shoes(r, yt, [0.9, 2.6]),
  ];
  const R = raised(70 * PI / 180, fy + 0.5, zr + 0.45, yt - rh, [craft(0.25), rail]);
  return { hull: grime(fit([
    ...trailer({ zr, zf, zl: 3.2, axles: [-0.6], fy }),
    ...pair((s) => S(0.1, 0.45, 0.35, { x: s * 0.2, y: fy + 0.3, z: zr + 0.45 })), S(0.55, 0.08, 0.08, { y: fy + 0.5, z: zr + 0.45, color: STEEL }), // the pivot
    ...pair((s) => rod([s * 0.5, fy + 0.15, zf - 0.4], R.at(s * 0.16, yt - rh + 0.02, 2.4), 0.05)),
    ...R.parts,
  ], 6.0), 1.2, 0.2) };
});

/** The Lark in flight, level, nose along +z: the bare craft, its boosters gone (at the on-rail model's scale: about 1). */
export const buildFaLarkFlight = vehicle(() => ({ hull: merge(larkCraft(-2.0, false)) }));

// ---------------------------------------------------------------- Lark II (planned): longer, a swept wing and a V
// tail, four boosters round the tail, a nose battery of rocket tubes; a two-axle trailer, a closed box rail at 75°
export const buildFaLark2 = vehicle(() => {
  const c = cam(), L = 4.5, r = 0.36, yt = -r - 0.16, rh = 0.26, RL = 4.9, fy = 0.9, zr = -2.6, zf = 1.9;
  const craft = (z0) => [
    body([[z0 + L, 0, 0.27, 0.27], [z0 + L - 0.25, 0, 0.32, 0.32], [z0 + L - 1.2, 0, r, r], [z0 + 0.6, 0, r, r], [z0 + 0.15, 0, 0.3, 0.3]], c, 16),
    P.cyl(0.26, 0.26, 0.02, { z: z0 + L + 0.005, rx: HP, color: STEEL }, 16),                                    // the battery's face
    ...Array.from({ length: 7 }, (_, k) => hole(z0 + L + 0.02, 0.05, k ? { x: Math.cos(k * PI / 3) * 0.15, y: Math.sin(k * PI / 3) * 0.15 } : {})),
    body([[z0 + L - 0.9, 0.26, 0.04, 0.04], [z0 + L - 1.25, 0.32, 0.21, 0.2], [z0 + L - 2.0, 0.32, 0.21, 0.18], [z0 + L - 2.4, 0.27, 0.05, 0.05]], G),
    ...nozzle(0, 0, z0 + 0.2, z0 - 0.05, 0.21),
    ...pair((s) => [
      surface([[s * 0.25, -0.05, z0 + 2.1, 0.55, 0.06], [s * 2.0, 0.05, z0 + 1.3, 0.25, 0.03]], c),
      surface([[s * 0.15, 0, z0 + 0.45, 0.35, 0.04], [s * 1.05, 0, z0 + 0.25, 0.2, 0.025]], c).rotateZ(s * 0.65),     // the V tail
    ]).flat(),
    ...[0.25, 0.75, 1.25, 1.75].map((k) => booster(Math.cos(k * PI) * (r + 0.09), Math.sin(k * PI) * (r + 0.09), z0 + 0.05, z0 + 1.2, 0.12)).flat(),
  ];
  const rail = [
    B(0.34, rh, RL, { y: yt - rh / 2, z: RL / 2 }), S(0.1, 0.03, RL, { y: yt + 0.01, z: RL / 2 }),
    ...Array.from({ length: 5 }, (_, k) => S(0.4, rh + 0.04, 0.06, { y: yt - rh / 2, z: 0.3 + k * ((RL - 0.6) / 4) })),
    ...shoes(r, yt, [1.4, 3.1]),
  ];
  const R = raised(75 * PI / 180, fy + 0.5, zr + 0.45, yt - rh, [craft(0.3), rail]);
  return { hull: grime(fit([
    ...trailer({ zr, zf, zl: 3.6, axles: [-1.4, -0.4], fy }),
    ...pair((s) => S(0.1, 0.45, 0.4, { x: s * 0.22, y: fy + 0.3, z: zr + 0.45 })), S(0.6, 0.09, 0.09, { y: fy + 0.5, z: zr + 0.45 }),
    ...pair((s) => rod([s * 0.5, fy + 0.15, zf - 0.3], R.at(s * 0.15, yt - rh + 0.02, 2.6), 0.06)),
    B(0.5, 0.4, 0.6, { x: 0.3, y: fy + 0.33, z: zf - 0.6, color: 0x4a4c38 }),                                      // the firing box
    ...R.parts,
  ], 6.5), 1.2, 0.2) };
});

// ---------------------------------------------------------------- Skyhook (planned): a delta with tip fins and
// rocket pods on the tips, a dorsal spine, three boosters; nearly upright on a tall I-beam rail with a ladder, the
// trailer on outrigger jacks with a blast deflector under the tail
export const buildFaSkyhook = vehicle(() => {
  const c = cam(), L = 4.9, r = 0.38, yt = -r - 0.16, rh = 0.24, RL = 5.4, fy = 0.9, zr = -2.8, zf = 2.2;
  const craft = (z0) => [
    body([[z0 + L, 0, 0.04, 0.04], [z0 + L - 0.6, 0, 0.26, 0.26], [z0 + L - 1.4, 0, r, r], [z0 + 0.6, 0, r, r], [z0 + 0.15, 0, 0.3, 0.3]], c, 16),
    tube(z0 + L - 0.55, z0 + L - 0.1, 0.04, 0.04, { y: -0.12 }),                                                // the nose gun
    body([[z0 + L - 1.2, 0.26, 0.04, 0.04], [z0 + L - 1.5, 0.33, 0.22, 0.2], [z0 + L - 2.1, 0.33, 0.21, 0.18], [z0 + L - 2.4, 0.3, 0.05, 0.05]], G),
    body([[z0 + L - 2.4, 0.3, 0.05, 0.05], [z0 + L - 2.6, 0.32, 0.1, 0.12], [z0 + 0.5, 0.32, 0.1, 0.12], [z0 + 0.2, 0.3, 0.05, 0.05]], c, 10), // the spine
    fin([[0.2, z0 + 0.55, 0.45, 0.04], [0.9, z0 + 0.3, 0.25, 0.03]], c),
    ...nozzle(0, 0, z0 + 0.2, z0 - 0.05, 0.22),
    ...pair((s) => [
      surface([[s * 0.25, -0.05, z0 + 1.4, 1.2, 0.08], [s * 1.9, 0, z0 + 0.45, 0.25, 0.03]], c),
      fin([[-0.3, z0 + 0.45, 0.3, 0.03, s * 1.9], [0.45, z0 + 0.25, 0.2, 0.02, s * 1.9]], c),
      tube(z0 + 0.35, z0 + 1.25, 0.08, 0.08, { x: s * 2.0, y: 0, ...cam() }), hole(z0 + 1.26, 0.06, { x: s * 2.0 }),   // the tip rocket pods
    ]).flat(),
    ...[PI / 2 + 0.9, PI / 2 - 0.9, -PI / 2 - 0.9].map((t) => booster(Math.cos(t) * (r + 0.1), Math.sin(t) * (r + 0.1), z0 + 0.05, z0 + 1.3, 0.13)).flat(),
  ];
  const rail = [
    S(0.06, rh, RL, { y: yt - rh / 2, z: RL / 2 }), S(0.24, 0.05, RL, { y: yt - 0.025, z: RL / 2 }), S(0.24, 0.05, RL, { y: yt - rh + 0.025, z: RL / 2 }),
    ...pair((s) => S(0.04, 0.04, RL - 0.4, { x: s * 0.3, y: yt - rh + 0.02, z: RL / 2 })),                         // the ladder
    ...Array.from({ length: 12 }, (_, k) => S(0.64, 0.03, 0.03, { y: yt - rh + 0.02, z: 0.4 + k * ((RL - 0.8) / 11) })),
    ...shoes(r, yt, [1.6, 3.6]),
  ];
  const R = raised(82 * PI / 180, fy + 0.5, zr + 0.5, yt - rh, [craft(0.35), rail]);
  return { hull: grime(fit([
    ...trailer({ zr, zf, zl: 3.9, axles: [-1.6, -0.6], fy }),
    ...pair((s) => S(0.12, 0.45, 0.45, { x: s * 0.36, y: fy + 0.3, z: zr + 0.5 })), S(0.84, 0.1, 0.1, { y: fy + 0.5, z: zr + 0.5 }),
    ...pair((s) => rod([s * 0.5, fy + 0.15, zf - 0.3], R.at(s * 0.12, yt - rh + 0.02, 3.4), 0.06)),
    ...pair((s) => [beam([s * 0.6, fy - 0.05, 0.6], [s * 1.6, 0.2, 0.6], 0.1, 0.1), S(0.1, 0.3, 0.1, { x: s * 1.6, y: 0.17, z: 0.6 }), S(0.36, 0.04, 0.36, { x: s * 1.6, y: 0.02, z: 0.6 })]).flat(), // the outriggers
    S(1.0, 0.05, 0.9, { y: fy + 0.18, z: zr + 1.1, rx: 0.5 }),                                                    // the blast deflector
    ...R.parts,
  ], 7.0), 1.2, 0.2) };
});
