// State of War: 1942's German armour (iron_pact) at the pilot's detail level (sow42Tanks.js): each vehicle from its
// real dimensions and shapes (z forward, y up, the ground at y = 0, +x the vehicle's right), tracks laid as a belt
// round the real wheel layout, welded plate turrets and casemates (flat plates, no domes), cast mantlets with upright
// sides, Schürzen where they were carried, and the fittings that make each one read as itself. No markings.
import { P, merge, pair, grime } from '../units/geometry.js';
import { stationHull, roadWheelGeometry, sideProfile, meshAdder } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { flak43Top, rod, plate } from './sow42GunsAxis.js';
import {
  STEEL, DARK, GLASS, WOOD, C, trackBelt, sprocket, hatch, hatchSq, periscope, headlight, shackle, tools,
  spareLinks, grille, exhaust, mgBall, rail, roll, aerial, jerrycan, eyes,
} from './sow42Detail.js';

const PI = Math.PI;
const BODY = 0x6a6a4a;
const B = { color: BODY, ...C };
const LINK = 0x2a2a26;
const cache = {};
const once = (key, make) => (cache[key] ??= make());

// ---------------------------------------------------------------- the kit

/** A hull or superstructure from stations [z, [[x, y], …]] (the +x half, bottom centre to top centre). */
const hullOf = (stations) => stationHull(stations, B);
/** A box station: from y b to t, half width w, its top edge chamfered by ch. */
const sec = (z, b, t, w, ch = 0.03) => [z, [[0, b], [w, b], [w, t - ch], [w - ch, t], [0, t]]];
/** A station with the sides sloping in: half width w at y b, rw at y t. */
const slope = (z, b, t, w, rw) => [z, [[0, b], [w, b], [rw, t], [0, t]]];
/** A welded turret or casemate from its plan at several heights: [[y, [[x, z], …]], …], each the +x half from the
 * rear centre round to the front centre (same count): sloped sides, front and back plates come out as flat facets. */
const plates = (levels, o = B) => stationHull(levels, o, 'y');
/** A cast mantlet as the real ones are (the 'Saukopf'): upright sides, flat top and bottom, the corners cut, round
 * the gun's axis (y = 0); sections [[z, halfWidth, halfHeight], …] back to front. */
const bell = (sections) => stationHull(sections.map(([z, w, h]) => [z, [[0, -h], [w * 0.72, -h], [w, -h * 0.5], [w, h * 0.5], [w * 0.72, h], [0, h]]]), B);
/** Thin plates standing on a closed plan [[x, z], …] at y0, h high, each leaning in by `lean` (open compartments). */
function walls(poly, y0, h, lean = 0, t = 0.05, o = B) {
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  return poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const inward = (-dz / L) * (cx - mx) + (dx / L) * (cz - mz) > 0 ? 1 : -1;
    const g = P.box(L + t, h, t, o);
    g.translate(0, h / 2, 0); g.rotateX(inward * lean); g.rotateY(Math.atan2(-dz, dx)); g.translate(mx, y0, mz);
    return g;
  });
}

/**
 * Tracks and suspension, both sides: the belt round the rear idler (or sprocket), the road wheels, the front
 * sprocket and back over the return rollers (or sagging on the wheel tops), the sprocket's final drive and the
 * idler's crank out of the hull side (hw: the lower hull's half width), axles to every wheel.
 * zs: road wheels front to back; rows: interleaved wheels, the stations alternately out and in by `rows`.
 */
function running({ tx, zs, wr, wy = wr + 0.05, spr, idl, rollers = [], sag = !rollers.length, width, wheelW = 0.3, rows = 0, hw, teeth = 13, pitch = 0.16 }) {
  const wheels = pair((s) => zs.map((z, i) => ({ x: s * (tx + (rows ? (i % 2 ? -rows : rows) : 0)), y: wy, z }))).flat();
  const F = spr.z > idl.z ? spr : idl, R = F === spr ? idl : spr;
  const ring = (z) => ({ z, y: wy, r: wr + 0.03 });
  const top = [...rollers, ...(sag ? zs.map(ring) : [])].sort((a, b) => b.z - a.z);
  const belt = [R, ...zs.slice().sort((a, b) => a - b).map(ring), F, ...top];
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

/** A German gun tube along +z from z0: L long, radius r0 at the breech to r1 at the muzzle; brake 'double' (the
 * double-baffle muzzle brake), 'flash' (a small flash hider) or none. */
function kwk(L, r0, r1, brake = '', z0 = 0) {
  const e = z0 + L, r = r1;
  return [
    P.cyl(r1, r0, L, { z: z0 + L / 2, rx: PI / 2, ...B }, 14),
    ...(brake === 'double' ? [
      P.cyl(r * 1.45, r * 1.45, r * 6.2, { z: e + r * 3.0, rx: PI / 2, ...B }, 14),
      ...[1.4, 4.6].map((k) => P.cyl(r * 2.0, r * 2.0, r * 1.3, { z: e + r * k, rx: PI / 2, sx: 1.6, ...B }, 14)),
      P.cyl(r * 0.8, r * 0.8, 0.02, { z: e + r * 6.15, rx: PI / 2, color: 0x141812 }, 10),
    ] : brake === 'flash' ? [P.cyl(r * 1.5, r * 1.3, r * 5, { z: e + r * 2.5, rx: PI / 2, color: STEEL }, 10)] : []),
  ];
}
/** The commander's cupola on a roof at y: the drum, its vision blocks under their armoured brows, the hatch. */
const cupola = (x, y, z, r = 0.3, h = 0.24, n = 6) => [
  P.cyl(r, r + 0.03, h, { x, y: y + h / 2, z, ...B }, 18),
  ...Array.from({ length: n }, (_, k) => {
    const a = (k / n) * PI * 2 + 0.25, sx = Math.sin(a), cz = Math.cos(a);
    return [P.box(0.12, 0.07, 0.04, { x: x + sx * (r + 0.01), y: y + h * 0.58, z: z + cz * (r + 0.01), ry: a, color: GLASS }),
      P.box(0.16, 0.03, 0.08, { x: x + sx * (r + 0.03), y: y + h * 0.58 + 0.055, z: z + cz * (r + 0.03), ry: a, ...B })];
  }).flat(),
  P.cyl(r * 0.84, r * 0.86, 0.06, { x, y: y + h + 0.03, z, color: DARK }, 16),
  P.box(r * 0.7, 0.04, 0.08, { x, y: y + h + 0.075, z: z - r * 0.55, color: STEEL }),
];
/** The driver's visor (Fahrersehklappe) on a plate facing +z at z. */
const visor = (x, y, z, w = 0.42) => [P.box(w, 0.2, 0.07, { x, y, z: z + 0.035, ...B }), P.box(w * 0.55, 0.035, 0.02, { x, y: y + 0.01, z: z + 0.075, color: GLASS }),
  ...pair((s) => P.cyl(0.025, 0.025, 0.02, { x: x + s * 0.09, y: y + 0.06, z: z + 0.075, rx: PI / 2, color: GLASS }, 8)).flat()];
/** The bow MG34 in its ball mount (Kugelblende) on a plate leaning back by `a` from upright, facing +z. */
const kugel = (x, y, z, a = 0) => {
  const ny = Math.sin(a), nz = Math.cos(a);
  return [P.cyl(0.17, 0.19, 0.06, { x, y: y + ny * 0.03, z: z + nz * 0.03, rx: PI / 2 - a, ...B }, 16),
    P.sphere(0.1, { x, y: y + ny * 0.06, z: z + nz * 0.06, color: DARK }, 12, 8),
    P.cyl(0.026, 0.026, 0.34, { x, y: y + ny * 0.08, z: z + nz * 0.08 + 0.17, rx: PI / 2, color: STEEL }, 6)];
};
/** The Notek blackout light and a Bosch headlight on its stalk. */
const notek = (x, y, z) => [P.box(0.11, 0.07, 0.11, { x, y: y + 0.06, z, color: STEEL }), P.box(0.06, 0.02, 0.02, { x, y: y + 0.06, z: z + 0.06, color: GLASS }), P.box(0.03, 0.04, 0.03, { x, y: y + 0.02, z, color: STEEL })];
const bosch = (x, y, z) => [...headlight(x, y + 0.16, z, false), P.box(0.04, 0.1, 0.04, { x, y: y + 0.05, z, color: STEEL })];
/** A tow bracket with its hole on the nose (or the tail, s = -1). */
const towEye = (x, y, z, s = 1) => [P.box(0.07, 0.26, 0.26, { x, y, z: z + s * 0.13, ...B }), P.cyl(0.05, 0.05, 0.08, { x, y: y - 0.03, z: z + s * 0.17, rz: PI / 2, color: 0x141812 }, 8)];
/** A tow cable along z on a hull side at x, its eyes at the ends, held by brackets. */
const cable = (x, y, z, len) => [P.cyl(0.024, 0.024, len, { x, y, z, rx: PI / 2, color: STEEL }, 6),
  ...[-1, 1].map((s) => P.torus(0.065, 0.02, { x, y, z: z + s * (len / 2 + 0.05), ry: PI / 2, color: STEEL }, 8)),
  ...[-0.33, 0.33].map((k) => P.box(0.06, 0.08, 0.05, { x, y, z: z + k * len, color: STEEL }))];
/** The jack standing on a rear plate or deck, the fire extinguisher lying along z. */
const jack = (x, y, z) => [P.cyl(0.08, 0.09, 0.4, { x, y: y + 0.2, z, color: DARK }, 10), P.box(0.22, 0.04, 0.2, { x, y: y + 0.02, z, color: STEEL })];
const extinguisher = (x, y, z) => [P.cyl(0.06, 0.06, 0.45, { x, y: y + 0.06, z, rx: PI / 2, color: 0x5a2a20 }, 10), P.box(0.05, 0.06, 0.06, { x, y: y + 0.09, z: z + 0.25, color: STEEL })];
/** A round fan grille on a deck at y. */
const fan = (x, y, z, r) => [P.cyl(r, r, 0.05, { x, y: y + 0.025, z, color: STEEL }, 18),
  ...[-0.5, -0.17, 0.17, 0.5].map((k) => P.box(Math.sqrt(1 - k * k) * r * 1.9, 0.03, 0.04, { x, y: y + 0.06, z: z + k * r, color: DARK })),
  P.cyl(r * 0.2, r * 0.2, 0.06, { x, y: y + 0.06, z, color: DARK }, 10)];
/** Schürzen: n plates on a rail at x (yTop), z0…z1, h deep, hung off the hull side at xh by brackets. */
const schuerzen = (x, yTop, z0, z1, h, n, xh) => {
  const s = Math.sign(x), L = (z1 - z0) / n, out = [P.box(0.05, 0.05, z1 - z0, { x: x - s * 0.04, y: yTop, z: (z0 + z1) / 2, color: STEEL })];
  for (let i = 0; i < n; i++) out.push(P.box(0.03, h, L - 0.04, { x, y: yTop - h / 2 + 0.03, z: z0 + L * (i + 0.5), rz: s * 0.03, ...B }));
  for (let i = 0; i <= n; i += 2) out.push(P.box(Math.abs(x - xh), 0.05, 0.08, { x: (x + xh) / 2, y: yTop, z: z0 + L * i + (i === n ? -0.06 : 0.06), color: STEEL }));
  return out;
};
/** Spare track links on hooks on a turret or hull side at x, along z, leaning by rz. */
const sideLinks = (x, y, z, n, rz = 0, pitch = 0.16) => Array.from({ length: n }, (_, k) => P.box(0.05, 0.5, pitch * 0.86, { x, y, z: z + (k - (n - 1) / 2) * pitch, rz, color: LINK }));
/** Smoke dischargers (NbK 39): three cups on a turret's front corner, angled out. */
const smokeCups = (x, y, z, s) => [0, 1, 2].map((k) => P.cyl(0.05, 0.05, 0.22, { x: x + s * 0.03 * k, y: y + 0.13, z: z - k * 0.13, rx: 0.5, rz: -s * 0.5, color: STEEL }, 8));
/** A pistol port plug / vision port on a vertical side at x facing outward (s). */
const port = (x, y, z, s) => P.cyl(0.07, 0.08, 0.05, { x: x + s * 0.02, y, z, rz: PI / 2, ...B }, 10);
/** The close-defence weapon (Nahverteidigungswaffe) on a roof. */
const ndw = (x, y, z) => [P.cyl(0.1, 0.11, 0.1, { x, y: y + 0.05, z, ...B }, 12), P.cyl(0.04, 0.04, 0.05, { x, y: y + 0.12, z, color: STEEL }, 8)];
/** The 'Pilze': the lifting sockets on a late roof. */
const pilze = (pts, y) => pts.map(([x, z]) => P.cyl(0.05, 0.06, 0.07, { x, y: y + 0.035, z, color: STEEL }, 8));

// ---------------------------------------------------------------- Panzer II Ausf. C (the light tank of 1939–40)

function pz2Chassis({ len = 4.81, rollers = [1.2, 0.4, -0.4, -1.2] } = {}) {
  const r = running({ tx: 0.97, zs: [1.3, 0.65, 0, -0.65, -1.3], wr: 0.275, spr: { z: 1.92, y: 0.62, r: 0.27 }, idl: { z: -2.0, y: 0.56, r: 0.25 },
    rollers: rollers.map((z) => ({ z, y: 0.86, r: 0.1 })), width: 0.28, wheelW: 0.24, hw: 0.74, teeth: 11, pitch: 0.13 });
  const h = len / 2;
  return { ...r, parts: [
    ...r.parts,
    // the leaf springs, one quarter-elliptic per wheel, and the girder over them
    ...pair((s) => [1.3, 0.65, 0, -0.65, -1.3].map((z) => P.box(0.08, 0.06, 0.5, { x: s * 0.8, y: 0.56, z: z + 0.2, rx: -0.35, color: STEEL }))).flat(),
    ...pair((s) => P.box(0.07, 0.1, 2.9, { x: s * 0.79, y: 0.68, z: 0, color: DARK })).flat(),
    // the lower hull; the nose: the rounded transmission cover with the bolted-on wedge plate
    hullOf([sec(-h, 0.45, 0.98, 0.74), sec(-h + 0.2, 0.38, 0.98, 0.74), sec(1.55, 0.38, 1.15, 0.74), sec(2.12, 0.45, 1.02, 0.74), sec(h, 0.72, 0.94, 0.7, 0.02)]),
    ...pair((s) => towEye(s * 0.6, 0.62, 2.3)).flat(),
    // the fenders and their front flaps
    ...pair((s) => [P.box(0.36, 0.03, len - 0.2, { x: s * 0.97, y: 0.985, z: -0.05, ...B }), P.box(0.36, 0.03, 0.3, { x: s * 0.97, y: 0.96, z: h - 0.05, rx: 0.2, ...B })]).flat(),
  ] };
}

export const buildSowAxPz2 = (mats) => rig(once('ax_pz2', () => {
  const ch = pz2Chassis(), roof = 1.42;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      // the superstructure over the tracks: the front plate with its angled corners, the engine deck at the back
      hullOf([sec(-2.4, 0.98, 1.36, 1.0), sec(-2.25, 0.98, roof, 1.0), sec(1.22, 0.98, roof, 1.0), sec(1.55, 0.98, roof, 0.7)]),
      ...visor(-0.22, 1.22, 1.55, 0.36),
      ...pair((s) => P.box(0.14, 0.05, 0.03, { x: s * 0.86, y: 1.25, z: 1.39, ry: -s * 0.75, color: GLASS })).flat(),   // vision slits in the corners
      ...pair((s) => [...bosch(s * 0.62, 0.99, 1.95)]).flat(), ...notek(-0.85, 0.99, 2.05),
      // the roof: the driver's hatch, the engine deck's hatches and grille, the filler cap
      ...hatchSq(0.0, roof, 1.18, 0.5, 0.35),
      ...pair((s) => hatchSq(s * 0.4, roof, -1.2, 0.62, 0.8)).flat(),
      ...grille(0, roof, -2.0, 1.3, 0.35, 5),
      P.cyl(0.07, 0.07, 0.04, { x: 0.75, y: roof + 0.02, z: -0.6, color: STEEL }, 10),
      ...tools(-1.08, 0.99, 0.3, ['shovel']), ...extinguisher(1.08, 0.99, 0.6),
      ...aerial(0.88, roof, 0.4, 0.8),
      // the back: the silencer across the tail, the tow eyes, the tail light
      P.cyl(0.11, 0.11, 0.9, { x: -0.15, y: 0.85, z: -2.52, rz: PI / 2, color: STEEL }, 10), P.cyl(0.04, 0.04, 0.2, { x: -0.65, y: 0.85, z: -2.52, rz: PI / 2, color: 0x1a1a18 }, 8),
      ...pair((s) => P.box(0.08, 0.08, 0.2, { x: s * 0.35, y: 0.85, z: -2.48, color: STEEL })).flat(),
      ...pair((s) => towEye(s * 0.55, 0.6, -2.4, -1)).flat(),
      P.box(0.1, 0.07, 0.04, { x: 0.8, y: 1.2, z: -2.42, color: 0x8a2a1a }),
    ]), 1.0, 0.25),
    turret: grime(merge([
      plates([[0, [[0, -0.78], [0.48, -0.78], [0.64, -0.55], [0.64, 0.45], [0.46, 0.65], [0, 0.65]]],
        [0.5, [[0, -0.68], [0.4, -0.68], [0.53, -0.48], [0.53, 0.38], [0.38, 0.56], [0, 0.56]]]]),
      ...cupola(0.08, 0.5, -0.36, 0.24, 0.18, 8),
      ...pair((s) => port(s * 0.59, 0.25, -0.1, s)).flat(),
      ...pair((s) => P.box(0.1, 0.03, 0.02, { x: s * 0.5, y: 0.3, z: 0.57, ry: -s * 0.75, color: GLASS })).flat(),
      ...hatch(-0.25, 0.5, -0.25, 0.15),
      P.box(0.62, 0.38, 0.1, { y: 0.24, z: 0.62, ...B }),                                                     // the mantlet's housing
    ]), 0.7, 0.0, 0.3),
    gun: merge([
      P.box(0.48, 0.3, 0.14, { z: 0.07, ...B }),                                                              // the mantlet
      P.cyl(0.045, 0.05, 0.35, { x: -0.08, z: 0.3, rx: PI / 2, ...B }, 10), ...kwk(1.0, 0.024, 0.022, 'flash', 0.45).map((g) => g.translate(-0.08, 0, 0)), // the 2 cm KwK 30
      P.cyl(0.03, 0.03, 0.32, { x: 0.13, z: 0.3, rx: PI / 2, color: STEEL }, 8), P.cyl(0.012, 0.012, 0.12, { x: 0.13, z: 0.5, rx: PI / 2, color: STEEL }, 6), // the coaxial MG34
    ]),
  };
}), mats, { turretAt: [-0.08, 1.42, 0.25], gunAt: [0, 0.24, 0.65], muzzle: 1.55 });

