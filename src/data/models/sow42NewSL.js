// State of War: 1942's Pan-Asian (Imperial Japanese) additions: the Type 4 30 cm rocket, the rocket half-track and
// rocket tank, the amphibious tanks (Ka-Mi, Ka-Chi, To-Ku), the flying bombs on their launch ramps, the ballistic
// rockets on their erector trailers, and the flying bomb and ballistic rocket in flight. Metres, z forward, y up,
// +x the right side, the ground at y = 0. The rocket weapons past the Type 4s are invented: plausible late-war
// Japanese engineering, each visibly its own. No national markings.
import * as THREE from 'three';
import { P, part, merge, pair, grime } from '../units/geometry.js';
import { stationHull, roadWheelGeometry, meshAdder } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { STEEL, DARK, GLASS, WOOD, RUBBER, C, trackBelt, sprocket, hatch, hatchSq, periscope, headlight, shackle, grille, tools, roll, aerial } from './sow42Detail.js';
import { body, surface, fin } from './airKit.js';
import { buildSlHoHa, buildSlChiHe } from './sow42TanksSL.js';

const BODY = 0x6a6a4a;
const AMMO = 0x35372f;
const HOLE = 0x141414;
const PI = Math.PI;
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const B = (o = {}) => ({ color: BODY, ...C, ...o });
const camo = (color) => (color === BODY ? C : {});

// ---------------------------------------------------------------- helpers (copied from sow42TanksSL / sow42GunsSL)

/** A cylinder of radius r from (x, y, z) running len along heading t and pitch e (r at the start, r2 at the end). */
const tube = (r, len, x, y, z, t = 0, color = STEEL, e = 0, r2 = r, n = 8) => {
  const g = new THREE.CylinderGeometry(r2, r, len, n);
  g.rotateX(PI / 2); g.rotateX(-e); g.rotateY(t);
  const c = Math.cos(e);
  return part(g, { x: x + Math.sin(t) * c * len / 2, y: y + Math.sin(e) * len / 2, z: z + Math.cos(t) * c * len / 2, color, ...camo(color) });
};
/** A bar between two side-view points [z, y] at x. */
const strut = (x, a, b, w = 0.06, h = 0.08, color = DARK) => {
  const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy);
  return P.box(w, h, L + h * 0.5, { x, y: (a[1] + b[1]) / 2, z: (a[0] + b[0]) / 2, rx: -Math.atan2(dy, dz), color, ...camo(color) });
};
const orient = (g, a, b, color) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz))); g.rotateY(Math.atan2(dx, dz));
  return part(g, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, color, ...camo(color) });
};
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
/** A box girder w wide, h deep from a to b ([x, y, z]). */
const beam = (a, b, w, h, color = BODY) => orient(new THREE.BoxGeometry(w, h, dist(a, b) + Math.min(w, h) * 0.5), a, b, color);
/** A round bar from a to b. */
const rod = (a, b, r, color = STEEL, n = 8, r2 = r) => orient(new THREE.CylinderGeometry(r2, r, dist(a, b), n).rotateX(PI / 2), a, b, color);
/** A point (x, y, z) of a frame pitched up by e about `at`, in world space. */
const W = (e, at) => (x, y, z) => [x + at[0], at[1] + y * Math.cos(e) + z * Math.sin(e), at[2] - y * Math.sin(e) + z * Math.cos(e)];
/** Parts built along z, pitched up by e and moved to `at`. */
const aim = (parts, e, at) => merge(parts).rotateX(-e).translate(...at);
const hullOf = (stations, o = {}) => stationHull(stations, B(o));
const planBody = (levels, o = {}) => stationHull(levels, B(o), 'y');
const shrink = (pts, k, kz = k) => pts.map(([x, z]) => [x * k, z * kz]);
const oval = (w, l, n = 14, cz = 0) => Array.from({ length: n }, (_, k) => { const t = PI * (1 - k / (n - 1)); return [k === 0 || k === n - 1 ? 0 : Math.sin(t) * w, cz + Math.cos(t) * l]; });
const rivets = (a, b, n, r = 0.022) => Array.from({ length: n }, (_, k) => {
  const t = n === 1 ? 0.5 : k / (n - 1);
  return P.sphere(r, B({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t }), 6, 4);
});
const rivetsLR = (a, b, n, r) => pair((s) => rivets([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], n, r)).flat();
const mg = (x, y, z, t = 0, len = 0.5) => [P.sphere(0.09, B({ x, y, z }), 10, 6), tube(0.022, len, x, y, z, t), tube(0.035, 0.18, x, y, z, t, DARK)];
const barrel = (L, r, r2 = r * 0.85, z0 = 0) => [P.cyl(r2, r, L, B({ z: z0 + L / 2, rx: PI / 2 }), 12), P.cyl(r2 * 1.25, r2 * 1.25, 0.08, B({ z: z0 + L - 0.04, rx: PI / 2 }), 12)];
/** A low cylindrical cupola with vision slits. */
const cupola = (x, y, z, r = 0.22, h = 0.2) => [P.cyl(r * 0.94, r, h, B({ x, y: y + h / 2, z }), 14),
  ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * PI * 2; return P.box(0.1, 0.03, 0.03, { x: x + Math.sin(a) * r * 0.98, y: y + h * 0.6, z: z + Math.cos(a) * r * 0.98, ry: a, color: GLASS }); }),
  ...hatch(x, y + h, z, r * 0.75)];
/** A tyre and its disc wheel, axis along x. */
const tyre = (x, y, z, r, w) => [P.cyl(r, r, w, { x, y, z, rz: PI / 2, color: RUBBER, surf: 'rubber' }, 16), P.cyl(r * 0.62, r * 0.62, w + 0.03, { x, y, z, rz: PI / 2, color: STEEL }, 12),
  P.cyl(r * 0.2, r * 0.2, w + 0.08, { x, y, z, rz: PI / 2, color: DARK }, 8)];
/** A static model: one mesh. */
const statics = (key, make, clean = 1, dirty = 0.15) => (mats) => {
  const root = new THREE.Group();
  meshAdder(root)(once(key, () => grime(merge(make().flat(Infinity)), clean, dirty, 0.8)), mats.body);
  return { root };
};
/** A model's static parts added to another builder's hull. */
const plus = (build, extra) => (mats) => { const r = build(mats); meshAdder(r.root.children[0] || r.root)(once(extra.name + build.name, () => grime(merge(extra().flat(Infinity)), 1.0, 0.3)), mats.body); return r; };

