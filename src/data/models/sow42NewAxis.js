// State of War: 1942's late German specials (iron_pact), at the detail level of sow42TanksAxis.js / sow42GunsAxis.js:
// z forward, y up, the ground at y = 0, metres. Parts that take the doctrine's camouflage are { color: BODY, ...C }.
//   rockets      21 cm Nebelwerfer 42 (five tubes), 30 cm Nebelwerfer 42 (six frames, the rockets in them)
//   amphibians   Schwimmpanzer II (the pontoons), Tauchpanzer III (sealed, the hose and its buoy), Panzerfähre (the
//                armoured boat hull on the Panzer IV's running gear, open cargo well, the cab, twin screws)
//   Fi 103       on its handling trolley (V-1), on a short mobile ramp section (A-5: the longer wing with the cable
//                cutters), the long F-1 with the piloted variant's cockpit on the ramp; and in flight
//   A4 family    on the Meillerwagen in its transport position: A4, A4b (swept wings), A9 (the big strakes, the
//                cockpit); and the A4 in flight
// No markings, no crew.
import * as THREE from 'three';
import { P, merge, pair, grime, part } from '../units/geometry.js';
import { stationHull, roadWheelGeometry, meshAdder } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { vehicle } from './support.js';
import { body, surface, fin } from './airKit.js';
import { STEEL, RUBBER, GLASS, C, trackBelt, sprocket, hatchSq, periscope, aerial, jerrycan, tools } from './sow42Detail.js';
import { buildSowAxPz2, buildSowAxPz3 } from './sow42TanksAxis.js';

const PI = Math.PI;
const BODY = 0x6a6a4a;
const DARK = 0x4a4a34;
const B = { color: BODY, ...C };
const S = { color: STEEL };
const D = { color: DARK, ...C };
const R = { color: RUBBER, surf: 'rubber' };
const M = { color: 0x3a3a36, surf: 'metal' };
const HOLE = 0x23251f;
const cache = {};
const once = (key, make) => (cache[key] ??= make());

// ---------------------------------------------------------------- the kit (copied from sow42GunsAxis / sow42TanksAxis)

const Yv = new THREE.Vector3(0, 1, 0);
/** A round bar from a to b ([x, y, z]), radius r at a and r2 at b. */
function rod(a, b, r, o = S, n = 8, r2 = r) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = P.cyl(r2, r, L, o, n);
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
const tube = (L, r0, r1, z0, y = 0, x = 0, o = B, n = 14) => P.cyl(r1, r0, L, { x, y, z: z0 + L / 2, rx: PI / 2, ...o }, n);
const bore = (r, z, y = 0, x = 0) => P.cyl(r, r, 0.02, { x, y, z, rx: PI / 2, color: HOLE }, 12);
const handwheel = (x, y, z, xTo, r = 0.1) => [P.torus(r, 0.016, { x, y, z, ry: PI / 2, color: STEEL }, 14), P.box(0.02, r * 1.9, 0.02, { x, y, z, color: STEEL }), rod([x, y, z], [xTo, y, z], 0.018)];
/** A wheel, axle along x, at (x, y, z): the tyre, the pressed disc, the hub. */
function wheel(x, r, w, z = 0, y = r, kind = 'disc') {
  const s = Math.sign(x) || 1, ri = r * 0.72, ax = { x, y, z, rz: PI / 2 };
  return [
    P.cyl(r, r, w, { ...ax, ...R }, 20),
    P.cyl(ri, ri, w + 0.02, { ...ax, ...B }, 18),
    P.cyl(ri * 0.45, ri * 0.55, w + 0.08, { ...ax, ...B }, 12),
    P.cyl(r * 0.12, r * 0.12, w + 0.14, { ...ax, ...S }, 8),
    ...(kind === 'disc' ? Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * PI * 2, q = ri * 0.75;
      return P.cyl(ri * 0.12, ri * 0.12, 0.02, { x: x + s * (w / 2 + 0.01), y: y + Math.cos(a) * q, z: z + Math.sin(a) * q, rz: PI / 2, color: HOLE }, 8); }) : []),
  ];
}
/** Split tubular trails hinged at (±hx, hy, hz), len long, opened by `spread`: the spades, the trail eyes. */
function trails({ hx, hy, hz, len, spread, ey = 0.12, w = 0.1, spadeW = 0.3, spadeH = 0.26 }) {
  return pair((s) => {
    const a = [s * hx, hy, hz], dx = s * Math.sin(spread) * len, dz = -Math.cos(spread) * len, end = [a[0] + dx, ey, hz + dz], yaw = Math.atan2(dx, dz);
    return [
      rod(a, end, w / 2, B, 10, w * 0.42),
      P.box(w * 1.5, w * 1.3, 0.24, { x: a[0], y: hy, z: hz, ry: yaw, ...B }),
      P.box(spadeW, spadeH, 0.035, { x: end[0], y: spadeH / 2 - 0.08, z: end[2], ry: yaw, color: STEEL }),
      P.torus(0.06, 0.02, { x: end[0], y: ey + w / 2 + 0.01, z: end[2], rx: PI / 2, color: STEEL }, 10),
    ];
  }).flat();
}
/** A launcher on its carriage: hull (fixed), upper (traverses about `at`), gun (world coordinates at zero elevation,
 * raised by e about the trunnions' axis through `pivot`). */
