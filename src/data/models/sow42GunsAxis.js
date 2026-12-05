// State of War: 1942's German guns (iron_pact) at the tanks' detail level (sow42TanksAxis.js): each gun its own
// builder from its real dimensions and shapes (z forward, y up, the ground at y = 0), standing in its firing pose with
// the barrel at a natural elevation built into the geometry (the export shows the rest pose only), no turntables.
//   anti-tank   PaK 36 (spoked wheels, tubular trails, the small shield with its top folded back), PaK 38 (the long
//               L/60 and its double-baffle brake, the spaced shield), PaK 40 (the wide low spaced shield, box trails)
//   light flak  2 cm Flak 38 and Flakvierling 38 on their three-legged platforms, shields, seats, magazines; 3.7 cm
//               Flak 43 (the big shield, the clip from the left) on its platform; Sd.Kfz. 10/4 (the Flak 38 on the Demag)
//   heavy flak  8.8 cm Flak 36 on its cross (the equilibrators, the recuperator over the barrel, the fuze setter, the
//               shield), 10.5 cm Flak 38 (bigger cross, power rammer, data receivers, footplates), 12.8 cm Flak 40 on
//               its static mount (the plinth, the tall pedestal, crew platforms with rails)
//   artillery   leFH 18 (spoked wheels, the shield wide over the wheels), sFH 18 (disc wheels, no shield, the
//               equilibrators), 17 cm K 18 in its Mörserlafette (twin wheels, the long box trail, the double recoil)
//   rockets     Nebelwerfer 41 on its PaK carriage, Panzerwerfer 42 (the armoured Maultier), Wurfrahmen 40 (the 251)
// Parts that take the doctrine's camouflage are { color: BODY, ...C }. No markings, no crew.
import * as THREE from 'three';
import { P, merge, pair, grime, part } from '../units/geometry.js';
import { stationHull } from './vehicleCommon.js';
import { rig, halfTrack } from './ww2Armour.js';
import { vehicle } from './support.js';
import { STEEL, DARK, GLASS, WOOD, RUBBER, C, trackBelt, sprocket, headlight, tools, jerrycan, aerial } from './sow42Detail.js';

const PI = Math.PI;
const BODY = 0x6a6a4a;
const B = { color: BODY, ...C };
const S = { color: STEEL };
const D = { color: DARK };
const HOLE = 0x23251f;
const AMMO = 0x4a4c38;
const CONCRETE = 0x7c7a6e;
const cache = {};
const once = (key, make) => (cache[key] ??= make());

// ---------------------------------------------------------------- the kit

const Yv = new THREE.Vector3(0, 1, 0);
/** A round bar from a to b ([x, y, z]), radius r at a and r2 at b. */
export function rod(a, b, r, o = S, n = 8, r2 = r) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = P.cyl(r2, r, L, o, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
/** A box beam from a to b, w wide (kept level) and h deep. */
function beam(a, b, w, h, o = B) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const g = P.box(w, h, Math.hypot(dx, dy, dz), o);
  g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz))); g.rotateY(Math.atan2(dx, dz));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
/** A plate w wide, h high, standing on its bottom edge's centre [x, y, z], leaning back by `lean`, turned by `yaw`. */
export function plate(w, h, [x, y, z], { lean = 0, yaw = 0, t = 0.03, o = B } = {}) {
  const g = P.box(w, h, t, o);
  g.translate(0, h / 2, 0); g.rotateX(-lean); g.rotateY(yaw); g.translate(x, y, z);
  return g;
}
/** The top edge's centre of such a plate (no yaw). */
const topOf = (h, [x, y, z], lean = 0) => [x, y + h * Math.cos(lean), z - h * Math.sin(lean)];
/** A flat plate from a side profile [[z, y], …], t thick, centred on x (carriage cheeks, side plates). */
function prism(pts, x, t, o = B) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: t, bevelEnabled: false, curveSegments: 4 });
  g.rotateY(-PI / 2); g.translate(x + t / 2, 0, 0);
  return part(g, o);
}
/** A point turned about the trunnions' axis (x through pivot) by the elevation e: where a lug on the cradle goes. */
const rotPt = ([x, y, z], [, py, pz], e) => { const dy = y - py, dz = z - pz; return [x, py + dy * Math.cos(e) + dz * Math.sin(e), pz - dy * Math.sin(e) + dz * Math.cos(e)]; };
/** A gun tube along +z from z0, at (x, y): L long, r0 at the breech, r1 at the muzzle. */
const tube = (L, r0, r1, z0, y = 0, x = 0, o = B, n = 14) => P.cyl(r1, r0, L, { x, y, z: z0 + L / 2, rx: PI / 2, ...o }, n);
/** The German double-baffle muzzle brake on a barrel of muzzle radius r ending at z (r * 6.2 long). */
const brake2 = (r, z, y = 0) => [
  P.cyl(r * 1.45, r * 1.45, r * 6.2, { y, z: z + r * 3.0, rx: PI / 2, ...B }, 14),
  ...[1.4, 4.6].map((k) => P.cyl(r * 2.0, r * 2.0, r * 1.3, { y, z: z + r * k, rx: PI / 2, sx: 1.6, ...B }, 14)),
  P.cyl(r * 0.8, r * 0.8, 0.02, { y, z: z + r * 6.15, rx: PI / 2, color: HOLE }, 10),
];
/** The bore's dark mouth at z. */
const bore = (r, z, y = 0, x = 0) => P.cyl(r, r, 0.02, { x, y, z, rx: PI / 2, color: HOLE }, 12);
/** A handwheel (axis along x) at (x, y, z) on a shaft back to xTo. */
const handwheel = (x, y, z, xTo, r = 0.1) => [P.torus(r, 0.016, { x, y, z, ry: PI / 2, color: STEEL }, 14), P.box(0.02, r * 1.9, 0.02, { x, y, z, color: STEEL }),
  rod([x, y, z], [xTo, y, z], 0.018), P.box(0.02, 0.02, 0.1, { x: x + Math.sign(x - xTo) * 0.03, y: y + r * 0.7, z: z - 0.05, color: STEEL })];
/** A crew seat: the pan on its post down to y0. */
const seat = (x, y, z, y0, back = true) => [P.box(0.3, 0.05, 0.28, { x, y, z, ...D }), rod([x, y0, z], [x, y, z], 0.025),
  ...(back ? [P.box(0.3, 0.2, 0.04, { x, y: y + 0.12, z: z - 0.14, rx: -0.15, ...D })] : [])];

/**
 * A gun's wheel, axle along x, at (x, r, z): 'spoke' (cast or wooden spokes), 'disc' (pressed steel, lightening
 * holes), 'dish' (a plain dished disc and its bolts). tyre: the rubber's depth.
 */
function gunWheel(x, r, w, { z = 0, kind = 'disc', holes = 6, tyre = 0.07, spokes = 12, y = r } = {}) {
  const s = Math.sign(x) || 1, ri = r - tyre, ax = { x, y, z, rz: PI / 2 };
  const hub = [P.cyl(r * 0.17, r * 0.2, w + 0.1, { ...ax, ...D }, 12), P.cyl(r * 0.1, r * 0.1, w + 0.16, { ...ax, ...S }, 8)];
  if (kind === 'spoke') return [
    P.torus(r - tyre / 2, tyre / 2, { x, y, z, ry: PI / 2, sz: w / tyre, color: RUBBER, surf: 'rubber' }, 26),
    P.torus(ri - 0.012, 0.028, { x, y, z, ry: PI / 2, sz: (w * 0.45) / 0.028, ...B }, 26),           // the felloe / rim
    ...Array.from({ length: spokes / 2 }, (_, k) => P.box(w * 0.35, (ri - 0.02) * 2, 0.045, { x, y, z, rx: (k * 2 * PI) / spokes, ...B })),
    ...hub,
  ];
  return [
    P.cyl(r, r, w, { ...ax, color: RUBBER, surf: 'rubber' }, 22),
    P.cyl(ri, ri, w + 0.02, { ...ax, ...B }, 20),                                                        // the disc
    P.cyl(ri * 0.62, ri * 0.7, w + 0.06, { ...ax, ...B }, 16),                                           // its dished centre
    ...(kind === 'disc' ? Array.from({ length: holes }, (_, k) => { const a = (k / holes) * PI * 2, R = ri * 0.82;
      return P.cyl(ri * 0.11, ri * 0.11, 0.02, { x: x + s * (w / 2 + 0.01), y: y + Math.cos(a) * R, z: z + Math.sin(a) * R, rz: PI / 2, color: HOLE }, 10); })
      : Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * PI * 2, R = ri * 0.42;
        return P.cyl(0.022, 0.022, 0.03, { x: x + s * (w / 2 + 0.035), y: y + Math.cos(a) * R, z: z + Math.sin(a) * R, rz: PI / 2, ...S }, 6); })),
    ...hub,
  ];
}

/** Split trails hinged at (±hx, hy, hz), len long, opened by `spread` each, their ends at height ey: 'tube' (round,
 * w across) or 'box' (w × h); the spade standing across each end, its ribs, the trail eye, a handspike bracket. */
function trails({ hx, hy, hz, len, spread, ey = 0.14, kind = 'box', w = 0.16, h = 0.2, spadeW = 0.5, spadeH = 0.4, handles = true }) {
  return pair((s) => {
    const a = [s * hx, hy, hz], dx = s * Math.sin(spread) * len, dz = -Math.cos(spread) * len, end = [a[0] + dx, ey, hz + dz];
    const yaw = Math.atan2(dx, dz), ux = Math.sin(yaw), uz = Math.cos(yaw), at = (t) => [a[0] + dx * t, hy + (ey - hy) * t, hz + dz * t];
    const th = kind === 'tube' ? w : h;
    return [
      kind === 'tube' ? rod(a, end, w / 2, B, 10, w * 0.42) : beam(a, end, w, h, B),
      P.box(w * 1.5, th * 1.3, 0.24, { x: a[0], y: hy, z: hz, ry: yaw, ...B }),                                       // the hinge
      P.box(spadeW, spadeH, 0.035, { x: end[0], y: spadeH / 2 - 0.1, z: end[2], ry: yaw, color: STEEL }),               // the spade
      ...[-1, 1].map((j) => P.box(0.03, spadeH * 0.6, 0.22, { x: end[0] - ux * 0.11 + uz * j * spadeW * 0.3, y: spadeH * 0.3 - 0.08, z: end[2] - uz * 0.11 - ux * j * spadeW * 0.3, ry: yaw, color: STEEL })),
      P.torus(0.06, 0.02, { x: end[0] - ux * 0.04, y: ey + th / 2 + 0.01, z: end[2] - uz * 0.04, rx: PI / 2, color: STEEL }, 10), // the trail eye
      ...(handles ? [(() => { const p = at(0.8); return P.box(0.05, 0.08, 0.3, { x: p[0], y: p[1] + th / 2 + 0.03, z: p[2], ry: yaw, color: STEEL }); })(),
        (() => { const p = at(0.72); return rod([p[0], p[1], p[2]], [p[0] + uz * s * 0.22, p[1] + 0.05, p[2] - ux * s * 0.22], 0.018); })()] : []), // a handspike bracket, a grip
    ];
  }).flat();
}

/** A levelling jack at a platform arm's end (x, z): its housing round the arm at y, the screw down to the pad. */
const levelJack = (x, z, y, r = 0.1, pad = 0.24) => [
  P.cyl(r, r * 1.1, 0.34, { x, y, z, ...S }, 12),
  P.cyl(r * 0.45, r * 0.45, y - 0.06, { x, y: (y - 0.06) / 2 + 0.06, z, ...S }, 8),
  P.cyl(pad, pad * 1.08, 0.07, { x, y: 0.035, z, ...D }, 16),
  P.cyl(0.02, 0.02, 0.16, { x, y: y + 0.25, z, ...S }, 6), P.box(0.3, 0.025, 0.025, { x, y: y + 0.32, z, color: STEEL }),       // the crank
];

