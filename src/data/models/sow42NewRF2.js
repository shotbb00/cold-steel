// State of War: 1942: the Comintern's jets and rocket interceptors. The jet fighters (MiG-9, Yak-15, Su-9) and the rocket
// interceptors (BI-1, BI-2, I-270) in flight, swept from cross-sections (airKit.js) like ww2Aircraft.js's hand-built
// aircraft; the vertical interceptors (RP-1, RP-2, RP-3: an invented Soviet answer to the Natter), each a small manned
// rocket fighter with its boosters on a mobile launch trailer, the rail raised. z forward, y up, metres. No markings.
import * as THREE from 'three';
import { P, merge, pair, grime } from '../units/geometry.js';
import { vehicle } from './support.js';
import { body, surface, fin } from './airKit.js';
import { mountMulti } from './ww2Aircraft.js';

const BODY = 0x6a6a4a, B = { color: BODY, camo: 1 }, X = Math.PI / 2;
const GLASS = 0x1b2126, DARK = 0x2a2c28, STEEL = 0x2b2d28, RUBBER = 0x1f201c, HOLE = 0x1c1c1a, JET = 0x3a3a36;
const M = (parts) => merge(parts.flat(Infinity));
const S = { color: STEEL };

const _up = new THREE.Vector3(0, 1, 0);
/** A square bar w thick from point a to point b ([x, y, z]), its ends a little into what it joins. */
const beam = (a, b, w, o) => {
  const A = new THREE.Vector3(...a), V = new THREE.Vector3(...b).sub(A), L = V.length();
  return P.box(w, L + w, w, o).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, V.clone().normalize())).translate(A.x + V.x / 2, A.y + V.y / 2, A.z + V.z / 2);
};
/** A barrel along z from z0 to z1. */
const gun = (x, y, z0, z1, r = 0.035) => P.cyl(r, r, z1 - z0, { x, y, z: (z0 + z1) / 2, rx: X, ...S }, 8);
/** A dark opening facing +z (or -z) at z. */
const hole = (x, y, z, r) => P.cyl(r, r, 0.02, { x, y, z, rx: X, color: HOLE }, 14);
const jet = (key, parts) => (mats) => mountMulti(key, mats, () => M(parts()), { props: [], door: [0, 1.5, 1.0] });

// ================================================================ jet fighters

// ---------------------------------------------------------------- MiG-9: the twin RD-20s side by side in the lower nose, the split nose intake, the exhausts under the belly

export const buildRfMiG9 = jet('rf2_mig9', () => [
  body([[4.9, 1.92, 0.44, 0.36], [4.4, 1.96, 0.62, 0.55], [2.5, 2.04, 0.68, 0.68], [0.0, 2.1, 0.62, 0.66], [-1.0, 2.22, 0.42, 0.5], [-3.5, 2.3, 0.26, 0.34], [-4.6, 2.35, 0.12, 0.2]], B),
  ...pair((s) => hole(s * 0.2, 1.92, 4.9, 0.17)), P.box(0.05, 0.6, 0.3, { y: 1.92, z: 4.78, ...B }),         // the two intakes, the splitter
  gun(0, 2.12, 4.0, 4.92, 0.05),                                                                             // the N-37 in the splitter
  ...pair((s) => gun(s * 0.36, 1.62, 3.6, 4.82)),                                                            // the NS-23s
  ...pair((s) => [P.cyl(0.18, 0.2, 0.9, { x: s * 0.26, y: 1.56, z: -0.2, rx: X, color: JET }, 12), hole(s * 0.26, 1.56, -0.66, 0.14)]), // the exhausts under the belly
  P.box(0.62, 0.08, 1.4, { y: 1.72, z: -1.3, rx: -0.12, ...S }),                                              // the heat shield behind them
  body([[2.5, 2.62, 0.05, 0.05], [2.0, 2.86, 0.3, 0.26], [1.1, 2.9, 0.3, 0.24], [0.5, 2.74, 0.12, 0.08]], { color: GLASS }),
  body([[0.7, 2.7, 0.16, 0.12], [-2.4, 2.55, 0.06, 0.05]], B),                                               // the spine behind the canopy
  ...pair((s) => surface([[s * 0.4, 2.0, 0.5, 1.35, 0.16], [s * 5.0, 2.12, 0.15, 0.55, 0.05]], B)),
  ...pair((s) => surface([[s * 0.05, 2.9, -4.1, 0.6, 0.05], [s * 1.8, 2.95, -4.3, 0.35, 0.03]], B)),          // the tailplane up the fin
  fin([[2.4, -3.9, 0.85, 0.07], [3.4, -4.3, 0.6, 0.05], [3.85, -4.5, 0.3, 0.03]], B),
]);

