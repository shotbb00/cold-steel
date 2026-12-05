// State of War: 1942's Pan-Asian (Imperial Japanese Army and Navy) armour at full detail, each from its real
// dimensions and shapes (z forward, y up, +x the right side, the ground at y = 0): riveted plate hulls and turrets,
// the Hara bell-crank suspension (road wheels paired on bell cranks pressing long horizontal coil springs in tubes
// on the hull sides), tracks laid as a belt round the real wheel layout, and the fittings that make each one read
// as itself. No national markings.
import * as THREE from 'three';
import { P, part, merge, pair, grime } from '../units/geometry.js';
import { stationHull, sideProfile, roadWheelGeometry, meshAdder } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { vehicle, wheeled } from './support.js';
import {
  STEEL, DARK, GLASS, WOOD, C, trackBelt, sprocket, hatch, hatchSq, periscope, headlight, shackle, tools,
  spareLinks, grille, exhaust, heavyMG, rail, roll, aerial, jerrycan, eyes,
} from './sow42Detail.js';

const BODY = 0x6a6a4a;
const CANVAS = 0x5c5a44;
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const B = (o = {}) => ({ color: BODY, ...C, ...o });
/** A plate box in the body paint. */
const plate = (w, h, d, o = {}) => P.box(w, h, d, B(o));
/** A hull or superstructure from stations [z, [[x, y], …]] (the +x half, bottom centre to top centre). */
const hullOf = (stations) => stationHull(stations, B());
/** A body from levels [[y, [[x, z], …]], …]: plan outlines from the rear centre round the +x side to the front
 * centre, flat roof and floor (turrets, cupolas, casemates). */
const planBody = (levels, o = {}) => stationHull(levels, B(o), 'y');
/** A turret's plan: an oval w across and l long round (0, cz), cut flat at the front (ff) and back (fr). */
const oval = (w, l, n = 14, cz = 0, ff = 9, fr = 9) => Array.from({ length: n }, (_, k) => {
  const t = Math.PI * (1 - k / (n - 1));
  return [k === 0 || k === n - 1 ? 0 : Math.sin(t) * w, cz + Math.max(-fr, Math.min(ff, Math.cos(t) * l))];
});
/** A cylinder of radius r from (x, y, z) running len along heading t (0: forward, +: to the right) and pitch e. */
const tube = (r, len, x, y, z, t = 0, color = STEEL, e = 0, r2 = r, n = 8) => {
  const g = new THREE.CylinderGeometry(r2, r, len, n);
  g.rotateX(Math.PI / 2); g.rotateX(-e); g.rotateY(t);
  const c = Math.cos(e);
  return part(g, { x: x + Math.sin(t) * c * len / 2, y: y + Math.sin(e) * len / 2, z: z + Math.cos(t) * c * len / 2, color, ...(color === BODY ? C : {}) });
};
/** A bar between two points (side view: along z and y at x). */
const strut = (x, a, b, w = 0.06, h = 0.08, color = DARK) => {
  const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy);
  return P.box(w, h, L + h * 0.5, { x, y: (a[1] + b[1]) / 2, z: (a[0] + b[0]) / 2, rx: -Math.atan2(dy, dz), color, ...(color === BODY ? C : {}) });
};
/** A row of n rivet heads from a to b ([x, y, z]), half sunk in the plate. */
const rivets = (a, b, n, r = 0.022) => Array.from({ length: n }, (_, k) => {
  const t = n === 1 ? 0.5 : k / (n - 1);
  return P.sphere(r, B({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t }), 6, 4);
});
const rivetsLR = (a, b, n, r) => pair((s) => rivets([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], n, r)).flat();
/** Rivets round a turret's plan outline (oval) at height y, every other point. */
const ringRivets = (w, l, y, n, cz = 0, ff = 9, fr = 9, x0 = 0) => Array.from({ length: n }, (_, k) => {
  const t = (k / n) * Math.PI * 2;
  return P.sphere(0.022, B({ x: x0 + Math.sin(t) * w, y, z: cz + Math.max(-fr, Math.min(ff, Math.cos(t) * l)) }), 6, 4);
}).filter((_, k, a) => true);
/** A light MG (Type 97) jutting from a ball at (x, y, z) along heading t. */
const mg = (x, y, z, t = 0, len = 0.5) => [P.sphere(0.09, B({ x, y, z }), 10, 6), tube(0.022, len, x, y, z, t), tube(0.035, 0.18, x, y, z, t, DARK)];
/** Vision slits round a cupola of radius r at height y. */
const slits = (x, y, z, r, n = 6) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2;
  return P.box(0.1, 0.03, 0.03, { x: x + Math.sin(a) * r, y, z: z + Math.cos(a) * r, ry: a, color: GLASS }); });
/** A low cylindrical commander's cupola (flat top, vision slits, its hatch). */
const cupola = (x, y, z, r = 0.22, h = 0.2) => [
  planBody([[y - 0.02, oval(r, r, 12, z)], [y + h, oval(r * 0.94, r * 0.94, 12, z)]]).translate(x, 0, 0),
  ...slits(x, y + h * 0.6, z, r * 0.98), ...hatch(x, y + h, z, r * 0.75),
];
/** The hand-rail aerial (a hoop round the turret on posts, open at the front) of radius r at height y. */
const hoop = (r, y, posts, z0 = 0, gap = 1.0, post = 0.2) => {
  const g = new THREE.TorusGeometry(r, 0.014, 5, 30, Math.PI * 2 - gap);
  g.rotateX(Math.PI / 2); g.rotateY(Math.PI * 1.5 - gap / 2);
  return [part(g, { y, z: z0, color: STEEL }), ...posts.map((a) => P.box(0.025, post, 0.025, { x: Math.sin(a) * r, y: y - post / 2, z: z0 + Math.cos(a) * r, color: STEEL })),
    ...posts.map((a) => P.box(0.025, 0.025, 0.12, { x: Math.sin(a) * (r - 0.05), y: y - post, z: z0 + Math.cos(a) * (r - 0.05), ry: a, color: STEEL }))];
};
/** A muffler (silencer) lying along z with its guard straps and tail pipe. */
const muffler = (x, y, z, len, r = 0.11) => [tube(r, len, x, y, z - len / 2, 0, STEEL, 0, r, 12), ...[-0.3, 0, 0.3].map((k) => P.box(r * 2.3, 0.025, 0.04, { x, y: y + r * 0.4, z: z + k * len, color: DARK })),
  tube(0.04, 0.25, x, y - r * 0.3, z - len / 2, Math.PI, STEEL)];

/**
 * The running gear on both sides: road wheels (instanced, they turn) on Hara bell cranks; bogies pair two wheels,
 * each bogie's crank (or a single wheel's arm) rises to `tubeY`, where the horizontal coil spring tubes `tubes`
 * [[z1, z2], …] join them along the hull side. drive / idler {z, y, r}, return rollers at rollerY. hw: the lower
 * hull's half width (the cranks and tubes sit between it and the wheels).
 */
function hara({ tx, ww, wr, hw, bogies = [], singles = [], tubes = [], tubeY, tubeR = 0.065, drive, idler, rollers = [], rollerY, rollerR = 0.08, pitch = 0.15, teeth = 12, wheelsExtra = [] }) {
  const wy = wr + 0.05;
  const wheels = [...bogies.flatMap((b) => [b.a, b.b]), ...singles.map((q) => q.z), ...wheelsExtra].sort((a, b) => b - a);
  const [front, rear] = drive.z > idler.z ? [drive, idler] : [idler, drive];
  const belt = [{ z: rear.z, y: rear.y, r: rear.r }, ...wheels.slice().reverse().map((z) => ({ z, y: wy, r: wr + 0.03 })), { z: front.z, y: front.y, r: front.r },
    ...rollers.map((z) => ({ z, y: rollerY, r: rollerR + 0.03 }))];
  const xb = tx - ww / 2 - 0.045;                                  // the plane of the bogies and cranks
  const xt = tx - ww / 2 + 0.02;                                   // the spring tubes: over the wheels' inner edge, in sight under the top run
  const parts = pair((s) => [
    ...trackBelt(s * tx, belt, { width: ww, pitch }),
    ...sprocket(s * tx, drive.y, drive.z, drive.r, ww, teeth), ...sprocket(s * tx, idler.y, idler.z, idler.r * 0.92, ww * 0.9),
    tube(drive.r * 0.42, tx - hw + 0.05, s * (hw - 0.05), drive.y, drive.z, s * Math.PI / 2, DARK, 0, drive.r * 0.42, 10),   // the final drive
    strut(s * xb, [idler.z, idler.y], [idler.z + Math.sign(-idler.z) * 0.3, idler.y + 0.12], 0.08, 0.1),                  // the idler's crank
    P.box(xb - hw + 0.06, 0.12, 0.12, { x: s * (hw + xb) / 2, y: idler.y + 0.12, z: idler.z + Math.sign(-idler.z) * 0.3, color: DARK }),
    P.cyl(0.05, 0.05, tx - xb + 0.04, { x: s * (xb + tx) / 2, y: idler.y, z: idler.z, rz: Math.PI / 2, color: STEEL }, 8),
    // the bogies: a beam between the two wheels' stub axles, the bell crank up to the spring line
    ...bogies.flatMap((b) => { const c = (b.a + b.b) / 2, top = b.top ?? c; return [
      P.box(0.07, 0.11, Math.abs(b.a - b.b) + 0.12, { x: s * xb, y: wy, z: c, color: DARK }),
      ...[b.a, b.b].map((z) => P.cyl(0.045, 0.045, ww / 2 + 0.06, { x: s * (xb + ww / 4), y: wy, z, rz: Math.PI / 2, color: STEEL }, 8)),
      strut(s * xb, [c, wy], [top, tubeY], 0.07, 0.12),
      P.cyl(0.07, 0.07, xb - hw + 0.08, { x: s * (hw + xb) / 2, y: (wy + tubeY) / 2, z: (c + top) / 2, rz: Math.PI / 2, color: DARK }, 10), // the crank's pivot
    ]; }),
    ...singles.flatMap((q) => [strut(s * xb, [q.z, wy], [q.top, tubeY], 0.07, 0.1),
      P.cyl(0.045, 0.045, ww / 2 + 0.06, { x: s * (xb + ww / 4), y: wy, z: q.z, rz: Math.PI / 2, color: STEEL }, 8),
      P.cyl(0.06, 0.06, xb - hw + 0.08, { x: s * (hw + xb) / 2, y: (wy + tubeY) / 2, z: (q.z + q.top) / 2, rz: Math.PI / 2, color: DARK }, 10)]),
    // the long coil spring tubes on the hull side, their end caps and clamps
    ...tubes.flatMap(([z1, z2]) => [P.cyl(tubeR, tubeR, Math.abs(z1 - z2), B({ x: s * xt, y: tubeY, z: (z1 + z2) / 2, rx: Math.PI / 2 }), 12),
      ...[z1, z2].map((z) => P.cyl(tubeR + 0.018, tubeR + 0.018, 0.06, { x: s * xt, y: tubeY, z: z + Math.sign((z1 + z2) / 2 - z) * 0.03, rx: Math.PI / 2, color: DARK }, 12)),
      ...[0.33, 0.67].map((k) => P.box(xt - hw + 0.05, 0.05, 0.05, { x: s * (hw + xt) / 2, y: tubeY + tubeR * 0.7, z: z1 + (z2 - z1) * k, color: DARK }))]),
    // the return rollers on their brackets
    ...rollers.flatMap((z) => [P.cyl(rollerR, rollerR, ww * 0.55, { x: s * tx, y: rollerY, z, rz: Math.PI / 2, color: DARK }, 12),
      P.cyl(0.035, 0.035, tx - hw + 0.05, { x: s * (hw + tx) / 2, y: rollerY, z, rz: Math.PI / 2, color: STEEL }, 8)]),
  ]).flat();
  return {
    parts,
    gear: { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr },
    wheel: roadWheelGeometry(wr, ww * 0.8, DARK, 0, 0.16),
  };
}
const lowerHull = (z0, z1, hw, belly, top, nose = []) => hullOf([[z0, [[0, belly + 0.08], [hw, belly + 0.08], [hw, top], [0, top]]], [z0 + 0.15, [[0, belly], [hw, belly], [hw, top], [0, top]]],
  [z1, [[0, belly], [hw, belly], [hw, top], [0, top]]], ...nose.map(([z, b, t, w = hw]) => [z, [[0, b], [w, b], [w, t], [0, t]]])]);
/** An upper hull station: from the floor out to w, up to top with a chamfered edge. */
const up = (z, top, w, floor, ch = 0.04) => [z, [[0, floor], [w, floor], [w, top - ch], [w - ch, top], [0, top]]];
/** Mudguards over the track ends (front: s +1 sloping down forward). */
const guard = (tx, ww, y, z0, z1, drop = 0.15) => pair((s) => [P.box(ww + 0.06, 0.03, Math.abs(z1 - z0), B({ x: s * tx, y, z: (z0 + z1) / 2 })),
  P.box(ww + 0.06, 0.03, 0.3, B({ x: s * tx, y: y - drop / 2, z: z1 + Math.sign(z1 - z0) * 0.13, rx: Math.sign(z1 - z0) * Math.atan2(drop, 0.3) }))]).flat();
/** A visor (driver's vision flap) on an upright front plate facing +z. */
const visor = (x, y, z, w = 0.32) => [P.box(w, 0.16, 0.06, B({ x, y, z: z + 0.03 })), P.box(w * 0.7, 0.025, 0.02, { x, y: y - 0.02, z: z + 0.065, color: GLASS })];
/** A gun barrel along +z from z0: length L, radius r at the breech end tapering to r2, a muzzle ring. */
const barrel = (L, r, r2 = r * 0.85, z0 = 0, y = 0, x = 0, ring = true) => [P.cyl(r2, r, L, B({ x, y, z: z0 + L / 2, rx: Math.PI / 2 }), 12),
  ...(ring ? [P.cyl(r2 * 1.25, r2 * 1.25, 0.08, B({ x, y, z: z0 + L - 0.04, rx: Math.PI / 2 }), 12)] : [])];

// ---------------------------------------------------------------- Type 95 Ha-Go (37 mm, 4 wheels on 2 bell-crank bogies)