/** A gun on its mount: hull (fixed), upper (traverses about `at`), gun (world coordinates at zero elevation, raised by
 * e about the trunnions' axis through `pivot`), muzzle: the muzzle's distance from the pivot along the bore. */
const mount = ({ hull, upper, gun, at, pivot, e, muzzle, recoil = 0.3 }) => vehicle(() => ({
  hull: grime(merge(hull), 1.0, 0.2, 0.8),
  turret: { geo: grime(merge(upper), 1.6, 0.3, 0.4).translate(-at[0], -at[1], -at[2]), at },
  gun: { geo: merge(gun).translate(-pivot[0], -pivot[1], -pivot[2]).rotateX(-e), at: [pivot[0] - at[0], pivot[1] - at[1], pivot[2] - at[2]], pitch: 0 },
  muzzle: [0, Math.sin(e) * muzzle, Math.cos(e) * muzzle],
  recoil,
}));

// ---------------------------------------------------------------- anti-tank guns

/** A PaK: the wheels on their axle, the bed, the split trails; the top carriage, its cheeks up to the trunnions, the
 * handwheels, the shield (shield(ctx)); the cradle under the barrel, the breech, the sight on the left. */
function pakGun({ wr, wx, ww, wheel, py, pz = 0.05, tr, L, r0, r1, z0, brake = false, cw, ch, cl, breech, shield, e = 0.06 }) {
  const ay = wr, top = ay + 0.09, piv = [0, py, pz];
  const cx = cw / 2 + 0.04;                                                                              // the cheeks' x
  const hull = [
    ...pair((s) => gunWheel(s * wx, wr, ww, wheel)).flat(),
    rod([-wx, ay, 0], [wx, ay, 0], 0.045, S, 10),                                                        // the axle
    P.box(0.5, 0.18, 0.34, { y: ay + 0.0, z: 0, ...B }),                                                 // the bed, the trails hinged to its back
    ...pair((s) => P.box(0.14, 0.1, 0.36, { x: s * (wx - ww / 2 - 0.12), y: ay - 0.02, color: STEEL })), // the springs
    ...trails({ hx: 0.17, hy: ay, hz: -0.25, ...tr }),
  ];
  const upper = [
    P.cyl(0.13, 0.15, 0.06, { y: top + 0.03, ...D }, 14),
    P.box(cw + 0.2, 0.05, 0.5, { y: top + 0.085, z: 0.05, ...B }),                                       // the top carriage
    ...pair((s) => prism([[-0.22, top + 0.1], [0.3, top + 0.1], [pz + 0.12, py + 0.05], [pz - 0.1, py + 0.06]], s * cx, 0.035)),
    ...handwheel(-(cx + 0.17), py - 0.1, pz - 0.18, -cx, 0.085),                                         // elevation, on the left
    ...handwheel(cx + 0.17, top + 0.2, -0.08, cx, 0.08),                                                 // traverse
    ...shield({ ay, top, py, pz, cx }),
  ];
  const muz = z0 + L + (brake ? r1 * 6.2 : 0.05);
  const gun = [
    rod([-(cx + 0.03), py, pz], [cx + 0.03, py, pz], 0.035, S, 10),                                      // the trunnions
    P.box(cw, ch, cl, { y: py - r0 - ch / 2 + 0.02, z: pz + z0 + cl / 2 + 0.05, ...B }),                 // the cradle under the barrel
    P.cyl(ch * 0.32, ch * 0.32, cl * 0.8, { y: py - r0 - ch + 0.01, z: pz + z0 + cl * 0.45, rx: PI / 2, ...S }, 10), // the recoil buffer under it
    tube(L, r0, r1, pz + z0, py),
    P.box(...breech, { y: py, z: pz + z0 - breech[2] / 2 + 0.02, ...D }),                                // the breech ring
    P.box(0.03, 0.03, 0.22, { x: breech[0] / 2 + 0.01, y: py + 0.02, z: pz + z0 - breech[2] * 0.7, rx: 0.4, ...S }), // the breech lever
    ...(brake ? brake2(r1, pz + z0 + L, py) : [P.cyl(r1 * 1.18, r1 * 1.18, 0.08, { y: py, z: pz + z0 + L - 0.02, rx: PI / 2, ...B }, 12), bore(r1 * 0.7, pz + z0 + L + 0.025, py)]),
    P.box(0.11, 0.06, 0.06, { x: -(r0 + 0.05), y: py + 0.04, z: pz + 0.02, ...D }),                       // the sight's bracket…
    P.cyl(0.027, 0.027, 0.32, { x: -(r0 + 0.09), y: py + 0.095, z: pz, rx: PI / 2, ...S }, 8),            // …the telescope
    P.cyl(0.035, 0.035, 0.05, { x: -(r0 + 0.09), y: py + 0.095, z: pz - 0.18, rx: PI / 2, color: RUBBER }, 8),
  ];
  return mount({ hull, upper, gun, at: [0, top, 0], pivot: piv, e, muzzle: muz, recoil: 0.3 });
}

/** The PaK 36's shield: one plate leaning back, its top folded back, the hinged flap below, the gun and sight ports. */
const shield36 = ({ ay, py, pz, cx }) => {
  const b = [0, ay + 0.05, 0.36], h = 0.5, lean = 0.12, t = topOf(h, b, lean), zAt = (y) => b[2] - (y - b[1]) * Math.tan(lean);
  return [plate(1.1, h, b, { lean }), plate(1.1, 0.12, t, { lean: 0.85 }),
    plate(1.0, 0.22, [0, ay - 0.16, 0.33], { lean: -0.15 }),
    P.box(0.15, 0.17, 0.035, { y: py, z: zAt(py) + 0.01, color: HOLE }), P.box(0.08, 0.06, 0.035, { x: -0.22, y: py + 0.12, z: zAt(py + 0.12) + 0.01, color: HOLE }),
    ...pair((s) => rod([s * cx, py - 0.08, pz + 0.12], [s * 0.34, py - 0.08, zAt(py - 0.08) - 0.015], 0.02)).flat()];
};
/** The PaK 38's: two spaced plates (the rear one taller), the upper corners cut, the apron below. */
const shield38 = ({ ay, py, pz, cx }) => {
  const b = [0, ay + 0.02, 0.4], lean = 0.1, zAt = (y, z0 = b[2]) => z0 - (y - b[1]) * Math.tan(lean);
  return [plate(1.5, 0.56, b, { lean }), plate(1.42, 0.68, [0, ay + 0.02, 0.34], { lean }),
    plate(0.7, 0.1, topOf(0.68, [0, ay + 0.02, 0.34], lean), { lean }),                                    // the raised middle of the top edge
    ...pair((s) => P.box(0.05, 0.04, 0.08, { x: s * 0.68, y: ay + 0.3, z: zAt(ay + 0.3) - 0.03, color: STEEL })),               // the spacers
    plate(1.34, 0.26, [0, ay - 0.2, 0.37], { lean: -0.12 }),
    P.box(0.16, 0.16, 0.035, { y: py, z: zAt(py) + 0.01, color: HOLE }), P.box(0.08, 0.06, 0.035, { x: -0.25, y: py + 0.1, z: zAt(py + 0.1) + 0.01, color: HOLE }),
    ...pair((s) => rod([s * cx, py - 0.1, pz + 0.12], [s * 0.36, py - 0.1, zAt(py - 0.1, 0.34) - 0.015], 0.022)).flat()];
};
/** The PaK 40's: a low upright centre, the wings swept back, every plate doubled (spaced), the wide apron. */
const shield40 = ({ ay, py, pz, cx }) => {
  const z = 0.62, lean = 0.2, y0 = ay + 0.02, wing = 0.78, sw = 0.3, cw = 0.6;
  const wingAt = (s, dz = 0) => [s * (cw / 2 + Math.cos(sw) * wing / 2), y0 + 0.12, z - Math.sin(sw) * wing / 2 + dz];
  const zAt = (y, z0 = z) => z0 - (y - y0) * Math.tan(lean);
  return [
    plate(cw, 0.8, [0, y0, z], { lean }), plate(cw, 0.86, [0, y0, z - 0.06], { lean }),
    ...pair((s) => [plate(wing, 0.56, wingAt(s), { lean, yaw: s * sw }), plate(wing, 0.6, wingAt(s, -0.06), { lean, yaw: s * sw })]).flat(),
    ...pair((s) => P.box(0.05, 0.05, 0.07, { x: s * 0.2, y: y0 + 0.4, z: zAt(y0 + 0.4) - 0.03, color: STEEL })),
    plate(1.95, 0.3, [0, ay - 0.24, z - 0.02], { lean: -0.1 }),                                              // the apron, below the axle
    P.box(0.2, 0.2, 0.035, { y: py, z: zAt(py) + 0.012, color: HOLE }), P.box(0.09, 0.07, 0.035, { x: -0.2, y: py + 0.18, z: zAt(py + 0.18) + 0.012, color: HOLE }),
    ...pair((s) => rod([s * cx, py - 0.12, pz + 0.14], [s * 0.26, py - 0.12, zAt(py - 0.12, z - 0.06) - 0.015], 0.025)).flat(),
  ];
};

export const buildSowAxPak36 = pakGun({ wr: 0.33, wx: 0.7, ww: 0.1, wheel: { kind: 'spoke', spokes: 8, tyre: 0.06 }, py: 0.64,
  tr: { len: 1.7, spread: 0.5, kind: 'tube', w: 0.1, ey: 0.12, spadeW: 0.28, spadeH: 0.26 },
  L: 1.665, r0: 0.05, r1: 0.036, z0: -0.32, cw: 0.13, ch: 0.11, cl: 0.95, breech: [0.17, 0.16, 0.24], shield: shield36, e: 0.06 });
export const buildSowAxPak38 = pakGun({ wr: 0.37, wx: 0.8, ww: 0.14, wheel: { kind: 'disc', holes: 8, tyre: 0.1 }, py: 0.68,
  tr: { len: 2.15, spread: 0.5, kind: 'tube', w: 0.12, ey: 0.12, spadeW: 0.36, spadeH: 0.3 },
  L: 3.0, r0: 0.065, r1: 0.042, z0: -0.5, brake: true, cw: 0.16, ch: 0.13, cl: 1.3, breech: [0.22, 0.2, 0.3], shield: shield38, e: 0.06 });
export const buildSowAxPak40 = pakGun({ wr: 0.41, wx: 0.88, ww: 0.17, wheel: { kind: 'dish', tyre: 0.1 }, py: 0.84,
  tr: { len: 2.7, spread: 0.55, kind: 'box', w: 0.16, h: 0.2, ey: 0.14, spadeW: 0.56, spadeH: 0.42 },
  L: 3.45, r0: 0.085, r1: 0.055, z0: -0.6, brake: true, cw: 0.22, ch: 0.17, cl: 1.55, breech: [0.3, 0.28, 0.38], shield: shield40, e: 0.07 });

// ---------------------------------------------------------------- light flak: 2 cm Flak 38, Flakvierling 38

/** The three-legged platform (Dreifuß): the arms out to their levelling jacks, the base housing; R the arms' reach. */
const tripod = (R, cy, hr, w = 0.13) => [
  ...[0, (2 * PI) / 3, (-2 * PI) / 3].flatMap((a) => {
    const x = Math.sin(a) * R, z = Math.cos(a) * R;
    return [beam([Math.sin(a) * hr * 0.8, cy, Math.cos(a) * hr * 0.8], [x, cy - 0.06, z], w, w * 1.1), ...levelJack(x, z, cy - 0.06, 0.065, 0.15)];
  }),
  P.cyl(hr, hr * 1.1, 0.2, { y: cy, ...B }, 16),
];

/** The 2 cm Flak 38's upper carriage (upper) and gun (gun, at zero elevation) over its turntable at y = tt: the
 * magazine from the left, the three-part shield, the gunner's seat behind. */