// ---------------------------------------------------------------- Yak-15: the Yak-3 airframe, the RD-10 under the nose, the exhaust under the cockpit (the "redan" step)

export const buildRfYak15 = jet('rf2_yak15', () => [
  body([[4.4, 1.85, 0.36, 0.36], [3.9, 1.88, 0.46, 0.52], [2.2, 1.95, 0.48, 0.6], [0.6, 2.02, 0.45, 0.6], [-0.2, 2.15, 0.38, 0.46], [-2.4, 2.2, 0.28, 0.4], [-4.0, 2.25, 0.1, 0.2]], B),
  hole(0, 1.85, 4.4, 0.28), P.cone(0.12, 0.3, { y: 1.85, z: 4.3, rx: X, ...S }, 10),                        // the intake, its bullet
  P.cyl(0.24, 0.26, 0.9, { y: 1.62, z: 0.15, rx: X, color: JET }, 14), hole(0, 1.62, -0.31, 0.19),           // the jet pipe out under the step
  P.box(0.36, 0.08, 1.3, { y: 1.73, z: -1.0, ...S }),                                                         // the steel heat shield under the tail
  ...pair((s) => gun(s * 0.15, 2.45, 3.0, 4.2)),                                                             // the NS-23s over the nose
  body([[0.9, 2.5, 0.05, 0.05], [0.5, 2.72, 0.26, 0.25], [-0.4, 2.75, 0.27, 0.24], [-1.0, 2.6, 0.15, 0.1]], { color: GLASS }),
  ...pair((s) => surface([[s * 0.4, 1.55, 0.6, 1.2, 0.16], [s * 4.6, 1.72, 0.2, 0.5, 0.04]], B)),
  ...pair((s) => surface([[s * 0.2, 2.2, -3.5, 0.5, 0.05], [s * 1.6, 2.2, -3.7, 0.28, 0.03]], B)),
  fin([[2.3, -3.6, 0.75, 0.05], [3.05, -3.95, 0.45, 0.04], [3.3, -4.1, 0.25, 0.03]], B),
]);

// ---------------------------------------------------------------- Su-9 (1946): two RD-10s in nacelles under the straight wing, the tailplane up the fin