/** The Hara running gear (copied from sow42TanksSL): bogies on bell cranks, the horizontal spring tubes. */
function hara({ tx, ww, wr, hw, bogies = [], singles = [], tubes = [], tubeY, tubeR = 0.065, drive, idler, rollers = [], rollerY, rollerR = 0.08, pitch = 0.15, teeth = 12 }) {
  const wy = wr + 0.05;
  const wheels = [...bogies.flatMap((b) => [b.a, b.b]), ...singles.map((q) => q.z)].sort((a, b) => b - a);
  const [front, rear] = drive.z > idler.z ? [drive, idler] : [idler, drive];
  const belt = [{ z: rear.z, y: rear.y, r: rear.r }, ...wheels.slice().reverse().map((z) => ({ z, y: wy, r: wr + 0.03 })), { z: front.z, y: front.y, r: front.r },
    ...rollers.map((z) => ({ z, y: rollerY, r: rollerR + 0.03 }))];
  const xb = tx - ww / 2 - 0.045, xt = tx - ww / 2 + 0.02;
  const parts = pair((s) => [
    ...trackBelt(s * tx, belt, { width: ww, pitch }),
    ...sprocket(s * tx, drive.y, drive.z, drive.r, ww, teeth), ...sprocket(s * tx, idler.y, idler.z, idler.r * 0.92, ww * 0.9),
    tube(drive.r * 0.42, tx - hw + 0.05, s * (hw - 0.05), drive.y, drive.z, s * PI / 2, DARK, 0, drive.r * 0.42, 10),
    strut(s * xb, [idler.z, idler.y], [idler.z + Math.sign(-idler.z) * 0.3, idler.y + 0.12], 0.08, 0.1),
    P.box(xb - hw + 0.06, 0.12, 0.12, { x: s * (hw + xb) / 2, y: idler.y + 0.12, z: idler.z + Math.sign(-idler.z) * 0.3, color: DARK }),
    P.cyl(0.05, 0.05, tx - xb + 0.04, { x: s * (xb + tx) / 2, y: idler.y, z: idler.z, rz: PI / 2, color: STEEL }, 8),
    ...bogies.flatMap((b) => { const c = (b.a + b.b) / 2, top = b.top ?? c; return [
      P.box(0.07, 0.11, Math.abs(b.a - b.b) + 0.12, { x: s * xb, y: wy, z: c, color: DARK }),
      ...[b.a, b.b].map((z) => P.cyl(0.045, 0.045, ww / 2 + 0.06, { x: s * (xb + ww / 4), y: wy, z, rz: PI / 2, color: STEEL }, 8)),
      strut(s * xb, [c, wy], [top, tubeY], 0.07, 0.12),
      P.cyl(0.07, 0.07, xb - hw + 0.08, { x: s * (hw + xb) / 2, y: (wy + tubeY) / 2, z: (c + top) / 2, rz: PI / 2, color: DARK }, 10),
    ]; }),
    ...singles.flatMap((q) => [strut(s * xb, [q.z, wy], [q.top, tubeY], 0.07, 0.1),
      P.cyl(0.045, 0.045, ww / 2 + 0.06, { x: s * (xb + ww / 4), y: wy, z: q.z, rz: PI / 2, color: STEEL }, 8),
      P.cyl(0.06, 0.06, xb - hw + 0.08, { x: s * (hw + xb) / 2, y: (wy + tubeY) / 2, z: (q.z + q.top) / 2, rz: PI / 2, color: DARK }, 10)]),
    ...tubes.flatMap(([z1, z2]) => [P.cyl(tubeR, tubeR, Math.abs(z1 - z2), B({ x: s * xt, y: tubeY, z: (z1 + z2) / 2, rx: PI / 2 }), 12),
      ...[z1, z2].map((z) => P.cyl(tubeR + 0.018, tubeR + 0.018, 0.06, { x: s * xt, y: tubeY, z: z + Math.sign((z1 + z2) / 2 - z) * 0.03, rx: PI / 2, color: DARK }, 12)),
      ...[0.33, 0.67].map((k) => P.box(xt - hw + 0.05, 0.05, 0.05, { x: s * (hw + xt) / 2, y: tubeY + tubeR * 0.7, z: z1 + (z2 - z1) * k, color: DARK }))]),
    ...rollers.flatMap((z) => [P.cyl(rollerR, rollerR, ww * 0.55, { x: s * tx, y: rollerY, z, rz: PI / 2, color: DARK }, 12),
      P.cyl(0.035, 0.035, tx - hw + 0.05, { x: s * (hw + tx) / 2, y: rollerY, z, rz: PI / 2, color: STEEL }, 8)]),
  ]).flat();
  return { parts, gear: { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr }, wheel: roadWheelGeometry(wr, ww * 0.8, DARK, 0, 0.16) };
}

// ================================================================ Type 4 30 cm rocket: twin launch troughs on a timber sled

export const buildSlT4Rocket30 = statics('t4r30', () => {
  const e = 0.52, y0 = 0.42, z0 = -1.7, L = 3.3;
  const at = (d, h = 0) => [y0 + Math.sin(e) * d + Math.cos(e) * h, z0 + Math.cos(e) * d - Math.sin(e) * h];
  const mid = at(L / 2), legTop = at(2.85, -0.05), braceTop = at(2.0, -0.05);
  const RK = 0x4a4c38;
  return [
    // the sled: two timber skids, the steel cross beams, the rear pivot block
    ...pair((s) => P.box(0.18, 0.18, 4.0, { x: s * 0.78, y: 0.09, color: WOOD })),
    ...[-1.7, -0.3, 1.1, 1.75].map((z) => P.box(1.8, 0.1, 0.16, { y: 0.23, z, color: STEEL })),
    P.box(1.4, 0.22, 0.34, { y: 0.36, z: z0, color: STEEL }), ...pair((s) => P.cyl(0.08, 0.08, 0.12, { x: s * 0.74, y: 0.42, z: z0, rz: PI / 2, color: DARK }, 10)),
    // the two troughs: floor and side walls along the slope, joined by the cross bars underneath
    ...pair((s) => [
      P.box(0.36, 0.03, L, B({ x: s * 0.36, y: mid[0], z: mid[1], rx: -e })),
      ...pair((t) => P.box(0.03, 0.2, L, B({ x: s * 0.36 + t * 0.18, y: at(L / 2, 0.1)[0], z: at(L / 2, 0.1)[1], rx: -e }))),
      ...[0.6, 1.6, 2.6].map((d) => P.box(0.42, 0.04, 0.06, { x: s * 0.36, y: at(d, 0.2)[0], z: at(d, 0.2)[1], rx: -e, color: STEEL })),   // the hold-down straps
    ]).flat(),
    ...[0.15, 1.1, 2.1, 2.85, 3.25].map((d) => P.box(1.2, 0.07, 0.08, { y: at(d, -0.04)[0], z: at(d, -0.04)[1], rx: -e, color: STEEL })),
    // the front legs to the skids with their elevating screws, the braces
    ...pair((s) => [strut(s * 0.62, [1.6, 0.24], [legTop[1], legTop[0]], 0.1, 0.1, STEEL), strut(s * 0.62, [-0.3, 0.24], [braceTop[1], braceTop[0]], 0.07, 0.07, STEEL),
      P.cyl(0.035, 0.035, 0.6, { x: s * 0.5, y: legTop[0] - 0.3, z: legTop[1] + 0.05, color: STEEL }, 8), P.cyl(0.1, 0.1, 0.03, { x: s * 0.5, y: legTop[0] - 0.55, z: legTop[1] + 0.05, color: DARK }, 10)]).flat(),
    P.box(1.3, 0.08, 0.1, { y: legTop[0] - 0.02, z: legTop[1], color: STEEL }),
    // the rockets: the body, the ogive head with its fuze, the venturi ring at the tail, the driving bands
    ...pair((s) => { const t = at(0.4, 0.17), h = at(1.7, 0.17); return [
      tube(0.15, 1.3, s * 0.36, t[0], t[1], 0, RK, e, 0.15, 16),
      tube(0.15, 0.42, s * 0.36, h[0], h[1], 0, RK, e, 0.045, 16),
      tube(0.045, 0.08, s * 0.36, h[0] + Math.sin(e) * 0.42, h[1] + Math.cos(e) * 0.42, 0, STEEL, e, 0.03, 8),
      tube(0.155, 0.06, s * 0.36, t[0] - Math.sin(e) * 0.04, t[1] - Math.cos(e) * 0.04, 0, STEEL, e, 0.155, 16),
      ...[0.35, 0.95].map((d) => tube(0.158, 0.04, s * 0.36, t[0] + Math.sin(e) * d, t[1] + Math.cos(e) * d, 0, STEEL, e, 0.158, 16)),
    ]; }).flat(),
    // a spare rocket on its timber chocks, the firing cable to the exploder
    ...[-0.4, 0.6].map((z) => P.box(0.4, 0.12, 0.12, { x: 1.5, y: 0.06, z, color: WOOD })),
    P.cyl(0.15, 0.15, 1.3, { x: 1.5, y: 0.27, z: 0, rx: PI / 2, color: RK }, 16), P.cyl(0.045, 0.15, 0.42, { x: 1.5, y: 0.27, z: 0.86, rx: PI / 2, color: RK }, 16),
    P.cyl(0.155, 0.155, 0.06, { x: 1.5, y: 0.27, z: -0.66, rx: PI / 2, color: STEEL }, 16),
    P.box(0.22, 0.16, 0.14, { x: -1.3, y: 0.08, z: -1.75, color: DARK }), rod([-0.2, 0.36, -1.75], [-1.2, 0.05, -1.75], 0.012, 0x1a1a18),
  ];
}, 1.2, 0.05);

