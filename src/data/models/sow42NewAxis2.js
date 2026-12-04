// State of War: 1942's German jets and rocket interceptors (iron_pact): z forward, y up, metres, real proportions.
//   jet fighters        He 162 (the BMW 003 on its back, twin fins), Me 262 A-1a (two Jumo 004s under the swept
//                       outer wings, the shark nose), Ta 183 (the stubby barrel, nose intake, swept T-tail)
//   rocket interceptors the Komet family from one airframe: Me 163 B (the nose windmill), Me 163 C (longer, the
//                       bubble canopy, the cruise chamber), Me 263 (longer still, the retractable gear's doors)
//   Ba 349 Natter       on its mobile launch trailer, the rail raised: A, B (bigger tail and boosters), C (larger,
//                       the pointed cannon nose)
// Aircraft are in flight (no gear), like sow42Air.js. Body paint takes the doctrine's camouflage; no markings.
import * as THREE from 'three';
import { P, merge, pair, grime } from '../units/geometry.js';
import { body, surface, fin } from './airKit.js';
import { mountMulti } from './ww2Aircraft.js';
import { vehicle } from './support.js';
import { STEEL, RUBBER, GLASS, C } from './sow42Detail.js';

const PI = Math.PI;
const A = { color: 0x5a6248, ...C };                // the airframe's paint
const B = { color: 0x6a6a4a, ...C };
const D = { color: 0x4a4a34, ...C };
const S = { color: STEEL };
const R = { color: RUBBER, surf: 'rubber' };
const M = { color: 0x3a3a36, surf: 'metal' };
const G = { color: GLASS };
const HOLE = 0x23251f;                              // (0x141414 would be dropped as a marking's black bar)
const Y = 2.2;                                      // the aircraft's axis height
const disc = (r, x, y, z, n = 14) => P.cyl(r, r, 0.02, { x, y, z, rx: PI / 2, color: HOLE }, n);
const gun = (x, y, z, L = 0.5) => P.cyl(0.035, 0.035, L, { x, y, z, rx: PI / 2, ...M }, 8);
const jet = (key, make, door = [0, Y - 0.6, 0]) => (mats) => mountMulti(key, mats, () => merge(make().flat(Infinity)), { props: [], door });

// ---------------------------------------------------------------- the kit (copied from sow42NewAxis.js)

