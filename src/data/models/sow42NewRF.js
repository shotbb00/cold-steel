// State of War: 1942: the Comintern's later additions: the M-30 / M-31 launch frames, the amphibious light tanks (T-37A,
// T-38, T-40), the flying bombs (10Kh, 14Kh, 16Kh) and the ballistic rockets (R-1, R-2, R-3) on the ground, and the two
// in flight. z forward, y up, the ground at y = 0, metres. No markings.
import * as THREE from 'three';
import { P, merge, pair, grime } from '../units/geometry.js';
import { stationHull, roadWheelGeometry } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { vehicle } from './support.js';
import { body, surface, fin } from './airKit.js';
import { STEEL, DARK, GLASS, WOOD, C, trackBelt, sprocket, hatch, hatchSq, periscope, headlight, shackle, tools, grille, exhaust } from './sow42Detail.js';

const BODY = 0x6a6a4a, B = { color: BODY, ...C }, X = Math.PI / 2;
const RUBBER = 0x1f201c, ROCKET = 0x4a4c40, JET = 0x3a3a36, HOLE = 0x1c1c1a;
const W = { color: WOOD, surf: 'deck' };   // bare wood keeps its colour
const cache = {};
const once = (key, make) => (cache[key] ??= make());

const _up = new THREE.Vector3(0, 1, 0);
/** A square bar w thick from point a to point b ([x, y, z]), its ends a little into what it joins. */
const beam = (a, b, w, o) => {
  const A = new THREE.Vector3(...a), V = new THREE.Vector3(...b).sub(A), L = V.length();
  return P.box(w, L + w, w, o).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, V.clone().normalize())).translate(A.x + V.x / 2, A.y + V.y / 2, A.z + V.z / 2);
};
/** A static road wheel (trailers): tyre, rim, hub, axis along x. */
const wheelS = (x, y, z, r, w = 0.24) => [P.cyl(r, r, w, { x, y, z, rz: X, color: RUBBER, surf: 'rubber' }, 18),
  P.cyl(r * 0.62, r * 0.62, w + 0.02, { x, y, z, rz: X, color: DARK }, 14), P.cyl(r * 0.22, r * 0.22, w + 0.07, { x, y, z, rz: X, color: STEEL }, 8)];

// ================================================================ M-30 / M-31: the rockets launched from their own crates on a ground frame

/** An M-30 / M-31 rocket along +z, tail at 0: the slim motor, the fat 300 mm warhead, the fuze. */
const heavyRocket = (len) => { const m = len - 0.5; return [
  P.cyl(0.07, 0.07, m, { z: m / 2, rx: X, color: ROCKET }, 10), P.cyl(0.08, 0.065, 0.06, { z: 0.03, rx: X, color: STEEL }, 10),
  P.sphere(0.15, { z: len - 0.33, sz: 1.45, color: ROCKET }, 12, 8), P.cone(0.06, 0.14, { z: len - 0.06, rx: X, color: STEEL }, 8)]; };

/** A wooden lattice crate c square, cl long (z 0…cl), its rocket held in it by spacer boards. */
const crate = (x, y, cl, c) => [
  ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => P.box(0.05, 0.05, cl, { x: x + a * (c / 2 - 0.025), y: y + b * (c / 2 - 0.025), z: cl / 2, ...W })),
  ...[0.04, cl * 0.5, cl - 0.04].flatMap((z) => [P.box(c, 0.03, 0.08, { x, y: y + c / 2 - 0.015, z, ...W }), P.box(c, 0.03, 0.08, { x, y: y - c / 2 + 0.015, z, ...W }),
    P.box(0.03, c, 0.08, { x: x + c / 2 - 0.015, y, z, ...W }), P.box(0.03, c, 0.08, { x: x - c / 2 + 0.015, y, z, ...W })]),
  ...[0.25, cl * 0.45].flatMap((z) => [P.box(c - 0.04, 0.025, 0.1, { x, y, z, ...W }), P.box(0.025, c - 0.04, 0.1, { x, y, z, ...W })]),
  ...heavyRocket(cl - 0.08).map((g) => g.translate(x, y, 0.04)),
];