const mount = ({ hull, upper, gun, at, pivot, e, muzzle }) => vehicle(() => ({
  hull: grime(merge(hull), 1.0, 0.2, 0.8),
  turret: { geo: grime(merge(upper), 1.6, 0.3, 0.4).translate(-at[0], -at[1], -at[2]), at },
  gun: { geo: merge(gun).translate(-pivot[0], -pivot[1], -pivot[2]).rotateX(-e), at: [pivot[0] - at[0], pivot[1] - at[1], pivot[2] - at[2]], pitch: 0 },
  muzzle: [0, Math.sin(e) * muzzle, Math.cos(e) * muzzle],
  recoil: 0.02,
}));
/** A static model: one hull. */
const still = (make, clean = 1.0, dirty = 0.2) => vehicle(() => ({ hull: grime(merge(make()), clean, dirty, 0.8) }));
/** Extra parts on a rigged tank's hull (sow42TanksAxis addParts). */
const addParts = (build, extra) => { let g; return (mats) => { const r = build(mats); meshAdder(r.root.children[0])(g ??= grime(merge(extra()), 1.2, 0.3), mats.body); return r; }; };
const hullOf = (stations, o = B) => stationHull(stations, o);
const sec = (z, b, t, w, ch = 0.03) => [z, [[0, b], [w, b], [w, t - ch], [w - ch, t], [0, t]]];
/** Thin plates standing on a closed plan [[x, z], …] at y0, h high. */
function walls(poly, y0, h, t = 0.06, o = B) {
  return poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    const g = P.box(L + t, h, t, o);
    g.translate(0, h / 2, 0); g.rotateY(Math.atan2(-dz, dx)); g.translate((a[0] + b[0]) / 2, y0, (a[1] + b[1]) / 2);
    return g;
  });
}
/** Tracks and suspension, both sides (sow42TanksAxis running()). */
function running({ tx, zs, wr, wy = wr + 0.05, spr, idl, rollers = [], width, wheelW = 0.3, hw, teeth = 13, pitch = 0.16 }) {
  const wheels = pair((s) => zs.map((z) => ({ x: s * tx, y: wy, z }))).flat();
  const ring = (z) => ({ z, y: wy, r: wr + 0.03 });
  const belt = [idl, ...zs.slice().sort((a, b) => a - b).map(ring), spr, ...rollers.slice().sort((a, b) => b.z - a.z)];
  const parts = [
    ...pair((s) => trackBelt(s * tx, belt, { width, pitch })).flat(),
    ...pair((s) => [...sprocket(s * tx, spr.y, spr.z, spr.r, width * 0.7, teeth, BODY), ...sprocket(s * tx, idl.y, idl.z, idl.r, width * 0.7, 0, BODY)]).flat(),
    ...pair((s) => [spr, idl].map((c) => P.cyl(c.r * 0.38, c.r * 0.46, tx - hw, { x: (s * (tx + hw)) / 2, y: c.y, z: c.z, rz: PI / 2, ...B }, 12))).flat(),
    ...pair((s) => rollers.flatMap((r) => [
      P.cyl(r.r - 0.025, r.r - 0.025, width * 0.6, { x: s * tx, y: r.y, z: r.z, rz: PI / 2, ...B }, 12),
      P.cyl(0.035, 0.035, tx - hw, { x: (s * (tx + hw)) / 2, y: r.y, z: r.z, rz: PI / 2, color: STEEL }, 6),
    ])).flat(),
    ...wheels.map((w) => { const inner = Math.abs(w.x) - wheelW / 2, L = Math.max(0.04, inner - hw + 0.03); return P.cyl(0.055, 0.055, L, { x: Math.sign(w.x) * (hw + L / 2 - 0.02), y: w.y, z: w.z, rz: PI / 2, color: STEEL }, 8); }),
  ];
  return { gear: { wheels, wheelR: wr }, wheel: roadWheelGeometry(wr, wheelW, BODY, 1), parts };
}
/** A small screw: the hub and three blades, axis along z. */
const screw = (x, y, z, r = 0.3) => [P.cyl(0.07, 0.07, 0.16, { x, y, z, rx: PI / 2, ...M }, 10),
  ...[0, 1, 2].map((k) => P.box(0.05, r * 2 - 0.1, 0.12, { x, y, z, rz: (k * PI) / 3 + 0.3, rx: 0.4, ...M }))];

// ---------------------------------------------------------------- 21 cm Nebelwerfer 42: five big tubes in a ring

export const buildSowAxNw42_21 = (() => {
  const wr = 0.4, wx = 0.78, ay = wr, top = ay + 0.09, py = 1.0, pz = 0.0, e = 0.5, piv = [0, py, pz];
  const hull = [
    ...pair((s) => wheel(s * wx, wr, 0.16)).flat(),
    rod([-wx, ay, 0], [wx, ay, 0], 0.05, S, 10),
    P.box(0.6, 0.2, 0.42, { y: ay, ...B }),
    ...pair((s) => P.box(0.16, 0.1, 0.36, { x: s * (wx - 0.22), y: ay - 0.02, color: STEEL })),
    ...trails({ hx: 0.18, hy: ay, hz: -0.3, len: 1.95, spread: 0.5, w: 0.11, spadeW: 0.34, spadeH: 0.3 }),
    rod([0, ay - 0.05, 0.2], [0, 0.06, 0.72], 0.04), P.cyl(0.15, 0.16, 0.05, { y: 0.025, z: 0.74, ...D }, 12),          // the front support leg
  ];
  const upper = [
    P.cyl(0.16, 0.18, 0.06, { y: top + 0.03, ...D }, 14),
    P.box(0.86, 0.05, 0.4, { y: top + 0.085, ...B }),
    ...pair((s) => prism([[-0.2, top + 0.1], [0.2, top + 0.1], [0.08, py + 0.05], [-0.08, py + 0.05]], s * 0.43, 0.05)),
    ...handwheel(-0.6, top + 0.2, -0.05, -0.45, 0.08),
  ];
  const ring = Array.from({ length: 5 }, (_, k) => { const a = -PI / 2 + (k * 2 * PI) / 5; return [Math.cos(a) * 0.27, Math.sin(a) * 0.27]; });
  const gun = [
    rod([-0.45, py, pz], [0.45, py, pz], 0.04, S, 10),
    ...ring.flatMap(([x, y]) => [tube(1.3, 0.12, 0.12, pz - 0.5, py + y, x, B, 14), bore(0.1, pz + 0.805, py + y, x),
      P.box(0.05, 0.05, 0.04, { x: x * 0.8, y: py + y * 0.8, z: pz - 0.52, ...S })]),
    ...[-0.4, 0.55].map((z) => P.cyl(0.43, 0.43, 0.09, { y: py, z: pz + z, rx: PI / 2, ...B }, 5)),           // the two pentagonal frames
    tube(1.0, 0.08, 0.08, pz - 0.35, py, 0, S, 10),                                                            // the centre spar
    P.box(0.05, 0.2, 0.55, { x: -0.42, y: py - 0.14, z: pz - 0.1, ...S }),
  ];
  return mount({ hull, upper, gun, at: [0, top, 0], pivot: piv, e, muzzle: 0.8 });
})();