export const buildSlHaGo = (mats) => rig(once('hago', () => {
  const tx = 0.9, ww = 0.25, hw = 0.675, fl = 1.02, roof = 1.53;
  const g = hara({ tx, ww, wr: 0.25, hw, bogies: [{ a: 1.15, b: 0.55, top: 0.75 }, { a: -0.45, b: -1.05, top: -0.65 }], tubes: [[0.75, -0.65]], tubeY: 0.625, tubeR: 0.06,
    drive: { z: 1.8, y: 0.62, r: 0.26 }, idler: { z: -1.9, y: 0.46, r: 0.24 }, rollers: [0.55, -0.6], rollerY: 0.88, rollerR: 0.07, pitch: 0.13 });
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      lowerHull(-2.12, 1.62, hw, 0.36, fl, [[2.05, 0.5, fl], [2.22, 0.66, 0.9, hw * 0.92]]),
      // the superstructure out over the tracks: the fighting compartment, its wedge front (hull MG left, driver right),
      // the lower engine deck behind and the sloped rear plate
      hullOf([up(-2.15, 1.12, 0.98, fl), up(-1.95, 1.3, 1.02, fl), up(-0.42, 1.3, 1.02, fl), up(-0.4, roof, 1.02, fl), up(1.15, roof, 1.02, fl), up(1.6, roof - 0.04, 0.72, fl), up(1.62, fl + 0.02, 0.72, fl - 0.01, 0.005)]),
      P.box(0.45, 0.42, 0.42, B({ x: -0.35, y: 1.22, z: 1.7 })), P.box(0.45, 0.05, 0.42, B({ x: -0.35, y: 1.44, z: 1.7 })),  // the hull MG's bay
      ...mg(-0.35, 1.25, 1.92), ...visor(0.32, 1.3, 1.61),
      ...pair((s) => P.box(0.04, 0.53, 0.04, { x: s * 0.72, y: 1.235, z: 1.6, color: BODY, ...C })).flat(),
      ...guard(tx, ww, fl, 1.62, 2.05),
      ...headlight(0.55, 1.08, 1.85),
      ...pair((s) => shackle(s * 0.45, 0.6, 2.22)).flat(),
      // the rivet lines of the plates
      ...rivetsLR([1.02, roof - 0.07, -0.38], [1.02, roof - 0.07, 1.12], 9), ...rivetsLR([1.02, fl + 0.06, -2.0], [1.02, fl + 0.06, 1.15], 14),
      ...rivetsLR([1.02, 1.26, -1.9], [1.02, 1.26, -0.45], 6), ...rivetsLR([1.02, fl + 0.06, -0.41], [1.02, roof - 0.07, -0.41], 4),
      ...rivets([-0.12, 1.08, 1.92], [-0.12, 1.42, 1.92], 4), ...rivets([0.1, fl + 0.06, 1.62], [0.65, fl + 0.06, 1.62], 4),
      // the engine deck: the louvred intake, the hatch, the big silencer along the right, tools on the left
      ...grille(0, 1.3, -1.25, 1.1, 0.9, 7), P.box(0.6, 0.04, 0.45, { x: -0.3, y: 1.32, z: -0.65, color: DARK }),
      ...muffler(0.82, 1.43, -1.2, 1.2, 0.12), P.box(0.06, 0.13, 0.06, { x: 0.82, y: 1.33, z: -0.75, color: DARK }), P.box(0.06, 0.13, 0.06, { x: 0.82, y: 1.33, z: -1.65, color: DARK }),
      ...tools(-0.92, 1.3, -1.3, ['shovel', 'bar']),
      ...hatchSq(0.4, roof, 1.0, 0.42, 0.4), ...hatchSq(-0.5, roof, 1.15, 0.36, 0.34),
      P.box(1.6, 0.4, 0.05, B({ y: 0.92, z: -2.16 })), ...pair((s) => shackle(s * 0.5, 0.6, -2.18, -1)).flat(),
      ...roll(0, 1.3, -1.9, 1.1, 0.11),
    ]), 1.2, 0.3),
    turret: grime(merge([
      // the riveted round turret, flat-fronted, the commander's cupola on top, the rear MG at five o'clock
      planBody([[0, oval(0.56, 0.6, 16, 0, 0.5)], [0.4, oval(0.54, 0.58, 16, 0, 0.48)], [0.48, oval(0.47, 0.51, 16, 0, 0.42)]]),
      ...cupola(0.08, 0.48, -0.08, 0.2, 0.16),
      ...ringRivets(0.565, 0.605, 0.05, 18, 0, 0.5), ...ringRivets(0.545, 0.585, 0.36, 18, 0, 0.48),
      ...mg(Math.sin(2.4) * 0.55, 0.24, Math.cos(2.4) * 0.59, 2.4, 0.45),
      P.box(0.5, 0.38, 0.08, B({ y: 0.24, z: 0.5 })),                                                        // the gun's front plate
    ]), 0.9, 0, 0.3),
    gun: merge([
      P.box(0.3, 0.26, 0.12, B({ z: 0.06 })),                                                                  // the mantlet
      P.cyl(0.06, 0.065, 0.35, B({ z: 0.28, rx: Math.PI / 2 }), 10),                                           // the recoil sleeve
      ...barrel(1.2, 0.032, 0.027, 0.3),                                                                       // the 37 mm Type 98
      P.cyl(0.02, 0.02, 0.2, { x: 0.12, y: -0.03, z: 0.2, rx: Math.PI / 2, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [-0.2, 1.5, 0.5], gunAt: [0, 0.26, 0.54], muzzle: 1.5 });

// ---------------------------------------------------------------- Type 97 Chi-Ha (57 mm, the hoop aerial, turret right)

/** The Chi-Ha's running gear (Chi-Ha, Ho-Ni I, Ho-Ro): six wheels, the centre four on two bogies, two spring tubes. */
const chiHaGear = (rollers = [1.55, 0.55, -0.5, -1.5]) => hara({ tx: 1.0, ww: 0.33, wr: 0.27, hw: 0.735,
  bogies: [{ a: 1.0, b: 0.42, top: 0.2 }, { a: -0.38, b: -0.96, top: -0.1 }], singles: [{ z: 1.68, top: 1.35 }, { z: -1.62, top: -1.3 }],
  tubes: [[1.35, 0.2], [-0.1, -1.3]], tubeY: 0.665, tubeR: 0.062, drive: { z: 2.4, y: 0.72, r: 0.3 }, idler: { z: -2.32, y: 0.52, r: 0.28 },
  rollers, rollerY: 0.93, rollerR: 0.075, pitch: 0.15 });
const CH = { fl: 1.1, w: 1.15, hw: 0.735 };
/** The Chi-Ha hull: lower hull and glacis, the superstructure with the fighting compartment `roof` high to `back`. */
const chiHaHull = (roof = 1.62, back = -0.3) => [
  lowerHull(-2.66, 2.0, CH.hw, 0.42, CH.fl, [[2.86, 0.62, 0.76, CH.hw * 0.95]]),
  hullOf([up(-2.66, 1.2, 0.95, CH.fl), up(-2.4, 1.47, 0.95, CH.fl), up(back - 0.05, 1.5, 0.95, CH.fl), up(back, roof, CH.w, CH.fl), up(1.86, roof, CH.w, CH.fl), up(1.9, CH.fl + 0.02, CH.w, CH.fl - 0.01, 0.005)]),
  ...guard(1.0, 0.33, CH.fl + 0.01, 1.9, 2.55), ...pair((s) => P.box(0.24, 0.03, 2.4, B({ x: s * 1.04, y: CH.fl, z: -1.5 }))).flat(),       // the side shelves by the engine
  ...rivetsLR([CH.w, roof - 0.07, back + 0.05], [CH.w, roof - 0.07, 1.82], 12), ...rivetsLR([CH.w, CH.fl + 0.06, back + 0.05], [CH.w, CH.fl + 0.06, 1.82], 12),
  ...rivetsLR([0.95, 1.43, -2.35], [0.95, 1.43, back - 0.1], 10), ...rivetsLR([CH.w, CH.fl + 0.06, back + 0.02], [CH.w, roof - 0.07, back + 0.02], 4),
  ...rivets([-1.08, roof - 0.07, 1.91], [1.08, roof - 0.07, 1.91], 12),
  ...pair((s) => shackle(s * 0.5, 0.66, 2.84)).flat(), ...pair((s) => shackle(s * 0.5, 0.62, -2.68, -1)).flat(),
  P.box(1.7, 0.4, 0.05, B({ y: 0.98, z: -2.67 })),
];

export const buildSlChiHa = (mats) => rig(once('chiha', () => {
  const g = chiHaGear(), roof = 1.62;
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...chiHaHull(roof),
      // the front plate: the hull MG (left), the driver's visor in its raised plate (right), the headlight
      ...mg(-0.45, 1.36, 1.9), P.box(0.5, 0.42, 0.1, B({ x: 0.38, y: 1.36, z: 1.93 })), ...visor(0.38, 1.38, 1.98, 0.3),
      ...headlight(-0.85, 1.1, 2.1),
      ...hatchSq(0.42, roof, 1.45, 0.45, 0.45), ...periscope(-0.42, roof, 1.6),
      // the engine deck: the louvred intakes and hatch, the two silencers on the side shelves, tools
      ...grille(0, 1.5, -1.3, 1.2, 1.1, 8), P.box(0.8, 0.04, 0.5, { y: 1.52, z: -0.55, color: DARK }),
      ...pair((s) => muffler(s * 1.04, 1.25, -1.45, 1.35, 0.12)).flat(),
      ...pair((s) => [-0.95, -1.95].map((z) => P.box(0.08, 0.1, 0.08, { x: s * 1.04, y: 1.15, z, color: DARK }))).flat(),
      ...tools(-0.6, 1.5, -2.1, ['shovel', 'axe']), ...roll(0.2, 1.5, -2.25, 1.1, 0.11),
      ...aerial(-0.9, roof, 0.4, 0.5),
    ]), 1.25, 0.3),
    turret: grime(merge([
      // the small riveted turret (57 mm short gun), the commander's cupola, the hoop aerial, the rear MG
      planBody([[0, oval(0.6, 0.62, 16, 0, 0.52)], [0.44, oval(0.57, 0.59, 16, 0, 0.5)], [0.54, oval(0.48, 0.5, 16, 0, 0.42)]]),
      ...cupola(-0.05, 0.54, -0.1, 0.24, 0.2),
      ...ringRivets(0.605, 0.625, 0.05, 18, 0, 0.52), ...ringRivets(0.575, 0.595, 0.4, 18, 0, 0.5),
      ...hoop(0.74, 0.5, [0.75, 1.6, 2.5, -2.5, -1.6, -0.75], 0, 1.1, 0.24),
      ...mg(Math.sin(2.4) * 0.59, 0.26, Math.cos(2.4) * 0.61, 2.4, 0.45),
      P.box(0.62, 0.44, 0.06, B({ y: 0.25, z: 0.52 })),
    ]), 0.9, 0, 0.3),
    gun: merge([
      P.cyl(0.17, 0.17, 0.44, B({ z: 0.05, rz: Math.PI / 2 }), 14),                                           // the drum mantlet
      P.cyl(0.07, 0.075, 0.22, B({ z: 0.22, rx: Math.PI / 2 }), 12),
      ...barrel(0.85, 0.05, 0.046, 0.3),                                                                     // the 57 mm Type 97
      P.cyl(0.022, 0.022, 0.2, { x: 0.15, y: -0.05, z: 0.22, rx: Math.PI / 2, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0.25, 1.62, 0.5], gunAt: [0, 0.26, 0.58], muzzle: 1.2 });

// ---------------------------------------------------------------- Type 94 tankette (TK): 4 wheels, the raised idler, MG turret aft

export const buildSlType94 = (mats) => rig(once('type94', () => {
  const tx = 0.7, ww = 0.18, hw = 0.5, fl = 0.86, roof = 1.18;
  const g = hara({ tx, ww, wr: 0.2, hw, bogies: [{ a: 0.72, b: 0.3, top: 0.42 }, { a: -0.28, b: -0.7, top: -0.4 }], tubes: [[0.42, -0.4]], tubeY: 0.51, tubeR: 0.05,
    drive: { z: 1.18, y: 0.5, r: 0.21 }, idler: { z: -1.22, y: 0.58, r: 0.19 }, rollers: [0.5, -0.45], rollerY: 0.72, rollerR: 0.06, pitch: 0.12, teeth: 10 });
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      lowerHull(-1.45, 1.1, hw, 0.36, fl, [[1.45, 0.5, 0.8, hw * 0.9]]),
      // the hull: the rounded transmission nose, the engine (right) and driver (left) side by side, the fighting
      // compartment and turret aft, the sloped tail
      hullOf([up(-1.5, 0.98, 0.72, fl), up(-1.3, roof, 0.8, fl), up(0.45, roof, 0.8, fl), up(0.95, 1.06, 0.78, fl), up(1.3, 0.95, 0.6, fl - 0.02), up(1.45, 0.88, 0.45, fl - 0.04)]),
      P.box(0.5, 0.26, 0.6, B({ x: -0.26, y: 1.25, z: 0.55 })), P.box(0.5, 0.2, 0.25, B({ x: -0.26, y: 1.18, z: 0.92, rx: 0.5 })),   // the driver's raised cab
      ...visor(-0.26, 1.27, 0.85, 0.26), ...hatchSq(-0.26, 1.38, 0.5, 0.36, 0.36),
      ...grille(0.3, 1.1, 0.7, 0.4, 0.5, 5), P.box(0.4, 0.04, 0.35, { x: 0.3, y: 1.17, z: 0.2, color: DARK }),
      ...headlight(0.45, 1.0, 1.25, false), ...pair((s) => shackle(s * 0.35, 0.55, 1.45)).flat(),
      ...guard(tx, ww, fl + 0.01, 1.0, 1.3, 0.12), ...guard(tx, ww, fl + 0.01, -1.3, -1.45, 0.1),
      ...rivetsLR([0.8, roof - 0.06, -1.25], [0.8, roof - 0.06, 0.4], 8), ...rivetsLR([0.8, fl + 0.05, -1.25], [0.8, fl + 0.05, 0.8], 9),
      ...rivets([-0.5, 1.36, 0.85], [-0.02, 1.36, 0.85], 4),
      ...muffler(-0.68, 1.29, -0.55, 0.8, 0.09), ...pair((s) => P.box(0.05, 0.1, 0.05, { x: -0.68, y: 1.21, z: -0.55 + s * 0.3, color: DARK })).flat(),
      ...tools(0.5, roof, -0.9, ['shovel']),
      P.box(1.2, 0.3, 0.04, B({ y: 0.82, z: -1.5 })),
    ]), 1.0, 0.25),
    turret: grime(merge([
      // the small riveted MG turret, its cupola hump
      planBody([[0, oval(0.43, 0.43, 14, 0, 0.38)], [0.32, oval(0.4, 0.4, 14, 0, 0.35)], [0.38, oval(0.34, 0.34, 14, 0, 0.3)]]),
      ...cupola(0.05, 0.38, -0.08, 0.15, 0.1),
      ...ringRivets(0.435, 0.435, 0.05, 14, 0, 0.38), ...ringRivets(0.405, 0.405, 0.28, 14, 0, 0.35),
      P.box(0.3, 0.26, 0.06, B({ y: 0.18, z: 0.39 })),
    ]), 0.9, 0, 0.3),
    gun: merge([P.sphere(0.08, B(), 10, 6), ...barrel(0.55, 0.02, 0.018, 0.0), P.cyl(0.035, 0.035, 0.25, { z: 0.15, rx: Math.PI / 2, color: DARK }, 8)]),  // the Type 91 MG
  };
}), mats, { turretAt: [0.05, 1.18, -0.55], gunAt: [0, 0.18, 0.42], muzzle: 0.6 });

// ---------------------------------------------------------------- Type 98 Ke-Ni (37 mm, welded, 6 wheels on 3 bogies)

const keNiGear = () => hara({ tx: 0.92, ww: 0.27, wr: 0.24, hw: 0.685,
  bogies: [{ a: 1.4, b: 0.85, top: 0.85 }, { a: 0.28, b: -0.28, top: 0 }, { a: -0.85, b: -1.4, top: -0.85 }], tubes: [[0.85, 0.05], [-0.05, -0.85]], tubeY: 0.6, tubeR: 0.055,
  drive: { z: 1.95, y: 0.6, r: 0.25 }, idler: { z: -1.92, y: 0.42, r: 0.24 }, rollers: [0.6, -0.6], rollerY: 0.86, rollerR: 0.07, pitch: 0.14 });
const KN = { fl: 1.0, w: 1.04, roof: 1.36 };
/** The muffler across the tail plate. */
const tailMuffler = (y, z, len, r = 0.1, x = 0) => [P.cyl(r, r, len, { x, y, z, rz: Math.PI / 2, color: STEEL }, 12), ...[-0.35, 0.35].map((k) => P.box(0.05, r * 2.2, r * 1.6, { x: x + k * len, y, z: z + 0.03, color: DARK })),
  tube(0.035, 0.22, x + len / 2, y, z, Math.PI / 2)];