/** The ground frame: four crates abreast (tiers: rows of them) on an inclined bed `Lb` long, pitched p, on two legs and two sills. */
function launchFrame({ cl, Lb, p, tiers = 1, wood = false }) {
  const c = 0.38, n = 4, hw = (n * c) / 2, F = wood ? W : B, zr = -Lb * 0.45;
  const bed = [];
  for (let t = 0; t < tiers; t++) for (let k = 0; k < n; k++) bed.push(...crate((k - (n - 1) / 2) * c, c / 2 + t * c, cl, c).map((g) => g.translate(0, 0, Lb - cl - 0.05)));
  bed.push(...pair((s) => P.box(0.1, 0.12, Lb, { x: s * (hw + 0.05), y: -0.06, z: Lb / 2, ...F })).flat(),          // the bed's side rails
    ...[0.08, Lb * 0.4, Lb - cl * 0.5, Lb - 0.1].map((z) => P.box(hw * 2 + 0.2, 0.07, 0.08, { y: -0.035, z, ...F })), // its cross members
    ...[0.25, 0.55].map((z) => P.box(hw * 2 + 0.2, 0.05, 0.05, { y: -0.035, z: z, color: STEEL })),                   // (the lower end's guide bars)
    P.box(hw * 2 + 0.2, 0.12, 0.06, { y: 0.03, z: Lb - cl - 0.09, color: STEEL }));                                   // the stop the crates rest on
  // the hold-down bars over the crates, on their uprights (and between the tiers)
  for (const z of [Lb - cl * 0.85, Lb - cl * 0.2]) {
    bed.push(...pair((s) => P.box(0.06, c * tiers + 0.06, 0.06, { x: s * (hw + 0.05), y: (c * tiers) / 2, z, color: STEEL })).flat(),
      ...Array.from({ length: tiers }, (_, t) => P.box(hw * 2 + 0.16, 0.04, 0.05, { y: c * (t + 1) + 0.02, z, color: STEEL })));
  }
  const yb = 0.12 + 0.12 * Math.cos(p);
  const toW = (y, z) => [yb + y * Math.cos(p) + z * Math.sin(p), zr - y * Math.sin(p) + z * Math.cos(p)];
  const zLeg = Lb * 0.78, [yl, zl] = toW(-0.06, zLeg);
  const sill0 = zr - 0.35, sill1 = zl + 0.3;
  const frame = [
    merge(bed).rotateX(-p).translate(0, yb, zr),
    // the sills along the ground, the spade at the back, the legs up to the bed, their braces
    ...pair((s) => [P.box(0.12, 0.12, sill1 - sill0, { x: s * (hw + 0.05), y: 0.06, z: (sill0 + sill1) / 2, ...F }),
      beam([s * (hw + 0.05), 0.08, zl], [s * (hw + 0.05), yl, zl], 0.1, F),
      beam([s * (hw + 0.05), 0.08, zr + 0.15], [s * (hw + 0.05), yl * 0.6, zl], 0.07, F),
      P.box(0.05, 0.05, 0.3, { x: s * (hw + 0.05), y: 0.03, z: sill1 + 0.05, rx: 0.4, color: STEEL }),            // the ground pegs
      P.box(0.05, 0.05, 0.3, { x: s * (hw + 0.05), y: 0.03, z: sill0 - 0.05, rx: -0.4, color: STEEL }),
    ]).flat(),
    P.box(hw * 2 + 0.3, 0.22, 0.06, { y: 0.11, z: sill0 + 0.05, ...F }),
    P.box(hw * 2 + 0.2, 0.08, 0.08, { y: yl * 0.5, z: zl, ...F }), P.box(hw * 2 + 0.2, 0.08, 0.08, { y: 0.1, z: zl, ...F }),
    // the elevating screw at the left leg, its quadrant arc; the firing box with its cable
    P.cyl(0.03, 0.03, yl * 0.5, { x: -(hw + 0.14), y: yl * 0.6, z: zl, color: STEEL }, 8), P.box(0.06, 0.08, 0.06, { x: -(hw + 0.1), y: yl * 0.6, z: zl, color: STEEL }),
    P.box(0.04, 0.3, 0.3, { x: hw + 0.12, y: yl * 0.75, z: zl - 0.1, color: STEEL }),
    P.box(0.22, 0.16, 0.14, { x: hw + 0.3, y: 0.08, z: sill0 + 0.3, color: 0x3c4030 }), P.box(0.14, 0.03, 0.03, { x: hw + 0.17, y: 0.06, z: sill0 + 0.3, color: STEEL }),
  ];
  return vehicle(() => ({ hull: grime(merge(frame), 0.6, 0.12) }));
}

export const buildRfM30Frame = launchFrame({ cl: 1.55, Lb: 2.25, p: 0.42, wood: true });
export const buildRfM31Frame = launchFrame({ cl: 1.88, Lb: 2.45, p: 0.45 });
export const buildRfM31Double = launchFrame({ cl: 1.88, Lb: 2.6, p: 0.42, tiers: 2 });

// ================================================================ amphibious light tanks: the float hulls, the propeller and rudder

/** Running gear as sow42TanksRF's: road wheels (spinning instances), the belt round them, sprocket, idler, return rollers. */
function running({ tx, wr, wheels, tw, ww = tw * 0.9, tyre = 0.12, front, rear, rollers, pitch = 0.12, teeth = 10 }) {
  const wy = wr + 0.05;
  const ground = wheels.slice().sort((a, b) => a - b).map((z) => ({ z, y: wy, r: wr + 0.03 }));
  const top = rollers.slice().sort((a, b) => b.z - a.z).map((q) => ({ z: q.z, y: q.y, r: q.r + 0.03 }));
  const parts = pair((s) => [
    ...trackBelt(s * tx, [rear, ...ground, front, ...top], { width: tw, pitch }),
    ...sprocket(s * tx, rear.y, rear.z, rear.r, tw * 0.9, 0),
    ...sprocket(s * tx, front.y, front.z, front.r, tw * 0.9, teeth),
    ...rollers.flatMap((q) => [P.cyl(q.r, q.r, tw * 0.55, { x: s * tx, y: q.y, z: q.z, rz: X, color: DARK }, 12),
      P.cyl(q.r * 0.35, q.r * 0.35, tw * 0.9, { x: s * (tx - tw * 0.35), y: q.y, z: q.z, rz: X, color: STEEL }, 8)]),
  ]).flat();
  return { gear: { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr }, wheel: roadWheelGeometry(wr, ww, DARK, 0, tyre), parts };
}

/** A float hull: the narrow belly between the tracks, the buoyancy sponsons over them out to hw, a boat bow. */
function floatHull({ tx, tw, hw, ys, top, zb, zs, belly, bow, stern }) {
  const wl = tx - tw / 2;
  const st = (z, t, b, k = 1) => { const y = Math.max(ys, b + 0.04);
    return [z, [[0, b], [wl * k, b], [wl * k, y], [hw * k, y + 0.04], [hw * k - 0.02, t - 0.05], [hw * k - 0.07, t], [0, t]]]; };
  return stationHull([st(zs, top * stern[0], stern[1], 0.9), st(zs + 0.35, top, belly), st(zb - bow[2], top, belly),
    st(zb - bow[2] * 0.4, top * (1 + bow[0]) / 2, (belly + bow[1]) / 2, 0.9), st(zb, top * bow[0], bow[1], 0.72)], B);
}