// ---------------------------------------------------------------- Panzer 38(t): the Czech hull, four big wheels, rivets

const rivets = (pts, color = BODY) => pts.map(([x, y, z]) => P.box(0.035, 0.035, 0.035, { x, y, z, color, ...C }));
const rowX = (x, y, z0, z1, n) => Array.from({ length: n }, (_, k) => [x, y, z0 + ((z1 - z0) * k) / (n - 1)]);
const rowZ = (z, y, x0, x1, n) => Array.from({ length: n }, (_, k) => [x0 + ((x1 - x0) * k) / (n - 1), y, z]);

export const buildSowAxPz38t = (mats) => rig(once('ax_pz38t', () => {
  const r = running({ tx: 0.92, zs: [1.22, 0.42, -0.42, -1.22], wr: 0.39, spr: { z: 1.95, y: 0.75, r: 0.29 }, idl: { z: -2.0, y: 0.62, r: 0.27 },
    rollers: [{ z: 0.82, y: 1.0, r: 0.1 }, { z: -0.82, y: 1.0, r: 0.1 }], width: 0.29, wheelW: 0.24, hw: 0.7, teeth: 11, pitch: 0.13 });
  const roof = 1.62, deck = 1.55;
  return {
    gear: r.gear, wheel: r.wheel,
    hull: grime(merge([
      ...r.parts,
      // the leaf-spring bogies: two wheels on each, the long spring over them
      ...pair((s) => [0.82, -0.82].flatMap((c) => [P.box(0.1, 0.1, 0.95, { x: s * 0.82, y: 0.72, z: c, color: STEEL }), P.box(0.16, 0.24, 0.22, { x: s * 0.77, y: 0.6, z: c, color: DARK })])).flat(),
      hullOf([sec(-2.3, 0.5, 1.13, 0.7), sec(-2.1, 0.42, 1.13, 0.7), sec(1.6, 0.42, 1.13, 0.7), sec(2.05, 0.42, 1.13, 0.7), sec(2.3, 0.6, 1.07, 0.7, 0.02)]),
      hullOf([sec(1.62, 1.08, 1.24, 0.7, 0.02), sec(2.3, 1.02, 1.08, 0.7, 0.02)]),                       // the glacis
      // the riveted superstructure: the fighting compartment, the lower engine deck behind
      hullOf([sec(-2.3, 1.13, deck - 0.06, 0.92), sec(-2.15, 1.13, deck, 0.92), sec(-0.9, 1.13, deck, 0.92), sec(-0.89, 1.13, roof, 0.92), sec(1.65, 1.13, roof, 0.92)]),
      ...rivets([...rowZ(1.66, roof - 0.05, -0.82, 0.82, 9), ...rowZ(1.66, 1.18, -0.82, 0.82, 9), ...pair((s) => rowX(s * 0.93, roof - 0.05, -0.85, 1.55, 10)).flat(),
        ...pair((s) => rowX(s * 0.93, 1.2, -2.1, 1.55, 14)).flat(), ...rowZ(1.6, 1.2, -0.6, 0.6, 5)]),
      // the front plate: the driver's big visor (right), the hull MG in its ball (left)
      ...visor(0.38, 1.4, 1.65, 0.46), ...kugel(-0.4, 1.38, 1.65),
      ...pair((s) => [...bosch(s * 0.85, 1.14, 1.95)]).flat(), ...notek(-0.62, 1.14, 2.1),
      ...pair((s) => [P.box(0.36, 0.03, 4.5, { x: s * 0.92, y: 1.14, z: -0.05, ...B }), P.box(0.36, 0.03, 0.32, { x: s * 0.92, y: 1.07, z: 2.28, rx: 0.45, ...B })]).flat(),
      ...pair((s) => towEye(s * 0.5, 0.75, 2.27)).flat(),
      // the roof: the hatch over the driver, the engine deck's two big grilles, the filler caps
      ...hatchSq(0.38, roof, 1.25, 0.45, 0.42),
      ...pair((s) => grille(s * 0.45, deck, -1.6, 0.7, 1.0, 6)).flat(),
      ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 0.78, y: deck + 0.02, z: -1.0, color: STEEL }, 10)).flat(),
      ...tools(-1.02, 1.145, 0.2, ['shovel']), ...jack(1.02, 1.145, -1.85), ...extinguisher(1.02, 1.145, 0.9),
      ...aerial(-1.02, 1.145, -1.2, 0.8),
      // the back: the long silencer across the tail, the tow eyes
      P.cyl(0.12, 0.12, 1.3, { y: 1.0, z: -2.44, rz: PI / 2, color: STEEL }, 10), ...pair((s) => P.box(0.08, 0.2, 0.12, { x: s * 0.5, y: 1.0, z: -2.36, color: STEEL })).flat(),
      ...pair((s) => towEye(s * 0.55, 0.62, -2.3, -1)).flat(),
    ]), 1.0, 0.25),
    turret: grime(merge([
      plates([[0, [[0, -0.8], [0.55, -0.8], [0.66, -0.6], [0.66, 0.55], [0.55, 0.72], [0, 0.72]]],
        [0.58, [[0, -0.72], [0.49, -0.72], [0.59, -0.55], [0.59, 0.5], [0.5, 0.66], [0, 0.66]]]]),
      ...rivets([...rowZ(0.69, 0.52, -0.4, 0.4, 5), ...pair((s) => rowX(s * 0.64, 0.5, -0.5, 0.5, 6)).flat(), ...pair((s) => rowX(s * 0.66, 0.08, -0.5, 0.5, 6)).flat()]),
      // the cupola with its four periscopes, the turret hatch, the vision ports
      P.cyl(0.26, 0.28, 0.2, { x: -0.18, y: 0.68, z: -0.22, ...B }, 16),
      ...[0, 1, 2, 3].map((k) => P.box(0.1, 0.1, 0.12, { x: -0.18 + Math.sin(k * PI / 2 + 0.78) * 0.2, y: 0.82, z: -0.22 + Math.cos(k * PI / 2 + 0.78) * 0.2, ry: k * PI / 2 + 0.78, color: STEEL })),
      ...hatch(-0.18, 0.78, -0.22, 0.17),
      ...hatchSq(0.28, 0.58, -0.35, 0.36, 0.4),
      ...pair((s) => port(s * 0.63, 0.32, 0.1, s)).flat(),
      P.box(0.95, 0.44, 0.1, { y: 0.27, z: 0.7, ...B }),
    ]), 0.75, 0.0, 0.3),
    gun: merge([
      P.box(0.4, 0.36, 0.14, { x: -0.05, z: 0.07, ...B }),                                                    // the mantlet
      P.cyl(0.08, 0.085, 0.5, { x: -0.05, z: 0.38, rx: PI / 2, ...B }, 12),                                  // the recoil housing
      ...kwk(0.85, 0.034, 0.03, '', 0.6).map((g) => g.translate(-0.05, 0, 0)),                                 // the 3.7 cm KwK 38(t)
      P.sphere(0.075, { x: 0.22, z: 0.12, color: DARK }, 10, 8), P.cyl(0.03, 0.03, 0.32, { x: 0.22, z: 0.3, rx: PI / 2, color: STEEL }, 8), // the coaxial MG in its own ball
    ]),
  };
}), mats, { turretAt: [0, 1.62, 0.3], gunAt: [0, 0.27, 0.74], muzzle: 1.45 });

// ---------------------------------------------------------------- Panzer II Luchs: interleaved wheels, the wide turret