const keNiHull = () => [
  lowerHull(-2.0, 1.7, 0.685, 0.36, KN.fl, [[2.05, 0.55, 0.82, 0.62]]),
  // the low welded hull: the long sloped glacis, the flat roof, the engine deck stepping down aft
  hullOf([up(-2.05, 1.12, 0.95, KN.fl), up(-1.85, 1.28, KN.w, KN.fl), up(-0.45, 1.28, KN.w, KN.fl), up(-0.4, KN.roof, KN.w, KN.fl), up(1.05, KN.roof, KN.w, KN.fl), up(1.85, 1.04, 0.92, KN.fl, 0.02), up(1.88, KN.fl + 0.01, 0.9, KN.fl - 0.01, 0.005)]),
  ...guard(0.92, 0.27, KN.fl + 0.01, 1.85, 2.15, 0.12),
  ...pair((s) => shackle(s * 0.45, 0.62, 2.07)).flat(), ...pair((s) => shackle(s * 0.45, 0.6, -2.05, -1)).flat(),
  // the driver's visor on the glacis (right), the headlight, the welded seams' few rivets
  P.box(0.34, 0.14, 0.08, B({ x: 0.42, y: 1.28, z: 1.2, rx: 0.37 })), P.box(0.24, 0.025, 0.02, { x: 0.42, y: 1.3, z: 1.245, rx: 0.37, color: GLASS }),
  ...headlight(-0.6, 1.2, 1.38, false),
  ...rivets([-0.9, KN.roof - 0.02, 1.05], [0.9, KN.roof - 0.02, 1.05], 9),
  ...rivetsLR([KN.w, KN.fl + 0.06, -1.8], [KN.w, KN.fl + 0.06, 1.0], 10),
  // the engine deck: the louvres, the silencer across the tail, the tools
  ...grille(0, 1.28, -1.15, 1.2, 0.9, 7), ...tailMuffler(1.0, -2.14, 1.2),
  ...tools(-0.85, 1.28, -0.95, ['shovel', 'bar']),
];

export const buildSlKeNi = (mats) => rig(once('keni', () => {
  const g = keNiGear();
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([...g.parts, ...keNiHull(), ...hatchSq(0.42, KN.roof, 0.75, 0.4, 0.4), ...roll(0, 1.28, -1.75, 1.0, 0.1)]), 1.1, 0.25),
    turret: grime(merge([
      // the low round two-man turret, sloped all round, the split roof hatch and its periscope
      planBody([[0, oval(0.6, 0.62, 16, 0, 0.5)], [0.36, oval(0.53, 0.55, 16, 0, 0.44)], [0.46, oval(0.43, 0.45, 16, 0, 0.36)]]),
      ...hatchSq(-0.12, 0.46, -0.15, 0.4, 0.42), ...periscope(0.2, 0.46, 0.1),
      ...ringRivets(0.6, 0.62, 0.05, 16, 0, 0.5),
      P.box(0.48, 0.34, 0.08, B({ y: 0.22, z: 0.49 })),
    ]), 0.9, 0, 0.3),
    gun: merge([P.box(0.36, 0.28, 0.12, B({ z: 0.06 })), P.cyl(0.06, 0.065, 0.32, B({ z: 0.26, rx: Math.PI / 2 }), 10), ...barrel(1.25, 0.032, 0.027, 0.3),
      P.cyl(0.02, 0.02, 0.22, { x: -0.12, y: -0.03, z: 0.2, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [-0.1, 1.36, 0.3], gunAt: [0, 0.22, 0.52], muzzle: 1.55 });

// ---------------------------------------------------------------- Type 2 Ke-To (Ke-Ni chassis, the bigger turret with a bustle, long 37 mm)

export const buildSlKeTo = (mats) => rig(once('keto', () => {
  const g = keNiGear();
  const plan = (k) => [[0, -0.95 * k], [0.4 * k, -0.95 * k], [0.62 * k, -0.6 * k], [0.66 * k, 0.05], [0.55 * k, 0.45 * k], [0.36 * k, 0.6 * k], [0, 0.6 * k]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([...g.parts, ...keNiHull(), ...hatchSq(0.42, KN.roof, 0.75, 0.4, 0.4), ...pair((s) => P.box(0.3, 0.25, 0.5, B({ x: s * 0.75, y: 1.4, z: -1.0 }))).flat()]), 1.1, 0.25),
    turret: grime(merge([
      // the larger angular turret: faceted sides, the bustle, the commander's hatch, rivets on the seams
      planBody([[0, plan(1)], [0.42, plan(0.94)], [0.5, plan(0.86)]]),
      ...cupola(-0.18, 0.5, -0.3, 0.2, 0.12), ...periscope(0.22, 0.5, 0.15),
      ...rivets([-0.36, 0.38, 0.567], [0.36, 0.38, 0.567], 5), ...rivetsLR([0.65, 0.06, -0.55], [0.65, 0.06, 0.1], 5),
      ...rivets([-0.4, 0.06, -0.96], [0.4, 0.06, -0.96], 5),
      P.box(0.5, 0.36, 0.07, B({ y: 0.22, z: 0.6 })),
      ...eyes([[0.4, -0.6], [-0.4, -0.6]], 0.46),
    ]), 0.9, 0, 0.3),
    gun: merge([P.box(0.4, 0.3, 0.14, B({ z: 0.07 })), P.cyl(0.065, 0.07, 0.4, B({ z: 0.3, rx: Math.PI / 2 }), 10), ...barrel(1.55, 0.034, 0.028, 0.4),
      P.cyl(0.02, 0.02, 0.22, { x: 0.13, y: -0.03, z: 0.2, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 1.36, 0.25], gunAt: [0, 0.22, 0.6], muzzle: 1.95 });

// ---------------------------------------------------------------- Type 98 Ta-Se (Ke-Ni chassis, the open 20 mm AA turret)

export const buildSlTaSe = (mats) => rig(once('tase', () => {
  const g = keNiGear();
  const n = 10, wall = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; wall.push(P.box(0.42, 0.34, 0.04, B({ y: 0.2, z: 0.64, rx: 0.12 })).rotateY(a)); }
  const e = 0.65;
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([...g.parts, ...keNiHull(), ...hatchSq(0.42, KN.roof, 1.0, 0.4, 0.35),
      ...pair((s) => [-0.75, -1.45].map((z) => P.box(0.28, 0.2, 0.55, { x: s * 0.75, y: 1.38, z, color: WOOD }))).flat()]), 1.1, 0.25),   // the ammunition chests
    turret: grime(merge([
      // the open-topped ring: low armoured walls round the pedestal and the layers' seats
      P.cyl(0.7, 0.72, 0.05, { y: 0.025, color: DARK }, 20), ...wall,
      P.cyl(0.12, 0.16, 0.6, { y: 0.32, color: DARK }, 10),                                                 // the pedestal
      P.box(0.5, 0.08, 0.3, { y: 0.62, color: STEEL }),
      ...pair((s) => P.box(0.06, 0.06, 0.4, { x: s * 0.22, y: 0.5, z: -0.3, color: STEEL })).flat(),
      ...pair((s) => P.box(0.22, 0.04, 0.2, { x: s * 0.22, y: 0.48, z: -0.5, color: DARK })).flat(),
      ...pair((s) => P.box(0.05, 0.46, 0.05, { x: s * 0.22, y: 0.25, z: -0.5, color: STEEL })).flat(),
    ]), 0.9, 0, 0.3),
    gun: merge([
      // the Type 98 20 mm cannon on its cradle, raised; the shield in front
      P.box(0.75, 0.55, 0.04, B({ y: 0.12, z: 0.25, rx: -0.2 })),
      P.box(0.14, 0.16, 0.7, { y: 0.05, z: -0.05, rx: -e, color: STEEL }),
      tube(0.022, 1.25, 0, 0.05 + Math.sin(e) * 0.3, Math.cos(e) * 0.3, 0, STEEL, e), tube(0.035, 0.3, 0, 0.05 + Math.sin(e) * 0.25, Math.cos(e) * 0.25, 0, STEEL, e),
      P.box(0.05, 0.25, 0.15, { x: 0.1, y: 0.12, z: -0.1, color: DARK }),                                   // the magazine
      ...pair((s) => P.box(0.04, 0.12, 0.04, { x: s * 0.12, y: -0.06, z: 0, color: STEEL })).flat(),
    ]),
  };
}), mats, { turretAt: [0, 1.36, 0.15], gunAt: [0, 0.72, 0.0], muzzle: 1.4 });

// ---------------------------------------------------------------- Ta-Ha (1945): the Chi-Ha's hull, the turret taken off,
// an open-topped eight-sided shield turret on the ring with twin Type 1 37 mm AA guns raised side by side in it

export const buildSlTaHa = (mats) => rig(once('taha', () => {
  const g = chiHaGear(), roof = 1.62, e = 0.62, R = 0.98, n = 8;
  const up = (parts) => merge(parts).rotateX(-e);
  const wall = Array.from({ length: n }, (_, k) => P.box(2 * R * Math.tan(Math.PI / n) + 0.03, 0.72, 0.04, B({ y: 0.4, z: R, rx: 0.1 })).rotateY(((k + 0.5) / n) * Math.PI * 2));
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...chiHaHull(roof),
      ...mg(-0.45, 1.36, 1.9), P.box(0.5, 0.42, 0.1, B({ x: 0.38, y: 1.36, z: 1.93 })), ...visor(0.38, 1.38, 1.98, 0.3),
      ...headlight(-0.85, 1.1, 2.1), ...hatchSq(0.42, roof, 1.6, 0.4, 0.35),
      ...grille(0, 1.5, -1.3, 1.2, 1.1, 8), P.box(0.8, 0.04, 0.5, { y: 1.52, z: -0.55, color: DARK }),
      ...pair((s) => muffler(s * 1.04, 1.25, -1.45, 1.35, 0.12)).flat(),
      ...pair((s) => [-0.95, -1.95].map((z) => P.box(0.08, 0.1, 0.08, { x: s * 1.04, y: 1.15, z, color: DARK }))).flat(),
      ...pair((s) => P.box(0.3, 0.22, 0.6, { x: s * 0.62, y: 1.61, z: -2.0, color: WOOD })).flat(),       // the clip chests on the deck
      ...tools(-0.6, 1.5, -2.45, ['shovel']), ...aerial(-0.9, roof, 1.5, 0.5),
    ]), 1.25, 0.3),
    turret: grime(merge([
      P.cyl(R - 0.02, R, 0.06, { y: 0.03, color: DARK }, 24), ...wall,                                   // the floor and the eight plates, leaning out a little
      ...Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return P.box(0.05, 0.05, 0.05, B({ x: Math.sin(a) * (R + 0.02), y: 0.6, z: Math.cos(a) * (R + 0.02) })); }),
      P.cyl(0.16, 0.22, 0.42, { y: 0.24, color: DARK }, 12),                                             // the pedestal
      ...pair((s) => [P.box(0.24, 0.04, 0.22, { x: s * 0.52, y: 0.42, z: -0.35, color: DARK }), P.box(0.05, 0.4, 0.05, { x: s * 0.52, y: 0.22, z: -0.35, color: STEEL })]).flat(), // the layers' seats
      ...[0, 1, 2].map((k) => P.box(0.22, 0.18, 0.3, { x: -0.55 + k * 0.0, y: 0.13 + k * 0.18, z: 0.45, color: 0x4a4c38 })), // stacked clips
    ]), 0.9, 0, 0.3),
    gun: merge([
      up([P.box(0.6, 0.26, 0.6, { color: DARK }), P.cyl(0.04, 0.04, 0.8, { rz: Math.PI / 2, color: STEEL }, 8)]), // the cradle and trunnions
      ...pair((s) => up([
        P.box(0.16, 0.24, 0.75, B({ x: s * 0.24, y: 0.04, z: -0.05 })),                                  // the receiver
        P.box(0.03, 0.3, 0.08, { x: s * 0.24, y: 0.26, z: -0.2, color: STEEL }),
        ...[0, 1, 2].map((k) => P.cyl(0.024, 0.024, 0.34, { x: s * 0.24, y: 0.2 + k * 0.05, z: -0.2, rx: Math.PI / 2, color: 0x8a7a48 }, 6)), // the clip on top
        P.cyl(0.055, 0.055, 0.5, { x: s * 0.24, y: 0.04, z: 0.55, rx: Math.PI / 2, color: STEEL }, 10),  // the recoil spring
        P.cyl(0.032, 0.036, 1.6, { x: s * 0.24, y: 0.04, z: 1.1, rx: Math.PI / 2, color: STEEL }, 10),    // the 37 mm barrel
        P.cyl(0.05, 0.036, 0.22, { x: s * 0.24, y: 0.04, z: 1.98, rx: Math.PI / 2, color: STEEL }, 10),   // the flash hider
      ])).flat(),
      up([P.box(0.03, 0.3, 0.03, { y: 0.2, z: 0.5, color: STEEL }), P.torus(0.16, 0.01, { y: 0.4, z: 0.5, color: STEEL }, 18),
        P.box(0.32, 0.015, 0.015, { y: 0.4, z: 0.5, color: STEEL })]),                                     // the ring sight between the guns
      P.box(0.9, 0.5, 0.04, B({ y: 0.05, z: 0.42, rx: -0.15 })),                                          // the gun shield in the slot
    ]),
  };
}), mats, { turretAt: [0, 1.62, 0.3], gunAt: [0, 0.62, 0.0], muzzle: 2.1 });

// ---------------------------------------------------------------- Type 89 I-Go Otsu (57 mm): 9 small wheels under the girder, the front idler high