/** The screw and rudder under the stern at zs (the hull's bottom there at yb): the shaft, its bracket, three blades. */
const screw = (zs, yb, y = 0.38, tunnel = false) => {
  const zp = zs - 0.05;
  return [
    P.cyl(0.035, 0.035, 0.5, { y, z: zs + 0.2, rx: X, color: STEEL }, 8), P.box(0.06, yb - y + 0.1, 0.1, { y: (yb + y) / 2, z: zs + 0.25, color: STEEL }),
    P.sphere(0.07, { y, z: zp, sz: 1.3, color: 0x5a4a30 }, 10, 6),
    ...[0, 1, 2].map((k) => { const a = (k * 2 * Math.PI) / 3; return P.box(0.08, 0.15, 0.02, { x: -Math.sin(a) * 0.1, y: y + Math.cos(a) * 0.1, z: zp, rz: a, color: 0x5a4a30 }); }),
    ...(tunnel ? [P.box(0.7, 0.05, 0.5, { y: y + 0.3, z: zs + 0.05, ...B }), ...pair((s) => P.box(0.04, 0.32, 0.5, { x: s * 0.34, y: y + 0.14, z: zs + 0.05, ...B })).flat()] : []),
    P.cyl(0.025, 0.025, 0.75, { y: y + 0.2, z: zp - 0.14, color: STEEL }, 6), P.box(0.03, 0.36, 0.2, { y: y - 0.02, z: zp - 0.22, color: DARK }),   // the rudder on its stock
    P.box(0.06, 0.06, 0.3, { y: y + 0.55, z: zs - 0.02, color: STEEL }),
  ];
};

/** A DT in its ball mount, pointing +z. */
const dtBall = () => merge([P.sphere(0.09, { ...B }, 10, 8), P.cyl(0.045, 0.045, 0.28, { z: 0.18, rx: X, color: STEEL }, 8), P.cyl(0.022, 0.022, 0.62, { z: 0.38, rx: X, color: STEEL }, 6)]);

/** A riveted round turret r, h tall, with the DT in front (T-37A, T-38). */
const roundTurret = (r, h, xhatch) => grime(merge([
  P.cyl(r * 0.93, r, h, { y: h / 2, ...B }, 14), P.cyl(r * 0.7, r * 0.93, 0.07, { y: h + 0.035, ...B }, 14),
  ...hatch(xhatch, h + 0.06, -0.05, r * 0.45),
  ...Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; return P.sphere(0.018, { x: Math.sin(a) * r * 0.97, y: h * 0.82, z: Math.cos(a) * r * 0.97, color: STEEL }, 5, 3); }),
  ...[-0.9, 0.9, Math.PI].map((a) => P.box(0.1, 0.025, 0.03, { x: Math.sin(a) * r * 0.97, y: h * 0.6, z: Math.cos(a) * r * 0.97, ry: a, color: GLASS })),
  P.box(0.22, 0.2, 0.08, { y: h * 0.52, z: r * 0.92, ...B }),
]), 0.8, 0, 0.3);

// ---------------------------------------------------------------- T-37A: four small wheels in two bogies, the turret offset right

export const buildRfT37A = (mats) => rig(once('t37a', () => {
  const tx = 0.76, tw = 0.2, top = 1.25, zb = 1.72, zs = -1.56, ys = 0.72;
  const wheels = [1.0, 0.62, -0.58, -0.96];
  const run = running({ tx, wr: 0.16, wheels, tw, front: { z: 1.42, y: 0.42, r: 0.19 }, rear: { z: -1.36, y: 0.36, r: 0.17 },
    rollers: [0.8, -0.78].map((z) => ({ z, y: 0.58, r: 0.07 })) });
  return {
    gear: run.gear, wheel: run.wheel,
    hull: grime(merge([
      ...run.parts,
      floatHull({ tx, tw, hw: 0.97, ys, top, zb, zs, belly: 0.36, bow: [0.78, 0.62, 0.5], stern: [0.9, 0.55] }),
      // the bogies: each pair of wheels on its balance beam and spring box
      ...pair((s) => [[0.81, 0.4], [-0.77, 0.4]].flatMap(([z, l]) => [P.box(0.07, 0.1, l + 0.12, { x: s * (tx - 0.12), y: 0.24, z, color: STEEL }),
        P.box(0.14, 0.34, 0.2, { x: s * (tx - 0.13), y: 0.4, z, color: DARK }), P.cyl(0.05, 0.05, 0.26, { x: s * (tx - 0.04), y: 0.42, z, color: STEEL }, 8)])).flat(),
      // the driver's raised cab front left: its vision flap; the headlight, tow eyes
      P.box(0.5, 0.2, 0.6, { x: -0.35, y: top + 0.08, z: 1.05, ...B }), P.box(0.5, 0.2, 0.05, { x: -0.35, y: top + 0.06, z: 1.37, rx: -0.5, ...B }),
      P.box(0.22, 0.04, 0.03, { x: -0.35, y: top + 0.08, z: 1.39, rx: -0.5, color: GLASS }), ...hatchSq(-0.35, top + 0.18, 1.0, 0.36, 0.4),
      ...headlight(0.4, top - 0.02, 1.62, false), ...pair((s) => shackle(s * 0.45, 0.66, zb - 0.16)).flat(),
      // the engine deck: grilles, the exhaust over the stern, a hand rail round the float; tools
      ...grille(0, top, -0.95, 0.8, 0.8, 6), ...exhaust(-0.5, top + 0.05, -1.45, 0.3, 0.06),
      P.box(0.12, 0.08, 0.12, { x: -0.5, y: top + 0.02, z: -1.45, color: STEEL }),
      ...pair((s) => [P.box(0.025, 0.025, 2.4, { x: s * 0.94, y: top + 0.06, z: -0.1, color: STEEL }),
        ...[1.0, -1.25].map((z) => P.box(0.025, 0.07, 0.025, { x: s * 0.94, y: top + 0.03, z, color: STEEL }))]).flat(),
      ...tools(-0.7, top, -0.3, ['shovel']),
      ...screw(zs, 0.55),
    ]), 1.0, 0.25),
    turret: roundTurret(0.42, 0.42, 0.1),
    gun: dtBall(),
  };
}), mats, { turretAt: [0.25, 1.25, 0.32], gunAt: [0, 0.22, 0.4], muzzle: 0.7, recoil: 0.02 });

// ---------------------------------------------------------------- T-38: lower and wider, the turret offset left

