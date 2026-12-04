// State of War: 1942's German railway guns and guided glide bombs (iron_pact): z forward, y up, the ground at y = 0,
// metres. Each model is built at about real size, then scaled uniformly so its length (z) is the catalog length.
//   railway guns  28 cm K5 (E) (the long slim barrel on the fish-belly girder, two 6-axle bogies), 38 cm Siegfried K (E)
//                 (the thick barrel, the box carriage on two span bolsters of two 4-axle bogies each, the crew house),
//                 80 cm Schwerer Gustav (the twin carriage on four tracks, 80 axles, the rear platform and its hoists);
//                 each on a short straight piece of track, the barrel a little raised
//   glide bombs   Hs 293 (the rocket pod under the body), Fritz X (the cruciform wings, the twelve-sided tail ring),
//                 Hs 294 (the long nose, the two rocket pods under the wing roots); the weapon alone, in flight
//   atomic bombs  Kernbombe I, II, III (planned, invented): the box tail, the ring tail, the swept fins; in flight
// Painted parts take the doctrine's camouflage; no markings, no crew.
import * as THREE from 'three';
import { P, merge, pair, grime, part } from '../units/geometry.js';
import { body, surface, fin } from './airKit.js';
import { vehicle } from './support.js';
import { STEEL, C } from './sow42Detail.js';
import * as NB from './sow42Bomb.js';

const PI = Math.PI;
const B = { color: 0x6a6a4a, ...C };               // the paint
const D = { color: 0x4a4a34, ...C };
const A = { color: 0x5a6248, ...C };               // the glide bombs' paint
const S = { color: STEEL };
const M = { color: 0x3a3a36, surf: 'metal' };
const RAIL = { color: 0x55524a, surf: 'metal' };
const WOOD = { color: 0x4e4234, surf: 'deck' };
const BALLAST = { color: 0x6c675c, surf: 'cloth' };
const HOLE = 0x23251f;

// ---------------------------------------------------------------- the kit

const Yv = new THREE.Vector3(0, 1, 0);
/** A round bar from a to b ([x, y, z]). */
function rod(a, b, r, o = S, n = 8) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = P.cyl(r, r, L, o, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
/** A flat plate from a side profile [[z, y], …], t thick, centred on x. */
function prism(pts, x, t, o = B) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: t, bevelEnabled: false, curveSegments: 4 });
  g.rotateY(-PI / 2); g.translate(x + t / 2, 0, 0);
  return part(g, o);
}
/** A box from a to b (same x), w wide, h deep. */
const beam = (x, a, b, w, h, o = B) => P.box(w, h, Math.hypot(b[0] - a[0], b[1] - a[1]), { x, y: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, rx: -Math.atan2(b[0] - a[0], b[1] - a[1]), ...o });
const tube = (L, r0, r1, z0, y = 0, x = 0, o = B, n = 14) => P.cyl(r1, r0, L, { x, y, z: z0 + L / 2, rx: PI / 2, ...o }, n);
const disc = (r, x, y, z, n = 14) => P.cyl(r, r, 0.02, { x, y, z, rx: PI / 2, color: HOLE }, n);
/** Merged parts raised by e about the trunnions' axis through pivot. */
const raise = (parts, pv, e) => merge(parts.flat(Infinity)).translate(-pv[0], -pv[1], -pv[2]).rotateX(-e).translate(pv[0], pv[1], pv[2]);
/** A static model scaled uniformly to L along z (centred on z = 0), grimed by height. */
const fit = (L, make, dirt = [2.2, 0.3]) => vehicle(() => {
  const g = merge(make().flat(Infinity));
  g.computeBoundingBox();
  const b = g.boundingBox, k = L / (b.max.z - b.min.z);
  g.translate(0, 0, -(b.max.z + b.min.z) / 2).scale(k, k, k);
  return { hull: dirt ? grime(g, dirt[0], dirt[1], 0.8) : g };
});

