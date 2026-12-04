// State of War: 1942's late-war Allied (US) rocket artillery, amphibians, flying bombs and ballistic rockets, at
// their real dimensions (z forward, y up, x to the right, the ground at y = 0):
//   buildFaT66 / buildFaT66E2   towed 4.5-inch rocket launchers on two-wheel carriages (open 3 × 8 tubes; the
//                               E2's 4 × 6 pack in a sheet-steel housing, box trail, shield)
//   buildFaT27                  T27 Xylophone: eight 4.5-inch tubes on a frame on a GMC CCKW's flat bed
//   buildFaLvtA1 / buildFaLvtA4 the armoured amtrac's hull with the M3 light tank's turret (37 mm) or the M8
//                               HMC's open turret (75 mm howitzer)
//   buildFaShermanDD            the Sherman DD on land: the canvas screen folded down round the hull, propellers
//   buildFaJB1 / JB2 / JB10     flying bombs on their launch rail, ramp or sled
//   buildFaHermesA1 / CorporalE / HermesC   ballistic rockets lying on their erector trailers
//   buildFaFlyingBombAir / buildFaRocketAir the JB-2 and the Hermes in flight (bare airframes)
import { P, merge, pair, grime, limb } from '../units/geometry.js';
import { stationHull, roadWheelGeometry, meshAdder } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { vehicle, wheeled } from './support.js';
import { truckUnit } from './truck.js';
import { body, surface, fin } from './airKit.js';
import { STEEL, DARK, GLASS, C, trackBelt, sprocket, hatch, hatchSq, periscope, headlight, shackle, heavyMG, aerial, grille, tools } from './sow42Detail.js';
import { buildFaSherman } from './sow42TanksFA.js';

const BODY = 0x6a6a4a, RUBBER = 0x1f201c, OD = 0x4d4f34, OD_DK = 0x3c3e28, CANVAS = 0x8c8a6c, HOLE = 0x1c1d18, WOOD = 0x5a4a32, JET = 0x55554a;
const PI = Math.PI, HP = PI / 2;
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const cam = (o = {}) => ({ color: BODY, ...C, ...o });
const B = (w, h, d, o) => P.box(w, h, d, cam(o));
const S = (w, h, d, o) => P.box(w, h, d, { color: STEEL, ...o });
/** A tube along z from z0 (radius r0) to z1 (r1), camouflaged unless o.color is given. */
const tube = (z0, z1, r0, r1 = r0, o = {}, n = 14) => P.cyl(r1, r0, z1 - z0, cam({ ...o, z: (z0 + z1) / 2, rx: HP }), n);
const stube = (z0, z1, r, o = {}, n = 10) => P.cyl(r, r, z1 - z0, { color: STEEL, ...o, z: (z0 + z1) / 2, rx: HP }, n);
const pinX = (x0, x1, y, z, r, o = {}) => P.cyl(r, r, x1 - x0, { color: STEEL, ...o, x: (x0 + x1) / 2, y, z, rz: HP }, 10);
const beam = (a, b, w, h, o = {}) => limb(a, b, [[0, w / 2, h / 2, 8], [1, w / 2, h / 2, 8]], cam(o), 8);
const rod = (a, b, r, o = { color: STEEL }) => limb(a, b, [[0, r, r, 2], [1, r, r, 2]], o, 10);
const laid = (a, parts) => merge(parts).rotateX(-a);
const bore = (z, r, o = {}) => P.cyl(r, r, 0.02, { ...o, z: z + 0.005, rx: HP, color: HOLE, surf: 'metal' }, 10);
const muzzleAt = (a, L) => [0, Math.sin(a) * L, Math.cos(a) * L];

// ---------------------------------------------------------------- carriage parts (as sow42GunsFA.js)

function wheel(x, y, z, r, w, { tread = 16, nuts = 6 } = {}) {
  return [
    P.cyl(r, r, w, { x, y, z, rz: HP, color: RUBBER, surf: 'rubber' }, 22),
    P.cyl(r * 0.9, r * 0.9, w + 0.03, { x, y, z, rz: HP, color: RUBBER, surf: 'rubber' }, 20),
    P.cyl(r * 0.6, r * 0.6, w + 0.05, cam({ x, y, z, rz: HP }), 16),
    P.cyl(r * 0.33, r * 0.37, w + 0.09, cam({ x, y, z, rz: HP }), 12),
    P.cyl(r * 0.12, r * 0.15, w + 0.18, { x, y, z, rz: HP, color: STEEL }, 10),
    ...Array.from({ length: nuts }, (_, k) => { const a = (k / nuts) * 2 * PI; return P.cyl(0.02, 0.02, w + 0.12, { x, y: y + Math.sin(a) * r * 0.24, z: z + Math.cos(a) * r * 0.24, rz: HP, color: STEEL }, 6); }),
    ...Array.from({ length: tread }, (_, k) => { const a = (k / tread) * 2 * PI; return P.box(w * 0.9, 0.03, r * 0.18, { x, y: y + Math.sin(a) * r, z: z + Math.cos(a) * r, rx: HP - a, color: RUBBER, surf: 'rubber' }); }),
  ];
}
function spade(x, z, dx, dz, w, h) {
  const ry = Math.atan2(dx, dz), c = Math.cos(ry), s = Math.sin(ry);
  return [
    P.box(w, h, 0.05, { x, y: h / 2 - 0.14, z, ry, color: STEEL }),
    ...[-0.4, 0, 0.4].map((k) => P.box(0.04, h * 0.7, 0.24, { x: x + k * w * c - s * 0.12, y: h * 0.32, z: z - k * w * s - c * 0.12, ry, color: STEEL })),
  ];
}
function trail(a, b, { w = 0.18, h = 0.22, sw = 0.5, sh = 0.4, lunette = false } = {}) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  return [
    beam(a, b, w, h),
    ...spade(b[0] + ux * 0.02, b[2] + uz * 0.02, ux, uz, sw, sh),
    S(0.03, 0.14, 0.03, { x: a[0] + dx * 0.75, y: a[1] + (b[1] - a[1]) * 0.75 + h / 2 + 0.05, z: a[2] + dz * 0.75 }),  // a lifting handle
    ...(lunette ? [P.torus(0.09, 0.025, { x: b[0] + ux * 0.12, y: b[1] + 0.02, z: b[2] + uz * 0.12, rx: HP, color: STEEL }, 10)] : []),
  ];
}
function handwheel(x, y, z, r) {
  return [
    P.torus(r, 0.017, { x, y, z, ry: HP, color: STEEL }, 14),
    P.box(0.022, r * 2, 0.022, { x, y, z, color: STEEL }), P.box(0.022, 0.022, r * 2, { x, y, z, color: STEEL }),
    P.cyl(0.035, 0.035, 0.1, { x, y, z, rz: HP, color: STEEL }, 8),
  ];
}
/** A pack of rocket tubes along z, cols × rows at pitch p, the muzzles at z1 with their bores. */
const tubePack = (cols, rows, p, r, z0, z1) => Array.from({ length: cols * rows }, (_, k) => {
  const i = k % cols, j = Math.floor(k / cols), x = (i - (cols - 1) / 2) * p, y = (j - (rows - 1) / 2) * p;
  return [tube(z0, z1, r, r, { x, y, ...((i + j) % 2 ? { color: 0x5a5a3e } : {}) }, 10), bore(z1, r * 0.78, { x, y })];
}).flat();