export const buildRfT38 = (mats) => rig(once('t38', () => {
  const tx = 0.92, tw = 0.22, top = 1.08, zb = 1.78, zs = -1.6, ys = 0.74;
  const wheels = [0.98, 0.58, -0.58, -0.98];
  const run = running({ tx, wr: 0.17, wheels, tw, front: { z: 1.4, y: 0.45, r: 0.2 }, rear: { z: -1.38, y: 0.38, r: 0.18 },
    rollers: [{ z: 0.0, y: 0.6, r: 0.08 }] });
  return {
    gear: run.gear, wheel: run.wheel,
    hull: grime(merge([
      ...run.parts,
      floatHull({ tx, tw, hw: 1.15, ys, top, zb, zs, belly: 0.38, bow: [0.82, 0.66, 0.6], stern: [0.9, 0.55] }),
      ...pair((s) => [[0.78, 0.4], [-0.78, 0.4]].flatMap(([z, l]) => [P.box(0.07, 0.1, l + 0.12, { x: s * (tx - 0.13), y: 0.25, z, color: STEEL }),
        P.box(0.14, 0.36, 0.22, { x: s * (tx - 0.14), y: 0.42, z, color: DARK }), P.cyl(0.05, 0.05, 0.26, { x: s * (tx - 0.04), y: 0.44, z, color: STEEL }, 8)])).flat(),
      P.box(0.06, 0.06, 0.08, { x: 0, y: 0.6, z: 0, color: STEEL }),
      // the driver front right: the raised hood with its flap; the headlights, the tow eyes
      P.box(0.55, 0.16, 0.55, { x: 0.38, y: top + 0.06, z: 1.0, ...B }), P.box(0.55, 0.16, 0.05, { x: 0.38, y: top + 0.04, z: 1.3, rx: -0.6, ...B }),
      P.box(0.25, 0.04, 0.03, { x: 0.38, y: top + 0.05, z: 1.32, rx: -0.6, color: GLASS }), ...periscope(0.38, top + 0.14, 0.85),
      ...pair((s) => headlight(s * 0.75, top - 0.03, 1.4, false)).flat(), ...pair((s) => shackle(s * 0.5, 0.72, zb - 0.16)).flat(),
      // the engine (right of centre), its grille; the exhaust; stowage on the float
      ...grille(0.45, top, -0.3, 0.6, 1.0, 7), ...grille(-0.3, top, -1.15, 0.9, 0.5, 4),
      ...exhaust(0.7, top + 0.06, -1.5, 0.25, 0.06), P.box(0.12, 0.08, 0.12, { x: 0.7, y: top + 0.03, z: -1.5, color: STEEL }),
      ...tools(0.95, top, 0.1, ['shovel', 'axe']), P.box(0.5, 0.18, 0.3, { x: -0.8, y: top + 0.09, z: -0.95, ...B }),
      ...screw(zs, 0.55, 0.4),
    ]), 1.0, 0.25),
    turret: roundTurret(0.42, 0.42, -0.1),
    gun: dtBall(),
  };
}), mats, { turretAt: [-0.3, 1.08, 0.2], gunAt: [0, 0.22, 0.4], muzzle: 0.7, recoil: 0.02 });

// ---------------------------------------------------------------- T-40: torsion bars, the pointed float bow, the octagonal turret, DShK

export const buildRfT40 = (mats) => rig(once('t40', () => {
  const tx = 0.94, tw = 0.26, top = 1.36, zb = 1.95, zs = -1.78, ys = 0.86;
  const wheels = [1.2, 0.4, -0.4, -1.2];
  const run = running({ tx, wr: 0.25, wheels, tw, ww: 0.22, tyre: 0.15, front: { z: 1.62, y: 0.52, r: 0.23 }, rear: { z: -1.6, y: 0.48, r: 0.22 },
    rollers: [0.8, 0.0, -0.8].map((z) => ({ z, y: 0.72, r: 0.08 })) });
  return {
    gear: run.gear, wheel: run.wheel,
    hull: grime(merge([
      ...run.parts,
      ...pair((s) => wheels.map((z) => P.box(0.1, 0.1, 0.3, { x: s * (tx - 0.17), y: 0.32, z: z + 0.12, rx: -0.4, color: STEEL }))).flat(),   // the torsion arms
      floatHull({ tx, tw, hw: 1.15, ys, top, zb, zs, belly: 0.4, bow: [0.66, 0.84, 0.75], stern: [0.88, 0.6] }),
      // the driver's hatch in the middle of the long bow plate, its periscope; the headlight; tow eyes
      P.box(0.5, 0.06, 0.42, { y: top - 0.08, z: 1.42, rx: 0.42, color: DARK }), ...periscope(0, top - 0.02, 1.32),
      ...headlight(-0.6, top - 0.15, 1.55, false), ...pair((s) => shackle(s * 0.4, 0.92, zb - 0.16)).flat(),
      // the engine deck: grilles either side, the radiator cover, the exhaust; the screw in its tunnel, the rudder
      ...grille(0.45, top, -0.8, 0.55, 1.1, 7), ...grille(-0.45, top, -1.05, 0.5, 0.6, 4),
      P.cyl(0.2, 0.2, 0.05, { x: -0.45, y: top + 0.02, z: -0.4, color: DARK }, 14),
      ...exhaust(0.6, top - 0.2, -1.85, 0.25, 0.07), P.box(0.14, 0.14, 0.14, { x: 0.6, y: top - 0.2, z: -1.82, color: STEEL }),
      ...tools(1.0, top, 0.3, ['shovel', 'axe']), P.box(0.5, 0.25, 0.35, { x: -0.85, y: top + 0.12, z: -1.45, ...B }),
      ...screw(zs, 0.6, 0.36, true),
    ]), 1.0, 0.25),
    turret: grime(merge([
      // the welded eight-sided turret, its sides leaning in; the hatch, the periscopes
      P.cyl(0.47, 0.6, 0.56, { y: 0.28, ry: Math.PI / 8, ...B }, 8), P.cyl(0.62, 0.62, 0.05, { y: 0.025, ry: Math.PI / 8, color: DARK }, 8),
      ...hatch(-0.12, 0.56, -0.1, 0.24), ...periscope(0.22, 0.56, 0.15), ...periscope(-0.25, 0.56, 0.22, -0.4),
      P.box(0.46, 0.34, 0.12, { y: 0.27, z: 0.52, ...B }),
    ]), 0.8, 0, 0.3),
    gun: merge([
      // the DShK: its mantlet, the finned barrel and its muzzle brake; the coaxial DT beside it
      P.box(0.4, 0.26, 0.14, { z: 0.02, ...B }), P.cyl(0.03, 0.034, 1.15, { z: 0.65, rx: X, color: STEEL }, 8),
      ...[0.18, 0.26, 0.34, 0.42, 0.5].map((z) => P.cyl(0.055, 0.055, 0.025, { z, rx: X, color: STEEL }, 10)),
      P.cyl(0.048, 0.048, 0.12, { z: 1.24, rx: X, color: STEEL }, 10),
      P.cyl(0.022, 0.022, 0.45, { x: 0.13, z: 0.28, rx: X, color: STEEL }, 6), P.cyl(0.04, 0.04, 0.18, { x: 0.13, z: 0.1, rx: X, color: STEEL }, 8),
    ]),
  };
}), mats, { turretAt: [-0.15, 1.36, 0.25], gunAt: [0, 0.28, 0.58], muzzle: 1.3, recoil: 0.04 });