// ================================================================ Type 4 rocket half-track: a two-tier launch frame in the Ho-Ha's open body

export const buildSlRocketHalfTrack = plus(buildSlHoHa, function rhtFrame() {
  const e = 0.42, len = 2.8, pv = [0, 1.55, -2.45], w = W(e, pv);
  const xs = [-0.45, -0.15, 0.15, 0.45], tiers = [0, 0.38];
  return [
    // the pedestal on the floor with its trunnions, the elevating A-frame and screw up to the frame
    P.box(1.1, 0.55, 0.4, B({ y: 1.275, z: pv[2] })), ...pair((s) => P.cyl(0.08, 0.08, 0.12, { x: s * 0.6, y: pv[1], z: pv[2], rz: PI / 2, color: STEEL }, 10)),
    ...pair((s) => [beam([s * 0.55, 1.0, -0.7], w(s * 0.55, -0.1, 2.1), 0.1, 0.1, BODY), beam([s * 0.55, 1.0, -1.3], w(s * 0.55, -0.1, 2.1), 0.06, 0.06, STEEL)]).flat(),
    P.box(1.2, 0.08, 0.14, { y: 1.04, z: -0.7, color: STEEL }), P.box(1.2, 0.08, 0.1, { y: 1.04, z: -1.3, color: STEEL }),
    aim([
      ...pair((s) => P.box(0.08, 0.6, len, B({ x: s * 0.6, y: 0.2, z: len / 2 }))),                   // the side plates of the frame
      ...[0.1, 1.4, 2.7].flatMap((z) => tiers.map((y) => P.box(1.2, 0.06, 0.1, B({ y: y - 0.05, z })))),
      ...xs.flatMap((x) => tiers.map((y) => P.box(0.1, 0.06, len, { x, y, z: len / 2, color: STEEL }))), // the rails
      // the Type 4 20 cm rockets: the fat body, the head, the spin venturis at the tail
      ...xs.flatMap((x) => tiers.flatMap((y) => [
        P.cyl(0.1, 0.1, 1.0, { x, y: y + 0.13, z: 1.3, rx: PI / 2, color: AMMO }, 12),
        P.cyl(0.035, 0.1, 0.3, { x, y: y + 0.13, z: 1.95, rx: PI / 2, color: AMMO }, 12),
        P.cyl(0.104, 0.104, 0.05, { x, y: y + 0.13, z: 0.82, rx: PI / 2, color: STEEL }, 12),
        P.box(0.05, 0.08, 0.18, { x, y: y + 0.06, z: 1.6, color: STEEL }),                                 // the rail shoe
      ])),
      P.box(1.25, 0.04, 0.35, { y: 0.2, z: -0.02, color: STEEL }),                                         // the blast deflector at the back
    ], e, pv),
  ];
});

// ================================================================ Type 5 rocket tank: the Chi-He with an armoured six-tube launcher box for its turret

const RT = (() => {
  const e = 0.2, pv = [0, 0.5, -0.35];
  const xs = [-0.5, 0, 0.5], ys = [0.18, -0.18], zf = 2.0, zr = -0.5;
  return () => merge([
    // the turntable: the race, the two trunnion cheeks, the elevating screw
    P.cyl(0.78, 0.82, 0.16, B({ y: 0.08 }), 20), ...pair((s) => [P.box(0.1, 0.6, 0.7, B({ x: s * 0.86, y: 0.3, z: pv[2] })), P.cyl(0.11, 0.11, 0.08, { x: s * 0.93, y: pv[1], z: pv[2], rz: PI / 2, color: STEEL }, 12)]).flat(),
    P.cyl(0.05, 0.05, 0.4, { y: 0.3, z: 0.6, color: STEEL }, 8), P.box(0.3, 0.08, 0.3, { y: 0.12, z: 0.6, color: DARK }),
    aim([
      // the armoured box: plates, the bevelled front, the rivet rows
      P.box(1.6, 0.8, zf - zr - 0.15, B({ z: (zf + zr - 0.15) / 2 })),
      stationHull([[zf - 0.16, [[0, -0.4], [0.8, -0.4], [0.8, 0.4], [0, 0.4]]], [zf, [[0, -0.36], [0.76, -0.36], [0.76, 0.36], [0, 0.36]]]], B()),
      ...xs.flatMap((x) => ys.flatMap((y) => [P.cyl(0.15, 0.15, 0.03, { x, y, z: zf + 0.005, rx: PI / 2, color: HOLE }, 14),     // the tube mouths, a rocket's head in each
        P.cyl(0.04, 0.12, 0.18, { x, y, z: zf - 0.06, rx: PI / 2, color: AMMO }, 12)])),
      ...rivetsLR([0.81, 0.33, zr + 0.05], [0.81, 0.33, zf - 0.2], 10), ...rivetsLR([0.81, -0.33, zr + 0.05], [0.81, -0.33, zf - 0.2], 10),
      ...rivets([-0.7, 0.41, zr + 0.05], [0.7, 0.41, zr + 0.05], 7),
      // the loader's doors at the back, the sight hood, the roof hatch and the vents
      ...pair((s) => [P.box(0.7, 0.62, 0.04, { x: s * 0.38, y: 0, z: zr - 0.02, color: DARK }), P.box(0.05, 0.12, 0.06, { x: s * 0.08, y: 0, z: zr - 0.05, color: STEEL })]).flat(),
      P.box(0.24, 0.2, 0.36, B({ x: -0.55, y: 0.5, z: 1.2 })), P.box(0.16, 0.06, 0.02, { x: -0.55, y: 0.52, z: 1.39, color: GLASS }),
      ...hatchSq(0.35, 0.4, 0.3, 0.5, 0.5), ...[0.9, 1.5].map((z) => P.box(0.4, 0.04, 0.14, { x: 0.3, y: 0.42, z, color: DARK })),
      ...pair((s) => P.box(0.06, 0.5, 0.06, B({ x: s * 0.83, y: 0, z: 0.7 }))).flat(),
    ], e, pv),
    ...aerial(0.6, 0.16, -0.6, 0.6),
  ]);
})();
export const buildSlRocketTank = (mats) => {
  const r = buildSlChiHe(mats);
  const tur = r.root.children[0].children.find((o) => o.isGroup);       // the rig's turret group: the old turret and gun hidden
  tur.traverse((o) => { if (o.isMesh) o.visible = false; });
  meshAdder(tur)(once('rtbox', () => grime(RT(), 0.9, 0, 0.3)), mats.body);
  return r;
};

// ================================================================ amphibious tanks

/** A boat-like section: the chine at w·0.75, the sides from bottom b to top t, the edge chamfered. */
const sec = (z, b, t, w, ch = 0.08) => [z, [[0, b], [w * 0.75, b], [w, b + (t - b) * 0.3], [w, t - ch], [w - ch, t], [0, t]]];
/** The pontoon fittings: the clamp bands over the top at zs, the lifting eyes, the hand rails. */
const clamps = (zs, y, w) => zs.flatMap((z) => [P.box(w * 2 + 0.06, 0.05, 0.1, { y: y + 0.02, z, color: STEEL }), ...pair((s) => P.torus(0.06, 0.018, { x: s * (w - 0.2), y: y + 0.08, z, color: STEEL }, 8))]);

