// State of War: 1942's Pan-Asian (Imperial Japanese) jets and rocket interceptors: the Kikka, the Ki-201 Karyu and
// the invented Kikka-Kai; the J8M Shusui, the Army's Ki-200 and the J8M2; and the invented Shinryu vertical
// interceptors (a small manned canard rocket interceptor on the raised launch rail of its trailer, three stages).
// Metres, nose toward +z, y up, the ground at y = 0 (the aircraft fly at about 2 m). No national markings.
import * as THREE from 'three';
import { P, part, merge, pair, grime } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';
import { body, surface, fin } from './airKit.js';
import { mountMulti } from './ww2Aircraft.js';

const BODY = 0x6a6a4a;
const STEEL = 0x2b2d28;
const DARK = 0x3a3c30;
const RUBBER = 0x1f201c;
const GLASS = 0x1b2126;
const HOLE = 0x141414;
const AMMO = 0x35372f;
const PI = Math.PI;
const C = { camo: 1 };
const c = { color: BODY, ...C };
const camo = (color) => (color === BODY ? C : {});
const M = (parts) => merge(parts.flat(Infinity));

// ---------------------------------------------------------------- helpers (copied from sow42NewSL)

const orient = (g, a, b, color) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz))); g.rotateY(Math.atan2(dx, dz));
  return part(g, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, color, ...camo(color) });
};
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const beam = (a, b, w, h, color = BODY) => orient(new THREE.BoxGeometry(w, h, dist(a, b) + Math.min(w, h) * 0.5), a, b, color);
const rod = (a, b, r, color = STEEL, n = 8) => orient(new THREE.CylinderGeometry(r, r, dist(a, b), n).rotateX(PI / 2), a, b, color);
/** A point (x, y, z) of a frame pitched up by e about `at`, in world space. */
const W = (e, at) => (x, y, z) => [x + at[0], at[1] + y * Math.cos(e) + z * Math.sin(e), at[2] - y * Math.sin(e) + z * Math.cos(e)];
const aim = (parts, e, at) => M(parts).rotateX(-e).translate(...at);
const tyre = (x, y, z, r, w) => [P.cyl(r, r, w, { x, y, z, rz: PI / 2, color: RUBBER, surf: 'rubber' }, 16), P.cyl(r * 0.62, r * 0.62, w + 0.03, { x, y, z, rz: PI / 2, color: STEEL }, 12),
  P.cyl(r * 0.2, r * 0.2, w + 0.08, { x, y, z, rz: PI / 2, color: DARK }, 8)];
const cache = {};
const statics = (key, make, clean = 1, dirty = 0.15) => (mats) => {
  const root = new THREE.Group();
  meshAdder(root)(cache[key] ??= grime(M(make()), clean, dirty, 0.8), mats.body);
  return { root };
};
/** A canopy frame hoop round a glazing w wide, h tall at (y, z). */
const hoop = (w, h, y, z, color = DARK) => part(new THREE.TorusGeometry(w, 0.018, 5, 20).scale(1, h / w, 1), { y, z, color });
/** The glazing: a body() of glass from z0 (front) to z1, its top at `top`, w half wide. */
const canopy = (z0, z1, y, w, h) => body([[z0, y - h * 0.2, 0.04, 0.04], [z0 - (z0 - z1) * 0.22, y, w * 0.95, h], [z1 + (z0 - z1) * 0.3, y, w, h], [z1, y - h * 0.3, w * 0.4, h * 0.4]], { color: GLASS });
/** A cannon barrel from z0 forward to z1 at (x, y). */
const gun = (x, y, z0, z1, r = 0.035) => [P.cyl(r, r, z1 - z0, { x, y, z: (z0 + z1) / 2, rx: PI / 2, color: STEEL }, 8), P.cyl(r * 0.6, r * 0.6, 0.01, { x, y, z: z1 + 0.003, rx: PI / 2, color: HOLE }, 8)];
/** A jet nacelle along z from zf back zl long, radius r, at (x, y): the intake with its starter bullet, the exhaust cone. */
const nacelle = (x, y, zf, zl, r) => [
  body([[zf, y, r * 0.8, r * 0.8], [zf - 0.25, y, r, r], [zf - zl * 0.65, y, r * 0.96, r * 0.96], [zf - zl * 0.92, y, r * 0.6, r * 0.6], [zf - zl, y, r * 0.42, r * 0.42]], { x, ...c }),
  P.cyl(r * 0.68, r * 0.68, 0.02, { x, y, z: zf + 0.005, rx: PI / 2, color: HOLE }, 14),
  P.cone(r * 0.3, 0.3, { x, y, z: zf - 0.05, rx: PI / 2, color: STEEL }, 10),                       // the starter bullet
  P.cyl(r * 0.36, r * 0.36, 0.02, { x, y, z: zf - zl - 0.005, rx: PI / 2, color: HOLE }, 12),
  P.cone(r * 0.2, 0.25, { x, y, z: zf - zl + 0.06, rx: -PI / 2, color: STEEL }, 10),                // the exhaust cone
];
const mast = (y, z) => P.box(0.03, 0.5, 0.07, { y, z, rx: -0.3, color: DARK });                       // the radio mast behind the cockpit
const air = (key, make, door) => (mats) => mountMulti(key, mats, () => M(make()), { props: [], door });