// ================================================================ towed rocket launchers

// ---------------------------------------------------------------- T66: 24 open 4.5-inch tubes in three rows of
// eight, held by steel bands, on a yoke over a light two-wheel carriage with split trails
export const buildFaT66 = vehicle(() => {
  const a = 0.5, cols = 8, rows = 3, p = 0.135, r = 0.06, hx = ((cols - 1) * p) / 2 + 0.075, hy = ((rows - 1) * p) / 2 + 0.075;
  const band = (z) => [S(hx * 2, 0.035, 0.06, { y: hy, z }), S(hx * 2, 0.035, 0.06, { y: -hy, z }), S(0.035, hy * 2 + 0.035, 0.06, { x: hx, z }), S(0.035, hy * 2 + 0.035, 0.06, { x: -hx, z })];
  return {
    hull: grime(merge([
      ...pair((s) => wheel(s * 0.78, 0.36, 0, 0.36, 0.16, { tread: 14 })).flat(), S(1.5, 0.09, 0.1, { y: 0.36 }),
      ...pair((s) => trail([s * 0.22, 0.38, -0.1], [s * 0.62, 0.12, -1.95], { w: 0.1, h: 0.12, sw: 0.34, sh: 0.28 })).flat(),
      S(0.62, 0.06, 0.08, { y: 0.32, z: -0.55 }),                                                             // the trails' crossbar
      P.cyl(0.09, 0.11, 0.3, cam({ y: 0.55 }), 10),                                                          // the pivot post
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(1.34, 0.07, 0.3, { y: 0.0 }), ...pair((s) => B(0.06, 0.52, 0.24, { x: s * 0.64, y: 0.27 })),         // the yoke
      S(0.04, 0.46, 0.4, { x: 0.7, y: 0.28 }), ...handwheel(0.74, 0.16, -0.3, 0.1), S(0.04, 0.04, 0.2, { x: 0.7, y: 0.16, z: -0.2 }), // the elevating arc and handwheel
      S(0.05, 0.12, 0.05, { x: -0.7, y: 0.45, z: 0.0 }), stube(-0.12, 0.12, 0.03, { x: -0.7, y: 0.53 }),     // the sight
    ]), 0.8, 0, 0.3), at: [0, 0.7, 0] },
    gun: { geo: laid(a, [
      ...tubePack(cols, rows, p, r, -0.9, 1.2),
      ...band(1.1), ...band(0.15), ...band(-0.8),
      pinX(-0.64, 0.64, 0, 0.0, 0.035),
      S(0.24, 0.14, 0.14, { y: -hy - 0.04, z: -0.55 }),                                                     // the firing box
      ...Array.from({ length: cols }, (_, i) => P.box(0.05, 0.05, 0.04, { x: (i - (cols - 1) / 2) * p, y: hy + 0.02, z: -0.86, color: HOLE })), // the contacts
    ]), at: [0, 0.4, 0], pitch: 0 },
    muzzle: muzzleAt(a, 1.2),
    recoil: 0.02,
  };
});

// ---------------------------------------------------------------- T66E2: 24 tubes four high and six across in a
// closed sheet-steel housing, on a box trail with a blast shield in front of the axle
export const buildFaT66E2 = vehicle(() => {
  const a = 0.45, cols = 6, rows = 4, p = 0.13, r = 0.062, hx = ((cols - 1) * p) / 2 + 0.07, hy = ((rows - 1) * p) / 2 + 0.07;
  const z0 = -1.0, z1 = 1.25, hl = 2.2, hz = (z0 + z1) / 2 - 0.02;
  return {
    hull: grime(merge([
      ...pair((s) => wheel(s * 0.82, 0.4, 0, 0.4, 0.2, { tread: 16, nuts: 8 })).flat(), S(1.5, 0.1, 0.12, { y: 0.4 }),
      ...trail([0, 0.42, -0.15], [0, 0.12, -2.05], { w: 0.18, h: 0.2, sw: 0.55, sh: 0.34, lunette: true }),
      P.cyl(0.1, 0.12, 0.3, cam({ y: 0.6 }), 10),
      // the blast shield in front of the axle, its brackets, its sight window
      B(1.95, 0.62, 0.04, { y: 0.62, z: 0.52, rx: -0.12 }), ...pair((s) => S(0.06, 0.1, 0.52, { x: s * 0.5, y: 0.42, z: 0.26 })).flat(),
      P.box(0.16, 0.1, 0.05, { x: -0.55, y: 0.78, z: 0.55, color: HOLE }),
      ...pair((s) => B(0.4, 0.04, 0.5, { x: s * 0.82, y: 0.86, z: 0.05 })).flat(),                          // the mudguards
      ...pair((s) => S(0.04, 0.44, 0.04, { x: s * 0.7, y: 0.64, z: 0 })).flat(),
    ]), 1, 0.3),
    turret: { geo: grime(merge([
      B(0.96, 0.08, 0.36, { y: 0.0 }), ...pair((s) => B(0.07, 0.52, 0.3, { x: s * 0.46, y: 0.27 })),
      S(0.04, 0.46, 0.4, { x: 0.52, y: 0.28 }), ...handwheel(0.56, 0.16, -0.3, 0.1), S(0.04, 0.04, 0.2, { x: 0.52, y: 0.16, z: -0.2 }),
      S(0.05, 0.14, 0.05, { x: -0.52, y: 0.45 }), stube(-0.12, 0.12, 0.03, { x: -0.52, y: 0.55 }),
    ]), 0.8, 0, 0.3), at: [0, 0.75, 0] },
    gun: { geo: laid(a, [
      ...tubePack(cols, rows, p, r, z0, z1),
      // the housing: top, bottom and sides; its stiffening ribs; the hinged front cover lying open on top
      ...pair((s) => B(hx * 2 + 0.06, 0.03, hl, { y: s * (hy + 0.015), z: hz })).flat(),
      ...pair((s) => B(0.03, hy * 2 + 0.06, hl, { x: s * (hx + 0.015), z: hz })).flat(),
      ...[-0.55, 0.15, 0.85].flatMap((z) => [S(hx * 2 + 0.1, 0.04, 0.05, { y: hy + 0.05, z }), S(hx * 2 + 0.1, 0.04, 0.05, { y: -hy - 0.05, z }),
        ...pair((s) => S(0.04, hy * 2 + 0.14, 0.05, { x: s * (hx + 0.05), z }))]),
      B(hx * 2 + 0.06, 0.025, 0.4, { y: hy + 0.05, z: 0.98 }),
      pinX(-0.46, 0.46, 0, 0.0, 0.04),
      S(0.24, 0.14, 0.14, { y: -hy - 0.12, z: -0.6 }),
    ]), at: [0, 0.42, 0], pitch: 0 },
    muzzle: muzzleAt(a, z1),
    recoil: 0.02,
  };
});