// ---------------------------------------------------------------- 30 cm Nebelwerfer 42: six open frames, two rows of three

export const buildSowAxNw42_30 = (() => {
  const wr = 0.42, wx = 0.85, ay = wr, top = ay + 0.09, py = 1.05, pz = -0.1, e = 0.55, piv = [0, py, pz];
  const hull = [
    ...pair((s) => wheel(s * wx, wr, 0.18, 0, wr, 'dish')).flat(),
    rod([-wx, ay, 0], [wx, ay, 0], 0.055, S, 10),
    P.box(0.7, 0.22, 0.46, { y: ay, ...B }),
    ...trails({ hx: 0.2, hy: ay, hz: -0.32, len: 1.8, spread: 0.48, w: 0.12, spadeW: 0.36, spadeH: 0.3 }),
    rod([0, ay - 0.05, 0.22], [0, 0.06, 0.7], 0.045), P.cyl(0.16, 0.17, 0.05, { y: 0.025, z: 0.72, ...D }, 12),
  ];
  const upper = [
    P.cyl(0.18, 0.2, 0.06, { y: top + 0.03, ...D }, 14),
    P.box(1.1, 0.05, 0.44, { y: top + 0.085, ...B }),
    ...pair((s) => prism([[-0.25, top + 0.1], [0.25, top + 0.1], [0.08, py + 0.05], [-0.08, py + 0.05]], s * 0.62, 0.05)),
    ...handwheel(-0.78, top + 0.22, -0.05, -0.62, 0.08),
  ];
  const L = 1.35, hw = 0.19, xs = [-0.4, 0, 0.4], ys = [-0.2, 0.2];
  const frame = (x, y) => [
    ...[-1, 1].flatMap((i) => [-1, 1].map((j) => P.box(0.035, 0.035, L, { x: x + i * hw, y: y + j * hw, z: pz + 0.2, ...S }))),       // the corner rails
    ...[-0.45, 0.25, 0.8].flatMap((u) => [P.box(hw * 2 + 0.03, 0.03, 0.05, { x, y: y + hw, z: pz + u, ...S }), P.box(hw * 2 + 0.03, 0.03, 0.05, { x, y: y - hw, z: pz + u, ...S }),
      P.box(0.03, hw * 2 + 0.03, 0.05, { x: x + hw, y, z: pz + u, ...S }), P.box(0.03, hw * 2 + 0.03, 0.05, { x: x - hw, y, z: pz + u, ...S })]),
    tube(1.0, 0.15, 0.15, pz - 0.45, y, x, { color: 0x55584a }, 14),                                            // the 30 cm rocket…
    P.cyl(0.02, 0.15, 0.32, { x, y, z: pz + 0.71, rx: PI / 2, color: 0x55584a }, 14),                          // …its ogive head
    P.cyl(0.11, 0.13, 0.08, { x, y, z: pz - 0.48, rx: PI / 2, color: HOLE }, 12),                              // the venturi ring at the back
    P.box(0.03, hw - 0.15 + 0.02, 0.05, { x: x + hw - 0.02, y, z: pz + 0.25, ...S }),                          // the guide shoe to the rail
  ];
  const gun = [
    rod([-0.64, py, pz], [0.64, py, pz], 0.04, S, 10),
    ...xs.flatMap((x) => ys.flatMap((y) => frame(x, py + y))),
    ...[-0.3, 0.55].map((z) => P.box(1.25, 0.06, 0.06, { y: py, z: pz + z, ...S })),                          // the cross members joining the frames
    P.box(0.05, 0.22, 0.6, { x: -0.62, y: py - 0.2, z: pz, ...S }),
  ];
  return mount({ hull, upper, gun, at: [0, top, 0], pivot: piv, e, muzzle: 0.9 });
})();

// ---------------------------------------------------------------- Schwimmpanzer II: the Panzer II between its pontoons