function amphib(key, o) {
  return (mats) => rig(once(key, () => {
    const g = hara(o.gear);
    const { zr, zf, hw, fl, roof, hwL } = o;
    const parts = [
      ...g.parts,
      // the lower hull between the tracks, the wide watertight upper hull over them
      hullOf([[zr + 0.2, [[0, 0.5], [hwL, 0.5], [hwL, fl], [0, fl]]], [zr + 0.4, [[0, 0.42], [hwL, 0.42], [hwL, fl], [0, fl]]], [zf - 0.3, [[0, 0.42], [hwL, 0.42], [hwL, fl], [0, fl]]], [zf, [[0, 0.62], [hwL, 0.62], [hwL, fl], [0, fl]]]]),
      hullOf([sec(zr, fl + 0.05, roof - 0.25, hw - 0.1), sec(zr + 0.3, fl, roof, hw), sec(zf - 0.75, fl, roof, hw), sec(zf, fl, roof - 0.45, hw)]),
      ...rivetsLR([hw, roof - 0.12, zr + 0.4], [hw, roof - 0.12, zf - 0.85], Math.round((zf - zr) * 3)),
      ...rivetsLR([hw, fl + (roof - fl) * 0.42, zr + 0.4], [hw, fl + (roof - fl) * 0.42, zf - 0.85], Math.round((zf - zr) * 3)),
      // the front plate: the driver's visor, the hull MG, the headlights, the tow shackles
      P.box(0.42, 0.16, 0.08, B({ x: 0.45, y: roof - 0.12, z: zf - 0.5, rx: -0.55 })), P.box(0.3, 0.03, 0.02, { x: 0.45, y: roof - 0.1, z: zf - 0.45, rx: -0.55, color: GLASS }),
      ...mg(-0.45, roof - 0.15, zf - 0.48, 0, 0.45),
      ...hatchSq(0.45, roof, zf - 1.15, 0.5, 0.5), ...periscope(-0.45, roof, zf - 1.0),
      ...pair((s) => shackle(s * 0.5, 0.7, zf + 0.02)).flat(),
      // the engine deck: the grille, the air intake and exhaust trunks that stand clear of the water
      ...grille(0, roof, zr + 1.0, 1.3, 1.0, 7),
      ...o.trunks.flatMap(([x, z, h, r]) => [P.cyl(r, r * 1.05, h, B({ x, y: roof + h / 2, z }), 14), P.cyl(r * 1.15, r * 1.15, 0.06, { x, y: roof + h + 0.03, z, color: DARK }, 14),
        P.cyl(r * 0.8, r * 0.8, 0.02, { x, y: roof + h + 0.065, z, color: HOLE }, 14), P.box(0.04, h * 0.6, 0.04, { x: x + Math.sign(x || 1) * (r + 0.02), y: roof + h * 0.4, z, color: STEEL })]),
      ...tools(-hw + 0.25, roof, zr + 2.2, ['shovel', 'pick']), ...roll(0.3, roof, zr + 2.0, 0.9, 0.11),
      ...aerial(-hw + 0.3, roof, zf - 2.0, 0.9),
      ...o.extra(),
    ];
    const t = o.turret;
    return {
      gear: g.gear, wheel: g.wheel,
      hull: grime(merge(parts.flat(Infinity)), 1.2, 0.35),
      turret: grime(merge([planBody([[0, t.plan], [t.h * 0.85, shrink(t.plan, 0.95)], [t.h, shrink(t.plan, 0.88)]]), ...t.extra()].flat(Infinity)), 0.9, 0, 0.3),
      gun: merge([P.box(t.mw, t.h * 0.6, 0.16, B({ z: 0.08 })), P.cyl(0.075, 0.08, 0.34, B({ z: 0.3, rx: PI / 2 }), 12), ...barrel(t.L, t.r, t.r * 0.82, 0.4),
        P.cyl(0.02, 0.02, 0.22, { x: 0.14, y: -0.04, z: 0.24, rx: PI / 2, color: STEEL }, 6)]),
    };
  }), mats, { turretAt: [o.turret.x ?? 0, o.roof, o.turret.at], gunAt: [0, o.turret.h * 0.45, o.turret.front + 0.02], muzzle: o.turret.L + 0.4 + o.turret.front });
}
/** A bow pontoon: stations [z, bottom, top, half width] from the hull front forward; its clamp bands. */
const pontoon = (st, zs) => [hullOf(st.map(([z, b, t, w]) => sec(z, b, t, w, 0.06))), ...clamps(zs, st[1][2], st[1][3])];
/** Two rudders on their posts under the stern, a propeller in front of each. */
const rudders = (z, y, x, h) => pair((s) => [P.box(0.05, h, 0.5, B({ x: s * x, y: y - h / 2 + 0.15, z: z - 0.18 })), P.cyl(0.03, 0.03, h + 0.2, { x: s * x, y: y - h / 2 + 0.25, z: z + 0.05, color: STEEL }, 6),
  P.cyl(0.05, 0.06, 0.6, { x: s * x, y: y - h * 0.55, z: z + 0.4, rx: PI / 2, color: STEEL }, 8),
  ...[0, 1, 2].map((k) => P.box(0.08, 0.3, 0.03, { x: s * x + Math.sin((k * 2 * PI) / 3) * 0.13, y: y - h * 0.55 + Math.cos((k * 2 * PI) / 3) * 0.13, z: z + 0.42, rz: (k * 2 * PI) / 3, color: 0x3a3a34 }))]).flat();

// ---------------------------------------------------------------- Type 2 Ka-Mi: Ha-Go running gear, the 37 mm turret, the wedge bow and box stern pontoons

const KAMI_TURRET = oval(0.6, 0.66, 16);
export const buildSlKaMi = amphib('kami', {
  zr: -2.25, zf: 2.3, hw: 1.35, hwL: 0.72, fl: 1.02, roof: 1.68,
  gear: { tx: 1.05, ww: 0.3, wr: 0.3, hw: 0.72, bogies: [{ a: 1.35, b: 0.6, top: 0.95 }, { a: -0.6, b: -1.35, top: -0.95 }], tubes: [[0.95, -0.95]], tubeY: 0.72,
    drive: { z: 2.1, y: 0.68, r: 0.3 }, idler: { z: -2.05, y: 0.55, r: 0.28 }, rollers: [1.0, 0, -1.0], rollerY: 0.96, rollerR: 0.07 },
  trunks: [[-0.45, -1.6, 0.75, 0.14], [0.45, -1.6, 0.6, 0.12]],
  turret: { plan: KAMI_TURRET, h: 0.55, at: 0.55, front: 0.6, mw: 0.42, L: 0.95, r: 0.035,
    extra: () => [...cupola(-0.12, 0.55, -0.2, 0.22, 0.14), ...mg(Math.sin(2.6) * 0.55, 0.28, Math.cos(2.6) * 0.62, 2.6, 0.4), ...rivets([-0.4, 0.48, 0.5], [0.4, 0.48, 0.5], 5)] },
  extra: () => [
    // the bow pontoon: a flat-topped wedge, its bottom sweeping up to the prow; the stern pontoon with its rudders
    ...pontoon([[2.0, 0.95, 1.68, 1.35], [2.6, 0.66, 1.7, 1.35], [3.5, 0.86, 1.66, 1.12], [4.2, 1.3, 1.6, 0.5]], [2.7, 3.4]),
    ...pontoon([[-3.2, 1.05, 1.58, 1.18], [-2.55, 0.68, 1.6, 1.35], [-2.0, 0.95, 1.6, 1.35]], [-2.7]),
    ...rudders(-3.15, 1.05, 0.55, 0.6),
  ],
});

// ---------------------------------------------------------------- Type 3 Ka-Chi: the Chi-He's gear lengthened, the 47 mm turret with its tall snorkel tower