function flak38Top(tt) {
  const py = tt + 0.62;
  const upper = [
    P.cyl(0.36, 0.36, 0.06, { y: tt + 0.03, ...D }, 18),                                                // the turntable
    P.box(0.46, 0.34, 0.5, { y: tt + 0.23, z: 0.02, ...B }),                                             // the upper carriage's housing
    ...pair((s) => prism([[-0.2, tt + 0.38], [0.22, tt + 0.38], [0.1, py + 0.06], [-0.1, py + 0.06]], s * 0.13, 0.035)), // the cradle's brackets
    rod([0, tt + 0.25, -0.24], [0, tt + 0.34, -0.62], 0.03),                                             // the seat's arm
    ...seat(0, tt + 0.38, -0.66, tt + 0.33),
    P.box(0.34, 0.03, 0.1, { y: tt + 0.06, z: -0.45, color: STEEL }), rod([0, tt + 0.06, -0.4], [0, tt + 0.18, -0.25], 0.02), // the foot pedals
    ...handwheel(-0.36, tt + 0.36, -0.2, -0.23, 0.09), ...handwheel(0.36, tt + 0.3, -0.18, 0.23, 0.09),
    // the shield: a low centre plate (the gun elevates over it), two tall wings swept back, struts to the housing
    plate(0.5, 0.34, [0, tt + 0.36, 0.42], { lean: 0.15 }),
    ...pair((s) => plate(0.46, 0.56, [s * (0.25 + 0.2), tt + 0.3, 0.31], { lean: 0.12, yaw: s * 0.55 })).flat(),
    ...pair((s) => P.box(0.08, 0.06, 0.035, { x: s * 0.42, y: tt + 0.7, z: 0.29, ry: s * 0.55, color: HOLE })),
    ...pair((s) => rod([s * 0.23, tt + 0.3, 0.2], [s * 0.3, tt + 0.42, 0.4], 0.02)).flat(),
    P.box(0.6, 0.04, 0.12, { y: tt + 0.4, z: 0.37, color: STEEL }),
  ];
  const gun = [
    rod([-0.15, py, 0], [0.15, py, 0], 0.03, S, 10),
    P.box(0.13, 0.2, 0.62, { y: py, z: -0.04, ...D }),                                                  // the receiver
    P.box(0.17, 0.08, 0.46, { y: py - 0.13, z: 0.0, ...B }),                                             // the cradle
    P.cyl(0.045, 0.045, 0.3, { y: py, z: 0.42, rx: PI / 2, ...S }, 10),                                  // the barrel's spring housing
    tube(1.3, 0.03, 0.026, 0.55, py, 0, S, 10),
    P.cyl(0.026, 0.042, 0.17, { y: py, z: 1.93, rx: PI / 2, ...S }, 10), bore(0.022, 2.02, py),         // the flash hider
    P.box(0.26, 0.13, 0.07, { x: -0.19, y: py + 0.01, z: 0.02, color: AMMO }),                           // the 20-round magazine, from the left
    P.box(0.14, 0.18, 0.2, { y: py - 0.25, z: -0.05, color: 0x5c5a44 }),                                // the case catcher
    rod([0.065, py + 0.08, 0.1], [0.12, py + 0.2, 0.1], 0.015), P.box(0.1, 0.1, 0.14, { x: 0.12, y: py + 0.25, z: 0.08, ...D }), // the Flakvisier
    P.box(0.03, 0.03, 0.03, { x: 0.12, y: py + 0.25, z: 0.165, color: GLASS }),
    rod([0, py + 0.1, 0.5], [0, py + 0.2, 0.5], 0.012), P.torus(0.07, 0.008, { y: py + 0.27, z: 0.5, color: STEEL }, 14),          // the ring foresight
  ];
  return { upper, gun, py };
}

/** 2 cm Flak 38 on its three-legged platform. */
export const buildSowAxFlak38_20 = (() => {
  const cy = 0.26, tt = cy + 0.1, e = 0.62, { upper, gun, py } = flak38Top(tt);
  return mount({ hull: tripod(1.05, cy, 0.3), upper, gun, at: [0, tt, 0], pivot: [0, py, 0], e, muzzle: 2.02, recoil: 0.05 });
})();

/** Flakvierling 38: four 2 cm guns in two pairs, the gunner between them, the wide shield, the bigger platform. */
export const buildSowAxFlakvierling = (() => {
  const cy = 0.3, tt = cy + 0.12, py = 1.12, e = 0.6, piv = [0, py, 0];
  const hull = tripod(1.5, cy, 0.42, 0.16);
  const upper = [
    P.cyl(0.48, 0.48, 0.07, { y: tt + 0.035, ...D }, 20),
    P.box(0.9, 0.34, 0.7, { y: tt + 0.24, z: 0.0, ...B }),                                               // the housing
    P.box(1.7, 0.07, 0.42, { y: tt + 0.44, z: 0.0, ...B }),                                              // the cross-member the side arms stand on
    ...pair((s) => prism([[-0.22, tt + 0.47], [0.24, tt + 0.47], [0.1, py + 0.07], [-0.1, py + 0.07]], s * 0.8, 0.05)),
    rod([0, tt + 0.3, -0.35], [0, tt + 0.36, -0.78], 0.035), ...seat(0, tt + 0.4, -0.82, tt + 0.35),
    P.box(0.4, 0.03, 0.12, { y: tt + 0.08, z: -0.5, color: STEEL }), rod([0, tt + 0.08, -0.45], [0, tt + 0.22, -0.34], 0.02),
    ...handwheel(-0.6, tt + 0.62, -0.32, -0.45, 0.1), ...handwheel(0.6, tt + 0.62, -0.32, 0.45, 0.1),
    ...pair((s) => rod([s * 0.45, tt + 0.5, -0.2], [s * 0.45, tt + 0.62, -0.32], 0.02)).flat(),
    // the shield: the low centre, the wings swept back, their tops folded
    plate(0.7, 0.3, [0, tt + 0.47, 0.5], { lean: 0.15 }),
    ...pair((s) => plate(0.8, 0.68, [s * (0.35 + 0.37), tt + 0.4, 0.36], { lean: 0.1, yaw: s * 0.45 })).flat(),
    ...pair((s) => plate(0.6, 0.12, [s * (0.35 + 0.4), tt + 1.075, 0.29], { lean: 0.8, yaw: s * 0.45 })).flat(),
    ...pair((s) => P.box(0.1, 0.07, 0.035, { x: s * 0.62, y: tt + 0.85, z: 0.38, ry: s * 0.45, color: HOLE })),
    ...pair((s) => rod([s * 0.75, tt + 0.5, 0.18], [s * 0.6, tt + 0.6, 0.39], 0.025)).flat(),
  ];
  const gx = [-0.36, 0.36], gy = [0.13, -0.13];
  const gun = [
    rod([-0.83, py, 0], [0.83, py, 0], 0.035, S, 10),                                                     // the trunnions
    ...pair((s) => P.box(0.04, 0.5, 0.55, { x: s * 0.26, y: py, z: 0.0, ...B })),                       // the cradles' inner side plates
    P.box(0.5, 0.08, 0.3, { y: py, z: 0.0, ...B }),                                                     // their cross-bar
    ...gx.flatMap((x) => gy.flatMap((y) => { const s = Math.sign(x); return [
      P.box(0.12, 0.18, 0.62, { x, y: py + y, z: -0.04, ...D }),
      P.cyl(0.04, 0.04, 0.28, { x, y: py + y, z: 0.41, rx: PI / 2, ...S }, 10),
      tube(1.3, 0.03, 0.026, 0.55, py + y, x, S, 10),
      P.cyl(0.026, 0.04, 0.16, { x, y: py + y, z: 1.93, rx: PI / 2, ...S }, 10), bore(0.022, 2.015, py + y, x),
      P.box(0.24, 0.12, 0.07, { x: x + s * 0.18, y: py + y, z: 0.02, color: AMMO }),                    // the magazines, outboard
    ]; })),
    rod([0, py + 0.04, 0.05], [0, py + 0.3, 0.05], 0.025), P.box(0.14, 0.14, 0.18, { y: py + 0.36, z: 0.05, ...D }), // the Flakvisier 40 between the pairs
    P.box(0.04, 0.04, 0.03, { y: py + 0.38, z: 0.155, color: GLASS }),
  ];
  return mount({ hull, upper, gun, at: [0, tt, 0], pivot: piv, e, muzzle: 2.02, recoil: 0.05 });
})();

// ---------------------------------------------------------------- 3.7 cm Flak 43 (towed), Sd.Kfz. 10/4

const BRASS = 0x8a7a48;
/** The 3.7 cm Flak 43's upper carriage, the big shield and the gun (zero elevation) over its turntable at y = tt: the
 * side frames to the trunnions, the gunner's seat and handwheels on the left with the reflector sight, the loader's
 * footboard on the right; the long gas-operated L/89, the eight-round clip lying in the feed from the left, the
 * spring casing round the barrel, the conical flash hider. The Möbelwagen carries it too (sow42TanksAxis.js). */
export function flak43Top(tt) {
  const py = tt + 0.78;
  const halfAt = (s) => [s * 0.67, tt + 0.12, 0.6];
  const upper = [
    P.cyl(0.5, 0.5, 0.07, { y: tt + 0.035, ...D }, 20),                                                  // the turntable
    P.box(0.7, 0.3, 0.85, { y: tt + 0.22, z: -0.05, ...B }),                                             // the upper carriage's housing
    ...pair((s) => prism([[-0.38, tt + 0.36], [0.38, tt + 0.36], [0.12, py + 0.07], [-0.12, py + 0.07]], s * 0.21, 0.04)), // the side frames
    rod([-0.3, tt + 0.25, -0.3], [-0.55, tt + 0.38, -0.42], 0.03), ...seat(-0.6, tt + 0.45, -0.42, tt + 0.38),  // the gunner's seat on the left
    ...handwheel(-0.5, tt + 0.62, -0.05, -0.25, 0.11), ...handwheel(-0.5, tt + 0.4, 0.2, -0.36, 0.09),
    rod([-0.5, tt + 0.36, 0.1], [-0.5, py + 0.2, 0.1], 0.025), P.box(0.12, 0.14, 0.18, { x: -0.5, y: py + 0.27, z: 0.1, ...D }), // the reflector sight
    P.box(0.1, 0.08, 0.02, { x: -0.5, y: py + 0.37, z: 0.15, rx: -0.6, color: GLASS }),
    P.box(0.55, 0.04, 0.7, { x: 0.62, y: tt + 0.05, z: -0.3, color: STEEL }),                            // the loader's footboard
    ...[0, 1].map((k) => P.box(0.36, 0.12, 0.42, { x: 0.62, y: tt + 0.13 + k * 0.12, z: -0.3, color: AMMO })), // clips ready in their box
    // the shield: the low centre plate the gun elevates over, the two tall halves, the wings folded back, their struts
    plate(0.62, 0.36, [0, tt + 0.4, 0.66], { lean: 0.12 }),
    ...pair((s) => plate(0.76, 1.12, halfAt(s), { lean: 0.1, yaw: s * 0.15 })).flat(),
    ...pair((s) => plate(0.46, 0.96, [s * 1.2, tt + 0.2, 0.42], { lean: 0.1, yaw: s * 0.75 })).flat(),
    ...pair((s) => plate(0.62, 0.1, [s * 0.67, tt + 1.22, 0.49], { lean: 0.9, yaw: s * 0.15 })).flat(),  // the tops folded back
    ...pair((s) => P.box(0.1, 0.07, 0.04, { x: s * 0.55, y: tt + 0.95, z: 0.55, ry: s * 0.15, color: HOLE })),
    ...pair((s) => rod([s * 0.3, tt + 0.3, 0.3], [s * 0.6, tt + 0.5, 0.56], 0.025)).flat(),
    ...pair((s) => rod([s * 0.3, tt + 0.1, 0.35], [s * 0.9, tt + 0.16, 0.52], 0.025)).flat(),
  ];
  const gun = [
    rod([-0.26, py, 0], [0.26, py, 0], 0.04, S, 10),                                                     // the trunnions
    P.box(0.26, 0.24, 1.0, { y: py - 0.02, z: 0.15, ...B }),                                             // the cradle
    P.box(0.24, 0.32, 0.85, { y: py + 0.02, z: -0.55, ...D }),                                           // the breech casing
    P.box(0.08, 0.06, 0.5, { x: -0.17, y: py + 0.08, z: -0.45, ...S }),                                  // the feed guide…
    P.box(0.36, 0.06, 0.42, { x: -0.36, y: py + 0.07, z: -0.45, color: AMMO }),                          // …the clip lying in it
    ...Array.from({ length: 8 }, (_, k) => P.cyl(0.02, 0.02, 0.38, { x: -0.2 - k * 0.042, y: py + 0.12, z: -0.43, rx: PI / 2, color: BRASS, surf: 'metal' }, 6)),
    P.cyl(0.065, 0.065, 0.55, { y: py, z: 0.92, rx: PI / 2, ...S }, 12),                                 // the spring casing
    tube(2.85, 0.045, 0.038, 0.6, py, 0, S, 10),                                                         // the L/89
    P.cyl(0.07, 0.04, 0.3, { y: py, z: 3.6, rx: PI / 2, ...S }, 12), bore(0.03, 3.755, py),               // the conical flash hider
    P.box(0.16, 0.05, 0.42, { y: py - 0.24, z: -0.75, rx: 0.4, ...S }),                                  // the spent-case chute
    P.box(0.04, 0.3, 0.5, { y: py - 0.26, z: 0.0, ...S }),                                               // the elevating arc
  ];
  return { upper, gun, py, muzzle: 3.76 };
}