// ================================================================ flying bombs: the airframes (nose +z, axis at y = 0)

/** The 10Kh (the V-1 copy): the straight wing, the pulse jet over the tail, the nose vane. taper: the 14Kh (tapered wing and
 * tail, the sharper nose, the longer D-5 jet with its pitot). */
function fb10(taper = false) {
  const fus = taper ? [[4.15, 0, 0.03, 0.03], [3.3, 0, 0.3, 0.3], [2.2, 0, 0.4, 0.4], [-0.8, 0, 0.4, 0.4], [-1.9, 0.02, 0.29, 0.29], [-2.6, 0.05, 0.11, 0.11]]
    : [[4.0, 0, 0.08, 0.08], [3.55, 0, 0.3, 0.3], [2.8, 0, 0.42, 0.42], [-0.6, 0, 0.42, 0.42], [-1.8, 0.02, 0.32, 0.32], [-2.55, 0.05, 0.12, 0.12]];
  const jy = taper ? 0.9 : 0.95, jf = taper ? 0.15 : -0.25, je = -4.15;
  const wing = taper ? [[0.3, -0.05, 0.35, 0.75, 0.08], [2.85, 0.03, -0.05, 0.36, 0.04]] : [[0.35, -0.05, 0.4, 0.6, 0.07], [2.7, 0, 0.4, 0.56, 0.05]];
  return [
    body(fus, B),
    ...pair((s) => surface(wing.map(([x, ...v]) => [s * x, ...v]), B)),
    ...pair((s) => surface([[s * 0.1, 0.05, -2.15, 0.4, 0.05], [s * (taper ? 1.05 : 0.95), 0.05, -2.25, taper ? 0.22 : 0.32, 0.04]], B)),
    fin([[0.1, -2.05, 0.5, 0.045], [jy - 0.12, -2.2, 0.36, 0.035]], B),
    // the pulse jet: the intake's shutter grid, the pipe out past the tail; its pylon on the fuselage
    body([[jf, jy, 0.22, 0.22], [jf - 0.18, jy, 0.3, 0.3], [jf - 1.0, jy, 0.3, 0.3], [jf - 1.5, jy, 0.21, 0.21], [je, jy, taper ? 0.2 : 0.19, taper ? 0.2 : 0.19]], { color: JET }),
    P.cyl(0.2, 0.2, 0.03, { y: jy, z: jf + 0.005, rx: X, color: HOLE }, 12), P.cyl(0.16, 0.16, 0.02, { y: jy, z: je - 0.005, rx: X, color: HOLE }, 12),
    ...[-0.08, 0.08].map((x) => P.box(0.015, 0.36, 0.02, { x, y: jy, z: jf + 0.02, color: STEEL })),
    P.box(0.1, jy - 0.65, 0.5, { y: (jy + 0.36) / 2 - 0.15, z: jf - 0.55, ...B }),
    ...(taper ? [P.cyl(0.015, 0.015, 0.5, { y: 0.0, z: 4.35, rx: X, color: STEEL }, 6)]
      : [P.cyl(0.025, 0.025, 0.14, { z: 4.04, rx: X, color: STEEL }, 6), P.box(0.46, 0.05, 0.015, { z: 4.1, rz: 0.3, color: STEEL })]),   // the log's vane
    // the warhead's fuze plate, the compass housing's hatch, the air bottles' filler
    P.box(0.3, 0.03, 0.4, { y: 0.4, z: 1.6, color: DARK }), P.box(0.2, 0.03, 0.2, { y: 0.4, z: -1.1, color: DARK }),
  ];
}