// standard gauge: the rails' centres at ±RG, their tops at RT
const RG = 0.7175, RT = 0.4, WR = 0.46, YA = RT + WR, BT = YA + 0.85;   // wheel radius, axle height, bogie top
/** Straight track from z0 to z1: tracks centred on xs, rails on sleepers on one ballast bed. */
function track(z0, z1, xs = [0], sw = 2.6) {
  const L = z1 - z0, zc = (z0 + z1) / 2, n = Math.floor((L - 0.3) / 0.65) + 1, x0 = Math.min(...xs), x1 = Math.max(...xs);
  return [
    P.box(x1 - x0 + sw + 0.9, 0.12, L + 0.5, { x: (x0 + x1) / 2, y: 0.06, z: zc, ...BALLAST }),
    ...xs.flatMap((x) => [
      ...Array.from({ length: n }, (_, i) => P.box(sw, 0.16, 0.24, { x, y: 0.19, z: z0 + 0.15 + i * 0.65, ...WOOD })),
      ...pair((s) => [P.box(0.15, 0.03, L, { x: x + s * RG, y: 0.285, z: zc, ...RAIL }), P.box(0.07, 0.1, L, { x: x + s * RG, y: 0.35, z: zc, ...RAIL })]).flat(),
    ]),
  ];
}
/** A bogie of n axles centred on zc over the track at x: wheels, axles, the side frames and springs, the bolster up to BT. */
function bogie(zc, n, x = 0, pitch = 1.35) {
  const zs = Array.from({ length: n }, (_, i) => zc + (i - (n - 1) / 2) * pitch), len = (n - 1) * pitch + 2 * WR + 0.4;
  return [
    ...zs.flatMap((z) => [
      ...pair((s) => [P.cyl(WR, WR, 0.13, { x: x + s * RG, y: YA, z, rz: PI / 2, ...S }, 16),
        P.cyl(WR + 0.035, WR + 0.035, 0.03, { x: x + s * (RG - 0.08), y: YA, z, rz: PI / 2, ...S }, 16),
        P.box(0.24, 0.32, 0.34, { x: x + s * 0.96, y: YA, z, ...D }),
        P.box(0.14, 0.1, 0.9, { x: x + s * 0.96, y: YA + 0.32, z, ...S })]).flat(),
      rod([x - 1.0, YA, z], [x + 1.0, YA, z], 0.07, M),
    ]),
    ...pair((s) => P.box(0.12, 0.45, len, { x: x + s * 0.96, y: YA + 0.05, z: zc, ...B })),
    ...zs.slice(1).map((z) => P.box(1.98, 0.22, 0.25, { x, y: YA + 0.22, z: z - pitch / 2, ...B })),
    ...pair((s) => P.box(0.2, 0.35, 0.5, { x: x + s * 0.96, y: YA + 0.42, z: zc, ...B })),
    P.box(2.1, 0.3, 0.9, { x, y: BT - 0.15, z: zc, ...D }),
  ];
}
/** Buffers and the coupling hook on an end beam at z, facing dir (±1). */
const buffers = (z, y, dir, w = 2.8) => [
  P.box(w, 0.5, 0.3, { y, z, ...D }),
  ...pair((s) => [tube(0.45, 0.13, 0.13, dir > 0 ? z : z - 0.45, y, s * 0.88, S, 10), P.cyl(0.24, 0.24, 0.06, { x: s * 0.88, y, z: z + dir * 0.47, rx: PI / 2, ...M }, 14)]).flat(),
  P.box(0.12, 0.12, 0.4, { y, z: z + dir * 0.3, ...M }),
];
/** A handrail along z at x from z0 to z1 on a deck at y. */
const railing = (x, y, z0, z1) => { const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 1.2) + 1);
  return [rod([x, y + 1.0, z0], [x, y + 1.0, z1], 0.025), ...Array.from({ length: n }, (_, i) => rod([x, y, z0 + ((z1 - z0) * i) / (n - 1)], [x, y + 1.0, z0 + ((z1 - z0) * i) / (n - 1)], 0.025))]; };
const railingX = (z, y, x0, x1) => { const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 1.2) + 1);
  return [rod([x0, y + 1.0, z], [x1, y + 1.0, z], 0.025), ...Array.from({ length: n }, (_, i) => rod([x0 + ((x1 - x0) * i) / (n - 1), y, z], [x0 + ((x1 - x0) * i) / (n - 1), y + 1.0, z], 0.025))]; };