const KACHI_TURRET = [[0, -1.0], [0.48, -1.0], [0.78, -0.55], [0.84, 0.02], [0.7, 0.5], [0.44, 0.72], [0, 0.72]];
export const buildSlKaChi = amphib('kachi', {
  zr: -3.0, zf: 3.05, hw: 1.5, hwL: 0.8, fl: 1.1, roof: 1.95,
  gear: { tx: 1.15, ww: 0.36, wr: 0.28, hw: 0.8, bogies: [{ a: 2.0, b: 1.4, top: 1.7 }, { a: 0.75, b: 0.15, top: 0.45 }, { a: -0.45, b: -1.05, top: -0.75 }, { a: -1.65, b: -2.25, top: -1.95 }],
    tubes: [[1.7, 0.45], [-0.75, -1.95]], tubeY: 0.7, drive: { z: 2.85, y: 0.72, r: 0.3 }, idler: { z: -2.8, y: 0.55, r: 0.28 }, rollers: [2.0, 0.7, -0.6, -1.9], rollerY: 1.02, rollerR: 0.075 },
  trunks: [[-0.5, -2.2, 0.55, 0.15], [0.5, -2.2, 0.55, 0.15]],
  turret: { plan: KACHI_TURRET, h: 0.6, at: 0.6, front: 0.72, mw: 0.6, L: 1.95, r: 0.042,
    extra: () => [
      // the snorkel tower on the cupola: the commander could keep watch from it while the hull swam low
      P.cyl(0.3, 0.32, 1.2, B({ x: -0.25, y: 0.6 + 0.6, z: -0.35 }), 16), P.cyl(0.34, 0.34, 0.06, { x: -0.25, y: 1.82, z: -0.35, color: DARK }, 16),
      ...Array.from({ length: 5 }, (_, k) => { const a = -0.9 + k * 0.45; return P.box(0.1, 0.035, 0.03, { x: -0.25 + Math.sin(a) * 0.31, y: 1.65, z: -0.35 + Math.cos(a) * 0.31, ry: a, color: GLASS }); }),
      ...[0.85, 1.35].map((y) => P.cyl(0.325, 0.325, 0.04, { x: -0.25, y, z: -0.35, color: STEEL }, 16)),
      ...Array.from({ length: 6 }, (_, k) => P.box(0.18, 0.025, 0.04, { x: -0.25 - 0.31, y: 0.75 + k * 0.17, z: -0.35, color: STEEL })),    // the ladder rungs
      ...hatchSq(0.3, 0.6, -0.4, 0.38, 0.4), ...periscope(0.3, 0.6, 0.15),
      ...rivets([-0.38, 0.5, 0.69], [0.38, 0.5, 0.69], 5), ...rivets([-0.4, 0.07, -1.0], [0.4, 0.07, -1.0], 5),
      P.box(0.6, 0.42, 0.07, B({ y: 0.27, z: 0.72 })),
    ] },
  extra: () => [
    ...pontoon([[2.75, 1.0, 1.95, 1.5], [3.3, 0.68, 1.98, 1.5], [4.6, 0.9, 1.95, 1.25], [5.6, 1.45, 1.88, 0.45]], [3.5, 4.3]),
    ...pontoon([[-4.7, 1.15, 1.85, 1.25], [-3.5, 0.72, 1.88, 1.5], [-2.8, 1.0, 1.88, 1.5]], [-3.4, -4.1]),
    P.box(2.6, 0.5, 0.06, B({ y: 2.15, z: 4.4, rx: -0.6 })),                                                  // the bow pontoon's breakwater
    ...rudders(-4.6, 1.15, 0.65, 0.7),
    ...pair((s) => headlight(s * 1.0, 1.95, 2.6, false)).flat(),
  ],
});

// ---------------------------------------------------------------- Type 5 To-Ku: the largest, a ten-wheeled hull carried forward into a boat bow

const TOKU_TURRET = [[0, -1.15], [0.52, -1.15], [0.84, -0.66], [0.9, 0.04], [0.76, 0.56], [0.48, 0.78], [0, 0.78]];
export const buildSlToKu = amphib('toku', {
  zr: -4.0, zf: 2.85, hw: 1.5, hwL: 0.8, fl: 1.12, roof: 2.0,
  gear: { tx: 1.15, ww: 0.38, wr: 0.28, hw: 0.8, bogies: [1.95, 0.75, -0.45, -1.65, -2.85].map((a) => ({ a, b: a - 0.6, top: a - 0.3 })),
    tubes: [[1.65, 0.45], [-0.75, -1.95], [-2.55, -3.15]], tubeY: 0.7, drive: { z: 2.6, y: 0.74, r: 0.3 }, idler: { z: -3.85, y: 0.55, r: 0.28 },
    rollers: [1.95, 0.75, -0.45, -1.65, -2.85], rollerY: 1.03, rollerR: 0.075 },
  trunks: [[-0.55, -3.3, 0.85, 0.16], [0.55, -3.3, 0.85, 0.16]],
  turret: { plan: TOKU_TURRET, h: 0.62, at: 0.3, front: 0.78, mw: 0.62, L: 2.2, r: 0.045,
    extra: () => [...cupola(-0.35, 0.62, -0.4, 0.25, 0.18), ...hatchSq(0.32, 0.62, -0.5, 0.4, 0.42), ...periscope(0.32, 0.62, 0.2),
      ...pair((s) => P.box(0.04, 0.38, 0.45, B({ x: s * 0.87, y: 0.3, z: -0.4, rz: s * 0.08 }))).flat(),
      // the coaxial 25 mm in its own slot beside the 47 mm
      P.box(0.22, 0.2, 0.2, B({ x: 0.42, y: 0.3, z: 0.76 })), P.cyl(0.03, 0.03, 1.1, { x: 0.42, y: 0.3, z: 1.3, rx: PI / 2, color: STEEL }, 8),
      ...rivets([-0.46, 0.52, 0.76], [0.2, 0.52, 0.76], 4), P.box(0.62, 0.44, 0.07, B({ y: 0.28, z: 0.78 }))] },
  extra: () => [
    // the boat bow: the hull's sides carried forward and up to a raised stem; the transom stern over the propellers
    hullOf([sec(2.4, 1.0, 2.0, 1.5), sec(3.3, 0.72, 2.02, 1.48), sec(5.0, 0.95, 2.1, 1.0), sec(6.3, 1.45, 2.3, 0.35), sec(6.8, 1.95, 2.35, 0.06, 0.03)]),
    hullOf([sec(-4.3, 1.1, 1.9, 1.38), sec(-3.9, 0.75, 1.98, 1.5), sec(-3.5, 1.0, 2.0, 1.5)]),
    P.box(2.6, 0.5, 0.06, B({ y: 2.25, z: 3.9, rx: -0.5 })), ...clamps([3.4], 2.02, 1.48),
    ...rudders(-4.25, 1.1, 0.7, 0.7),
    ...pair((s) => [...headlight(s * 0.9, 2.0, 3.0, false), P.box(0.06, 0.2, 2.0, { x: s * 1.53, y: 1.75, z: -1.0, color: STEEL })]).flat(), // (the side rails)
    ...pair((s) => P.cyl(0.04, 0.04, 2.4, { x: s * 1.42, y: 2.07, z: 1.0, rx: PI / 2, color: STEEL }, 6)).flat(),           // the deck hand rails
    ...pair((s) => [0.0, 2.0].map((z) => P.box(0.04, 0.08, 0.04, { x: s * 1.42, y: 2.03, z, color: STEEL }))).flat(2),
  ],
});

// ================================================================ flying bombs