/** The 16Kh Priboi: slimmer, the tapered wing, the twin pulse jets under it on pylons, the twin-fin tail. */
function fb16() {
  const parts = [
    body([[3.2, 0, 0.05, 0.05], [2.6, 0, 0.27, 0.27], [1.6, 0, 0.36, 0.36], [-1.5, 0, 0.36, 0.36], [-2.6, 0.02, 0.22, 0.22], [-3.0, 0.04, 0.1, 0.1]], B),
    ...pair((s) => surface([[s * 0.3, -0.1, 0.2, 0.62, 0.07], [s * 2.45, -0.02, -0.05, 0.32, 0.04]], B)),
    ...pair((s) => surface([[s * 0.1, 0.1, -2.6, 0.32, 0.04], [s * 1.0, 0.1, -2.68, 0.25, 0.035]], B)),
    ...pair((s) => fin([[-0.32, -2.66, 0.3, 0.035, s * 0.98], [0.62, -2.75, 0.22, 0.03, s * 0.98]], B)),
    ...pair((s) => [
      body([[0.75, -0.62, 0.15, 0.15], [0.6, -0.62, 0.19, 0.19], [-0.3, -0.62, 0.19, 0.19], [-0.7, -0.62, 0.13, 0.13], [-2.7, -0.62, 0.12, 0.12]], { x: s * 1.1, color: JET }),
      P.cyl(0.14, 0.14, 0.02, { x: s * 1.1, y: -0.62, z: 0.755, rx: X, color: HOLE }, 10), P.cyl(0.1, 0.1, 0.02, { x: s * 1.1, y: -0.62, z: -2.705, rx: X, color: HOLE }, 10),
      P.box(0.08, 0.42, 0.6, { x: s * 1.1, y: -0.3, z: 0.1, ...B }),
    ]).flat(),
    P.cyl(0.025, 0.025, 0.12, { z: 3.24, rx: X, color: STEEL }, 6), P.box(0.4, 0.05, 0.015, { z: 3.3, rz: 0.3, color: STEEL }),
    P.box(0.28, 0.03, 0.4, { y: 0.35, z: 1.2, color: DARK }),
  ];
  return parts;
}

const at = (parts, x, y, z) => parts.map((g) => g.clone().translate(x, y, z));

// ---------------------------------------------------------------- 10Kh: on a short section of its launch ramp, the trestles under it

export const buildRf10Kh = vehicle(() => {
  const a = 0.1, yb = 1.2, L = 9.2;
  const toW = (y, z) => [yb + y * Math.cos(a) + z * Math.sin(a), -y * Math.sin(a) + z * Math.cos(a)];
  const n = 10, step = L / n;
  const ramp = [
    // the two lattice side girders: chords, posts and diagonals
    ...pair((s) => [P.box(0.08, 0.08, L, { x: s * 0.32, y: -0.04, z: 0, ...B }), P.box(0.08, 0.08, L, { x: s * 0.32, y: -0.56, z: 0, ...B }),
      ...Array.from({ length: n + 1 }, (_, i) => P.box(0.06, 0.52, 0.06, { x: s * 0.32, y: -0.3, z: -L / 2 + i * step, ...B })),
      ...Array.from({ length: n }, (_, i) => beam([s * 0.32, -0.56, -L / 2 + i * step], [s * 0.32, -0.04, -L / 2 + (i + 1) * step], 0.045, B))]).flat(),
    // the slotted piston tube along the top, its saddles on the cross plates; the end caps
    P.cyl(0.12, 0.12, L, { y: 0.08, rx: X, color: STEEL }, 12), P.box(0.03, 0.03, L, { y: 0.2, color: HOLE }),
    ...Array.from({ length: n + 1 }, (_, i) => P.box(0.72, 0.06, 0.12, { y: -0.02, z: -L / 2 + i * step, color: STEEL })),
    P.cyl(0.18, 0.18, 0.3, { y: 0.08, z: -L / 2 - 0.1, rx: X, color: DARK }, 12),
    ...Array.from({ length: n + 1 }, (_, i) => P.box(0.72, 0.04, 0.04, { y: -0.56, z: -L / 2 + i * step, color: STEEL })),
    // the piston's sled under the bomb, its rear saddle
    P.box(0.3, 0.16, 1.2, { y: 0.28, z: 0.6, color: STEEL }), P.box(0.24, 0.2, 0.3, { y: 0.29, z: -1.0, color: STEEL }),
    ...at(fb10(), 0, 0.75, 0.15),
  ];
  const legs = [];
  for (const z of [-4.1, -1.2, 1.8, 4.4]) {
    const [y, zw] = toW(-0.56, z);
    legs.push(...pair((s) => [beam([s * 0.42, 0.04, zw], [s * 0.32, y, zw], 0.1, B), P.box(0.34, 0.05, 0.34, { x: s * 0.44, y: 0.025, z: zw, color: STEEL })]).flat(),
      P.box(0.86, 0.06, 0.06, { y: y * 0.45, z: zw, color: STEEL }), beam([-0.4, 0.1, zw], [0.33, y - 0.05, zw], 0.04, { color: STEEL }));
  }
  return { hull: grime(merge([merge(ramp).rotateX(-a).translate(0, yb, 0), ...legs]), 1.0, 0.2) };
});

// ---------------------------------------------------------------- 14Kh: on its four-wheeled ground trolley, the drawbar out front

export const buildRf14Kh = vehicle(() => {
  const yr = 1.4;
  return { hull: grime(merge([
    ...at(fb10(true), 0, yr, 0),
    // the trolley: the spine, the bolsters, two axles, four wheels; the cradles and straps; the drawbar and its eye
    P.box(0.3, 0.2, 4.6, { y: 0.62, ...B }),
    ...[1.7, -1.7].flatMap((z) => [P.box(0.5, 0.16, 0.3, { y: 0.46, z, ...B }), P.box(1.7, 0.1, 0.1, { y: 0.33, z, color: STEEL }),
      ...pair((s) => wheelS(s * 0.85, 0.3, z, 0.3, 0.18)).flat()]),
    ...[1.25, -1.2].flatMap((z) => [P.box(0.74, 0.3, 0.26, { y: 0.86, z, ...B }), P.torus(0.405, 0.025, { y: yr, z, color: STEEL }, 24)]),
    beam([0, 0.62, 2.25], [0, 0.42, 5.1], 0.1, B), ...pair((s) => beam([s * 0.25, 0.42, 1.75], [0, 0.42, 4.2], 0.07, B)).flat(),
    P.torus(0.08, 0.025, { y: 0.42, z: 5.18, rx: X, color: STEEL }, 10),
    P.box(0.04, 0.3, 0.04, { x: 0.12, y: 0.55, z: 1.95, rx: 0.4, color: STEEL }),                                       // the hand brake
    P.box(0.35, 0.25, 0.4, { x: -0.3, y: 0.62, z: -0.4, color: 0x3c4030 }),                                             // the starter's air bottle box
  ]), 1.0, 0.2) };
});