/** A ladder from the ground up to y at (x, z), its rungs along x. */
const ladder = (x, z, y0, y1) => [...pair((s) => rod([x + s * 0.22, y0, z], [x + s * 0.22, y1, z], 0.025)),
  ...Array.from({ length: Math.floor((y1 - y0) / 0.35) }, (_, i) => rod([x - 0.22, y0 + 0.3 + i * 0.35, z], [x + 0.22, y0 + 0.3 + i * 0.35, z], 0.018))];

// ---------------------------------------------------------------- 28 cm K5 (E) "Schlanke Bertha": 32 m, the barrel 21.5 m

export const buildSowAxK5 = fit(32.0, () => {
  const e = 0.12, pv = [0, 4.3, -3.0], y = pv[1];
  const gun = [
    // the long slim barrel (L/76), its jacket at the breech, the muzzle band
    body([[-6.6, y, 0.5, 0.5, 2], [-2.0, y, 0.5, 0.5, 2], [-1.7, y, 0.42, 0.42, 2], [6.0, y, 0.33, 0.33, 2], [14.4, y, 0.25, 0.25, 2], [14.45, y, 0.29, 0.29, 2], [14.9, y, 0.29, 0.29, 2]], B, 16),
    disc(0.15, 0, y, 14.91),
    P.box(1.15, 1.15, 0.8, { y, z: -6.9, ...D }), P.cyl(0.08, 0.08, 0.5, { x: 0.45, y: y + 0.3, z: -7.2, rz: PI / 2, ...S }, 8),
    // the cradle, the two recoil cylinders on it, the trunnion pin
    P.box(1.4, 1.2, 5.0, { y, z: -3.6, ...D }),
    ...pair((s) => tube(5.4, 0.17, 0.17, -6.3, y + 0.72, s * 0.4, B)),
    P.cyl(0.18, 0.18, 2.5, { y, z: pv[2], rz: PI / 2, ...S }, 12),
  ];
  return [
    track(-15.2, 12.5),
    bogie(-10.6, 6), bogie(4.9, 6),
    // the two fish-belly side girders, the floor between, the trunnion bearings
    ...pair((s) => prism([[-15.4, BT], [9.6, BT], [9.6, 2.7], [6.0, 3.6], [-9.5, 3.6], [-13.0, 2.8], [-15.4, 2.8]], s * 1.0, 0.32, B)),
    P.box(2.3, 0.25, 25.0, { y: BT + 0.12, z: -2.9, ...B }),
    ...[-14.8, -7.5, 0.5, 9.2].map((z) => P.box(1.8, 0.5, 0.3, { y: BT + 0.45, z, ...D })),
    ...pair((s) => P.box(0.45, 0.95, 1.3, { x: s * 1.0, y: 3.95, z: pv[2], ...D })),
    // the elevating gear's arc and pinion under the cradle
    P.box(0.3, 1.3, 1.6, { y: 2.9, z: -4.6, ...S }), P.cyl(0.2, 0.2, 2.0, { y: 2.3, z: -4.6, rz: PI / 2, ...M }, 10),
    // the front walkway, the rear loading platform with its rails, the ammunition crane, the ladders
    P.box(2.9, 0.1, 3.4, { y: 2.75, z: 7.9, ...D }),
    ...pair((s) => railing(s * 1.4, 2.8, 6.3, 9.5)).flat(),
    P.box(3.4, 0.12, 4.6, { y: 2.86, z: -13.1, ...D }),
    ...pair((s) => railing(s * 1.65, 2.92, -15.3, -10.9)).flat(), ...railingX(-15.35, 2.92, -1.65, 1.65),
    rod([1.3, 2.92, -11.6], [1.3, 5.6, -11.6], 0.09, B, 10), rod([1.3, 5.5, -11.6], [0.2, 5.3, -9.4], 0.07, B, 8),
    P.cyl(0.02, 0.02, 1.4, { x: 0.2, y: 4.6, z: -9.4, ...S }, 5), P.box(0.3, 0.2, 0.2, { x: 0.2, y: 3.85, z: -9.4, ...S }),
    ...pair((s) => ladder(s * 1.95, -12.0, 0.25, 2.92)).flat(), ...pair((s) => P.box(0.55, 0.06, 0.35, { x: s * 1.95, y: 2.86, z: -12.0, ...D })),
    buffers(-15.55, 1.95, -1), buffers(9.75, 1.95, 1),
    raise(gun, pv, e),
  ];
});