/** 3.7 cm Flak 43 on its firing platform: the Sd.Ah. 58's single axle still under it, the three legs out to their jacks. */
export const buildSowAxFlak43 = (() => {
  const cy = 0.46, tt = cy + 0.14, e = 0.6, t = flak43Top(tt);
  const hull = [
    ...tripod(1.75, cy, 0.5, 0.16),
    P.box(1.1, 0.18, 1.3, { y: cy, z: -0.1, ...B }),                                                     // the platform's frame
    P.box(1.3, 0.04, 1.0, { y: cy + 0.11, z: -0.15, color: STEEL }),                                     // its tread plate
    rod([-0.95, 0.44, -0.25], [0.95, 0.44, -0.25], 0.05, S, 10),                                          // the trailer's axle…
    ...pair((s) => [...gunWheel(s * 1.0, 0.44, 0.17, { z: -0.25, kind: 'dish', tyre: 0.1 }), P.box(0.14, 0.1, 0.4, { x: s * 0.72, y: 0.42, z: -0.25, color: STEEL })]).flat(), // …its wheels, the springs
    P.torus(0.08, 0.022, { y: cy - 0.02, z: 1.9, rx: PI / 2, color: STEEL }, 10),                        // the towing eye on the front leg
  ];
  return mount({ hull, upper: t.upper, gun: t.gun, at: [0, tt, 0], pivot: [0, t.py, 0], e, muzzle: t.muzzle, recoil: 0.08 });
})();

/** Sd.Kfz. 10/4: the one-tonne Demag half-track with its flat platform body, the mesh sides folded down flat for the
 * crew to work on, a 2 cm Flak 38 on its base in the middle; the small bonnet, the open cab with the windscreen
 * folded down, the steered front wheels, the interleaved road wheels on the belt. */
export const buildSowAxSdKfz10_4 = (() => {
  const deck = 1.05, zc = -0.95, tt = deck + 0.16, e = 0.62, f = flak38Top(tt);
  const tx = 0.68, wr = 0.29, wy = wr + 0.04, zs = [0.45, 0.07, -0.31, -0.69, -1.07, -1.45];
  const spr = { z: 0.82, y: 0.44, r: 0.24 }, idl = { z: -1.95, y: 0.4, r: 0.24 };
  const ring = (z) => ({ z, y: wy, r: wr + 0.03 });
  const belt = [idl, ...zs.slice().sort((a, b) => a - b).map(ring), spr, ...zs.slice().sort((a, b) => b - a).map(ring)];
  const mesh = (x0, x1, z0, z1, y) => {                                                                  // a side panel folded down flat: the frame, the mesh
    const w = x1 - x0, l = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    return [P.box(w, 0.04, 0.05, { x: cx, y, z: z0, ...B }), P.box(w, 0.04, 0.05, { x: cx, y, z: z1, ...B }),
      P.box(0.05, 0.04, l, { x: x0, y, z: cz, ...B }), P.box(0.05, 0.04, l, { x: x1, y, z: cz, ...B }),
      ...Array.from({ length: Math.round(l / 0.15) }, (_, k) => P.box(w, 0.015, 0.015, { x: cx, y, z: z0 + (k + 0.5) * (l / Math.round(l / 0.15)), color: DARK })),
      ...Array.from({ length: Math.max(1, Math.round(w / 0.15)) }, (_, k) => P.box(0.015, 0.015, l, { x: x0 + (k + 0.5) * (w / Math.max(1, Math.round(w / 0.15))), y, z: cz, color: DARK }))];
  };
  const hull = [
    // the running gear: the belt, the sprocket in front, the idler behind, the road wheels in two rows, their swing arms
    ...pair((s) => trackBelt(s * tx, belt, { width: 0.28, pitch: 0.12 })).flat(),
    ...pair((s) => [...sprocket(s * tx, spr.y, spr.z, spr.r, 0.24, 12, BODY), ...sprocket(s * tx, idl.y, idl.z, idl.r, 0.24, 0, BODY)]).flat(),
    ...pair((s) => zs.flatMap((z, i) => { const x = s * (tx + (i % 2 ? -0.07 : 0.07)); return [
      P.cyl(wr, wr, 0.07, { x, y: wy, z, rz: PI / 2, ...B }, 16), P.cyl(wr * 0.35, wr * 0.35, 0.1, { x, y: wy, z, rz: PI / 2, ...S }, 8),
      P.box(0.05, 0.06, 0.3, { x: s * 0.5, y: wy + 0.05, z: z + 0.1, rx: 0.3, ...S })]; })).flat(),
    P.box(1.0, 0.16, 4.2, { y: 0.66, z: -0.1, ...S }),                                                    // the frame
    // the steered front wheels on their axle, the mudguards over them
    ...pair((s) => gunWheel(s * 0.8, 0.37, 0.18, { z: 1.85, kind: 'dish', tyre: 0.1 })).flat(),
    rod([-0.75, 0.37, 1.85], [0.75, 0.37, 1.85], 0.04, S, 8), P.box(1.0, 0.08, 0.1, { y: 0.48, z: 1.85, ...S }),
    ...pair((s) => [P.box(0.36, 0.03, 0.8, { x: s * 0.8, y: 0.86, z: 1.85, ...B }), P.box(0.36, 0.03, 0.3, { x: s * 0.8, y: 0.78, z: 2.35, rx: 0.5, ...B }),
      P.box(0.36, 0.03, 0.3, { x: s * 0.8, y: 0.74, z: 1.33, rx: -0.6, ...B }), P.box(0.03, 0.2, 0.4, { x: s * 0.62, y: 0.78, z: 1.45, ...B })]).flat(),
    // the bonnet, its louvres, the radiator grille, the lights
    stationHull([[1.25, [[0, 0.72], [0.45, 0.72], [0.45, 1.15], [0.36, 1.25], [0, 1.27]]], [2.38, [[0, 0.72], [0.42, 0.72], [0.42, 1.05], [0.34, 1.12], [0, 1.14]]]], B),
    ...pair((s) => Array.from({ length: 5 }, (_, k) => P.box(0.02, 0.05, 0.18, { x: s * 0.44, y: 1.05, z: 1.5 + k * 0.17, color: DARK }))).flat(),
    P.box(0.72, 0.36, 0.04, { y: 0.92, z: 2.4, color: DARK }), ...Array.from({ length: 6 }, (_, k) => P.box(0.02, 0.32, 0.03, { x: -0.3 + k * 0.12, y: 0.92, z: 2.42, color: STEEL })),
    ...headlight(-0.62, 1.0, 2.15, false), ...headlight(0.62, 1.0, 2.15, false),
    // the open cab: the scuttle, the windscreen folded down onto the bonnet, the seats, the steering wheel
    P.box(1.7, 0.32, 0.14, { y: 1.08, z: 1.22, ...B }),
    P.box(1.5, 0.04, 0.46, { y: 1.27, z: 1.48, rx: 0.06, color: STEEL }), P.box(1.36, 0.02, 0.36, { y: 1.29, z: 1.48, rx: 0.06, color: GLASS }),
    P.box(1.8, 0.06, 0.8, { y: 0.78, z: 0.8, ...B }),
    ...pair((s) => P.box(0.06, 0.4, 0.8, { x: s * 0.9, y: 0.98, z: 0.8, ...B })).flat(),
    ...[-0.4, 0.4].flatMap((x) => [P.box(0.5, 0.12, 0.45, { x, y: 0.92, z: 0.75, color: 0x4d5236 }), P.box(0.5, 0.4, 0.1, { x, y: 1.18, z: 0.5, color: 0x4d5236 })]),
    rod([-0.4, 0.95, 1.12], [-0.4, 1.28, 0.95], 0.025), P.torus(0.17, 0.015, { x: -0.4, y: 1.28, z: 0.95, rx: PI / 2 + 0.5, color: STEEL }, 14),
    // the platform body: the bed, its sides and tailboard folded down flat, ammunition boxes and jerrycans on it
    P.box(1.86, 0.1, 2.75, { y: deck - 0.05, z: -0.95, ...B }),
    P.box(1.86, 0.36, 0.06, { y: deck - 0.28, z: 0.4, ...B }),                                           // the bulkhead behind the seats
    ...pair((s) => P.box(0.06, 0.3, 2.75, { x: s * 0.9, y: deck - 0.2, z: -0.95, ...B })).flat(),
    ...pair((s) => mesh(s > 0 ? 0.93 : -1.43, s > 0 ? 1.43 : -0.93, -2.28, 0.35, deck - 0.03)).flat(),
    ...mesh(-0.9, 0.9, -2.75, -2.32, deck - 0.03),
    ...pair((s) => [-0.6, 0.4].map((z) => rod([s * 0.93, deck - 0.03, -0.95 + z], [s * 0.93, deck - 0.03, -0.95 + z + 0.12], 0.03))).flat(2), // the hinges
    ...pair((s) => [0, 1].map((k) => P.box(0.4, 0.22, 0.3, { x: s * 0.62, y: deck + 0.11, z: -1.95 + k * 0.33, color: AMMO }))).flat(),
    ...jerrycan(0.65, deck, 0.1), ...jerrycan(-0.65, deck, 0.1),
    P.cyl(0.42, 0.46, 0.12, { y: deck + 0.06, z: zc, ...B }, 18),                                         // the flak's base on the bed
    P.box(0.3, 0.12, 0.12, { y: 0.66, z: -2.32, color: STEEL }), P.torus(0.06, 0.02, { y: 0.62, z: -2.42, rx: PI / 2, color: STEEL }, 10), // the tow hook
  ];
  const at = (g) => merge(g).translate(0, 0, zc);
  return mount({ hull, upper: [at(f.upper)], gun: [at(f.gun)], at: [0, tt, zc], pivot: [0, f.py, zc], e, muzzle: 2.02, recoil: 0.05 });
})();

// ---------------------------------------------------------------- heavy flak

/** The cruciform platform (Kreuzlafette): the fore-and-aft girder ±arm, the outriggers ±out, w × h at height y, a
 * levelling jack at each end, the outriggers' hinges; the bogies taken off. */
