// State of War: 1942's Pan-Asian (Imperial Japanese) railway guns and guided glide bombs: the Type 90 24 cm railway
// gun and the invented Type 3 28 cm and Type 5 41 cm (each on its carriage and bogies, standing on a short piece of
// track); the I-Go-1-B, the I-Go-1-A and the Ke-Go heat-seeking bomb (the weapon alone, in flight). Metres, z forward
// (muzzle / nose toward +z), y up, the ground at y = 0. Each model is scaled at the end to its catalog length.
// Then the atomic bombs (planned, invented): the Ni-Go bomb (box tail), the F-Go bomb (fat, ring tail), the Ni-Go II (swept fins).
// No national markings.
import * as THREE from 'three';
import { P, part, merge, pair, grime } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';
import { body, surface, fin } from './airKit.js';
import * as NB from './sow42Bomb.js';

const BODY = 0x6a6a4a;
const STEEL = 0x2b2d28;
const DARK = 0x3a3c30;
const WOOD = 0x6a5a40;
const GLASS = 0x1b2126;
const PI = Math.PI;
const C = { camo: 1 };
const B = (o = {}) => ({ color: BODY, ...C, ...o });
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
/** A round bar from a to b (r at a, r2 at b). */
const rod = (a, b, r, color = STEEL, n = 8, r2 = r) => orient(new THREE.CylinderGeometry(r2, r, dist(a, b), n).rotateX(PI / 2), a, b, color);
/** Parts built along z, pitched up by e and moved to `at`. */
const aim = (parts, e, at) => M(parts).rotateX(-e).translate(...at);
/** The parts merged, centred on z and scaled uniformly to `len` long along z, then lifted by y. */
const fit = (parts, len, y = 0) => {
  const g = M(parts); g.computeBoundingBox();
  const b = g.boundingBox, k = len / (b.max.z - b.min.z);
  return g.translate(0, 0, -(b.max.z + b.min.z) / 2).scale(k, k, k).translate(0, y, 0);
};
const cache = {};
const statics = (key, make, clean = 1, dirty = 0.15) => (mats) => {
  const root = new THREE.Group();
  meshAdder(root)(cache[key] ??= grime(make(), clean, dirty, 0.8), mats.body);
  return { root };
};

// ================================================================ railway guns

const YR = 0.32;                 // the rail top
const RX = 0.7525;               // the rails' centre lines (standard gauge)
const WR = 0.45;                 // the wheel radius
const YB = YR + WR + 0.45;       // a bogie's top

/** The track: two rails on timber sleepers, `len` long. */
const track = (len) => {
  const n = Math.round(len / 0.65) + 1;
  return [
    ...pair((s) => P.box(0.07, 0.16, len, { x: s * RX, y: 0.24, color: STEEL })),
    ...pair((s) => P.box(0.15, 0.03, len, { x: s * RX, y: 0.175, color: STEEL })),                    // the rail foot
    ...Array.from({ length: n }, (_, k) => P.box(2.6, 0.16, 0.24, { y: 0.08, z: -len / 2 + 0.15 + (k * (len - 0.3)) / (n - 1), color: WOOD, surf: 'deck' })),
  ];
};
/** A bogie of n axles at z: the wheels on the rails, the axles, the side frames with their axle boxes and springs, the bolster. */
const bogie = (z, n, p = 1.5) => {
  const yw = YR + WR, len = (n - 1) * p + 2 * WR + 0.3;
  const zs = Array.from({ length: n }, (_, k) => z + (k - (n - 1) / 2) * p);
  return [
    ...zs.flatMap((q) => [P.cyl(0.08, 0.08, 2.0, { y: yw, z: q, rz: PI / 2, color: STEEL }, 8),
      ...pair((s) => [P.cyl(WR, WR, 0.13, { x: s * RX, y: yw, z: q, rz: PI / 2, color: STEEL }, 16),
        P.cyl(WR + 0.04, WR + 0.04, 0.03, { x: s * (RX - 0.07), y: yw, z: q, rz: PI / 2, color: STEEL }, 16),     // the flange
        P.cyl(WR * 0.35, WR * 0.35, 0.16, { x: s * RX, y: yw, z: q, rz: PI / 2, color: DARK }, 8),
        P.box(0.22, 0.3, 0.4, { x: s * 0.98, y: yw, z: q, color: STEEL }),                                       // the axle box
        P.cyl(0.08, 0.08, 0.28, { x: s * 0.98, y: yw + 0.3, z: q, color: DARK }, 8)]).flat()]),                  // its spring
    ...pair((s) => P.box(0.14, 0.4, len, { x: s * 1.02, y: yw + 0.1, z, ...B() })),
    P.box(2.2, 0.3, len * 0.75, { y: YB - 0.15, z, ...B() }),
  ];
};
/** A span bolster at z carrying two bogies of n axles, its top at YB + 0.55. */
const spanPair = (z, n, gap) => [bogie(z - gap / 2, n), bogie(z + gap / 2, n), P.box(2.3, 0.55, gap + 1.2, { y: YB + 0.275, z, ...B() }),
  P.cyl(0.6, 0.6, 0.12, { y: YB + 0.06, z: z - gap / 2, color: STEEL }, 12), P.cyl(0.6, 0.6, 0.12, { y: YB + 0.06, z: z + gap / 2, color: STEEL }, 12)];