// ---------------------------------------------------------------- 38 cm Siegfried K (E): 31 m, the barrel 19.6 m

export const buildSowAxSiegfriedKE = fit(31.0, () => {
  const e = 0.14, pv = [0, 5.2, -5.0], y = pv[1], H = BT + 0.6;          // the span bolsters' top
  const gun = [
    // the thick L/52 barrel, the breech ring, the muzzle swell
    body([[-9.2, y, 0.74, 0.74, 2], [-4.2, y, 0.74, 0.74, 2], [-3.9, y, 0.6, 0.6, 2], [4.0, y, 0.5, 0.5, 2], [9.7, y, 0.4, 0.4, 2], [9.8, y, 0.46, 0.46, 2], [10.4, y, 0.46, 0.46, 2]], B, 18),
    disc(0.2, 0, y, 10.41),
    P.box(1.7, 1.7, 1.0, { y, z: -9.6, ...D }), P.cyl(0.1, 0.1, 0.8, { x: 0.7, y: y + 0.4, z: -10.0, rz: PI / 2, ...S }, 8),
    P.box(2.0, 1.75, 6.2, { y, z: -6.2, ...D }),
    ...pair((s) => tube(6.4, 0.22, 0.22, -9.4, y + 1.05, s * 0.55, B)), tube(5.6, 0.2, 0.2, -9.0, y - 1.0, 0, B),
    P.cyl(0.24, 0.24, 3.0, { y, z: pv[2], rz: PI / 2, ...S }, 12),
  ];
  return [
    track(-20.6, 9.8),
    // two span bolsters, each over two 4-axle bogies
    ...[-14.6, 1.4].flatMap((zc) => [bogie(zc - 2.95, 4), bogie(zc + 2.95, 4), P.box(2.5, 0.6, 11.6, { y: BT + 0.3, z: zc, ...D }),
      P.cyl(0.6, 0.6, 0.2, { y: H + 0.1, z: zc, ...S }, 14)]),
    // the box carriage: closed side walls, the floor, the cross girders
    ...pair((s) => prism([[-20.2, H], [6.6, H], [6.6, 3.6], [3.0, 4.75], [-20.2, 4.75]], s * 1.35, 0.36, B)),
    P.box(2.7, 0.3, 26.8, { y: H + 0.35, z: -6.8, ...B }),
    ...[-20.0, -12.6, 6.4].map((z) => P.box(2.4, 1.2, 0.35, { y: H + 0.6, z, ...D })),
    ...pair((s) => [-17, -9, -1, 4].map((z) => P.box(0.08, 1.4, 0.12, { x: s * 1.55, y: H + 0.9, z, ...D }))).flat(),
    ...pair((s) => P.box(0.55, 1.3, 1.6, { x: s * 1.35, y: 4.95, z: pv[2], ...D })),
    // the stabiliser jacks out to each side, their pads
    ...pair((s) => [-6.5, -2.5].flatMap((z) => [rod([s * 1.5, H + 0.4, z], [s * 3.0, 0.15, z], 0.12, B, 10), P.cyl(0.35, 0.4, 0.15, { x: s * 3.0, y: 0.1, z, ...S }, 12)])).flat(),
    // the crew and ammunition house on the rear deck: its walls, roof, door and windows; the hoist's jib
    P.box(3.0, 2.2, 5.6, { y: 4.75 + 1.1, z: -17.2, ...B }), P.box(3.3, 0.18, 6.0, { y: 7.0, z: -17.2, ...D }),
    ...pair((s) => [P.box(0.03, 1.6, 0.8, { x: s * 1.51, y: 5.6, z: -18.8, color: HOLE }), ...[-16.6, -15.4].map((z) => P.box(0.03, 0.45, 0.7, { x: s * 1.51, y: 6.2, z, color: HOLE }))]).flat(),
    rod([0, 7.05, -14.6], [0, 7.05, -12.8], 0.12, B, 8), rod([0, 7.05, -12.8], [0, 5.4, -12.8], 0.02, S, 5),
    P.box(3.2, 0.12, 2.0, { y: 4.81, z: -13.5, ...D }), ...pair((s) => railing(s * 1.55, 4.87, -14.4, -12.6)).flat(),
    ...pair((s) => ladder(s * 1.95, -13.2, 0.25, 4.87)).flat(), ...pair((s) => P.box(0.55, 0.06, 0.4, { x: s * 1.75, y: 4.81, z: -13.2, ...D })),
    buffers(-20.35, 2.1, -1, 3.0), buffers(6.75, 2.1, 1, 3.0),
    raise(gun, pv, e),
  ];
});