const cruciform = ({ arm, out, w, h, y, jr = 0.11, pad = 0.26 }) => [
  P.box(w, h, arm * 2, { y, ...B }), P.box(out * 2, h * 0.9, w * 0.9, { y, ...B }),
  ...pair((s) => P.box(0.18, h * 1.15, w * 1.5, { x: s * (w / 2 + 0.25), y, color: STEEL })),                  // the hinges
  ...pair((s) => P.box(w * 0.6, h * 0.5, 0.2, { y: y + h * 0.5, z: s * (arm - 0.35), color: STEEL })),          // the bogies' brackets
  ...[[0, arm - 0.12], [0, -arm + 0.12], [out - 0.12, 0], [-out + 0.12, 0]].flatMap(([x, z]) => levelJack(x, z, y, jr, pad)),
];
/** A row of n dial faces on a box face (the follow-the-pointer receivers), facing +z at z, centred on x. */
const dials = (x, y, z, n, r = 0.06) => Array.from({ length: n }, (_, k) => P.cyl(r, r, 0.02, { x: x + (k - (n - 1) / 2) * r * 2.4, y, z, rx: PI / 2, color: 0x8a8a78 }, 12));

/** 8.8 cm Flak 36: the cross, the pedestal, the side plates, the long barrel with the recuperator over it and the
 * buffer under, the two tall equilibrators in front, the fuze setter on the left, the shield. */
export const buildSowAxFlak36 = (() => {
  const y = 0.42, tt = 1.2, py = 1.85, pz = -0.05, e = 0.68, piv = [0, py, pz];
  const hull = [
    ...cruciform({ arm: 2.6, out: 2.3, w: 0.34, h: 0.3, y }),
    P.cyl(0.46, 0.62, tt - y - 0.15, { y: (tt + y + 0.15) / 2, ...B }, 18),                              // the pedestal
    P.cyl(0.75, 0.75, 0.06, { y: y + 0.18, ...S }, 20),                                                  // its foot
    ...[0, PI / 2, PI, -PI / 2].map((a) => beam([Math.sin(a) * 0.5, y + 0.6, Math.cos(a) * 0.5], [Math.sin(a) * 0.95, y + 0.15, Math.cos(a) * 0.95], 0.05, 0.2)),
  ];
  const lug = rotPt([0, py - 0.05, pz + 0.95], piv, e);
  const upper = [
    P.cyl(0.72, 0.72, 0.08, { y: tt + 0.04, ...D }, 22),                                                 // the turntable
    ...pair((s) => prism([[-1.0, tt + 0.08], [0.85, tt + 0.08], [0.55, tt + 0.4], [pz + 0.22, py + 0.12], [pz - 0.22, py + 0.12], [-0.85, tt + 0.45]], s * 0.36, 0.06)),
    P.box(0.66, 0.3, 1.0, { y: tt + 0.23, z: -0.2, ...B }),                                              // the box between them
    ...pair((s) => [rod([s * 0.48, tt + 0.08, 0.5], [s * 0.48, lug[1], lug[2]], 0.095, B, 12), P.box(0.16, 0.1, 0.2, { x: s * 0.44, y: tt + 0.13, z: 0.5, ...S })]).flat(), // the equilibrators
    // the fuze setter (Zünderstellmaschine) on the left, its two cups; the layers' seats and handwheels both sides
    P.box(0.34, 0.42, 0.42, { x: -0.56, y: tt + 0.5, z: -0.55, ...B }), ...[-0.1, 0.1].map((dz) => P.cyl(0.075, 0.075, 0.3, { x: -0.56, y: tt + 0.84, z: -0.55 + dz * 1.6, ...D }, 10)),
    ...pair((s) => [...seat(s * 0.78, tt + 0.35, -0.05, tt + 0.08), P.box(0.5, 0.05, 0.08, { x: s * 0.62, y: tt + 0.1, z: -0.05, ...S }),
      ...handwheel(s * 0.62, tt + 0.62, 0.3, s * 0.39, 0.15), P.box(0.06, 0.24, 0.32, { x: s * 0.42, y: tt + 0.85, z: 0.15, ...D }), ...dials(s * 0.46, tt + 0.88, 0.32, 1, 0.07)]).flat(),
    // the shield: two tall halves either side of the slot the barrel elevates in, the low centre, the wings folded back
    ...pair((s) => plate(0.72, 1.3, [s * 0.62, tt - 0.02, 0.9], { lean: 0.08, yaw: s * 0.12 })).flat(),
    plate(0.52, 0.42, [0, tt - 0.02, 0.92], { lean: 0.08 }),
    ...pair((s) => plate(0.36, 1.0, [s * 1.12, tt + 0.12, 0.76], { lean: 0.08, yaw: s * 0.6 })).flat(),
    ...pair((s) => rod([s * 0.39, tt + 0.5, 0.45], [s * 0.55, tt + 0.55, 0.86], 0.03)).flat(),
    ...pair((s) => rod([s * 0.3, tt + 0.08, 0.6], [s * 0.3, tt + 0.1, 0.89], 0.03)).flat(),
  ];
  const gun = [
    rod([-0.42, py, pz], [0.42, py, pz], 0.09, S, 12),
    P.box(0.4, 0.34, 2.7, { y: py, z: pz + 0.2, ...B }),                                                // the cradle
    rod([-0.52, py - 0.05, pz + 0.95], [0.52, py - 0.05, pz + 0.95], 0.05),                // the equilibrators' lug
    P.cyl(0.125, 0.125, 2.35, { y: py, z: pz - 1.25 + 1.175, rx: PI / 2, ...B }, 16),                    // the barrel's jacket
    tube(2.6, 0.1, 0.078, pz + 1.1, py),
    P.cyl(0.088, 0.088, 0.12, { y: py, z: pz + 3.64, rx: PI / 2, ...B }, 14), bore(0.06, pz + 3.71, py),
    P.cyl(0.09, 0.09, 2.4, { y: py + 0.26, z: pz + 0.25, rx: PI / 2, ...B }, 12),                         // the recuperator over the barrel
    P.cyl(0.07, 0.07, 1.9, { y: py - 0.24, z: pz + 0.1, rx: PI / 2, ...S }, 10),                          // the buffer under it
    P.box(0.4, 0.4, 0.45, { y: py, z: pz - 1.45, ...D }),                                                // the breech ring
    P.box(0.04, 0.04, 0.3, { x: 0.22, y: py + 0.05, z: pz - 1.55, rx: 0.5, ...S }),
    P.box(0.32, 0.06, 0.55, { y: py - 0.1, z: pz - 1.92, ...S }), ...pair((s) => P.box(0.03, 0.14, 0.55, { x: s * 0.16, y: py - 0.04, z: pz - 1.92, ...S })), // the loading tray
    ...Array.from({ length: 6 }, (_, k) => P.box(0.08, 0.05, 0.13, { y: py - 0.5 - 0.06 * Math.sin(k * 0.35), z: pz - 0.55 + k * 0.13, rx: k * 0.06, ...S })), // the elevating arc
    rod([0, py - 0.17, pz - 0.6], [0, py - 0.5, pz - 0.55], 0.03), rod([0, py - 0.17, pz + 0.1], [0, py - 0.5, pz + 0.1], 0.03),
  ];
  return mount({ hull, upper, gun, at: [0, tt, 0], pivot: piv, e, muzzle: 3.76, recoil: 0.5 });
})();

/** 10.5 cm Flak 38: a bigger cross with footplates, the taller pedestal on its motor housing, no shield; the barrel
 * with both cylinders over it, the power rammer behind the breech, the data receivers, the equilibrators. */
export const buildSowAxFlak38 = (() => {
  const y = 0.45, tt = 1.55, py = 2.25, pz = -0.2, e = 0.72, piv = [0, py, pz];
  const hull = [
    ...cruciform({ arm: 3.1, out: 2.8, w: 0.42, h: 0.36, y, jr: 0.13, pad: 0.3 }),
    ...[[0, 1.35, 0.9, 1.3, 0.18], [0, -1.35, 0.9, 1.3, 0.18], [1.3, 0, 1.3, 0.9, 0.162], [-1.3, 0, 1.3, 0.9, 0.162]].map(([x, z, w, l, t]) => P.box(w, 0.04, l, { x, y: y + t, z, color: STEEL })), // the footplates, on the girders
    P.box(1.15, 0.5, 1.15, { y: y + 0.43, ...B }),                                                       // the motor housing
    P.cyl(0.55, 0.62, tt - y - 0.68, { y: (tt + y + 0.68) / 2, ...B }, 18),
    P.box(0.3, 0.3, 0.06, { x: 0.3, y: y + 0.45, z: 0.6, ...D }), P.cyl(0.05, 0.05, 0.5, { x: 0.3, y: y + 0.2, z: 0.6, ...S }, 6), // a junction box, its cable
  ];
  const lug = rotPt([0, py - 0.08, pz + 1.1], piv, e);
  const upper = [
    P.cyl(0.9, 0.9, 0.09, { y: tt + 0.045, ...D }, 22),
    ...pair((s) => prism([[-1.2, tt + 0.09], [1.0, tt + 0.09], [0.7, tt + 0.45], [pz + 0.28, py + 0.16], [pz - 0.3, py + 0.16], [-1.0, tt + 0.55]], s * 0.44, 0.07)),
    P.box(0.8, 0.35, 1.3, { y: tt + 0.26, z: -0.2, ...B }),
    ...pair((s) => [rod([s * 0.6, tt + 0.09, 0.6], [s * 0.6, lug[1], lug[2]], 0.12, B, 12), P.box(0.2, 0.12, 0.26, { x: s * 0.56, y: tt + 0.15, z: 0.6, ...S })]).flat(),
    // the data receivers on the left, the layers' seats and handwheels on both sides
    P.box(0.32, 0.6, 0.6, { x: -0.64, y: tt + 0.6, z: -0.3, ...B }), ...dials(-0.64, tt + 0.75, 0.005, 2, 0.07), ...dials(-0.64, tt + 0.55, 0.005, 2, 0.07),
    ...pair((s) => [...seat(s * 0.95, tt + 0.4, 0.2, tt + 0.09), P.box(0.6, 0.05, 0.08, { x: s * 0.75, y: tt + 0.12, z: 0.2, ...S }),
      ...handwheel(s * 0.78, tt + 0.7, 0.55, s * 0.48, 0.16)]).flat(),
    P.box(0.3, 0.4, 0.45, { x: 0.65, y: tt + 0.3, z: -0.6, ...D }), ...dials(0.65, tt + 0.4, -0.37, 1, 0.07),
    ...[0, 1, 2].map((k) => P.box(0.3, 0.7, 0.3, { x: -0.62 + k * 0.03, y: tt + 0.44, z: -1.05 - k * 0.32, color: AMMO })),          // ready rounds' rack
  ];
  const gun = [
    rod([-0.52, py, pz], [0.52, py, pz], 0.1, S, 12),
    P.box(0.46, 0.4, 3.2, { y: py, z: pz + 0.25, ...B }),
    rod([-0.64, py - 0.08, pz + 1.1], [0.64, py - 0.08, pz + 1.1], 0.06),
    P.cyl(0.155, 0.155, 3.0, { y: py, z: pz - 1.5 + 1.5, rx: PI / 2, ...B }, 16),
    tube(3.6, 0.125, 0.09, pz + 1.5, py),
    P.cyl(0.1, 0.1, 0.14, { y: py, z: pz + 5.05, rx: PI / 2, ...B }, 14), bore(0.07, pz + 5.13, py),
    ...pair((s) => P.cyl(0.085, 0.085, 2.8, { x: s * 0.11, y: py + 0.28, z: pz + 0.3, rx: PI / 2, ...B }, 12)).flat(), // recuperator and buffer, over the barrel
    P.box(0.48, 0.48, 0.55, { y: py, z: pz - 1.75, ...D }),
    // the power rammer: the long tray, the rammer's housing along its right side, its motor
    P.box(0.36, 0.07, 1.15, { y: py - 0.12, z: pz - 2.55, ...S }), P.box(0.14, 0.22, 1.15, { x: 0.25, y: py - 0.02, z: pz - 2.55, ...B }),
    P.cyl(0.09, 0.09, 0.3, { x: 0.25, y: py + 0.03, z: pz - 3.2, rx: PI / 2, ...D }, 10),
    P.box(0.22, 0.24, 0.3, { x: -0.3, y: py + 0.05, z: pz - 2.2, ...B }),                               // the fuze setter on the tray
    ...Array.from({ length: 7 }, (_, k) => P.box(0.09, 0.06, 0.15, { y: py - 0.58, z: pz - 0.6 + k * 0.15, ...S })),
    rod([0, py - 0.2, pz - 0.55], [0, py - 0.57, pz - 0.55], 0.035), rod([0, py - 0.2, pz + 0.3], [0, py - 0.57, pz + 0.3], 0.035),
  ];
  return mount({ hull, upper, gun, at: [0, tt, 0], pivot: piv, e, muzzle: 5.4, recoil: 0.6 });
})();