export const buildSlIGo = (mats) => rig(once('igo', () => {
  const tx = 0.86, ww = 0.3, hw = 0.6, fl = 1.02, roof = 1.72;
  const bog = [[1.12, 0.78], [0.4, 0.06], [-0.32, -0.66], [-1.04, -1.38]];
  const g = hara({ tx, ww, wr: 0.17, hw, bogies: bog.map(([a, b]) => ({ a, b })), wheelsExtra: [1.55], tubeY: 0.55,
    drive: { z: -2.3, y: 0.78, r: 0.3 }, idler: { z: 2.25, y: 0.82, r: 0.3 }, rollers: [1.55, 0.8, 0, -0.8, -1.55], rollerY: 0.84, rollerR: 0.065, pitch: 0.14 });
  const xg = tx - ww / 2 - 0.01;
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      // the long girder over the wheels, carrying the return rollers, its rivets; the leaf springs under it
      ...pair((s) => [P.box(0.06, 0.26, 3.5, B({ x: s * xg, y: 0.62, z: 0.08 })), ...rivets([s * (xg + 0.03), 0.7, -1.6], [s * (xg + 0.03), 0.7, 1.75], 14),
        ...rivets([s * (xg + 0.03), 0.54, -1.6], [s * (xg + 0.03), 0.54, 1.75], 14),
        ...bog.map(([a, b]) => P.box(0.08, 0.05, Math.abs(a - b) + 0.2, { x: s * (xg - 0.02), y: 0.46, z: (a + b) / 2, color: STEEL })),
        P.box(0.06, 0.1, 0.3, { x: s * xg, y: 0.42, z: 1.55, color: DARK }), P.cyl(0.045, 0.045, 0.12, { x: s * (xg + 0.05), y: 0.22, z: 1.55, rz: Math.PI / 2, color: STEEL }, 8),
        strut(s * xg, [1.55, 0.22], [1.6, 0.5], 0.06, 0.08)]).flat(),
      lowerHull(-2.5, 1.9, hw, 0.4, fl, [[2.45, 0.72, fl, hw * 0.92]]),
      // the tall riveted hull: the stepped nose, the driver's cab (left) and the hull MG (right), the flat roof,
      // the engine deck lower aft and the rounded tail
      hullOf([up(-2.6, 1.3, 0.98, fl), up(-2.4, 1.52, 1.04, fl), up(-0.5, 1.52, 1.04, fl), up(-0.45, roof, 1.04, fl), up(1.3, roof, 1.04, fl), up(1.75, 1.52, 1.0, fl), up(2.35, 1.12, 0.85, fl - 0.01, 0.02), up(2.45, fl + 0.01, 0.8, fl - 0.02, 0.005)]),
      P.box(0.55, 0.3, 0.55, B({ x: -0.4, y: roof + 0.05, z: 1.15 })), P.box(0.55, 0.3, 0.25, B({ x: -0.4, y: roof - 0.02, z: 1.48, rx: 0.62 })),  // the driver's cab
      ...visor(-0.4, roof + 0.06, 1.42, 0.3), ...mg(0.45, 1.52, 1.85, 0, 0.45),
      ...guard(tx, ww, fl + 0.01, 1.9, 2.4, 0.2), ...guard(tx, ww, fl + 0.01, -2.45, -2.6, 0.15),
      ...rivetsLR([1.04, roof - 0.06, -0.45], [1.04, roof - 0.06, 1.3], 10), ...rivetsLR([1.04, fl + 0.05, -2.35], [1.04, fl + 0.05, 1.7], 18),
      ...rivetsLR([1.04, 1.48, -2.35], [1.04, 1.48, -0.5], 9), ...rivetsLR([1.04, fl + 0.05, -0.47], [1.04, roof - 0.06, -0.47], 4),
      ...headlight(0.6, 1.4, 1.95, false), ...pair((s) => shackle(s * 0.45, 0.75, 2.46)).flat(),
      // the engine deck: louvres, the long silencer on the right, the tools
      ...grille(0, 1.52, -1.4, 1.3, 1.2, 8), ...muffler(0.9, 1.65, -1.3, 1.5, 0.12),
      ...pair((s) => P.box(0.06, 0.12, 0.06, { x: 0.9, y: 1.55, z: -1.3 + s * 0.55, color: DARK })).flat(),
      ...tools(-0.95, 1.52, -1.4, ['shovel', 'pick']), P.box(1.5, 0.35, 0.05, B({ y: 1.15, z: -2.62 })),
    ]), 1.25, 0.3),
    turret: grime(merge([
      // the riveted cylindrical turret, the commander's cupola on top, the rear MG, the gun's external mantlet
      planBody([[0, oval(0.64, 0.66, 16, 0, 0.58)], [0.5, oval(0.62, 0.64, 16, 0, 0.56)], [0.58, oval(0.54, 0.56, 16, 0, 0.48)]]),
      ...cupola(-0.12, 0.58, -0.2, 0.22, 0.2),
      ...ringRivets(0.645, 0.665, 0.05, 18, 0, 0.58), ...ringRivets(0.625, 0.645, 0.45, 18, 0, 0.56),
      ...mg(Math.sin(2.4) * 0.62, 0.28, Math.cos(2.4) * 0.64, 2.4, 0.45),
      P.box(0.6, 0.46, 0.06, B({ y: 0.27, z: 0.58 })), ...hatchSq(0.25, 0.58, 0.05, 0.3, 0.3),
    ]), 0.9, 0, 0.3),
    gun: merge([P.box(0.42, 0.34, 0.16, B({ z: 0.08 })), P.cyl(0.075, 0.08, 0.25, B({ z: 0.28, rx: Math.PI / 2 }), 12), ...barrel(0.8, 0.05, 0.046, 0.35)]),   // the 57 mm Type 90
  };
}), mats, { turretAt: [0, 1.72, 0.2], gunAt: [0, 0.28, 0.62], muzzle: 1.2 });

/** A plan outline scaled k about (0, 0) (the upper levels of a sloped-sided turret). */
const shrink = (pts, k, kz = k) => pts.map(([x, z]) => [x * k, z * kz]);
/** A flat plate cut to a side-view outline [[z, y], …], t thick, at x. */
const sidePlate = (x, pts, t = 0.04) => sideProfile(pts, t, B({ x }), 0.004);

// ---------------------------------------------------------------- Type 1 Chi-He (47 mm, the angular three-man turret)

const chiHeGear = () => chiHaGear([1.45, 0, -1.45]);
/** The Chi-He hull (Chi-He, Chi-Nu, Ho-I, Ho-Ni III): welded and riveted, the near-upright front plate, the rear
 * silencers in their guards on the tail. `front`: false leaves the front plate's fittings off (a casemate). */
const chiHeHull = (roof = 1.68, front = true) => [
  lowerHull(-2.75, 2.05, CH.hw, 0.42, CH.fl, [[2.9, 0.62, 0.78, CH.hw * 0.95]]),
  hullOf([up(-2.78, 1.3, 1.08, CH.fl), up(-2.6, 1.56, CH.w, CH.fl), up(-0.45, 1.56, CH.w, CH.fl), up(-0.4, roof, CH.w, CH.fl), up(1.66, roof, CH.w, CH.fl), up(1.98, CH.fl + 0.04, CH.w, CH.fl - 0.01, 0.01)]),
  ...guard(1.0, 0.33, CH.fl + 0.01, 1.98, 2.6),
  ...(front ? [...mg(-0.45, 1.42, 1.85), P.box(0.4, 0.2, 0.1, B({ x: 0.4, y: 1.42, z: 1.84, rx: 1.05 - Math.PI / 2 })), P.box(0.28, 0.03, 0.02, { x: 0.4, y: 1.42, z: 1.9, rx: 1.05 - Math.PI / 2, color: GLASS }),
    ...headlight(-0.85, 1.2, 2.1, false), ...hatchSq(0.42, roof, 1.35, 0.45, 0.45), ...periscope(-0.45, roof, 1.5)] : []),
  ...rivetsLR([CH.w, roof - 0.07, -0.35], [CH.w, roof - 0.07, 1.6], 11), ...rivetsLR([CH.w, CH.fl + 0.06, -2.5], [CH.w, CH.fl + 0.06, 1.85], 18),
  ...rivetsLR([CH.w, 1.5, -2.5], [CH.w, 1.5, -0.5], 9),
  ...grille(0, 1.56, -1.5, 1.4, 1.2, 8), ...pair((s) => P.box(0.35, 0.04, 0.9, { x: s * 0.92, y: 1.58, z: -1.45, color: DARK })).flat(),
  ...pair((s) => tailMuffler(1.32, -2.88, 0.75, 0.11, s * 0.52)).flat(),
  ...pair((s) => shackle(s * 0.5, 0.66, 2.88)).flat(), ...pair((s) => shackle(s * 0.5, 0.66, -2.78, -1)).flat(),
  ...tools(-1.0, 1.56, -0.95, ['shovel', 'pick']),
];
const CHIHE_TURRET = [[0, -0.98], [0.45, -0.98], [0.74, -0.55], [0.8, 0.02], [0.66, 0.5], [0.42, 0.7], [0, 0.7]];

export const buildSlChiHe = (mats) => rig(once('chihe', () => {
  const g = chiHeGear();
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([...g.parts, ...chiHeHull(), ...aerial(-0.95, 1.68, 0.5, 0.6), ...roll(0, 1.56, -2.35, 1.2, 0.11)]), 1.25, 0.3),
    turret: grime(merge([
      // the angular turret: faceted plates, the rear bustle, the low commander's cupola, the rear MG
      planBody([[0, CHIHE_TURRET], [0.52, shrink(CHIHE_TURRET, 0.95)], [0.6, shrink(CHIHE_TURRET, 0.88)]]),
      ...cupola(-0.3, 0.6, -0.35, 0.24, 0.16), ...hatchSq(0.3, 0.6, -0.4, 0.38, 0.4), ...periscope(0.3, 0.6, 0.15),
      ...rivets([-0.38, 0.5, 0.666], [0.38, 0.5, 0.666], 5), ...rivetsLR([0.75, 0.07, -0.45], [0.795, 0.07, 0.05], 4), ...rivetsLR([0.718, 0.45, -0.45], [0.76, 0.45, 0.05], 4),
      ...rivets([-0.4, 0.07, -0.98], [0.4, 0.07, -0.98], 5),
      ...mg(Math.sin(2.6) * 0.45, 0.3, -0.98, 2.6, 0.4),
      P.box(0.62, 0.42, 0.07, B({ y: 0.27, z: 0.7 })), ...eyes([[0.5, -0.75], [-0.5, -0.75]], 0.56),
    ]), 0.9, 0, 0.3),
    gun: merge([P.box(0.5, 0.36, 0.16, B({ z: 0.08 })), P.cyl(0.08, 0.085, 0.4, B({ z: 0.32, rx: Math.PI / 2 }), 12), ...barrel(1.95, 0.042, 0.034, 0.45),   // the 47 mm Type 1
      P.cyl(0.02, 0.02, 0.24, { x: 0.15, y: -0.04, z: 0.24, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 1.68, 0.35], gunAt: [0, 0.28, 0.72], muzzle: 2.45 });

// ---------------------------------------------------------------- Type 3 Chi-Nu (75 mm, the big hexagonal turret)

const CHINU_TURRET = [[0, -1.3], [0.55, -1.3], [0.86, -0.72], [0.92, 0.05], [0.78, 0.58], [0.5, 0.8], [0, 0.8]];
export const buildSlChiNu = (mats) => rig(once('chinu', () => {
  const g = chiHeGear();
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([...g.parts, ...chiHeHull(), ...aerial(-0.95, 1.68, 0.4, 0.6), ...spareLinks(0, 0.99, 2.4, 3, 0.33, 0.36, 0.15)]), 1.25, 0.3),
    turret: grime(merge([
      // the large hexagonal turret with its long bustle, the commander's cupola (left), the side hatch, the rivets
      planBody([[0, CHINU_TURRET], [0.62, shrink(CHINU_TURRET, 0.95)], [0.72, shrink(CHINU_TURRET, 0.89)]]),
      ...cupola(-0.38, 0.72, -0.4, 0.26, 0.2), ...hatchSq(0.32, 0.72, -0.5, 0.42, 0.45), ...periscope(0.32, 0.72, 0.2),
      ...pair((s) => [P.box(0.04, 0.4, 0.5, B({ x: s * 0.89, y: 0.32, z: -0.45, rz: s * 0.08 })), P.box(0.05, 0.04, 0.12, { x: s * 0.92, y: 0.32, z: -0.3, color: STEEL })]).flat(),  // the side hatches
      ...rivets([-0.45, 0.6, 0.762], [0.45, 0.6, 0.762], 6), ...rivetsLR([0.86, 0.08, -0.65], [0.913, 0.08, 0.05], 5), ...rivetsLR([0.82, 0.58, -0.65], [0.877, 0.58, 0.05], 5),
      ...rivets([-0.5, 0.08, -1.3], [0.5, 0.08, -1.3], 6),
      P.box(0.8, 0.5, 0.08, B({ y: 0.32, z: 0.8 })), ...eyes([[0.6, -1.0], [-0.6, -1.0], [0.5, 0.45], [-0.5, 0.45]], 0.68),
    ]), 0.9, 0, 0.3),
    gun: merge([P.box(0.62, 0.44, 0.2, B({ z: 0.1 })), P.cyl(0.1, 0.11, 0.5, B({ z: 0.4, rx: Math.PI / 2 }), 12), ...barrel(2.6, 0.055, 0.045, 0.6),     // the 75 mm Type 3
      P.cyl(0.022, 0.022, 0.25, { x: 0.2, y: -0.05, z: 0.3, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 1.68, 0.25], gunAt: [0, 0.34, 0.82], muzzle: 3.2 });

// ---------------------------------------------------------------- Type 1 Ho-I (Chi-He hull, the turret with the short 75 mm)

const HOI_TURRET = [[0, -1.08], [0.5, -1.08], [0.8, -0.6], [0.86, 0.05], [0.72, 0.55], [0.48, 0.76], [0, 0.76]];
export const buildSlHoI = (mats) => rig(once('hoi', () => {
  const g = chiHeGear();
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([...g.parts, ...chiHeHull(), ...aerial(-0.95, 1.68, 0.4, 0.6), ...roll(0, 1.56, -2.35, 1.2, 0.11)]), 1.25, 0.3),
    turret: grime(merge([
      planBody([[0, HOI_TURRET], [0.6, shrink(HOI_TURRET, 0.95)], [0.68, shrink(HOI_TURRET, 0.88)]]),
      ...cupola(-0.32, 0.68, -0.35, 0.24, 0.18), ...hatchSq(0.3, 0.68, -0.4, 0.4, 0.42),
      ...rivets([-0.42, 0.58, 0.723], [0.42, 0.58, 0.723], 6), ...rivetsLR([0.81, 0.08, -0.5], [0.855, 0.08, 0.05], 4), ...rivets([-0.45, 0.08, -1.08], [0.45, 0.08, -1.08], 5),
      P.box(0.86, 0.56, 0.08, B({ y: 0.32, z: 0.76 })), ...eyes([[0.55, -0.8], [-0.55, -0.8]], 0.64),
    ]), 0.9, 0, 0.3),
    gun: merge([P.box(0.72, 0.5, 0.22, B({ z: 0.11 })), P.cyl(0.14, 0.15, 0.4, B({ z: 0.38, rx: Math.PI / 2 }), 14), ...barrel(1.15, 0.075, 0.07, 0.55)]),  // the stubby 75 mm Type 99
  };
}), mats, { turretAt: [0, 1.68, 0.25], gunAt: [0, 0.32, 0.78], muzzle: 1.75 });

// ---------------------------------------------------------------- Type 3 Ho-Ni III (Chi-He chassis, the closed casemate, 75 mm Type 3)

export const buildSlHoNi3 = (mats) => rig(once('honi3', () => {
  const g = chiHeGear(), roof = 1.68, top = 2.6;
  const base = [[0, -0.8], [1.1, -0.8], [1.12, 0.6], [0.95, 1.7], [0, 1.7]];
  const high = [[0, -0.7], [0.82, -0.7], [0.84, 0.5], [0.7, 1.18], [0, 1.18]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...chiHeHull(roof, false),
      // the casemate: front and sides sloped in, the flat roof with its hatches, the rear door; the rivet lines
      planBody([[roof - 0.02, base], [top, high]]),
      ...hatchSq(0.4, top, -0.3, 0.45, 0.45), ...hatchSq(-0.4, top, -0.3, 0.45, 0.45), ...periscope(-0.45, top, 0.6), ...periscope(0.45, top, 0.75),
      P.box(0.7, 0.6, 0.05, B({ y: 2.1, z: -0.79 })), P.box(0.05, 0.12, 0.05, { x: 0.25, y: 2.1, z: -0.83, color: STEEL }),
      ...rivetsLR([1.11, roof + 0.06, -0.75], [1.11, roof + 0.06, 0.55], 8), ...rivetsLR([0.84, top - 0.06, -0.65], [0.84, top - 0.06, 0.45], 7),
      ...rivets([-0.7, top - 0.06, 1.2], [0.7, top - 0.06, 1.2], 7),
      P.box(0.4, 0.2, 0.1, B({ x: 0.45, y: 1.95, z: 1.58, rx: -0.5 })), P.box(0.28, 0.03, 0.02, { x: 0.45, y: 1.95, z: 1.64, rx: -0.5, color: GLASS }),  // the driver's visor
      ...pair((s) => P.box(0.06, 0.06, 0.06, { x: s * 0.85, y: 2.05, z: 0.1, color: DARK })).flat(),                              // pistol ports
      ...headlight(-0.85, 1.2, 2.1, false), ...aerial(-0.6, top, -0.55, 0.5), ...spareLinks(0, 0.99, 2.4, 3, 0.33, 0.36, 0.15),
    ]), 1.25, 0.3),
    turret: grime(merge([P.box(0.75, 0.62, 0.14, B({ z: 0.0 })), P.cyl(0.12, 0.13, 0.4, B({ z: 0.25, rx: Math.PI / 2 }), 12)]), 2.0, 0, 0.3),        // the mantlet
    gun: merge([...barrel(2.6, 0.055, 0.045, 0.0), P.cyl(0.075, 0.075, 0.3, B({ z: 0.1, rx: Math.PI / 2 }), 12)]),                                  // the 75 mm Type 3
  };
}), mats, { turretAt: [0, 2.12, 1.45], gunAt: [0, 0, 0.35], muzzle: 2.65, arc: 0.18 });

// ---------------------------------------------------------------- Type 1 Ho-Ni I (Chi-Ha chassis, the open shield, 75 mm Type 90 field gun)

export const buildSlHoNi1 = (mats) => rig(once('honi1', () => {
  const g = chiHaGear(), roof = 1.55;
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...chiHaHull(roof),
      ...mg(-0.45, 1.32, 1.9), ...visor(0.38, 1.36, 1.9, 0.3), ...headlight(-0.85, 1.18, 2.1),
      // the three-sided shield: the sloped front plate, the side plates falling away aft; the open fighting compartment
      sidePlate(0, [[1.52, roof], [1.6, roof], [1.3, 2.45], [1.22, 2.45]], 1.82),
      ...pair((s) => sidePlate(s * 0.89, [[1.5, roof], [-0.55, roof], [-0.55, 1.95], [0.4, 2.35], [1.2, 2.45]])).flat(),
      ...rivets([-0.85, 2.38, 1.26], [0.85, 2.38, 1.26], 9), ...rivetsLR([0.91, roof + 0.06, -0.5], [0.91, roof + 0.06, 1.45], 9),
      P.box(1.7, 0.03, 1.8, { y: roof + 0.015, z: 0.3, color: DARK }),
      ...pair((s) => [0.6, -0.1].map((z) => P.box(0.3, 0.32, 0.28, { x: s * 0.62, y: roof + 0.16, z, color: WOOD }))).flat(),     // the ready-round boxes
      ...grille(0, 1.5, -1.3, 1.2, 1.1, 8), ...pair((s) => muffler(s * 1.04, 1.25, -1.45, 1.35, 0.12)).flat(),
      ...pair((s) => [-0.95, -1.95].map((z) => P.box(0.08, 0.1, 0.08, { x: s * 1.04, y: 1.15, z, color: DARK }))).flat(),
      ...tools(-0.6, 1.5, -2.1, ['shovel', 'axe']), ...roll(0.2, 1.5, -2.3, 1.1, 0.11),
    ]), 1.25, 0.3),
    turret: grime(merge([
      // the gun's carriage on the floor: the pedestal, the trunnion cheeks, the layer's seat
      P.box(0.5, 0.3, 0.7, { y: 0.15, z: 0.1, color: DARK }), ...pair((s) => P.box(0.06, 0.4, 0.55, B({ x: s * 0.2, y: 0.5, z: 0.15 }))).flat(),
      P.box(0.3, 0.05, 0.22, { x: -0.35, y: 0.42, z: -0.2, color: DARK }), P.box(0.05, 0.4, 0.05, { x: -0.35, y: 0.2, z: -0.2, color: STEEL }),
    ]), 1.0, 0, 0.3),
    gun: merge([
      P.box(0.3, 0.24, 0.8, { z: -0.15, color: STEEL }),                                                             // the breech and cradle
      P.cyl(0.07, 0.07, 1.3, B({ y: -0.1, z: 0.55, rx: Math.PI / 2 }), 10),                                         // the recuperator under the barrel
      ...barrel(2.65, 0.06, 0.05, 0.25, 0.03, 0, false),                                                            // the 75 mm Type 90
      P.box(0.16, 0.12, 0.26, B({ y: 0.03, z: 2.95 })), ...pair((s) => P.box(0.03, 0.14, 0.2, B({ x: s * 0.09, y: 0.03, z: 2.95 }))).flat(),   // the double-baffle muzzle brake
    ]),
  };
}), mats, { turretAt: [0, 1.55, 0.6], gunAt: [0, 0.68, 0.15], muzzle: 3.1, arc: 0.18 });