export const buildRfSu9 = jet('rf2_su9', () => [
  body([[5.3, 2.05, 0.08, 0.08], [4.6, 2.07, 0.45, 0.5], [2.5, 2.1, 0.62, 0.72], [-0.5, 2.15, 0.6, 0.7], [-3.5, 2.3, 0.32, 0.42], [-4.9, 2.4, 0.12, 0.22]], B),
  ...[-0.24, 0, 0.24].map((x) => gun(x, 1.68, 3.5, 4.9, x ? 0.035 : 0.05)),                                  // the N-37 and two NS-23 under the nose
  body([[2.2, 2.7, 0.05, 0.05], [1.8, 2.95, 0.32, 0.3], [0.6, 2.98, 0.32, 0.28], [-0.4, 2.82, 0.14, 0.1]], { color: GLASS }),
  ...pair((s) => surface([[s * 0.45, 1.7, 0.3, 1.45, 0.17], [s * 5.6, 1.85, -0.1, 0.55, 0.05]], B)),
  ...pair((s) => [
    body([[2.7, 1.4, 0.3, 0.3], [2.4, 1.4, 0.4, 0.4], [-0.4, 1.42, 0.38, 0.38], [-1.3, 1.45, 0.22, 0.22]], { x: s * 1.9, ...B }),
    hole(s * 1.9, 1.4, 2.705, 0.25), P.cone(0.1, 0.25, { x: s * 1.9, y: 1.4, z: 2.62, rx: X, ...S }, 10), hole(s * 1.9, 1.45, -1.305, 0.16),
  ]),
  ...pair((s) => surface([[s * 0.05, 3.1, -4.45, 0.6, 0.05], [s * 2.0, 3.15, -4.7, 0.32, 0.03]], B)),
  fin([[2.5, -4.2, 0.95, 0.07], [3.6, -4.62, 0.68, 0.05], [4.1, -4.85, 0.35, 0.03]], B),
]);

// ================================================================ rocket interceptors

/** The BI: a small cigar fuselage, the straight low wing, the twin ShVAKs over the nose, the rocket nozzle in the tail.
 * L: overall length; plates: the oval end plates on the tailplane (BI-2); the BI-2's longer canopy and ventral skid. */
function bi(L, plates) {
  const n = L / 2, t = -n, k = plates ? 1.06 : 1;
  return [
    body([[n, 1.8, 0.06, 0.06], [n - 0.5, 1.8, 0.35, 0.38], [n - 2.0, 1.82, 0.48, 0.52], [t + 2.2, 1.85, 0.45 * k, 0.48 * k], [t + 0.6, 1.88, 0.28, 0.3], [t + 0.2, 1.88, 0.24, 0.24]], B),
    P.cyl(0.19, 0.15, 0.3, { y: 1.88, z: t + 0.15, rx: X, ...S }, 14), hole(0, 1.88, t + 0.01, 0.15),
    ...pair((s) => gun(s * 0.12, 2.05, n - 1.2, n - 0.15)),
    body(plates ? [[0.9, 2.25, 0.05, 0.05], [0.5, 2.47, 0.25, 0.22], [-0.7, 2.47, 0.25, 0.2], [-1.4, 2.32, 0.1, 0.07]]
      : [[0.7, 2.25, 0.05, 0.05], [0.3, 2.45, 0.25, 0.22], [-0.5, 2.45, 0.25, 0.2], [-1.0, 2.33, 0.1, 0.08]], { color: GLASS }),
    ...pair((s) => surface([[s * 0.3, 1.5, 0.4, 1.0, 0.13], [s * 3.24, 1.6, plates ? 0.05 : 0.15, plates ? 0.38 : 0.45, 0.04]], B)),
    ...pair((s) => surface([[s * 0.1, 1.95, t + 0.65, 0.4, 0.04], [s * 1.25, 1.98, t + 0.6, 0.25, 0.025]], B)),
    fin([[2.0, t + 0.8, 0.55, 0.05], [2.7, t + 0.5, 0.35, 0.035], [2.9, t + 0.4, 0.18, 0.025]], B),
    ...(plates ? [
      ...pair((s) => fin([[1.7, t + 0.6, 0.18, 0.025, s * 1.25], [1.98, t + 0.6, 0.27, 0.03, s * 1.25], [2.3, t + 0.62, 0.17, 0.025, s * 1.25]], B)), // the end plates
      P.box(0.08, 0.2, 1.6, { y: 1.3, z: 0.3, color: DARK }),                                                // the landing skid
      gun(0, 1.58, n - 1.0, n - 0.3),                                                                       // (a third gun, under the nose)
    ] : []),
  ];
}
export const buildRfBI1 = jet('rf2_bi1', () => bi(6.4, false));
export const buildRfBI2 = jet('rf2_bi2', () => bi(6.6, true));