// ---------------------------------------------------------------- T27 Xylophone: eight long 4.5-inch tubes side
// by side on a frame over a pedestal on the CCKW's flat bed, laid forward over the cab; the bed's rear jacks
export const buildFaT27 = vehicle(() => {
  const o = { length: 6.9, width: 2.24, color: OD, dark: OD_DK, camo: 1, bonnet: 'round', body: 'flat', r: 0.46, axles: [5.4, 1.75, 0.65] };
  const t = truckUnit(o), L = t.layout, a = 0.22, n = 8, p = 0.2, r = 0.065, pz = L.rear + 1.1, top = L.deck + 0.08;
  return {
    wheels: wheeled(L.axles, t.track, o.r),
    hull: grime(merge([
      ...t.parts,
      B(0.6, 0.5, 0.6, { y: top + 0.25, z: pz }),                                                            // the pedestal
      ...pair((s) => S(0.08, 0.5, 0.08, { x: s * 0.36, y: top + 0.25, z: pz + 0.45, rx: -0.6 })).flat(),       // its braces
      ...pair((s) => [S(0.1, L.deck - 0.1, 0.1, { x: s * 1.05, y: (L.deck - 0.1) / 2 + 0.05, z: L.rear + 0.1 }), S(0.3, 0.05, 0.3, { x: s * 1.05, y: 0.03, z: L.rear + 0.1 })]).flat(), // the jacks
      B(1.9, 0.5, 0.04, { y: L.cabTop - 0.1, z: L.cabRear - 0.05 }),                                          // the blast shield behind the cab
      ...pair((s) => B(0.3, 0.3, 0.5, { x: s * 0.85, y: top + 0.15, z: L.rear + 0.5 })).flat(),               // ammunition chests
    ]), 1.0, 0.4),
    turret: { geo: grime(merge([
      P.cyl(0.42, 0.42, 0.1, cam({ y: 0.05 }), 14),
      ...pair((s) => B(0.06, 0.5, 0.3, { x: s * 0.38, y: 0.25 })),
      ...handwheel(0.45, 0.2, -0.2, 0.1), S(0.06, 0.05, 0.1, { x: 0.41, y: 0.2, z: -0.2 }),
    ]), 0.8, 0, 0.3), at: [0, top + 0.5, pz] },
    gun: { geo: laid(a, [
      ...Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * p; return [tube(-0.6, 2.4, r, r, { x, ...(i % 2 ? { color: 0x5a5a3e } : {}) }, 10), bore(2.4, r * 0.78, { x })]; }).flat(),
      ...pair((s) => S(0.06, 0.08, 3.0, { x: s * 0.45, y: -r - 0.04, z: 0.9 })).flat(),                       // the frame's channels
      ...[-0.45, 0.9, 2.2].flatMap((z) => [S(1.7, 0.04, 0.06, { y: -r - 0.02, z }), S(1.7, 0.04, 0.06, { y: r + 0.02, z }),
        ...pair((s) => S(0.04, r * 2 + 0.08, 0.06, { x: s * 0.84, z }))]),
      pinX(-0.45, 0.45, -0.13, 0, 0.035),
      ...Array.from({ length: n }, (_, i) => P.box(0.05, 0.05, 0.04, { x: (i - (n - 1) / 2) * p, y: r + 0.02, z: -0.55, color: HOLE })),
    ]), at: [0, 0.45, 0], pitch: 0 },
    muzzle: muzzleAt(a, 2.4),
    recoil: 0.02,
  };
});

// ================================================================ the LVT(A)s and the DD Sherman

/** Running gear (as sow42TanksFA.js): road wheels at z, the front and rear wheels, the return rollers. */
function running({ tx, wheels, wr, wy = wr + 0.05, front, rear, rollers = [], width = 0.42, pitch = 0.16, wheelW = width * 0.85, tyre = 0.14 }) {
  const ring = (z) => ({ z, y: wy, r: wr + 0.03 });
  const belt = [rear, ...wheels.slice().reverse().map(ring), front, ...rollers];
  return {
    gear: { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr },
    wheel: roadWheelGeometry(wr, wheelW, DARK, 0, tyre),
    parts: [
      ...pair((s) => trackBelt(s * tx, belt, { width, pitch })).flat(),
      ...pair((s) => [front, rear].flatMap((w) => [...sprocket(s * tx, w.y, w.z, w.r, width * 0.85, w.teeth || 0),
        P.cyl(w.r * 0.25, w.r * 0.25, 0.5, { x: s * (tx - 0.3), y: w.y, z: w.z, rz: HP, color: STEEL }, 8)])).flat(),
      ...pair((s) => rollers.flatMap((q) => [P.cyl(q.r * 0.85, q.r * 0.85, width * 0.62, { x: s * tx, y: q.y, z: q.z, rz: HP, color: DARK }, 10),
        P.cyl(0.04, 0.04, 0.5, { x: s * (tx - 0.3), y: q.y, z: q.z, rz: HP, color: STEEL }, 6)])).flat(),
    ],
  };
}
const castLump = (sections) => stationHull(sections.map(([z, w, h, b]) => [z, [[0, b], [w, b], [w * 0.985, b + (h - b) * 0.6], [w * 0.93, b + (h - b) * 0.86], [w * 0.82, h], [0, h]]]), cam());
function walls(poly, h, lean = 0, y0 = 0, t = 0.045) {
  const n = poly.length, cx = poly.reduce((a, p) => a + p[0], 0) / n, cz = poly.reduce((a, p) => a + p[1], 0) / n;
  return poly.map((p, i) => {
    const q = poly[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], L = Math.hypot(ex, ez);
    const ry = Math.atan2(ex, ez), nx = Math.cos(ry), nz = -Math.sin(ry), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    const inw = nx * (cx - mx) + nz * (cz - mz) > 0 ? 1 : -1;
    const hh = h / Math.cos(lean), sh = (Math.sin(lean) * hh) / 2;
    return B(t, hh, L + t * 1.5, { x: mx + inw * nx * sh, y: y0 + h / 2, z: mz + inw * nz * sh, ry, rz: inw > 0 ? -lean : lean });
  });
}
/** A scarf ring with a .30 cal on it, standing on a deck at y. */
const scarf = (x, y, z) => [
  P.cyl(0.36, 0.38, 0.14, cam({ x, y: y + 0.07, z }), 16), P.cyl(0.3, 0.3, 0.02, { x, y: y + 0.14, z, color: HOLE }, 14),
  P.torus(0.34, 0.03, { x, y: y + 0.17, z, rx: HP, color: STEEL }, 16),
  S(0.05, 0.3, 0.05, { x, y: y + 0.3, z: z + 0.28 }), ...heavyMG(x, y + 0.5, z + 0.3, 0.6),
];