/** A carriage end at z (s = +1 front, -1 rear), the girder's bottom at y0: the headstock, the buffers, the coupler. */
const headstock = (z, s, y0) => [
  P.box(2.7, 0.6, 0.25, { y: y0 + 0.3, z: z - s * 0.12, ...B() }),
  ...pair((x) => [P.cyl(0.13, 0.13, 0.45, { x: x * 0.85, y: y0 + 0.3, z: z + s * 0.22, rx: PI / 2, color: STEEL }, 10),
    P.cyl(0.24, 0.24, 0.05, { x: x * 0.85, y: y0 + 0.3, z: z + s * 0.45, rx: PI / 2, color: STEEL }, 12)]),
  P.box(0.16, 0.16, 0.5, { y: y0 + 0.25, z: z + s * 0.25, color: STEEL }),
];
/**
 * The gun in its cradle, built along +z about the trunnion, pitched up by e, at `at`: the breech `rear` behind the
 * trunnion, the barrel `fwd` ahead of it tapering from r to r2, the cradle sleeve, the recoil cylinders (n above, n2 below).
 */
const gun = ({ rear, fwd, r, r2, e, at, n = 2, n2 = 0, band = true }) => aim([
  P.cyl(r * 1.55, r * 1.55, rear, B({ z: -rear / 2, rx: PI / 2 }), 14),                                  // the breech ring
  P.box(r * 2.2, r * 2.2, 0.35, B({ z: -rear - 0.1 })),                                                  // the breech block
  P.cyl(r * 0.5, r * 0.5, 0.25, { z: -rear - 0.3, rx: PI / 2, color: STEEL }, 8),
  P.cyl(r * 1.75, r * 1.75, 3.2, B({ z: 0.9, rx: PI / 2 }), 16),                                         // the cradle sleeve
  rod([0, 0, 0], [0, 0, fwd], r * 1.3, BODY, 16, r2),                                                    // the barrel
  rod([0, 0, 0.2], [0, 0, fwd * 0.35], r * 1.42, BODY, 16, r * 1.3),                                     // the jacket's step
  ...(band ? [P.cyl(r2 * 1.3, r2 * 1.3, 0.5, B({ z: fwd - 0.25, rx: PI / 2 }), 16)] : []),               // the muzzle swell
  P.cyl(r2 * 0.7, r2 * 0.7, 0.02, { z: fwd + 0.005, rx: PI / 2, color: 0x141414 }, 12),
  ...Array.from({ length: n }, (_, k) => { const x = n === 1 ? 0 : (k - (n - 1) / 2) * r * 2.1;
    return P.cyl(r * 0.42, r * 0.42, 3.6, { x, y: r * 2.0, z: 0.7, rx: PI / 2, color: STEEL }, 10); }),
  ...Array.from({ length: n2 }, (_, k) => { const x = n2 === 1 ? 0 : (k - (n2 - 1) / 2) * r * 2.1;
    return P.cyl(r * 0.42, r * 0.42, 3.6, { x, y: -r * 2.0, z: 0.7, rx: PI / 2, color: STEEL }, 10); }),
  P.box(r * 2.4, r * 1.2, 2.2, B({ y: r * 1.4, z: 0.7 })),                                               // the cylinders' saddle
], e, at);
/** The trunnion cheeks: two plates on the deck at yT holding the trunnion at (ty, tz), w apart, d long. */
const cheeks = (yT, ty, tz, w, d, h = 0.7) => [
  ...pair((s) => P.box(0.4, ty - yT + h, d, B({ x: s * (w / 2 + 0.2), y: (yT + ty + h) / 2, z: tz - d * 0.15 }))),
  P.cyl(0.22, 0.22, w + 1.0, { y: ty, z: tz, rz: PI / 2, color: STEEL }, 12),
  ...pair((s) => P.cyl(0.35, 0.35, 0.1, { x: s * (w / 2 + 0.45), y: ty, z: tz, rz: PI / 2, color: STEEL }, 12)),
  ...pair((s) => P.box(0.5, 0.5, 0.25, { x: s * (w / 2 + 0.45), y: ty - 0.9, z: tz - 1.2, color: STEEL })),   // the elevating gear
  ...pair((s) => P.cyl(0.4, 0.4, 0.12, { x: s * (w / 2 + 0.47), y: ty - 0.9, z: tz - 1.2, rz: PI / 2, color: DARK }, 14)),
];
/** Railings round a deck at yT: posts every 1.2 m along both sides from z0 to z1 at half-width x, two rails. */
const railing = (yT, x, z0, z1) => {
  const n = Math.max(2, Math.round((z1 - z0) / 1.2) + 1);
  return pair((s) => [
    ...Array.from({ length: n }, (_, k) => P.cyl(0.025, 0.025, 1.0, { x: s * x, y: yT + 0.5, z: z0 + (k * (z1 - z0)) / (n - 1), color: STEEL }, 6)),
    P.box(0.04, 0.04, z1 - z0, { x: s * x, y: yT + 0.98, z: (z0 + z1) / 2, color: STEEL }), P.box(0.04, 0.04, z1 - z0, { x: s * x, y: yT + 0.55, z: (z0 + z1) / 2, color: STEEL })]);
};
/** An outrigger at (x side s, z): a beam from the girder's side down to a jack and its pad on the ground beside the track. */
const outrigger = (s, z, yA, xA) => [beam([s * xA, yA, z], [s * 2.1, 0.6, z], 0.3, 0.3, BODY), P.cyl(0.12, 0.12, 0.6, { x: s * 2.1, y: 0.35, z, color: STEEL }, 10),
  P.box(0.6, 0.08, 0.6, { x: s * 2.1, y: 0.04, z, color: STEEL })];