// ---------------------------------------------------------------- 80 cm Schwerer Gustav: 47.3 m, the barrel 32.5 m, four tracks

export const buildSowAxGustav = fit(47.3, () => {
  const e = 0.1, pv = [0, 10.8, -4.0], y = pv[1], xs = [-3.45, -1.15, 1.15, 3.45], H = BT + 0.6, T = H + 1.2;   // span girders, the beams' top
  const gun = [
    body([[-11.0, y, 1.15, 1.15, 2], [-4.5, y, 1.15, 1.15, 2], [-4.0, y, 0.98, 0.98, 2], [8.0, y, 0.85, 0.85, 2], [20.8, y, 0.68, 0.68, 2], [20.9, y, 0.78, 0.78, 2], [21.5, y, 0.78, 0.78, 2]], B, 20),
    disc(0.4, 0, y, 21.51, 18),
    P.box(2.7, 2.7, 1.6, { y, z: -11.6, ...D }), P.cyl(0.18, 0.18, 1.2, { x: 1.2, y: y + 0.6, z: -12.5, rz: PI / 2, ...S }, 8),
    P.box(3.0, 2.8, 9.0, { y, z: -6.5, ...D }),
    ...pair((s) => [tube(9.4, 0.32, 0.32, -11.2, y + 1.6, s * 0.85, B), tube(9.4, 0.32, 0.32, -11.2, y - 1.6, s * 0.85, B)]).flat(),
    P.cyl(0.38, 0.38, 4.2, { y, z: pv[2], rz: PI / 2, ...S }, 14),
  ];
  return [
    track(-25.0, 20.0, xs, 2.25),
    // per track: four 5-axle bogies (80 axles in all), paired under span girders
    ...xs.flatMap((x) => [-20.5, -14.0, 6.5, 13.0].map((zc) => bogie(zc, 5, x, 1.25))),
    ...xs.flatMap((x) => [-17.25, 9.75].map((zc) => P.box(2.1, 0.6, 13.2, { x, y: BT + 0.3, z: zc, ...D }))),
    // the two carriage halves: the lower beams over two tracks each, the tall inner walls holding the trunnions,
    // the outer walls, the cross plates between them
    ...pair((s) => P.box(3.5, 1.2, 40.5, { x: s * 2.3, y: H + 0.6, z: -4.0, ...B })),
    ...pair((s) => prism([[-22.5, T], [14.5, T], [14.5, 5.4], [6.0, 9.4], [-1.0, 11.7], [-8.5, 11.7], [-14.0, 9.0], [-22.5, 9.0]], s * 1.8, 0.34, B)),
    ...pair((s) => prism([[-22.5, T], [14.5, T], [14.5, 4.9], [4.0, 7.8], [-14.0, 7.8], [-22.5, 7.4]], s * 3.6, 0.34, B)),
    ...pair((s) => [-20, -14, -8, -2, 4, 10].map((z) => P.box(1.5, 0.3, 0.3, { x: s * 2.7, y: 6.0, z, ...D }))).flat(),
    ...pair((s) => [-20, -12, -4, 4].map((z) => P.box(0.08, 3.0, 0.14, { x: s * 3.8, y: T + 1.6, z, ...D }))).flat(),
    ...pair((s) => P.box(0.7, 1.6, 2.4, { x: s * 1.8, y: 11.2, z: pv[2], ...D })),
    P.box(7.7, 1.4, 1.2, { y: T + 0.7, z: 14.0, ...D }), P.box(7.7, 1.4, 1.2, { y: T + 0.7, z: -22.0, ...D }),
    // the rear loading platform over both halves, its rails, the two inclined shell hoists up from the ground
    P.box(7.9, 0.25, 8.6, { y: 9.1, z: -18.2, ...D }),
    ...pair((s) => railing(s * 3.9, 9.22, -22.5, -14.0)).flat(), ...railingX(-22.5, 9.22, -3.9, 3.9),
    ...pair((s) => [beam(s * 2.7, [0.25, -26.6], [9.0, -21.6], 0.9, 0.3, D),
      ...pair((t) => beam(s * 2.7 + t * 0.4, [0.45, -26.6], [9.2, -21.6], 0.08, 0.12, M)).flat(),
      rod([s * 2.7, 0.1, -24.0], [s * 2.7, 4.7, -24.0], 0.12, B, 8)]).flat(),
    P.box(7.0, 0.25, 1.4, { y: 0.25, z: -26.6, ...D }),
    ...pair((s) => ladder(s * 4.2, 1.0, 0.25, 7.8)).flat(), ...pair((s) => P.box(0.7, 0.08, 0.6, { x: s * 4.0, y: 7.8, z: 1.0, ...D })),
    raise(gun, pv, e),
  ];
});