// ---------------------------------------------------------------- I-270: the stubby fuselage, the bubble canopy well forward, the T-tail, the two-chamber motor

export const buildRfI270 = jet('rf2_i270', () => [
  body([[4.45, 2.0, 0.08, 0.08], [4.0, 2.0, 0.45, 0.48], [2.5, 2.02, 0.62, 0.66], [0.0, 2.05, 0.6, 0.64], [-2.6, 2.15, 0.38, 0.42], [-3.9, 2.2, 0.24, 0.26]], B),
  ...[2.06, 2.34].map((y) => [P.cyl(0.13, 0.11, 0.5, { y, z: -3.95, rx: X, ...S }, 12), hole(0, y, -4.2, 0.1)]), // the cruise and the main chamber
  ...pair((s) => gun(s * 0.32, 1.75, 2.5, 4.05)),
  body([[2.5, 2.6, 0.05, 0.05], [2.15, 2.84, 0.3, 0.3], [1.35, 2.9, 0.3, 0.28], [0.75, 2.72, 0.12, 0.08]], { color: GLASS }),
  body([[0.9, 2.66, 0.16, 0.12], [-2.4, 2.5, 0.06, 0.05]], B),
  ...pair((s) => surface([[s * 0.45, 1.95, 0.0, 1.25, 0.15], [s * 3.875, 2.05, -0.3, 0.6, 0.05]], B)),
  fin([[2.4, -3.4, 0.8, 0.07], [3.3, -3.8, 0.6, 0.05], [3.65, -3.95, 0.45, 0.04]], B),
  ...pair((s) => surface([[s * 0.05, 3.68, -3.95, 0.48, 0.045], [s * 1.6, 3.7, -4.05, 0.3, 0.03]], B)),     // the T-tail
]);

// ================================================================ vertical interceptors: the craft on its raised rail, on its trailer

/** A road wheel, axis along x. */
const wheel = (x, y, z, r, w = 0.24) => [P.cyl(r, r, w, { x, y, z, rz: X, color: RUBBER, surf: 'rubber' }, 18),
  P.cyl(r * 0.62, r * 0.62, w + 0.02, { x, y, z, rz: X, color: DARK }, 14), P.cyl(r * 0.22, r * 0.22, w + 0.07, { x, y, z, rz: X, ...S }, 8)];

/** The craft in the rail's frame: tail at z 0, nose +z, its belly on the rail (y 0). v: 1 straight stub wings, a fin and
 * tailplane, two boosters, twin cannon; 2 tapered wings, a three-fin tail, four boosters in an X, a nose rocket battery;
 * 3 a swept wing with fins on its tips, two big boosters, the pointed nose and its probe, a bubble canopy. */