export const buildSowAxLuchs = (mats) => rig(once('ax_luchs', () => {
  const r = running({ tx: 1.06, zs: [1.36, 0.68, 0, -0.68, -1.36], wr: 0.37, spr: { z: 2.0, y: 0.74, r: 0.3 }, idl: { z: -2.05, y: 0.62, r: 0.29 },
    width: 0.36, wheelW: 0.13, rows: 0.09, hw: 0.82, teeth: 12, pitch: 0.13 });
  const roof = 1.5;
  return {
    gear: r.gear, wheel: r.wheel,
    hull: grime(merge([
      ...r.parts,
      ...pair((s) => [1.36, 0.68, 0, -0.68, -1.36].map((z) => P.box(0.08, 0.08, 0.42, { x: s * 0.86, y: 0.55, z: z - 0.2, rx: 0.4, color: STEEL }))).flat(), // the torsion arms
      hullOf([sec(-2.3, 0.5, 1.08, 0.82), sec(-2.1, 0.42, 1.08, 0.82), sec(1.7, 0.42, 1.08, 0.82), sec(2.1, 0.5, 1.03, 0.82), sec(2.3, 0.75, 0.98, 0.8, 0.02)]),
      hullOf([sec(1.7, 1.0, 1.22, 0.82, 0.02), sec(2.3, 0.94, 0.99, 0.82, 0.02)]),
      hullOf([sec(-2.3, 1.08, roof - 0.07, 1.2), sec(-2.15, 1.08, roof, 1.2), sec(1.7, 1.08, roof, 1.2)]),
      ...visor(-0.42, 1.32, 1.7, 0.4), ...pair((s) => P.box(0.12, 0.04, 0.02, { x: s * 0.6 + 0.3, y: 1.32, z: 1.72, color: GLASS })).flat(),
      ...pair((s) => [P.box(0.4, 0.03, 0.62, { x: s * 1.06, y: 1.09, z: 2.0, ...B }), P.box(0.4, 0.03, 0.3, { x: s * 1.06, y: 1.03, z: 2.38, rx: 0.4, ...B })]).flat(),
      ...bosch(-0.85, 1.1, 1.95), ...notek(0.85, 1.1, 2.0),
      ...pair((s) => towEye(s * 0.55, 0.68, 2.28)).flat(),
      // the roof: the driver's hatch, the engine deck, the stowage boxes and jerrycans on the back corners
      ...hatchSq(-0.42, roof, 1.25, 0.5, 0.45),
      ...pair((s) => hatchSq(s * 0.42, roof, -1.15, 0.7, 0.75)).flat(), ...grille(0, roof, -1.95, 1.4, 0.4, 5),
      ...pair((s) => P.box(0.5, 0.32, 0.6, { x: s * 0.85, y: roof + 0.16, z: -0.6, ...B })).flat(),
      ...jerrycan(0.95, roof, -2.05), ...jerrycan(-0.95, roof, -2.05),
      P.box(0.3, 0.2, 0.45, { x: -1.06, y: 1.2, z: 2.0, ...B }), ...cable(1.22, 1.3, -0.3, 2.6), ...cable(-1.22, 1.3, -0.3, 2.6),
      // the back: the two silencers, the tow eyes
      ...pair((s) => P.cyl(0.08, 0.08, 0.5, { x: s * 0.45, y: 0.95, z: -2.42, rz: PI / 2, color: STEEL }, 10)).flat(),
      ...pair((s) => P.box(0.08, 0.12, 0.14, { x: s * 0.45, y: 0.95, z: -2.35, color: STEEL })).flat(),
      ...pair((s) => towEye(s * 0.55, 0.6, -2.3, -1)).flat(),
    ]), 1.0, 0.25),
    turret: grime(merge([
      plates([[0, [[0, -0.95], [0.78, -0.95], [0.86, -0.7], [0.86, 0.55], [0.62, 0.85], [0, 0.85]]],
        [0.6, [[0, -0.85], [0.64, -0.85], [0.71, -0.62], [0.71, 0.48], [0.5, 0.75], [0, 0.75]]]]),
      // no cupola: two periscopes in the roof's front, the two hatches, the smoke dischargers on the cheeks
      ...pair((s) => periscope(s * 0.36, 0.6, 0.42)).flat(),
      ...pair((s) => hatchSq(s * 0.33, 0.6, -0.25, 0.48, 0.6)).flat(),
      ...pair((s) => smokeCups(s * 0.72, 0.42, 0.62, s)).flat(),
      ...pair((s) => port(s * 0.82, 0.3, -0.3, s)).flat(),
      ...eyes([[0.55, -0.7], [-0.55, -0.7]], 0.6),
      ...aerial(0.5, 0.6, -0.65, 0.8),
      P.box(0.8, 0.44, 0.1, { y: 0.29, z: 0.83, ...B }),
    ]), 0.8, 0.0, 0.3),
    gun: merge([
      P.box(0.58, 0.36, 0.16, { z: 0.08, ...B }),
      P.cyl(0.05, 0.055, 0.4, { x: -0.08, z: 0.35, rx: PI / 2, ...B }, 10), ...kwk(0.85, 0.026, 0.024, 'flash', 0.55).map((g) => g.translate(-0.08, 0, 0)), // the 2 cm KwK 38
      P.cyl(0.03, 0.03, 0.3, { x: 0.16, z: 0.3, rx: PI / 2, color: STEEL }, 8), P.cyl(0.012, 0.012, 0.12, { x: 0.16, z: 0.5, rx: PI / 2, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.5, -0.1], gunAt: [0, 0.29, 0.88], muzzle: 1.52 });

// ---------------------------------------------------------------- Panzer III chassis (Pz III J, StuG III G, Befehlswagen)

function pz3Chassis() {
  const zs = [1.45, 0.88, 0.31, -0.26, -0.83, -1.4];
  const r = running({ tx: 1.25, zs, wr: 0.26, spr: { z: 2.38, y: 0.74, r: 0.34 }, idl: { z: -2.52, y: 0.64, r: 0.3 },
    rollers: [1.2, 0.0, -1.15].map((z) => ({ z, y: 1.0, r: 0.11 })), width: 0.4, wheelW: 0.3, hw: 0.95, teeth: 14 });
  return { ...r, parts: [
    ...r.parts,
    // the torsion bars' trailing arms, the shock absorbers on the first and last wheels
    ...pair((s) => zs.map((z) => P.box(0.07, 0.08, 0.36, { x: s * 1.0, y: 0.4, z: z + 0.16, rx: -0.45, color: STEEL }))).flat(),
    ...pair((s) => [1.45, -1.4].map((z) => P.cyl(0.04, 0.04, 0.45, { x: s * 0.99, y: 0.62, z: z + 0.25, rx: 0.7, color: DARK }, 8))).flat(),
    // the lower hull; the nose plate, the glacis with the two brake hatches
    hullOf([sec(-2.76, 0.5, 1.15, 0.95), sec(-2.55, 0.42, 1.15, 0.95), sec(2.2, 0.42, 1.15, 0.95), sec(2.62, 0.58, 1.1, 0.95), sec(2.76, 0.86, 1.06, 0.95, 0.02)]),
    hullOf([sec(1.95, 1.05, 1.32, 0.95, 0.02), sec(2.76, 1.02, 1.07, 0.95, 0.02)]),
    ...pair((s) => P.box(0.6, 0.04, 0.45, { x: s * 0.45, y: 1.21, z: 2.33, rx: 0.3, color: DARK })).flat(),
    ...pair((s) => towEye(s * 0.62, 0.75, 2.7)).flat(),
    ...spareLinks(0, 0.72, 2.72, 3, 1.0, -1.1, 0.15),
    // the fenders front and back
    ...pair((s) => [P.box(0.48, 0.03, 5.6, { x: s * 1.25, y: 1.16, z: -0.05, ...B }), P.box(0.48, 0.03, 0.3, { x: s * 1.25, y: 1.1, z: 2.88, rx: 0.45, ...B })]).flat(),
  ] };
}
/** The Panzer III's superstructure (roof at `roof`, front plate at zf), the engine deck and the tail. */
const pz3Upper = (roof = 1.78, zf = 1.95) => [
  hullOf([sec(-2.74, 1.15, roof - 0.07, 1.2), sec(-2.57, 1.15, roof, 1.2), sec(zf, 1.15, roof, 1.2)]),
  // the side escape hatches, the air intakes' armoured cowls at the back
  ...pair((s) => [P.box(0.04, 0.42, 0.72, { x: s * 1.21, y: 1.45, z: -0.1, color: DARK }), ...[-0.2, 0.2].map((d) => P.box(0.05, 0.05, 0.12, { x: s * 1.23, y: 1.45 + d, z: 0.22, color: STEEL })),
    P.box(0.12, 0.3, 0.9, { x: s * 1.25, y: 1.48, z: -1.9, ...B }), ...[0, 1, 2].map((k) => P.box(0.03, 0.04, 0.8, { x: s * 1.32, y: 1.38 + k * 0.08, z: -1.9, color: DARK }))]).flat(),
  // the engine deck: two big hatches, the vents, the filler caps; tools, the jack, the aerial trough
  ...pair((s) => hatchSq(s * 0.44, roof, -1.55, 0.78, 1.0)).flat(),
  ...pair((s) => grille(s * 0.44, roof, -2.35, 0.7, 0.3, 3)).flat(),
  ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 1.05, y: roof + 0.02, z: -0.95, color: STEEL }, 10)).flat(),
  ...tools(-1.4, 1.165, 0.4, ['shovel', 'axe']), ...tools(1.27, 1.165, 0.4, ['bar', 'sledge']),
  ...jack(1.35, 1.165, -2.3), ...extinguisher(-1.35, 1.165, -1.0),
  P.box(0.08, 0.06, 1.6, { x: 1.2, y: roof - 0.1, z: -1.2, color: DARK }),
  // the tail: the silencer across it, the smoke candle rack over it, the tow eyes and the tail lights
  P.cyl(0.13, 0.13, 1.4, { y: 0.92, z: -2.92, rz: PI / 2, color: STEEL }, 12), ...pair((s) => P.box(0.08, 0.22, 0.2, { x: s * 0.55, y: 0.95, z: -2.83, color: STEEL })).flat(),
  P.box(0.9, 0.06, 0.16, { y: 1.3, z: -2.82, color: STEEL }), ...[-2, -1, 0, 1, 2].map((k) => P.cyl(0.05, 0.05, 0.2, { x: k * 0.17, y: 1.42, z: -2.82, color: DARK }, 8)),
  ...pair((s) => towEye(s * 0.75, 0.72, -2.76, -1)).flat(),
  ...pair((s) => P.box(0.1, 0.07, 0.04, { x: s * 1.1, y: 1.5, z: -2.76, color: 0x8a2a1a })).flat(),
  ...bosch(-1.15, 1.165, 2.3), ...notek(1.15, 1.165, 2.35),
];

// ---------------------------------------------------------------- Panzer III Ausf. J (5 cm KwK 39 L/60)

export const buildSowAxPz3 = (mats) => rig(once('ax_pz3', () => {
  const ch = pz3Chassis(), roof = 1.78;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts, ...pz3Upper(roof),
      ...visor(-0.5, 1.5, 1.95), ...kugel(0.45, 1.45, 1.95),
      ...pair((s) => P.box(0.1, 0.04, 0.02, { x: s * 1.1, y: 1.55, z: 1.96, color: GLASS })).flat(),
    ]), 1.2, 0.3),
    turret: grime(merge([
      plates([[0, [[0, -0.95], [0.72, -0.95], [0.88, -0.65], [0.88, 0.62], [0.62, 0.82], [0, 0.82]]],
        [0.6, [[0, -0.82], [0.53, -0.82], [0.62, -0.55], [0.62, 0.52], [0.45, 0.66], [0, 0.66]]]]),
      // the cupola at the back (its bulge in the rear plate), the two-piece side doors, the visors either side of the gun
      ...cupola(0, 0.6, -0.8, 0.28, 0.22), P.cyl(0.29, 0.29, 0.5, { y: 0.35, z: -0.8, ...B }, 16),
      ...pair((s) => [P.box(0.04, 0.38, 0.52, { x: s * 0.77, y: 0.27, z: -0.05, rz: s * 0.42, color: DARK }), P.box(0.05, 0.36, 0.03, { x: s * 0.78, y: 0.27, z: -0.05, rz: s * 0.42, color: STEEL })]).flat(),
      ...pair((s) => [P.box(0.18, 0.08, 0.05, { x: s * 0.5, y: 0.38, z: 0.74, color: DARK }), P.box(0.1, 0.02, 0.02, { x: s * 0.5, y: 0.38, z: 0.77, color: GLASS })]).flat(),
      ...hatch(0.3, 0.6, 0.2, 0.12), ...eyes([[0.5, 0.35], [-0.5, 0.35]], 0.6),
      // the stowage bin (the 'Rommelkiste') on the back
      P.box(1.3, 0.4, 0.38, { y: 0.32, z: -1.12, ...B }), P.box(1.32, 0.04, 0.4, { y: 0.53, z: -1.12, color: DARK }),
      P.box(0.85, 0.5, 0.08, { y: 0.29, z: 0.82, ...B }),
    ]), 0.9, 0.0, 0.3),
    gun: merge([
      P.box(0.72, 0.46, 0.16, { z: 0.08, ...B }), P.box(0.5, 0.36, 0.1, { z: 0.2, ...B }),                    // the external mantlet
      P.cyl(0.075, 0.08, 0.35, { z: 0.4, rx: PI / 2, ...B }, 12),
      ...kwk(1.95, 0.048, 0.042, '', 0.55),                                                                   // the long 5 cm KwK 39
      P.cyl(0.03, 0.03, 0.12, { x: 0.2, z: 0.3, rx: PI / 2, color: STEEL }, 8), P.box(0.07, 0.07, 0.03, { x: -0.2, y: 0.06, z: 0.27, color: GLASS }),
    ]),
  };
}), mats, { turretAt: [0, 1.78, 0.2], gunAt: [0, 0.3, 0.86], muzzle: 2.5 });