// ---------------------------------------------------------------- Type 90 24 cm: the long box girder on two four-axle bogies, the open mount, outriggers

export const buildSlRailgun90 = statics('sl3-rg90', () => {
  const L = 25.0, Lc = L - 1.0, y0 = YB + 0.15, H = 1.1, yT = y0 + H, e = 0.6;
  const rear = 2.2, fwd = 11.0, r = 0.3, r2 = 0.2;
  const ty = yT + rear * Math.sin(e) + r * 1.6 + 0.4, tz = Lc / 2 - fwd * Math.cos(e) - 0.6;
  return fit([
    track(Lc - 1.5),
    bogie(-Lc / 2 + 3.4, 4), bogie(Lc / 2 - 3.4, 4),
    ...[-Lc / 2 + 3.4, Lc / 2 - 3.4].map((z) => P.cyl(0.55, 0.55, 0.2, { y: YB + 0.05, z, color: STEEL }, 12)),     // the centre pivots
    P.box(2.5, H, Lc, B({ y: y0 + H / 2 })),                                                                        // the box girder
    P.box(3.0, 0.06, Lc - 0.6, B({ y: yT + 0.03 })),                                                                // the deck plating
    ...pair((s) => Array.from({ length: 9 }, (_, k) => P.box(0.06, H - 0.1, 0.12, B({ x: s * 1.26, y: y0 + H / 2, z: -Lc / 2 + 1.5 + k * ((Lc - 3) / 8) })))).flat(), // the girder's stiffeners
    headstock(Lc / 2, 1, y0), headstock(-Lc / 2, -1, y0),
    // the mount: the turntable ring, the cheeks, the gun
    P.cyl(1.6, 1.7, 0.3, B({ y: yT + 0.15, z: tz - 0.4 }), 20),
    cheeks(yT + 0.3, ty, tz, r * 3.5, 3.4),
    gun({ rear, fwd, r, r2, e, at: [0, ty, tz], n: 2 }),
    // the crew platform behind the gun, its railings, the shell trolley rail and the little jib crane
    P.box(3.0, 0.08, 5.0, B({ y: yT + 0.6, z: -Lc / 2 + 4.0 })),
    ...pair((s) => [-Lc / 2 + 2.0, -Lc / 2 + 6.0].map((z) => P.box(0.12, 0.6, 0.12, { x: s * 1.2, y: yT + 0.3, z, color: STEEL }))),
    railing(yT + 0.64, 1.45, -Lc / 2 + 1.6, -Lc / 2 + 6.4),
    P.box(0.12, 0.08, 6.0, { y: yT + 0.7, z: -Lc / 2 + 4.5, color: STEEL }),
    P.cyl(0.12, 0.14, 2.6, { x: 1.0, y: yT + 0.64 + 1.3, z: -Lc / 2 + 6.0, color: STEEL }, 8),
    beam([1.0, yT + 3.1, -Lc / 2 + 6.0], [0.2, yT + 2.9, -Lc / 2 + 8.0], 0.12, 0.16, STEEL),
    rod([0.2, yT + 2.9, -Lc / 2 + 8.0], [0.2, yT + 1.6, -Lc / 2 + 8.0], 0.015, STEEL, 4),
    P.box(0.25, 0.2, 0.25, { x: 0.2, y: yT + 1.5, z: -Lc / 2 + 8.0, color: STEEL }),
    // the outriggers
    ...pair((s) => [-2.5, 2.5].map((dz) => outrigger(s, tz + dz, y0 + 0.4, 1.25))),
  ], L);
}, 3.0, 0.2);