// ---------------------------------------------------------------- Type 4 Ho-Ro (Chi-Ha chassis, the 150 mm Type 38 howitzer behind its shield)

export const buildSlHoRo = (mats) => rig(once('horo', () => {
  const g = chiHaGear(), roof = 1.5;
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...chiHaHull(roof),
      ...mg(-0.45, 1.3, 1.9), ...visor(0.38, 1.32, 1.9, 0.3), ...headlight(-0.85, 1.18, 2.1),
      // the shield: the tall front plate with its gun slot, short side wings; the open compartment behind
      sidePlate(0, [[1.5, roof], [1.58, roof], [1.4, 2.6], [1.32, 2.6]], 2.0),
      ...pair((s) => sidePlate(s * 0.98, [[1.5, roof], [0.35, roof], [0.35, 2.2], [1.2, 2.55]])).flat(),
      ...rivets([-0.9, 2.55, 1.36], [0.9, 2.55, 1.36], 10), ...rivetsLR([1.0, roof + 0.06, 0.4], [1.0, roof + 0.06, 1.45], 6),
      P.box(1.8, 0.03, 2.0, { y: roof + 0.015, z: 0.1, color: DARK }),
      ...pair((s) => [-0.3, -0.75].map((z) => P.box(0.35, 0.36, 0.35, { x: s * 0.68, y: roof + 0.18, z, color: WOOD }))).flat(),
      ...grille(0, 1.5, -1.5, 1.2, 1.0, 8), ...pair((s) => muffler(s * 1.04, 1.25, -1.6, 1.2, 0.12)).flat(),
      ...pair((s) => [-1.1, -2.0].map((z) => P.box(0.08, 0.1, 0.08, { x: s * 1.04, y: 1.15, z, color: DARK }))).flat(),
      ...tools(-0.6, 1.5, -2.2, ['shovel', 'axe']),
    ]), 1.25, 0.3),
    turret: grime(merge([
      P.box(0.8, 0.35, 0.9, { y: 0.17, z: -0.1, color: DARK }), ...pair((s) => P.box(0.07, 0.55, 0.7, B({ x: s * 0.3, y: 0.5, z: -0.05 }))).flat(),
    ]), 1.0, 0, 0.3),
    gun: merge([
      P.box(0.5, 0.46, 0.55, { z: -0.35, color: STEEL }),                                                           // the breech
      ...pair((s) => P.cyl(0.06, 0.06, 1.2, { x: s * 0.13, y: -0.18, z: 0.1, rx: Math.PI / 2, color: STEEL }, 10)).flat(),  // the recoil cylinders
      P.cyl(0.14, 0.15, 0.5, B({ z: 0.15, rx: Math.PI / 2 }), 14), ...barrel(1.4, 0.115, 0.105, 0.3),              // the 150 mm Type 38
    ]),
  };
}), mats, { turretAt: [0, 1.5, 0.45], gunAt: [0, 0.72, 0.2], muzzle: 1.75, arc: 0.15 });

// ---------------------------------------------------------------- Type 4 Chi-To (75 mm Type 5, 7 wheels, the welded hull)

export const buildSlChiTo = (mats) => rig(once('chito', () => {
  const g = hara({ tx: 1.22, ww: 0.42, wr: 0.32, hw: 0.9, singles: [{ z: 2.15, top: 1.85 }], bogies: [{ a: 1.45, b: 0.75, top: 0.9 }, { a: 0.05, b: -0.65, top: -0.15 }, { a: -1.35, b: -2.05, top: -1.45 }],
    tubes: [[1.85, 0.9], [-0.15, -1.45]], tubeY: 0.77, tubeR: 0.07, drive: { z: 2.85, y: 0.9, r: 0.36 }, idler: { z: -2.75, y: 0.62, r: 0.34 },
    rollers: [2.0, 0.7, -0.6, -1.9], rollerY: 1.16, rollerR: 0.09, pitch: 0.17, teeth: 13 });
  const fl = 1.33, w = 1.43, roof = 1.98;
  const T = [[0, -1.38], [0.72, -1.38], [1.02, -0.85], [1.06, 0.15], [0.86, 0.75], [0.55, 0.94], [0, 0.94]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      lowerHull(-3.15, 2.95, 0.9, 0.45, fl, [[3.2, 0.72, 1.2, 0.86]]),
      // the long welded hull: the sloped glacis, the flat roof, the engine deck aft
      hullOf([up(-3.22, 1.7, 1.38, fl), up(-3.02, roof - 0.08, w, fl), up(-0.9, roof - 0.08, w, fl), up(-0.85, roof, w, fl), up(1.95, roof, w, fl), up(3.05, fl + 0.04, w, fl - 0.01, 0.01)]),
      ...guard(1.22, 0.42, fl + 0.01, 3.05, 3.2, 0.1),
      ...mg(-0.55, 1.68, 2.5, 0, 0.45), P.box(0.45, 0.16, 0.1, B({ x: 0.5, y: 1.72, z: 2.45, rx: -0.4 })),
      P.box(0.3, 0.03, 0.02, { x: 0.5, y: 1.74, z: 2.5, rx: -0.4, color: GLASS }),
      ...pair((s) => headlight(s * 1.15, 1.42, 3.0, false)).flat(), ...spareLinks(0, 1.45, 2.85, 4, 0.42, 1.0, 0.17),
      ...pair((s) => shackle(s * 0.6, 0.75, 3.2)).flat(), ...pair((s) => shackle(s * 0.6, 0.75, -3.2, -1)).flat(),
      ...hatchSq(0.55, roof, 1.6, 0.5, 0.5), ...hatchSq(-0.55, roof, 1.6, 0.5, 0.5),
      ...rivetsLR([w, fl + 0.07, -2.9], [w, fl + 0.07, 2.4], 20), ...rivetsLR([w, roof - 0.08, -0.85], [w, roof - 0.08, 1.9], 10),
      ...grille(0, roof - 0.08, -2.0, 1.6, 1.4, 9), ...pair((s) => grille(s * 1.12, roof - 0.08, -1.95, 0.35, 1.0, 5)).flat(),
      ...pair((s) => tailMuffler(1.6, -3.32, 0.8, 0.12, s * 0.62)).flat(),
      ...pair((s) => tools(s * 1.05 - 0.07, roof - 0.08, -1.0, ['shovel', 'axe'])).flat(), ...roll(0, roof - 0.08, -2.9, 1.4, 0.12),
    ]), 1.5, 0.35),
    turret: grime(merge([
      // the big pentagonal welded turret, the cupola (left), the side hatches, the bustle
      planBody([[0, T], [0.72, shrink(T, 0.95)], [0.82, shrink(T, 0.9)]]),
      ...cupola(-0.42, 0.82, -0.45, 0.27, 0.22), ...hatchSq(0.38, 0.82, -0.5, 0.45, 0.5), ...periscope(0.38, 0.82, 0.25),
      ...pair((s) => P.box(0.04, 0.42, 0.5, B({ x: s * 1.03, y: 0.36, z: -0.4, rz: s * 0.07 }))).flat(),
      ...rivets([-0.5, 0.72, 0.895], [0.5, 0.72, 0.895], 6), ...rivets([-0.6, 0.1, -1.38], [0.6, 0.1, -1.38], 6),
      P.box(0.9, 0.58, 0.1, B({ y: 0.36, z: 0.94 })), ...eyes([[0.7, -1.1], [-0.7, -1.1]], 0.78), ...aerial(0.75, 0.82, -1.1, 0.6),
    ]), 0.9, 0, 0.3),
    gun: merge([P.box(0.72, 0.5, 0.24, B({ z: 0.12 })), P.cyl(0.11, 0.12, 0.55, B({ z: 0.45, rx: Math.PI / 2 }), 12), ...barrel(3.55, 0.058, 0.046, 0.7),   // the 75 mm Type 5
      P.cyl(0.022, 0.022, 0.25, { x: 0.24, y: -0.06, z: 0.3, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 1.98, 0.35], gunAt: [0, 0.38, 0.98], muzzle: 4.25 });

// ---------------------------------------------------------------- Type 5 Chi-Ri (75 mm turret + 37 mm in the hull, 8 wheels)

export const buildSlChiRi = (mats) => rig(once('chiri', () => {
  const g = hara({ tx: 1.3, ww: 0.45, wr: 0.33, hw: 0.98, bogies: [{ a: 2.55, b: 1.82, top: 1.85 }, { a: 1.09, b: 0.36, top: 0.95 }, { a: -0.36, b: -1.09, top: -0.95 }, { a: -1.82, b: -2.55, top: -1.85 }],
    tubes: [[1.85, 0.95], [-0.95, -1.85]], tubeY: 0.8, tubeR: 0.075, drive: { z: 3.35, y: 0.92, r: 0.38 }, idler: { z: -3.3, y: 0.66, r: 0.35 },
    rollers: [2.6, 0.9, -0.9, -2.6], rollerY: 1.2, rollerR: 0.09, pitch: 0.18, teeth: 13 });
  const fl = 1.38, w = 1.53, roof = 2.08;
  const T = [[0, -1.6], [0.8, -1.6], [1.1, -0.95], [1.15, 0.2], [0.95, 0.85], [0.6, 1.02], [0, 1.02]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      lowerHull(-3.65, 3.45, 0.98, 0.48, fl, [[3.7, 0.75, 1.25, 0.94]]),
      hullOf([up(-3.72, 1.75, 1.48, fl), up(-3.5, roof - 0.1, w, fl), up(-1.2, roof - 0.1, w, fl), up(-1.15, roof, w, fl), up(2.4, roof, w, fl), up(3.55, fl + 0.04, w, fl - 0.01, 0.01)]),
      ...guard(1.3, 0.45, fl + 0.01, 3.55, 3.7, 0.1),
      // the 37 mm Type 1 in its box mount in the glacis (left), the driver's visor (right)
      P.box(0.5, 0.42, 0.4, B({ x: -0.55, y: 1.78, z: 2.95 })), P.cyl(0.07, 0.08, 0.3, B({ x: -0.55, y: 1.78, z: 3.25, rx: Math.PI / 2 }), 10),
      ...barrel(1.2, 0.03, 0.026, 3.35, 1.78, -0.55),
      P.box(0.45, 0.16, 0.1, B({ x: 0.55, y: 1.8, z: 2.85, rx: -0.55 })), P.box(0.3, 0.03, 0.02, { x: 0.55, y: 1.81, z: 2.91, rx: -0.55, color: GLASS }),
      ...pair((s) => headlight(s * 1.25, 1.48, 3.5, false)).flat(), ...spareLinks(0.5, 1.55, 3.35, 3, 0.45, 1.0, 0.18),
      ...pair((s) => shackle(s * 0.65, 0.8, 3.7)).flat(), ...pair((s) => shackle(s * 0.65, 0.8, -3.7, -1)).flat(),
      ...hatchSq(0.6, roof, 2.0, 0.5, 0.5), ...hatchSq(-0.6, roof, 1.85, 0.5, 0.5),
      ...rivetsLR([w, fl + 0.07, -3.4], [w, fl + 0.07, 3.0], 22), ...rivetsLR([w, roof - 0.08, -1.15], [w, roof - 0.08, 2.3], 12),
      ...grille(0, roof - 0.1, -2.5, 1.7, 1.6, 10), ...pair((s) => grille(s * 1.2, roof - 0.1, -2.6, 0.35, 1.0, 6)).flat(),
      ...pair((s) => tailMuffler(1.65, -3.82, 0.85, 0.13, s * 0.66)).flat(),
      ...pair((s) => tools(s * 1.1 - 0.13, roof - 0.1, -1.6, ['shovel', 'axe'])).flat(), ...roll(0, roof - 0.1, -3.4, 1.5, 0.12),
    ]), 1.55, 0.35),
    turret: grime(merge([
      planBody([[0, T], [0.78, shrink(T, 0.95)], [0.88, shrink(T, 0.9)]]),
      ...cupola(-0.45, 0.88, -0.55, 0.28, 0.24), ...hatchSq(0.42, 0.88, -0.6, 0.48, 0.52), ...periscope(0.42, 0.88, 0.3), ...periscope(-0.1, 0.88, 0.5),
      ...pair((s) => P.box(0.04, 0.46, 0.55, B({ x: s * 1.12, y: 0.38, z: -0.45, rz: s * 0.07 }))).flat(),
      ...rivets([-0.55, 0.78, 0.975], [0.55, 0.78, 0.975], 7), ...rivets([-0.7, 0.1, -1.6], [0.7, 0.1, -1.6], 7),
      ...rivetsLR([1.1, 0.1, -0.85], [1.143, 0.1, 0.15], 6),
      P.box(1.0, 0.62, 0.1, B({ y: 0.38, z: 1.02 })), ...eyes([[0.75, -1.3], [-0.75, -1.3]], 0.84), ...aerial(0.8, 0.88, -1.3, 0.6),
    ]), 0.9, 0, 0.3),
    gun: merge([P.box(0.8, 0.55, 0.26, B({ z: 0.13 })), P.cyl(0.12, 0.13, 0.6, B({ z: 0.5, rx: Math.PI / 2 }), 12), ...barrel(3.6, 0.06, 0.047, 0.78),
      P.cyl(0.022, 0.022, 0.25, { x: 0.26, y: -0.06, z: 0.3, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 2.08, -0.05], gunAt: [0, 0.4, 1.06], muzzle: 4.4 });

// ---------------------------------------------------------------- Type 5 Na-To (Chi-So chassis: the cab forward, the 75 mm Type 5 on the open rear deck)

export const buildSlNaTo = (mats) => rig(once('nato', () => {
  const g = hara({ tx: 1.02, ww: 0.33, wr: 0.27, hw: 0.75, singles: [{ z: 2.4, top: 2.05 }], bogies: [{ a: 1.65, b: 1.07, top: 1.2 }, { a: 0.25, b: -0.33, top: -0.45 }, { a: -1.2, b: -1.78, top: -1.05 }],
    tubes: [[2.05, 1.2], [-0.45, -1.05]], tubeY: 0.665, tubeR: 0.062, drive: { z: 3.05, y: 0.74, r: 0.3 }, idler: { z: -2.5, y: 0.52, r: 0.28 },
    rollers: [2.2, 0.9, -0.45, -1.7], rollerY: 0.93, rollerR: 0.075, pitch: 0.15 });
  const fl = 1.1, w = 1.17, deck = 1.42;
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      lowerHull(-2.85, 2.7, 0.75, 0.42, fl, [[3.35, 0.62, 0.8, 0.7]]),
      // the hull: the armoured cab forward, the engine deck, the open gun deck aft with its low side walls
      hullOf([up(-2.9, deck, w, fl), up(0.55, deck, w, fl), up(0.6, 1.62, w, fl), up(2.75, 1.62, w, fl), up(3.3, fl + 0.04, w * 0.95, fl - 0.01, 0.01)]),
      planBody([[1.6, [[0, 1.75], [1.0, 1.75], [1.0, 2.75], [0.85, 3.0], [0, 3.0]]], [2.15, [[0, 1.8], [0.92, 1.8], [0.92, 2.6], [0.78, 2.78], [0, 2.78]]]]),  // the cab
      ...visor(0.45, 1.95, 2.95, 0.36), ...visor(-0.45, 1.95, 2.95, 0.36), ...hatchSq(0.4, 2.15, 2.25, 0.45, 0.4), ...hatchSq(-0.4, 2.15, 2.25, 0.45, 0.4),
      ...rivets([-0.8, 2.08, 2.79], [0.8, 2.08, 2.79], 8), ...rivetsLR([1.0, 1.8, 1.82], [1.0, 1.8, 2.72], 5),
      ...grille(0, 1.62, 1.15, 1.4, 0.9, 7),
      ...pair((s) => sidePlate(s * (w - 0.02), [[-2.9, deck], [0.6, deck], [0.6, 1.8], [-2.9, 1.8]])).flat(),          // the gun deck's side walls
      P.box(2.3, 0.03, 3.3, { y: deck + 0.015, z: -1.2, color: DARK }),
      ...pair((s) => [-1.6, -2.4].map((z) => P.box(0.3, 0.35, 0.5, { x: s * 0.82, y: deck + 0.18, z, color: WOOD }))).flat(),
      ...rivetsLR([w + 0.01, 1.74, -2.8], [w + 0.01, 1.74, 0.5], 12), ...rivetsLR([w, fl + 0.06, -2.8], [w, fl + 0.06, 2.6], 18),
      ...guard(1.02, 0.33, fl + 0.01, 2.7, 3.15), ...pair((s) => headlight(s * 0.95, 1.3, 3.15, false)).flat(),
      ...pair((s) => shackle(s * 0.5, 0.66, 3.35)).flat(), ...pair((s) => shackle(s * 0.5, 0.66, -2.92, -1)).flat(),
      ...pair((s) => muffler(s * 1.0, 1.75, 1.2, 0.9, 0.1)).flat(), ...pair((s) => [1.5, 0.9].map((z) => P.box(0.06, 0.1, 0.06, { x: s * 1.0, y: 1.66, z, color: DARK }))).flat(),
      ...tools(-1.0, 1.62, 1.95 - 0.4, ['shovel']),
    ]), 1.3, 0.3),
    turret: grime(merge([
      // the gun's pivot mount and the three-sided shield turning with it
      P.cyl(0.35, 0.4, 0.3, { y: 0.15, color: DARK }, 14), P.box(0.6, 0.5, 0.8, { y: 0.5, z: 0, color: DARK }),
      sidePlate(0, [[0.6, 0.3], [0.7, 0.3], [0.62, 1.4], [0.5, 1.4]], 2.0),
      ...pair((s) => sidePlate(s * 0.98, [[0.65, 0.3], [-0.6, 0.3], [-0.6, 0.95], [0.55, 1.35]])).flat(),
      ...rivets([-0.9, 1.33, 0.55], [0.9, 1.33, 0.55], 9),
    ]), 1.0, 0, 0.3),
    gun: merge([
      P.box(0.4, 0.4, 0.9, { z: -0.35, color: STEEL }),                                                             // the breech and cradle
      ...pair((s) => P.cyl(0.06, 0.06, 1.0, { x: s * 0.12, y: 0.15, z: 0.4, rx: Math.PI / 2, color: STEEL }, 10)).flat(),
      ...barrel(3.9, 0.06, 0.045, 0.1), P.box(0.16, 0.12, 0.22, B({ z: 4.05 })),                                   // the 75 mm Type 5 and its muzzle brake
    ]),
  };
}), mats, { turretAt: [0, 1.42, -1.1], gunAt: [0, 0.9, 0.2], muzzle: 4.2, arc: 0.3 });