// ================================================================ jet fighters

/**
 * The Kikka line: the slim fuselage, the straight tapered low wing, two jets slung close in under it, the rounded fin.
 * o: len, span, kai (the Kikka-Kai: the longer nose with two cannon, the bigger jets, the raised bubble canopy, a drop tank).
 */
function kikka({ len, span, kai = false }) {
  const n = len / 2, H = span / 2, y0 = 2.0;
  const zN = kai ? n - 0.12 : n, cz = kai ? 1.3 : 1.55;
  const fus = [[zN, y0, 0.05, 0.05], [zN - 0.3, y0, 0.3, 0.32], [zN - (kai ? 1.5 : 1.1), y0 + 0.02, 0.5, 0.55], [2.0, y0 + 0.05, 0.56, 0.62], [-0.6, y0 + 0.05, 0.52, 0.6],
    [-2.6, y0 + 0.12, 0.34, 0.42], [-n + 0.5, y0 + 0.2, 0.16, 0.22], [-n, y0 + 0.22, 0.07, 0.1]];
  const ws = [[0.4, 1.7, 0.35, 1.2, 0.15], [1.7, 1.73, 0.3, 1.05, 0.13], [H - 0.35, 1.88, 0.0, 0.55, 0.06], [H, 1.9, -0.05, 0.3, 0.04]];
  const nx = 1.7, nr = kai ? 0.38 : 0.32, nzf = kai ? 2.2 : 1.9, nl = kai ? 3.3 : 2.9;
  const tz = -n + 0.9, fh = kai ? 1.45 : 1.3;
  return [
    body(fus, c),
    canopy(cz + 0.9, cz - 1.0, y0 + (kai ? 0.68 : 0.6), 0.3, kai ? 0.3 : 0.24),
    hoop(0.31, kai ? 0.3 : 0.25, y0 + (kai ? 0.66 : 0.6), cz + 0.25), hoop(0.32, kai ? 0.31 : 0.25, y0 + (kai ? 0.66 : 0.6), cz - 0.35),
    ...(kai ? [] : [P.box(0.03, 0.03, 1.4, { y: y0 + 0.86, z: cz - 0.05, color: DARK })]),                // the Kikka's framed canopy spine
    mast(y0 + 0.82, cz - 1.25),
    ...pair((s) => surface(ws.map(([x, ...v]) => [s * x, ...v]), c)),
    ...pair((s) => [...nacelle(s * nx, 1.73 - 0.13 - nr + 0.03, nzf, nl, nr), P.box(0.1, 0.3, 1.5, { x: s * nx, y: 1.58, z: 0.4, ...c })]),
    ...pair((s) => P.cyl(0.015, 0.015, 0.7, { x: s * (H - 0.8), y: 1.86, z: 0.55, rx: PI / 2, color: STEEL }, 6)),   // the pitot
    ...pair((s) => surface([[s * 0.15, y0 + 0.25, tz, 0.6, 0.06], [s * (kai ? 1.9 : 1.75), y0 + 0.3, tz - 0.2, 0.32, 0.04]], c)),
    fin([[y0 + 0.2, tz, 0.75, 0.07], [y0 + fh * 0.7, tz - 0.2, 0.55, 0.05], [y0 + fh, tz - 0.25, 0.35, 0.04], [y0 + fh + 0.12, tz - 0.3, 0.15, 0.02]], c),
    P.box(0.16, fh * 0.6, 0.03, { y: y0 + 0.4 + fh * 0.3, z: tz - 0.6, color: DARK }),                    // the rudder's hinge line
    ...(kai ? [
      ...pair((s) => gun(s * 0.18, y0 - 0.12, zN - 0.9, n)),                                             // the two 30 mm in the nose
      ...pair((s) => body([[zN - 0.5, y0 - 0.12, 0.07, 0.07], [zN - 1.2, y0 - 0.12, 0.1, 0.1]], { x: s * 0.2, ...c })), // their blast tubes' fairings
      body([[1.2, y0 - 0.75, 0.05, 0.05], [0.8, y0 - 0.75, 0.2, 0.2], [-0.9, y0 - 0.75, 0.2, 0.2], [-1.5, y0 - 0.75, 0.04, 0.04]], c),  // the drop tank
      P.box(0.05, 0.25, 0.8, { y: y0 - 0.5, z: -0.1, color: DARK }),
    ] : []),
  ];
}
export const buildSlKikka = air('sl2-kikka', () => kikka({ len: 9.25, span: 10.0 }), [0, 1.5, 1.5]);
export const buildSlKikkaKai = air('sl2-kikkakai', () => kikka({ len: 9.8, span: 10.6, kai: true }), [0, 1.5, 1.3]);