// ---------------------------------------------------------------- Type 3 28 cm (planned): the fish-belly girder on two five-axle bogies, the armoured gunhouse

export const buildSlRailgun3 = statics('sl3-rg3', () => {
  const L = 30.0, Lc = L - 1.0, y0 = YB + 0.15, H = 1.3, yT = y0 + H, e = 0.45;
  const rear = 2.6, fwd = 12.5, r = 0.36, r2 = 0.24;
  const ty = yT + 2.0, tz = Lc / 2 - fwd * Math.cos(e) - 0.6, bz = Lc / 2 - 4.0;
  const gz0 = tz - 4.6, gz1 = tz + 1.6, gh = 3.0;                // the gunhouse from gz0 to gz1, gh tall
  return fit([
    track(Lc - 1.5),
    bogie(-bz, 5), bogie(bz, 5),
    ...[-bz, bz].map((z) => P.cyl(0.55, 0.55, 0.2, { y: YB + 0.05, z, color: STEEL }, 12)),
    P.box(2.6, H, Lc, B({ y: y0 + H / 2 })),
    // the fish belly between the bogies, its sloped ends
    P.box(2.3, 0.75, 2 * bz - 9.0, B({ y: y0 - 0.37 })),
    ...pair((s) => beam([0, y0 - 0.4, s * (bz - 4.5)], [0, y0 - 0.1, s * (bz - 3.2)], 2.3, 0.5, BODY)),
    ...pair((s) => P.box(0.08, 0.06, 2 * bz - 9.0, { x: s * 1.16, y: y0 - 0.72, color: STEEL })),
    P.box(3.1, 0.06, Lc - 0.6, B({ y: yT + 0.03 })),
    headstock(Lc / 2, 1, y0), headstock(-Lc / 2, -1, y0),
    // the gunhouse: sloped front, flat roof, side doors, the rangefinder hood on the roof, the slot for the barrel
    cheeks(yT, ty, tz, r * 3.6, 3.0),
    gun({ rear, fwd, r, r2, e, at: [0, ty, tz], n: 1, n2: 1, band: false }),
    P.box(3.4, gh, gz1 - gz0 - 1.0, B({ y: yT + gh / 2, z: (gz0 + gz1) / 2 - 0.5 })),
    beam([0, yT + 0.1, gz1], [0, yT + gh - 0.15, gz1 - 1.0], 3.4, 0.25, BODY),                                    // the sloped front plate
    ...pair((s) => P.box(0.2, gh - 0.2, 1.0, B({ x: s * 1.6, y: yT + gh / 2 - 0.1, z: gz1 - 0.7 }))),
    ...pair((s) => P.box(0.06, 1.7, 0.8, { x: s * 1.72, y: yT + 1.0, z: gz0 + 1.2, color: DARK })),
    ...pair((s) => P.box(1.1, 0.4, 0.5, B({ x: s * 1.35, y: yT + gh + 0.2, z: gz0 + 1.2 }))),
    P.box(3.6, 0.3, 0.3, B({ y: yT + gh + 0.35, z: gz0 + 1.2 })),                                                   // the rangefinder arms
    ...pair((s) => P.cyl(0.18, 0.18, 0.08, { x: s * 1.8, y: yT + gh + 0.35, z: gz0 + 1.2, rz: PI / 2, color: GLASS }, 10)),
    P.cyl(0.3, 0.3, 0.4, B({ x: -0.8, y: yT + gh + 0.1, z: gz0 + 3.0 }), 10), P.cyl(0.34, 0.34, 0.08, { x: -0.8, y: yT + gh + 0.32, z: gz0 + 3.0, color: STEEL }, 10), // a ventilator
    // the ammunition house behind it, the walkway railings
    P.box(2.8, 2.2, 5.0, B({ y: yT + 1.1, z: -Lc / 2 + 3.4 })),
    beam([0, yT + 2.2, -Lc / 2 + 0.9], [0, yT + 2.2, -Lc / 2 + 5.9], 3.0, 0.15, BODY),
    ...pair((s) => P.box(0.06, 1.7, 0.8, { x: s * 1.42, y: yT + 0.9, z: -Lc / 2 + 4.6, color: DARK })),
    railing(yT + 0.06, 1.5, -Lc / 2 + 6.2, gz0 - 0.2),
    P.box(0.14, 0.1, gz0 - (-Lc / 2 + 5.9), { y: yT + 0.6, z: (gz0 - Lc / 2 + 5.9) / 2, color: STEEL }),          // the shell trolley rail
    ...[-Lc / 2 + 7.0, gz0 - 1.0].map((z) => P.box(0.14, 0.55, 0.14, { y: yT + 0.3, z, color: STEEL })),
    ...pair((s) => [tz - 3.0, tz + 3.0].map((z) => outrigger(s, z, y0 + 0.5, 1.3))),
  ], L);
}, 3.2, 0.2);