const Yv = new THREE.Vector3(0, 1, 0);
function rod(a, b, r, o = S, n = 8) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = P.cyl(r, r, L, o, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
function wheel(x, r, w, z = 0, y = r) {
  const ri = r * 0.72, ax = { x, y, z, rz: PI / 2 };
  return [P.cyl(r, r, w, { ...ax, ...R }, 20), P.cyl(ri, ri, w + 0.02, { ...ax, ...B }, 18), P.cyl(ri * 0.45, ri * 0.55, w + 0.08, { ...ax, ...B }, 12), P.cyl(r * 0.12, r * 0.12, w + 0.14, { ...ax, ...S }, 8)];
}

// ---------------------------------------------------------------- He 162 Volksjäger: 9.05 m, span 7.2 m

export const buildSowAxHe162 = jet('sow_he162', () => {
  const yE = Y + 1.0;
  return [
    body([[4.52, Y - 0.08, 0.03, 0.03], [4.2, Y - 0.04, 0.22, 0.26], [3.4, Y, 0.4, 0.46], [2.0, Y + 0.02, 0.46, 0.56], [0, Y, 0.44, 0.54], [-2.0, Y + 0.04, 0.33, 0.4], [-3.8, Y + 0.12, 0.17, 0.2], [-4.5, Y + 0.15, 0.06, 0.07]], A),
    body([[3.35, Y + 0.38, 0.04, 0.04], [3.0, Y + 0.52, 0.27, 0.22], [2.1, Y + 0.56, 0.3, 0.24], [1.5, Y + 0.48, 0.14, 0.1]], G),
    ...pair((s) => gun(s * 0.24, Y - 0.18, 3.45)),
    // the shoulder wing, its tips turned down (the Lippisch ears)
    ...pair((s) => surface([[s * 0.3, Y + 0.36, 0.35, 0.95, 0.12], [s * 3.3, Y + 0.48, 0.0, 0.55, 0.05], [s * 3.6, Y + 0.3, -0.08, 0.42, 0.03]], A)),
    // the BMW 003 on its back, on a short pylon
    body([[0.95, yE, 0.3, 0.3], [0.75, yE, 0.37, 0.37], [-1.2, yE, 0.37, 0.37], [-2.6, yE + 0.02, 0.27, 0.27], [-2.9, yE + 0.02, 0.24, 0.24]], A),
    disc(0.26, 0, yE, 0.96), P.cyl(0.04, 0.12, 0.3, { y: yE, z: 0.92, rx: PI / 2, ...M }, 10),
    P.cyl(0.2, 0.24, 0.2, { y: yE + 0.02, z: -2.95, rx: PI / 2, ...M }, 14), disc(0.18, 0, yE + 0.02, -3.06),
    P.box(0.14, 0.5, 1.8, { y: Y + 0.6, z: -0.5, ...A }),
    // the tailplane with its dihedral, the twin fins at its tips
    ...pair((s) => surface([[s * 0.1, Y + 0.15, -3.95, 0.5, 0.05], [s * 1.15, Y + 0.42, -4.05, 0.36, 0.035]], A)),
    ...pair((s) => fin([[Y + 0.05, -4.0, 0.42, 0.04, s * 1.15], [Y + 0.42, -4.05, 0.42, 0.04, s * 1.15], [Y + 1.15, -4.2, 0.26, 0.03, s * 1.15]], A)),
  ];
});

// ---------------------------------------------------------------- Me 262 A-1a: 10.6 m, span 12.5 m

export const buildSowAxMe262 = jet('sow_me262', () => {
  const yW = Y - 0.38, yN = Y - 0.78, xN = 2.4;
  return [
    // the shark nose, the fuselage's flat-sided triangle, the four MK 108s in the nose
    body([[5.3, Y - 0.12, 0.04, 0.04], [5.0, Y - 0.07, 0.26, 0.28], [4.2, Y, 0.46, 0.52], [2.2, Y + 0.08, 0.56, 0.66, 1.9], [0, Y + 0.08, 0.58, 0.64, 1.9], [-2.5, Y + 0.14, 0.4, 0.48, 1.9], [-4.6, Y + 0.22, 0.17, 0.24], [-5.25, Y + 0.26, 0.05, 0.08]], A),
    body([[2.2, Y + 0.6, 0.04, 0.04], [1.8, Y + 0.74, 0.3, 0.24], [0.5, Y + 0.8, 0.32, 0.24], [-0.5, Y + 0.66, 0.14, 0.1]], G),
    ...[[-0.13, Y + 0.3], [0.13, Y + 0.3], [-0.22, Y + 0.14], [0.22, Y + 0.14]].map(([x, y]) => gun(x, y, 4.5)),
    // the low wing, swept outboard of the nacelles
    ...pair((s) => surface([[s * 0.4, yW, 0.35, 1.55, 0.17], [s * xN, yW + 0.08, 0.0, 1.15, 0.13], [s * 6.25, yW + 0.35, -0.95, 0.55, 0.05]], A)),
    // the Jumo 004s: the intake ring, the starter bullet, the exhaust cone
    ...pair((s) => [
      body([[2.35, yN, 0.3, 0.3], [2.15, yN, 0.4, 0.4], [0.6, yN, 0.43, 0.43], [-1.0, yN, 0.34, 0.34], [-1.5, yN, 0.22, 0.22]], { x: s * xN, ...A }),
      disc(0.27, s * xN, yN, 2.36), P.cyl(0.04, 0.14, 0.35, { x: s * xN, y: yN, z: 2.3, rx: PI / 2, ...M }, 10),
      P.cyl(0.17, 0.21, 0.3, { x: s * xN, y: yN, z: -1.55, rx: PI / 2, ...M }, 12), disc(0.15, s * xN, yN, -1.71),
    ]).flat(),
    // the tailplane part-way up the fin
    ...pair((s) => surface([[s * 0.1, Y + 0.5, -4.5, 0.62, 0.06], [s * 2.5, Y + 0.56, -4.85, 0.33, 0.035]], A)),
    fin([[Y + 0.2, -4.5, 0.75, 0.08], [Y + 1.3, -4.85, 0.48, 0.05], [Y + 1.7, -5.0, 0.28, 0.03]], A),
  ];
});

// ---------------------------------------------------------------- Ta 183 Huckebein (project): 9.2 m, span 10 m

export const buildSowAxTa183 = jet('sow_ta183', () => [
  // the stubby barrel, open at the nose (the HeS 011's intake), the exhaust under the tail
  body([[4.6, Y, 0.4, 0.44], [4.3, Y, 0.55, 0.6], [2.4, Y + 0.04, 0.62, 0.7], [0, Y + 0.04, 0.6, 0.66], [-1.8, Y, 0.45, 0.48], [-2.7, Y - 0.05, 0.33, 0.33]], A),
  P.cyl(0.33, 0.33, 0.02, { y: Y, z: 4.61, rx: PI / 2, color: HOLE }, 16), P.cyl(0.04, 0.12, 0.3, { y: Y, z: 4.45, rx: PI / 2, ...M }, 10),
  P.cyl(0.26, 0.3, 0.3, { y: Y - 0.05, z: -2.75, rx: PI / 2, ...M }, 14), disc(0.24, 0, Y - 0.05, -2.91),
  body([[3.9, Y + 0.5, 0.04, 0.04], [3.5, Y + 0.72, 0.27, 0.24], [2.6, Y + 0.74, 0.28, 0.24], [2.1, Y + 0.6, 0.12, 0.1]], G),
  ...pair((s) => gun(s * 0.42, Y - 0.3, 3.9, 0.6)),
  // the 40° swept mid wing
  ...pair((s) => surface([[s * 0.5, Y - 0.05, 0.2, 1.5, 0.14], [s * 5.0, Y - 0.12, -3.0, 0.6, 0.04]], A)),
  // the tall swept fin and the swept tailplane on its top
  fin([[Y + 0.45, -0.9, 1.1, 0.08], [Y + 1.5, -2.6, 0.7, 0.05], [Y + 2.25, -3.6, 0.55, 0.04]], A),
  ...pair((s) => surface([[s * 0.05, Y + 2.28, -3.65, 0.55, 0.05], [s * 1.6, Y + 2.22, -4.3, 0.28, 0.03]], A)),
]);

// ---------------------------------------------------------------- the Komet family: one tailless airframe

function komet(key, { len, span, fh = 1.45, sweep = 0.43, prop = false, bubble = false, twin = false, doors = false, skid = true }) {
  const n = len / 2, nose = n - (prop ? 0.18 : 0), tail = -n + 0.3, H = span / 2;
  const at = (t) => nose + (tail - nose) * t;
  const secs = [[0, 0.04, 0.04], [0.03, 0.28, 0.3], [0.13, 0.47, 0.54], [0.35, 0.52, 0.62], [0.65, 0.42, 0.5], [0.88, 0.24, 0.28], [1, 0.18, 0.18]];
  const hh = (t) => { for (let i = 0; i < secs.length - 1; i++) { const [a, , ha] = secs[i], [b, , hb] = secs[i + 1]; if (t <= b) return ha + ((hb - ha) * (t - a)) / (b - a); } return 0.18; };
  const zr = at(0.5), tipZ = zr + 1.3 - (H - 0.35) * sweep - 0.62;
  return jet(key, () => [
    body(secs.map(([t, w, h]) => [at(t), Y, w, h]), A, 16),
    // the canopy: B's low framed hood, or the C's and 263's bubble with the spine behind it
    ...(bubble ? [body([[at(0.15), Y + 0.45, 0.04, 0.04], [at(0.2), Y + 0.66, 0.3, 0.28], [at(0.3), Y + 0.72, 0.32, 0.3], [at(0.38), Y + 0.62, 0.18, 0.14]], G),
      body([[at(0.36), Y + 0.6, 0.2, 0.16], [at(0.62), Y + 0.4, 0.1, 0.06]], A)]
      : [body([[at(0.17), Y + 0.42, 0.04, 0.04], [at(0.22), Y + 0.58, 0.26, 0.2], [at(0.36), Y + 0.62, 0.27, 0.2], [at(0.43), Y + 0.54, 0.12, 0.08]], G)]),
    // the swept wing through the fuselage, the MK 108s in its roots
    ...pair((s) => surface([[s * 0.35, Y - 0.1, zr, 1.3, 0.16], [s * H * 0.55, Y - 0.04, (zr + tipZ) / 2 + 0.1, 0.98, 0.1], [s * H, Y + 0.04, tipZ, 0.62, 0.04]], A)),
    ...pair((s) => gun(s * 0.56, Y - 0.1, zr + 1.35, 0.5)),
    // the fin; the Walter motor's nozzle (and the cruise chamber's under it)
    fin([[Y + 0.2, -n + 0.85, 0.85, 0.07], [Y + 0.2 + fh * 0.65, -n + 0.58, 0.55, 0.05], [Y + 0.2 + fh, -n + 0.35, 0.33, 0.03]], A),
    P.cyl(0.14, 0.17, 0.3, { y: Y, z: tail - 0.05, rx: PI / 2, ...M }, 12), disc(0.12, 0, Y, tail - 0.21),
    ...(twin ? [P.cyl(0.08, 0.1, 0.4, { y: Y - 0.2, z: tail + 0.05, rx: PI / 2, ...M }, 10), disc(0.07, 0, Y - 0.2, tail - 0.16)] : []),
    // the generator's windmill on the nose (B)
    ...(prop ? [P.cyl(0.02, 0.1, 0.2, { y: Y, z: nose + 0.08, rx: PI / 2, ...M }, 10), ...[0.5, 0.5 + PI].map((r) => P.box(0.07, 0.26, 0.02, { x: Math.cos(r) * 0.12, y: Y + Math.sin(r) * 0.12, z: nose + 0.06, rz: r - PI / 2, ...M }))] : []),
    // the landing skid, or the 263's gear doors (nose leg, main legs) under the belly
    ...(skid ? [P.box(0.14, 0.08, len * 0.3, { y: Y - hh(0.42) + 0.01, z: at(0.42), ...D })] : []),
    ...(doors ? [P.box(0.22, 0.04, 0.8, { y: Y - hh(0.2) + 0.03, z: at(0.2), color: HOLE }), ...pair((s) => P.box(0.18, 0.04, 1.1, { x: s * 0.2, y: Y - hh(0.5) + 0.02, z: at(0.5), color: HOLE }))] : []),
  ]);
}
export const buildSowAxMe163B = komet('sow_me163b', { len: 5.7, span: 9.3, prop: true });
export const buildSowAxMe163C = komet('sow_me163c', { len: 7.0, span: 9.8, bubble: true, twin: true });
export const buildSowAxMe263 = komet('sow_me263', { len: 7.9, span: 9.5, fh: 1.7, sweep: 0.47, bubble: true, twin: true, doors: true, skid: false });

// ---------------------------------------------------------------- Ba 349 Natter on its mobile launch trailer

/** The Natter in its own frame (axis along z at y = 0, the tail at z = 0, the nose at Ln, the belly at -y) on its
 * launch rail; then the trailer, len overall, with the rail raised to `a` and hinged at its back. */
function natterAirframe({ Ln, r = 0.42, span, ts, kt = 1, lb, rb, nose = 'battery' }, boosters = true) {
  const zw = Ln * 0.47;
  return [
    body([...(nose === 'battery' ? [[Ln, 0, r * 0.6, r * 0.6], [Ln - 0.1, 0, r * 0.76, r * 0.76], [Ln - 0.5, 0, r * 0.94, r * 0.94]]
      : [[Ln, 0, 0.04, 0.04], [Ln - 0.4, 0, r * 0.5, r * 0.5], [Ln - 1.0, 0, r * 0.88, r * 0.88]]),
    [Ln - 1.6, 0, r, r], [1.5, 0, r, r], [0.4, 0, r * 0.88, r * 0.88], [0, 0, r * 0.7, r * 0.7]], B, 16),
    // the nose: the Föhn battery's 24 tubes behind the frangible cap (A, B), or the C's two MK 108s
    ...(nose === 'battery' ? [P.cyl(r * 0.55, r * 0.55, 0.02, { z: Ln + 0.005, rx: PI / 2, ...M }, 16),
      ...[[0, 0], ...Array.from({ length: 6 }, (_, k) => [0.1, k]), ...Array.from({ length: 12 }, (_, k) => [0.19, k / 2])].map(([q, k]) => P.cyl(0.035, 0.035, 0.02, { x: Math.cos(k * PI / 3) * q, y: Math.sin(k * PI / 3) * q, z: Ln + 0.012, rx: PI / 2, color: HOLE }, 8))]
      : pair((s) => gun(s * 0.24, -0.08, Ln - 0.55, 0.9))),
    body([[Ln - 1.0, r - 0.06, 0.04, 0.04], [Ln - 1.25, r + 0.04, 0.24, 0.18], [Ln - 1.9, r + 0.06, 0.26, 0.2], [Ln - 2.2, r - 0.02, 0.12, 0.1]], G),
    // the stub wings, the cruciform tail, the Walter motor's nozzle
    ...pair((s) => surface([[s * 0.3, 0, zw, 0.55, 0.07], [s * span / 2, 0, zw - 0.05, 0.48, 0.05]], B)),
    ...pair((s) => surface([[s * 0.2, 0, 0.55, 0.36 * kt, 0.04], [s * ts, 0, 0.5, 0.28 * kt, 0.03]], B)),
    fin([[0.2, 0.6, 0.4 * kt, 0.04], [r + 0.5 * kt, 0.5, 0.28 * kt, 0.03]], B),
    fin([[-r - 0.25 * kt, 0.5, 0.28 * kt, 0.03], [-0.2, 0.6, 0.4 * kt, 0.04]], B),
    P.cyl(0.18, 0.22, 0.25, { z: -0.08, rx: PI / 2, ...M }, 12), disc(0.16, 0, 0, -0.21),
    // the four Schmidding boosters round the tail, each with its nozzle and its two straps (dropped once in flight)
    ...!boosters ? [] : [1, -1].flatMap((s) => [1, -1].flatMap((t) => {
      const q = r + rb - 0.04, x = s * q * 0.74, y = t * q * 0.67;
      return [P.cyl(rb * 0.8, rb, lb, { x, y, z: lb / 2 - 0.25, rx: PI / 2, ...M }, 12), disc(rb * 0.7, x, y, -0.26, 10),
        P.cyl(rb * 0.3, rb * 0.8, 0.15, { x, y, z: lb - 0.18, rx: PI / 2, ...M }, 10),
        ...[0.15, lb - 0.5].map((z) => P.box(0.06, 0.06, 0.1, { x: x * 0.85, y: y * 0.85, z, rz: Math.atan2(y, x), ...S }))];
    })),
  ];
}
function natter(o) {
  const { len, Ln, r = 0.42, a = 1.13 } = o, Lr = Ln + 0.6;
  const local = [
    ...natterAirframe(o),
    // the launch rail under the belly: the box girder, its guides, the shoes up to the fuselage
    P.box(0.3, 0.3, Lr, { y: -0.95, z: Lr / 2 - 0.3, ...D }),
    ...pair((s) => P.box(0.06, 0.08, Lr, { x: s * 0.1, y: -0.77, z: Lr / 2 - 0.3, ...S })).flat(),
    ...pair((s) => Array.from({ length: 6 }, (_, k) => P.box(0.03, 0.26, 0.05, { x: s * 0.16, y: -0.95, z: 0.2 + (k * (Lr - 1.2)) / 5, rx: k % 2 ? 0.5 : -0.5, ...S }))).flat(),
    ...[1.2, Ln * 0.62].map((z) => P.box(0.14, 0.4, 0.3, { y: -0.56 - (r - 0.42), z, ...S })),
  ];
  // the rail's foot (local y -1.1, z -0.3) on the hinge at H; W: local (y, z) -> world [y, z]
  const deck = 0.95, zb = -len / 2, H = [deck + 0.35, zb + 1.9], ca = Math.cos(a), sa = Math.sin(a);
  const py = H[0] + 1.1 * ca + 0.3 * sa, pz = H[1] - 1.1 * sa + 0.3 * ca;
  const W = (y, z) => [py + y * ca + z * sa, pz - y * sa + z * ca];
  const zf = zb + len - 1.6, za = zb + 1.6, zc = zf - 0.75, [my, mz] = W(-1.1, Lr * 0.45);
  return vehicle(() => ({ hull: grime(merge([
    merge(local).rotateX(-a).translate(0, py, pz),
    // the trailer: the frame and its deck, two axles, the mudguards, the drawbar to the towing eye
    ...pair((s) => P.box(0.16, 0.22, zf - zb, { x: s * 0.55, y: deck - 0.14, z: (zb + zf) / 2, ...B })).flat(),
    P.box(2.0, 0.06, zf - zb, { y: deck, z: (zb + zf) / 2, ...B }),
    ...[zb + 0.1, za, zc, zf - 0.1].map((z) => P.box(1.3, 0.14, 0.12, { y: deck - 0.14, z, ...B })),
    ...[za, zc].flatMap((z) => [...pair((s) => wheel(s * 0.82, 0.42, 0.22, z)).flat(), rod([-0.82, 0.42, z], [0.82, 0.42, z], 0.05),
      ...pair((s) => [P.box(0.14, 0.28, 0.8, { x: s * 0.55, y: 0.66, z, ...S }), P.box(0.32, 0.04, 1.0, { x: s * 0.84, y: 0.92, z, ...B })]).flat()]),
    rod([0.5, deck - 0.15, zf - 0.1], [0, 0.62, zb + len - 0.16], 0.05, B), rod([-0.5, deck - 0.15, zf - 0.1], [0, 0.62, zb + len - 0.16], 0.05, B),
    P.torus(0.08, 0.025, { y: 0.62, z: zb + len - 0.105, rx: PI / 2, ...S }, 10),
    // the hinge, the two struts and the ram holding the rail up, the outrigger jacks, the firing box
    P.box(0.5, 0.4, 0.4, { y: deck + 0.17, z: H[1], ...D }), P.cyl(0.07, 0.07, 0.7, { y: H[0], z: H[1], rz: PI / 2, ...S }, 10),
    ...pair((s) => rod([s * 0.6, deck, mz + 1.2], [s * 0.14, my, mz], 0.06, B)).flat(),
    rod([0, deck + 0.1, mz + 0.4], [0, my - 0.05, mz - 0.05], 0.09, M), rod([0, deck + 0.1, mz + 0.4], [0, (deck + my) / 2, (mz * 2 + 0.4) / 2], 0.13, S),
    ...pair((s) => [zb + 0.35, zf - 0.3].flatMap((z) => [rod([s * 0.95, deck, z], [s * 0.95, 0.05, z], 0.06, M), P.cyl(0.16, 0.18, 0.05, { x: s * 0.95, y: 0.025, z, ...S }, 12)])).flat(),
    P.box(0.7, 0.55, 0.6, { x: 0.45, y: deck + 0.3, z: zf - 0.5, ...D }),
  ]), 1.0, 0.2, 0.8) }));
}
const BA349A = { len: 6.5, Ln: 5.7, span: 3.6, ts: 1.0, lb: 1.25, rb: 0.11 };
export const buildSowAxBa349A = natter(BA349A);
export const buildSowAxBa349B = natter({ len: 6.8, Ln: 6.0, span: 4.0, ts: 1.3, kt: 1.3, lb: 1.65, rb: 0.14 });
export const buildSowAxBa349C = natter({ len: 7.0, Ln: 6.4, r: 0.48, span: 4.2, ts: 1.35, kt: 1.35, lb: 1.65, rb: 0.14, nose: 'cannon' });
/** The Ba 349 A in flight, level, nose along +z: the bare airframe, its boosters gone. */
export const buildSowAxBa349Flight = vehicle(() => ({ hull: merge(natterAirframe(BA349A, false)).translate(0, 0, -BA349A.Ln / 2) }));