export const buildSowAxSchwimmPz2 = addParts(buildSowAxPz2, () => {
  const float = (s) => {
    const g = hullOf([sec(-2.7, 0.62, 1.2, 0.3, 0.04), sec(-2.4, 0.45, 1.28, 0.42, 0.05), sec(1.9, 0.45, 1.28, 0.42, 0.05), sec(2.7, 0.8, 1.28, 0.3, 0.05), sec(3.05, 1.05, 1.28, 0.1, 0.02)]);
    return g.translate(s * 1.62, 0, 0);
  };
  return [
    ...pair((s) => [
      float(s),
      ...[-1.6, 0.0, 1.5].map((z) => P.box(0.62, 0.12, 0.2, { x: s * 1.15, y: 1.05, z, ...B })),               // the girders from the hull
      P.box(0.86, 0.03, 4.0, { x: s * 1.62, y: 1.29, z: 0.1, color: DARK }),                                      // the walkway on top
      ...[-2.2, 2.3].map((z) => P.cyl(0.05, 0.06, 0.14, { x: s * 1.62, y: 1.35, z, ...S }, 8)),                 // bollards
      P.box(0.04, 0.5, 0.6, { x: s * 1.62, y: 0.75, z: -2.95, ...S }),                                         // the rudder behind each float
    ]).flat(),
    ...screw(0, 0.62, -2.75, 0.28), rod([0, 0.62, -2.35], [0, 0.62, -2.72], 0.04, M),                          // the screw at the tail
  ];
});

// ---------------------------------------------------------------- Tauchpanzer III: sealed, the hose coiled on the deck, its buoy

export const buildSowAxTauchPz3 = addParts(buildSowAxPz3, () => [
  P.cyl(1.12, 1.15, 0.1, { y: 1.83, z: 0.2, ...R }, 24),                                                       // the rubberised cover round the turret ring
  P.box(0.82, 0.56, 0.26, { y: 2.08, z: 1.2, ...R }),                                                          // the mantlet's rubber sheet
  P.cyl(0.07, 0.07, 0.2, { y: 2.08, z: 3.55, rx: PI / 2, ...R }, 10),                                         // the muzzle cap
  P.box(0.3, 0.3, 0.2, { x: 0.45, y: 1.45, z: 2.04, ...R }),                                                   // the hull MG's rubber cap
  P.cyl(0.33, 0.35, 0.08, { y: 2.42, z: -0.6, ...R }, 16),                                                     // the cupola's cover
  // the 18 m hose coiled on the engine deck, the buoy with its aerial mast and the hose's end in it
  ...[0, 1, 2].map((k) => P.torus(0.5 - k * 0.04, 0.07, { x: 0.35, y: 1.86 + k * 0.12, z: -1.55, rx: PI / 2, ...R }, 20)),
  P.cyl(0.32, 0.32, 0.9, { x: -0.55, y: 2.1, z: -2.15, rz: PI / 2, ...B }, 14), ...pair((s) => P.sphere(0.32, { x: -0.55 + s * 0.45, y: 2.1, z: -2.15, sx: 0.5, ...B }, 12, 8)).flat(),
  ...pair((s) => P.box(0.1, 0.3, 0.5, { x: -0.55 + s * 0.3, y: 1.9, z: -2.15, ...S })).flat(),               // its cradle on the deck
  rod([-0.55, 2.4, -2.15], [-0.55, 3.6, -2.15], 0.025), P.box(0.3, 0.04, 0.04, { x: -0.55, y: 3.5, z: -2.15, ...S }),
  rod([0.05, 1.98, -1.75], [-0.2, 2.1, -2.0], 0.07, R),
  // the exhausts' non-return valves: two pipes up the tail, the air intakes' sealing covers
  ...pair((s) => [rod([s * 0.55, 0.95, -2.95], [s * 0.55, 2.05, -2.95], 0.06, M), P.cyl(0.09, 0.09, 0.14, { x: s * 0.55, y: 2.1, z: -2.95, ...M }, 10)]).flat(),
  ...pair((s) => P.box(0.16, 0.36, 0.95, { x: s * 1.27, y: 1.5, z: -1.9, ...R })).flat(),
]);

// ---------------------------------------------------------------- Panzerfähre: the armoured boat on the Panzer IV's running gear