function craft(v, fly = false) {
  const r = [0, 0.36, 0.4, 0.42][v], L = [0, 3.6, 4.0, 4.4][v], yc = r + 0.14, n = L + 0.3;
  const parts = [
    body([[n, yc, 0.05, 0.05], [n - 0.4 - v * 0.15, yc, r * 0.72, r * 0.72], [n - 1.3, yc, r, r], [0.8, yc, r, r], [0.3, yc, r * 0.78, r * 0.78]], B, 16),
    P.cyl(r * 0.5, r * 0.42, 0.14, { y: yc, z: 0.25, rx: X, ...S }, 12), hole(0, yc, 0.17, r * 0.38),
    ...(fly ? [] : [0.9, n - 1.4].map((z) => P.box(0.2, 0.22, 0.24, { y: 0.09, z, ...S }))),                // the rail shoes
  ];
  const canopy = (z0, z1, w) => body([[z0, yc + r * 0.78, 0.05, 0.05], [z0 - 0.3, yc + r + 0.02, w, 0.18], [z1 + 0.3, yc + r + 0.02, w, 0.16], [z1, yc + r * 0.8, 0.08, 0.06]], { color: GLASS });
  const booster = (x, y, len, br) => [P.cyl(br, br, len, { x, y, z: 0.15 + len / 2, rx: X, ...B }, 12), P.cone(br, 0.35, { x, y, z: 0.15 + len + 0.17, rx: X, ...B }, 12),
    P.cyl(br * 0.7, br * 0.85, 0.12, { x, y, z: 0.1, rx: X, ...S }, 10), hole(x, y, 0.035, br * 0.6)];
  if (v === 1) parts.push(
    canopy(n - 1.0, n - 2.4, 0.2), ...pair((s) => gun(s * 0.13, yc + 0.2, n - 1.2, n - 0.3)),
    ...pair((s) => surface([[s * r * 0.8, yc, 1.4, 0.45, 0.06], [s * 1.6, yc, 1.3, 0.32, 0.035]], B)),
    ...pair((s) => surface([[s * 0.1, yc, 0.55, 0.3, 0.035], [s * 0.95, yc, 0.5, 0.2, 0.025]], B)),
    fin([[yc + r * 0.6, 0.6, 0.35, 0.04], [yc + r + 0.5, 0.45, 0.22, 0.03]], B),
    ...(fly ? [] : pair((s) => booster(s * (r + 0.13), yc, 1.4, 0.15))),
  );
  if (v === 2) {
    const f = fin([[r * 0.6, 0.65, 0.4, 0.04], [r + 0.45, 0.45, 0.25, 0.03]], B);
    parts.push(
      canopy(n - 1.1, n - 2.6, 0.22), P.cyl(r * 0.6, r * 0.6, 0.02, { y: yc, z: n - 0.55, rx: X, color: DARK }, 14),   // the rocket battery's face (nose cone off)
      ...[0, 1, 2, 3, 4, 5].map((k) => { const a = (k * Math.PI) / 3; return P.cyl(0.04, 0.04, 0.04, { x: Math.sin(a) * r * 0.36, y: yc + Math.cos(a) * r * 0.36, z: n - 0.53, rx: X, color: HOLE }, 8); }),
      ...pair((s) => surface([[s * r * 0.8, yc, 1.8, 0.6, 0.07], [s * 1.8, yc, 1.55, 0.3, 0.035]], B)),
      ...[0, X, -X].map((a) => f.clone().rotateZ(a).translate(0, yc, 0)),
      ...pair((s) => [1, -1].map((u) => booster(s * (r + 0.1) * 0.74, yc + u * (r + 0.1) * 0.74, 1.6, 0.13))),
    );
  }
  if (v === 3) parts.push(
    canopy(n - 1.2, n - 2.2, 0.24), P.sphere(0.24, { y: yc + r, z: n - 1.7, sz: 1.5, color: GLASS }, 12, 8),
    P.cyl(0.015, 0.015, 0.5, { y: yc, z: n + 0.2, rx: X, ...S }, 6),
    ...pair((s) => surface([[s * r * 0.8, yc, 2.2, 0.85, 0.07], [s * 1.9, yc, 1.1, 0.32, 0.035]], B)),
    ...pair((s) => fin([[yc - 0.05, 1.05, 0.38, 0.03, s * 1.9], [yc + 0.55, 0.85, 0.22, 0.025, s * 1.9]], B)),   // the fins on the wing tips
    fin([[yc + r * 0.6, 0.5, 0.35, 0.04], [yc + r + 0.4, 0.35, 0.2, 0.03]], B),
    ...pair((s) => booster(s * (r + 0.17), yc - 0.05, 1.8, 0.19)),
  );
  return parts;
}

/** The trailer: frame hw half wide at fy from zr to zf, the axles, the drawbar to its eye at zd; the rail R long hinged at
 * (hy, zh) and raised a from level, the craft on it at zc; the struts (or the ram) from the frame at zs. */