/** A railing round a platform: posts at pts [[x, z], …] from y up h, the rail along them. */
const railing = (pts, y, h = 0.9) => [...pts.map(([x, z]) => rod([x, y, z], [x, y + h, z], 0.022)),
  ...pts.slice(1).flatMap(([x, z], i) => [rod([pts[i][0], y + h, pts[i][1]], [x, y + h, z], 0.02), rod([pts[i][0], y + h * 0.5, pts[i][1]], [x, y + h * 0.5, z], 0.016)])];

/** 12.8 cm Flak 40 on its static mount: the concrete plinth, the bolted base girders, the tall pedestal; the big
 * carriage, the crew platforms with their rails, the power rammer, the barrel with two recuperators and the buffer. */
export const buildSowAxFlak40 = (() => {
  const base = 0.35, tt = 2.15, py = 2.95, pz = -0.35, e = 0.75, piv = [0, py, pz];
  const hull = [
    P.cyl(3.0, 3.1, base, { y: base / 2, color: CONCRETE }, 8),                                          // the plinth
    ...[0.392, 1.963, 3.534, 5.105].flatMap((a) => [
      beam([Math.sin(a) * 0.7, base + 0.22, Math.cos(a) * 0.7], [Math.sin(a) * 2.7, base + 0.22, Math.cos(a) * 2.7], 0.45, 0.44),
      ...[-0.15, 0.15].map((d) => P.cyl(0.05, 0.05, 0.1, { x: Math.sin(a) * 2.6 + Math.cos(a) * d, y: base + 0.48, z: Math.cos(a) * 2.6 - Math.sin(a) * d, ...S }, 8)),
    ]),
    P.cyl(1.25, 1.25, 0.12, { y: base + 0.06, ...S }, 24),
    P.cyl(0.85, 1.15, tt - base - 0.12, { y: (tt + base + 0.12) / 2, ...B }, 22),                        // the pedestal
    P.cyl(1.0, 1.0, 0.08, { y: tt - 0.35, ...S }, 22),
    P.box(0.5, 0.6, 0.12, { y: base + 0.75, z: 1.07, rx: 0.16, ...D }),                                  // the access door
  ];
  const lug = rotPt([0, py - 0.1, pz + 1.3], piv, e);
  const deck = tt + 0.12;
  const upper = [
    P.cyl(1.2, 1.2, 0.12, { y: tt + 0.06, ...D }, 24),
    ...pair((s) => prism([[-1.5, deck], [1.35, deck], [0.9, deck + 0.4], [pz + 0.35, py + 0.2], [pz - 0.38, py + 0.2], [-1.3, deck + 0.6]], s * 0.55, 0.09)),
    P.box(1.0, 0.45, 1.6, { y: deck + 0.22, z: -0.2, ...B }),
    ...pair((s) => [rod([s * 0.74, deck, 0.75], [s * 0.74, lug[1], lug[2]], 0.14, B, 12), P.box(0.24, 0.14, 0.3, { x: s * 0.7, y: deck + 0.07, z: 0.75, ...S })]).flat(),
    // the crew platforms out either side, their rails; seats, handwheels, the data receivers
    ...pair((s) => [P.box(1.2, 0.06, 2.6, { x: s * 1.55, y: deck - 0.03, z: -0.3, ...S }),
      ...railing([[s * 2.13, 0.95], [s * 2.13, -1.57], [s * 1.0, -1.57]], deck),
      ...seat(s * 1.2, deck + 0.42, 0.35, deck), ...handwheel(s * 0.95, deck + 0.42, 0.7, s * 0.6, 0.18),
      P.box(0.4, 0.7, 0.5, { x: s * 1.4, y: deck + 0.35, z: -0.6, ...B }), ...dials(s * 1.4, deck + 0.5, -0.345, 2, 0.07),
    ]).flat(),
    ...[0, 1, 2, 3].map((k) => P.box(0.22, 0.85, 0.22, { x: -1.85, y: deck + 0.425, z: 0.5 - k * 0.27, color: AMMO })),
  ];
  const gun = [
    rod([-0.64, py, pz], [0.64, py, pz], 0.12, S, 12),
    P.box(0.56, 0.5, 3.8, { y: py, z: pz + 0.3, ...B }),
    rod([-0.78, py - 0.1, pz + 1.3], [0.78, py - 0.1, pz + 1.3], 0.07),
    P.cyl(0.19, 0.19, 3.8, { y: py, z: pz - 2.0 + 1.9, rx: PI / 2, ...B }, 18),
    tube(4.04, 0.15, 0.105, pz + 1.8, py),
    P.cyl(0.118, 0.118, 0.16, { y: py, z: pz + 5.84, rx: PI / 2, ...B }, 14), bore(0.08, pz + 5.93, py),
    ...pair((s) => P.cyl(0.1, 0.1, 3.4, { x: s * 0.14, y: py + 0.34, z: pz + 0.4, rx: PI / 2, ...B }, 12)).flat(),
    P.cyl(0.1, 0.1, 2.8, { y: py - 0.34, z: pz + 0.3, rx: PI / 2, ...S }, 12),
    P.box(0.6, 0.6, 0.7, { y: py, z: pz - 2.35, ...D }),
    P.box(0.44, 0.08, 1.4, { y: py - 0.16, z: pz - 3.4, ...S }), P.box(0.16, 0.26, 1.4, { x: 0.3, y: py - 0.04, z: pz - 3.4, ...B }),
    P.cyl(0.11, 0.11, 0.35, { x: 0.3, y: py, z: pz - 4.27, rx: PI / 2, ...D }, 10),
    P.box(0.26, 0.28, 0.36, { x: -0.36, y: py + 0.05, z: pz - 2.9, ...B }),
    ...Array.from({ length: 8 }, (_, k) => P.box(0.1, 0.07, 0.17, { y: py - 0.7, z: pz - 0.7 + k * 0.17, ...S })),
    rod([0, py - 0.25, pz - 0.65], [0, py - 0.68, pz - 0.65], 0.04), rod([0, py - 0.25, pz + 0.45], [0, py - 0.68, pz + 0.45], 0.04),
  ];
  return mount({ hull, upper, gun, at: [0, tt, 0], pivot: piv, e, muzzle: 6.28, recoil: 0.7 });
})();

// ---------------------------------------------------------------- field artillery

/** 10.5 cm leFH 18: spoked wheels, box trails, the shield (narrow between the wheels, wide above them), the
 * recuperator over the barrel, the panoramic sight on the left. */
export const buildSowAxLeFH18 = (() => {
  const wr = 0.65, wx = 0.88, ay = wr, top = ay + 0.12, py = 1.13, pz = 0.05, e = 0.3, piv = [0, py, pz];
  const hull = [
    ...pair((s) => gunWheel(s * wx, wr, 0.11, { kind: 'spoke', spokes: 12, tyre: 0.06 })).flat(),
    rod([-wx, ay, 0], [wx, ay, 0], 0.055, S, 10),
    P.box(0.8, 0.24, 0.5, { y: ay, ...B }),
    ...trails({ hx: 0.28, hy: ay - 0.02, hz: -0.32, len: 3.1, spread: 0.42, kind: 'box', w: 0.17, h: 0.24, ey: 0.15, spadeW: 0.55, spadeH: 0.45 }),
  ];
  const upper = [
    P.box(0.62, 0.06, 0.72, { y: top + 0.03, z: 0.0, ...B }),
    ...pair((s) => prism([[-0.34, top + 0.06], [0.42, top + 0.06], [pz + 0.15, py + 0.07], [pz - 0.12, py + 0.08], [-0.3, top + 0.22]], s * 0.2, 0.04)),
    ...handwheel(-0.42, py - 0.18, pz - 0.22, -0.22, 0.11), ...handwheel(0.42, top + 0.2, -0.15, 0.22, 0.1),
    // the shield: halves either side of the slot, the low centre, the wide upper plate over the wheels, the apron
    ...pair((s) => plate(0.56, 0.75, [s * 0.47, top - 0.2, 0.46], { lean: 0.1 })).flat(),
    plate(0.4, 0.2, [0, top - 0.2, 0.46], { lean: 0.1 }),
    ...pair((s) => plate(0.72, 0.36, [s * 0.66, top + 0.53, 0.4], { lean: 0.1 })).flat(),
    P.box(0.1, 0.09, 0.035, { x: -0.36, y: top + 0.42, z: 0.4, color: HOLE }),
    plate(1.4, 0.28, [0, top - 0.46, 0.47], { lean: -0.05 }),
    ...pair((s) => rod([s * 0.22, top + 0.25, 0.25], [s * 0.4, top + 0.3, 0.43], 0.025)).flat(),
  ];
  const gun = [
    rod([-0.26, py, pz], [0.26, py, pz], 0.05, S, 10),
    P.box(0.26, 0.2, 1.75, { y: py - 0.17, z: pz + 0.2, ...B }),
    tube(2.94, 0.1, 0.074, pz - 0.6, py),
    P.cyl(0.088, 0.088, 0.12, { y: py, z: pz + 2.3, rx: PI / 2, ...B }, 14), bore(0.06, pz + 2.37, py),
    P.cyl(0.075, 0.075, 1.4, { y: py + 0.17, z: pz + 0.25, rx: PI / 2, ...B }, 12),                       // the recuperator over the barrel
    P.box(0.3, 0.3, 0.36, { y: py, z: pz - 0.76, ...D }), P.box(0.04, 0.04, 0.25, { x: 0.17, y: py + 0.05, z: pz - 0.8, rx: 0.5, ...S }),
    P.box(0.12, 0.08, 0.08, { x: -0.16, y: py + 0.06, z: pz - 0.15, ...D }), rod([-0.2, py + 0.08, pz - 0.15], [-0.2, py + 0.38, pz - 0.15], 0.03), // the panoramic sight
    P.box(0.1, 0.09, 0.12, { x: -0.2, y: py + 0.42, z: pz - 0.15, ...D }), P.box(0.04, 0.04, 0.02, { x: -0.2, y: py + 0.43, z: pz - 0.09, color: GLASS }),
  ];
  return mount({ hull, upper, gun, at: [0, top, 0], pivot: piv, e, muzzle: 2.38, recoil: 0.45 });
})();

/** 15 cm sFH 18: big dished disc wheels, long box trails, no shield, the equilibrators either side, the recuperator
 * over the barrel and the buffer under it. */