export const buildSowAxPanzerfaehre = (mats) => rig(once('ax_pzfaehre', () => {
  const bog = [1.45, 0.48, -0.49, -1.46], zs = bog.flatMap((c) => [c + 0.25, c - 0.25]);
  const r = running({ tx: 1.2, zs, wr: 0.235, spr: { z: 2.5, y: 0.78, r: 0.33 }, idl: { z: -2.62, y: 0.62, r: 0.3 },
    rollers: [1.55, 0.55, -0.5, -1.5].map((z) => ({ z, y: 0.98, r: 0.11 })), width: 0.4, wheelW: 0.3, hw: 0.92, teeth: 14 });
  const deck = 1.75, rim = 2.55;
  const st = (z, b, w1, w2, w3, t) => [z, [[0, b], [w1, b], [w2, (b + t) / 2], [w3, t], [0, t]]];
  const well = [[-1.5, -3.25], [1.5, -3.25], [1.58, 1.9], [-1.58, 1.9]];
  return {
    gear: r.gear, wheel: r.wheel,
    hull: grime(merge([
      ...r.parts,
      ...pair((s) => bog.flatMap((c) => [P.box(0.14, 0.26, 0.3, { x: s * 0.99, y: 0.6, z: c, color: DARK }), P.box(0.06, 0.05, 0.6, { x: s * 1.0, y: 0.47, z: c, color: STEEL })])).flat(),
      hullOf([sec(-2.95, 0.5, 1.15, 0.92), sec(-2.75, 0.42, 1.15, 0.92), sec(2.2, 0.42, 1.15, 0.92), sec(2.62, 0.56, 1.13, 0.92), sec(2.75, 0.9, 1.12, 0.92, 0.02)]),
      // the boat hull over the tracks: the flared sides, the raked bow, the transom stern
      hullOf([st(-3.45, 1.3, 1.1, 1.45, 1.5, deck), st(-3.1, 1.08, 1.0, 1.55, 1.6, deck), st(2.3, 1.08, 1.0, 1.55, 1.62, deck), st(3.2, 1.45, 0.7, 1.3, 1.5, deck + 0.2), st(3.75, 2.05, 0.2, 0.6, 0.9, deck + 0.5)]),
      // the open cargo well: its walls, the floor's planking, the rubbing strake round the sheer
      ...walls(well, deck - 0.02, rim - deck + 0.02),
      P.box(2.9, 0.03, 5.0, { y: deck + 0.01, z: -0.7, color: 0x5a5a48 }),
      ...pair((s) => P.box(0.08, 0.1, 5.2, { x: s * 1.6, y: rim - 0.05, z: -0.67, ...B })).flat(),
      ...pair((s) => P.box(0.1, 0.12, 6.0, { x: s * 1.6, y: 1.55, z: 0, color: DARK })).flat(),
      // the armoured cab at the bow: sloped front, vision slits, hatches; the foredeck with its bollards
      hullOf([sec(1.9, deck, rim + 0.3, 1.55), sec(2.6, deck, rim + 0.3, 1.5), sec(3.25, deck + 0.2, rim - 0.1, 1.3, 0.02)]),
      ...[-0.7, 0, 0.7].map((x) => P.box(0.3, 0.04, 0.03, { x, y: rim + 0.01, z: 3.05, rx: -0.6, color: GLASS })),
      ...pair((s) => hatchSq(s * 0.75, rim + 0.3, 2.25, 0.55, 0.5)).flat(),
      ...pair((s) => P.cyl(0.06, 0.07, 0.18, { x: s * 0.5, y: 2.2, z: 3.55, ...S }, 8)).flat(),
      ...periscope(-0.4, rim + 0.3, 2.56),
      // the stern: twin screws and rudders under the transom, the shafts from the hull; a ladder, cleats, the aerial
      ...pair((s) => [rod([s * 0.55, 1.2, -3.2], [s * 0.55, 0.75, -3.65], 0.05, M), ...screw(s * 0.55, 0.72, -3.68, 0.34),
        P.box(0.04, 0.6, 0.45, { x: s * 0.55, y: 0.85, z: -3.98, ...S }), rod([s * 0.55, 1.1, -3.9], [s * 0.55, 1.45, -3.4], 0.03)]).flat(),
      ...[-0.4, 0.4].map((x) => P.cyl(0.05, 0.06, 0.16, { x, y: rim + 0.06, z: -3.25, ...S }, 8)),
      ...[2.1, 2.3, 2.5].map((y) => P.box(0.4, 0.03, 0.03, { x: 0.9, y, z: -3.3, ...S })),
      ...pair((s) => P.box(0.03, 0.75, 0.03, { x: 0.9 + s * 0.2, y: 2.3, z: -3.3, ...S })).flat(),
      ...jerrycan(-1.2, deck, -2.9), ...jerrycan(-0.95, deck, -2.9), ...tools(1.2, deck, -1.5, ['shovel']),
      ...aerial(-1.3, rim + 0.3, 2.1, 1.2),
      P.box(0.5, 0.25, 0.9, { x: 0, y: deck + 0.12, z: -2.6, color: DARK }),                                    // the engine hatch in the floor's back
    ]), 1.3, 0.35),
    turret: grime(merge([P.cyl(0.32, 0.34, 0.1, { y: 0.05, ...D }, 14), P.box(0.6, 0.38, 0.04, { y: 0.29, z: 0.2, ...B }), P.box(0.1, 0.1, 0.4, { y: 0.2, color: STEEL })]), 0.9, 0, 0.3),
    gun: merge([P.cyl(0.026, 0.026, 0.7, { z: 0.35, rx: PI / 2, ...S }, 6), P.box(0.08, 0.1, 0.25, { z: -0.05, ...S })]),
  };
}), mats, { turretAt: [0, 2.85, 2.2], gunAt: [0, 0.2, 0.15], muzzle: 0.75 });

// ---------------------------------------------------------------- Fi 103

/** The Fi 103's airframe, nose at z = zn, its axis at y: fuselage, the straight wing, the tailplane, the fin, the Argus
 * pulse jet over the tail on its pylon, the air-log vane in the nose. o: ext (fuselage stretch), span, cutters,
 * cockpit (the piloted variant's). */