// ---------------------------------------------------------------- Type 4 Ha-To (lengthened chassis, the 300 mm Type 4 mortar aft)

export const buildSlHaTo = (mats) => rig(once('hato', () => {
  const g = hara({ tx: 1.2, ww: 0.4, wr: 0.3, hw: 0.9, bogies: [{ a: 2.5, b: 1.85, top: 1.9 }, { a: 1.05, b: 0.4, top: 0.95 }, { a: -0.4, b: -1.05, top: -0.95 }, { a: -1.85, b: -2.5, top: -1.9 }],
    tubes: [[1.9, 0.95], [-0.95, -1.9]], tubeY: 0.74, tubeR: 0.07, drive: { z: 3.25, y: 0.85, r: 0.34 }, idler: { z: -3.15, y: 0.6, r: 0.32 },
    rollers: [2.4, 0.8, -0.8, -2.4], rollerY: 1.1, rollerR: 0.085, pitch: 0.17, teeth: 13 });
  const fl = 1.28, w = 1.38, deck = 1.58, e = 0.65;
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      lowerHull(-3.5, 3.1, 0.9, 0.45, fl, [[3.6, 0.72, 1.1, 0.86]]),
      hullOf([up(-3.55, deck, w, fl), up(0.2, deck, w, fl), up(0.25, 1.85, w, fl), up(2.9, 1.85, w, fl), up(3.5, fl + 0.04, w * 0.95, fl - 0.01, 0.01)]),
      planBody([[1.83, [[0, 1.85], [1.15, 1.85], [1.15, 2.95], [0.95, 3.2], [0, 3.2]]], [2.4, [[0, 2.0], [1.05, 2.0], [1.05, 2.8], [0.88, 2.98], [0, 2.98]]]]),  // the cab
      ...visor(0.5, 2.15, 3.12, 0.4), ...visor(-0.5, 2.15, 3.12, 0.4), ...hatchSq(0.45, 2.4, 2.45, 0.5, 0.45), ...hatchSq(-0.45, 2.4, 2.45, 0.5, 0.45),
      ...rivets([-0.9, 2.32, 2.99], [0.9, 2.32, 2.99], 9),
      ...grille(0, 1.85, 1.0, 1.6, 1.2, 8),
      // the open mortar deck: the low walls, the shell racks, the loading crane
      ...pair((s) => sidePlate(s * (w - 0.02), [[-3.55, deck], [0.2, deck], [0.2, 2.15], [-3.55, 1.95]])).flat(),
      sidePlate(0, [[0.15, deck], [0.25, deck], [0.25, 2.2], [0.15, 2.2]], 2.7),
      P.box(2.6, 0.03, 3.6, { y: deck + 0.015, z: -1.7, color: DARK }),
      ...pair((s) => [-2.6, -3.1].map((z) => P.cyl(0.16, 0.16, 0.6, { x: s * 0.95, y: deck + 0.17, z, rz: Math.PI / 2 - s * 0.0, color: 0x4a4c38 }, 12))).flat(),  // the 300 mm bombs in their racks
      ...pair((s) => P.box(0.06, 0.3, 1.0, { x: s * 0.95, y: deck + 0.15, z: -2.85, color: STEEL })).flat(),
      P.cyl(0.05, 0.06, 1.4, { x: 1.1, y: deck + 0.7, z: -3.3, color: STEEL }, 8), P.box(0.06, 0.06, 0.9, { x: 1.1, y: deck + 1.38, z: -2.9, color: STEEL }),
      ...rivetsLR([w + 0.01, 1.85, -3.4], [w + 0.01, 1.85, 0.1], 12), ...rivetsLR([w, fl + 0.06, -3.3], [w, fl + 0.06, 3.0], 20),
      ...guard(1.2, 0.4, fl + 0.01, 3.1, 3.5), ...pair((s) => headlight(s * 1.1, 1.5, 3.45, false)).flat(),
      ...pair((s) => shackle(s * 0.6, 0.75, 3.6)).flat(), ...pair((s) => shackle(s * 0.6, 0.72, -3.57, -1)).flat(),
      ...pair((s) => muffler(s * 1.25, 1.95, 1.0, 1.3, 0.12)).flat(), ...pair((s) => [1.4, 0.6].map((z) => P.box(0.08, 0.2, 0.08, { x: s * 1.25, y: 1.82, z, color: DARK }))).flat(),
    ]), 1.5, 0.35),
    turret: grime(merge([
      // the mortar's base: the turntable, the heavy trunnion cradle
      P.cyl(0.75, 0.8, 0.2, { y: 0.1, color: DARK }, 18), P.box(1.1, 0.35, 1.1, { y: 0.35, color: DARK }),
      ...pair((s) => P.box(0.12, 0.75, 0.8, B({ x: s * 0.4, y: 0.75, z: 0.1 }))).flat(),
    ]), 1.0, 0, 0.3),
    gun: merge([
      // the 300 mm Type 4 mortar: the short fat barrel with its reinforcing rings, the breech, the recoil cylinders
      tube(0.25, 2.3, 0, 0, -0.5, 0, BODY, e, 0.21, 16), tube(0.27, 0.3, 0, 0, -0.5, 0, STEEL, e, 0.27, 16),
      tube(0.24, 0.12, 0, Math.sin(e) * 2.2 - 0.5 * 0, Math.cos(e) * 2.2 - 0.5, 0, STEEL, e, 0.24, 16),
      ...pair((s) => tube(0.06, 1.3, s * 0.3, 0.05, -0.3, 0, STEEL, e)).flat(),
      P.cyl(0.13, 0.13, 0.95, { rz: Math.PI / 2, color: STEEL }, 12),                                               // the trunnions
    ]),
  };
}), mats, { turretAt: [0, 1.58, -1.7], gunAt: [0, 1.0, 0.1], muzzle: 2.0, arc: 0.4 });

/** An open-topped body: stations [z, w, bottom, top, floor] with walls t thick (a U-section: the end caps close
 * the front and back walls up to the wall tops). lean: how far the wall tops come in. */
const openBody = (stations, t = 0.04) => hullOf(stations.map(([z, w, b, top, floor, lean = 0]) =>
  [z, [[0, b], [w, b], [w, top - (top - b) * 0.45], [w - lean, top], [w - lean - t, top], [w - t - lean * 0.9, top - (top - b) * 0.45], [w - t, floor], [0, floor]]]));
/** Wheels shown fixed on the hull (a half-track's or a carrier's bogies, where the hull's wheels are the tyres). */
const fixedWheels = (g) => g.gear.wheels.map((w) => g.wheel.clone().translate(w.x, w.y, w.z));

// ---------------------------------------------------------------- Type 98 So-Da (Te-Ke chassis: the open armoured carrier)

export const buildSlSoDa = (mats) => rig(once('soda', () => {
  const tx = 0.8, ww = 0.2, hw = 0.58, fl = 0.88;
  const g = hara({ tx, ww, wr: 0.21, hw, bogies: [{ a: 0.78, b: 0.33, top: 0.45 }, { a: -0.35, b: -0.8, top: -0.5 }], tubes: [[0.45, -0.5]], tubeY: 0.54, tubeR: 0.05,
    drive: { z: 1.5, y: 0.52, r: 0.22 }, idler: { z: -1.42, y: 0.29, r: 0.26 }, rollers: [0.55, -0.55], rollerY: 0.74, rollerR: 0.06, pitch: 0.12, teeth: 10 });
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      lowerHull(-1.72, 1.6, hw, 0.33, fl, [[1.85, 0.5, 0.82, hw * 0.9]]),
      // the driver's compartment and engine forward, the open armoured box aft with its rear door
      hullOf([up(0.75, 1.55, 0.9, fl), up(1.2, 1.55, 0.9, fl), up(1.62, 1.08, 0.82, fl - 0.01, 0.02), up(1.7, fl + 0.02, 0.78, fl - 0.02, 0.005)]),
      openBody([[-1.75, 0.9, fl, 1.55, 1.0], [0.78, 0.9, fl, 1.55, 1.0]]),
      P.box(0.48, 0.24, 0.3, B({ x: -0.32, y: 1.62, z: 1.05 })),
      ...grille(0.38, 1.55, 1.0, 0.45, 0.35, 4), ...headlight(0.6, 1.25, 1.5, false),
      ...pair((s) => shackle(s * 0.35, 0.55, 1.85)).flat(), ...guard(tx, ww, fl + 0.01, 1.62, 1.75, 0.1),
      P.box(0.7, 0.5, 0.05, B({ y: 1.25, z: -1.77 })), ...pair((s) => P.box(0.05, 0.1, 0.06, { x: 0.38 * s, y: 1.25 + s * 0.15, z: -1.8, color: STEEL })).flat(),
      ...[-1.25, -0.6, 0.05].map((z) => P.box(0.7, 0.28, 0.45, { x: 0.25, y: 1.14, z, color: WOOD })),              // ammunition boxes in the hold
      P.box(0.5, 0.28, 0.6, { x: -0.38, y: 1.14, z: -0.9, color: WOOD }),
      ...rivetsLR([0.9, 1.5, -1.65], [0.9, 1.5, 1.15], 13), ...rivetsLR([0.9, fl + 0.05, -1.65], [0.9, fl + 0.05, 1.15], 13),
      ...pair((s) => P.box(0.04, 0.06, 0.18, { x: s * 0.92, y: 1.3, z: -0.4, color: DARK })).flat(),              // the vision slits
    ]), 1.0, 0.25),
    turret: merge(hatchSq(-0.32, 1.74, 0.98, 0.36, 0.28)), gun: merge(visor(-0.32, 1.62, 1.2, 0.3)),                 // (no turret: the cab's hatch and visor)
  };
}), mats, { turretAt: [0, 0, 0], gunAt: [0, 0, 0], muzzle: 1.3, recoil: 0 });