// ---------------------------------------------------------------- Type 5 41 cm (planned): the deep well girder on two span bolsters (four four-axle bogies), the shielded barbette mount, the shell crane

export const buildSlRailgun5 = statics('sl3-rg5', () => {
  const L = 40.0, Lc = L - 1.0, y0 = YB + 0.7, H = 1.9, yT = y0 + H, e = 0.5;
  const rear = 3.4, fwd = 16.0, r = 0.55, r2 = 0.36;
  const ty = yT + rear * Math.sin(e) + r * 1.6 - 1.0, tz = Lc / 2 - fwd * Math.cos(e) - 0.6, sz = Lc / 2 - 5.8;
  return fit([
    track(Lc - 1.5),
    spanPair(-sz, 4, 5.2), spanPair(sz, 4, 5.2),
    ...[-sz, sz].map((z) => P.cyl(0.8, 0.8, 0.2, { y: YB + 0.6, z, color: STEEL }, 14)),
    // the well girder: two deep side girders, the floor of the well dropped between the span bolsters, the end decks
    ...pair((s) => P.box(0.5, H, Lc, B({ x: s * 1.35, y: y0 + H / 2 }))),
    ...pair((s) => P.box(0.7, 0.1, Lc, B({ x: s * 1.45, y: yT + 0.05 }))),
    ...pair((s) => P.box(0.4, 0.9, 2 * sz - 11.0, B({ x: s * 1.35, y: y0 - 0.45 }))),                                  // the girders' deep middle
    ...pair((s) => pair((t) => beam([s * 1.35, y0 - 0.5, t * (sz - 5.5)], [s * 1.35, y0 - 0.05, t * (sz - 4.2)], 0.4, 0.5, BODY)).flat()).flat(),
    P.box(2.3, 0.3, 2 * sz - 9.0, B({ y: y0 - 0.25 })),                                                               // the well floor
    P.box(2.3, H, Lc / 2 - tz - 3.5, B({ y: y0 + H / 2, z: (Lc / 2 + tz + 3.5) / 2 })),                              // the solid ends
    P.box(2.3, H, Lc / 2 + tz - 5.5, B({ y: y0 + H / 2, z: (-Lc / 2 + tz - 5.5) / 2 })),
    ...pair((s) => Array.from({ length: 12 }, (_, k) => P.box(0.08, H - 0.2, 0.16, B({ x: s * 1.62, y: y0 + H / 2, z: -Lc / 2 + 1.5 + k * ((Lc - 3) / 11) })))).flat(),
    headstock(Lc / 2, 1, y0), headstock(-Lc / 2, -1, y0),
    // the mount: the cradle sits low in the well, the curved front shield, the gun with recoil cylinders above and below
    cheeks(y0 - 0.1, ty, tz, r * 3.7, 4.4, 0.9),
    gun({ rear, fwd, r, r2, e, at: [0, ty, tz], n: 2, n2: 2 }),
    beam([0, yT - 0.2, tz + 1.8], [0, ty + 2.2, tz + 0.6], 4.2, 0.25, BODY),                                          // the shield's sloped face
    ...pair((s) => beam([s * 2.0, yT - 0.2, tz + 1.6], [s * 2.0, ty + 2.0, tz - 2.6], 0.2, 0.25, BODY)),              // its sides
    ...pair((s) => P.box(0.2, ty + 2.0 - yT, 3.6, B({ x: s * 2.0, y: (ty + 2.0 + yT) / 2 - 0.2, z: tz - 0.6 }))),
    // the walkways outside the girders, railings, the shell crane and the shell hoist trolley behind the breech
    ...pair((s) => P.box(0.8, 0.06, Lc - 2.0, { x: s * 2.1, y: yT - 0.3, color: STEEL })),
    ...pair((s) => Array.from({ length: 10 }, (_, k) => beam([s * 1.6, y0 + 0.3, -Lc / 2 + 1.5 + k * ((Lc - 3) / 9)], [s * 2.4, yT - 0.32, -Lc / 2 + 1.5 + k * ((Lc - 3) / 9)], 0.08, 0.08, STEEL))).flat(),
    railing(yT - 0.27, 2.45, -Lc / 2 + 1.5, Lc / 2 - 1.5),
    P.cyl(0.35, 0.4, 4.0, { x: 0.0, y: yT + 2.0, z: -Lc / 2 + 4.0, color: STEEL }, 10),
    P.box(1.0, 0.5, 1.0, B({ y: yT + 0.25, z: -Lc / 2 + 4.0 })),
    beam([0, yT + 3.9, -Lc / 2 + 4.0], [0, yT + 3.3, -Lc / 2 + 9.5], 0.3, 0.45, BODY),
    beam([0, yT + 3.9, -Lc / 2 + 4.0], [0, yT + 3.3, -Lc / 2 + 2.2], 0.3, 0.4, BODY),
    P.box(0.9, 0.8, 0.9, B({ y: yT + 3.1, z: -Lc / 2 + 2.4 })),                                                       // the counterweight
    rod([0, yT + 3.3, -Lc / 2 + 9.3], [0, yT + 1.45, -Lc / 2 + 9.3], 0.02, STEEL, 4),
    P.cyl(0.3, 0.3, 1.2, { y: yT + 1.2, z: -Lc / 2 + 9.3, rx: PI / 2, color: 0x4a4a3a }, 12),                         // a shell on the hook
    P.box(1.6, 0.1, 6.0, { y: yT + 0.05, z: tz - 7.5, color: STEEL }),
    P.box(1.2, 0.5, 1.4, B({ y: yT + 0.35, z: tz - 6.5 })),
    ...pair((s) => [-Lc / 2 + 2.6, sz - 7.5, -sz + 7.5, Lc / 2 - 2.6].map((z) => outrigger(s, z, y0 + 0.6, 1.6))),
  ], L);
}, 3.4, 0.2);