const FB = { color: BODY, ...C };
/** Type 4 airframe (nose +z, the axis at y = 0, 7 m): a rocket-powered glide bomb, straight mid wing, twin end-plate fins, three nozzles. */
const fb4 = () => [
  body([[3.5, 0, 0.06, 0.06], [3.25, 0, 0.3, 0.3], [2.7, 0, 0.45, 0.45], [-2.4, 0, 0.45, 0.45], [-3.2, 0, 0.36, 0.36], [-3.45, 0, 0.32, 0.32]], FB),
  P.cyl(0.46, 0.46, 0.05, { z: 1.9, rx: PI / 2, color: STEEL }, 16),                                         // the warhead joint
  P.box(0.3, 0.06, 0.02, { y: 0.4, z: 2.5, color: STEEL }), P.cyl(0.05, 0.03, 0.12, { z: 3.53, rx: PI / 2, color: STEEL }, 8),  // the arming vane, the fuze
  ...pair((s) => surface([[s * 0.35, 0, 0.1, 1.25, 0.15], [s * 1.5, 0.04, 0.02, 1.05, 0.12], [s * 2.55, 0.08, -0.12, 0.7, 0.08]], FB)),
  ...pair((s) => surface([[s * 0.2, 0.06, -2.85, 0.75, 0.08], [s * 1.15, 0.06, -2.95, 0.55, 0.06]], FB)),
  ...pair((s) => fin([[-0.45, -2.95, 0.6, 0.06, s * 1.15], [0.55, -3.05, 0.45, 0.05, s * 1.15]], FB)),
  ...[[0, 0.16], [-0.14, -0.08], [0.14, -0.08]].map(([x, y]) => P.cyl(0.11, 0.09, 0.2, { x, y, z: -3.48, rx: PI / 2, color: STEEL }, 10)),
  ...[[0, 0.16], [-0.14, -0.08], [0.14, -0.08]].map(([x, y]) => P.cyl(0.08, 0.08, 0.02, { x, y, z: -3.585, rx: PI / 2, color: HOLE }, 10)),
];
/** Type 5 airframe (7.6 m): pulse-jet slung under the belly, shoulder wing swept back, a tall dorsal fin. */
const fb5 = () => [
  body([[3.8, 0, 0.05, 0.05], [3.4, 0, 0.36, 0.38], [2.6, 0, 0.47, 0.5], [-1.2, 0, 0.47, 0.5], [-3.0, 0.1, 0.24, 0.28], [-3.8, 0.15, 0.08, 0.1]], FB),
  P.cyl(0.48, 0.48, 0.05, { z: 2.0, rx: PI / 2, color: STEEL }, 16),
  ...pair((s) => surface([[s * 0.3, 0.38, 0.3, 1.4, 0.15], [s * 1.4, 0.36, -0.25, 1.0, 0.11], [s * 2.6, 0.34, -0.85, 0.6, 0.07]], FB)),
  ...pair((s) => surface([[s * 0.15, 0.2, -3.1, 0.7, 0.07], [s * 1.25, 0.24, -3.4, 0.4, 0.05]], FB)),
  fin([[0.3, -2.7, 1.3, 0.1], [1.05, -3.2, 0.8, 0.07], [1.5, -3.45, 0.45, 0.05]], FB),
  // the pulse-jet under the belly: the intake grille, the combustion chamber, the long tail pipe, two pylons
  P.cyl(0.24, 0.24, 1.3, { y: -0.68, z: 0.2, rx: PI / 2, color: STEEL }, 14), P.cyl(0.24, 0.24, 0.03, { y: -0.68, z: 0.86, rx: PI / 2, color: HOLE }, 14),
  P.cyl(0.24, 0.13, 0.6, { y: -0.68, z: -0.75, rx: PI / 2, color: STEEL }, 14), P.cyl(0.13, 0.13, 2.6, { y: -0.68, z: -2.35, rx: PI / 2, color: 0x3a3a34 }, 12),
  P.cyl(0.14, 0.14, 0.06, { y: -0.68, z: -3.65, rx: PI / 2, color: STEEL }, 12),
  ...[0.4, -1.9].map((z) => P.box(0.08, 0.32, 0.3, { y: -0.36, z: z, color: STEEL })),
];
/** Type 6 airframe (8.6 m): two small turbojets under a low tapered wing, a butterfly V-tail, the long pointed nose. */
const fb6 = () => [
  body([[4.3, 0, 0.04, 0.04], [3.6, 0, 0.34, 0.36], [2.4, 0, 0.5, 0.52], [-2.0, 0, 0.5, 0.52], [-3.8, 0.05, 0.3, 0.3], [-4.3, 0.08, 0.16, 0.16]], FB),
  ...[2.0, -0.6].map((z) => P.cyl(0.51, 0.51, 0.05, { z, rx: PI / 2, color: STEEL }, 16)),
  ...pair((s) => surface([[s * 0.35, -0.3, 0.0, 1.6, 0.17], [s * 1.6, -0.24, -0.15, 1.15, 0.12], [s * 3.0, -0.16, -0.45, 0.65, 0.07]], FB)),
  ...pair((s) => fin([[0.08, -3.65, 0.9, 0.07, s * 0.12], [1.05, -3.95, 0.55, 0.05, s * 0.75]], FB)),
  ...pair((s) => [
    body([[0.95, -0.62, 0.2, 0.22], [0.7, -0.62, 0.27, 0.28], [-0.9, -0.62, 0.27, 0.28], [-1.35, -0.62, 0.17, 0.18]], { x: s * 1.3, ...FB }),
    P.cyl(0.17, 0.17, 0.02, { x: s * 1.3, y: -0.62, z: 0.96, rx: PI / 2, color: HOLE }, 12), P.cyl(0.13, 0.13, 0.02, { x: s * 1.3, y: -0.62, z: -1.36, rx: PI / 2, color: HOLE }, 12),
    P.box(0.08, 0.25, 0.9, { x: s * 1.3, y: -0.4, z: -0.15, color: BODY, ...C }),
  ]).flat(),
];

/** A ramp section: rails `len` long, elevation e, rear end at (0, y0, z0); legs down to the ground every `step` metres. */
const rampOf = (len, e, y0, z0, { gauge = 0.9, lattice = false, step = 2 } = {}) => {
  const w = W(e, [0, y0, z0]);
  const parts = [
    ...pair((s) => P.box(0.12, 0.18, len, { x: s * gauge / 2, y: 0, z: len / 2, color: STEEL })),
    ...Array.from({ length: Math.floor(len / 0.75) + 1 }, (_, k) => P.box(gauge + 0.12, 0.1, 0.14, { y: -0.13, z: 0.1 + k * 0.75 * ((len - 0.2) / (Math.floor(len / 0.75) * 0.75)), color: lattice ? STEEL : WOOD })),
  ];
  if (lattice) parts.push(...pair((s) => [P.box(0.12, 0.12, len, { x: s * gauge / 2, y: -0.75, z: len / 2, color: BODY, ...C }),
    ...Array.from({ length: Math.floor((len - 0.9) / 0.9) }, (_, k) => { const z = 0.2 + k * 0.9;
      return orient(new THREE.BoxGeometry(0.06, 0.06, 1.0), [s * gauge / 2, -0.75, z], [s * gauge / 2, -0.12, z + 0.6], BODY); })]).flat());
  const legs = [];
  for (let d = 0.3; d < len; d += step) {
    const lift = (lattice ? -0.75 : -0.19);
    const top = w(0, lift, d);
    if (top[1] < 0.2) { legs.push(P.box(gauge + 0.12, top[1] + 0.02, 0.3, { y: (top[1] + 0.02) / 2, z: top[2], color: WOOD })); continue; }
    legs.push(...pair((s) => [beam([s * gauge / 2, 0, top[2] + 0.35], [s * gauge / 2, top[1] + 0.05, top[2]], 0.12, 0.12, STEEL),
      beam([s * gauge / 2, 0, top[2] - 0.35], [s * gauge / 2, top[1] + 0.05, top[2]], 0.12, 0.12, STEEL),
      P.box(0.4, 0.06, 0.9, { x: s * gauge / 2, y: 0.03, z: top[2], color: STEEL })]).flat(),
      P.box(gauge + 0.12, 0.08, 0.08, { y: top[1] - 0.06, z: top[2], color: STEEL }));
  }
  return { parts, legs, w };
};

// ---------------------------------------------------------------- Type 4 flying bomb: on its wheeled trolley on a low timber-sleepered ramp

export const buildSlFlyingBomb4 = statics('fb4', () => {
  const len = 9.0, e = 0.06, r = rampOf(len, e, 0.6, -4.5, { step: 2.5 });
  return [
    aim([...r.parts,
      // the trolley: the cradle frame on four flanged wheels, the saddles round the fuselage, the brake shoe
      P.box(0.8, 0.14, 3.0, B({ y: 0.36, z: 4.7 })), ...pair((s) => [3.6, 5.8].map((z) => P.cyl(0.16, 0.16, 0.12, { x: s * 0.45, y: 0.25, z, rz: PI / 2, color: STEEL }, 12))).flat(),
      ...pair((s) => [3.6, 5.8].map((z) => P.cyl(0.04, 0.04, 0.25, { x: s * 0.36, y: 0.25, z, rz: PI / 2, color: DARK }, 6))).flat(),
      ...[3.6, 5.8].flatMap((z) => [P.box(0.9, 0.06, 0.12, { y: 0.32, z, color: STEEL }), P.box(0.1, 0.12, 0.12, { y: 0.39, z, color: STEEL })]),
      ...[3.7, 5.6].flatMap((z) => pair((s) => P.box(0.1, 0.5, 0.18, B({ x: s * 0.38, y: 0.6, z, rz: s * 0.35 })))),
      merge(fb4()).translate(0, 0.95, 4.6),
    ].flat(Infinity), e, [0, 0.6, -4.5]),
    ...r.legs,
  ];
}, 1.6, 0.1);