export const buildSowAxSfh18 = (() => {
  const wr = 0.66, wx = 0.98, ay = wr, top = ay + 0.14, py = 1.36, pz = 0.15, e = 0.4, piv = [0, py, pz];
  const hull = [
    ...pair((s) => [...gunWheel(s * wx, wr, 0.2, { kind: 'dish', tyre: 0.1 }), P.cyl(wr + 0.003, wr + 0.003, 0.02, { x: s * wx, y: wr, rz: PI / 2, color: HOLE }, 22)]).flat(),
    rod([-wx, ay, 0], [wx, ay, 0], 0.07, S, 10),
    P.box(0.9, 0.28, 0.6, { y: ay, ...B }),
    ...pair((s) => P.box(0.2, 0.16, 0.5, { x: s * (wx - 0.24), y: ay - 0.05, ...S })),
    ...trails({ hx: 0.32, hy: ay - 0.03, hz: -0.38, len: 4.3, spread: 0.4, kind: 'box', w: 0.2, h: 0.3, ey: 0.17, spadeW: 0.7, spadeH: 0.5 }),
  ];
  const lug = rotPt([0, py - 0.08, pz + 0.95], piv, e);
  const upper = [
    P.box(0.74, 0.08, 0.95, { y: top + 0.04, z: 0.05, ...B }),
    ...pair((s) => prism([[-0.45, top + 0.08], [0.55, top + 0.08], [pz + 0.2, py + 0.1], [pz - 0.18, py + 0.1], [-0.42, top + 0.3]], s * 0.25, 0.05)),
    ...pair((s) => [rod([s * 0.4, top + 0.08, 0.45], [s * 0.4, lug[1], lug[2]], 0.08, B, 12), P.box(0.14, 0.08, 0.16, { x: s * 0.36, y: top + 0.12, z: 0.45, ...S })]).flat(), // the equilibrators
    ...handwheel(-0.48, py - 0.2, pz - 0.28, -0.275, 0.12), ...handwheel(0.48, top + 0.25, -0.2, 0.275, 0.11),
    ...seat(-0.62, top + 0.12, -0.32, top + 0.08, false).slice(0, 1), P.box(0.3, 0.04, 0.08, { x: -0.43, y: top + 0.1, z: -0.32, ...S }),
  ];
  const gun = [
    rod([-0.3, py, pz], [0.3, py, pz], 0.07, S, 10),
    P.box(0.34, 0.3, 2.5, { y: py, z: pz + 0.15, ...B }),
    rod([-0.44, py - 0.08, pz + 0.95], [0.44, py - 0.08, pz + 0.95], 0.045),
    P.cyl(0.155, 0.155, 2.1, { y: py, z: pz - 0.9 + 1.05, rx: PI / 2, ...B }, 16),
    tube(2.34, 0.135, 0.105, pz + 1.2, py),
    P.cyl(0.12, 0.12, 0.14, { y: py, z: pz + 3.48, rx: PI / 2, ...B }, 14), bore(0.075, pz + 3.555, py),
    P.cyl(0.1, 0.1, 2.3, { y: py + 0.25, z: pz + 0.35, rx: PI / 2, ...B }, 12),
    P.cyl(0.09, 0.09, 1.9, { y: py - 0.24, z: pz + 0.15, rx: PI / 2, ...S }, 12),
    P.box(0.42, 0.44, 0.5, { y: py, z: pz - 1.12, ...D }), P.box(0.05, 0.05, 0.32, { x: 0.24, y: py + 0.08, z: pz - 1.2, rx: 0.5, ...S }),
    P.box(0.14, 0.1, 0.1, { x: -0.24, y: py + 0.1, z: pz - 0.3, ...D }), rod([-0.28, py + 0.12, pz - 0.3], [-0.28, py + 0.42, pz - 0.3], 0.03),
    P.box(0.1, 0.09, 0.12, { x: -0.28, y: py + 0.46, z: pz - 0.3, ...D }),
  ];
  return mount({ hull, upper, gun, at: [0, top, 0], pivot: piv, e, muzzle: 3.42, recoil: 0.5 });
})();

/** 17 cm K 18 in its Mörserlafette, standing on its twin wheels and the long box trail's spade (no firing platform):
 * the top carriage with its tall cheeks, the equilibrators, the crew footboards, the long L/50 with the double recoil. */
export const buildSowAxK18 = (() => {
  const wr = 0.62, ay = wr, top = 1.2, py = 2.05, pz = 0.55, e = 0.3, piv = [0, py, pz];
  const tr = (z, yb, yt, w) => [z, [[0, yb], [w, yb], [w, yt], [0, yt]]];
  const hull = [
    ...pair((s) => [...gunWheel(s * 0.98, wr, 0.2, { kind: 'dish', tyre: 0.1 }), ...gunWheel(s * 1.22, wr, 0.2, { kind: 'dish', tyre: 0.1 })]).flat(),
    rod([-1.32, ay, 0], [1.32, ay, 0], 0.09, S, 10),
    stationHull([tr(1.3, 0.6, top, 0.55), tr(-1.2, 0.6, top, 0.55), tr(-1.4, 0.55, 1.1, 0.45), tr(-6.4, 0.3, 0.68, 0.3), tr(-6.9, 0.25, 0.6, 0.26)], B), // carriage and box trail
    ...pair((s) => P.box(0.12, 0.3, 0.7, { x: s * 0.82, y: ay - 0.02, ...S })),
    P.box(1.1, 0.6, 0.06, { y: 0.27, z: -6.95, color: STEEL }), ...pair((s) => P.box(0.04, 0.4, 0.4, { x: s * 0.3, y: 0.25, z: -6.75, color: STEEL })), // the spade
    P.cyl(0.08, 0.08, 0.3, { y: 0.17, z: -6.55, ...S }, 8), P.cyl(0.24, 0.26, 0.06, { y: 0.03, z: -6.55, ...D }, 14),       // the trail's support foot
    P.torus(0.1, 0.03, { y: 0.48, z: -7.0, ry: 0, color: STEEL }, 10),
    ...pair((s) => [P.box(0.5, 0.04, 1.6, { x: s * 0.92, y: 0.95, z: -2.1, ...S }), ...[-2.6, -1.6].map((z) => beam([s * 0.38, 0.95, z], [s * 0.69, 0.95, z], 0.08, 0.08, S))]).flat(), // the footboards
    ...tools(-0.15, 0.94, -3.2, ['shovel', 'pick']),
  ];
  const lug = rotPt([0, py - 0.12, pz + 1.4], piv, e);
  const upper = [
    P.box(1.12, 0.08, 2.4, { y: top + 0.04, z: 0.0, ...D }),
    ...pair((s) => prism([[-1.15, top + 0.08], [1.25, top + 0.08], [pz + 0.32, py + 0.2], [pz - 0.35, py + 0.2], [-1.0, top + 0.5]], s * 0.48, 0.07)),
    ...pair((s) => [rod([s * 0.64, top + 0.08, 1.05], [s * 0.64, lug[1], lug[2]], 0.12, B, 12), P.box(0.2, 0.1, 0.26, { x: s * 0.6, y: top + 0.13, z: 1.05, ...S })]).flat(),
    ...handwheel(-0.72, py - 0.35, pz - 0.6, -0.515, 0.16), ...handwheel(0.72, top + 0.4, -0.5, 0.515, 0.15),
    ...seat(-0.85, top + 0.25, -0.75, top + 0.08), P.box(0.4, 0.04, 0.08, { x: -0.68, y: top + 0.1, z: -0.75, ...S }),
  ];
  const gun = [
    rod([-0.55, py, pz], [0.55, py, pz], 0.12, S, 12),
    P.box(0.56, 0.46, 3.6, { y: py, z: pz + 0.3, ...B }),                                               // the cradle
    P.box(0.5, 0.1, 3.0, { y: py - 0.28, z: pz + 0.1, ...S }),                                         // the slide (the second recoil)
    rod([-0.76, py - 0.12, pz + 1.4], [0.76, py - 0.12, pz + 1.4], 0.06),
    P.cyl(0.22, 0.22, 2.6, { y: py, z: pz - 2.1 + 1.3, rx: PI / 2, ...B }, 18),
    tube(5.93, 0.19, 0.12, pz + 0.5, py),
    P.cyl(0.14, 0.14, 0.16, { y: py, z: pz + 6.43, rx: PI / 2, ...B }, 14), bore(0.085, pz + 6.515, py),
    P.cyl(0.12, 0.12, 3.0, { y: py + 0.34, z: pz + 0.4, rx: PI / 2, ...B }, 12),
    P.cyl(0.1, 0.1, 2.6, { y: py - 0.4, z: pz + 0.3, rx: PI / 2, ...S }, 12),
    P.box(0.56, 0.56, 0.65, { y: py, z: pz - 2.4, ...D }), P.box(0.05, 0.05, 0.4, { x: 0.32, y: py + 0.1, z: pz - 2.5, rx: 0.5, ...S }),
    P.box(0.4, 0.06, 0.7, { y: py - 0.2, z: pz - 3.05, ...S }),                                        // the loading tray
    P.box(0.16, 0.12, 0.12, { x: -0.32, y: py + 0.12, z: pz - 0.6, ...D }), rod([-0.36, py + 0.14, pz - 0.6], [-0.36, py + 0.5, pz - 0.6], 0.035),
    P.box(0.12, 0.1, 0.14, { x: -0.36, y: py + 0.55, z: pz - 0.6, ...D }),
  ];
  return mount({ hull, upper, gun, at: [0, top, 0], pivot: piv, e, muzzle: 6.6, recoil: 0.7 });
})();

// ---------------------------------------------------------------- rocket artillery

/** 15 cm Nebelwerfer 41: six tubes in a ring, held by three hexagonal frames, on the PaK 36's carriage (spoked
 * wheels, tubular trails), the front support leg let down. */
export const buildSowAxNebelwerfer = (() => {
  const wr = 0.33, wx = 0.68, ay = wr, top = ay + 0.09, py = 0.92, pz = 0.0, e = 0.45, piv = [0, py, pz];
  const hull = [
    ...pair((s) => gunWheel(s * wx, wr, 0.1, { kind: 'spoke', spokes: 8, tyre: 0.06 })).flat(),
    rod([-wx, ay, 0], [wx, ay, 0], 0.045, S, 10),
    P.box(0.5, 0.18, 0.36, { y: ay, ...B }),
    ...trails({ hx: 0.16, hy: ay, hz: -0.26, len: 1.55, spread: 0.55, kind: 'tube', w: 0.09, ey: 0.11, spadeW: 0.26, spadeH: 0.24 }),
    rod([0, ay - 0.05, 0.17], [0, 0.06, 0.62], 0.035), P.cyl(0.13, 0.14, 0.05, { y: 0.025, z: 0.64, ...D }, 12),          // the front support leg
    P.box(0.16, 0.12, 0.1, { x: 0.15, y: ay + 0.12, z: -0.1, color: AMMO }),                                              // the firing cable's junction
  ];
  const upper = [
    P.cyl(0.14, 0.16, 0.06, { y: top + 0.03, ...D }, 14),
    P.box(0.74, 0.05, 0.34, { y: top + 0.085, ...B }),
    ...pair((s) => prism([[-0.16, top + 0.1], [0.16, top + 0.1], [0.07, py + 0.05], [-0.07, py + 0.05]], s * 0.35, 0.04)),     // the fork
    ...handwheel(-0.5, top + 0.18, -0.05, -0.37, 0.07),
  ];
  const ring = Array.from({ length: 6 }, (_, k) => { const a = PI / 6 + (k * PI) / 3; return [Math.cos(a) * 0.2, Math.sin(a) * 0.2]; });
  const gun = [
    rod([-0.37, py, pz], [0.37, py, pz], 0.035, S, 10),
    ...ring.flatMap(([x, y]) => [tube(1.3, 0.085, 0.085, pz - 0.5, py + y, x, B, 12), bore(0.072, pz + 0.805, py + y, x),
      P.box(0.05, 0.05, 0.04, { x: x * 0.8, y: py + y * 0.8, z: pz - 0.52, ...S })]),                    // the tubes, their mouths, the ignition contacts
    ...[-0.38, 0.05, 0.6].map((z) => P.cyl(0.32, 0.32, 0.07, { y: py, z: pz + z, rx: PI / 2, ry: PI / 6, ...B }, 6)),      // the three hexagonal frames
    P.box(0.04, 0.16, 0.5, { x: -0.33, y: py - 0.12, z: pz - 0.1, ...S }),                                // the elevating arc
  ];
  return mount({ hull, upper, gun, at: [0, top, 0], pivot: piv, e, muzzle: 0.8, recoil: 0.02 });
})();