/** Ki-201 Karyu: the Me 262's layout in Japanese lines: the shark fuselage with its wide chines, the swept outer wing, two big Ne-130s. */
export const buildSlKaryu = air('sl2-karyu', () => {
  const n = 11.5 / 2, H = 13.7 / 2, y0 = 2.0, cz = 0.6;
  const ws = [[0.45, 1.65, 0.6, 1.45, 0.2], [2.4, 1.68, 0.45, 1.25, 0.17], [2.9, 1.7, 0.35, 1.18, 0.16], [H - 0.4, 1.92, -1.25, 0.6, 0.06], [H, 1.95, -1.45, 0.35, 0.04]];
  return [
    body([[n, y0 - 0.05, 0.05, 0.05], [n - 0.4, y0 - 0.03, 0.3, 0.32], [n - 1.6, y0, 0.52, 0.58], [1.0, y0 + 0.05, 0.6, 0.68], [-1.5, y0 + 0.1, 0.5, 0.58], [-4.0, y0 + 0.25, 0.25, 0.32], [-n, y0 + 0.32, 0.06, 0.1]], c),
    body([[n - 1.0, y0 - 0.28, 0.08, 0.06], [n - 2.2, y0 - 0.3, 0.6, 0.3], [0.5, y0 - 0.32, 0.72, 0.34], [-2.0, y0 - 0.22, 0.52, 0.3], [-4.0, y0 + 0.05, 0.2, 0.18]], c),  // the chines: the triangular section
    canopy(cz + 1.1, cz - 1.3, y0 + 0.66, 0.32, 0.26),
    ...[0.9, 0.2, -0.4].map((z) => hoop(0.33, 0.26, y0 + 0.66, cz + z)),
    body([[cz - 1.2, y0 + 0.62, 0.2, 0.15], [-2.4, y0 + 0.5, 0.12, 0.1]], c),                           // the turtle deck behind the canopy
    mast(y0 + 0.9, cz - 1.6),
    ...pair((s) => surface(ws.map(([x, ...v]) => [s * x, ...v]), c)),
    ...pair((s) => [...nacelle(s * 2.65, 1.12, 2.9, 4.8, 0.46), P.box(0.12, 0.3, 2.0, { x: s * 2.65, y: 1.5, z: 0.5, ...c })]),
    ...pair((s) => P.cyl(0.015, 0.015, 0.8, { x: s * (H - 1.0), y: 1.88, z: -0.5, rx: PI / 2, color: STEEL }, 6)),
    ...[[-0.2, 0.12], [0.2, 0.12], [-0.26, -0.1], [0.26, -0.1]].map(([x, y]) => gun(x, y0 + y, n - 1.6, n - 0.55 - Math.abs(y) * 0.6, 0.03)), // two 20 mm over two 30 mm
    ...pair((s) => surface([[s * 0.15, y0 + 0.45, -4.6, 0.7, 0.07], [s * 2.3, y0 + 0.5, -4.95, 0.35, 0.04]], c)),
    fin([[y0 + 0.3, -4.5, 1.0, 0.08], [y0 + 1.3, -4.8, 0.7, 0.06], [y0 + 1.9, -5.05, 0.4, 0.04], [y0 + 2.05, -5.1, 0.2, 0.02]], c),
    P.box(0.18, 1.4, 0.03, { y: y0 + 1.1, z: -5.45, color: DARK }),
  ];
}, [0, 1.5, 0.6]);