function launcherGeo({ v, zr, zf, zd, axles, wr, R, a, zh, zs, ram = false, outriggers = false, turntable = 0 }) {
  const hw = 0.5, fy = 0.62 + wr * 0.6, hy = fy + 0.35;
  const toW = (y, z) => [hy + y * Math.cos(a) + z * Math.sin(a), zh - y * Math.sin(a) + z * Math.cos(a)];
  const rail = [];
  if (v === 1) rail.push(                                                                                   // two channels, straps across
    ...pair((s) => P.box(0.1, 0.22, R, { x: s * 0.16, y: -0.12, z: R / 2, ...B })), P.box(0.08, 0.05, R, { y: 0.0, z: R / 2, ...S }),
    ...Array.from({ length: 7 }, (_, i) => P.box(0.44, 0.06, 0.08, { y: -0.2, z: 0.2 + (i * (R - 0.4)) / 6, ...S })));
  else {                                                                                                    // a lattice box girder
    const d = 0.5, m = Math.round(R / d);
    rail.push(...pair((s) => [0, -0.42].flatMap((y) => [P.box(0.08, 0.08, R, { x: s * 0.2, y: y - 0.04, z: R / 2, ...B }),
      ...Array.from({ length: m }, (_, i) => beam([s * 0.2, y - 0.04, i * d], [-s * 0.2, y - 0.04, (i + 1) * d], 0.035, S))])),
    ...pair((s) => Array.from({ length: m }, (_, i) => [P.box(0.05, 0.42, 0.05, { x: s * 0.2, y: -0.25, z: i * d + 0.05, ...B }),
      beam([s * 0.2, -0.04, i * d], [s * 0.2, -0.46, (i + 1) * d], 0.035, S)])),
    P.box(0.08, 0.05, R, { y: 0.0, z: R / 2, ...S }));
    if (v === 3) rail.push(P.box(0.9, 0.06, 0.7, { y: -0.5, z: R - 0.35, ...S }), ...pair((s) => P.box(0.04, 0.5, 0.04, { x: s * 0.43, y: -0.25, z: R - 0.05, ...S })), // the top platform and its rail
    );
  }
  rail.push(P.box(0.6, 0.3, 0.25, { y: -0.2, z: 0.1, ...S }), P.cyl(0.07, 0.07, 1.2, { y: -0.2, z: 0.05, rz: X, ...S }, 8), // the hinge, its pin
    ...craft(v).flat(Infinity).map((g) => g.translate(0, 0, 0.35)));
  const [ys, zt] = toW(-0.25, R * 0.55);
  const parts = [
    merge(rail.flat(Infinity)).rotateX(-a).translate(0, hy, zh),
    // the frame: side beams, cross members, the hinge brackets
    ...pair((s) => P.box(0.16, 0.24, zf - zr, { x: s * hw, y: fy, z: (zr + zf) / 2, ...B })),
    ...Array.from({ length: 5 }, (_, i) => P.box(hw * 2 + 0.16, 0.12, 0.12, { y: fy, z: zr + 0.1 + (i * (zf - zr - 0.2)) / 4, ...S })),
    ...pair((s) => P.box(0.14, 0.5, 0.5, { x: s * 0.62, y: fy + 0.2, z: zh, ...B })),
    // the axles and wheels, the mudguards
    ...axles.flatMap((z) => [P.box(hw * 2 + 0.6, 0.12, 0.12, { y: wr, z, ...S }), P.box(0.3, fy - wr, 0.3, { y: (fy + wr) / 2, z, ...S }),
      ...pair((s) => [...wheel(s * (hw + 0.42), wr, z, wr), P.box(0.34, 0.04, wr * 2.2, { x: s * (hw + 0.42), y: wr * 2 + 0.08, z, ...B }),
        P.box(0.22, Math.abs(wr * 2 + 0.08 - fy) + 0.12, 0.1, { x: s * (hw + 0.17), y: (wr * 2 + 0.08 + fy) / 2, z, ...S })])]),
    // the drawbar's A-frame and its eye, the parking leg
    ...pair((s) => beam([s * hw, fy, zf - 0.1], [0, fy - 0.1, zd - 0.18], 0.1, B)), P.torus(0.09, 0.03, { y: fy - 0.1, z: zd - 0.1, rx: X, ...S }, 10),
    P.box(0.06, fy - 0.12, 0.06, { y: (fy - 0.12) / 2 + 0.02, z: zd - 0.6, ...S }), P.box(0.2, 0.04, 0.2, { y: 0.02, z: zd - 0.6, ...S }),
    // the rear jacks let down
    ...pair((s) => [P.box(0.1, fy, 0.1, { x: s * hw, y: fy / 2, z: zr + 0.15, ...S }), P.box(0.3, 0.05, 0.3, { x: s * hw, y: 0.025, z: zr + 0.15, ...S })]),
    // the firing cable box and the starter's battery box on the frame
    P.box(0.5, 0.35, 0.4, { x: -(hw + 0.1), y: fy + 0.27, z: zf - 0.4, color: 0x3c4030 }),
  ];
  if (ram) parts.push(                                                                                      // the hydraulic ram and the A-frame under the rail
    beam([0, fy + 0.1, zs], [0, ys, zt], 0.2, S), beam([0, fy + 0.1, zs], [0, (fy + ys) / 2 + 0.05, (zs + zt) / 2], 0.28, { color: JET }),
    ...pair((s) => beam([s * hw, fy + 0.1, zs - 0.6], [s * 0.2, ys, zt], 0.09, B)), P.box(0.5, 0.4, 0.5, { x: hw + 0.2, y: fy + 0.25, z: zs - 0.4, color: 0x3c4030 }));
  else parts.push(...pair((s) => beam([s * hw, fy + 0.1, zs], [s * 0.16, ys, zt], 0.1, B)), P.box(0.45, 0.08, 0.08, { y: ys - 0.04, z: zt, ...S }));
  if (outriggers) parts.push(...pair((s) => [beam([s * hw, fy, zr + 0.3], [s * 1.7, 0.18, zr + 0.3], 0.12, B), beam([s * hw, fy, 0.15], [s * 1.7, 0.18, 0.15], 0.12, B),
    ...[zr + 0.3, 0.15].flatMap((z) => [P.box(0.1, 0.25, 0.1, { x: s * 1.7, y: 0.12, z, ...S }), P.box(0.4, 0.05, 0.4, { x: s * 1.7, y: 0.025, z, ...S })])]),
  P.box(1.0, 0.06, 0.9, { y: fy + 0.18, z: zh + 0.55, rx: -0.6, ...S }));                                // the blast deflector under the rail's foot
  if (turntable) parts.push(P.cyl(0.5, 0.5, 0.1, { y: fy - 0.17, z: turntable, color: DARK }, 16));
  return grime(merge(parts.flat(Infinity)), 1.0, 0.2);
}
const launcher = (o) => vehicle(() => ({ hull: launcherGeo(o) }));

export const buildRfRP1 = launcher({ v: 1, zr: -1.9, zf: 1.5, zd: 3.36, axles: [-0.5], wr: 0.42, R: 4.3, a: 1.22, zh: -1.55, zs: 1.1 });
export const buildRfRP2 = launcher({ v: 2, zr: -2.1, zf: 1.7, zd: 3.54, axles: [-1.0, -0.15], wr: 0.36, R: 4.8, a: 1.31, zh: -1.75, zs: 1.4, ram: true });
/** The RP-1 in flight, level, nose along +z: the bare craft, no rail shoes, its boosters dropped. */
export const buildRfRP1Flight = vehicle(() => ({ hull: M(craft(1, true)).translate(0, -(0.36 + 0.14), -(3.6 + 0.3) / 2) }));
export const buildRfRP3 = launcher({ v: 3, zr: -2.2, zf: 2.0, zd: 3.86, axles: [-1.1, 1.3], wr: 0.4, R: 5.3, a: 1.4, zh: -1.85, zs: 1.6, ram: true, outriggers: true, turntable: 1.3 });