// ---------------------------------------------------------------- the glide bombs, in flight (axis at Y)

const Y = 1.0;
/** A Walter 109-507 rocket pod centred on (x, y), from z0 back to z1: the tank body, the nozzle. */
const pod = (x, y, z0, z1, r) => [body([[z0, y, r * 0.3, r * 0.3], [z0 - 0.15, y, r * 0.85, r * 0.85], [z0 - 0.4, y, r, r], [z1 + 0.25, y, r, r], [z1, y, r * 0.7, r * 0.7]], { x, ...A }, 14),
  P.cyl(r * 0.55, r * 0.35, 0.2, { x, y, z: z1 - 0.08, rx: PI / 2, ...M }, 10), disc(r * 0.45, x, y, z1 - 0.19, 10)];
/** The tail flare's tube on the body's end. */
const flare = (z, r = 0.06) => [P.cyl(r, r, 0.2, { y: Y, z: z - 0.08, rx: PI / 2, ...M }, 10), disc(r * 0.7, 0, Y, z - 0.19, 10)];

// Hs 293 A-1: 3.82 m, span 3.1 m
export const buildSowAxHs293 = fit(3.8, () => [
  body([[1.91, Y, 0.05, 0.05], [1.82, Y, 0.15, 0.15], [1.55, Y, 0.225, 0.225], [1.2, Y, 0.235, 0.235], [-0.6, Y, 0.235, 0.235], [-1.3, Y, 0.18, 0.18], [-1.75, Y, 0.1, 0.1], [-1.82, Y, 0.08, 0.08]], A, 16),
  P.box(0.5, 0.03, 0.4, { y: Y + 0.22, z: -0.4, ...A }),                                                  // the receiver's hatch
  ...pair((s) => surface([[s * 0.15, Y, 0.1, 0.33, 0.045], [s * 1.55, Y + 0.03, 0.02, 0.24, 0.025]], A)),
  ...pair((s) => surface([[s * 0.05, Y + 0.02, -1.55, 0.18, 0.025], [s * 0.5, Y + 0.04, -1.6, 0.12, 0.018]], A)),
  fin([[Y - 0.55, -1.48, 0.16, 0.018], [Y - 0.05, -1.4, 0.26, 0.03]], A),
  flare(-1.82),
  P.box(0.09, 0.14, 0.9, { y: Y - 0.28, z: 0.2, ...A }),
  pod(0, Y - 0.47, 0.85, -0.75, 0.16),
], null);