// ---------------------------------------------------------------- Type 1 Ho-Ha (half-track: wheels forward, tracks aft, the open angled body)

export const buildSlHoHa = vehicle(() => {
  const g = hara({ tx: 0.82, ww: 0.3, wr: 0.2, hw: 0.55, bogies: [{ a: -0.6, b: -1.05 }, { a: -1.6, b: -2.05 }], tubeY: 0.5,
    drive: { z: -0.12, y: 0.5, r: 0.26 }, idler: { z: -2.72, y: 0.34, r: 0.26 }, rollers: [-0.85, -1.85], rollerY: 0.66, rollerR: 0.06, pitch: 0.13 });
  const top = 1.95;
  return {
    wheels: wheeled([2.05], 0.83, 0.44),
    hull: grime(merge([
      ...g.parts, ...fixedWheels(g),
      ...pair((s) => [P.box(0.07, 0.24, 2.0, B({ x: s * 0.63, y: 0.56, z: -1.35 })), ...rivets([s * 0.67, 0.56, -2.25], [s * 0.67, 0.56, -0.45], 8)]).flat(),  // the leaf-spring girder
      // the chassis and the armoured body: walls leaning in above the waist, open top; the sloped cab plate
      hullOf([[-3.0, [[0, 0.45], [0.55, 0.45], [0.55, 0.92], [0, 0.92]]], [1.6, [[0, 0.45], [0.55, 0.45], [0.55, 0.92], [0, 0.92]]]]),
      openBody([[-3.02, 1.0, 0.88, top, 1.0, 0.16], [1.15, 1.0, 0.88, top, 1.0, 0.16]]),
      sidePlate(0, [[1.15, 0.9], [1.6, 0.9], [1.6, 1.42], [1.2, top], [1.13, top]], 1.96),
      ...pair((s) => [...visor(s * 0.42, 1.65, 1.42, 0.32), ...rivets([s * 0.95, top - 0.05, 1.12], [s * 0.1, top - 0.05, 1.12], 5)]).flat(),
      // the bonnet with the armoured radiator louvres, the front mudguards and lights
      hullOf([[1.55, [[0, 0.62], [0.6, 0.62], [0.6, 1.36], [0.52, 1.44], [0, 1.46]]], [2.85, [[0, 0.62], [0.6, 0.62], [0.6, 1.25], [0.52, 1.32], [0, 1.34]]],
        [3.05, [[0, 0.7], [0.56, 0.7], [0.56, 1.1], [0.48, 1.18], [0, 1.2]]]]),
      ...Array.from({ length: 6 }, (_, k) => P.box(1.0, 0.04, 0.06, { y: 0.78 + k * 0.07, z: 3.07, rx: 0.5, color: DARK })),
      ...grille(0, 1.4, 2.3, 0.8, 0.8, 6),
      ...pair((s) => [P.box(0.4, 0.03, 1.1, B({ x: s * 0.83, y: 0.98, z: 2.05 })), P.box(0.4, 0.03, 0.35, B({ x: s * 0.83, y: 0.88, z: 2.75, rx: 0.5 })),
        P.box(0.4, 0.03, 0.35, B({ x: s * 0.83, y: 0.88, z: 1.36, rx: -0.5 })), P.box(0.3, 0.05, 0.1, { x: s * 0.7, y: 0.95, z: 1.5, color: DARK }),
        ...headlight(s * 0.72, 1.12, 2.62, false)]).flat(),
      ...pair((s) => shackle(s * 0.4, 0.7, 3.06)).flat(),
      // the rear doors, the troops' MG pintles, the tools and stowage on the sides
      ...pair((s) => [P.box(0.6, 0.85, 0.05, B({ x: s * 0.34, y: 1.35, z: -3.05 })), P.box(0.05, 0.1, 0.07, { x: s * 0.1, y: 1.35, z: -3.09, color: STEEL })]).flat(),
      ...[[0.6, 0.6], [-0.75, -2.5]].flatMap(([x, z]) => [P.cyl(0.03, 0.03, 0.4, { x, y: top + 0.1, z, color: STEEL }, 6), tube(0.022, 0.6, x, top + 0.32, z - 0.15, 0), P.box(0.08, 0.1, 0.35, { x, y: top + 0.3, z: z - 0.05, color: STEEL })]),
      ...rivetsLR([1.0, 1.4, -2.9], [1.0, 1.4, 1.0], 14), ...rivetsLR([0.88, top - 0.05, -2.9], [0.88, top - 0.05, 1.0], 14),
      ...tools(0.95, 0.88, -1.4, ['shovel']), ...pair((s) => P.box(0.06, 0.06, 0.15, { x: s * 0.97, y: 1.55, z: -0.5, color: DARK })).flat(),
    ]), 1.0, 0.3),
  };
});

// ---------------------------------------------------------------- Type 1 Ho-Ki (tracked carrier: the cab forward, the troop hold aft)

const hoKiGear = () => hara({ tx: 0.92, ww: 0.3, wr: 0.23, hw: 0.67, bogies: [{ a: 1.35, b: 0.85, top: 0.85 }, { a: 0.25, b: -0.25, top: 0 }, { a: -0.85, b: -1.35, top: -0.85 }],
  tubes: [[0.85, 0.05], [-0.05, -0.85]], tubeY: 0.58, tubeR: 0.055, drive: { z: 2.0, y: 0.6, r: 0.26 }, idler: { z: -1.98, y: 0.44, r: 0.24 },
  rollers: [0.6, -0.6], rollerY: 0.84, rollerR: 0.07, pitch: 0.14 });
const HK = { fl: 0.98, w: 1.07 };
/** The Ho-Ki's lower hull, cab and bonnet (both versions). */
const hoKiFront = () => [
  lowerHull(-2.35, 2.0, 0.67, 0.38, HK.fl, [[2.38, 0.55, 0.85, 0.62]]),
  hullOf([up(0.55, 2.05, HK.w, HK.fl), up(1.45, 2.05, HK.w, HK.fl), up(1.85, 1.5, HK.w, HK.fl), up(2.36, 1.2, HK.w * 0.9, HK.fl - 0.01, 0.03)]),  // the cab, its sloped visor plate, the bonnet
  ...pair((s) => [P.box(0.45, 0.06, 0.2, B({ x: s * 0.45, y: 1.79, z: 1.64, rx: 0.94 })), P.box(0.32, 0.02, 0.03, { x: s * 0.45, y: 1.82, z: 1.665, rx: 0.94, color: GLASS })]).flat(),
  ...grille(0, 1.32, 2.05, 1.2, 0.45, 5), ...pair((s) => headlight(s * 0.8, 1.25, 2.3, false)).flat(), ...pair((s) => shackle(s * 0.4, 0.6, 2.38)).flat(),
  ...rivetsLR([HK.w, 2.0, 0.6], [HK.w, 2.0, 1.4], 5), ...rivetsLR([HK.w, HK.fl + 0.05, -2.25], [HK.w, HK.fl + 0.05, 1.9], 18),
  ...guard(0.92, 0.3, HK.fl + 0.01, 1.9, 2.2, 0.1),
  ...muffler(-0.95, 2.13, 0.95, 0.75, 0.09), ...pair((s) => P.box(0.05, 0.08, 0.05, { x: -0.95, y: 2.07, z: 0.95 + s * 0.25, color: DARK })).flat(),
];

export const buildSlHoKi = (mats) => rig(once('hoki', () => {
  const g = hoKiGear();
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...hoKiFront(),
      openBody([[-2.35, HK.w, HK.fl, 1.85, 1.05], [0.56, HK.w, HK.fl, 1.85, 1.05]]),
      // the canvas tilt over the hold on its bows; the tailgate, the cargo
      stationHull([-2.3, 0.5].map((z) => [z, [[0, 1.8], [1.03, 1.8], [1.03, 2.2], [0.88, 2.42], [0.5, 2.52], [0, 2.55]]]), { color: CANVAS }),
      ...[-2.0, -1.1, -0.2].map((z) => P.box(2.08, 0.03, 0.05, { y: 2.2, z, color: 0x3a3828 })),
      ...pair((s) => P.box(0.03, 0.03, 2.6, { x: s * 1.03, y: 2.05, z: -0.9, color: 0x3a3828 })).flat(),
      P.box(1.8, 0.6, 0.05, B({ y: 1.4, z: -2.38 })), ...pair((s) => P.box(0.06, 0.1, 0.08, { x: s * 0.7, y: 1.6, z: -2.42, color: STEEL })).flat(),
      ...rivetsLR([HK.w, 1.8, -2.25], [HK.w, 1.8, 0.5], 11),
    ]), 1.1, 0.25),
    turret: merge([...hatchSq(0.45, 2.05, 1.0, 0.45, 0.45), ...hatchSq(-0.45, 2.05, 1.0, 0.45, 0.45)]), gun: merge(periscope(0.45, 2.05, 1.3)),   // (no turret: the cab's hatches)
  };
}), mats, { turretAt: [0, 0, 0], gunAt: [0, 0, 0], muzzle: 2.0, recoil: 0 });

// ---------------------------------------------------------------- Type 1 Ho-Ki, armoured (the closed hold, roof hatches, firing ports, the MG pintle)

export const buildSlHoKiArmoured = (mats) => rig(once('hokiarm', () => {
  const g = hoKiGear(), roof = 2.05;
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...hoKiFront(), ...hatchSq(0.45, 2.05, 1.0, 0.45, 0.45), ...hatchSq(-0.45, 2.05, 1.0, 0.45, 0.45),
      // the armoured hold: upright lower sides, the upper plates sloped in, the roof with two big hatches
      hullOf([up(-2.38, roof - 0.05, HK.w, HK.fl), up(0.56, roof, HK.w, HK.fl)].map(([z, pts]) => [z, [pts[0], pts[1], [HK.w, 1.58], [0.84, pts[3][1]], pts[4]]])),
      ...hatchSq(0.42, roof - 0.03, -0.55, 0.55, 0.7), ...hatchSq(-0.42, roof - 0.03, -1.45, 0.55, 0.7),
      ...pair((s) => [-1.9, -1.1, -0.3].map((z) => P.box(0.05, 0.08, 0.14, { x: s * (HK.w + 0.01), y: 1.35, z, color: DARK }))).flat(),         // firing ports
      ...pair((s) => P.box(0.05, 0.06, 0.16, { x: s * 0.97, y: 1.8, z: -0.7, rz: s * 0.68, color: DARK })).flat(),
      ...pair((s) => [P.box(0.75, 0.8, 0.05, B({ x: s * 0.42, y: 1.45, z: -2.4 })), P.box(0.05, 0.1, 0.07, { x: s * 0.1, y: 1.45, z: -2.44, color: STEEL }),
        ...[1.15, 1.75].map((y) => P.box(0.08, 0.08, 0.06, { x: s * 0.78, y, z: -2.43, color: STEEL }))]).flat(),
      ...rivetsLR([HK.w, 1.53, -2.3], [HK.w, 1.53, 0.5], 11), ...rivetsLR([0.86, roof - 0.07, -2.3], [0.86, roof - 0.07, 0.5], 11),
      ...rivets([-0.8, roof - 0.04, 0.53], [0.8, roof - 0.04, 0.53], 7),
      ...tools(0.75, HK.fl, -2.25 + 0.4, ['shovel']).map((p) => p.translate(0.3, 0, 0)), ...aerial(-0.85, roof - 0.04, -2.1, 0.6),
    ]), 1.1, 0.25),
    turret: grime(merge([P.cyl(0.04, 0.05, 0.42, { y: 0.21, color: STEEL }, 8), P.box(0.12, 0.08, 0.3, { y: 0.44, color: STEEL }), P.box(0.4, 0.28, 0.04, B({ y: 0.5, z: 0.25 }))]), 2.5, 0),  // the pintle, the MG's shield
    gun: merge([P.box(0.09, 0.12, 0.45, { color: STEEL }), tube(0.022, 0.6, 0, 0.02, 0.2), tube(0.035, 0.2, 0, 0.02, 0.2, 0, DARK), P.box(0.05, 0.16, 0.12, { y: 0.12, z: 0.02, color: DARK })]),  // the Type 97 MG
  };
}), mats, { turretAt: [0.4, 2.05, -1.95], gunAt: [0, 0.52, 0.0], muzzle: 0.8, recoil: 0.05 });

// ---------------------------------------------------------------- Sumida Type 91 (So-Mo): the long road-rail car, its flanged rail wheels on the sides

export const buildSlSumida = vehicle(() => {
  const r = 0.44, top = 2.3;
  const sec = (z, roof, low = 0.92, w = 0.86) => [z, [[0, low], [w, low], [w, roof - 0.32], [w - 0.16, roof], [0, roof]]];
  return {
    wheels: wheeled([2.2, -0.9, -2.0], 0.9, r),
    hull: grime(merge([
      hullOf([[-3.2, [[0, 0.55], [0.45, 0.55], [0.45, 0.95], [0, 0.95]]], [3.1, [[0, 0.55], [0.45, 0.55], [0.45, 0.95], [0, 0.95]]]]),  // the chassis
      // the tall riveted body, its sloped visor plate forward; the armoured bonnet with its radiator shutters
      hullOf([sec(-3.28, top - 0.1), sec(-3.0, top), sec(1.45, top), sec(1.95, 1.62)]),
      hullOf([[1.9, [[0, 0.78], [0.62, 0.78], [0.62, 1.5], [0.55, 1.58], [0, 1.6]]], [3.2, [[0, 0.8], [0.58, 0.8], [0.58, 1.35], [0.5, 1.42], [0, 1.44]]]]),
      ...Array.from({ length: 7 }, (_, k) => P.box(0.95, 0.045, 0.05, { y: 0.88 + k * 0.075, z: 3.22, rx: 0.45, color: DARK })),
      ...grille(0, 1.42, 2.55, 0.7, 0.8, 5),
      ...pair((s) => [P.box(0.5, 0.06, 0.22, B({ x: s * 0.38, y: 1.83, z: 1.72, rx: 0.86 })), P.box(0.34, 0.02, 0.03, { x: s * 0.38, y: 1.85, z: 1.76, rx: 0.86, color: GLASS })]).flat(),
      // the mudguards, the lights, the flanged rail wheels stowed on the sides, the side door and its slits
      ...pair((s) => [P.box(0.42, 0.03, 1.0, B({ x: s * 0.92, y: 1.0, z: 2.2 })), P.box(0.42, 0.03, 0.35, B({ x: s * 0.92, y: 0.88, z: 2.83, rx: 0.6 })),
        P.box(0.42, 0.03, 0.3, B({ x: s * 0.92, y: 0.9, z: 1.6, rx: -0.5 })), P.box(0.3, 0.03, 1.9, B({ x: s * 0.95, y: 0.95, z: -1.45 })),
        ...headlight(s * 0.72, 1.25, 2.95, false),
        ...[0.65, -0.7].flatMap((z) => [P.cyl(0.36, 0.36, 0.05, { x: s * 0.895, y: 1.45, z, rz: Math.PI / 2, color: STEEL }, 18), P.cyl(0.4, 0.4, 0.02, { x: s * 0.875, y: 1.45, z, rz: Math.PI / 2, color: STEEL }, 18),
          P.cyl(0.08, 0.08, 0.1, { x: s * 0.93, y: 1.45, z, rz: Math.PI / 2, color: DARK }, 10)]),
        P.box(0.04, 0.06, 0.2, { x: s * 0.87, y: 1.95, z: 0.0, color: GLASS }), P.box(0.04, 0.06, 0.2, { x: s * 0.87, y: 1.95, z: -2.2, color: GLASS })]).flat(),
      P.box(0.05, 0.9, 0.55, B({ x: 0.87, y: 1.42, z: -1.6 })), P.box(0.05, 0.05, 0.12, { x: 0.9, y: 1.4, z: -1.45, color: STEEL }),
      ...rivetsLR([0.86, 1.97, -3.1], [0.86, 1.97, 1.4], 18), ...rivetsLR([0.86, 0.98, -3.1], [0.86, 0.98, 1.85], 20), ...rivetsLR([0.62, 1.2, 1.95], [0.58, 1.2, 3.15], 6),
      ...pair((s) => shackle(s * 0.4, 0.7, 3.22)).flat(), P.box(1.6, 0.5, 0.05, B({ y: 1.35, z: -3.3 })), ...hatchSq(0, top, -2.0, 0.6, 0.6),
    ]), 1.0, 0.3),
    turret: { geo: grime(merge([
      planBody([[0, oval(0.55, 0.55, 16, 0, 0.48)], [0.42, oval(0.52, 0.52, 16, 0, 0.45)], [0.48, oval(0.45, 0.45, 16, 0, 0.38)]]),
      ...cupola(0, 0.48, -0.12, 0.18, 0.12), ...ringRivets(0.555, 0.555, 0.05, 16, 0, 0.48),
      P.box(0.3, 0.26, 0.06, B({ y: 0.22, z: 0.49 })),
    ]), 0.8, 0, 0.3), at: [0, top, 0.25] },
    gun: { geo: merge([P.sphere(0.09, B(), 10, 6), ...barrel(0.6, 0.022, 0.02, 0.0), P.cyl(0.04, 0.04, 0.3, { z: 0.15, rx: Math.PI / 2, color: DARK }, 8)]), at: [0, 0.22, 0.52], pitch: 0.03 },
    muzzle: [0, 0, 0.65],
  };
});