// ================================================================ guided glide bombs (the axis at y = 2 m)

/** Four fins round a body of radius r at z (cruciform, turned by rot). */
const fins4 = (z, r, span, root, tip, sweep, rot = PI / 4) => [0, 1, 2, 3].map((k) =>
  fin([[0, z, root, 0.04], [span, z - sweep, tip, 0.025]], B()).translate(0, r - 0.03, 0).rotateZ(rot + (k * PI) / 2));

// ---------------------------------------------------------------- I-Go-1-A: the bigger Mitsubishi missile, the fat body, straight mid wing, twin end-plate fins, the rocket slung under the belly

export const buildSlIGo1A = statics('sl3-igo1a', () => fit([
  body([[2.9, 0, 0.1, 0.1], [2.75, 0, 0.28, 0.28], [2.35, 0, 0.4, 0.4], [-1.6, 0, 0.4, 0.4], [-2.5, 0.05, 0.26, 0.26], [-2.9, 0.08, 0.12, 0.12]], B()),
  P.cyl(0.41, 0.41, 0.05, { z: 1.0, rx: PI / 2, color: STEEL }, 16),                                     // the warhead joint
  P.cyl(0.05, 0.03, 0.14, { z: 2.95, rx: PI / 2, color: STEEL }, 8),                                     // the fuze
  ...pair((s) => surface([[s * 0.35, 0, 0.2, 0.62, 0.07], [s * 1.8, 0.04, 0.15, 0.48, 0.05]], B())),     // the wing, 3.6 m
  ...pair((s) => P.box(1.2, 0.03, 0.04, { x: s * 1.15, y: 0.06, z: -0.28, color: DARK })),               // the ailerons' hinge lines
  ...pair((s) => surface([[s * 0.2, 0.08, -2.45, 0.38, 0.045], [s * 0.95, 0.08, -2.55, 0.28, 0.035]], B())),
  ...pair((s) => fin([[-0.35, -2.55, 0.34, 0.035, s * 0.95], [0.5, -2.62, 0.24, 0.025, s * 0.95]], B())),
  P.box(0.06, 0.06, 0.4, { y: 0.42, z: 0.5, color: STEEL }), P.box(0.06, 0.06, 0.4, { y: 0.42, z: -0.6, color: STEEL }), // the suspension lugs
  // the rocket motor under the belly: the tank, the chamber, the nozzle, two pylons
  body([[0.4, -0.6, 0.06, 0.06], [0.15, -0.6, 0.17, 0.17], [-1.9, -0.6, 0.17, 0.17], [-2.1, -0.6, 0.12, 0.12]], B()),
  P.cyl(0.1, 0.13, 0.25, { y: -0.6, z: -2.2, rx: PI / 2, color: DARK }, 10),
  ...[-0.2, -1.5].map((z) => P.box(0.07, 0.3, 0.35, { y: -0.42, z, color: STEEL })),
], 5.8, 2.0), 3, 2);