/** The LVT(A)'s boat hull on its grousered tracks: { gear, wheel, hull parts }. */
function lvtHull(deck) {
  const tx = 1.45, hw = 1.26, wr = 0.17;
  const wheels = Array.from({ length: 11 }, (_, k) => 2.3 - k * 0.53);
  const g = running({ tx, wheels, wr, front: { z: 3.45, y: 1.55, r: 0.38, teeth: 12 }, rear: { z: -3.55, y: 1.1, r: 0.36 },
    rollers: [2.5, 1.0, -0.5, -2.0].map((z) => ({ z, y: 1.96, r: 0.08 })), width: 0.38, pitch: 0.2, wheelW: 0.16, tyre: 0.05 });
  const st = (z, b, t, w = hw) => [z, [[0, b], [w, b], [w, t - 0.05], [w - 0.05, t], [0, t]]];
  return {
    gear: g.gear, wheel: g.wheel,
    parts: [
      ...g.parts,
      ...pair((s) => wheels.filter((_, k) => k % 2 === 0).map((z) => P.box(0.24, 0.3, 0.5, { x: s * 1.32, y: 0.42, z: z - 0.26, color: DARK }))).flat(), // the bogie brackets
      stationHull([st(-3.95, 0.85, deck - 0.12, hw - 0.04), st(-3.7, 0.45, deck), st(2.3, 0.45, deck), st(3.95, 1.5, deck - 0.12, hw - 0.06)], cam()),
      ...pair((s) => B(0.06, 0.12, 6.2, { x: s * (hw + 0.02), y: deck - 0.3, z: -0.6 })).flat(),             // the rub rails
      // the driver's cab: raised, its vision blocks and hatches
      B(2.0, 0.32, 0.9, { y: deck + 0.16, z: 2.55 }), B(2.0, 0.24, 0.3, { y: deck + 0.12, z: 3.08, rx: 0.6 }),
      ...[-0.6, 0, 0.6].map((x) => P.box(0.22, 0.06, 0.04, { x, y: deck + 0.2, z: 3.14, rx: 0.6, color: GLASS })),
      ...pair((s) => [...hatchSq(s * 0.5, deck + 0.32, 2.55, 0.6, 0.6), ...periscope(s * 0.5, deck + 0.32, 2.95)]).flat(),
      ...pair((s) => headlight(s * 0.95, deck - 0.12, 3.82)).flat(),
      ...pair((s) => shackle(s * 0.7, 1.75, 3.92)).flat(), ...pair((s) => shackle(s * 0.7, 1.3, -3.94, -1)).flat(),
      // the engine deck's grilles, the bilge outlets, the tools, the lifting eyes
      ...grille(0, deck, -2.9, 1.8, 1.1, 8), ...grille(0, deck, -1.7, 1.2, 0.6, 5),
      ...pair((s) => P.cyl(0.06, 0.06, 0.06, { x: s * 1.0, y: 1.0, z: -3.9, rx: HP, color: HOLE }, 8)).flat(),
      ...tools(0.75, deck, 1.45, ['shovel', 'axe', 'pick']),
      ...[[1.1, 2.0], [-1.1, 2.0], [1.1, -3.6], [-1.1, -3.6]].map(([x, z]) => P.torus(0.06, 0.018, { x, y: deck + 0.05, z, ry: HP, color: STEEL }, 8)),
    ],
  };
}