// ================================================================ rocket interceptors

/**
 * The Shusui line (the Komet's layout, Japanese-built): the stubby egg fuselage, the swept tailless wing, the tall fin,
 * the generator's little propeller on the nose, the rocket's nozzle at the tail. o: len, guns 'navy' (two short Type 5
 * 30 mm) | 'army' (two long Ho-155) | 'one' (the J8M2: one gun, the fuel in its place), fin (scale), army (the Army's mast).
 */
function shusui({ len, span = 9.5, guns = 'navy', finK = 1, army = false }) {
  const n = len / 2, H = span / 2, y0 = 2.0, zN = n - 0.12, cz = zN - 1.6;
  const ws = [[0.4, 1.85, -0.65, 1.2, 0.16], [2.0, 1.9, -1.2, 0.95, 0.11], [H - 0.25, 1.97, -1.75, 0.55, 0.05], [H, 1.98, -1.85, 0.35, 0.03]];
  const k = finK;
  return [
    body([[zN, y0, 0.06, 0.06], [zN - 0.2, y0, 0.3, 0.32], [zN - 0.7, y0 + 0.02, 0.48, 0.52], [zN - 1.7, y0 + 0.05, 0.55, 0.6], [-0.4, y0 + 0.06, 0.52, 0.58],
      [-n + 0.9, y0 + 0.12, 0.3, 0.34], [-n + 0.15, y0 + 0.14, 0.2, 0.22], [-n, y0 + 0.14, 0.18, 0.2]], c),
    P.cyl(0.13, 0.13, 0.02, { y: y0 + 0.14, z: -n + 0.005, rx: PI / 2, color: HOLE }, 12),                    // the rocket's nozzle
    P.cyl(0.18, 0.15, 0.1, { y: y0 + 0.14, z: -n + 0.06, rx: PI / 2, color: STEEL }, 12),
    // the generator's propeller on the nose
    body([[n, y0, 0.02, 0.02], [n - 0.06, y0, 0.06, 0.06], [zN - 0.03, y0, 0.09, 0.09]], { color: STEEL }),
    P.box(0.07, 0.56, 0.02, { y: y0, z: n - 0.07, rz: 0.4, color: DARK }),
    canopy(cz + 0.6, cz - 0.75, y0 + 0.6, 0.27, 0.21),
    ...(army ? [-0.25, 0.1, 0.45] : [0.2]).map((z) => hoop(0.28, 0.21, y0 + 0.6, cz + z)),
    body([[cz - 0.7, y0 + 0.55, 0.16, 0.12], [-n + 1.6, y0 + 0.42, 0.1, 0.08]], c),                         // the spine to the fin
    ...(army ? [mast(y0 + 0.75, cz - 0.95)] : []),
    ...pair((s) => surface(ws.map(([x, ...v]) => [s * x, ...v]), c)),
    ...pair((s) => P.box(1.4, 0.04, 0.1, { x: s * 3.3, y: 1.95, z: -0.95, ry: s * 0.38, color: DARK })),     // the fixed leading-edge slots
    ...pair((s) => P.box(2.6, 0.03, 0.05, { x: s * 2.6, y: 1.93, z: -2.0, ry: s * 0.3, color: DARK })),      // the elevons' hinge lines
    P.box(0.12, 0.04, 2.0, { y: y0 + 0.06 - 0.58, z: 0.2, color: DARK }),                                     // the landing skid, retracted
    ...(guns === 'one' ? [gun(-0.62, 1.86, -0.2, 0.65)] : pair((s) => gun(s * 0.62, 1.86, -0.2, guns === 'army' ? 1.0 : 0.65, guns === 'army' ? 0.04 : 0.035))),
    fin([[y0 + 0.3, -n + 1.0 * k, 0.85 * k, 0.08], [y0 + 0.3 + 0.7 * k, -n + 0.65 * k + 0.0, 0.6 * k, 0.06], [y0 + 0.3 + 1.15 * k, -n + 0.45 * k, 0.35 * k, 0.04], [y0 + 0.3 + 1.25 * k, -n + 0.4 * k, 0.2 * k, 0.02]], c),
    P.box(0.17, 0.9 * k, 0.03, { y: y0 + 0.3 + 0.45 * k, z: -n + 0.16, color: DARK }),
  ];
}
export const buildSlShusui = air('sl2-j8m', () => shusui({ len: 6.05 }), [0, 1.5, 1.2]);
export const buildSlKi200 = air('sl2-ki200', () => shusui({ len: 6.05, guns: 'army', army: true }), [0, 1.5, 1.2]);
export const buildSlShusui2 = air('sl2-j8m2', () => shusui({ len: 6.3, guns: 'one', finK: 1.22 }), [0, 1.5, 1.3]);