// ---------------------------------------------------------------- I-Go-1-B: the smaller Kawasaki missile, the slim pointed body, tapered wing, a tall fin and the rocket in the tail

export const buildSlIGo1B = statics('sl3-igo1b', () => fit([
  body([[2.05, 0, 0.02, 0.02], [1.8, 0, 0.15, 0.15], [1.3, 0, 0.27, 0.27], [-1.1, 0, 0.28, 0.28], [-1.8, 0, 0.2, 0.2], [-2.0, 0, 0.16, 0.16]], B()),
  P.cyl(0.28, 0.28, 0.04, { z: 0.6, rx: PI / 2, color: STEEL }, 14),
  P.cyl(0.13, 0.11, 0.12, { z: -2.04, rx: PI / 2, color: STEEL }, 10), P.cyl(0.09, 0.09, 0.02, { z: -2.09, rx: PI / 2, color: 0x141414 }, 10), // the rocket nozzle
  P.box(0.24, 0.03, 0.02, { y: 0.29, z: 1.2, color: STEEL }),                                             // the arming vane
  ...pair((s) => surface([[s * 0.25, -0.05, -0.05, 0.5, 0.055], [s * 1.3, 0.0, -0.25, 0.26, 0.03]], B())),// the wing, 2.6 m
  ...pair((s) => surface([[s * 0.12, 0.02, -1.7, 0.28, 0.035], [s * 0.7, 0.04, -1.8, 0.16, 0.022]], B())),
  fin([[0.15, -1.62, 0.35, 0.035], [0.7, -1.82, 0.22, 0.025], [0.85, -1.88, 0.12, 0.015]], B()),           // the tall fin
  fin([[-0.15, -1.68, 0.25, 0.03], [-0.45, -1.8, 0.15, 0.02]], B()),                                      // the ventral fin
  P.box(0.05, 0.05, 0.3, { y: 0.29, z: 0.1, color: STEEL }),
], 4.1, 2.0), 3, 2);

// ---------------------------------------------------------------- Ke-Go: the heat-seeking bomb, the long body, the seeker in the nose, the ring wing on four struts, the cruciform tail

export const buildSlKeGo = statics('sl3-kego', () => fit([
  body([[2.5, 0, 0.05, 0.05], [2.42, 0, 0.2, 0.2], [2.2, 0, 0.27, 0.27], [-1.8, 0, 0.27, 0.27], [-2.3, 0, 0.2, 0.2], [-2.5, 0, 0.16, 0.16]], B(), 16),
  P.sphere(0.2, { z: 2.42, color: GLASS }, 12, 8),                                                        // the seeker's window
  P.cyl(0.275, 0.275, 0.05, { z: 1.4, rx: PI / 2, color: STEEL }, 16), P.cyl(0.275, 0.275, 0.05, { z: -0.6, rx: PI / 2, color: STEEL }, 16),
  part(new THREE.TorusGeometry(0.9, 0.05, 6, 36).scale(1, 1, 9), B({ z: 0.15 })),                         // the ring wing
  ...[0, 1, 2, 3].map((k) => { const a = PI / 4 + (k * PI) / 2;
    return beam([Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.15], [Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.15], 0.6, 0.04, BODY); }), // its struts
  ...fins4(-1.95, 0.24, 0.55, 0.3, 0.16, 0.25, 0),                                                        // the cruciform tail
  ...[0, 1, 2, 3].map((k) => { const a = (k * PI) / 2;
    return P.box(0.32, 0.12, 0.03, { x: Math.cos(a) * 0.55, y: Math.sin(a) * 0.55, z: -2.22, rz: a, color: DARK }); }), // the spoilers on the fins' trailing edges
  P.box(0.05, 0.05, 0.35, { y: 0.29, z: 0.9, color: STEEL }),
], 5.0, 2.0), 3, 2);