// ---------------------------------------------------------------- Type 5 flying bomb: on the catapult sled of a steep lattice ramp section

export const buildSlFlyingBomb5 = statics('fb5', () => {
  const len = 9.5, e = 0.16, r = rampOf(len, e, 1.0, -4.75, { lattice: true, step: 2.2 });
  return [
    aim([...r.parts,
      // the slotted catapult tube between the rails, the steam inlet at the foot, the sled the bomb rides on
      P.cyl(0.13, 0.13, len, { y: 0.02, z: len / 2, rx: PI / 2, color: DARK }, 12), P.box(0.04, 0.03, len, { y: 0.15, z: len / 2, color: HOLE }),
      P.box(0.5, 0.4, 0.6, { y: 0.0, z: 0.3, color: STEEL }), P.cyl(0.08, 0.08, 0.8, { x: 0.4, y: -0.1, z: 0.2, color: STEEL }, 8),
      P.box(0.3, 0.3, 1.6, { y: 0.25, z: 3.7, color: STEEL }), P.box(1.1, 0.08, 0.3, { y: 0.14, z: 3.2, color: STEEL }), P.box(1.1, 0.08, 0.3, { y: 0.14, z: 4.3, color: STEEL }),
      P.box(0.12, 0.6, 0.12, { y: 0.66, z: 4.1, color: STEEL }), P.box(0.12, 0.6, 0.12, { y: 0.66, z: 3.3, color: STEEL }),
      merge(fb5()).translate(0, 1.42, 4.5),
    ].flat(Infinity), e, [0, 1.0, -4.75]),
    ...r.legs,
  ];
}, 2.4, 0.1);

// ---------------------------------------------------------------- Type 6 flying bomb: on its jettisonable take-off dolly at the head of the launch track, booster rockets slung

export const buildSlFlyingBomb6 = statics('fb6', () => {
  const len = 10.0, r = rampOf(len, 0, 0.32, -5.0, { gauge: 1.6, step: 10 });
  return [
    ...r.parts.map((g) => g.clone().translate(0, 0.32, -5.0)),
    ...[-4.6, -1.6, 1.4, 4.4].map((z) => P.box(1.72, 0.24, 0.3, { y: 0.12, z, color: WOOD })),            // the sleepers under the track
    // the dolly: a tubular frame on three wheels (two on the rails, a castor ahead), the cradle arms
    ...pair((s) => [tyre(s * 0.8, 0.71, -0.6, 0.3, 0.12), rod([s * 0.8, 0.71, -0.6], [s * 0.25, 1.05, -0.3], 0.05, STEEL), rod([s * 0.8, 0.71, -0.6], [s * 0.25, 1.05, 0.8], 0.05, STEEL)]).flat(2),
    rod([-0.8, 0.71, -0.6], [0.8, 0.71, -0.6], 0.05, STEEL),
    tyre(0, 0.2, 2.5, 0.2, 0.12), rod([0, 0.3, 2.5], [0, 1.05, 1.8], 0.05, STEEL), P.box(0.08, 0.35, 0.1, { y: 0.45, z: 2.5, color: STEEL }),
    rod([-0.25, 1.05, -0.3], [-0.25, 1.05, 1.8], 0.05, STEEL), rod([0.25, 1.05, -0.3], [0.25, 1.05, 1.8], 0.05, STEEL), rod([-0.25, 1.05, 1.8], [0.25, 1.05, 1.8], 0.05, STEEL),
    ...[-0.3, 1.2].flatMap((z) => pair((s) => P.box(0.1, 0.35, 0.16, B({ x: s * 0.3, y: 1.2, z, rz: s * 0.4 })))),
    merge(fb6()).translate(0, 1.6, 0.0),
    // the two booster rockets under the belly, their slings
    ...pair((s) => [P.cyl(0.16, 0.16, 1.6, { x: s * 0.42, y: 1.08, z: -1.7, rx: PI / 2, color: AMMO }, 12), P.cone(0.16, 0.3, { x: s * 0.42, y: 1.08, z: -0.75, rx: PI / 2, color: AMMO }, 12),
      P.cyl(0.1, 0.13, 0.2, { x: s * 0.42, y: 1.08, z: -2.6, rx: PI / 2, color: STEEL }, 10), ...[-2.2, -1.2].map((z) => P.box(0.06, 0.25, 0.06, { x: s * 0.36, y: 1.22, z, color: STEEL }))]).flat(),
  ];
}, 1.6, 0.1);

// ---------------------------------------------------------------- the flying bomb in flight: the Type 4 airframe alone

export const buildSlFlyingBombFlight = statics('fbf', () => [merge(fb4()).scale(8.0 / 7.1, 8.0 / 7.1, 8.0 / 7.1).translate(0, 2.0, 0)], 3, 2);

// ================================================================ ballistic rockets

/** A rocket lying along z, tail at z0: stations [[z, r], …] from the tail; fins, rings. */
const RK = { color: BODY, ...C };
const shell = (st, x = 0, y = 0) => body(st.map(([z, r]) => [z, y, r, r, 2]), { x, ...RK }, 18);
const fins4 = (z, y, r, span, root, tip, sweep, rot = PI / 4) => [0, 1, 2, 3].map((k) => {
  const a = rot + (k * PI) / 2, g = fin([[0, z, root, 0.06], [span, z - sweep, tip, 0.04]], RK);
  return g.translate(0, r - 0.05, 0).rotateZ(a).translate(0, y, 0);
});