// ================================================================ the Shinryu vertical interceptors

/**
 * The Shinryu airframe along z, tail at z = 0, the axis at y = a over the rail's top (y = 0). Tail-first: the small
 * canard on the nose, the main wing at the tail. o: len, a, stage 1 | 2 | 3.
 */
function shinryu({ len, a, stage, fly = false }) {
  const L = len, f = (k) => L * k;   // stations as fractions of the length
  const w = stage === 1 ? 0.38 : stage === 2 ? 0.42 : 0.44;
  const parts = [
    body([[L, a, stage === 3 ? 0.26 : 0.04, stage === 3 ? 0.26 : 0.04], [f(0.93), a, w * 0.65, w * 0.68], [f(0.78), a + 0.02, w * 0.92, w * 0.96], [f(0.42), a + 0.03, w, w * 1.05],
      [f(0.13), a + 0.04, w * 0.8, w * 0.85], [0.02, a + 0.05, w * 0.55, w * 0.58]], c),
    P.cyl(w * 0.4, w * 0.4, 0.02, { y: a + 0.05, z: 0.01, rx: PI / 2, color: HOLE }, 12),                   // the main rocket's nozzle
    canopy(f(0.74), f(0.5), a + w * 0.95, w * 0.55, stage === 1 ? 0.17 : 0.22),
    hoop(w * 0.56, stage === 1 ? 0.17 : 0.22, a + w * 0.95, f(0.66)),
    // the canard foreplane on the nose
    ...pair((s) => surface([[s * w * 0.6, a + 0.05, f(0.84), 0.22 + stage * 0.03, 0.035], [s * (0.8 + stage * 0.12), a + 0.07, f(0.84) - 0.12 * stage, 0.13, 0.02]], c)),
  ];
  // the rail shoes under the belly
  if (!fly) parts.push(...pair((s) => [f(0.3), f(0.65)].map((z) => P.box(0.08, a - w + 0.08, 0.16, { x: s * 0.22, y: (a - w + 0.06) / 2, z, color: STEEL }))).flat());
  if (stage === 1) { // straight wing, twin fins at mid-span, two boosters under the belly
    parts.push(...pair((s) => surface([[s * 0.3, a - 0.05, f(0.2), 0.6, 0.07], [s * 1.0, a - 0.03, f(0.15), 0.45, 0.055], [s * 1.6, a, f(0.08), 0.28, 0.035]], c)),
      ...pair((s) => fin([[a - 0.09, f(0.14), 0.4, 0.04, s * 1.0], [a + 0.6, f(0.08), 0.25, 0.03, s * 1.0]], c)),
      P.cyl(0.015, 0.015, 0.5, { y: a, z: L + 0.2, rx: PI / 2, color: STEEL }, 6));                          // the pitot
    if (!fly) parts.push(...pair((s) => [P.cyl(0.1, 0.1, 1.3, { x: s * 0.25, y: 0.2, z: f(0.2), rx: PI / 2, color: AMMO }, 12),
        P.cone(0.1, 0.25, { x: s * 0.25, y: 0.2, z: f(0.2) + 0.77, rx: PI / 2, color: AMMO }, 12),
        P.cyl(0.06, 0.09, 0.14, { x: s * 0.25, y: 0.2, z: f(0.2) - 0.7, rx: PI / 2, color: STEEL }, 10),
        ...[-0.4, 0.4].map((dz) => P.box(0.06, 0.18, 0.06, { x: s * 0.18, y: 0.3, z: f(0.2) + dz, color: STEEL }))]).flat());
  }
  if (stage === 2) { // swept wing with fins at the tips, the bubble canopy, two cannon, four boosters at the sides
    parts.push(...pair((s) => surface([[s * 0.3, a - 0.05, f(0.22), 0.65, 0.08], [s * 1.2, a - 0.02, f(0.12), 0.45, 0.06], [s * 1.8, a + 0.02, f(0.05), 0.3, 0.04]], c)),
      ...pair((s) => fin([[a - 0.25, f(0.05) - 0.02, 0.3, 0.03, s * 1.8], [a + 0.55, f(0.02) - 0.08, 0.2, 0.025, s * 1.8]], c)),
      ...pair((s) => gun(s * 0.2, a - 0.12, f(0.8), L - 0.05, 0.03)),
      ...pair((s) => [[0.52, a + 0.02], [0.36, a - 0.3]].flatMap(([x, y]) => [
        P.cyl(0.09, 0.09, 1.1, { x: s * x, y, z: f(0.17), rx: PI / 2, color: AMMO }, 12),
        P.cone(0.09, 0.22, { x: s * x, y, z: f(0.17) + 0.66, rx: PI / 2, color: AMMO }, 12),
        P.cyl(0.055, 0.08, 0.12, { x: s * x, y, z: f(0.17) - 0.6, rx: PI / 2, color: STEEL }, 10)])).flat(),
      ...pair((s) => [0.0, 0.6].map((dz) => P.box(0.36, 0.05, 0.08, { x: s * 0.36, y: a - 0.12, z: f(0.17) + dz, rz: s * 0.6, color: STEEL }))).flat());
  }
  if (stage === 3) { // the swept delta wing, one tall fin, the nose full of rocket tubes, two big boosters under the wing roots
    parts.push(...pair((s) => surface([[s * 0.3, a - 0.08, f(0.25), 0.95, 0.09], [s * 1.0, a - 0.05, f(0.13), 0.6, 0.065], [s * 1.9, a, f(0.0) + 0.05, 0.2, 0.03]], c)),
      fin([[a + w * 0.7, f(0.15), 0.55, 0.06], [a + w + 0.55, f(0.06), 0.35, 0.04], [a + w + 0.8, f(0.03), 0.2, 0.025]], c),
      P.cyl(0.26, 0.26, 0.02, { y: a, z: L + 0.005, rx: PI / 2, color: STEEL }, 16),                         // the nose's rocket battery
      ...Array.from({ length: 8 }, (_, k) => { const t = (k / 8) * PI * 2;
        return P.cyl(0.045, 0.045, 0.02, { x: Math.cos(t) * 0.16, y: a + Math.sin(t) * 0.16, z: L + 0.02, rx: PI / 2, color: HOLE }, 8); }),
      ...pair((s) => [P.cyl(0.13, 0.13, 1.5, { x: s * 0.62, y: a - 0.25, z: f(0.22), rx: PI / 2, color: AMMO }, 12),
        P.cone(0.13, 0.3, { x: s * 0.62, y: a - 0.25, z: f(0.22) + 0.9, rx: PI / 2, color: AMMO }, 12),
        P.cyl(0.08, 0.12, 0.16, { x: s * 0.62, y: a - 0.25, z: f(0.22) - 0.83, rx: PI / 2, color: STEEL }, 10),
        ...[-0.4, 0.4].map((dz) => P.box(0.06, 0.2, 0.08, { x: s * 0.62, y: a - 0.1, z: f(0.22) + dz, color: STEEL }))]).flat());
  }
  return parts;
}