/** Panzerbefehlswagen III: the Panzer III with the frame aerial over its engine deck. */
const addParts = (build, extra) => (mats) => { const r = build(mats); meshAdder(r.root.children[0])(merge(extra()), mats.body); return r; };
export const buildSowAxPzBef3 = addParts(buildSowAxPz3, () => [
  ...[[-0.8, -1.05], [0.8, -1.05], [-0.8, -2.55], [0.8, -2.55]].map(([x, z]) => P.box(0.05, 0.42, 0.05, { x, y: 1.78 + 0.21, z, color: STEEL })),
  ...[-1.05, -2.55].map((z) => P.box(1.65, 0.05, 0.05, { y: 2.2, z, color: STEEL })),
  ...pair((s) => P.box(0.05, 0.05, 1.55, { x: s * 0.8, y: 2.2, z: -1.8, color: STEEL })).flat(),
]);

// ---------------------------------------------------------------- StuG III Ausf. G: the low casemate, the Saukopf

export const buildSowAxStuG = (mats) => rig(once('ax_stug', () => {
  const ch = pz3Chassis(), deck = 1.7, roof = 2.0;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      // the engine deck at the back, the casemate over the fighting compartment: the upright lower front plate,
      // the sloped plate over it, the panniers over the tracks with their sloped sides
      hullOf([sec(-2.74, 1.15, deck - 0.07, 1.2), sec(-2.57, 1.15, deck, 1.2), sec(-0.86, 1.15, deck, 1.2)]),
      plates([[1.15, [[0, -0.85], [1.38, -0.85], [1.38, 1.62], [1.0, 1.95], [0, 1.95]]],
        [1.55, [[0, -0.85], [1.38, -0.85], [1.38, 1.55], [1.0, 1.95], [0, 1.95]]],
        [roof, [[0, -0.75], [1.08, -0.75], [1.08, 1.25], [0.8, 1.38], [0, 1.38]]]]),
      ...visor(-0.62, 1.42, 1.86, 0.36),
      P.box(0.62, 0.34, 0.3, { x: 0.62, y: 1.72, z: 1.62, rx: -0.6, ...B }),                                    // the radio operator's armoured box
      // the roof: the cupola (left), the loader's hatch with the MG shield folded up (right), the gunner's sight
      ...cupola(-0.55, roof, -0.3, 0.28, 0.2, 7),
      ...hatchSq(0.5, roof, -0.2, 0.6, 0.55),
      P.box(0.7, 0.42, 0.03, { x: 0.5, y: roof + 0.24, z: 0.22, rx: -0.18, ...B }), ...pair((s) => P.box(0.03, 0.36, 0.3, { x: 0.5 + s * 0.35, y: roof + 0.2, z: 0.1, ry: s * 0.4, ...B })).flat(),
      P.box(0.1, 0.1, 0.5, { x: 0.5, y: roof + 0.32, z: 0.2, color: STEEL }), P.cyl(0.026, 0.026, 0.5, { x: 0.5, y: roof + 0.33, z: 0.65, rx: PI / 2, color: STEEL }, 6), // the MG34
      P.box(0.3, 0.12, 0.3, { x: -0.45, y: roof + 0.06, z: 0.75, color: DARK }), ...periscope(-0.45, roof + 0.1, 0.75),
      P.cyl(0.12, 0.12, 0.08, { x: 0.0, y: roof + 0.04, z: -0.55, color: DARK }, 12),                     // the fan's cover
      ...aerial(0.95, roof, -0.6, 0.8),
      // the Schürzen on their rails, hung off the pannier tops
      ...pair((s) => schuerzen(s * 1.62, 1.6, -2.4, 1.6, 0.78, 5, s * 1.36)).flat(),
      // the engine deck and the tail as the Panzer III's
      ...pair((s) => hatchSq(s * 0.44, deck, -1.6, 0.78, 1.0)).flat(), ...pair((s) => grille(s * 0.44, deck, -2.35, 0.7, 0.3, 3)).flat(),
      ...tools(-1.4, 1.165, -1.4, ['shovel', 'axe']), ...jack(1.35, 1.165, -2.3),
      P.cyl(0.13, 0.13, 1.4, { y: 0.92, z: -2.92, rz: PI / 2, color: STEEL }, 12), ...pair((s) => P.box(0.08, 0.22, 0.2, { x: s * 0.55, y: 0.95, z: -2.83, color: STEEL })).flat(),
      ...pair((s) => towEye(s * 0.75, 0.72, -2.76, -1)).flat(),
      ...bosch(-1.15, 1.165, 2.3), ...notek(1.15, 1.165, 2.35),
      // spare road wheels on the engine deck's back corner
      ...[0, 1].map((k) => P.cyl(0.26, 0.26, 0.1, { x: 0.75, y: deck + 0.1 + k * 0.1, z: -2.35, ...B }, 16)),
    ]), 1.2, 0.3),
    turret: grime(merge([P.box(0.95, 0.75, 0.2, { y: 0, z: -0.12, ...B })]), 0.9, 0, 0.3),         // the gun's opening in the casemate
    gun: merge([
      bell([[-0.05, 0.36, 0.3], [0.25, 0.33, 0.27], [0.5, 0.2, 0.17], [0.62, 0.12, 0.12]]),                 // the cast 'Saukopf'
      ...kwk(1.45, 0.05, 0.045, 'double', 0.62),                                                               // the 7.5 cm StuK 40 L/48
    ]),
  };
}), mats, { turretAt: [0.05, 1.68, 1.72], gunAt: [0, 0, 0.05], muzzle: 2.35, arc: 0.18 });

// ---------------------------------------------------------------- Panzer IV chassis (Pz IV H, Wirbelwind, Jagdpanzer IV)

function pz4Chassis({ nose = true, lower = null } = {}) {
  const bog = [1.45, 0.48, -0.49, -1.46], zs = bog.flatMap((c) => [c + 0.25, c - 0.25]);
  const r = running({ tx: 1.2, zs, wr: 0.235, spr: { z: 2.5, y: 0.78, r: 0.33 }, idl: { z: -2.62, y: 0.62, r: 0.3 },
    rollers: [1.55, 0.55, -0.5, -1.5].map((z) => ({ z, y: 0.98, r: 0.11 })), width: 0.4, wheelW: 0.3, hw: 0.92, teeth: 14 });
  return { ...r, parts: [
    ...r.parts,
    // the leaf-spring bogies: the bracket on the hull side, the spring, the two wheel arms
    ...pair((s) => bog.flatMap((c) => [
      P.box(0.14, 0.26, 0.3, { x: s * 0.99, y: 0.6, z: c, color: DARK }),
      P.box(0.06, 0.05, 0.6, { x: s * 1.0, y: 0.47, z: c, color: STEEL }),
      ...[-1, 1].map((d) => P.box(0.06, 0.06, 0.28, { x: s * 1.02, y: 0.38, z: c + d * 0.13, rx: d * 0.5, color: STEEL })),
    ])).flat(),
    hullOf(lower ?? [sec(-2.95, 0.5, 1.12, 0.92), sec(-2.75, 0.42, 1.12, 0.92), sec(2.2, 0.42, 1.12, 0.92), sec(2.62, 0.56, 1.1, 0.92), sec(2.75, 0.9, 1.08, 0.92, 0.02)]),
    ...(nose ? [
      hullOf([sec(2.05, 1.04, 1.25, 0.92, 0.02), sec(2.75, 1.02, 1.08, 0.92, 0.02)]),                     // the glacis…
      ...pair((s) => P.box(0.55, 0.04, 0.5, { x: s * 0.42, y: 1.19, z: 2.38, rx: 0.19, color: DARK })).flat(), // …its two brake hatches
      ...spareLinks(0, 0.73, 2.71, 3, 1.3, -1.2, 0.15),                                                       // spare links on the nose
    ] : []),
    ...pair((s) => towEye(s * 0.65, 0.72, 2.66)).flat(),
    ...pair((s) => [P.box(0.46, 0.03, 5.9, { x: s * 1.2, y: 1.135, z: -0.02, ...B }), P.box(0.46, 0.03, 0.32, { x: s * 1.2, y: 1.08, z: 3.05, rx: 0.4, ...B })]).flat(),
  ] };
}
/** The Panzer IV's engine deck (from z -0.95 back) and tail at `deck`. */
const pz4Rear = (deck) => [
  ...pair((s) => hatchSq(s * 0.42, deck, -1.6, 0.72, 1.0)).flat(),
  ...grille(0, deck, -2.5, 1.6, 0.4, 5),
  ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 1.0, y: deck + 0.02, z: -1.0, color: STEEL }, 10)).flat(),
  // the tail: the big silencer (left), the auxiliary engine's small one (right), the two late exhaust pipes, the tow eyes
  P.cyl(0.16, 0.16, 0.75, { x: -0.38, y: 0.92, z: -3.1, rz: PI / 2, color: STEEL }, 12), P.cyl(0.07, 0.07, 0.3, { x: 0.55, y: 0.95, z: -3.03, rz: PI / 2, color: STEEL }, 8),
  ...[-0.15, -0.6].map((x) => [P.cyl(0.05, 0.05, 0.55, { x, y: 1.25, z: -3.1, color: STEEL }, 8), P.cyl(0.07, 0.07, 0.04, { x, y: 1.54, z: -3.1, color: 0x1a1a18 }, 8)]).flat(),
  ...pair((s) => P.box(0.08, 0.25, 0.14, { x: -0.38 + s * 0.28, y: 0.95, z: -3.0, color: STEEL })).flat(),
  ...pair((s) => towEye(s * 0.72, 0.72, -2.95, -1)).flat(),
  ...jack(1.32, 1.15, -2.75),
  ...pair((s) => P.box(0.1, 0.07, 0.04, { x: s * 1.0, y: 1.45, z: -2.96, color: 0x8a2a1a })).flat(),
];

// ---------------------------------------------------------------- Panzer IV Ausf. H: Schürzen round hull and turret

export const buildSowAxPz4 = (mats) => rig(once('ax_pz4', () => {
  const ch = pz4Chassis(), roof = 1.72;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      hullOf([sec(-2.95, 1.12, roof - 0.07, 1.2), sec(-2.75, 1.12, roof, 1.2), sec(2.05, 1.12, roof, 1.2)]),
      ...pz4Rear(roof),
      // the front plate: the driver's visor (left), the hull MG ball (right); the roof hatches over them
      ...visor(-0.5, 1.5, 2.05), ...kugel(0.5, 1.45, 2.05),
      ...pair((s) => hatchSq(s * 0.5, roof, 1.65, 0.52, 0.5)).flat(),
      ...bosch(-0.95, 1.15, 2.4), ...notek(0.95, 1.15, 2.5),
      // the fenders: the tools, the fire extinguisher, the spare road wheels on the left one
      ...tools(-1.4, 1.15, 0.9, ['shovel', 'axe']), ...tools(1.27, 1.15, 0.9, ['bar', 'sledge']), ...extinguisher(1.32, 1.15, -0.5),
      ...cable(-1.22, 1.45, -1.2, 2.0),
      ...aerial(1.0, roof, -1.2, 0.85),
      // the hull Schürzen: five plates a side on the rail, hung from brackets off the superstructure
      ...pair((s) => schuerzen(s * 1.6, 1.68, -2.6, 2.0, 0.98, 5, s * 1.18)).flat(),
    ]), 1.25, 0.3),
    turret: grime(merge([
      plates([[0, [[0, -1.12], [0.86, -1.12], [0.9, -0.95], [0.9, 0.78], [0.62, 0.95], [0, 0.95]]],
        [0.66, [[0, -1.0], [0.6, -1.0], [0.64, -0.85], [0.64, 0.66], [0.45, 0.83], [0, 0.83]]]]),
      ...cupola(0, 0.66, -0.95, 0.3, 0.24, 6), P.cyl(0.3, 0.3, 0.5, { y: 0.41, z: -0.95, ...B }, 16),
      ...hatch(0.35, 0.66, 0.1, 0.13), P.box(0.22, 0.1, 0.22, { x: 0.0, y: 0.71, z: 0.42, color: DARK }),   // the signal port, the fan's cover
      P.box(0.18, 0.09, 0.05, { x: -0.48, y: 0.38, z: 0.92, color: DARK }), P.box(0.1, 0.02, 0.02, { x: -0.48, y: 0.38, z: 0.95, color: GLASS }),
      ...eyes([[0.5, 0.4], [-0.5, 0.4], [0.35, -0.85], [-0.35, -0.85]], 0.66),
      // the turret Schürzen: side plates with their doors, the plate round the back, the brackets
      ...pair((s) => [P.box(0.03, 0.62, 1.9, { x: s * 1.12, y: 0.36, z: -0.3, ...B }), P.box(0.035, 0.42, 0.55, { x: s * 1.13, y: 0.38, z: -0.15, color: DARK }),
        P.box(0.03, 0.62, 0.42, { x: s * 0.95, y: 0.36, z: -1.38, ry: s * 0.9, ...B }),
        ...[0.4, -0.9].map((z) => P.box(0.4, 0.05, 0.06, { x: s * 0.92, y: 0.48, z, color: STEEL }))]).flat(),
      P.box(1.62, 0.62, 0.03, { y: 0.36, z: -1.53, ...B }), P.box(0.06, 0.05, 0.3, { y: 0.48, z: -1.38, color: STEEL }),
      P.box(0.85, 0.5, 0.06, { y: 0.3, z: 0.93, ...B }),
    ]), 0.9, 0.0, 0.3),
    gun: merge([
      P.box(0.62, 0.44, 0.18, { z: 0.09, ...B }),                                                             // the mantlet
      P.cyl(0.1, 0.11, 0.42, { z: 0.38, rx: PI / 2, ...B }, 12),                                             // the gun's sleeve
      ...kwk(2.0, 0.052, 0.045, 'double', 0.58),                                                             // the 7.5 cm KwK 40 L/48
      P.cyl(0.03, 0.03, 0.1, { x: 0.2, z: 0.22, rx: PI / 2, color: STEEL }, 8), P.box(0.07, 0.07, 0.03, { x: -0.18, y: 0.06, z: 0.19, color: GLASS }),
    ]),
  };
}), mats, { turretAt: [-0.06, 1.72, 0.3], gunAt: [0, 0.3, 0.97], muzzle: 2.86 });