/** Type 5 rocket (12 m): slim, the long ogive, small swept fins inside a ring tail. */
const rk5 = (y = 0, z0 = -6) => [
  shell([[z0, 0.45], [z0 + 0.4, 0.58], [z0 + 1.2, 0.62], [z0 + 8.4, 0.62], [z0 + 10.2, 0.42], [z0 + 11.4, 0.14], [z0 + 12, 0.03]], 0, y),
  ...fins4(z0 + 0.9, y, 0.55, 0.7, 1.4, 0.8, 0.45),
  ...[0.2, 0.5].map((dz) => P.torus(1.26, 0.04, { y, z: z0 + dz, color: BODY, ...C }, 28)), part(new THREE.CylinderGeometry(1.27, 1.27, 0.3, 28, 1, true), { y, z: z0 + 0.35, rx: PI / 2, color: BODY, ...C }),
  P.cyl(0.4, 0.4, 0.02, { y, z: z0 - 0.005, rx: PI / 2, color: HOLE }, 14),
  ...[z0 + 3.0, z0 + 8.0].map((z) => P.cyl(0.63, 0.63, 0.05, { y, z, rx: PI / 2, color: STEEL }, 18)),
];
/** Type 6 rocket (13.5 m): two stages, the big booster with four broad fins, the open truss interstage, the slim upper stage. */
const rk6 = (y = 0, z0 = -6.75) => [
  shell([[z0, 0.72], [z0 + 0.3, 0.8], [z0 + 6.0, 0.8], [z0 + 6.5, 0.6]], 0, y),
  ...fins4(z0 + 1.3, y, 0.78, 0.95, 2.2, 1.1, 0.8, 0),
  ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * PI * 2, b = a + PI / 6; return rod([Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, z0 + 6.45], [Math.cos(b) * 0.5, y + Math.sin(b) * 0.5, z0 + 7.25], 0.04, STEEL); }),
  shell([[z0 + 7.2, 0.52], [z0 + 7.4, 0.55], [z0 + 11.2, 0.55], [z0 + 12.8, 0.25], [z0 + 13.5, 0.03]], 0, y),
  ...fins4(z0 + 8.0, y, 0.5, 0.35, 0.8, 0.5, 0.25, 0),
  P.cyl(0.6, 0.6, 0.02, { y, z: z0 - 0.005, rx: PI / 2, color: HOLE }, 14),
  ...[z0 + 3.2, z0 + 10.0].map((z) => P.cyl(z < z0 + 6 ? 0.81 : 0.56, z < z0 + 6 ? 0.81 : 0.56, 0.05, { y, z, rx: PI / 2, color: STEEL }, 18)),
];
/** Type 7 rocket (15 m): the fat winged long-range rocket, swept mid wings, four tail fins, the blunt head. */
const rk7 = (y = 0, z0 = -7.5) => [
  shell([[z0, 0.68], [z0 + 0.5, 0.86], [z0 + 2.0, 0.92], [z0 + 11.0, 0.92], [z0 + 13.6, 0.6], [z0 + 14.7, 0.26], [z0 + 15, 0.1]], 0, y),
  ...pair((s) => surface([[s * 0.8, y, z0 + 6.2, 3.0, 0.2], [s * 2.4, y + 0.05, z0 + 4.8, 1.2, 0.1]], RK)),
  ...fins4(z0 + 1.0, y, 0.82, 0.8, 1.8, 1.0, 0.6, PI / 4),
  P.cyl(0.62, 0.62, 0.02, { y, z: z0 - 0.005, rx: PI / 2, color: HOLE }, 14),
  ...[z0 + 4.0, z0 + 9.5, z0 + 12.0].map((z) => P.cyl(0.93, 0.93, 0.05, { y, z, rx: PI / 2, color: STEEL }, 20)),
  ...pair((s) => P.box(0.1, 0.06, 1.2, { x: s * 0.5, y: y + 0.82, z: z0 + 8.0, color: STEEL })).flat(),      // the cable ducts
];

/**
 * The erector trailer, the rocket lying on it tail aft: a ladder chassis at y `ch` on its axles, the drawbar and
 * lunette forward, the erector beams pivoted at the rear with the clamp rings round the rocket, the hydraulic rams.
 */
const trailer = ({ len, axles, track = 2.0, r = 0.45, ch = 1.0, rr, ry, rams = 2, z0, cradle }) => {
  const zf = z0 + len, zb = z0 + 0.4;
  const rings = cradle ?? [z0 + len * 0.2, z0 + len * 0.55, z0 + len * 0.82].map((z) => [z, rr]);
  return [
    ...pair((s) => P.box(0.16, 0.3, len - 1.2, B({ x: s * 0.6, y: ch, z: z0 + (len - 1.2) / 2 + 0.2 }))),
    ...Array.from({ length: 6 }, (_, k) => P.box(1.36, 0.14, 0.14, B({ y: ch, z: z0 + 0.4 + (k * (len - 2.0)) / 5 }))),
    // the axles, their springs, the tyres (twin on the rear), the mudguards
    ...axles.flatMap(([z, twin]) => [P.box(track - 0.1, 0.12, 0.12, { y: r, z, color: STEEL }), ...pair((s) => P.box(0.12, ch - r - 0.1, 0.7, { x: s * 0.6, y: (ch + r) / 2, z, color: DARK })),
      ...pair((s) => tyre(s * (track / 2), r, z, r, 0.28)), ...(twin ? pair((s) => tyre(s * (track / 2 - 0.32), r, z, r, 0.28)) : []),
      ...pair((s) => P.box(0.5, 0.04, r * 2.3, B({ x: s * (track / 2 - 0.1), y: r * 2 + 0.08, z }))), ...pair((s) => P.box(0.04, 0.2, 0.06, { x: s * (track / 2 - 0.3), y: r * 2 - 0.02, z, color: STEEL }))]),
    // the drawbar, the lunette, the jack legs at the corners
    beam([-0.55, ch, zf - 1.1], [0, ch - 0.1, zf], 0.12, 0.14, STEEL), beam([0.55, ch, zf - 1.1], [0, ch - 0.1, zf], 0.12, 0.14, STEEL),
    P.torus(0.08, 0.025, { y: ch - 0.1, z: zf + 0.05, color: STEEL }, 10),
    ...pair((s) => [zb, zf - 1.3].flatMap((z) => [P.cyl(0.05, 0.05, ch - 0.2, { x: s * 0.82, y: (ch + 0.2) / 2, z, color: STEEL }, 8), P.box(0.24, 0.04, 0.24, { x: s * 0.82, y: 0.2, z, color: STEEL }),
      P.box(0.22, 0.08, 0.1, { x: s * 0.72, y: ch, z, color: STEEL })])),
    // the erector: two beams from the rear pivot along under the rocket, the cradle rings with their clamps
    ...pair((s) => [P.box(0.14, 0.22, len - 1.4, B({ x: s * 0.42, y: ch + 0.3, z: z0 + (len - 1.4) / 2 + 0.3 })), P.cyl(0.12, 0.12, 0.2, { x: s * 0.42, y: ch + 0.25, z: z0 + 0.35, rz: PI / 2, color: STEEL }, 10)]).flat(),
    ...rings.flatMap(([z, rr]) => [P.box(1.2, 0.16, 0.2, B({ y: ch + 0.45, z })), ...pair((s) => beam([s * 0.6, ch + 0.45, z], [s * (rr + 0.06), ry, z], 0.1, 0.18, BODY)),
      P.torus(rr + 0.04, 0.05, { y: ry, z, color: DARK }, 24), ...pair((s) => P.box(0.12, 0.14, 0.12, { x: s * (rr + 0.08), y: ry, z, color: STEEL }))]),
    // the hydraulic rams lying along the chassis, ready to swing the erector up
    ...Array.from({ length: rams }, (_, k) => { const x = rams === 1 ? 0 : (k - 0.5) * 0.4; return [
      P.cyl(0.11, 0.11, 2.2, { x, y: ch + 0.12, z: z0 + 2.6, rx: PI / 2, color: STEEL }, 10), P.cyl(0.06, 0.06, 1.4, { x, y: ch + 0.18, z: z0 + 4.3, rx: PI / 2, color: 0x8a8c84, surf: 'metal' }, 8)]; }),
    // the control box and hose reel at the front
    P.box(0.6, 0.5, 0.4, { x: 0.3, y: ch + 0.38, z: zf - 1.4, color: 0x3c4030 }), P.cyl(0.25, 0.25, 0.25, { x: -0.4, y: ch + 0.35, z: zf - 1.4, rz: PI / 2, color: DARK }, 12),
  ];
};

export const buildSlRocket5 = statics('rk5', () => [
  ...trailer({ len: 11.8, z0: -6.5, axles: [[-5.2, true], [3.0, false]], ch: 1.0, rr: 0.62, ry: 2.15 }),
  ...rk5(2.15, -7.3),
], 3.0, 0.2);
export const buildSlRocket6 = statics('rk6', () => [
  ...trailer({ len: 12.4, z0: -7.25, axles: [[-6.0, true], [-4.9, true], [3.6, false]], ch: 1.05, rr: 0.8, ry: 2.35, rams: 2, cradle: [[-4.8, 0.8], [-2.0, 0.8], [2.6, 0.55]] }),
  ...rk6(2.35, -7.25),
], 3.2, 0.2);
export const buildSlRocket7 = statics('rk7', () => [
  ...trailer({ len: 14.0, z0: -8.0, axles: [[-6.7, true], [-5.6, true], [3.6, false], [4.7, false]], track: 2.3, ch: 1.1, rr: 0.92, ry: 2.5, rams: 2 }),
  ...rk7(2.5, -8.0),
], 3.4, 0.2);

// ---------------------------------------------------------------- the ballistic rocket in flight: the Type 5's body and fins alone

export const buildSlRocketFlight = statics('rkf', () => [merge(rk5(2.0, -6.0))], 3, 2);