// ---------------------------------------------------------------- 16Kh: on its towed launch rail, raised at the front on an A-frame

export const buildRf16Kh = vehicle(() => {
  const a = 0.12, R = 6.2, y0 = 1.0, z0 = -2.9;
  const toW = (y, z) => [y0 + y * Math.cos(a) + z * Math.sin(a), z0 - y * Math.sin(a) + z * Math.cos(a)];
  const rail = [
    P.box(0.32, 0.22, R, { y: -0.11, z: R / 2, ...B }), P.box(0.14, 0.06, R, { y: 0.03, z: R / 2, color: STEEL }),
    ...pair((s) => P.box(0.06, 0.3, R, { x: s * 0.2, y: -0.2, z: R / 2, ...B })).flat(),
    P.box(0.24, 0.12, 1.0, { y: 0.12, z: 3.6, color: STEEL }), P.box(0.24, 0.14, 0.3, { y: 0.12, z: 1.5, color: STEEL }),
    ...at(fb16(), 0, 0.54, 3.2),
  ];
  const [yf, zf] = toW(-0.3, R - 0.8);
  return { hull: grime(merge([
    merge(rail).rotateX(-a).translate(0, y0, z0),
    // the trailer: the frame, the axle with its wheels, the front wheels on the turntable, the drawbar; the A-frame to the rail
    ...pair((s) => P.box(0.16, 0.22, 4.4, { x: s * 0.45, y: 0.72, z: -0.8, ...B })).flat(),
    ...[-2.9, -1.6, 0.0, 1.35].map((z) => P.box(1.06, 0.12, 0.12, { y: 0.72, z, color: STEEL })),
    P.box(0.3, 0.3, 0.3, { y: 0.92, z: -2.9, color: STEEL }),
    ...[-1.6, 1.0].flatMap((z) => [P.box(1.7, 0.1, 0.1, { y: 0.35, z, color: STEEL }), ...pair((s) => [...wheelS(s * 0.85, 0.35, z, 0.35, 0.2),
      P.box(0.12, 0.3, 0.4, { x: s * 0.45, y: 0.5, z, color: DARK })]).flat()]),
    P.cyl(0.4, 0.4, 0.08, { y: 0.58, z: 1.0, color: DARK }, 14),
    ...pair((s) => beam([s * 0.45, 0.8, 1.3], [s * 0.12, yf, zf], 0.09, B)).flat(), P.box(0.4, 0.08, 0.08, { y: yf - 0.05, z: zf, color: STEEL }),
    beam([0, 0.5, 1.2], [0, 0.42, 4.6], 0.1, B), P.torus(0.08, 0.025, { y: 0.42, z: 4.68, rx: X, color: STEEL }, 10),
    ...pair((s) => [P.box(0.08, 0.7, 0.08, { x: s * 0.45, y: 0.35, z: -2.75, color: STEEL }), P.box(0.24, 0.04, 0.24, { x: s * 0.45, y: 0.02, z: -2.75, color: STEEL })]).flat(),
  ]), 1.0, 0.2) };
});

// ================================================================ ballistic rockets: the body, the fins (tail at z = 0, axis at y = 0)

/** A ballistic rocket len long, r in radius: shape [[share of len, share of r] …] tail to nose; fins: tip radius, root chord;
 * x: the fins in an X (lying on a trailer) else a +; sep: the separating warhead's joint at that share; ducts: cable ducts. */
function rocketBody({ len, r, shape, finR, root = 2.5, x = true, sep = 0, ducts = 1 }) {
  const secs = shape.map(([k, w]) => [k * len, 0, Math.max(0.03, w * r), Math.max(0.03, w * r), 2]).reverse();
  const finGeo = fin([[r * 0.5, root * 0.56, root * 0.5, 0.06], [r + 0.25, root * 0.4, root * 0.36, 0.05], [finR, root * 0.16, root * 0.15, 0.035]], B);
  const rot = x ? Math.PI / 4 : 0;
  return [
    body(secs, B, 18),
    ...[0, 1, 2, 3].map((k) => finGeo.clone().rotateZ(rot + (k * Math.PI) / 2)),
    ...[0, 1, 2, 3].map((k) => P.box(0.05, 0.22, 0.3, { y: r * 0.5, z: 0.05, color: STEEL }).rotateZ(rot + (k * Math.PI) / 2)),   // the jet vanes' rudders
    P.cyl(r * 0.46, r * 0.52, 0.12, { z: 0.0, rx: X, color: HOLE }, 14),
    ...(sep ? [P.torus(r * 0.97, 0.035, { z: sep * len, color: STEEL }, 24)] : []),
    ...Array.from({ length: ducts }, (_, i) => { const a = Math.PI / 4 + i * Math.PI; return P.box(0.12, 0.1, len * 0.5, { y: r * 0.99, z: len * 0.42, color: DARK }).rotateZ(a); }),
    ...[0.3, 0.55].map((k) => P.box(0.3, 0.03, 0.4, { y: r * 0.99, z: len * k, color: DARK }).rotateZ(-Math.PI / 4)),   // the access hatches
  ];
}

const R1 = { len: 14.6, r: 0.825, finR: 1.78, shape: [[0, 0.6], [0.12, 0.82], [0.27, 1], [0.62, 1], [0.72, 0.9], [0.86, 0.55], [0.97, 0.16], [1, 0.03]] };
const R2 = { len: 17.7, r: 0.825, finR: 1.7, sep: 0.715, ducts: 2, shape: [[0, 0.6], [0.1, 0.84], [0.22, 1], [0.7, 1], [0.715, 0.96], [0.79, 0.86], [0.9, 0.5], [0.98, 0.13], [1, 0.03]] };
const R3 = { len: 19.0, r: 1.1, finR: 1.95, root: 2.2, sep: 0.74, ducts: 2, shape: [[0, 0.78], [0.07, 1], [0.72, 1], [0.74, 0.97], [0.86, 0.66], [0.96, 0.22], [1, 0.04]] };