// ---------------------------------------------------------------- Flakpanzer IV Wirbelwind: the open nine-sided turret

export const buildSowAxWirbelwind = (mats) => rig(once('ax_wirbelwind', () => {
  const ch = pz4Chassis(), roof = 1.72;
  const n = 9, R = 1.08, ring = Array.from({ length: n }, (_, k) => { const a = (k / n) * PI * 2 + PI / n; return [Math.sin(a) * R, Math.cos(a) * R]; });
  const tilt = -0.4;                                                                                           // the guns elevated for the air
  const up = (g) => g.rotateX(tilt);
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      hullOf([sec(-2.95, 1.12, roof - 0.07, 1.2), sec(-2.75, 1.12, roof, 1.2), sec(2.05, 1.12, roof, 1.2)]),
      ...pz4Rear(roof),
      ...visor(-0.5, 1.5, 2.05), ...kugel(0.5, 1.45, 2.05),
      ...pair((s) => hatchSq(s * 0.5, roof, 1.65, 0.52, 0.5)).flat(),
      ...bosch(-0.95, 1.15, 2.4), ...notek(0.95, 1.15, 2.5),
      ...tools(-1.4, 1.15, 0.9, ['shovel', 'axe']), ...tools(1.32, 1.15, 0.9, ['bar']),
      ...cable(-1.22, 1.45, -1.2, 2.0), ...cable(1.22, 1.45, -1.2, 2.0),
      // ammunition boxes on the deck behind the turret
      ...pair((s) => P.box(0.45, 0.25, 0.4, { x: s * 0.6, y: roof + 0.125, z: -1.1, ...B })).flat(),
    ]), 1.25, 0.3),
    turret: grime(merge([
      P.cyl(1.0, 1.0, 0.06, { y: 0.03, color: DARK }, 18),                                                    // the turret floor
      ...walls(ring, 0.02, 0.78, 0.42, 0.05),                                                                 // the nine thin plates, leaning in
      P.cyl(0.3, 0.35, 0.5, { y: 0.27, color: DARK }, 12),                                                    // the mount's pedestal
      P.box(0.35, 0.08, 0.3, { x: -0.5, y: 0.35, z: -0.2, color: DARK }), P.box(0.06, 0.3, 0.06, { x: -0.5, y: 0.18, z: -0.2, color: STEEL }), // a loader's seat
      ...[0, 1, 2].map((k) => P.box(0.3, 0.2, 0.22, { x: 0.55, y: 0.14 + k * 0.0, z: -0.45 + k * 0.25, color: 0x4a4c38 })), // the magazines ready to hand
    ]), 0.9, 0.0, 0.3),
    gun: merge([
      up(P.box(0.62, 0.34, 0.55, { z: 0.0, color: DARK })),                                                   // the Flakvierling's cradle
      ...pair((s) => [up(P.cyl(0.05, 0.05, 0.5, { x: s * 0.36, z: 0, rz: PI / 2, color: STEEL }, 8))]).flat(),
      ...[-1, 1].flatMap((sx) => [-1, 1].flatMap((sy) => [
        up(P.box(0.09, 0.14, 0.62, { x: sx * 0.2, y: sy * 0.15, z: 0.05, color: STEEL })),                    // the receiver
        up(P.cyl(0.026, 0.03, 1.25, { x: sx * 0.2, y: sy * 0.15, z: 0.95, rx: PI / 2, color: STEEL }, 8)),     // the 2 cm barrel
        up(P.cyl(0.04, 0.035, 0.16, { x: sx * 0.2, y: sy * 0.15, z: 1.62, rx: PI / 2, color: STEEL }, 8)),     // the flash hider
        up(P.box(0.06, 0.2, 0.14, { x: sx * 0.3, y: sy * 0.15 + 0.02, z: 0.08, color: 0x4a4c38 })),           // the magazine
      ])),
      up(P.box(0.12, 0.16, 0.12, { x: 0, y: 0.22, z: 0.1, color: DARK })), up(P.box(0.03, 0.03, 0.2, { y: 0.31, z: 0.15, color: GLASS })), // the sight
      P.box(0.4, 0.06, 0.35, { y: -0.35, z: -0.45, color: DARK }), P.box(0.06, 0.25, 0.06, { y: -0.48, z: -0.45, color: STEEL }), // the gunner's seat
    ]),
  };
}), mats, { turretAt: [-0.06, 1.72, 0.3], gunAt: [0, 0.65, 0.05], muzzle: 1.7 });

// ---------------------------------------------------------------- Flakpanzer IV Möbelwagen: the 3.7 cm Flak 43 on a
// flat platform over the Panzer IV hull, the four armour plates of its box let down for action: the sides out flat on
// their stays (a wide working floor), the front plate down over the glacis, the back one over the engine deck

export const buildSowAxMoebelwagen = (mats) => rig(once('ax_moebelwagen', () => {
  const ch = pz4Chassis(), roof = 1.72, z0 = -0.95, z1 = 1.95, hw = 1.2, side = 1.45, e = 0.6, f = flak43Top(0.06);
  const zc = (z0 + z1) / 2, L = z1 - z0;
  const ribs = (x, y, z, w, l, n) => Array.from({ length: n }, (_, k) => P.box(0.05, 0.05, l, { x: x - w / 2 + ((k + 0.5) * w) / n, y, z, ...B }));
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      hullOf([sec(-2.95, 1.12, roof - 0.07, 1.2), sec(-2.75, 1.12, roof, 1.2), sec(2.05, 1.12, roof, 1.2)]),
      ...pz4Rear(roof),
      ...visor(-0.5, 1.5, 2.05), ...kugel(0.5, 1.45, 2.05),
      ...bosch(-0.95, 1.15, 2.4), ...notek(0.95, 1.15, 2.5),
      ...tools(-1.4, 1.15, 0.9, ['shovel', 'axe']), ...tools(1.32, 1.15, 0.9, ['bar']),
      // the fighting platform over the hull, its tread plate
      P.box(hw * 2, 0.06, L, { y: roof + 0.03, z: zc, ...B }), P.box(hw * 2 - 0.2, 0.02, L - 0.2, { y: roof + 0.07, z: zc, color: STEEL }),
      // the side plates let down flat on their stays, the hinges along the platform's edge, their stiffeners underneath
      ...pair((s) => [
        P.box(side, 0.03, L, { x: s * (hw + side / 2), y: roof + 0.03, z: zc, ...B }),
        ...ribs(s * (hw + side / 2), roof - 0.01, zc, side, L, 3),
        ...[-0.9, 0, 0.9].map((dz) => rod([s * hw, roof + 0.05, zc + dz - 0.12], [s * hw, roof + 0.05, zc + dz + 0.12], 0.035)),
        ...[z0 + 0.25, z1 - 0.25].map((z) => rod([s * (hw - 0.05), 1.2, z], [s * (hw + side - 0.1), roof, z], 0.025)),   // the stays from the hull side
        ...[z0 + 0.2, z1 - 0.2].map((z) => P.box(0.08, 0.05, 0.08, { x: s * (hw + side - 0.08), y: roof + 0.07, z, color: STEEL })), // the latches
      ]).flat(2),
      // the front plate down over the glacis, the back plate over the engine deck
      plate(hw * 2, 1.0, [0, roof, z1], { lean: -2.2 }),
      P.box(hw * 2, 0.03, 1.4, { y: roof + 0.03, z: z0 - 0.7, ...B }), ...[-0.6, 0.6].map((x) => P.box(0.05, 0.05, 1.4, { x, y: roof - 0.01, z: z0 - 0.7, ...B })),
      ...[-0.7, 0.7].map((x) => rod([x - 0.12, roof + 0.05, z1], [x + 0.12, roof + 0.05, z1], 0.035)),
      // ready clips in their racks along the platform's back, the loaders' boxes
      ...[-0.8, -0.4, 0.4, 0.8].map((x) => P.box(0.32, 0.36, 0.25, { x, y: roof + 0.24, z: z0 + 0.2, color: 0x4a4c38 })),
      ...cable(-1.22, 1.45, -1.2, 2.0),
    ]), 1.25, 0.3),
    turret: grime(merge(f.upper), 0.9, 0.0, 0.3),
    gun: merge(f.gun).translate(0, -f.py, 0).rotateX(-e),
  };
}), mats, { turretAt: [0, 1.79, 0.55], gunAt: [0, 0.84, 0], muzzle: 3.76 });

// ---------------------------------------------------------------- Jagdpanzer IV/70: the low casemate, the long L/70

export const buildSowAxJgPz4 = (mats) => rig(once('ax_jgpz4', () => {
  const ch = pz4Chassis({ nose: false, lower: [sec(-2.95, 0.5, 1.12, 0.92), sec(-2.75, 0.42, 1.12, 0.92), sec(2.32, 0.42, 1.12, 0.92), sec(2.95, 1.02, 1.08, 0.92, 0.02)] });
  const deck = 1.6, roof = 1.85;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      hullOf([sec(-2.95, 1.12, deck - 0.07, 1.2), sec(-2.75, 1.12, deck, 1.2), sec(-1.42, 1.12, deck, 1.2)]),
      // the casemate: the upper front plate running down to meet the lower nose plate in a point, the sides sloped in
      plates([[1.1, [[0, -1.45], [1.25, -1.45], [1.25, 2.84], [0, 2.84]]],
        [roof, [[0, -1.35], [1.0, -1.35], [1.0, 1.7], [0, 1.7]]]]),
      ...kugel(-0.55, 1.42, 2.37, 1.0),
      // the roof: periscopes along the front, the commander's scissors periscope, the two hatches
      ...[-0.5, -0.2, 0.3].map((x) => periscope(x, roof, 1.5)).flat(),
      P.cyl(0.05, 0.05, 0.32, { x: -0.62, y: roof + 0.16, z: 0.2, color: STEEL }, 6),
      ...pair((s) => hatchSq(s * 0.5, roof, -0.75, 0.52, 0.65)).flat(), ...ndw(0.35, roof, -0.15),
      ...pz4Rear(deck),
      ...tools(-1.4, 1.15, 0.9, ['shovel', 'axe']), ...extinguisher(1.32, 1.15, 0.5),
      ...aerial(1.0, deck, -1.3, 0.85),
      ...pair((s) => schuerzen(s * 1.6, 1.62, -2.6, 1.9, 0.85, 5, s * 1.05)).flat(),
    ]), 1.25, 0.3),
    turret: grime(merge([P.box(0.85, 0.65, 0.2, { z: -0.2, rx: -1.0, ...B })]), 0.9, 0, 0.3),
    gun: merge([
      bell([[-0.1, 0.32, 0.3], [0.15, 0.3, 0.27], [0.38, 0.17, 0.15], [0.48, 0.11, 0.1]]),
      ...kwk(2.75, 0.058, 0.05, '', 0.48),                                                                    // the 7.5 cm Pak 42 L/70, no brake
    ]),
  };
}), mats, { turretAt: [0.2, 1.45, 2.3], gunAt: [0, 0, 0.1], muzzle: 3.23, arc: 0.18 });

// ---------------------------------------------------------------- Panther chassis (Panther G, Jagdpanther, Befehls-Panther)