function fi103(zn, y, { ext = 0, span = 5.37, cutters = false, cockpit = false } = {}) {
  const c = { color: 0x6c7058, ...C };
  const f = (d) => zn - (d > 1.8 ? d + ext : d);                                                               // a station d metres back from the nose
  const zw = zn - 3.85 - ext * 0.5, zt = f(7.3), jf = f(8.32) + 3.48, je = f(8.32), jy = y + 0.41 + 0.32;
  return [
    body([[zn, y, 0.02, 0.02], [zn - 0.15, y, 0.13, 0.13], [zn - 0.5, y, 0.27, 0.27], [zn - 1.1, y, 0.37, 0.37], [f(1.8), y, 0.41, 0.41], [f(5.0), y, 0.41, 0.41],
      [f(6.2), y + 0.02, 0.36, 0.36], [f(7.3), y + 0.05, 0.22, 0.22], [f(7.74), y + 0.07, 0.1, 0.1]].map(([z, yy, w, d]) => [z, yy, w, d, 2]), c, 18),
    P.cyl(0.004, 0.06, 0.12, { y, z: zn + 0.04, rx: PI / 2, ...M }, 8), P.box(0.03, 0.34, 0.05, { y, z: zn + 0.08, rz: 0.4, ...M }),   // the air-log's vane
    P.cyl(0.418, 0.418, 0.04, { y, z: f(1.8), rx: PI / 2, ...M }, 18), P.cyl(0.418, 0.418, 0.04, { y, z: f(5.0), rx: PI / 2, ...M }, 18), // the section joints
    surface([[-span / 2, y, zw, 0.54, 0.06], [span / 2, y, zw, 0.54, 0.06]], c),                                // the straight wing through the fuselage
    ...(cutters ? pair((s) => P.box(span * 0.4, 0.05, 0.06, { x: s * span * 0.28, y, z: zw + 0.56, ...M })).flat() : []),
    surface([[-1.0, y + 0.05, zt + 0.1, 0.32, 0.035], [1.0, y + 0.05, zt - 0.02, 0.22, 0.03]], c),            // the tailplane
    fin([[y + 0.1, zt + 0.05, 0.5, 0.04], [jy - 0.12, zt - 0.1, 0.36, 0.035]], c),                              // the fin, up to the jet tube
    // the Argus As 014: the valve head and its grid, the tube tapering back; the pylon over the wing
    P.cyl(0.27, 0.3, 0.12, { y: jy, z: jf - 0.06, rx: PI / 2, ...M }, 16), P.cyl(0.25, 0.25, 0.02, { y: jy, z: jf + 0.005, rx: PI / 2, color: HOLE }, 14),
    tube(0.55, 0.3, 0.3, jf - 0.67, jy, 0, M, 16), tube(0.5, 0.22, 0.3, jf - 1.17, jy, 0, M, 14), tube(jf - 1.17 - je, 0.2, 0.22, je, jy, 0, M, 14),
    P.cyl(0.2, 0.2, 0.02, { y: jy, z: je - 0.005, rx: PI / 2, color: HOLE }, 12),
    P.box(0.1, 0.3, 0.42, { y: y + 0.5, z: jf - 0.35, ...M }),
    ...(cockpit ? [body([[jf + 1.35, y + 0.3, 0.05, 0.05], [jf + 1.0, y + 0.42, 0.26, 0.22], [jf + 0.35, y + 0.44, 0.28, 0.24], [jf + 0.1, y + 0.36, 0.2, 0.15]].map(([z, yy, w, d]) => [z, yy, w, d, 2]), { color: GLASS }, 14),
      ...[0.55, 0.95].map((dz) => P.box(0.5, 0.03, 0.03, { y: y + 0.6, z: jf + dz, rx: 0.2, ...M }))] : []),
  ];
}
/** The handling trolley (Zubringerwagen): the low frame on four small wheels, the saddles, the tow bar. */
const trolley = (z0, z1, y) => [
  ...pair((s) => P.box(0.12, 0.16, z1 - z0, { x: s * 0.32, y: 0.5, z: (z0 + z1) / 2, ...B })).flat(),
  ...[z0 + 0.1, (z0 + z1) / 2, z1 - 0.1].map((z) => P.box(0.76, 0.12, 0.12, { y: 0.5, z, ...B })),
  ...[z0 + 0.55, z1 - 0.55].flatMap((z) => [...pair((s) => wheel(s * 0.62, 0.27, 0.16, z)).flat(), rod([-0.62, 0.27, z], [0.62, 0.27, z], 0.04),
    ...pair((s) => P.box(0.1, 0.2, 0.3, { x: s * 0.32, y: 0.38, z, ...S })).flat()]),
  ...[z0 + 1.3, z1 - 1.5].flatMap((z) => [P.box(0.5, y - 0.58, 0.22, { y: (y + 0.58) / 2 - 0.15, z, ...D }), P.box(0.1, 0.1, 0.3, { x: 0.3, y: y - 0.25, z, ...S })]),
  rod([0.3, 0.5, z1], [0, 0.45, z1 + 2.5], 0.035), rod([-0.3, 0.5, z1], [0, 0.45, z1 + 2.5], 0.035), P.torus(0.07, 0.022, { y: 0.45, z: z1 + 2.56, rx: PI / 2, ...S }, 10),
];
/** A short mobile ramp section: the box girder and the slotted tube, pitched up by a, its rear on a two-wheeled axle and
 * the front on an A-frame trestle; `missile` (local coordinates, the ramp's top at y = 0) rides on the piston sled. */