// ---------------------------------------------------------------- LVT(A)-1: the M3 light tank's turret with the
// 37 mm and its coaxial MG, two scarf rings behind it
export const buildFaLvtA1 = (mats) => rig(once('lvta1', () => {
  const deck = 2.15, h = lvtHull(deck);
  return {
    gear: h.gear, wheel: h.wheel,
    hull: grime(merge([...h.parts, ...scarf(0.6, deck, -1.25), ...scarf(-0.6, deck, -1.25)]), 1.4, 0.4),
    turret: grime(merge([
      castLump([[0.66, 0.42, 0.66, 0], [0.56, 0.6, 0.7, 0], [0.3, 0.7, 0.72, 0], [-0.3, 0.7, 0.72, 0], [-0.62, 0.68, 0.7, 0], [-0.66, 0.6, 0.68, 0]]),
      ...hatchSq(0, 0.72, -0.2, 0.75, 0.55), ...periscope(0.32, 0.72, 0.22), ...periscope(-0.32, 0.72, 0.22),
      ...pair((s) => P.cyl(0.06, 0.06, 0.05, { x: s * 0.69, y: 0.35, z: -0.05, rz: HP, color: DARK }, 8)).flat(),
      ...aerial(-0.4, 0.68, -0.5, 0.8),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.7, 0.42, 0.14, { z: 0.04 }), B(0.36, 0.3, 0.2, { z: 0.2 }),
      tube(0.25, 2.2, 0.042, 0.035), P.cyl(0.045, 0.045, 0.1, { z: 2.22, rx: HP, color: STEEL }, 10),
      P.cyl(0.022, 0.022, 0.3, { x: 0.2, z: 0.25, rx: HP, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 2.15, 0.6], gunAt: [0, 0.34, 0.66], muzzle: 2.28 });

// ---------------------------------------------------------------- LVT(A)-4: the M8 HMC's open-topped turret with
// the 75 mm howitzer in its rounded mantlet, the .50 cal on its post at the turret's rear
export const buildFaLvtA4 = (mats) => rig(once('lvta4', () => {
  const deck = 2.15, h = lvtHull(deck);
  const plan = [[-0.55, 0.85], [0.55, 0.85], [0.92, 0.42], [0.92, -0.78], [-0.92, -0.78], [-0.92, 0.42]];
  return {
    gear: h.gear, wheel: h.wheel,
    hull: grime(merge([...h.parts, P.cyl(1.0, 1.02, 0.06, cam({ y: deck + 0.03, z: -0.4 }), 18)]), 1.4, 0.4),
    turret: grime(merge([
      P.box(1.84, 0.08, 1.62, { y: 0.1, z: 0.04, color: DARK }),
      ...walls(plan, 0.72, 0.2, 0.08),
      ...pair((s) => P.box(0.3, 0.3, 0.45, { x: s * 0.6, y: 0.29, z: -0.45, color: 0x4a4c38 })).flat(),   // ammunition racks inside
      S(0.06, 0.82, 0.06, { x: 0.55, y: 0.55, z: -0.55 }), ...heavyMG(0.55, 1.02, -0.45, 1.0),            // the .50 cal's post
      ...pair((s) => P.torus(0.06, 0.018, { x: s * 0.7, y: 0.84, z: -0.6, ry: HP, color: STEEL }, 8)).flat(),
    ]), 0.9, 0, 0.3),
    gun: merge([
      P.cyl(0.27, 0.27, 0.76, cam({ z: 0.14, rz: HP }), 16), B(0.76, 0.54, 0.2, { z: -0.02 }),              // the rounded mantlet
      tube(0.3, 1.5, 0.075, 0.068), stube(1.45, 1.6, 0.08, {}, 12), bore(1.6, 0.05),                       // the 75 mm M3 howitzer
      stube(0.3, 1.0, 0.045, { y: -0.13 }),                                                                   // the recoil cylinder
    ]),
  };
}), mats, { turretAt: [0, 2.15, -0.4], gunAt: [0, 0.48, 0.88], muzzle: 1.6 });

// ---------------------------------------------------------------- M4 Sherman DD on land: the boat-shaped deck round
// the hull at the fenders, the canvas screen folded down on it with its struts laid flat, the twin propellers astern
const plus = (build, extra) => { let geo; return (mats) => { const r = build(mats); meshAdder(r.root.children[0] || r.root)(geo ??= grime(merge(extra()), 1.3, 0.3), mats.body); return r; }; };
const ddScreen = () => {
  const y = 1.17;
  const plan = [[0, 3.25], [1.0, 2.8], [1.42, 2.05], [1.42, -2.75], [1.25, -3.12], [-1.25, -3.12], [-1.42, -2.75], [-1.42, 2.05], [-1.0, 2.8]];
  const parts = [];
  plan.forEach((p, i) => {
    const q = plan[(i + 1) % plan.length], ex = q[0] - p[0], ez = q[1] - p[1], L = Math.hypot(ex, ez), ry = Math.atan2(ex, ez), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    parts.push(B(0.2, 0.07, L + 0.14, { x: mx, y, z: mz, ry }));                                               // the boat deck's rim
    parts.push(limb([p[0], y + 0.17, p[1]], [q[0], y + 0.17, q[1]], [[0, 0.14, 0.15, 2.6], [1, 0.14, 0.15, 2.6]], { color: CANVAS, surf: 'cloth' }, 10)); // the folded canvas
    const k = Math.max(1, Math.round(L / 0.55));
    for (let j = 1; j < k; j++) { const t = j / k; parts.push(limb([p[0] + ex * (t - 0.02), y + 0.17, p[1] + ez * (t - 0.02)], [p[0] + ex * (t + 0.02), y + 0.17, p[1] + ez * (t + 0.02)], [[0, 0.16, 0.17, 2.6], [1, 0.16, 0.17, 2.6]], { color: 0x5c5a44, surf: 'cloth' }, 10)); } // its straps
    if (L > 2) parts.push(S(0.05, 0.05, L * 0.8, { x: mx, y: y + 0.33, z: mz, ry }));                         // a strut laid flat
  });
  parts.push(...[-2.0, -0.5, 1.0].flatMap((z) => pair((s) => B(0.2, 0.08, 0.14, { x: s * 1.33, y: y - 0.02, z }))).flat()); // brackets to the hull
  for (const s of [-1, 1]) {                                                                                   // the propellers on their swinging arms
    const x = s * 0.55, py = 0.6, pz = -3.4;
    parts.push(S(0.22, 0.28, 0.35, { x, y: 0.66, z: -3.0 }), stube(pz, -3.0, 0.045, { x, y: py }), P.cyl(0.08, 0.06, 0.16, { x, y: py, z: pz - 0.06, rx: HP, color: STEEL }, 10));
    for (let b = 0; b < 3; b++) { const a = (b * 2 * PI) / 3 + 0.3; parts.push(P.box(0.11, 0.36, 0.025, { x: x + Math.sin(a) * 0.19, y: py + Math.cos(a) * 0.19, z: pz - 0.04, rz: -a, ry: 0.35, color: 0x6a5a3a, surf: 'metal' })); }
  }
  return parts;
};
export const buildFaShermanDD = plus(buildFaSherman, ddScreen);

// ================================================================ flying bombs

/** The JB-2 Loon (the US V-1): its fuselage, the straight wing, the Ford pulse jet over the tail on its pylon and fin. */
function jb2(y0 = 0) {
  const c = cam(), jy = y0 + 0.76;
  return [
    body([[3.6, y0, 0.04, 0.04, 2], [3.2, y0, 0.25, 0.25, 2], [2.5, y0, 0.38, 0.38, 2], [1.6, y0, 0.42, 0.42, 2], [-0.8, y0, 0.42, 0.42, 2], [-2.4, y0 + 0.02, 0.3, 0.3, 2], [-3.4, y0 + 0.06, 0.12, 0.12, 2]], c, 16),
    P.cyl(0.05, 0.05, 0.12, { y: y0, z: 3.62, rx: HP, color: STEEL }, 8), P.box(0.3, 0.02, 0.04, { y: y0, z: 3.68, color: STEEL }), // the air log's vane
    ...pair((s) => surface([[s * 0.3, y0, 0.15, 0.5, 0.07], [s * 2.7, y0 + 0.04, 0.12, 0.42, 0.04]], c)),
    ...pair((s) => surface([[s * 0.1, y0 + 0.06, -3.0, 0.3, 0.04], [s * 1.0, y0 + 0.08, -3.1, 0.2, 0.025]], c)),
    fin([[y0 + 0.1, -3.05, 0.36, 0.04], [jy - 0.18, -3.15, 0.3, 0.035]], c),
    B(0.08, 0.42, 0.5, { y: y0 + 0.5, z: -0.75 }),                                                            // the front pylon
    body([[-0.35, jy, 0.27, 0.27, 2], [-0.6, jy, 0.31, 0.31, 2], [-1.6, jy, 0.3, 0.3, 2], [-2.4, jy, 0.2, 0.2, 2], [-4.6, jy, 0.19, 0.19, 2]], { color: JET, surf: 'metal' }, 14),
    P.cyl(0.24, 0.24, 0.02, { y: jy, z: -0.345, rx: HP, color: HOLE }, 14), P.box(0.46, 0.03, 0.03, { y: jy, z: -0.33, color: STEEL }), P.box(0.03, 0.46, 0.03, { y: jy, z: -0.33, color: STEEL }), // the shutter grid
    P.cyl(0.15, 0.15, 0.02, { y: jy, z: -4.61, rx: HP, color: HOLE }, 12),
  ];
}
/**
 * A launch ramp len long at angle a, its middle H up, on A-frame trestles at zs (ramp coordinates): the twin girders,
 * the piston tube between them, the ties under; `load`: parts in ramp coordinates (its top surface at y = 0).
 */
function ramp(len, a, H, zs, load) {
  const g = laid(a, [
    ...pair((s) => B(0.12, 0.35, len, { x: s * 0.25, y: -0.175 })).flat(),
    S(0.14, 0.3, len, { y: -0.15 }),
    ...Array.from({ length: Math.floor(len / 0.9) }, (_, k) => S(0.66, 0.06, 0.1, { y: -0.32, z: -len / 2 + 0.45 + k * 0.9 })),
    ...Array.from({ length: Math.floor(len / 0.6) }, (_, k) => pair((s) => B(0.03, 0.3, 0.05, { x: s * 0.325, y: -0.17, z: -len / 2 + 0.3 + k * 0.6 }))).flat(2),
    ...load,
  ]).translate(0, H, 0);
  const top = (z) => [-0.35 * Math.cos(a) + z * Math.sin(a) + H, 0.35 * Math.sin(a) + z * Math.cos(a)];
  const legs = zs.flatMap((z) => {
    const [ty, tz] = top(z);
    return [
      ...pair((s) => [beam([s * 0.85, 0.02, tz], [s * 0.2, ty - 0.08, tz], 0.1, 0.1), S(0.34, 0.04, 0.34, { x: s * 0.85, y: 0.02, z: tz })]).flat(),
      S(0.66, 0.1, 0.28, { y: ty - 0.05, z: tz }), S(1.3, 0.07, 0.07, { y: ty * 0.4, z: tz }),
    ];
  });
  const [ly, lz] = top(-len / 2 + 0.3);
  return [g, ...legs, B(1.0, ly, 0.5, { y: ly / 2, z: lz, color: 0x6a6a60, camo: 0 })];                        // the low end on its block
}

// ---------------------------------------------------------------- JB-2 Loon on a section of its launch ramp: on the
// sled, the solid booster under the tail
export const buildFaJB2 = vehicle(() => ({
  hull: grime(merge(ramp(9.5, 0.105, 1.1, [-2.8, 0.6, 3.9], [
    ...jb2(0.6).map((g) => g.translate(0, 0, 0.35)),
    B(0.5, 0.18, 1.6, { y: 0.09, z: 0.9 }), ...pair((s) => S(0.06, 0.2, 1.4, { x: s * 0.28, y: 0.12, z: 0.9 })).flat(),
    tube(-2.5, -0.9, 0.17, 0.17, { y: 0.17, color: 0x4a4c40 }), stube(-2.75, -2.5, 0.12, { y: 0.17 }),          // the booster
  ])), 1.2, 0.2),
}));

// ---------------------------------------------------------------- JB-1 Bat: the flying wing with the two bombs in
// its root fairings and the twin turbojets in the centre, on its rocket sled on a flat launching track
function jb1(y) {
  const c = cam();
  return [
    ...pair((s) => surface([[s * 0, y, 0.05, 1.0, 0.17], [s * 1.0, y + 0.02, -0.25, 0.8, 0.12], [s * 3.2, y + 0.14, -0.95, 0.35, 0.04]], c)),
    ...pair((s) => body([[1.5, y - 0.05, 0.04, 0.04, 2], [1.1, y - 0.05, 0.26, 0.26, 2], [-0.6, y - 0.05, 0.3, 0.3, 2], [-1.3, y - 0.05, 0.1, 0.1, 2]], { x: s * 0.75, ...c }, 14)),
    body([[1.25, y, 0.05, 0.05, 2], [0.9, y, 0.3, 0.22, 2.5], [-0.8, y, 0.32, 0.22, 2.5], [-1.15, y, 0.26, 0.18, 2.5]], c, 14),
    ...pair((s) => P.cyl(0.1, 0.1, 0.04, { x: s * 0.13, y, z: -1.16, rx: HP, color: HOLE }, 10)).flat(),
    ...pair((s) => P.box(0.3, 0.07, 0.12, { x: s * 0.33, y: y + 0.02, z: 0.84, color: HOLE })).flat(),     // the intakes in the leading edge
    ...pair((s) => fin([[y + 0.03, -1.05, 0.3, 0.025, s * 1.7], [y + 0.5, -1.25, 0.18, 0.02, s * 1.7]], c)),
  ];
}
export const buildFaJB1 = vehicle(() => ({
  hull: grime(merge([
    ...jb1(1.1),
    ...Array.from({ length: 9 }, (_, k) => P.box(1.5, 0.16, 0.22, { y: 0.08, z: -3.4 + k * 0.85, color: WOOD, surf: 'deck' })), // the sleepers
    ...pair((s) => S(0.08, 0.12, 7.0, { x: s * 0.5, y: 0.22 })).flat(),                                        // the rails
    ...pair((s) => S(0.1, 0.3, 0.12, { x: s * 0.5, y: 0.31, z: 3.45 })).flat(),                                 // the buffers at the end
    S(1.25, 0.12, 1.8, { y: 0.4, z: 0.1 }), ...pair((s) => [-0.6, 0.8].map((z) => S(0.16, 0.12, 0.3, { x: s * 0.5, y: 0.31, z }))).flat(), // the sled, its slippers
    ...pair((s) => B(0.1, 0.34, 0.12, { x: s * 0.75, y: 0.62, z: 0.2 })).flat(), B(0.1, 0.48, 0.12, { y: 0.66, z: -0.4 }), // the posts up to the bat
    ...[-0.45, -0.15, 0.15, 0.45].map((x) => tube(-0.9, 0.5, 0.11, 0.11, { x, y: 0.57, color: 0x4a4c40 })), // the sled's rockets
    ...[-0.45, -0.15, 0.15, 0.45].map((x) => P.cyl(0.07, 0.07, 0.02, { x, y: 0.57, z: -0.91, rx: HP, color: HOLE }, 10)),
  ]), 1.2, 0.2),
}));

// ---------------------------------------------------------------- JB-10: a smaller flying wing round a warhead pod,
// the pulse jet over it on a pylon and a fin, on a short inclined ramp
function jb10(y) {
  const c = cam(), jy = y + 0.78;
  return [
    ...pair((s) => surface([[s * 0, y, 0.1, 0.9, 0.14], [s * 0.9, y + 0.02, -0.15, 0.7, 0.1], [s * 2.6, y + 0.12, -0.75, 0.3, 0.035]], c)),
    body([[1.6, y, 0.04, 0.04, 2], [1.2, y, 0.26, 0.26, 2], [-0.5, y, 0.3, 0.3, 2], [-1.0, y, 0.18, 0.18, 2]], c, 14),
    B(0.08, 0.32, 0.5, { y: y + 0.42, z: -0.2 }),
    fin([[y + 0.1, -1.0, 0.3, 0.03], [jy - 0.18, -1.3, 0.25, 0.03]], c),
    ...pair((s) => fin([[y + 0.1, -0.95, 0.22, 0.02, s * 2.3], [y + 0.45, -1.1, 0.14, 0.02, s * 2.3]], c)),
    body([[0.25, jy, 0.2, 0.2, 2], [0.05, jy, 0.24, 0.24, 2], [-0.8, jy, 0.23, 0.23, 2], [-1.4, jy, 0.15, 0.15, 2], [-2.8, jy, 0.14, 0.14, 2]], { color: JET, surf: 'metal' }, 14),
    P.cyl(0.17, 0.17, 0.02, { y: jy, z: 0.255, rx: HP, color: HOLE }, 12), P.cyl(0.11, 0.11, 0.02, { y: jy, z: -2.81, rx: HP, color: HOLE }, 10),
  ];
}
export const buildFaJB10 = vehicle(() => ({
  hull: grime(merge(ramp(7.0, 0.15, 1.0, [-1.4, 2.4], [
    ...jb10(0.42).map((g) => g.translate(0, 0, 0.9)),
    B(0.5, 0.12, 1.0, { y: 0.06, z: 0.9 }),
    tube(-1.0, 0.3, 0.13, 0.13, { y: 0.13, color: 0x4a4c40 }), stube(-1.2, -1.0, 0.09, { y: 0.13 }),
  ])), 1.2, 0.2),
}));

// ================================================================ ballistic rockets on their erector trailers

/**
 * A rocket along z, its axis at y, from tail z0: `secs` [[z from the tail, radius], …]; fins n at `rot` (π/4: in
 * an X for the trailer) [chord, span beyond the body, sweep], `bands` [[z, len]] dark rings, the nozzle.
 */
function rocket({ y, z0, secs, fins: [fc, fs, sweep, rot = PI / 4], bands = [], nozzle = 0.3 }) {
  const c = cam(), r0 = secs[0][1];
  const at = (z) => { for (let i = 0; i < secs.length - 1; i++) if (z <= secs[i + 1][0]) { const [za, ra] = secs[i], [zb, rb] = secs[i + 1]; return ra + ((rb - ra) * (z - za)) / (zb - za); } return secs[secs.length - 1][1]; };
  const rf = at(fc / 2);
  return [
    body(secs.map(([z, r]) => [z0 + z, y, r, r, 2]), c, 18),
    P.cyl(nozzle * 0.8, nozzle, 0.3, { y, z: z0 - 0.14, rx: HP, color: STEEL }, 14), P.cyl(nozzle * 0.7, nozzle * 0.7, 0.02, { y, z: z0 - 0.3, rx: HP, color: HOLE }, 12),
    ...[0, 1, 2, 3].flatMap((k) => {
      const t = rot + (k * PI) / 2, ux = Math.cos(t), uy = Math.sin(t), rz = t - HP;
      return [P.box(0.05, fs + 0.04, fc, cam({ x: ux * (rf + fs / 2 - 0.02), y: y + uy * (rf + fs / 2 - 0.02), z: z0 + fc / 2, rz })),
        P.box(0.05, fs * 0.5, fc * 0.6, cam({ x: ux * (rf + fs * 0.75), y: y + uy * (rf + fs * 0.75), z: z0 + fc * 0.3 - sweep, rz }))];
    }),
    ...bands.map(([z, l]) => { const r = at(z) + 0.012; return P.cyl(r, r, l, { y, z: z0 + z, rx: HP, color: 0x3a3c30 }, 18); }),
  ];
}
/**
 * The erector trailer: two side girders fy high from zr to zf, the gooseneck down to the lunette at zl, axles
 * [z…] (wheels r), cradles [[z, rocket radius there]] holding the rocket (axis at Y), the rams and the pivot.
 */
function erector({ fw, fy = 0.95, zr, zf, zl, axles, r = 0.5, cradles, Y }) {
  const len = zf - zr, zc = (zf + zr) / 2, top = fy + 0.125;
  return [
    ...pair((s) => B(0.16, 0.25, len, { x: s * fw, y: fy, z: zc })).flat(),
    ...Array.from({ length: Math.max(2, Math.round(len / 1.4)) + 1 }, (_, k) => S(fw * 2, 0.12, 0.12, { y: fy - 0.04, z: zr + 0.1 + (k * (len - 0.2)) / Math.max(2, Math.round(len / 1.4)) })),
    beam([0, fy, zf - 0.3], [0, 0.62, zl - 0.15], 0.16, 0.16), ...pair((s) => beam([s * fw, fy, zf - 0.05], [0, 0.66, zl - 0.6], 0.1, 0.1)).flat(),
    P.torus(0.09, 0.025, { y: 0.62, z: zl - 0.05, rx: HP, color: STEEL }, 10),
    S(0.1, 0.62, 0.1, { y: 0.31, z: zl - 0.5 }), S(0.3, 0.04, 0.3, { y: 0.02, z: zl - 0.5 }),               // the drawbar's prop
    ...axles.flatMap((z) => [
      ...pair((s) => wheel(s * (fw + 0.3), r, z, r, 0.24, { tread: 18, nuts: 8 })).flat(), S(fw * 2 + 0.4, 0.12, 0.12, { y: r, z }),
      ...pair((s) => S(0.14, fy - 0.125 - r + 0.06, 0.5, { x: s * fw, y: (fy - 0.125 + r) / 2, z })).flat(),   // the spring hangers
      ...pair((s) => B(0.44, 0.04, r * 2.1, { x: s * (fw + 0.3), y: r * 2 + 0.08, z })).flat(),                  // the mudguards
      ...pair((s) => S(0.04, 0.12, 0.04, { x: s * (fw + 0.1), y: r * 2 + 0.02, z })).flat(),
    ]),
    ...cradles.flatMap(([z, rr]) => {
      const h = Y - rr - top + 0.02;
      return [B(fw * 2 + 0.16, h, 0.26, { y: top + h / 2, z }), P.torus(rr + 0.03, 0.035, { y: Y, z, color: STEEL }, 20),
        ...pair((s) => S(0.06, rr * 0.8, 0.1, { x: s * (rr + 0.04), y: Y - rr * 0.45, z })).flat()];
    }),
    ...pair((s) => [S(0.18, 0.4, 0.36, { x: s * fw, y: top + 0.2, z: zr + 0.2 }), pinX(-fw - 0.1, fw + 0.1, top + 0.3, zr + 0.2, 0.06)]).flat(), // the pivot
    ...pair((s) => [rod([s * fw, top + 0.06, zf - 0.6], [s * fw, top + 0.18, zc + 0.4], 0.08), rod([s * fw, top + 0.18, zc + 0.4], [s * fw, top + 0.22, zc - 0.6], 0.05)]).flat(), // the erecting rams
    ...pair((s) => [S(0.12, 0.6, 0.12, { x: s * (fw + 0.1), y: fy - 0.2, z: zr + 0.25 }), S(0.3, 0.04, 0.3, { x: s * (fw + 0.1), y: fy - 0.52, z: zr + 0.25 })]).flat(), // the rear jacks, up
    B(0.5, 0.35, 0.7, { x: fw + 0.25, y: fy - 0.05, z: zf - 0.7, color: 0x4a4c38 }),                         // the tool locker
  ];
}

// ---------------------------------------------------------------- Hermes A-1: a scaled-down V-2 shape, big fins,
// on a two-axle erector trailer
const HERMES = { secs: [[0, 0.32], [0.9, 0.44], [6.4, 0.44], [7.0, 0.3], [7.6, 0.02]], fins: [1.1, 0.72, 0.35], bands: [[4.0, 0.25], [6.3, 0.15]] };
export const buildFaHermesA1 = vehicle(() => {
  const Y = 0.95 + 0.125 + 0.15 + 0.44;
  return { hull: grime(merge([
    ...rocket({ y: Y, z0: -4.2, ...HERMES, fins: [...HERMES.fins, PI / 4] }),
    ...erector({ fw: 0.55, zr: -3.15, zf: 2.7, zl: 4.6, axles: [-2.4, 2.0], cradles: [[0.9, 0.44], [-1.0, 0.44], [-2.7, 0.44]], Y }),
  ]), 1.2, 0.3) };
});

// ---------------------------------------------------------------- Corporal E: long and slender with a needle
// ogive, small fins, its nose under a canvas cover, on a long trailer with tandem rear axles
export const buildFaCorporalE = vehicle(() => {
  const r = 0.38, Y = 0.95 + 0.125 + 0.15 + r;
  return { hull: grime(merge([
    ...rocket({ y: Y, z0: -6.9, secs: [[0, 0.33], [0.5, r], [9.6, r], [11.2, 0.2], [12.4, 0.02]], fins: [1.0, 0.5, 0.25, PI / 4], bands: [[5.0, 0.2]], nozzle: 0.24 }),
    body([[3.0, Y, r + 0.03, r + 0.03, 2], [4.3, Y, 0.26, 0.26, 2], [5.3, Y, 0.1, 0.1, 2]], { color: CANVAS, surf: 'cloth' }, 16), // the nose cover
    ...[[3.3, 0.39], [4.0, 0.31]].map(([z, rr]) => P.cyl(rr, rr, 0.06, { y: Y, z, rx: HP, color: 0x5c5a44, surf: 'cloth' }, 16)),
    ...erector({ fw: 0.5, zr: -5.75, zf: 4.7, zl: 7.45, axles: [-4.2, -5.2, 3.8], cradles: [[2.3, r], [-1.0, r], [-4.7, r]], Y }),
  ]), 1.2, 0.3) };
});

// ---------------------------------------------------------------- Hermes C: a heavy booster with big fins and a
// winged glide stage on top, on a wide trailer with tandem axles front and rear
export const buildFaHermesC = vehicle(() => {
  const R = 0.58, Y = 0.95 + 0.125 + 0.15 + R, z0 = -6.2, c = cam();
  return { hull: grime(merge([
    ...rocket({ y: Y, z0, secs: [[0, 0.46], [1.0, R], [7.2, R], [8.0, 0.38], [10.6, 0.38], [11.8, 0.02]], fins: [1.4, 0.9, 0.4, PI / 4], bands: [[7.25, 0.12]], nozzle: 0.38 }),
    ...pair((s) => surface([[s * 0.3, Y, z0 + 9.3, 0.8, 0.07], [s * 1.35, Y + 0.05, z0 + 8.9, 0.3, 0.03]], c)),                       // the glide stage's wings
    fin([[Y + 0.3, z0 + 8.6, 0.45, 0.03], [Y + 0.85, z0 + 8.4, 0.22, 0.02]], c),
    ...[[z0 + 3.0], [z0 + 5.5]].map(([z]) => S(0.12, 0.08, 1.6, { y: Y + R + 0.02, z })),                      // the cable conduits
    ...erector({ fw: 0.65, zr: -4.6, zf: 4.6, zl: 6.55, axles: [-3.3, -4.2, 2.9, 3.8], cradles: [[0.2, R], [-2.2, R], [-4.2, R], [3.3, 0.38]], Y }),
  ]), 1.2, 0.3) };
});

// ================================================================ in flight (bare airframes)

export const buildFaFlyingBombAir = vehicle(() => ({ hull: merge(jb2(0)) }));
export const buildFaRocketAir = vehicle(() => ({ hull: merge(rocket({ y: 0, z0: -3.8, ...HERMES, fins: [...HERMES.fins, 0] })) }));