function pantherChassis() {
  const zs = Array.from({ length: 8 }, (_, k) => 1.96 - k * 0.56);
  const r = running({ tx: 1.31, zs, wr: 0.43, spr: { z: 2.98, y: 0.88, r: 0.4 }, idl: { z: -2.95, y: 0.78, r: 0.35 },
    rollers: [{ z: 2.48, y: 1.08, r: 0.1 }], sag: true, width: 0.66, wheelW: 0.2, rows: 0.15, hw: 0.93, teeth: 17 });
  return { ...r, parts: [
    ...r.parts,
    ...pair((s) => zs.map((z) => P.box(0.08, 0.09, 0.45, { x: s * 0.99, y: 0.6, z: z + 0.2, rx: -0.4, color: STEEL }))).flat(),
    // the lower hull: the sloped tail, the lower nose plate, the glacis' foot between the tracks
    hullOf([sec(-3.3, 0.62, 1.3, 0.93), sec(-3.05, 0.5, 1.3, 0.93), sec(2.85, 0.5, 1.4, 0.93), sec(3.08, 0.5, 1.24, 0.93), sec(3.43, 0.98, 1.02, 0.93, 0.02)]),
    ...pair((s) => towEye(s * 0.7, 0.85, 3.3)).flat(),
    ...pair((s) => [P.box(0.6, 0.03, 0.5, { x: s * 1.31, y: 1.3, z: 3.12, ...B }), P.box(0.6, 0.03, 0.3, { x: s * 1.31, y: 1.24, z: 3.45, rx: 0.4, ...B })]).flat(),
  ] };
}
/** The Panther's upper hull: sloped sides over the tracks, the 55° glacis (to roof height `top` at z = zt). */
const pantherUpper = (stations) => hullOf(stations.map(([z, t, rw = 1.15]) => slope(z, 1.3, t, 1.63, rw)));
/** The Panther's engine deck (z -1.0 back), tail, sides and Schürzen. */
const pantherRear = (deck) => [
  // the engine hatch, the two round fans and the intake grilles either side
  hatchSq(0, deck, -2.0, 0.95, 1.0)[0], P.box(0.2, 0.06, 0.2, { y: deck + 0.04, z: -2.0, color: STEEL }), P.cyl(0.12, 0.12, 0.05, { x: 0.2, y: deck + 0.06, z: -1.75, color: DARK }, 10),
  ...pair((s) => [...fan(s * 0.78, deck, -2.4, 0.3), ...fan(s * 0.78, deck, -1.7, 0.26), ...grille(s * 0.78, deck, -1.15, 0.6, 0.35, 4)]).flat(),
  // the tail: the two exhaust stacks, the stowage bins either side, the jack, the tow eyes
  ...[-0.35, 0.35].map((x) => [P.cyl(0.08, 0.08, 0.8, { x, y: 1.55, z: -3.52, color: STEEL }, 10), P.cyl(0.1, 0.1, 0.05, { x, y: 1.97, z: -3.52, color: 0x1a1a18 }, 10),
    P.box(0.1, 0.1, 0.25, { x, y: 1.3, z: -3.45, color: STEEL })]).flat(),
  ...pair((s) => P.box(0.55, 0.42, 0.3, { x: s * 1.0, y: 1.55, z: -3.48, rx: -0.5, ...B })).flat(),
  ...jack(0.0, 1.0, -3.45), ...pair((s) => towEye(s * 0.7, 0.8, -3.3, -1)).flat(),
  // the sides: tow cables, the cleaning rods' tube, the track tools; the Schürzen hung off the sponsons' edge
  ...pair((s) => cable(s * 1.45, 1.6, -0.5, 3.0)).flat(),
  P.cyl(0.06, 0.06, 2.6, { x: -1.3, y: 1.75, z: 0.6, rx: PI / 2, color: DARK }, 8),
  ...tools(0.85, deck, 1.0, ['shovel', 'axe']),
  ...pair((s) => schuerzen(s * 1.68, 1.33, -2.7, 2.4, 0.55, 6, s * 1.58)).flat(),
];

// ---------------------------------------------------------------- Panther Ausf. G

export const buildSowAxPanther = (mats) => rig(once('ax_panther', () => {
  const ch = pantherChassis(), roof = 1.95;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      pantherUpper([[-3.43, 1.36, 1.6], [-3.2, roof], [2.07, roof], [2.85, 1.4, 1.55]]),
      ...pantherRear(roof),
      // the glacis: the bow MG ball (right), the headlight; the roof: the driver's rotating periscope, the two hatches
      ...kugel(0.6, 1.64, 2.52, 0.96),
      ...bosch(-0.72, 1.74, 2.35),
      P.box(0.22, 0.12, 0.24, { x: -0.55, y: roof + 0.06, z: 1.85, color: DARK }), ...periscope(-0.55, roof + 0.12, 1.85),
      ...pair((s) => hatchSq(s * 0.55, roof, 1.35, 0.55, 0.62)).flat(),
      ...aerial(1.0, roof, -1.2, 0.85),
    ]), 1.3, 0.3),
    turret: grime(merge([
      plates([[0, [[0, -1.25], [1.05, -1.2], [1.12, -0.6], [0.8, 0.95], [0, 0.95]]],
        [0.92, [[0, -1.15], [0.64, -1.1], [0.7, -0.55], [0.47, 0.8], [0, 0.8]]]]),
      // the cast cupola (left) with its AA ring, the loader's hatch, the close-defence weapon, the 'Pilze'
      ...cupola(-0.45, 0.92, -0.45, 0.32, 0.22, 7), P.torus(0.4, 0.02, { x: -0.45, y: 1.12, z: -0.45, rx: PI / 2, color: STEEL }, 20),
      ...hatch(0.42, 0.92, -0.4, 0.27), ...ndw(0.35, 0.92, 0.25), ...pilze([[-0.3, 0.4], [0.0, -0.85], [0.5, 0.0]], 0.92),
      P.cyl(0.33, 0.33, 0.06, { y: 0.48, z: -1.2, rx: PI / 2 + 0.1, color: DARK }, 16),                     // the rear hatch
      ...pair((s) => P.box(0.02, 0.06, 0.4, { x: s * 0.78, y: 0.8, z: -0.4, color: STEEL })).flat(),
      P.box(1.1, 0.6, 0.12, { y: 0.4, z: 0.92, ...B }),
    ]), 1.0, 0.0, 0.3),
    gun: merge([
      P.cyl(0.43, 0.43, 1.32, { z: 0.02, rz: PI / 2, ...B }, 22),                                            // the curved mantlet…
      P.box(1.28, 0.22, 0.4, { y: -0.33, z: 0.12, ...B }),                                                   // …with its chin
      P.cyl(0.14, 0.15, 0.4, { z: 0.55, rx: PI / 2, ...B }, 12),
      ...kwk(3.3, 0.062, 0.052, 'double', 0.72),                                                              // the 7.5 cm KwK 42 L/70
      P.cyl(0.035, 0.035, 0.08, { x: 0.3, y: 0.0, z: 0.42, rx: PI / 2, color: 0x141812 }, 8), P.cyl(0.04, 0.04, 0.04, { x: -0.3, y: 0.15, z: 0.43, rx: PI / 2, color: GLASS }, 8),
    ]),
  };
}), mats, { turretAt: [0, 1.95, 0.15], gunAt: [0, 0.44, 0.98], muzzle: 4.34 });

/** Befehls-Panther: the star aerial on the engine deck and the turret's rod aerial (short). */
export const buildSowAxBefPanther = addParts(buildSowAxPanther, () => [
  P.cyl(0.07, 0.08, 0.12, { x: 0.85, y: 1.95 + 0.06, z: -2.95, color: STEEL }, 8), P.cyl(0.02, 0.025, 0.8, { x: 0.85, y: 1.95 + 0.5, z: -2.95, color: STEEL }, 5),
  ...[0, 1, 2, 3].map((k) => P.box(0.5, 0.015, 0.015, { x: 0.85, y: 2.88, z: -2.95, ry: (k * PI) / 4, color: STEEL })),
  P.cyl(0.05, 0.06, 0.1, { x: -0.85, y: 2.0, z: -2.95, color: STEEL }, 8), P.cyl(0.012, 0.016, 0.85, { x: -0.85, y: 2.45, z: -2.95, color: STEEL }, 5),
]);

// ---------------------------------------------------------------- Jagdpanther: the casemate on the Panther, the Saukopf

export const buildSowAxJagdpanther = (mats) => rig(once('ax_jagdpanther', () => {
  const ch = pantherChassis(), deck = 1.85, roof = 2.65;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      pantherUpper([[-3.43, 1.36, 1.6], [-3.2, deck], [-1.46, deck]]),
      // the casemate: the glacis carried up to the roof, the sloped sides, the sloped back plate
      plates([[1.3, [[0, -1.6], [1.63, -1.6], [1.63, 2.85], [0, 2.85]]],
        [roof, [[0, -1.35], [1.22, -1.35], [1.22, 1.0], [0, 1.0]]]]),
      ...kugel(0.6, 1.65, 2.67, 0.97),
      // the roof: periscopes, the scissors periscope's hatch, two hatches at the back, the close-defence weapon
      ...[-0.55, -0.25, 0.35].map((x) => periscope(x, roof, 0.75)).flat(),
      ...hatchSq(-0.6, roof, 0.1, 0.45, 0.5), P.cyl(0.05, 0.05, 0.35, { x: -0.6, y: roof + 0.2, z: 0.2, color: STEEL }, 6),
      ...pair((s) => hatchSq(s * 0.55, roof, -0.95, 0.55, 0.6)).flat(), ...ndw(0.45, roof, -0.2),
      P.cyl(0.32, 0.32, 0.06, { y: 2.05, z: -1.48, rx: PI / 2 - 0.4, color: DARK }, 16),                    // the big rear hatch
      ...pantherRear(deck),
      ...aerial(1.0, deck, -1.8, 0.85),
    ]), 1.3, 0.3),
    turret: grime(merge([P.box(0.95, 0.8, 0.25, { z: -0.25, rx: -0.95, ...B })]), 0.9, 0, 0.3),          // the gun port's collar in the glacis
    gun: merge([
      bell([[-0.12, 0.42, 0.38], [0.2, 0.4, 0.35], [0.5, 0.25, 0.22], [0.66, 0.15, 0.14]]),
      ...kwk(3.4, 0.078, 0.065, 'double', 0.66),                                                              // the 8.8 cm Pak 43/3 L/71
    ]),
  };
}), mats, { turretAt: [0.1, 2.05, 1.88], gunAt: [0, 0, 0.12], muzzle: 4.46, arc: 0.2 });

// ---------------------------------------------------------------- Tiger I chassis (Tiger I, Sturmtiger)

function tigerChassis({ cheeks = true } = {}) {
  const zs = Array.from({ length: 8 }, (_, k) => 1.8 - k * 0.514);
  const r = running({ tx: 1.415, zs, wr: 0.4, spr: { z: 2.82, y: 0.86, r: 0.42 }, idl: { z: -2.92, y: 0.74, r: 0.34 },
    sag: true, width: 0.725, wheelW: 0.2, rows: 0.17, hw: 1.02, teeth: 18 });
  return { ...r, parts: [
    ...r.parts,
    ...pair((s) => zs.map((z) => P.box(0.08, 0.09, 0.42, { x: s * 1.08, y: 0.58, z: z + 0.2, rx: -0.4, color: STEEL }))).flat(),
    // the lower hull; the nose plate
    hullOf([sec(-3.16, 0.6, 1.33, 1.02), sec(-2.95, 0.47, 1.33, 1.02), sec(2.62, 0.47, 1.33, 1.02), sec(2.92, 0.62, 1.3, 1.02), sec(3.16, 1.18, 1.27, 1.02, 0.02)]),
    ...pair((s) => towEye(s * 0.8, 0.78, 3.02)).flat(),
    // the hull sides carried forward over the sprockets, the front mudguards
    ...(cheeks ? pair((s) => sideProfile([[2.48, 1.33], [3.12, 1.33], [3.12, 1.42], [2.48, 1.88]], 0.08, { x: s * 1.74, ...B }, 0.01)) : []),
    ...pair((s) => [P.box(0.72, 0.03, 0.62, { x: s * 1.42, y: 1.3, z: 3.08, rx: 0.12, ...B })]).flat(),
  ] };
}
/** The Tiger's engine deck (z -1.1 back) and tail at `deck`. */
const tigerRear = (deck) => [
  hatchSq(0, deck, -2.0, 1.0, 1.05)[0], P.box(0.18, 0.05, 0.18, { y: deck + 0.04, z: -1.7, color: STEEL }),
  ...pair((s) => [...grille(s * 1.12, deck, -1.45, 0.75, 0.5, 5), ...fan(s * 1.12, deck, -2.2, 0.3), ...grille(s * 1.12, deck, -2.8, 0.75, 0.42, 4)]).flat(),
  // the tail: the two tall exhausts in their sheet guards, the jack, the tow eyes
  ...pair((s) => [P.cyl(0.08, 0.08, 0.75, { x: s * 0.55, y: 1.62, z: -3.25, color: STEEL }, 10), P.box(0.3, 0.55, 0.06, { x: s * 0.55, y: 1.7, z: -3.35, ...B }),
    P.box(0.12, 0.1, 0.12, { x: s * 0.55, y: 1.28, z: -3.2, color: STEEL })]).flat(),
  ...jack(0.0, 1.0, -3.28), ...pair((s) => towEye(s * 0.85, 0.82, -3.16, -1)).flat(),
  ...pair((s) => P.box(0.1, 0.07, 0.04, { x: s * 1.3, y: 1.55, z: -3.17, color: 0x8a2a1a })).flat(),
  // the sides: the tow cables, the tools and the cleaning rods on the roof edges
  ...pair((s) => cable(s * 1.8, 1.62, -0.6, 3.6)).flat(),
  ...tools(-1.6, deck, 0.2, ['shovel', 'axe']), ...tools(1.35, deck, 0.2, ['bar', 'sledge']),
  P.cyl(0.06, 0.06, 2.4, { x: 1.62, y: deck + 0.06, z: -1.6, rx: PI / 2, color: DARK }, 8),
];

// ---------------------------------------------------------------- Tiger I (mid production)