/**
 * The launch trailer: the ladder chassis at `ch` on its axles, the rail pivoted at the rear at (pz, py) and raised by e,
 * the airframe on it, the drawbar at the rear (cut to make the stack `total` long, nose to lunette).
 * o: axles [z…], track, r, ch, zr..zf (the chassis), rail 'ladder' | 'girder' | 'truss', Lr, e, py, pz, craft, d (its tail along the rail).
 */
function launcher(o) {
  const { axles, track = 1.7, r = 0.36, ch = 0.66, zr, zf, rail, Lr, e, py, pz, craft, d = 0.3, total, lift = 'aframe', legs = false, shield = false } = o;
  const at = [0, py, pz], w = W(e, at);
  const parts = [
    ...pair((s) => P.box(0.14, 0.2, zf - zr, { x: s * 0.45, y: ch, z: (zf + zr) / 2, ...c })),
    ...Array.from({ length: 4 }, (_, k) => P.box(1.04, 0.12, 0.12, { y: ch, z: zr + 0.1 + (k * (zf - zr - 0.2)) / 3, ...c })),
    ...axles.flatMap((z) => [P.box(track - 0.1, 0.1, 0.1, { y: r, z, color: STEEL }), ...pair((s) => P.box(0.12, ch - r, 0.6, { x: s * 0.45, y: (ch + r) / 2, z, color: DARK })),
      ...pair((s) => tyre(s * (track / 2), r, z, r, 0.24)), ...pair((s) => P.box(0.4, 0.04, r * 2.4, { x: s * (track / 2 - 0.02), y: r * 2 + 0.07, z, ...c })),
      ...pair((s) => P.box(0.3, 0.05, 0.08, { x: s * (track / 2 - 0.2), y: r * 2 + 0.03, z, color: STEEL }))]),
    // the pivot bracket
    ...pair((s) => P.box(0.1, py - ch + 0.05, 0.3, { x: s * 0.32, y: (py + ch) / 2, z: pz, color: STEEL })),
    P.cyl(0.06, 0.06, 0.8, { y: py, z: pz, rz: PI / 2, color: STEEL }, 10),
  ];
  // the rail, in its own frame (along z from the pivot, the top at y = 0)
  const R = [];
  if (rail === 'ladder') R.push(...pair((s) => P.box(0.08, 0.12, Lr, { x: s * 0.22, y: -0.06, z: Lr / 2, color: STEEL })),
    ...Array.from({ length: Math.floor(Lr / 0.5) }, (_, k) => P.box(0.56, 0.06, 0.08, { y: -0.1, z: 0.2 + k * 0.5, color: STEEL })));
  if (rail === 'girder') R.push(P.box(0.56, 0.3, Lr, { y: -0.27, z: Lr / 2, ...c }), ...pair((s) => P.box(0.08, 0.12, Lr, { x: s * 0.22, y: -0.06, z: Lr / 2, color: STEEL })),
    ...Array.from({ length: Math.floor(Lr / 0.8) }, (_, k) => P.box(0.6, 0.34, 0.05, { y: -0.27, z: 0.4 + k * 0.8, ...c })));            // the stiffeners
  if (rail === 'truss') R.push(...pair((s) => [P.box(0.08, 0.12, Lr, { x: s * 0.24, y: -0.06, z: Lr / 2, color: STEEL }), P.box(0.1, 0.1, Lr - 0.4, { x: s * 0.24, y: -0.6, z: Lr / 2 + 0.1, ...c }),
    ...Array.from({ length: Math.floor((Lr - 0.6) / 0.6) }, (_, k) => beam([s * 0.24, -0.6, 0.35 + k * 0.6], [s * 0.24, -0.08, 0.65 + k * 0.6], 0.05, 0.05, STEEL))]).flat(),
    ...Array.from({ length: Math.floor(Lr / 0.6) }, (_, k) => P.box(0.58, 0.05, 0.06, { y: -0.6, z: 0.3 + k * 0.6, color: STEEL })),
    ...pair((s) => P.box(0.05, 0.35, Lr * 0.8, { x: s * 0.5, y: 0.12, z: Lr * 0.45, color: STEEL })),                                  // the side guides for the wing-root boosters
    ...pair((s) => Array.from({ length: 4 }, (_, k) => P.box(0.28, 0.05, 0.05, { x: s * 0.37, y: -0.04, z: 0.3 + k * Lr * 0.25, color: STEEL }))).flat());
  R.push(P.box(0.6, 0.25, 0.1, { y: 0.1, z: 0.05, color: STEEL }));                                                                   // the stop at the rail's foot
  parts.push(aim([...R, M(craft).translate(0, 0, d)], e, at));
  // what holds the rail up
  const depth = rail === 'ladder' ? -0.12 : rail === 'girder' ? -0.42 : -0.65;
  const dz = (zf - 0.15 - pz) / Math.cos(e) - depth * Math.tan(e) + 0.1;     // the rail point over the chassis' front end
  if (lift === 'aframe') parts.push(...pair((s) => rod([s * 0.45, ch + 0.05, zf - 0.15], w(s * 0.2, depth, dz), 0.045, STEEL)), rod(w(-0.2, depth, dz), w(0.2, depth, dz), 0.04, STEEL));
  else { // a hydraulic ram from the chassis to the rail's belly
    const b = [0, ch + 0.1, zf - 0.7], t = w(0, depth, dz - 0.4), m = b.map((v, i) => v + (t[i] - v) * 0.55);
    parts.push(rod(b, m, 0.11, STEEL, 12), rod(m, t, 0.06, 0x8a8c84, 10), P.box(0.4, 0.14, 0.3, { y: ch + 0.1, z: zf - 0.7, color: STEEL }), P.box(0.3, 0.1, 0.3, { y: t[1] + 0.02, z: t[2], color: STEEL }));
  }
  if (legs) parts.push(...pair((s) => [zr + 0.3, zf - 0.3].flatMap((z) => [beam([s * 0.45, ch, z], [s * 1.25, 0.25, z], 0.1, 0.1, STEEL), P.cyl(0.04, 0.04, 0.35, { x: s * 1.25, y: 0.17, z, color: STEEL }, 8),
    P.box(0.26, 0.04, 0.26, { x: s * 1.25, y: 0.02, z, color: STEEL })])));                                                         // the outriggers and their jacks
  if (shield) parts.push(P.box(1.5, 1.0, 0.06, { y: ch + 0.45, z: zr - 0.05, rx: 0.5, color: STEEL }), ...pair((s) => P.box(0.06, 0.6, 0.4, { x: s * 0.6, y: ch + 0.3, z: zr + 0.1, color: STEEL }))); // the blast deflector
  parts.push(P.box(0.6, 0.4, 0.3, { x: 0.25, y: ch + 0.3, z: zr + 0.35, color: 0x3c4030 }), P.cyl(0.18, 0.18, 0.22, { x: -0.3, y: ch + 0.28, z: zr + 0.35, rz: PI / 2, color: DARK }, 12)); // the firing box, the cable reel
  // the drawbar at the rear, cut so the stack is `total` long
  const zmax = (() => { const g = M(parts); g.computeBoundingBox(); return g.boundingBox.max.z; })();
  const tip = zmax - total;
  parts.push(beam([-0.45, ch, zr + 0.4], [0, ch - 0.12, tip + 0.18], 0.1, 0.12, STEEL), beam([0.45, ch, zr + 0.4], [0, ch - 0.12, tip + 0.18], 0.1, 0.12, STEEL),
    P.torus(0.08, 0.025, { y: ch - 0.12, z: tip + 0.105, rx: PI / 2, color: STEEL }, 10),
    P.cyl(0.035, 0.035, ch - 0.25, { y: (ch - 0.12) / 2 + 0.05, z: tip + 0.45, color: STEEL }, 8), P.cyl(0.08, 0.08, 0.06, { y: 0.08, z: tip + 0.45, rz: PI / 2, color: RUBBER }, 10)); // the jockey wheel
  return parts;
}