/** Panzerwerfer 42 (Sd.Kfz. 4/1): the Opel Maultier with its armoured body, the front axle, the short track unit
 * behind, ten 15 cm tubes in two rows of five on the roof at the back, an MG 34 on the cab. */
export const buildSowAxPanzerwerfer = (() => {
  const hw = 1.1, roof = 2.05, tail = -3.0;
  const box = (z, b, t, w, tw = w - 0.1) => [z, [[0, b], [w - 0.18, b], [w, b + 0.5], [tw, t], [0, t]]];
  const tx = 0.82, wy = 0.22;
  const belt = [{ z: -2.55, y: 0.4, r: 0.22 }, ...[-2.05, -1.65, -1.15, -0.75].map((z) => ({ z, y: wy, r: 0.23 })), { z: -0.3, y: 0.45, r: 0.27 }, { z: -1.4, y: 0.66, r: 0.07 }];
  const hull = [
    stationHull([box(tail, 0.75, roof - 0.04, hw), box(tail + 0.08, 0.75, roof, hw), box(0.3, 0.75, roof, hw), box(0.9, 0.78, 1.72, hw, hw - 0.18),
      [0.95, [[0, 0.8], [0.5, 0.8], [0.6, 1.1], [0.5, 1.5], [0, 1.52]]], [2.75, [[0, 0.85], [0.5, 0.85], [0.56, 1.05], [0.44, 1.32], [0, 1.34]]],
      [2.95, [[0, 0.88], [0.46, 0.88], [0.5, 1.0], [0.4, 1.22], [0, 1.24]]]], B),
    P.box(1.2, 0.14, 5.7, { y: 0.68, z: -0.15, ...S }),                                                    // the chassis frame
    // the front wheels, axle and springs, the mudguards
    ...pair((s) => gunWheel(s * 0.86, 0.45, 0.24, { kind: 'dish', tyre: 0.12, z: 2.0 })).flat(),
    rod([-0.86, 0.45, 2.0], [0.86, 0.45, 2.0], 0.06), ...pair((s) => P.box(0.12, 0.2, 0.9, { x: s * 0.5, y: 0.6, z: 2.0, ...S })),
    ...pair((s) => [P.box(0.52, 0.04, 1.1, { x: s * 0.8, y: 1.0, z: 2.0, ...B }), P.box(0.52, 0.04, 0.45, { x: s * 0.8, y: 0.9, z: 2.72, rx: 0.45, ...B }),
      P.box(0.52, 0.04, 0.4, { x: s * 0.8, y: 0.92, z: 1.3, rx: -0.5, ...B })]).flat(),
    // the track unit: the belt round the sprocket, four road wheels, the idler, a return roller; the bogies to the frame
    ...pair((s) => trackBelt(s * tx, belt, { width: 0.28, pitch: 0.14 })).flat(),
    ...pair((s) => [...sprocket(s * tx, 0.45, -0.3, 0.27, 0.2, 12, BODY), ...sprocket(s * tx, 0.4, -2.55, 0.22, 0.2, 0, BODY),
      ...[-2.05, -1.65, -1.15, -0.75].map((z) => P.cyl(0.2, 0.2, 0.18, { x: s * tx, y: wy, z, rz: PI / 2, ...B }, 14)),
      ...[-2.05, -1.65, -1.15, -0.75].map((z) => P.cyl(0.05, 0.05, 0.12, { x: s * 0.66, y: wy, z, rz: PI / 2, ...S }, 8)),
      ...[-1.85, -0.95].map((z) => P.box(0.12, 0.36, 0.55, { x: s * 0.6, y: 0.42, z, ...B })),
      P.cyl(0.055, 0.055, 0.2, { x: s * tx, y: 0.66, z: -1.4, rz: PI / 2, ...S }, 8), P.box(0.16, 0.06, 0.06, { x: s * 0.7, y: 0.66, z: -1.4, ...S }),
      P.cyl(0.08, 0.08, 0.3, { x: s * 0.66, y: 0.45, z: -0.3, rz: PI / 2, ...S }, 8), P.cyl(0.07, 0.07, 0.3, { x: s * 0.66, y: 0.4, z: -2.55, rz: PI / 2, ...S }, 8),
      P.box(0.4, 0.04, 2.6, { x: s * 0.86, y: 0.88, z: -1.45, ...B })]).flat(),                            // the track guards
    // the cab's front: the vision flaps, the radiator louvres, lights, the doors and vision ports on the sides
    ...pair((s) => P.box(0.36, 0.1, 0.04, { x: s * 0.42, y: 1.9, z: 0.6, rx: -0.5, ...D })),
    ...[0.95, 1.03, 1.11, 1.19].map((y) => P.box(0.7, 0.025, 0.02, { y, z: 2.96, ...D })),
    ...pair((s) => headlight(s * 0.75, 1.11, 2.4, false)).flat(), P.box(0.1, 0.07, 0.1, { x: -0.25, y: 1.36, z: 2.6, ...S }),
    ...pair((s) => [P.box(0.03, 0.75, 0.7, { x: s * 1.08, y: 1.45, z: 0.0, ...D }), P.box(0.03, 0.05, 0.18, { x: s * 1.065, y: 1.65, z: -1.2, color: HOLE }),
      P.box(0.03, 0.05, 0.18, { x: s * 1.065, y: 1.65, z: -2.2, color: HOLE })]).flat(),
    ...pair((s) => P.box(0.08, 0.1, 0.16, { x: s * 0.35, y: 0.9, z: 3.0, ...S })),
    // the back: the doors, jerrycans; tools on the roof edge; the MG 34 on the cab's roof
    P.box(0.8, 0.9, 0.04, { y: 1.35, z: tail - 0.01, ...D }), ...jerrycan(-0.6, roof, -0.3), ...tools(-0.9, roof, -0.6, ['shovel', 'axe']),
    P.cyl(0.2, 0.22, 0.1, { x: 0.45, y: roof + 0.05, z: 0.0, ...D }, 12), rod([0.45, roof + 0.1, 0], [0.45, roof + 0.35, 0], 0.03),
    P.box(0.08, 0.1, 0.4, { x: 0.45, y: roof + 0.4, z: 0.05, ...S }), P.cyl(0.02, 0.02, 0.55, { x: 0.45, y: roof + 0.42, z: 0.5, rx: PI / 2, ...S }, 6),
    ...aerial(-0.9, roof, -2.6, 0.8),
  ];
  const tt = roof, at = [0, tt, -1.75], py = roof + 0.48, pz = -1.95, e = 0.42, piv = [0, py, pz];
  const upper = [
    P.cyl(0.62, 0.62, 0.08, { y: tt + 0.04, z: -1.75, ...D }, 18),                                         // the traversing ring
    P.box(1.2, 0.08, 0.7, { y: tt + 0.12, z: -1.75, ...B }),
    ...pair((s) => prism([[-2.1, tt + 0.16], [-1.4, tt + 0.16], [pz + 0.1, py + 0.06], [pz - 0.1, py + 0.06]], s * 0.56, 0.05)),
  ];
  const xs = [-0.4, -0.2, 0, 0.2, 0.4], ys = [0.095, -0.095];
  const gun = [
    rod([-0.6, py, pz], [0.6, py, pz], 0.035, S, 10),
    ...xs.flatMap((x) => ys.flatMap((y) => [tube(1.55, 0.09, 0.09, pz - 0.35, py + y, x, B, 12), bore(0.075, pz + 1.205, py + y, x)])),
    ...[-0.15, 0.95].map((z) => P.box(1.06, 0.44, 0.08, { y: py, z: pz + z, ...B })),                     // the frames round the tubes
    P.box(0.04, 0.3, 0.6, { x: -0.54, y: py - 0.1, z: pz + 0.1, ...S }),
  ];
  return mount({ hull, upper, gun, at, pivot: piv, e, muzzle: 1.2, recoil: 0.02 });
})();

/** Wurfrahmen 40: the approved Sd.Kfz. 251 with three launching frames a side, each a wooden crate holding a 28 cm
 * rocket (the bulbous warhead out in front), tilted up, on tubular brackets to the hull's side. */
const HT251 = { color: 0x9a8a5a, dark: 0x7a6c44, length: 5.8, width: 2.1, wheelZ: 1.9, trackZ: -1.1, trackLen: 3.0, faceted: true, mg: 'shield' };
function rocketFrame(s, zc) {
  const a = 0.62, ca = Math.cos(a), sa = Math.sin(a), cx = s * 1.34, cy = 1.62;
  const P3 = (u, v, w = 0) => [cx + w, cy + v * ca + u * sa, zc + u * ca - v * sa];                     // u along the crate, v across it (up)
  const o = (g) => { g.rotateX(-a); g.translate(cx, cy, zc); return g; };
  const L = 0.95, hw = 0.17;
  const out = [
    ...[-1, 1].flatMap((i) => [-1, 1].map((j) => o(P.box(0.045, 0.045, L, { x: i * hw, y: j * hw, color: WOOD })))),  // the crate's corner rails
    ...[-0.42, 0, 0.42].flatMap((u) => [o(P.box(hw * 2 + 0.04, 0.04, 0.05, { y: hw, z: u, color: WOOD })), o(P.box(hw * 2 + 0.04, 0.04, 0.05, { y: -hw, z: u, color: WOOD })),
      o(P.box(0.04, hw * 2 + 0.04, 0.05, { x: hw, z: u, color: WOOD })), o(P.box(0.04, hw * 2 + 0.04, 0.05, { x: -hw, z: u, color: WOOD }))]),
    o(P.cyl(0.079, 0.079, 0.9, { z: -0.04, rx: PI / 2, color: 0x55584a }, 12)),                         // the motor
    ...[-0.42, 0, 0.42].map((u) => o(P.box(0.03, hw - 0.075, 0.03, { y: -(hw + 0.075) / 2, z: u, color: WOOD }))),
    o(P.cyl(0.14, 0.079, 0.14, { z: 0.48, rx: PI / 2, color: 0x55584a }, 14)),                          // the 28 cm warhead: its waist…
    o(P.sphere(0.14, { z: 0.62, sz: 1.25, color: 0x55584a }, 14, 10)),                                  // …its round head
    o(P.cyl(0.03, 0.03, 0.06, { z: 0.8, rx: PI / 2, color: STEEL }, 8)),                                 // the fuze
  ];
  // the bracket: two tubes from the hull's side up to the crate's underside, a cross tube along the side
  const hullX = s * 1.03;
  for (const u of [-0.32, 0.32]) out.push(rod([hullX, 1.22, P3(u, -hw)[2]], P3(u, -hw - 0.02, -s * hw * 0.5), 0.025));
  out.push(rod([hullX + s * 0.02, 1.22, P3(-0.32, -hw)[2]], [hullX + s * 0.02, 1.22, P3(0.32, -hw)[2]], 0.025));
  return out;
}
export const buildSowAxWurfrahmen = (mats) => rig(once('ax_wurfrahmen', () => {
  const g = halfTrack(HT251);
  return { ...g, hull: merge([g.hull, ...pair((s) => [-2.05, -1.2, -0.35].flatMap((z) => rocketFrame(s, z))).flat(),
    ...pair((s) => P.box(0.06, 0.13, 0.08, { x: s * 0.35, y: 0.78, z: 2.9, color: STEEL }))]) };        // the tow hooks' brackets up to the nose
}), mats, { turretAt: [0, 1.75, 0.6], gunAt: [0, 0.15, 0.1], muzzle: 0.7, recoil: 0.02 });