export const buildSowAxTiger = (mats) => rig(once('ax_tiger', () => {
  const ch = tigerChassis(), roof = 1.88;
  const horse = (dw, dz) => [[0, -1.22 + dz], [0.36 - dw, -1.2 + dz], [0.7 - dw, -1.07 + dz], [0.97 - dw, -0.8 + dz], [1.14 - dw, -0.43], [1.2 - dw, 0.0], [1.2 - dw, 0.75], [1.17 - dw, 0.95 - dz], [0, 0.95 - dz]];
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      // the superstructure out over the tracks, its upright front plate
      hullOf([sec(-3.16, 1.33, roof - 0.07, 1.78), sec(-3.0, 1.33, roof, 1.78), sec(2.48, 1.33, roof, 1.78)]),
      ...tigerRear(roof),
      // the front plate: the driver's visor (left), the hull MG ball (right), the headlights; spare links on the nose
      ...visor(-0.6, 1.66, 2.48, 0.45), ...kugel(0.62, 1.58, 2.48),
      ...pair((s) => bosch(s * 1.2, roof, 2.36)).flat(),
      ...spareLinks(0, 0.9, 3.07, 3, 1.4, -1.17, 0.16),
      // the roof: the driver's and radio operator's hatches and periscope
      ...pair((s) => hatchSq(s * 0.62, roof, 2.0, 0.55, 0.55)).flat(), ...periscope(-0.6, roof, 2.36),
      ...aerial(1.25, roof, -0.9, 0.85),
    ]), 1.3, 0.3),
    turret: grime(merge([
      // the horseshoe: one bent plate round the sides and back, upright; the flat front plate
      plates([[0, horse(0, 0)], [0.88, horse(0.03, 0.02)]]),
      ...cupola(-0.5, 0.88, -0.45, 0.33, 0.26, 5),
      ...hatch(0.48, 0.88, 0.18, 0.28), P.box(0.22, 0.1, 0.22, { x: 0.0, y: 0.93, z: 0.45, color: DARK }),
      ...pilze([[0.3, -0.7], [-0.1, 0.6]], 0.88),
      ...pair((s) => smokeCups(s * 1.15, 0.5, 0.88, s)).flat(),
      ...pair((s) => port(s * 1.18, 0.4, -0.2, s)).flat(),
      ...pair((s) => sideLinks(s * 1.22, 0.42, 0.25, 4)).flat(),
      // the stowage bin on the back
      P.box(1.3, 0.48, 0.42, { y: 0.42, z: -1.38, ...B }), P.box(1.32, 0.04, 0.44, { y: 0.67, z: -1.38, color: DARK }),
      P.box(1.9, 0.82, 0.08, { y: 0.44, z: 0.95, ...B }),
    ]), 1.0, 0.0, 0.3),
    gun: merge([
      P.box(1.5, 0.76, 0.22, { z: 0.11, ...B }), ...pair((s) => P.box(0.22, 0.7, 0.14, { x: s * 0.86, z: 0.08, ry: s * 0.3, ...B })).flat(), // the wide mantlet
      P.cyl(0.17, 0.19, 0.5, { z: 0.45, rx: PI / 2, ...B }, 14),                                             // the gun's armoured sleeve
      ...kwk(3.17, 0.075, 0.064, 'double', 0.68),                                                             // the 8.8 cm KwK 36 L/56
      P.cyl(0.04, 0.04, 0.06, { x: -0.45, y: 0.08, z: 0.24, rx: PI / 2, color: 0x141812 }, 8),
      ...[0.36, 0.5].map((x) => P.cyl(0.04, 0.04, 0.04, { x, y: 0.18, z: 0.23, rx: PI / 2, color: GLASS }, 8)),
    ]),
  };
}), mats, { turretAt: [0, 1.88, 0.05], gunAt: [0, 0.44, 0.99], muzzle: 4.25 });

// ---------------------------------------------------------------- Sturmtiger: the 38 cm rocket mortar, the crane

export const buildSowAxSturmtiger = (mats) => rig(once('ax_sturmtiger', () => {
  const ch = tigerChassis({ cheeks: false }), deck = 1.88, roof = 2.78;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      hullOf([sec(-3.16, 1.33, deck - 0.07, 1.78), sec(-3.0, 1.33, deck, 1.78), sec(-0.7, 1.33, deck, 1.78)]),
      // the casemate: the 45° front plate, sides sloped in, the upright back
      plates([[1.33, [[0, -0.72], [1.78, -0.72], [1.78, 2.88], [0, 2.88]]],
        [roof, [[0, -0.72], [1.52, -0.72], [1.52, 1.45], [0, 1.45]]]]),
      ...visor(-0.75, 1.75, 2.46, 0.4), ...kugel(0.95, 1.7, 2.5, 0.78),
      // the roof: the loading hatch (right front), the commander's hatch and periscope, the close-defence weapon
      ...hatchSq(0.6, roof, 0.55, 0.95, 0.95), ...hatch(-0.65, roof, -0.15, 0.27), ...periscope(-0.65, roof, 0.35),
      ...ndw(0.0, roof, -0.3), P.box(0.25, 0.08, 0.25, { x: -0.2, y: roof + 0.04, z: 0.85, color: DARK }),
      // the loading crane on the back right corner: the post, the jib, the hoist and its hook
      P.cyl(0.08, 0.1, 0.2, { x: 1.25, y: roof + 0.1, z: -0.5, color: STEEL }, 10),
      P.cyl(0.05, 0.05, 0.75, { x: 1.25, y: roof + 0.5, z: -0.5, color: STEEL }, 8),
      P.box(0.07, 0.07, 1.35, { x: 1.25, y: roof + 0.82, z: -0.0, rx: 0.25, color: STEEL }),
      P.cyl(0.012, 0.012, 0.5, { x: 1.25, y: roof + 0.68, z: 0.6, color: STEEL }, 5), P.torus(0.05, 0.015, { x: 1.25, y: roof + 0.4, z: 0.6, color: STEEL }, 8),
      ...tigerRear(deck),
      ...aerial(-1.2, roof, -0.5, 0.8),
    ]), 1.3, 0.3),
    turret: grime(merge([P.cyl(0.48, 0.52, 0.14, { z: -0.04, rx: PI / 2 - 0.78, ...B }, 20)]), 0.9, 0, 0.3), // the ball mount's collar in the front plate
    gun: merge([
      P.cyl(0.36, 0.38, 0.3, { z: 0.12, rx: PI / 2, ...B }, 18),                                              // the ball mount
      P.cyl(0.27, 0.29, 0.62, { z: 0.55, rx: PI / 2, ...B }, 18),                                             // the 38 cm RW 61's short tube…
      P.cyl(0.3, 0.3, 0.08, { z: 0.9, rx: PI / 2, ...B }, 18),
      P.cyl(0.19, 0.19, 0.02, { z: 0.945, rx: PI / 2, color: 0x141812 }, 16),
      ...Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * PI * 2; return P.cyl(0.018, 0.018, 0.02, { x: Math.sin(a) * 0.245, y: Math.cos(a) * 0.245, z: 0.945, rx: PI / 2, color: 0x141812 }, 6); }), // …the ring of vent holes
    ]),
  };
}), mats, { turretAt: [0.15, 2.0, 2.18], gunAt: [0, 0, 0.12], muzzle: 0.95, arc: 0.1 });

// ---------------------------------------------------------------- Tiger II (Henschel turret)

export const buildSowAxTiger2 = (mats) => rig(once('ax_tiger2', () => {
  const zs = Array.from({ length: 9 }, (_, k) => 2.06 - k * 0.515);
  const r = running({ tx: 1.48, zs, wr: 0.4, spr: { z: 3.1, y: 0.9, r: 0.44 }, idl: { z: -3.22, y: 0.8, r: 0.36 },
    sag: true, width: 0.8, wheelW: 0.22, rows: 0.18, hw: 1.04, teeth: 18 });
  const roof = 2.03;
  return {
    gear: r.gear, wheel: r.wheel,
    hull: grime(merge([
      ...r.parts,
      ...pair((s) => zs.map((z) => P.box(0.08, 0.09, 0.42, { x: s * 1.1, y: 0.6, z: z + 0.2, rx: -0.4, color: STEEL }))).flat(),
      hullOf([sec(-3.6, 0.6, 1.35, 1.04), sec(-3.3, 0.5, 1.35, 1.04), sec(3.0, 0.5, 1.6, 1.04), sec(3.25, 0.5, 1.39, 1.04), sec(3.69, 1.0, 1.05, 1.04, 0.02)]),
      hullOf([slope(-3.69, 1.35, 1.45, 1.88, 1.85), slope(-3.45, 1.35, roof, 1.88, 1.6), slope(2.48, 1.35, roof, 1.88, 1.6), slope(3.0, 1.35, 1.6, 1.88, 1.82)]),
      ...pair((s) => towEye(s * 0.78, 0.88, 3.55)).flat(),
      ...pair((s) => [P.box(0.82, 0.03, 0.35, { x: s * 1.48, y: 1.34, z: 3.2, ...B }), P.box(0.82, 0.03, 0.3, { x: s * 1.48, y: 1.28, z: 3.5, rx: 0.4, ...B })]).flat(),
      // the glacis' bow MG ball; the roof: hatches and periscopes over the driver and radio operator
      ...kugel(0.65, 1.62, 2.98, 0.87),
      ...pair((s) => hatchSq(s * 0.6, roof, 2.05, 0.55, 0.6)).flat(), ...pair((s) => periscope(s * 0.6, roof, 2.42)).flat(),
      ...bosch(-0.85, roof, 2.35),
      // the engine deck: the hatch, the fans, the grilles
      hatchSq(0, roof, -2.25, 1.0, 1.05)[0], ...pair((s) => [...fan(s * 0.9, roof, -2.7, 0.3), ...fan(s * 0.9, roof, -1.95, 0.28), ...grille(s * 0.9, roof, -1.35, 0.6, 0.35, 4)]).flat(),
      // the tail: the two exhausts, the jack, the tow eyes
      ...pair((s) => [P.cyl(0.08, 0.08, 0.75, { x: s * 0.5, y: 1.62, z: -3.74, color: STEEL }, 10), P.box(0.12, 0.1, 0.2, { x: s * 0.5, y: 1.3, z: -3.66, color: STEEL })]).flat(),
      ...jack(0, 1.0, -3.66), ...pair((s) => towEye(s * 0.8, 0.82, -3.6, -1)).flat(),
      // the sides: tow cables, the tools, the cleaning rods; the narrow Schürzen along the sponsons
      ...pair((s) => cable(s * 1.76, 1.72, -0.6, 3.8)).flat(),
      ...tools(-1.55, roof, -0.4, ['shovel', 'axe']), ...tools(1.3, roof, 0.3, ['bar']),
      P.cyl(0.06, 0.06, 2.5, { x: 1.45, y: roof + 0.06, z: -1.0, rx: PI / 2, color: DARK }, 8),
      ...pair((s) => schuerzen(s * 1.9, 1.36, -3.1, 2.75, 0.35, 8, s * 1.85)).flat(),
      ...aerial(-1.2, roof, -1.75, 0.85),
    ]), 1.3, 0.3),
    turret: grime(merge([
      plates([[0, [[0, -2.1], [1.08, -2.1], [1.25, -1.6], [1.25, 0.95], [0.9, 1.3], [0, 1.3]]],
        [0.9, [[0, -1.98], [0.8, -1.98], [0.92, -1.5], [0.92, 0.85], [0.62, 1.14], [0, 1.14]]]]),
      ...cupola(-0.55, 0.9, -0.35, 0.33, 0.22, 7),
      ...hatch(0.5, 0.9, -0.55, 0.27), ...ndw(0.3, 0.9, -1.2), ...pilze([[-0.4, 0.55], [0.4, 0.55], [0.0, -1.6]], 0.9),
      P.cyl(0.36, 0.36, 0.06, { y: 0.45, z: -2.11, rx: PI / 2, color: DARK }, 16),                            // the big rear hatch
      ...pair((s) => sideLinks(s * 1.11, 0.45, -0.75, 6, s * 0.36)).flat(),                                // spare links on the turret sides
      ...pair((s) => port(s * 1.1, 0.35, 0.55, s)).flat(),
      P.box(1.1, 0.72, 0.1, { y: 0.45, z: 1.22, rx: -0.17, ...B }),
    ]), 1.0, 0.0, 0.3),
    gun: merge([
      bell([[-0.05, 0.52, 0.42], [0.3, 0.44, 0.36], [0.55, 0.28, 0.24], [0.68, 0.17, 0.15]]),                // the 'Saukopf'
      ...kwk(4.4, 0.08, 0.065, 'double', 0.68),                                                              // the 8.8 cm KwK 43 L/71
      P.cyl(0.035, 0.035, 0.06, { x: 0.32, y: 0.0, z: 0.25, rx: PI / 2, color: 0x141812 }, 8),
    ]),
  };
}), mats, { turretAt: [0, 2.03, -0.15], gunAt: [0, 0.44, 1.27], muzzle: 5.48 });

// ---------------------------------------------------------------- Maus: 188 tonnes, the turret at the back