/** The erector trailer: two deep side beams, the rocket in its cradles and clamp bands, the hinge at the back, a tandem axle at
 * the back and a turntable axle in front, the drawbar; the hydraulic ram lies along the frame. */
function erector(rk, { z0, z1, hw, rearAxles, frontAxle, draw, wr = 0.5, cradles }) {
  const fy = 1.05, yr = fy + 0.2 + rk.r, zt = z0 - 2.9, ox = hw + 0.45;
  const cross = []; for (let z = z0 + 0.2; z < z1; z += 1.6) cross.push(z);
  const axle = (z) => [P.box(ox * 2, 0.14, 0.14, { y: wr, z, color: STEEL }), ...pair((s) => [...wheelS(s * ox, wr, z, wr, 0.36),
    P.box(0.26, fy - 0.32 - wr + 0.1, 0.6, { x: s * hw, y: (fy - 0.32 + wr) / 2, z, color: DARK }),
    P.box(0.36, wr * 2 + 0.1 - (fy - 0.2), 0.3, { x: s * (hw + 0.24), y: (wr * 2 + 0.08 + fy - 0.2) / 2, z, color: STEEL }), P.box(0.44, 0.04, 1.2, { x: s * ox, y: wr * 2 + 0.08, z, ...B })]).flat()];
  return vehicle(() => ({ hull: grime(merge([
    ...at(rocketBody(rk), 0, yr, zt),
    ...pair((s) => P.box(0.22, 0.32, z1 - z0, { x: s * hw, y: fy - 0.16, z: (z0 + z1) / 2, ...B })).flat(),
    ...cross.map((z) => P.box(hw * 2 + 0.2, 0.14, 0.14, { y: fy - 0.1, z, color: STEEL })),
    // the erector boom on the frame: its chords and lattice
    ...pair((s) => [P.box(0.14, 0.14, z1 - z0 - 0.6, { x: s * (hw - 0.12), y: fy + 0.07, z: (z0 + z1) / 2 - 0.3, ...B }),
      ...cross.slice(0, -1).map((z) => beam([s * (hw - 0.12), fy + 0.07, z], [-s * (hw - 0.12), fy + 0.07, z + 1.6], 0.06, { color: STEEL }))]).flat(),
    // the cradles and their clamp bands
    ...cradles.flatMap((z) => [P.box(hw * 2 + 0.3, 0.22, 0.36, { y: fy + 0.11, z, ...B }),
      ...pair((s) => P.box(0.26, rk.r * 0.8, 0.36, { x: s * rk.r * 0.7, y: fy + 0.22 + rk.r * 0.4, z, ...B })).flat(),
      P.torus(rk.r + 0.03, 0.035, { y: yr, z, color: STEEL }, 28)]),
    // the hinge at the back, its pin; the jacks let down
    ...pair((s) => [P.box(0.3, 0.6, 0.5, { x: s * hw, y: fy + 0.05, z: z0 + 0.25, ...B }), P.box(0.12, fy - 0.3, 0.12, { x: s * (hw + 0.2), y: (fy - 0.3) / 2 + 0.03, z: z0 + 0.2, color: STEEL }),
      P.box(0.3, 0.05, 0.3, { x: s * (hw + 0.2), y: 0.025, z: z0 + 0.2, color: STEEL }), P.box(0.2, 0.1, 0.12, { x: s * (hw + 0.12), y: fy - 0.25, z: z0 + 0.2, color: STEEL })]).flat(),
    P.cyl(0.08, 0.08, hw * 2 + 0.5, { y: fy + 0.15, z: z0 + 0.25, rz: X, color: STEEL }, 8),
    // the erecting ram lying along the frame, its pump and the hand crank
    beam([0, fy - 0.08, z1 - 0.4], [0, fy + 0.02, z1 - 4.0], 0.2, { color: STEEL }), P.box(0.5, 0.4, 0.5, { x: hw + 0.35, y: fy - 0.1, z: z1 - 0.7, color: 0x3c4030 }),
    P.box(0.3, 0.06, 0.06, { x: hw + 0.3, y: fy - 0.1, z: z1 - 0.7, color: STEEL }),
    ...rearAxles.flatMap(axle),
    // the front: the turntable, its axle, the drawbar's A-frame and its eye
    ...axle(frontAxle), P.cyl(0.6, 0.6, 0.12, { y: fy - 0.36, z: frontAxle, color: DARK }, 16),
    ...pair((s) => beam([s * hw * 0.8, wr + 0.05, frontAxle + 0.1], [0, 0.6, draw - 0.25], 0.1, B)).flat(), P.torus(0.1, 0.03, { y: 0.6, z: draw - 0.1, rx: X, color: STEEL }, 10),
    P.box(0.6, 0.4, 0.8, { x: -(hw + 0.4), y: fy - 0.25, z: (z0 + z1) / 2, color: 0x3c4030 }),                         // the tool locker
  ]), 1.0, 0.25) }));
}

export const buildRfR1 = erector(R1, { z0: -4.4, z1: 6.2, hw: 0.55, rearAxles: [-3.4, -2.4], frontAxle: 5.0, draw: 7.7, cradles: [-3.2, -0.8, 1.6] });
export const buildRfR2 = erector(R2, { z0: -5.95, z1: 7.4, hw: 0.55, rearAxles: [-4.8, -3.8], frontAxle: 6.2, draw: 9.15, cradles: [-4.4, -0.6, 3.2] });
export const buildRfR3 = erector(R3, { z0: -6.6, z1: 7.8, hw: 0.75, rearAxles: [-5.6, -4.6, -3.6], frontAxle: 6.6, draw: 10.5, wr: 0.55, cradles: [-5.0, -0.5, 3.9] });

// ================================================================ in flight: the bare airframes

export const buildRfFlyingBombFlight = vehicle(() => ({ hull: merge(fb10()) }));
export const buildRfRocketFlight = vehicle(() => ({ hull: merge(at(rocketBody({ ...R1, x: false }), 0, 0, -R1.len / 2)) }));