// Fritz X (PC 1400 X): 3.32 m, the wings 1.35 m across, the twelve-sided tail ring
export const buildSowAxFritzX = fit(3.3, () => {
  const zr = -1.48, rr = 0.42;
  return [
    body([[1.66, Y, 0.05, 0.05], [1.56, Y, 0.17, 0.17], [1.3, Y, 0.26, 0.26], [0.9, Y, 0.28, 0.28], [0.2, Y, 0.28, 0.28], [-0.4, Y, 0.24, 0.24], [-0.95, Y, 0.15, 0.15], [-1.2, Y, 0.12, 0.12], [-1.62, Y, 0.11, 0.11]], A, 16),
    P.box(0.62, 0.04, 0.04, { y: Y, z: 0.95, ...M }),                                                       // the lifting lug band
    // the four wings in an X
    ...[0, 1, 2, 3].map((k) => surface([[0.2, 0, 0.12, 0.38, 0.035], [0.675, 0, -0.04, 0.2, 0.02]], A).rotateZ(k * PI / 2 + PI / 4).translate(0, Y, 0)),
    // the tail: the cruciform fins out to the twelve-sided ring
    ...[0, 1, 2, 3].map((k) => { const b = (k * PI) / 2; return P.box(0.025, 0.34, 0.3, { x: Math.cos(b) * 0.265, y: Y + Math.sin(b) * 0.265, z: zr, rz: b - PI / 2, ...A }); }),
    ...Array.from({ length: 12 }, (_, k) => { const a = (k * PI) / 6; return P.box(2 * rr * Math.tan(PI / 12) + 0.02, 0.025, 0.32, { x: Math.cos(a) * rr, y: Y + Math.sin(a) * rr, z: zr, rz: a + PI / 2, ...A }); }),
    flare(-1.62, 0.07),
  ];
}, null);

// Hs 294 V-2: 6.1 m, span 4.03 m, the long nose, a rocket pod under each wing root
export const buildSowAxHs294 = fit(6.1, () => [
  body([[3.05, Y, 0.03, 0.03], [2.6, Y, 0.12, 0.12], [1.6, Y, 0.25, 0.25], [0.8, Y, 0.3, 0.3], [-1.6, Y, 0.3, 0.3], [-2.4, Y, 0.23, 0.23], [-2.9, Y, 0.12, 0.12], [-2.96, Y, 0.09, 0.09]], A, 16),
  P.cyl(0.305, 0.305, 0.05, { y: Y, z: 0.8, rx: PI / 2, ...A }, 16),                                     // the nose's joint
  P.box(0.5, 0.03, 0.45, { y: Y + 0.29, z: -1.2, ...A }),
  ...pair((s) => surface([[s * 0.2, Y, -0.3, 0.42, 0.055], [s * 2.0, Y + 0.04, -0.4, 0.28, 0.03]], A)),
  ...pair((s) => surface([[s * 0.06, Y + 0.02, -2.6, 0.22, 0.03], [s * 0.7, Y + 0.05, -2.66, 0.15, 0.02]], A)),
  fin([[Y - 0.7, -2.54, 0.2, 0.02], [Y - 0.06, -2.45, 0.32, 0.035]], A),
  flare(-2.96),
  ...pair((s) => [P.box(0.08, 0.14, 0.8, { x: s * 0.62, y: Y - 0.1, z: -0.35, ...A }), ...pod(s * 0.62, Y - 0.3, 0.5, -1.25, 0.15)]).flat(),
], null);

// ---------------------------------------------------------------- the atomic bombs (invented: no German bomb was built), the weapon alone, in flight
// (sow42Bomb.js: the parts the four doctrines' atomic bombs share; the axis on y = 0)