export const buildSowAxMaus = (mats) => rig(once('ax_maus', () => {
  const zs = Array.from({ length: 24 }, (_, k) => 3.45 - k * 0.3);
  const r = running({ tx: 1.18, zs, wr: 0.28, spr: { z: -3.98, y: 0.82, r: 0.45 }, idl: { z: 3.98, y: 0.82, r: 0.44 },
    rollers: [2.4, 0.8, -0.8, -2.4].map((z) => ({ z, y: 1.12, r: 0.13 })), width: 1.1, wheelW: 0.22, rows: 0.24, hw: 0.6, teeth: 20, pitch: 0.2 });
  const roof = 2.25, hw = 1.835;
  return {
    gear: r.gear, wheel: r.wheel,
    hull: grime(merge([
      ...r.parts,
      hullOf([sec(-4.4, 0.55, 1.4, 0.6), sec(-4.1, 0.45, 1.4, 0.6), sec(4.1, 0.45, 1.4, 0.6), sec(4.5, 0.9, 1.4, 0.6)]),
      // the hull: the sides carried down over the tracks as skirts, the glacis and nose, the sloped tail
      hullOf([[-4.52, [[0, 1.0], [hw, 1.0], [hw, 1.65], [hw - 0.04, 1.7], [0, 1.7]]], [-4.2, [[0, 0.55], [hw, 0.55], [hw, roof - 0.04], [hw - 0.04, roof], [0, roof]]],
        [3.35, [[0, 0.55], [hw, 0.55], [hw, roof - 0.04], [hw - 0.04, roof], [0, roof]]], [4.52, [[0, 1.15], [hw, 1.15], [hw, 1.47], [hw - 0.04, 1.5], [0, 1.5]]]]),
      hullOf([sec(3.9, 0.55, 1.55, 1.2), sec(4.55, 0.95, 1.45, 1.2, 0.02)]),
      ...pair((s) => [4.0, 2.0, 0.0, -2.0, -3.6].map((z) => P.cyl(0.12, 0.12, 0.05, { x: s * (hw + 0.01), y: 0.8, z, rz: PI / 2, color: DARK }, 12))).flat(), // the skirts' access ports
      ...pair((s) => [P.box(0.12, 0.35, 0.4, { x: s * 1.3, y: 1.1, z: 4.52, ...B }), P.cyl(0.08, 0.08, 0.14, { x: s * 1.3, y: 1.05, z: 4.6, rz: PI / 2, color: 0x141812 }, 8)]).flat(), // the big tow eyes
      // the roof: the driver's and radio operator's hatches and periscopes, the engine's grilles and fans ahead of the turret
      ...pair((s) => [...hatch(s * 0.75, roof, 2.8, 0.28), ...periscope(s * 0.75, roof, 3.2)]).flat(),
      ...pair((s) => [...grille(s * 0.95, roof, 1.8, 1.0, 0.9, 6), ...fan(s * 0.95, roof, 0.85, 0.36)]).flat(),
      hatchSq(0, roof, 1.4, 0.7, 1.6)[0],
      ...pair((s) => cable(s * (hw + 0.03), 1.95, 0.8, 4.2)).flat(),
      ...tools(-1.6, roof, -3.6, ['shovel', 'axe', 'bar']),
      ...pair((s) => towEye(s * 1.1, 1.2, -4.45, -1)).flat(), ...jack(0, roof, -3.95),
    ]), 1.4, 0.3),
    turret: grime(merge([
      // the turret: its rounded front faceted in plates, near-upright sides, flat roof
      plates([[0, [[0, -1.95], [1.3, -1.95], [1.52, -1.7], [1.56, 0.5], [1.46, 1.12], [1.2, 1.55], [0.72, 1.82], [0, 1.9]]],
        [1.3, [[0, -1.82], [1.15, -1.82], [1.35, -1.6], [1.38, 0.45], [1.29, 0.98], [1.06, 1.36], [0.62, 1.6], [0, 1.67]]]]),
      ...pair((s) => [P.cyl(0.15, 0.15, 0.35, { x: s * 1.45, y: 1.05, z: 0.75, rz: PI / 2, ...B }, 12), P.cyl(0.08, 0.08, 0.02, { x: s * 1.63, y: 1.05, z: 0.75, rz: PI / 2, color: GLASS }, 10)]).flat(), // the rangefinder's ears
      ...hatch(-0.6, 1.3, -0.5, 0.3), ...hatch(0.6, 1.3, -0.7, 0.3), ...periscope(-0.6, 1.3, 0.0), ...periscope(0.25, 1.3, 0.5),
      ...ndw(0.0, 1.3, -1.2), ...pilze([[0.9, 0.5], [-0.9, 0.5], [0, -1.6]], 1.3),
      P.cyl(0.4, 0.4, 0.06, { y: 0.6, z: -1.96, rx: PI / 2, color: DARK }, 16),
      ...aerial(1.0, 1.3, -1.5, 0.85),
    ]), 1.1, 0.0, 0.3),
    gun: merge([
      P.box(1.3, 0.85, 0.3, { z: 0.05, ...B }), P.cyl(0.24, 0.26, 0.5, { z: 0.45, rx: PI / 2, ...B }, 16),    // the gun's collar and sleeve
      ...kwk(4.6, 0.1, 0.085, '', 0.65),                                                                      // the 12.8 cm KwK 44
      P.cyl(0.11, 0.11, 0.35, { x: -0.36, y: 0.05, z: 0.35, rx: PI / 2, ...B }, 12), ...kwk(2.1, 0.06, 0.055, '', 0.5).map((g) => g.translate(-0.36, 0.05, 0)), // the coaxial 7.5 cm
    ]),
  };
}), mats, { turretAt: [0, 2.25, -1.55], gunAt: [0, 0.62, 1.88], muzzle: 5.25 });

// ---------------------------------------------------------------- Wespe: the 10.5 cm leFH 18 on the Panzer II

export const buildSowAxWespe = (mats) => rig(once('ax_wespe', () => {
  const ch = pz2Chassis({ rollers: [1.0, 0.0, -1.0] }), deck = 1.25;
  const box = [[-1.0, -0.15], [1.0, -0.15], [1.08, -1.0], [1.05, -2.35], [-1.05, -2.35], [-1.08, -1.0]];
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      hullOf([sec(-2.4, 0.98, deck - 0.05, 1.0), sec(-2.25, 0.98, deck, 1.0), sec(1.25, 0.98, deck, 1.0), sec(1.55, 0.98, deck, 0.7)]),
      // the driver's armoured box at the front, the engine deck's grilles in the middle
      plates([[deck, [[0, 1.05], [0.7, 1.05], [0.7, 1.55], [0, 1.55]]], [1.6, [[0, 1.08], [0.55, 1.08], [0.55, 1.42], [0, 1.42]]]]).translate(-0.3, 0, 0),
      ...visor(-0.3, 1.45, 1.48, 0.32),
      ...pair((s) => grille(s * 0.45, deck, 0.45, 0.6, 0.7, 5)).flat(),
      ...pair((s) => [...bosch(s * 0.62, 0.99, 1.95)]).flat(), ...notek(0.85, 0.99, 2.05),
      // the open fighting compartment at the back: thin plates sloped in, the floor
      ...walls(box, deck, 0.72, 0.28, 0.04),
      P.box(1.95, 0.03, 2.1, { y: deck + 0.02, z: -1.25, color: DARK }),
      ...[0, 1, 2].map((k) => P.box(0.3, 0.32, 0.5, { x: 0.78, y: deck + 0.17, z: -1.1 - k * 0.45, color: 0x4a4c38 })), // the ammunition racks
      ...jerrycan(-0.85, deck, -2.15), ...tools(-1.08, 0.99, 0.7, ['shovel']),
      P.cyl(0.11, 0.11, 0.9, { x: -0.15, y: 0.85, z: -2.52, rz: PI / 2, color: STEEL }, 10), ...pair((s) => towEye(s * 0.55, 0.6, -2.4, -1)).flat(),
      ...aerial(-0.95, deck + 0.7, -0.4, 0.7),
    ]), 1.0, 0.25),
    turret: grime(merge([
      P.cyl(0.35, 0.4, 0.3, { y: 0.15, color: DARK }, 12), P.box(0.5, 0.35, 0.6, { y: 0.35, z: 0.05, color: DARK }),        // the pedestal and the cradle's trunnions
    ]), 0.8, 0, 0.3),
    gun: merge([
      P.box(0.38, 0.32, 0.9, { z: -0.1, color: DARK }), P.cyl(0.07, 0.07, 1.1, { y: 0.15, z: 0.2, rx: PI / 2, ...B }, 10),  // the breech and the recuperator over the barrel
      ...kwk(2.4, 0.07, 0.06, '', 0.3),
      P.cyl(0.1, 0.1, 0.36, { z: 2.86, rx: PI / 2, ...B }, 12), ...pair((s) => P.box(0.06, 0.16, 0.3, { x: s * 0.12, z: 2.86, ...B })).flat(), // the muzzle brake
    ]),
  };
}), mats, { turretAt: [0, 1.25, -1.0], gunAt: [0, 0.45, 0.1], muzzle: 3.05, arc: 0.3 });

// ---------------------------------------------------------------- Hummel: the 15 cm sFH 18 on the Panzer III/IV chassis

export const buildSowAxHummel = (mats) => rig(once('ax_hummel', () => {
  const ch = pz4Chassis(), deck = 1.72;
  return {
    gear: ch.gear, wheel: ch.wheel,
    hull: grime(merge([
      ...ch.parts,
      hullOf([sec(-2.95, 1.12, deck - 0.07, 1.2), sec(-2.75, 1.12, deck, 1.2), sec(2.05, 1.12, deck, 1.2)]),
      // the driver's cab across the front, the radio operator's beside it
      plates([[deck, [[0, 1.25], [1.2, 1.25], [1.2, 2.05], [0, 2.05]]], [2.2, [[0, 1.25], [1.1, 1.25], [1.1, 1.85], [0, 1.9]]]]),
      ...visor(-0.55, 1.98, 1.97, 0.38), ...visor(0.55, 1.98, 1.97, 0.38),
      ...pair((s) => hatchSq(s * 0.55, 2.2, 1.55, 0.5, 0.45)).flat(),
      // the engine in the middle: the grilles, the exhausts out of the sides
      ...pair((s) => grille(s * 0.5, deck, 0.8, 0.7, 0.6, 5)).flat(),
      ...pair((s) => [P.cyl(0.12, 0.12, 0.6, { x: s * 1.32, y: 1.5, z: 0.8, rx: PI / 2, color: STEEL }, 10), P.box(0.15, 0.08, 0.12, { x: s * 1.26, y: 1.5, z: 0.8, color: STEEL })]).flat(),
      // the open fighting compartment: a low front plate sloped well back, the side plates stepping down in a long slope
      // toward it from the tall upright rear, the floor; the rear doors
      (() => { const g = P.box(2.81, 0.6, 0.05, B); g.translate(0, 0.3, 0); g.rotateX(-0.55); return g.translate(0, deck, 0.35); })(),
      ...pair((s) => sideProfile([[0.37, 0], [0.04, 0.51], [-1.2, 1.2], [-2.95, 1.2], [-2.95, 0]], 0.05, { ...B, x: s * 1.38, y: deck, rz: s * 0.06 }, 0)).flat(),
      P.box(2.81, 1.2, 0.05, { ...B, y: deck + 0.6, z: -2.95 }),
      P.box(2.7, 0.03, 3.2, { y: deck + 0.02, z: -1.3, color: DARK }),
      P.box(1.0, 0.5, 0.04, { y: deck + 0.35, z: -2.98, color: DARK }),
      ...[0, 1, 2, 3].map((k) => P.box(0.36, 0.42, 0.5, { x: 1.0, y: deck + 0.21, z: -0.5 - k * 0.55, color: 0x4a4c38 })),
      ...[0, 1, 2].map((k) => P.box(0.36, 0.42, 0.5, { x: -1.0, y: deck + 0.21, z: -1.0 - k * 0.55, color: 0x4a4c38 })),
      // the travel lock on the nose, folded down; the tail as the Panzer IV's
      P.box(0.08, 0.08, 0.6, { y: 1.25, z: 2.38, rx: 0.3, color: STEEL }),
      P.cyl(0.16, 0.16, 0.75, { x: -0.38, y: 0.92, z: -3.1, rz: PI / 2, color: STEEL }, 12), ...pair((s) => towEye(s * 0.72, 0.72, -2.95, -1)).flat(),
      ...bosch(-0.95, 1.15, 2.4), ...notek(0.95, 1.15, 2.5),
      ...tools(-1.4, 1.15, 1.5, ['shovel', 'axe']), ...jack(1.05, 1.15, 2.6),
      ...aerial(-1.25, deck + 1.0, -1.4, 0.7),
    ]), 1.25, 0.3),
    turret: grime(merge([
      P.cyl(0.45, 0.5, 0.35, { y: 0.17, color: DARK }, 14), P.box(0.75, 0.42, 0.75, { y: 0.45, z: 0.05, color: DARK }),
      ...pair((s) => P.cyl(0.08, 0.08, 0.7, { x: s * 0.42, y: 0.55, z: 0.25, rx: 1.2, ...B }, 8)).flat(),                // the equilibrators
    ]), 0.8, 0, 0.3),
    gun: merge([
      P.box(0.5, 0.45, 1.1, { z: -0.1, color: DARK }),                                                        // the breech ring and the cradle
      P.cyl(0.09, 0.09, 1.6, { y: 0.2, z: 0.5, rx: PI / 2, ...B }, 10), P.cyl(0.08, 0.08, 1.5, { y: -0.18, z: 0.45, rx: PI / 2, ...B }, 10), // the recoil cylinders
      ...kwk(4.15, 0.1, 0.085, '', 0.4), P.cyl(0.1, 0.1, 0.12, { z: 4.5, rx: PI / 2, ...B }, 12),         // the 15 cm sFH 18/1 L/30
    ]),
  };
}), mats, { turretAt: [0, 1.72, -1.1], gunAt: [0, 0.72, 0.15], muzzle: 4.56, arc: 0.3 });