// ---------------------------------------------------------------- Type 93 (Hokoku) armoured car: short and tall, the hull MG, the turret aft

export const buildSlType93 = vehicle(() => {
  const r = 0.44, top = 2.12;
  const sec = (z, roof, w = 0.84) => [z, [[0, 0.9], [w, 0.9], [w, 1.6], [w - 0.2, roof], [0, roof]]];
  return {
    wheels: wheeled([1.55, -0.8, -1.7], 0.86, r),
    hull: grime(merge([
      hullOf([[-2.35, [[0, 0.55], [0.42, 0.55], [0.42, 0.95], [0, 0.95]]], [2.5, [[0, 0.55], [0.42, 0.55], [0.42, 0.95], [0, 0.95]]]]),
      hullOf([sec(-2.42, top - 0.12), sec(-2.2, top), sec(0.95, top), sec(1.35, 1.55)]),
      hullOf([[1.3, [[0, 0.78], [0.62, 0.78], [0.62, 1.45], [0.52, 1.55], [0, 1.56]]], [2.55, [[0, 0.82], [0.55, 0.82], [0.55, 1.28], [0.46, 1.36], [0, 1.38]]]]),
      ...Array.from({ length: 6 }, (_, k) => P.box(0.9, 0.045, 0.05, { y: 0.9 + k * 0.075, z: 2.57, rx: 0.45, color: DARK })),
      ...mg(-0.3, 1.82, 1.15, 0, 0.45), P.box(0.4, 0.06, 0.2, B({ x: 0.32, y: 1.86, z: 1.12, rx: 0.9 })), P.box(0.3, 0.02, 0.03, { x: 0.32, y: 1.88, z: 1.16, rx: 0.9, color: GLASS }),
      ...pair((s) => [P.box(0.42, 0.03, 0.9, B({ x: s * 0.88, y: 1.0, z: 1.55 })), P.box(0.42, 0.03, 0.4, B({ x: s * 0.88, y: 0.86, z: 2.15, rx: 0.65 })),
        P.box(0.3, 0.03, 1.75, B({ x: s * 0.93, y: 0.95, z: -1.25 })),
        P.cyl(0.13, 0.11, 0.2, { x: s * 0.82, y: 1.2, z: 2.0, rx: Math.PI / 2, color: STEEL }, 12), P.cyl(0.11, 0.11, 0.02, { x: s * 0.82, y: 1.2, z: 2.11, rx: Math.PI / 2, color: 0xa8a898 }, 12),
        P.box(0.06, 0.2, 0.06, { x: s * 0.82, y: 1.07, z: 2.0, color: STEEL }),
        P.box(0.04, 0.06, 0.2, { x: s * 0.85, y: 1.45, z: 0.6, color: GLASS })]).flat(),
      // the spare wheel on the right side, the door on the left, the rivets
      P.cyl(0.4, 0.4, 0.2, { x: 0.96, y: 1.32, z: -0.2, rz: Math.PI / 2, color: 0x1e1e1c, surf: 'rubber' }, 18), P.cyl(0.25, 0.25, 0.22, { x: 0.96, y: 1.32, z: -0.2, rz: Math.PI / 2, color: DARK }, 14),
      P.box(0.05, 0.85, 0.55, B({ x: -0.85, y: 1.35, z: -0.4 })), P.box(0.05, 0.05, 0.12, { x: -0.88, y: 1.35, z: -0.25, color: STEEL }),
      ...rivetsLR([0.84, 1.56, -2.3], [0.84, 1.56, 0.9], 13), ...rivetsLR([0.84, 0.97, -2.3], [0.84, 0.97, 1.3], 14),
      ...pair((s) => shackle(s * 0.38, 0.72, 2.58)).flat(), P.box(1.4, 0.45, 0.05, B({ y: 1.3, z: -2.45 })),
    ]), 1.0, 0.3),
    turret: { geo: grime(merge([
      planBody([[0, oval(0.58, 0.6, 16, 0, 0.52)], [0.42, oval(0.53, 0.55, 16, 0, 0.47)], [0.5, oval(0.45, 0.47, 16, 0, 0.4)]]),
      ...cupola(-0.05, 0.5, -0.1, 0.22, 0.2), ...ringRivets(0.585, 0.605, 0.05, 16, 0, 0.52),
      P.box(0.32, 0.28, 0.06, B({ y: 0.22, z: 0.52 })), ...mg(Math.sin(2.5) * 0.56, 0.24, Math.cos(2.5) * 0.58, 2.5, 0.4),
    ]), 0.8, 0, 0.3), at: [0, top, -0.85] },
    gun: { geo: merge([P.sphere(0.09, B(), 10, 6), ...barrel(0.65, 0.022, 0.02, 0.0), P.cyl(0.04, 0.04, 0.3, { z: 0.15, rx: Math.PI / 2, color: DARK }, 8)]), at: [0, 0.22, 0.55], pitch: 0.03 },
    muzzle: [0, 0, 0.7],
  };
});

// ---------------------------------------------------------------- Type 4 40 cm rocket: the inclined launch trough on its skids, the rocket in it

export const buildSlRocket40 = (mats) => {
  const root = new THREE.Group();
  const e = 0.6, y0 = 0.42, z0 = -1.6, L = 3.6;
  const at = (d, h = 0) => [y0 + Math.sin(e) * d + Math.cos(e) * h, z0 + Math.cos(e) * d - Math.sin(e) * h];   // a point d along the trough, h above its floor
  const mid = at(L / 2), tip = at(L - 0.2), tail = at(0.6, 0.27);
  meshAdder(root)(grime(merge([
    // the base: two skids and their cross beams, the rear pivot block
    ...pair((s) => P.box(0.16, 0.18, 3.8, { x: s * 0.6, y: 0.09, z: 0, color: WOOD })).flat(),
    ...[-1.6, -0.2, 1.4].map((z) => P.box(1.5, 0.12, 0.18, { y: 0.24, z, color: STEEL })),
    P.box(0.8, 0.2, 0.3, { y: 0.38, z: -1.6, color: STEEL }),
    // the trough: the floor and the two side rails along the slope, the cross bars under it
    ...pair((s) => P.box(0.08, 0.05, L, B({ x: s * 0.3, y: mid[0], z: mid[1], rx: -e }))).flat(),
    ...pair((s) => P.box(0.06, 0.12, L, B({ x: s * 0.17, y: at(L / 2, 0.08)[0], z: at(L / 2, 0.08)[1], rx: -e }))).flat(),
    ...[0.3, 1.2, 2.1, 3.0, 3.5].map((d) => P.box(0.7, 0.08, 0.08, { y: at(d, 0.0)[0], z: at(d, 0.0)[1], rx: -e, color: STEEL })),
    // the front A-frame legs with their elevating screws, the braces back to the skids
    ...pair((s) => [strut(s * 0.36, [1.4, 0.3], [tip[1], tip[0] - 0.1], 0.1, 0.1, STEEL), strut(s * 0.36, [-0.2, 0.3], [tip[1] - 0.15, tip[0] - 0.2], 0.08, 0.08, STEEL),
      P.cyl(0.04, 0.04, 0.5, { x: s * 0.42, y: tip[0] - 0.35, z: tip[1] + 0.02, color: STEEL }, 8)]).flat(),
    P.box(1.0, 0.08, 0.1, { y: tip[0] - 0.1, z: tip[1] - 0.05, color: STEEL }),
    // the 40 cm rocket: the fat body, the blunt ogive head, the venturi plate at the tail
    tube(0.2, 1.25, 0, tail[0], tail[1], 0, 0x4a4c38, e, 0.2, 16),
    tube(0.2, 0.42, 0, tail[0] + Math.sin(e) * 1.25, tail[1] + Math.cos(e) * 1.25, 0, 0x4a4c38, e, 0.05, 16),
    tube(0.205, 0.06, 0, tail[0] - Math.sin(e) * 0.03, tail[1] - Math.cos(e) * 0.03, 0, STEEL, e, 0.205, 16),
    ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2; return tube(0.04, 0.06, Math.cos(a) * 0.12, tail[0] - Math.sin(e) * 0.07 + Math.sin(a) * 0.12 * Math.cos(e), tail[1] - Math.cos(e) * 0.07 - Math.sin(a) * 0.12 * Math.sin(e), 0, 0x1a1a18, e); }),
    ...[0.3, 0.9].map((d) => tube(0.208, 0.04, 0, tail[0] + Math.sin(e) * d, tail[1] + Math.cos(e) * d, 0, STEEL, e, 0.208, 16)),
    // the firing cable's reel and the battery box by the base
    P.cyl(0.18, 0.18, 0.2, { x: 1.0, y: 0.2, z: -1.2, rz: Math.PI / 2, color: DARK }, 12), P.box(0.3, 0.25, 0.4, { x: -0.82, y: 0.305, z: -1.1, color: 0x3c4030 }),
    P.box(0.5, 0.04, 0.04, { x: 0.75, y: 0.2, z: -1.2, color: STEEL }),
  ]), 0.8, 0.2), mats.body);
  return { root };
};

// ---------------------------------------------------------------- Type 45 240 mm howitzer on its firing platform

export const buildSlType45 = (mats) => {
  const root = new THREE.Group();
  const e = 0.7, ty = 1.7, tz = -0.3;                                  // elevation, the trunnions' height and place
  const ax = (d, h = 0) => [ty + Math.sin(e) * d + Math.cos(e) * h, tz + Math.cos(e) * d - Math.sin(e) * h];   // along the bore from the trunnions
  const b0 = ax(-1.0), m = ax(2.2);
  meshAdder(root)(grime(merge([
    // the platform: the timber bed in a steel frame, the circular race the top carriage turns on
    P.box(4.2, 0.22, 4.2, { y: 0.11, color: WOOD }), ...[-1.4, 0, 1.4].map((z) => P.box(4.3, 0.06, 0.12, { y: 0.24, z, color: STEEL })),
    ...pair((s) => P.box(0.12, 0.06, 4.3, { x: s * 2.1, y: 0.24, color: STEEL })).flat(),
    P.cyl(1.5, 1.55, 0.16, { y: 0.3, color: STEEL }, 28), P.cyl(1.3, 1.3, 0.12, { y: 0.42, color: DARK }, 28),
    ...Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return P.cyl(0.05, 0.05, 0.08, { x: Math.sin(a) * 1.42, y: 0.42, z: Math.cos(a) * 1.42, color: STEEL }, 6); }),
    // the top carriage: the base plate, the two tall side cheeks with the toothed elevating arcs, the trunnion caps
    P.box(1.6, 0.2, 2.4, B({ y: 0.58, z: -0.2 })),
    ...pair((s) => [sidePlate(s * 0.62, [[1.0, 0.65], [-1.4, 0.65], [-1.4, 1.2], [-0.8, 2.0], [0.2, 2.05], [0.9, 1.3]], 0.1),
      P.cyl(0.2, 0.2, 0.16, { x: s * 0.72, y: ty, z: tz, rz: Math.PI / 2, color: STEEL }, 14),
      ...Array.from({ length: 9 }, (_, k) => { const a = -0.5 + k * 0.17; return P.box(0.05, 0.07, 0.07, { x: s * 0.7, y: ty - Math.cos(a) * 0.95, z: tz - Math.sin(a) * 0.95, color: STEEL }); }),
      P.cyl(0.18, 0.18, 0.04, { x: s * 0.72, y: 1.1, z: -0.9, rz: Math.PI / 2, color: STEEL }, 12)]).flat(),        // the elevating hand wheels
    ...rivetsLR([0.68, 0.8, -1.3], [0.68, 0.8, 0.85], 9),
    // the cradle and the barrel: the breech ring, the 240 mm tube, the recoil cylinders over it
    P.box(0.7, 0.4, 0.4, { y: ty, z: tz, color: DARK }),
    tube(0.33, 0.5, 0, b0[0], b0[1], 0, STEEL, e, 0.33, 18),
    tube(0.27, 3.2, 0, ax(-0.5)[0], ax(-0.5)[1], 0, BODY, e, 0.21, 18),
    tube(0.25, 0.12, 0, m[0], m[1], 0, BODY, e, 0.25, 18),
    ...pair((s) => tube(0.08, 1.9, s * 0.2, ax(-0.7, 0.34)[0], ax(-0.7, 0.34)[1], 0, STEEL, e)).flat(),
    tube(0.13, 1.6, 0, ax(-0.6, -0.3)[0], ax(-0.6, -0.3)[1], 0, STEEL, e),
    P.box(0.22, 0.42, 0.15, { y: ax(-0.6, 0.15)[0], z: ax(-0.6, 0.15)[1], rx: -e, color: STEEL }),
    // the loading crane at the rear with a shell in its tongs; the shell tray and the ready rounds on the platform
    P.cyl(0.07, 0.09, 2.5, { x: 1.4, y: 1.45, z: -1.6, color: STEEL }, 8), P.box(0.08, 0.1, 1.3, { x: 1.4, y: 2.65, z: -1.0, color: STEEL }),
    strut(1.4, [-1.55, 2.0], [-0.95, 2.62], 0.06, 0.06, STEEL),
    P.cyl(0.012, 0.012, 0.85, { x: 1.4, y: 2.18, z: -0.45, color: STEEL }, 4),
    P.cyl(0.12, 0.12, 0.6, { x: 1.4, y: 1.48, z: -0.45, color: 0x4a4c38 }, 12), P.cone(0.12, 0.25, { x: 1.4, y: 1.9, z: -0.45, color: 0x4a4c38 }, 12),
    P.box(0.35, 0.08, 1.2, { x: 0, y: 0.86, z: -1.75, rx: 0.25, color: STEEL }),
    ...[-0.7, -0.4, -0.1].map((x) => P.cyl(0.12, 0.12, 0.85, { x: x - 0.9, y: 0.37, z: 1.45, rx: Math.PI / 2, color: 0x4a4c38 }, 12)),
    ...pair((s) => P.box(0.05, 0.12, 0.3, { x: -1.3 + s * 0.4, y: 0.3, z: 1.45, color: WOOD })).flat(),
  ]), 0.8, 0.2), mats.body);
  return { root };
};