// Kernbombe I (planned): 3.2 m, a long SC-style casing, the Kopfring on the nose, two side fuze pockets, the box tail turned 45°
const KB1 = [[1.6, 0.04], [1.55, 0.16], [1.42, 0.3], [1.2, 0.43], [0.95, 0.5], [0.65, 0.53], [-0.45, 0.53], [-0.7, 0.48], [-1.1, 0.28], [-1.35, 0.17], [-1.45, 0.15]];
export const buildSowAxKernbombe1 = fit(3.2, () => [
  NB.casing(KB1, A),
  NB.band(KB1, 1.2, 0.04, 0.03),                                                                         // the Kopfring
  NB.fuze(0, 0, 1.56, 0.08, 0.05), P.torus(0.05, 0.013, { z: 1.68, ry: PI / 2, ...M }, 10),            // the nose fuze, the transport eye
  NB.band(KB1, 0.65), NB.band(KB1, -0.45),
  NB.pocket(KB1, 0, 0.35), NB.pocket(KB1, 0, -0.1),                                                     // the transverse electric fuzes
  NB.lug(KB1, 0.3), NB.lug(KB1, -0.25),
  NB.turn([NB.boxTail(0.42, 0.45, -1.37, A), NB.cross(0.42 * Math.SQRT2 + 0.02, 0.45, -1.37, A, PI / 4)], PI / 4),
  P.cyl(0.15, 0.12, 0.06, { z: -1.46, rx: PI / 2, ...M }, 14),
], null);

// Kernbombe II (planned): 3.3 m, the fat implosion casing, the flat armoured nose plate, the bolted equator, the twelve-sided tail ring
const KB2 = [[1.65, 0.3], [1.6, 0.45], [1.45, 0.6], [1.2, 0.7], [0.85, 0.74], [0.45, 0.74], [0.05, 0.68], [-0.35, 0.52], [-0.7, 0.34], [-1.0, 0.22], [-1.15, 0.19]];
export const buildSowAxKernbombe2 = fit(3.3, () => [
  NB.casing(KB2, A),
  P.cyl(0.32, 0.32, 0.04, { z: 1.65, rx: PI / 2, ...M }, 24), NB.fuze(0, 0, 1.66, 0.1, 0.06),           // the nose plate, the impact fuze
  ...Array.from({ length: 6 }, (_, k) => P.cyl(0.02, 0.02, 0.04, { x: Math.cos(k * PI / 3) * 0.24, y: Math.sin(k * PI / 3) * 0.24, z: 1.68, rx: PI / 2, ...M }, 6)),
  NB.flange(KB2, 0.65),
  NB.pocket(KB2, 0, 0.3, 0.08), NB.pocket(KB2, PI, 0.3, 0.08),
  NB.lug(KB2, 0.9), NB.lug(KB2, 0.2),
  NB.polyRing(12, 0.55, 0.5, -1.3, A), NB.cross(0.55, 0.5, -1.3, A),
  P.cyl(0.19, 0.15, 0.06, { z: -1.16, rx: PI / 2, ...M }, 14),
], null);

// Kernbombe III (planned): 3.0 m, a short streamlined teardrop, the pointed nose and its fuze probe, four big swept fins and four small ones, the aerials
const KB3 = [[1.5, 0.03], [1.45, 0.14], [1.3, 0.32], [1.05, 0.5], [0.75, 0.6], [0.4, 0.62], [0.0, 0.6], [-0.4, 0.5], [-0.85, 0.32], [-1.2, 0.18], [-1.45, 0.1], [-1.5, 0.08]];
export const buildSowAxKernbombe3 = fit(3.0, () => [
  NB.casing(KB3, A),
  NB.fuze(0, 0, 1.44, 0.18, 0.035),
  NB.band(KB3, 1.05, 0.04), NB.band(KB3, 0.4, 0.05),
  NB.pocket(KB3, 0, 0.1),
  NB.lug(KB3, 0.65), NB.lug(KB3, 0.05),
  ...[-1, 1].map((s) => NB.strut([s * 0.53 * Math.cos(0.3), 0.53 * Math.sin(0.3), -0.25], [s * 0.66, 0.36, -0.62], 0.012)),
  NB.fins(4, -0.95, NB.rAt(KB3, -0.95), 0.48, 0.32, 0.14, 0.45, A, PI / 4),
  NB.fins(4, -1.2, NB.rAt(KB3, -1.2), 0.2, 0.14, 0.07, 0.12, A),
  P.cyl(0.08, 0.06, 0.05, { z: -1.51, rx: PI / 2, ...M }, 10),
], null);