export const buildSlShinryu1 = statics('sl2-shinryu1', () => launcher({
  axles: [-0.4], zr: -1.9, zf: 1.1, rail: 'ladder', Lr: 4.3, e: 0.42, py: 0.95, pz: -1.6, total: 6.0,
  craft: shinryu({ len: 3.8, a: 0.48, stage: 1 }),
}), 1.6, 0.1);
export const buildSlShinryu2 = statics('sl2-shinryu2', () => launcher({
  axles: [-0.75, 0.05], r: 0.34, zr: -2.0, zf: 1.3, rail: 'girder', Lr: 4.6, e: 0.55, py: 1.05, pz: -1.7, total: 6.5, lift: 'ram',
  craft: shinryu({ len: 4.2, a: 0.55, stage: 2 }),
}), 1.6, 0.1);
export const buildSlShinryu3 = statics('sl2-shinryu3', () => launcher({
  axles: [-0.9, -0.05], r: 0.36, track: 1.8, zr: -2.2, zf: 1.4, rail: 'truss', Lr: 5.0, e: 0.68, py: 1.35, pz: -1.8, total: 7.0, lift: 'ram', legs: true, shield: true,
  craft: shinryu({ len: 4.6, a: 0.6, stage: 3 }),
}), 1.6, 0.1);
/** The Shinryu in flight, level, nose along +z: the bare airframe, no rail shoes, its boosters dropped. */
export const buildSlShinryuFlight = statics('sl2-shinryu-f', () => [M(shinryu({ len: 3.8, a: 0, stage: 1, fly: true })).translate(0, 0, -3.8 / 2)], 3, 2);