function ramp(len, a, rearY, missile) {
  const h = 0.45, mid = rearY + (len / 2) * Math.sin(a);
  const W = (y, z) => [mid + y * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - y * Math.sin(a)];               // local (y, z) -> world [y, z]
  const local = merge([
    P.box(0.6, h, len, { y: -h / 2 - 0.12, ...B }),                                                             // the girder
    ...Array.from({ length: 7 }, (_, k) => P.box(0.66, 0.06, 0.08, { y: -0.4, z: -len / 2 + 0.3 + (k * (len - 0.6)) / 6, ...S })),
    ...pair((s) => Array.from({ length: 6 }, (_, k) => P.box(0.03, h - 0.05, 0.06, { x: s * 0.31, y: -h / 2 - 0.12, z: -len / 2 + 0.6 + (k * (len - 1.2)) / 5, rx: k % 2 ? 0.6 : -0.6, ...S }))).flat(),
    P.cyl(0.14, 0.14, len, { y: -0.04, rx: PI / 2, ...M }, 12), P.box(0.03, 0.05, len, { y: 0.08, ...{ color: HOLE } }),   // the slotted tube
    P.cyl(0.2, 0.2, 0.5, { y: -0.04, z: -len / 2 - 0.15, rx: PI / 2, ...M }, 12),                                 // the steam generator's breech
    ...missile,
  ]).rotateX(-a).translate(0, mid, 0);
  const [yr, zr] = W(-0.57, -len / 2 + 0.9), [yf, zf] = W(-0.57, len / 2 - 1.2);
  return [
    local,
    ...pair((s) => wheel(s * 0.75, 0.38, 0.18, zr, 0.38)).flat(), rod([-0.75, 0.38, zr], [0.75, 0.38, zr], 0.05),
    ...pair((s) => rod([s * 0.75, 0.38, zr], [s * 0.25, yr + 0.02, zr], 0.05, B)).flat(), P.box(0.5, 0.1, 0.3, { y: yr - 0.03, z: zr, ...B }),
    ...pair((s) => rod([s * 1.0, 0.05, zf], [s * 0.25, yf + 0.02, zf], 0.06, B)).flat(), P.box(0.5, 0.1, 0.3, { y: yf - 0.03, z: zf, ...B }),
    ...pair((s) => P.box(0.3, 0.06, 0.3, { x: s * 1.0, y: 0.03, z: zf, ...S })).flat(),
    rod([-0.74, 0.4, zf], [0.74, 0.4, zf], 0.035),
    rod([0, yr - 0.05, zr - 0.1], [0, 0.45, zr - 1.2], 0.04), P.torus(0.07, 0.022, { y: 0.45, z: zr - 1.25, rx: PI / 2, ...S }, 10),       // the tow bar at the back
  ];
}
/** The piston sled under the missile (local, the ramp's top at 0): the saddle up to the fuselage at y. */
const sled = (z, y) => [P.box(0.36, 0.14, 0.9, { y: 0.07, z, ...S }), P.box(0.5, y - 0.3, 0.3, { y: (y - 0.3) / 2 + 0.1, z: z + 0.15, ...D }), P.box(0.04, 0.2, 0.6, { y: -0.02, z, ...S })];

export const buildSowAxFi103 = still(() => [...fi103(4.0, 1.25), ...trolley(-2.9, 2.6, 1.25)]);
export const buildSowAxFi103A5 = still(() => ramp(9.4, 0.1, 1.2, [...sled(0.6, 0.78), ...fi103(4.45, 0.78, { span: 5.72, cutters: true })]));
export const buildSowAxFi103F1 = still(() => ramp(9.7, 0.1, 1.2, [...sled(0.4, 0.78), ...fi103(4.45, 0.78, { ext: 0.55, span: 5.72, cockpit: true })]));
export const buildSowAxFi103Flight = vehicle(() => ({ hull: merge(fi103(4.0, 1.0)) }));

// ---------------------------------------------------------------- A4 family

const A4 = [[7.0, 0.02], [6.6, 0.2], [5.8, 0.45], [4.6, 0.68], [3.4, 0.8], [2.4, 0.825], [-0.5, 0.825], [-3.0, 0.78], [-5.0, 0.66], [-6.6, 0.52], [-7.0, 0.48]];
const A9 = [[7.3, 0.02], [6.7, 0.18], [5.6, 0.45], [4.2, 0.7], [3.0, 0.8], [2.0, 0.82], [-1.0, 0.82], [-3.5, 0.76], [-5.5, 0.64], [-6.9, 0.52], [-7.3, 0.48]];
const rAt = (secs, z) => { for (let i = 0; i < secs.length - 1; i++) { const [za, ra] = secs[i], [zb, rb] = secs[i + 1]; if (z <= za && z >= zb) return ra + ((rb - ra) * (za - z)) / (za - zb); } return 0.5; };
/** A rocket lying along z, its axis at y: the body from its sections [[z, r], …], the joint rings, the four fins at angle
 * `rot` (π/4: the ×, 0: the +), the rudders at their tips, the nozzle; o: wings (A4b), strakes and cockpit (A9). */
function rocket(secs, y, rot, { fins = 1.78, wings = false, strakes = false, cockpit = false } = {}) {
  const c = { color: 0x6a6e5a, ...C }, tail = secs[secs.length - 1][0], nose = secs[0][0];
  const finPlate = (k) => {
    const g = prism([[tail + 3.0, 0.5], [tail + 0.45, fins], [tail - 0.3, fins], [tail - 0.3, fins - 0.33], [tail, 0.35]], 0, 0.1, c);
    const rud = P.box(0.12, 0.3, 0.32, { y: fins - 0.17, z: tail - 0.12, ...c });
    return merge([g, rud]).rotateZ(rot + (k * PI) / 2).translate(0, y, 0);
  };
  return [
    body(secs.map(([z, r]) => [z, y, r, r, 2]), c, 20),
    ...[nose - 2.2, nose - 4.5, tail + 4.0].map((z) => P.cyl(rAt(secs, z) + 0.012, rAt(secs, z) + 0.012, 0.05, { y, z, rx: PI / 2, ...M }, 20)),
    P.cyl(0.42, 0.42, 0.02, { y, z: tail - 0.005, rx: PI / 2, color: HOLE }, 16), P.cyl(0.3, 0.42, 0.12, { y, z: tail - 0.05, rx: PI / 2, ...M }, 16),
    ...[0, 1, 2, 3].map(finPlate),
    ...(wings ? pair((s) => surface([[s * 0.4, y, -1.4, 1.6, 0.1], [s * 2.9, y, -3.1, 0.55, 0.04]], c)) : []),
    ...(strakes ? pair((s) => surface([[s * 0.4, y, -1.2, 3.6, 0.12], [s * 1.5, y, -3.0, 1.9, 0.08], [s * 3.2, y, -4.6, 0.5, 0.04]], c)) : []),
    ...(cockpit ? [body([[4.9, y + 0.62, 0.05, 0.05], [4.4, y + 0.82, 0.3, 0.22], [3.6, y + 0.84, 0.32, 0.24], [3.1, y + 0.72, 0.2, 0.12]].map(([z, yy, w, d]) => [z, yy, w, d, 2]), { color: GLASS }, 14)] : []),
  ];
}
/** The Meillerwagen in its transport position under a rocket (axis at y, sections secs): the frame on its front bogie
 * and rear axle (twin wheels), the erector cradle with its clamp collars, the rams, the rear jacks, the tow bar. */