// ================================================================ atomic bombs (planned, invented), in flight (sow42Bomb.js: the shared parts; the axis at y = 2 m)

// ---------------------------------------------------------------- Ni-Go bomb (planned): 3.0 m, a long Navy-style casing, the nose fuze and its arming vane, the box tail on a fin cross

const NIGO = [[1.5, 0.05], [1.44, 0.18], [1.3, 0.34], [1.05, 0.46], [0.75, 0.5], [-0.4, 0.5], [-0.7, 0.44], [-1.05, 0.25], [-1.25, 0.16], [-1.32, 0.14]];
export const buildSlNiGo = statics('sl3-nigo', () => fit([
  NB.casing(NIGO, B()),
  NB.fuze(0, 0, 1.47, 0.1, 0.045), NB.vane(1.58, 0.22),
  NB.band(NIGO, 0.75, 0.05), NB.band(NIGO, -0.4, 0.05),
  NB.lug(NIGO, 0.45), NB.lug(NIGO, -0.15),
  NB.pocket(NIGO, PI, 0.15, 0.06),
  NB.boxTail(0.38, 0.42, -1.29, B()), NB.cross(0.38, 0.42, -1.29, B()),
  P.cyl(0.13, 0.1, 0.06, { z: -1.33, rx: PI / 2, color: STEEL }, 12),
], 3.0, 2.0), 3, 2);

// ---------------------------------------------------------------- F-Go bomb (planned): 3.2 m, the fat round casing, two nose fuzes on the nose plate, the bolted equator, the ring tail on diagonal fins

const FGO = [[1.6, 0.22], [1.55, 0.4], [1.4, 0.58], [1.15, 0.68], [0.8, 0.72], [0.4, 0.72], [0.0, 0.65], [-0.4, 0.48], [-0.8, 0.3], [-1.1, 0.19], [-1.2, 0.17]];
export const buildSlFGo = statics('sl3-fgo', () => fit([
  NB.casing(FGO, B()),
  P.cyl(0.23, 0.23, 0.04, { z: 1.61, rx: PI / 2, color: STEEL }, 20),
  ...pair((s) => NB.fuze(s * 0.11, 0, 1.58, 0.13, 0.045)),
  NB.flange(FGO, 0.6, 20),
  NB.lug(FGO, 0.8), NB.lug(FGO, 0.2),
  NB.ring(0.58, 0.5, -1.35, B(), 0.035), NB.cross(0.58, 0.5, -1.35, B(), PI / 4),
  P.cyl(0.17, 0.13, 0.06, { z: -1.22, rx: PI / 2, color: STEEL }, 14),
], 3.2, 2.0), 3, 2);

// ---------------------------------------------------------------- Ni-Go II (planned): 3.1 m, a streamlined teardrop, the vaned nose fuze, four big swept fins braced tip to tip

const NIGO2 = [[1.55, 0.04], [1.48, 0.16], [1.32, 0.34], [1.05, 0.5], [0.7, 0.6], [0.3, 0.6], [-0.1, 0.55], [-0.5, 0.42], [-0.9, 0.26], [-1.2, 0.16], [-1.3, 0.14]];
export const buildSlNiGo2 = statics('sl3-nigo2', () => {
  const z = -0.85, r = NB.rAt(NIGO2, z), span = 0.5, sw = 0.4, tip = (k) => NB.finTip(4, k, z, r, span, sw);
  return fit([
    NB.casing(NIGO2, B()),
    NB.fuze(0, 0, 1.52, 0.1, 0.035), NB.vane(1.63, 0.2),
    NB.band(NIGO2, 1.05, 0.04), NB.band(NIGO2, 0.3, 0.05),
    NB.lug(NIGO2, 0.6), NB.lug(NIGO2, 0.0),
    P.box(0.02, 0.22, 0.3, { x: 0.585, z: 0.45, color: DARK }),                                       // the hatch
    NB.fins(4, z, r, span, 0.3, 0.14, sw, B()),
    ...[0, 1, 2, 3].map((k) => NB.strut(tip(k), tip((k + 1) % 4), 0.015)),                            // the bracing wires
    P.cyl(0.13, 0.1, 0.06, { z: -1.31, rx: PI / 2, color: STEEL }, 12),
  ], 3.1, 2.0);
}, 3, 2);