function meiller(secs, y, zFront = 5.0) {
  const zr = -4.4, zf = 3.9, wr = 0.5, fy = 0.95;
  const collars = [2.6, -0.8, -3.6].map((z) => { const r = rAt(secs, z) + 0.035; return [P.torus(r, 0.05, { y, z, ...S }, 24), P.box(0.3, 0.12, 0.14, { x: r, y, z, ...S }), P.box(0.3, 0.12, 0.14, { x: -r, y, z, ...S })]; }).flat();
  return [
    ...pair((s) => P.box(0.2, 0.3, zFront + 6.2, { x: s * 0.5, y: fy, z: (zFront - 6.2) / 2, ...B })).flat(),   // the frame
    ...[-5.9, -3.0, 0.5, 3.0, zFront - 0.1].map((z) => P.box(1.2, 0.16, 0.16, { y: fy, z, ...B })),
    // the wheels: twin on each side, front bogie and rear axle, their springs and mudguards
    ...[zf, zr].flatMap((z) => [
      ...pair((s) => [...wheel(s * 0.78, wr, 0.2, z, wr, 'dish'), ...wheel(s * 1.02, wr, 0.2, z, wr, 'dish')]).flat(),
      rod([-1.05, wr, z], [1.05, wr, z], 0.06),
      ...pair((s) => P.box(0.16, 0.32, 0.9, { x: s * 0.5, y: 0.7, z, ...S })).flat(),
      ...pair((s) => [P.box(0.56, 0.04, 1.2, { x: s * 0.9, y: 1.07, z, ...B }), P.box(0.06, 0.25, 0.06, { x: s * 0.62, y: 1.0, z, ...S })]).flat(),
    ]),
    P.cyl(0.55, 0.55, 0.1, { y: 0.85, z: zf, ...D }, 18),                                                       // the front turntable
    rod([0.45, 0.8, zFront], [0, 0.65, zFront + 2.3], 0.05), rod([-0.45, 0.8, zFront], [0, 0.65, zFront + 2.3], 0.05),
    P.torus(0.08, 0.025, { y: 0.65, z: zFront + 2.38, rx: PI / 2, ...S }, 10),
    // the erector: its two girders on posts, the saddles and clamp collars round the rocket, the rams folded down
    ...pair((s) => P.box(0.2, 0.26, zFront + 5.6, { x: s * 0.55, y: 1.36, z: (zFront - 5.6) / 2 - 0.4, ...B })).flat(),
    ...pair((s) => [-5.5, -2.0, 1.5, zFront - 0.7].map((z) => P.box(0.16, 0.2, 0.16, { x: s * 0.52, y: 1.17, z, ...S }))).flat(),
    ...pair((s) => [2.6, -0.8, -3.6].map((z) => P.box(0.3, y - rAt(secs, z) + 0.2 - 1.4, 0.3, { x: s * 0.42, y: (y - rAt(secs, z) + 0.2 + 1.4) / 2, z, ...D }))).flat(),
    ...collars,
    ...pair((s) => [rod([s * 0.3, 1.1, -5.6], [s * 0.3, 1.32, -2.4], 0.1, M), rod([s * 0.3, 1.32, -2.4], [s * 0.3, 1.36, -1.4], 0.06, S)]).flat(),
    P.box(0.9, 0.5, 0.7, { y: 1.35, z: zFront - 0.45, ...D }),                                                 // the hydraulic pump's box
    // the rear: the pivot of the erector, the outrigger jacks raised, the platform with its ladder
    P.cyl(0.12, 0.12, 1.4, { y: 1.2, z: -6.1, rz: PI / 2, ...S }, 10),
    ...pair((s) => [P.box(0.7, 0.14, 0.18, { x: s * 0.9, y: fy, z: -5.5, ...B }), P.cyl(0.1, 0.1, 0.8, { x: s * 1.2, y: 0.9, z: -5.5, ...M }, 10), P.cyl(0.18, 0.2, 0.05, { x: s * 1.2, y: 0.48, z: -5.5, ...S }, 12)]).flat(),
    ...[0.35, 0.6, 0.85].map((yy) => P.box(0.35, 0.03, 0.03, { x: -1.0, y: yy, z: -1.5, ...S })), ...pair((s) => P.box(0.03, 0.75, 0.03, { x: -1.0 + s * 0.16, y: 0.55, z: -1.5, ...S })).flat(),
    P.box(0.8, 0.03, 0.35, { x: -0.8, y: 0.92, z: -1.5, ...S }),
  ];
}
export const buildSowAxA4 = still(() => [...rocket(A4, 2.32, PI / 4), ...meiller(A4, 2.32)], 1.4, 0.3);
export const buildSowAxA4b = still(() => [...rocket(A4, 2.32, PI / 4, { wings: true }), ...meiller(A4, 2.32)], 1.4, 0.3);
export const buildSowAxA9 = still(() => [...rocket(A9, 2.32, PI / 4, { fins: 1.45, strakes: true, cockpit: true }), ...meiller(A9, 2.32, 5.3)], 1.4, 0.3);
export const buildSowAxA4Flight = vehicle(() => ({ hull: merge(rocket(A4, 1.0, 0)) }));
