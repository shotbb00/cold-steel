// State of War: 1942's own armour for the Allies (US and British) at full detail, each from its real dimensions
// and shapes (z forward, y up, x to the vehicle's right, the ground at y = 0): hulls and turrets as faceted plates
// or castings (cast turrets near-upright with a flat roof, never domes), tracks laid as a belt round the real wheel
// layout, and the fittings that make each one read as itself. The pilot builders (sow42Tanks.js) are copied in here
// and refined; the vehicles sharing a chassis (the Sherman's, the M3's, the Valentine's, the Crusader's, the
// half-track's) share its builder.
import { P, merge, pair, grime } from '../units/geometry.js';
import { stationHull, roadWheelGeometry } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { vehicle, wheeled } from './support.js';
import {
  STEEL, DARK, GLASS, WOOD, CANVAS, C, trackBelt, sprocket, hatch, hatchSq, periscope, headlight, shackle, tools,
  spareLinks, grille, exhaust, heavyMG, mgBall, rail, roll, aerial, jerrycan, eyes,
} from './sow42Detail.js';

const BODY = 0x6a6a4a, RED = 0x8a2a1a, AMMO = 0x4a4c38, PI = Math.PI, HP = PI / 2;
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const cam = (o = {}) => ({ color: BODY, ...C, ...o });
/** A camouflaged box / cylinder. */
const B = (w, h, d, o) => P.box(w, h, d, cam(o));
const Bc = (rt, rb, h, o, n = 12) => P.cyl(rt, rb, h, cam(o), n);
/** A hull or superstructure from stations [z, [[x, y], …]] (the +x half, bottom centre to top centre). */
const hullOf = (stations) => stationHull(stations, cam());
/** A cast turret as the real ones are: near-upright sides, a flat roof, only the top edge rounded off (not a
 * dome). sections: [[z, halfWidth, height], …] front to back. */
const castBox = (sections) => stationHull(sections.map(([z, w, h]) => [z, [[0, 0], [w, 0], [w * 0.985, h * 0.6], [w * 0.95, h * 0.84], [w * 0.88, h * 0.96], [w * 0.8, h], [0, h]]]), cam());
/** A casting with its bottom at b: [[z, halfWidth, top, bottom], …]; translate the result for one off-centre. */
const castLump = (sections) => stationHull(sections.map(([z, w, h, b]) => [z, [[0, b], [w, b], [w * 0.985, b + (h - b) * 0.6], [w * 0.93, b + (h - b) * 0.86], [w * 0.82, h], [0, h]]]), cam());
/** A welded plate turret: sections [[z, halfWidth, height, inset at the top], …] front to back, sides sloping in. */
const plateBox = (sections) => stationHull(sections.map(([z, w, h, k = 0.15]) => [z, [[0, 0], [w, 0], [w - k, h], [0, h]]]), cam());
/** A barrel along +z from z0, len long, radius r0 at the breech end, r1 at the muzzle. */
const barrel = (z0, len, r0, r1 = r0, o = {}) => P.cyl(r1, r0, len, cam({ ...o, z: z0 + len / 2, rx: HP }), 12);
/** A muzzle brake at z: 'double' baffle (two blocks, ports between), 'single', or a 'can' (a plain sleeve). */
const brake = (z, r, kind = 'double', o = {}) => kind === 'double'
  ? [P.cyl(r * 1.15, r * 1.15, r * 5, { ...o, z: z + r * 1.6, rx: HP, color: STEEL }, 10), ...[0, 3.2].map((d) => P.box(r * 3.4, r * 2.5, r * 1.5, { ...o, z: z + r * d, color: STEEL }))]
  : kind === 'single' ? [P.cyl(r * 1.2, r * 1.2, r * 3.2, { ...o, z: z + r * 1.2, rx: HP, color: STEEL }, 10), P.box(r * 3.2, r * 1.6, r * 1.8, { ...o, z: z + r * 1.4, color: STEEL })]
    : [P.cyl(r * 1.45, r * 1.45, r * 3, { ...o, z: z + r * 1.4, rx: HP, color: STEEL }, 12)];
/** Rivet heads in a row along z on a side facing x (s: which side), or along x on a face. */
const rivetsZ = (x, y, z0, z1, n) => Array.from({ length: n }, (_, k) => P.sphere(0.025, cam({ x, y, z: z0 + ((z1 - z0) * k) / (n - 1), sx: 0.6 }), 5, 3));
const rivetsX = (x0, x1, y, z, n) => Array.from({ length: n }, (_, k) => P.sphere(0.025, cam({ x: x0 + ((x1 - x0) * k) / (n - 1), y, z, sz: 0.6 }), 5, 3));
/** A dark opening (an open hatch, an open compartment's floor seen from above). */
const hole = (w, d, o) => P.box(w, 0.02, d, { ...o, color: 0x1c1d18 });

/**
 * Open-topped walls: thin plates standing on the outline poly [[x, z], …] (plan, any winding) from y0, h high,
 * leaning in by `lean` (radians, one or one per edge).
 */
function walls(poly, h, lean = 0, y0 = 0, t = 0.045) {
  const n = poly.length, cx = poly.reduce((a, p) => a + p[0], 0) / n, cz = poly.reduce((a, p) => a + p[1], 0) / n;
  return poly.map((p, i) => {
    const q = poly[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], L = Math.hypot(ex, ez);
    const ry = Math.atan2(ex, ez), nx = Math.cos(ry), nz = -Math.sin(ry), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    const inw = nx * (cx - mx) + nz * (cz - mz) > 0 ? 1 : -1;
    const a = Array.isArray(lean) ? lean[i] : lean, hh = h / Math.cos(a), sh = (Math.sin(a) * hh) / 2;
    return B(t, hh, L + t * 1.5, { x: mx + inw * nx * sh, y: y0 + h / 2, z: mz + inw * nz * sh, ry, rz: inw > 0 ? -a : a });
  });
}

/** A side wall with a shaped top edge: a thin plate at x through stations [[z, bottom, top], …] front to back. */
const sideWall = (x, st, t = 0.045) => stationHull(st.map(([z, b, h]) => [z, [[0, b], [t / 2, b], [t / 2, h], [0, h]]]), cam()).translate(x, 0, 0);

/**
 * Running gear: road wheels at z (front to back) on both sides at ±tx, the front and rear wheel {z, y, r, teeth}
 * (the toothed one drives), return rollers [{z, y, r}] or, with `sag`, the top run lying on the road wheels.
 * Returns { gear, wheel, parts } (the parts: tracks, sprocket, idler, rollers and their stub axles).
 */
function running({ tx, wheels, wr, wy = wr + 0.05, front, rear, rollers = [], sag = false, width = 0.42, pitch = 0.16, wheelW = width * 0.85, tyre = 0.14, extra = [] }) {
  const ring = (z) => ({ z, y: wy, r: wr + 0.03 });
  const belt = [rear, ...extra.filter((e) => e.z < 0), ...wheels.slice().reverse().map(ring), ...extra.filter((e) => e.z > 0), front, ...(sag ? wheels.map(ring) : rollers)];
  return {
    gear: { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr },
    wheel: roadWheelGeometry(wr, wheelW, DARK, 0, tyre),
    parts: [
      ...pair((s) => trackBelt(s * tx, belt, { width, pitch })).flat(),
      ...pair((s) => [front, rear, ...extra].flatMap((w) => [...sprocket(s * tx, w.y, w.z, w.r, width * 0.85, w.teeth || 0),
        P.cyl(w.r * 0.25, w.r * 0.25, 0.5, { x: s * (tx - 0.3), y: w.y, z: w.z, rz: HP, color: STEEL }, 8)])).flat(),
      ...pair((s) => rollers.flatMap((r) => [P.cyl(r.r * 0.85, r.r * 0.85, width * 0.62, { x: s * tx, y: r.y, z: r.z, rz: HP, color: DARK }, 10),
        P.cyl(0.04, 0.04, 0.5, { x: s * (tx - 0.3), y: r.y, z: r.z, rz: HP, color: STEEL }, 6)])).flat(),
    ],
  };
}
/** Torsion-bar wheel arms: from each road wheel's hub forward (or back, dir) and in to the hull. */
const arms = (tx, wheels, wy, dir = 1, inset = 0.24) => pair((s) => wheels.flatMap((z) => [
  P.box(0.1, 0.09, 0.42, { x: s * (tx - inset), y: wy + 0.1, z: z + dir * 0.17, rx: dir * -0.45, color: STEEL }),
  P.cyl(0.07, 0.07, 0.2, { x: s * (tx - inset - 0.05), y: wy + 0.18, z: z + dir * 0.34, rz: HP, color: DARK }, 8),
])).flat();

// ================================================================ the Sherman's and the M3's chassis (VVSS)

/** Vertical volute spring bogies (two wheels each), the return roller on top (M3, `top`) or trailing (Sherman). */
function vvss({ tx = 1.055, bogies = [1.45, 0, -1.45], wr = 0.254, front = { z: 2.42, y: 0.86, r: 0.34, teeth: 13 }, rear = { z: -2.45, y: 0.5, r: 0.27 }, top = false, width = 0.42 } = {}) {
  const wheels = bogies.flatMap((c) => [c + 0.3, c - 0.3]);
  const rz = top ? 0 : -0.12, ry = top ? 0.99 : 0.92;
  const g = running({ tx, wheels, wr, front, rear, rollers: bogies.map((c) => ({ z: c + rz, y: ry, r: 0.13 })), width, wheelW: 0.36 });
  g.parts.push(...pair((s) => bogies.flatMap((c) => [
    P.box(0.3, 0.3, 0.5, { x: s * (tx - 0.05), y: 0.72, z: c, color: DARK }),
    ...[-0.12, 0.12].map((d) => P.cyl(0.07, 0.08, 0.26, { x: s * tx, y: 0.6, z: c + d, color: STEEL }, 8)),     // the volute springs
    P.box(0.08, 0.06, 0.62, { x: s * (tx + 0.17), y: 0.42, z: c, color: STEEL }),                               // the wheel arms
    P.box(0.1, top ? 0.2 : 0.08, top ? 0.12 : 0.3, { x: s * tx, y: top ? 0.86 : 0.88, z: c + (top ? 0 : -0.05), color: STEEL }), // the roller's bracket
    P.box(0.3, 0.2, 0.2, { x: s * (tx - 0.32), y: 0.78, z: c, color: DARK }),                                  // bolted to the hull
  ])).flat());
  return g;
}

/** The lower hull between the tracks with the nose's cast transmission cover; `three`: the M3's bolted three-piece one. */
function vvssLower({ top = 1.1, rear = -2.85, three = false, nose = 2.64 } = {}) {
  const lower = (z, t, b, w = 0.82) => [z, [[0, b], [w, b], [w, t], [0, t]]];
  return [
    hullOf([lower(rear, top, 0.48), lower(nose - 0.44, top, 0.42), lower(nose - 0.19, top - 0.12, 0.4, 0.78), lower(nose - 0.04, top - 0.32, 0.44, 0.74), lower(nose, top - 0.5, 0.5, 0.7)]),
    ...(three
      ? [-0.38, 0.38].flatMap((x) => [B(0.07, 0.06, 0.62, { x, y: top - 0.1, z: nose - 0.22, rx: -0.75 }), B(0.07, 0.06, 0.4, { x, y: top - 0.42, z: nose - 0.02, rx: -1.35 })])
      : [-0.55, 0, 0.55].map((x) => P.box(0.05, 0.04, 0.5, { x, y: top - 0.13, z: nose - 0.22, rx: -0.75, color: STEEL }))),
    ...pair((s) => shackle(s * 0.55, 0.55, nose + 0.02)).flat(),
  ];
}

/** The Sherman's upper hull: welded (47° glacis, M4A3) or cast with rounded edges (M4A1, the Ram's). */
function shermanUpper({ cast = false, roof = 1.92, w = 1.31, floor = 1.1, front = 2.2, back = -2.93 } = {}) {
  if (!cast) {
    const upper = (z, top) => [z, [[0, floor], [w, floor], [w, top - 0.05], [w - 0.05, top], [0, top]]];
    return hullOf([upper(back, 1.62), upper(back + 0.15, roof), upper(front - 1.08, roof), upper(front, floor + 0.02)]);
  }
  const up = (z, top, ww = w) => [z, [[0, floor], [ww, floor], [ww, Math.max(floor + 0.02, top - 0.24)], [ww - 0.06, Math.max(floor + 0.03, top - 0.08)], [ww - 0.2, top], [0, top]]];
  return hullOf([up(back, 1.62), up(back + 0.18, roof), up(front - 1.25, roof), up(front - 0.75, roof - 0.2, w - 0.03), up(front - 0.3, floor + 0.38, w - 0.08), up(front, floor + 0.04, w - 0.14)]);
}

/** The Sherman (M4A3, or the cast M4A1): hull parts; the gear comes from vvss(). */
function shermanHull({ cast = false, roof = 1.92, deck = true, appliqué = true } = {}) {
  const tx = 1.055;
  return [
    ...vvssLower(),
    shermanUpper({ cast, roof }),
    // the driver's and the bow gunner's hatches, their periscopes; the bow MG; the lights and their guards
    ...pair((s) => [...hatchSq(s * 0.5, roof, 0.92, 0.55, 0.42), ...periscope(s * 0.5, roof + 0.05, 1.04)]).flat(),
    ...(cast ? pair((s) => B(0.5, 0.18, 0.36, { x: s * 0.5, y: roof - 0.05, z: 1.22, rx: 0.5 })).flat() : []), // the M4A1's hoods over them
    ...mgBall(0.5, 1.6, cast ? 1.6 : 1.55, 0.82),
    ...pair((s) => headlight(s * 0.95, 1.62, 1.6)).flat(),
    P.cyl(0.06, 0.06, 0.12, { x: -0.65, y: 1.78, z: 1.38, rx: HP, color: STEEL }, 10),                     // the siren
    ...spareLinks(0, 1.5, 1.72, 4, 0.42, 0.64),                                                              // spare track blocks on the glacis
    // the fenders and sand shields front and back
    ...pair((s) => [B(0.46, 0.03, 0.55, { x: s * tx, y: 1.12, z: 2.45 }), B(0.46, 0.03, 0.35, { x: s * tx, y: 1.0, z: 2.78, rx: 0.5 }),
      B(0.46, 0.03, 0.4, { x: s * tx, y: 1.12, z: -2.85 })]).flat(),
    // the welded-on armour patches over the ammunition racks (sides) and the driver (front)
    ...(appliqué ? [B(0.04, 0.42, 0.9, { x: 1.33, y: 1.5, z: 0.55 }), B(0.04, 0.42, 0.7, { x: 1.33, y: 1.5, z: -0.45 }), B(0.04, 0.42, 0.9, { x: -1.33, y: 1.5, z: 0.15 })] : []),
    // the engine deck: the grille doors, the fuel caps, the tools; the rear plate's exhaust deflector, lights, pintle
    ...(deck ? [...grille(0, roof, -1.95, 1.4, 0.8, 7), ...roll(0, roof, -2.6, 1.3)] : []),
    ...pair((s) => P.cyl(0.08, 0.08, 0.04, { x: s * 1.0, y: roof + 0.02, z: -0.95, color: STEEL }, 10)).flat(),
    ...tools(-1.05, roof, -1.5, ['shovel', 'axe', 'pick']),
    B(2.0, 0.55, 0.06, { y: 0.95, z: -2.98, rx: -0.35 }),
    ...pair((s) => [P.box(0.12, 0.1, 0.06, { x: s * 1.1, y: 1.5, z: -2.93, color: RED }), ...shackle(s * 0.6, 0.62, -2.95, -1)]).flat(),
    P.box(0.12, 0.25, 0.12, { y: 0.62, z: -2.95, color: STEEL }),                                             // the tow pintle
    ...pair((s) => rail(s * 1.15, roof, -0.6, 0.6, 'z')).flat(),
  ];
}

/** The Sherman's 75 mm turret (M34A1 mount): { turret, gun } parts. */
function shermanTurret({ mg = true, aerials = 1 } = {}) {
  return {
    turret: [
      castBox([[1.0, 0.5, 0.56], [0.88, 0.72, 0.72], [0.6, 0.9, 0.8], [0.1, 0.95, 0.82], [-0.6, 0.9, 0.8], [-1.0, 0.72, 0.72], [-1.2, 0.45, 0.6]]),
      // the commander's split hatch, the loader's oval hatch, their periscopes, the vent dome
      ...hatchSq(0.4, 0.81, -0.35, 0.5, 0.55), ...hatch(-0.4, 0.81, -0.2, 0.25),
      ...periscope(0.4, 0.82, 0.05), ...periscope(-0.4, 0.82, 0.18), ...periscope(0.15, 0.82, 0.35),
      P.sphere(0.13, { x: 0.15, y: 0.8, z: -0.7, sy: 0.6, color: DARK }, 10, 6),
      // the .50 cal on its pintle behind the hatch, the pistol port, the lifting eyes, the aerials on the bustle
      ...(mg ? [P.cyl(0.03, 0.03, 0.4, { x: 0.15, y: 1.0, z: -0.55, color: STEEL }, 6), ...heavyMG(0.15, 1.22, -0.45)] : []),
      P.cyl(0.09, 0.09, 0.06, { x: -0.9, y: 0.45, z: -0.25, rz: HP, color: DARK }, 10),
      ...eyes([[0.55, 0.45], [-0.55, 0.45], [0.3, -0.85], [-0.3, -0.85]], 0.78),
      ...aerial(-0.35, 0.62, -0.95), ...(aerials > 1 ? aerial(0.4, 0.62, -0.95, 0.8) : []),
      // the rotor shield's fixed cheeks round the gun opening; the welded-on cheek patch over the gunner
      ...pair((s) => B(0.18, 0.55, 0.25, { x: s * 0.52, y: 0.38, z: 0.92 })).flat(),
      B(0.06, 0.4, 0.6, { x: 0.86, y: 0.38, z: 0.45, ry: -0.35 }),
      // a stowage box and track links hung on the bustle
      B(0.9, 0.3, 0.2, { y: 0.35, z: -1.25, rx: 0.15 }),
    ],
    gun: [
      B(0.88, 0.5, 0.2, { z: 0.08 }), B(0.6, 0.36, 0.14, { z: 0.24 }),                                        // the M34A1 rotor shield
      Bc(0.1, 0.1, 0.45, { z: 0.5, rx: HP }),                                                                  // the gun's sleeve
      barrel(0.5, 2.8, 0.055, 0.045),                                                                          // the 75 mm M3
      P.cyl(0.058, 0.058, 0.1, { z: 3.28, rx: HP, color: STEEL }, 12),
      P.cyl(0.025, 0.025, 0.2, { x: 0.25, y: 0.02, z: 0.4, rx: HP, color: STEEL }, 6),                        // the coaxial MG
      P.box(0.08, 0.08, 0.05, { x: -0.22, y: 0.08, z: 0.34, color: GLASS }),                                   // the telescope's port
    ],
  };
}

const shermanRig = (key, { cast = false, deck = true, launcher = null, aerials = 1, mg = true } = {}) => (mats) => rig(once(key, () => {
  const g = vvss();
  const t = shermanTurret({ aerials, mg: mg && !launcher });
  const L = launcher ? launcher() : { turret: [], gun: [] };
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([...g.parts, ...shermanHull({ cast, deck })]), 1.3, 0.3),
    turret: grime(merge([...t.turret, ...L.turret]), 0.9, 0, 0.3),
    gun: merge([...t.gun, ...L.gun]),
  };
}), mats, { turretAt: [0, 1.92, -0.1], gunAt: [0, 0.4, 0.95], muzzle: 3.35 });

// ---------------------------------------------------------------- M4A3 Sherman (75 mm, welded 47° hull)
export const buildFaSherman = shermanRig('sherman');

// ---------------------------------------------------------------- Sherman command tank: a cast-hull M4A1, two sets
// on the bustle, the engine deck clear for the signal panel (sow42Command.js)
export const buildFaShermanCmd = shermanRig('shermanCmd', { cast: true, deck: false, aerials: 2 });

// ---------------------------------------------------------------- T34 Calliope: 60 tubes of 4.5-inch rockets on
// a frame over the Sherman's turret, elevated by an arm off the gun barrel
const calliope = () => {
  const tubes = [];
  const bank = (n, y, z0, len) => { for (let k = 0; k < n; k++) tubes.push(P.cyl(0.065, 0.065, len, { x: (k - (n - 1) / 2) * 0.155, y, z: z0, rx: HP, color: 0x4a4c3a }, 8)); };
  bank(18, 1.28, -0.3, 2.7); bank(18, 1.13, -0.3, 2.7); bank(12, 0.91, -0.3, 2.7); bank(12, 0.76, -0.3, 2.7);
  return {
    gun: [
      ...tubes,
      ...[-1.45, -0.3, 0.85].flatMap((z) => [P.box(2.95, 0.04, 0.08, { y: 1.38, z, color: STEEL }), P.box(2.95, 0.05, 0.08, { y: 1.04, z, color: STEEL }),
        P.box(2.0, 0.05, 0.08, { y: 0.67, z, color: STEEL }), ...pair((s) => P.box(0.05, 0.72, 0.08, { x: s * 1.42, y: 1.03, z, color: STEEL })).flat()]),
      ...pair((s) => P.box(0.06, 0.08, 2.5, { x: s * 1.0, y: 0.66, z: -0.3, color: STEEL })).flat(),       // the frame's bottom rails
      P.box(0.08, 0.7, 0.08, { y: 0.33, z: 1.75, rx: 0.5, color: STEEL }),                                    // the arm down to the barrel
      P.box(0.16, 0.14, 0.16, { y: 0.03, z: 1.92, color: STEEL }),                                            // its clamp on the barrel
    ],
    turret: pair((s) => [P.box(0.1, 0.72, 0.12, { x: s * 1.0, y: 0.68, z: 0.05, color: STEEL }), P.box(0.14, 0.2, 0.3, { x: s * 0.97, y: 0.4, z: 0.05, color: STEEL })]).flat(), // the side posts
  };
};
export const buildFaCalliope = shermanRig('calliope', { launcher: calliope });

// ---------------------------------------------------------------- T40 Whizbang: twenty 7.2-inch rockets in an
// armoured box over the turret, its front a grid of launch cells
const whizbang = () => ({
  gun: [
    B(2.6, 0.92, 2.4, { y: 1.12, z: -0.2 }),
    ...[0.9, 1.34].flatMap((y) => Array.from({ length: 10 }, (_, k) => P.box(0.2, 0.2, 0.04, { x: (k - 4.5) * 0.24, y, z: 1.0, color: 0x1c1d18 }))),
    ...[-0.9, 0.2].map((z) => B(2.66, 0.98, 0.08, { y: 1.12, z })),                                          // the frame's straps
    B(2.6, 0.06, 0.3, { y: 1.62, z: 0.95, rx: 0.4 }),                                                          // the hinged front cover, propped
    ...pair((s) => P.box(0.06, 0.08, 2.3, { x: s * 1.0, y: 0.64, z: -0.2, color: STEEL })).flat(),
    P.box(0.08, 0.7, 0.08, { y: 0.33, z: 1.75, rx: 0.5, color: STEEL }), P.box(0.16, 0.14, 0.16, { y: 0.03, z: 1.92, color: STEEL }),
  ],
  turret: pair((s) => [P.box(0.1, 0.62, 0.12, { x: s * 1.0, y: 0.68, z: 0.05, color: STEEL }), P.box(0.14, 0.2, 0.3, { x: s * 0.97, y: 0.4, z: 0.05, color: STEEL })]).flat(),
});
export const buildFaWhizbang = shermanRig('whizbang', { launcher: whizbang });

// ---------------------------------------------------------------- Ram Kangaroo: the Canadian Ram with its turret
// taken off: the rounded cast hull, the bow MG's little cupola, the empty turret ring the section climbs into
export const buildFaKangaroo = vehicle(() => {
  const g = vvss({ tx: 1.08, top: true });
  const roof = 1.95;
  return {
    wheels: { geo: g.wheel, list: g.gear.wheels, r: g.gear.wheelR },
    hull: grime(merge([
      ...g.parts, ...vvssLower({ top: 1.15, three: true }),
      shermanUpper({ cast: true, roof, w: 1.34, floor: 1.15 }),
      // the auxiliary gunner's cupola (left front) with its MG, the driver's hatch and visor (right)
      Bc(0.28, 0.32, 0.3, { x: -0.5, y: roof + 0.1, z: 0.85 }, 14), ...hatch(-0.5, roof + 0.25, 0.85, 0.22),
      P.cyl(0.022, 0.022, 0.45, { x: -0.5, y: roof + 0.12, z: 1.27, rx: HP, color: STEEL }, 6),
      ...hatchSq(0.5, roof, 0.85, 0.55, 0.45), ...periscope(0.5, roof + 0.05, 1.12),
      B(0.4, 0.12, 0.08, { x: 0.5, y: 1.7, z: 1.62, rx: 0.9 }), P.box(0.26, 0.03, 0.03, { x: 0.5, y: 1.69, z: 1.67, rx: 0.9, color: GLASS }),
      // the side doors (the Ram's), their hinges
      ...pair((s) => [B(0.05, 0.55, 0.7, { x: s * 1.35, y: 1.55, z: 0.1 }), ...[-0.25, 0.25].map((d) => P.box(0.06, 0.06, 0.08, { x: s * 1.37, y: 1.55 + d, z: 0.47, color: STEEL }))]).flat(),
      // the empty turret ring: its race, the open hole, a tarpaulin rolled at its back
      P.torus(0.86, 0.06, { y: roof + 0.04, z: -0.15, rx: HP, color: STEEL }, 28), P.cyl(0.84, 0.84, 0.03, { y: roof + 0.01, z: -0.15, color: 0x1c1d18 }, 28),
      ...roll(0, roof, -1.15, 1.4, 0.14),
      ...pair((s) => rail(s * 1.0, roof, -0.15, 1.2, 'z', 0.12)).flat(),                                      // grab rails for the infantry
      ...pair((s) => headlight(s * 0.98, 1.66, 1.55)).flat(),
      ...pair((s) => [B(0.46, 0.03, 0.55, { x: s * 1.08, y: 1.17, z: 2.45 }), B(0.46, 0.03, 0.4, { x: s * 1.08, y: 1.17, z: -2.85 })]).flat(),
      ...grille(0, roof, -2.0, 1.4, 0.8, 7), ...tools(-1.05, roof, -1.0, ['shovel', 'axe']),
      B(2.0, 0.55, 0.06, { y: 0.95, z: -2.98, rx: -0.35 }), ...pair((s) => P.box(0.12, 0.1, 0.06, { x: s * 1.1, y: 1.5, z: -2.93, color: RED })).flat(),
      ...pair((s) => jerrycan(s * 0.6, roof, -2.6)).flat(),
      ...aerial(-1.0, roof, -2.3, 0.8),
    ]), 1.3, 0.3),
  };
});

// ---------------------------------------------------------------- M3 Grant (command): the riveted M3 hull, the 75 mm
// in the right-hand sponson, the low British turret with its radio bustle (no cupola)
export const buildFaGrant = (mats) => rig(once('grant', () => {
  const g = vvss({ tx: 1.06, top: true, bogies: [1.5, 0.05, -1.4] });
  const roof = 2.12, fl = 1.16, w = 1.33;
  const up = (z, top, ww = w) => [z, [[0, fl], [ww, fl], [ww, top - 0.04], [ww - 0.04, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...vvssLower({ top: fl, three: true }),
      // the tall upper hull: upright riveted sides, the near-upright front plate, the sloped rear
      hullOf([up(-2.85, 1.7), up(-2.68, roof), up(0.9, roof), up(1.62, 1.42, 1.25), up(1.78, fl + 0.04, 1.2)]),
      // the 75 mm's cast sponson on the right front, the gun in its mantlet
      castLump([[1.98, 0.32, 1.86, 1.2], [1.86, 0.46, 2.02, 1.18], [1.3, 0.5, 2.06, 1.18], [0.45, 0.48, 2.05, 1.18], [0.3, 0.4, 1.95, 1.2]]).translate(0.82, 0, 0),
      B(0.4, 0.36, 0.22, { x: 0.82, y: 1.55, z: 2.06 }), Bc(0.09, 0.11, 0.35, { x: 0.82, y: 1.55, z: 2.3, rx: HP }),
      barrel(2.4, 2.6, 0.055, 0.047, { x: 0.82, y: 1.55 }), P.cyl(0.07, 0.07, 0.18, { x: 0.82, y: 1.55, z: 5.0, rx: HP, color: STEEL }, 10), // the counterweight
      // the rivet rows on the sides and round the front plate
      ...pair((s) => [1.3, 1.62, 2.06].flatMap((y) => rivetsZ(s * (w + 0.01), y, -2.55, 0.85, 14))).flat(),
      ...rivetsX(-1.2, 0.35, 2.06, 0.97, 8), ...rivetsX(-1.2, 1.2, 1.4, 1.62, 12),
      // the driver's visor (left of the sponson), the twin fixed bow MGs, the side doors, the lights
      B(0.45, 0.22, 0.12, { x: -0.15, y: 1.82, z: 1.3, rx: 0.4 }), P.box(0.32, 0.04, 0.03, { x: -0.15, y: 1.83, z: 1.37, rx: 0.4, color: GLASS }),
      ...[-0.75, -0.62].map((x) => P.cyl(0.022, 0.022, 0.3, { x, y: 1.5, z: 1.7, rx: HP, color: STEEL }, 6)),
      ...pair((s) => [B(0.05, 0.6, 0.75, { x: s * (w + 0.02), y: 1.72, z: -0.4 }), P.box(0.06, 0.06, 0.12, { x: s * (w + 0.05), y: 1.72, z: -0.15, color: STEEL })]).flat(),
      ...pair((s) => headlight(s * 0.98, 1.3, 1.75)).flat(),
      ...pair((s) => [B(0.46, 0.03, 0.6, { x: s * 1.06, y: fl + 0.02, z: 2.4 }), B(0.46, 0.03, 0.4, { x: s * 1.06, y: fl + 0.02, z: -2.85 })]).flat(),
      // the roof: hatch, the engine deck's grilles and filler caps, tools; the rear: the two round air cleaners
      ...hatchSq(0.0, roof, 1.0, 0.5, 0.42),
      ...grille(0, roof, -2.0, 1.5, 0.9, 7), ...pair((s) => P.cyl(0.08, 0.08, 0.04, { x: s * 1.05, y: roof + 0.02, z: -1.1, color: STEEL }, 10)).flat(),
      ...tools(0.75, roof, -0.6, ['shovel', 'axe']),
      ...pair((s) => [P.cyl(0.2, 0.2, 0.55, { x: s * 0.75, y: 1.45, z: -2.98, color: DARK }, 14), P.box(0.1, 0.4, 0.15, { x: s * 0.75, y: 1.45, z: -2.86, color: STEEL })]).flat(),
      ...pair((s) => P.box(0.12, 0.1, 0.06, { x: s * 1.1, y: 1.85, z: -2.8, color: RED })).flat(),
    ]), 1.3, 0.3),
    turret: grime(merge([
      castBox([[0.78, 0.5, 0.56], [0.64, 0.7, 0.66], [0.28, 0.78, 0.7], [-0.38, 0.78, 0.7], [-0.98, 0.7, 0.66], [-1.42, 0.55, 0.58]]),
      ...hatch(0.2, 0.69, -0.25, 0.27), ...periscope(-0.3, 0.7, 0.15),
      ...aerial(-0.35, 0.6, -1.15, 0.85), ...aerial(0.35, 0.6, -1.15, 0.7),                                // the radios in the bustle
      ...pair((s) => P.cyl(0.05, 0.05, 0.3, { x: s * 0.62, y: 0.4, z: 0.3, rx: 0.9, color: STEEL }, 8)).flat(), // the smoke dischargers
      ...eyes([[0.5, 0.0], [-0.5, 0.0]], 0.68),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.66, 0.42, 0.18, { z: 0.08 }), Bc(0.07, 0.08, 0.3, { z: 0.28, rx: HP }),
      barrel(0.4, 1.75, 0.04, 0.034), P.cyl(0.042, 0.042, 0.1, { z: 2.1, rx: HP, color: STEEL }, 10),          // the 37 mm M6
      P.cyl(0.022, 0.022, 0.25, { x: 0.18, z: 0.25, rx: HP, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [-0.25, 2.12, -0.35], gunAt: [0, 0.34, 0.78], muzzle: 2.15 });

// ---------------------------------------------------------------- M7 Priest: the M3's chassis, open-topped, the
// 105 mm howitzer right of centre, the round MG 'pulpit' at the right front
export const buildFaPriest = (mats) => rig(once('priest', () => {
  const g = vvss({ tx: 1.08, top: true, bogies: [1.5, 0.05, -1.4] });
  const fl = 1.16, deck = 1.72;
  const up = (z, top, w = 1.33) => [z, [[0, fl], [w, fl], [w, top - 0.04], [w - 0.04, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...vvssLower({ top: fl, three: true }),
      // the engine deck at the back, the open fighting compartment's floor ahead of it
      hullOf([up(-2.85, 1.5), up(-2.68, deck), up(-0.75, deck), up(-0.7, 1.4), up(1.9, 1.4), up(2.0, fl + 0.05)]),
      hole(2.5, 2.5, { y: 1.42, z: 0.55 }),
      // the compartment's walls: the front plate leaning back, the sides, the folding plates on top
      ...walls([[1.33, 2.0], [-1.33, 2.0], [-1.33, -0.72], [1.33, -0.72]], 0.62, [0.3, 0, 0.0, 0], 1.38),
      ...pair((s) => B(0.04, 0.2, 2.5, { x: s * 1.33, y: 2.08, z: 0.6 })).flat(),
      // the pulpit: an armoured drum at the right front, the .50 cal on its ring
      Bc(0.43, 0.45, 1.1, { x: 0.85, y: 1.85, z: 1.5 }, 18), P.cyl(0.39, 0.39, 0.02, { x: 0.85, y: 2.41, z: 1.5, color: 0x1c1d18 }, 18),
      P.torus(0.42, 0.03, { x: 0.85, y: 2.52, z: 1.5, rx: HP, color: STEEL }, 20),
      ...[0, 2.1, 4.2].map((a) => P.box(0.03, 0.12, 0.03, { x: 0.85 + Math.sin(a) * 0.42, y: 2.46, z: 1.5 + Math.cos(a) * 0.42, color: STEEL })),
      ...heavyMG(0.85, 2.6, 1.6),
      // ammunition racks along the inside walls, the driver's hatch/visor at the front left
      ...pair((s) => B(0.3, 0.45, 1.4, { x: s * 1.13, y: 1.65, z: 0.0, color: DARK })).flat(),
      B(0.5, 0.18, 0.1, { x: -0.45, y: 1.75, z: 2.05, rx: 0.3 }), P.box(0.34, 0.04, 0.03, { x: -0.45, y: 1.77, z: 2.1, rx: 0.3, color: GLASS }),
      ...pair((s) => headlight(s * 0.98, 1.3, 1.95)).flat(),
      ...pair((s) => [B(0.46, 0.03, 0.6, { x: s * 1.08, y: fl + 0.02, z: 2.4 }), B(0.46, 0.03, 0.4, { x: s * 1.08, y: fl + 0.02, z: -2.85 })]).flat(),
      ...grille(0, deck, -1.8, 1.5, 0.9, 7), ...roll(0, deck, -2.5, 1.4), ...tools(0.55, deck, -1.1, ['shovel', 'axe']),
      ...pair((s) => [P.cyl(0.2, 0.2, 0.55, { x: s * 0.75, y: 1.3, z: -2.98, color: DARK }, 14), P.box(0.12, 0.1, 0.06, { x: s * 1.1, y: 1.38, z: -2.87, color: RED })]).flat(),
      ...pair((s) => jerrycan(s * 1.08, fl + 0.03, -2.7)).flat(),
    ]), 1.3, 0.3),
    turret: grime(merge([
      B(0.9, 0.3, 1.2, { y: 0.15, z: -0.2, color: DARK }),                                                     // the carriage on the floor
      ...pair((s) => B(0.08, 0.5, 0.9, { x: s * 0.3, y: 0.45, z: -0.1 })).flat(),                              // its side cheeks
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.42, 0.48, 0.9, { z: -0.3, color: DARK }),                                                              // the breech and cradle
      B(0.6, 0.55, 0.1, { z: 0.85 }),                                                                            // the gun shield behind the front plate
      barrel(0.2, 2.5, 0.075, 0.07), P.cyl(0.085, 0.085, 0.12, { z: 2.65, rx: HP, color: STEEL }, 12),        // the 105 mm M2A1
      ...[0.14, -0.14].map((y) => P.cyl(0.05, 0.05, 1.1, { y, z: 0.6, rx: HP, color: STEEL }, 8)),            // the recoil cylinders
    ]),
  };
}), mats, { turretAt: [0.3, 1.4, 0.45], gunAt: [0, 0.48, 0.1], muzzle: 2.7, arc: 0.3, recoil: 0.4 });

// ---------------------------------------------------------------- Sexton: the Ram's chassis, the tall open box,
// the 25-pounder left of centre with its muzzle brake
export const buildFaSexton = (mats) => rig(once('sexton', () => {
  const g = vvss({ tx: 1.06 });
  const fl = 1.12, deck = 1.7;
  const up = (z, top, w = 1.32) => [z, [[0, fl], [w, fl], [w, top - 0.04], [w - 0.04, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...vvssLower({ top: fl }),
      hullOf([up(-2.85, 1.5), up(-2.68, deck), up(-1.0, deck), up(-0.95, 1.35), up(2.2, 1.35), up(2.32, fl + 0.05)]),
      hole(2.5, 2.8, { y: 1.37, z: 0.5 }),
      // the superstructure: the front plate leaning back, the sides stepping down to the rear, open behind
      ...walls([[1.31, 2.25], [-1.31, 2.25], [-1.31, -0.95], [1.31, -0.95]], 1.05, [0.42, 0.06, 0.0, 0.06], 1.35).filter((_, i) => i === 0),
      ...pair((s) => sideWall(s * 1.3, [[2.25, 1.35, 1.38], [1.8, 1.35, 2.4], [0.35, 1.35, 2.35], [0.2, 1.35, 2.05], [-0.95, 1.35, 1.98], [-1.0, deck, 1.98], [-2.0, deck, 1.95]])).flat(),
      ...spareLinks(0, 1.05, 2.45, 5, 0.42, 1.0, 0.18),                                                         // spare links across the nose
      // the driver's visor (right), the lights, the fenders; racks inside
      B(0.5, 0.2, 0.1, { x: 0.55, y: 1.95, z: 2.18, rx: 0.42 }), P.box(0.34, 0.04, 0.03, { x: 0.55, y: 1.96, z: 2.23, rx: 0.42, color: GLASS }),
      ...pair((s) => headlight(s * 0.98, 1.28, 2.25)).flat(),
      ...pair((s) => B(0.3, 0.5, 1.6, { x: s * 1.1, y: 1.62, z: 0.2, color: DARK })).flat(),
      ...pair((s) => [B(0.46, 0.03, 0.6, { x: s * 1.06, y: fl + 0.02, z: 2.4 }), B(0.46, 0.03, 0.4, { x: s * 1.06, y: fl + 0.02, z: -2.85 })]).flat(),
      // the deck: the grille, stowage boxes on the back, a tarpaulin; the tow hook for the limber
      ...grille(0, deck, -1.9, 1.4, 0.8, 7), ...pair((s) => B(0.7, 0.4, 0.45, { x: s * 0.6, y: 1.25, z: -3.12 })).flat(),
      ...roll(0, deck, -2.55, 1.6, 0.15), P.box(0.14, 0.25, 0.14, { y: 0.62, z: -2.9, color: STEEL }),
      ...pair((s) => P.box(0.12, 0.1, 0.06, { x: s * 1.15, y: 1.55, z: -2.88, color: RED })).flat(),
      ...aerial(1.27, 1.98, -0.6, 0.8),
    ]), 1.3, 0.3),
    turret: grime(merge([B(0.8, 0.3, 1.0, { y: 0.15, z: -0.2, color: DARK }), ...pair((s) => B(0.08, 0.5, 0.8, { x: s * 0.28, y: 0.45, z: -0.1 })).flat()]), 0.9, 0, 0.3),
    gun: merge([
      B(0.4, 0.42, 0.8, { z: -0.35, color: DARK }), B(0.75, 0.6, 0.08, { z: 0.95 }),
      barrel(0.3, 2.35, 0.06, 0.052), ...brake(2.6, 0.055, 'single'),                                          // the 25-pounder
      P.cyl(0.06, 0.06, 1.0, { y: -0.15, z: 0.4, rx: HP, color: STEEL }, 8),
    ]),
  };
}), mats, { turretAt: [-0.3, 1.35, 0.55], gunAt: [0, 0.52, 0.2], muzzle: 2.9, arc: 0.4, recoil: 0.4 });

// ---------------------------------------------------------------- M10 Achilles: the Sherman's chassis under the
// M10's faceted upper hull with its bolt bosses, the open five-sided turret, the 17-pounder with its brake
export const buildFaAchilles = (mats) => rig(once('achilles', () => {
  const g = vvss();
  const fl = 1.1, roof = 1.85, a = 0.52;
  const up = (z, top, wb = 1.38) => [z, [[0, fl], [wb, fl], [wb - (top - fl) * Math.tan(a), top], [0, top]]];
  const bosses = pair((s) => [1.3, 1.62].flatMap((y) => [-1.9, -1.2, -0.5, 0.2, 0.9].map((z) => P.cyl(0.05, 0.05, 0.06, cam({ x: s * (1.38 - (y - fl) * Math.tan(a) + 0.02), y, z, rz: -s * (HP - a) }), 8)))).flat();
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...vvssLower(),
      hullOf([up(-2.95, 1.45), up(-2.7, roof), up(1.25, roof), up(2.15, fl + 0.05, 1.3)]),
      ...bosses,
      ...pair((s) => [...hatchSq(s * 0.5, roof, 1.0, 0.5, 0.42), ...periscope(s * 0.5, roof + 0.05, 1.12)]).flat(),
      ...pair((s) => headlight(s * 0.95, 1.55, 1.85)).flat(),
      ...spareLinks(0, 1.4, 1.85, 3, 0.42, 0.95),
      ...pair((s) => [B(0.46, 0.03, 0.55, { x: s * 1.055, y: 1.12, z: 2.45 }), B(0.46, 0.03, 0.4, { x: s * 1.055, y: 1.12, z: -2.85 })]).flat(),
      ...grille(0, roof, -2.0, 1.2, 0.8, 7), ...tools(-0.85, roof, -1.0, ['shovel', 'axe', 'pick']),
      B(2.0, 0.55, 0.06, { y: 0.95, z: -3.0, rx: -0.35 }), ...pair((s) => P.box(0.12, 0.1, 0.06, { x: s * 1.0, y: 1.45, z: -2.97, color: RED })).flat(),
      ...pair((s) => jerrycan(s * 0.55, roof, -2.55)).flat(),
    ]), 1.3, 0.3),
    turret: grime(merge([
      P.cyl(0.95, 0.95, 0.06, { y: 0.03, color: 0x1c1d18 }, 24),                                               // the turret floor (open top)
      ...walls([[0.62, 1.0], [-0.62, 1.0], [-1.05, 0.5], [-1.05, -0.7], [-0.8, -0.95], [0.8, -0.95], [1.05, -0.7], [1.05, 0.5]], 0.78, [0.3, 0.35, 0.3, 0.2, 0.2, 0.2, 0.3, 0.35]),
      // the counterweights hung on the back, the .50 cal's pintle at the rear, stowage boxes on the sides
      ...pair((s) => B(0.5, 0.5, 0.35, { x: s * 0.5, y: 0.35, z: -1.1, rx: 0.3 })).flat(),
      P.cyl(0.03, 0.03, 0.55, { x: -0.6, y: 0.95, z: -0.75, color: STEEL }, 6), ...heavyMG(-0.6, 1.2, -0.65),
      ...pair((s) => B(0.12, 0.32, 0.6, { x: s * 1.08, y: 0.3, z: -0.2 })).flat(),
      ...rivetsX(-0.55, 0.55, 0.72, 0.82, 6),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.9, 0.62, 0.22, { z: 0.0 }), Bc(0.13, 0.15, 0.4, { z: 0.28, rx: HP }),                                // the mantlet
      B(0.4, 0.4, 0.9, { z: -0.5, color: DARK }),
      barrel(0.4, 4.0, 0.065, 0.055), P.cyl(0.085, 0.085, 0.35, { z: 4.05, rx: HP, color: BODY, ...C }, 12),   // the 17-pounder, its counterweight
      ...brake(4.25, 0.055, 'double'),
    ]),
  };
}), mats, { turretAt: [0, 1.85, -0.25], gunAt: [0, 0.45, 1.0], muzzle: 4.55 });

// ================================================================ the M3 half-track and its family

/**
 * The M3 half-track (6.2 m): the armoured bonnet with its radiator shutters, the unditching roller, the open cab
 * behind the raised armoured windscreen, the open troop box, the Timken bogie under the rubber band track.
 * kind: 'm3a1' (the ring-mount pulpit), 'm16' (the M45 quad mount, upper sides folded down), 'cmd' (a canvas
 * tilt over the back, the radios' aerials).
 */
const halfTrackM3 = (kind) => (mats) => rig(once('ht_' + kind, () => {
  const tx = 0.84, hw = 0.98, top = kind === 'm16' ? 1.5 : 1.95, cabZ = 0.75, scr = 1.65;
  const g = running({ tx, wheels: [-0.65, -1.15, -1.85, -2.35], wr: 0.2, front: { z: -0.2, y: 0.47, r: 0.3, teeth: 12 }, rear: { z: -2.82, y: 0.42, r: 0.3 },
    rollers: [{ z: -1.5, y: 0.83, r: 0.1 }], width: 0.3, pitch: 0.12, wheelW: 0.24 });
  const body = [
    ...g.parts,
    // the Timken bogie: its frame over the four wheels, the volute spring, the return roller's post
    ...pair((s) => [P.box(0.12, 0.14, 1.9, { x: s * (tx - 0.02), y: 0.42, z: -1.5, color: DARK }), P.cyl(0.08, 0.1, 0.3, { x: s * tx, y: 0.62, z: -1.5, color: STEEL }, 8),
      P.box(0.3, 0.3, 0.3, { x: s * (tx - 0.25), y: 0.62, z: -1.5, color: DARK })]).flat(),
    // the frame rails, the front axle, the road wheels in front (static), the bumper and its roller
    ...pair((s) => P.box(0.12, 0.2, 5.9, { x: s * 0.45, y: 0.62, z: 0.0, color: STEEL })).flat(),
    P.box(1.6, 0.1, 0.12, { y: 0.46, z: 2.05, color: STEEL }),
    ...pair((s) => [P.cyl(0.46, 0.46, 0.25, { x: s * 0.86, y: 0.46, z: 2.05, rz: HP, color: 0x1f201c, surf: 'rubber' }, 18),
      P.cyl(0.26, 0.26, 0.27, { x: s * 0.86, y: 0.46, z: 2.05, rz: HP, color: DARK }, 12), P.cyl(0.1, 0.1, 0.29, { x: s * 0.86, y: 0.46, z: 2.05, rz: HP, color: STEEL }, 8)]).flat(),
    P.box(1.9, 0.18, 0.14, { y: 0.66, z: 3.0, color: STEEL }), P.cyl(0.19, 0.19, 1.7, { y: 0.68, z: 3.17, rz: HP, color: STEEL }, 14),
    ...pair((s) => P.box(0.08, 0.14, 0.4, { x: s * 0.88, y: 0.68, z: 3.05, color: STEEL })).flat(),
    // the armoured bonnet, sides sloping in, the radiator's armoured shutters in front
    hullOf([[scr, [[0, 0.72], [0.52, 0.72], [0.5, 1.42], [0.42, 1.5], [0, 1.5]]], [2.95, [[0, 0.72], [0.52, 0.72], [0.5, 1.38], [0.42, 1.44], [0, 1.44]]]]),
    ...[0.82, 0.92, 1.02, 1.12, 1.22, 1.32].map((y) => P.box(0.86, 0.05, 0.04, { y, z: 2.97, rx: 0.4, color: DARK })),
    ...pair((s) => P.box(0.03, 0.06, 0.7, { x: s * 0.51, y: 1.25, z: 2.3, color: DARK })).flat(),          // the bonnet's side flaps
    // the front wings over the wheels, the headlights on them in their guards
    ...pair((s) => [B(0.62, 0.04, 1.05, { x: s * 0.82, y: 1.0, z: 2.05 }), B(0.62, 0.04, 0.4, { x: s * 0.82, y: 0.86, z: 2.7, rx: 0.65 }),
      B(0.62, 0.04, 0.3, { x: s * 0.82, y: 0.88, z: 1.42, rx: -0.75 }), ...headlight(s * 0.72, 1.12, 2.4)]).flat(),
    // the cab: the floor, the cut-down doors, the armoured windscreen (raised, its two vision slits)
    B(hw * 2, 0.14, 4.0 + cabZ, { y: 0.84, z: (cabZ - 3.05) / 2 + 0.45 }),
    ...walls([[hw, scr], [-hw, scr], [-hw, -3.05], [hw, -3.05]], top - 0.91, 0, 0.91).filter((_, i) => i !== 0),
    B(hw * 2, 0.62, 0.05, { y: 1.72, z: scr + 0.02 }), ...pair((s) => P.box(0.55, 0.05, 0.03, { x: s * 0.42, y: 1.88, z: scr + 0.05, color: GLASS })).flat(),
    ...pair((s) => [P.box(0.04, 0.58, 0.85, { x: s * (hw + 0.02), y: 1.3, z: 1.15, color: DARK }), P.box(0.04, 0.04, 0.12, { x: s * (hw + 0.05), y: 1.4, z: 0.85, color: STEEL })]).flat(),
    ...pair((s) => B(0.45, 0.35, 0.4, { x: s * 0.42, y: 1.1, z: 1.1, color: DARK })).flat(),                   // the cab seats
    ...pair((s) => B(0.36, 0.38, 3.2, { x: s * (hw - 0.22), y: 1.1, z: -1.35, color: DARK })).flat(),          // the troop benches
    P.box(0.05, 0.4, 0.3, { y: 1.25, z: 1.55, color: STEEL }),                                                 // the steering column
    // the back: the door, the tail lights, the rack and its jerrycans; the tow pintle
    P.box(0.62, 0.82, 0.04, { y: 1.38, z: -3.08, color: DARK }), P.box(0.04, 0.14, 0.05, { x: 0.22, y: 1.4, z: -3.11, color: STEEL }),
    ...pair((s) => P.box(0.12, 0.1, 0.04, { x: s * (hw - 0.15), y: 1.05, z: -3.08, color: RED })).flat(),
    P.box(1.6, 0.06, 0.4, { y: 0.98, z: -3.28, color: STEEL }), ...pair((s) => jerrycan(s * 0.55, 1.01, -3.28, HP)).flat(),
    P.box(0.14, 0.2, 0.14, { y: 0.7, z: -3.05, color: STEEL }),
  ];
  // the US Army's mine racks along the outside, bedrolls along the top edges
  if (kind !== 'm16') body.push(...pair((s) => [B(0.12, 0.28, 2.3, { x: s * (hw + 0.07), y: 1.22, z: -1.3 }),
    ...[0, 1, 2, 3].map((k) => P.cyl(0.13, 0.13, 0.08, { x: s * (hw + 0.14), y: 1.26, z: -2.1 + k * 0.53, rz: HP, color: AMMO }, 10))]).flat());
  if (kind === 'm3a1') body.push(
    // the pulpit over the co-driver: the armoured drum, the ring on top
    Bc(0.44, 0.46, 1.3, { x: 0.42, y: 1.6, z: 1.1 }, 18), P.cyl(0.4, 0.4, 0.02, { x: 0.42, y: 2.26, z: 1.1, color: 0x1c1d18 }, 18),
    ...pair((s) => P.cyl(0.11, 0.11, 2.4, { x: s * (hw - 0.04), y: top + 0.08, z: -1.75, rx: HP, color: CANVAS }, 10)).flat(),
    ...pair((s) => [P.cyl(0.03, 0.03, 0.3, { x: s * (hw - 0.05), y: top + 0.15, z: -2.6, color: STEEL }, 6), ...heavyMG(s * (hw - 0.05), top + 0.32, -2.6, 0.6)]).flat(), // .30 cals on the skate rail posts
    ...aerial(-(hw - 0.1), top, -2.95, 0.85),
  );
  if (kind === 'm16') body.push(
    // the upper side plates folded down outside, the tailgate plate folded down; ammunition chests inside
    ...pair((s) => [B(0.04, 0.5, 2.5, { x: s * (hw + 0.04), y: 1.25, z: -1.65 }), ...[-2.6, -0.7].map((z) => P.box(0.06, 0.08, 0.1, { x: s * (hw + 0.04), y: 1.52, z, color: STEEL }))]).flat(),
    ...pair((s) => B(0.35, 0.45, 0.6, { x: s * 0.55, y: 1.15, z: -2.6, color: AMMO })).flat(),
    ...aerial(-(hw - 0.1), top, -2.95, 0.7),
  );
  if (kind === 'cmd') body.push(
    // the canvas tilt over the back on its bows, the map board, three sets' aerials
    P.box(hw * 2 + 0.04, 0.42, 3.4, { y: 2.12, z: -1.35, color: CANVAS }), P.cyl(hw + 0.02, hw + 0.02, 3.4, { y: 2.33, z: -1.35, rx: HP, sz: 0.12, color: CANVAS }, 18),
    ...[-2.95, -1.35, 0.3].map((z) => P.box(hw * 2 + 0.08, 0.06, 0.05, { y: 2.36, z, color: 0x3a3828 })),
    ...[[-0.75, -2.9], [0.75, -2.9], [0.96, 0.4]].flatMap(([x, z]) => aerial(x, z > 0 ? top : 2.4, z, 0.85)),
    B(0.9, 0.04, 0.5, { y: 2.06, z: 0.62, rx: 0.3 }),                                                         // the map board over the windscreen
  );
  const ring = kind === 'm3a1', quad = kind === 'm16';
  const guns = quad ? [...pair((s) => [0.0, 0.26].flatMap((dy) => [
    P.box(0.11, 0.13, 0.42, { x: s * 0.52, y: dy, z: 0, color: STEEL }), P.cyl(0.03, 0.03, 1.15, { x: s * 0.52, y: dy, z: 0.78, rx: HP, color: STEEL }, 8),
    P.cyl(0.042, 0.042, 0.3, { x: s * 0.52, y: dy, z: 0.35, rx: HP, color: STEEL }, 8),
  ])).flat(), ...pair((s) => B(0.2, 0.5, 0.5, { x: s * 0.66, y: 0.13, z: -0.05, color: AMMO })).flat()] : [];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge(body), 1.2, 0.3),
    turret: merge(ring ? [P.torus(0.44, 0.035, { y: 0.0, rx: HP, color: STEEL }, 22), ...[0, 2.1, 4.2].map((a) => P.box(0.03, 0.12, 0.03, { x: Math.sin(a) * 0.44, y: -0.06, z: Math.cos(a) * 0.44, color: STEEL })),
      P.box(0.12, 0.12, 0.2, { y: 0.06, z: 0.42, color: STEEL })]
      : quad ? [P.cyl(0.25, 0.32, 0.55, { y: 0.27, color: DARK }, 12), B(0.6, 0.45, 0.7, { y: 0.75, z: 0.0 }), B(0.08, 0.7, 0.5, { x: 0.3, y: 0.85, z: 0.15 }), B(0.08, 0.7, 0.5, { x: -0.3, y: 0.85, z: 0.15 })]
        : [P.box(0.3, 0.3, 0.3, { y: 0.15, color: 0x1c1d18 })]),
    gun: merge(ring ? heavyMG(0, 0.0, 0.4) : quad ? [B(0.62, 0.5, 0.05, { y: 0.0, z: 0.32 }), B(0.62, 0.2, 0.05, { y: 0.3, z: 0.28, rx: -0.5 }), ...pair((s) => B(0.04, 0.5, 0.55, { x: s * 0.33, y: 0.1, z: 0.05 })).flat(), ...pair((s) => P.box(0.24, 0.06, 0.4, { x: s * 0.42, y: 0.13, z: 0.0, color: STEEL })).flat(), ...guns] : [P.box(0.1, 0.1, 0.1, { color: 0x1c1d18 })]),
  };
}), mats, kind === 'm3a1' ? { turretAt: [0.42, 2.32, 1.1], gunAt: [0, 0.08, 0], muzzle: 1.7, recoil: 0.02 }
  : kind === 'm16' ? { turretAt: [0, 0.91, -1.55], gunAt: [0, 1.05, 0.0], muzzle: 1.4, recoil: 0.02 }
    : { turretAt: [0, 0.91, -2.4], gunAt: [0, 0.2, 0], muzzle: 0.1, recoil: 0 });
export const buildFaM3HT = halfTrackM3('m3a1');
export const buildFaM16 = halfTrackM3('m16');
export const buildFaM3Cmd = halfTrackM3('cmd');

// ================================================================ the Universal Carrier (Mk II)

export const buildFaCarrier = vehicle(() => {
  const tx = 0.85, hw = 1.01;
  const g = running({ tx, wheels: [0.95, 0.32, -0.62], wr: 0.26, front: { z: 1.5, y: 0.42, r: 0.24 }, rear: { z: -1.45, y: 0.47, r: 0.27, teeth: 10 },
    rollers: [{ z: -0.15, y: 0.72, r: 0.09 }], width: 0.27, pitch: 0.13, wheelW: 0.22 });
  const sec = (z, b, t) => [z, [[0, b], [0.66, b], [0.66, 0.8], [hw, 0.8], [hw, t], [0, t]]];
  return {
    wheels: { geo: g.wheel, list: g.gear.wheels, r: g.gear.wheelR },
    hull: grime(merge([
      ...g.parts,
      // the Horstmann bogie (the front pair on one spring unit) and the single rear wheel's arm
      ...pair((s) => [P.box(0.1, 0.12, 0.75, { x: s * (tx - 0.08), y: 0.42, z: 0.63, color: DARK }), P.cyl(0.07, 0.07, 0.6, { x: s * (tx - 0.12), y: 0.5, z: 0.63, rx: HP, color: STEEL }, 8),
        P.box(0.1, 0.12, 0.45, { x: s * (tx - 0.08), y: 0.42, z: -0.42, color: DARK }), P.box(0.3, 0.2, 0.3, { x: s * (tx - 0.25), y: 0.5, z: 0.63, color: DARK })]).flat(),
      // the low armoured body over the tracks, the near-upright front plate
      hullOf([sec(-1.72, 0.42, 1.12), sec(-1.6, 0.32, 1.18), sec(1.45, 0.32, 1.18), [1.82, [[0, 0.48], [0.66, 0.48], [0.66, 0.8], [hw, 0.8], [hw, 1.12], [0, 1.12]]]]),
      hole(1.5, 1.05, { y: 1.19, z: -1.0, x: 0 }),
      ...pair((s) => hole(0.55, 1.3, { x: s * 0.68, y: 1.19, z: -0.75 })).flat(),
      // the engine's cover between the rear compartments, its louvres
      B(0.62, 0.32, 1.9, { y: 1.3, z: -0.55 }), ...grille(0, 1.46, -0.9, 0.5, 0.8, 5),
      // the Bren gunner's armoured box on the left, raised, its slit and the Bren; the driver's visor on the right
      hullOf([[1.18, [[0, 1.12], [0.32, 1.12], [0.32, 1.52], [0, 1.52]]], [1.62, [[0, 1.12], [0.32, 1.12], [0.32, 1.52], [0, 1.52]]], [1.86, [[0, 1.12], [0.32, 1.12], [0.3, 1.38], [0, 1.38]]]]).translate(-0.42, 0, 0),
      P.box(0.12, 0.08, 0.05, { x: -0.42, y: 1.38, z: 1.82, color: 0x1c1d18 }),
      P.cyl(0.022, 0.022, 0.55, { x: -0.42, y: 1.38, z: 2.05, rx: HP, color: STEEL }, 6), P.box(0.06, 0.16, 0.06, { x: -0.42, y: 1.3, z: 1.95, color: STEEL }),
      P.box(0.05, 0.18, 0.04, { x: -0.42, y: 1.5, z: 1.85, color: STEEL }),                                  // the Bren's curved magazine
      B(0.5, 0.25, 0.05, { x: 0.42, y: 1.32, z: 1.78, rx: -0.3 }), P.box(0.32, 0.04, 0.03, { x: 0.42, y: 1.33, z: 1.81, rx: -0.3, color: GLASS }),
      // the lamps on the front plate, the tow hook, the sides' stowage bins
      ...pair((s) => headlight(s * 0.75, 1.0, 1.83, false)).flat(), ...shackle(0, 0.55, 1.83),
      ...pair((s) => [B(0.1, 0.3, 0.7, { x: s * (hw + 0.05), y: 0.98, z: 0.85 }), B(0.1, 0.3, 0.5, { x: s * (hw + 0.05), y: 0.98, z: -1.2 })]).flat(),
      ...roll(0.68, 1.18, -1.55, 0.5, 0.11), ...roll(-0.68, 1.18, -1.55, 0.5, 0.11),
      ...jerrycan(0.75, 1.18, -0.15), ...tools(-0.95, 1.18, 0.2, ['shovel', 'pick']),
      // the rear: the silencers across the tail, the tow hook, the tail lights
      ...pair((s) => P.cyl(0.08, 0.08, 0.7, { x: s * 0.6, y: 0.85, z: -1.8, rz: HP, color: STEEL }, 10)).flat(),
      ...pair((s) => P.box(0.06, 0.12, 0.12, { x: s * 0.6, y: 0.85, z: -1.73, color: STEEL })).flat(),
      ...shackle(0, 0.5, -1.75, -1), ...pair((s) => P.box(0.1, 0.08, 0.04, { x: s * 0.88, y: 1.05, z: -1.74, color: RED })).flat(),
      ...aerial(-0.85, 1.18, -1.45, 0.8),
    ]), 1.1, 0.3),
  };
});

// ================================================================ armoured cars

/** A mudguard arching over a wheel at z: front slope, top, back slope, at x, its top at y. */
const arch = (x, y, z, len = 1.1, w = 0.42) => [B(w, 0.04, len * 0.55, { x, y, z }), B(w, 0.04, len * 0.32, { x, y: y - 0.12, z: z + len * 0.39, rx: 0.6 }),
  B(w, 0.04, len * 0.32, { x, y: y - 0.12, z: z - len * 0.39, rx: -0.6 })];

// ---------------------------------------------------------------- Daimler armoured car: the low boat-shaped hull
// between four exposed wheels, the little two-man turret with the 2-pounder
export const buildFaDaimler = vehicle(() => {
  const r = 0.5, hw = 1.0;
  const sec = (z, b, t, w = 0.95, lw = 0.58) => [z, [[0, b], [lw, b], [lw, 0.98], [w, 1.06], [w * 0.8, t], [0, t]]];
  return {
    wheels: wheeled([1.3, -1.3], hw, r),
    hull: grime(merge([
      hullOf([sec(-2.0, 0.62, 1.2, 0.88, 0.5), sec(-1.85, 0.5, 1.32), sec(-0.85, 0.45, 1.58), sec(0.85, 0.45, 1.58), sec(1.85, 0.5, 1.15, 0.9), sec(2.0, 0.62, 1.1, 0.82, 0.5)]),
      // the driver's hatch and visor in the nose, the lamps, the tow hooks
      B(0.55, 0.06, 0.5, { y: 1.45, z: 1.3, rx: 0.42 }), P.box(0.36, 0.04, 0.03, { y: 1.39, z: 1.5, rx: 0.42, color: GLASS }),
      ...pair((s) => headlight(s * 0.6, 1.18, 1.92)).flat(), ...pair((s) => shackle(s * 0.35, 0.7, 2.0)).flat(),
      // the mudguards over the wheels, the stowage bins along the sides between them
      ...pair((s) => [...arch(s * hw, 1.12, 1.3), ...arch(s * hw, 1.12, -1.3)]).flat(),
      ...pair((s) => [B(0.2, 0.32, 1.25, { x: s * 1.03, y: 1.16, z: 0 }), P.box(0.03, 0.04, 0.5, { x: s * 1.14, y: 1.24, z: 0, color: STEEL })]).flat(),
      // the engine deck at the back: the louvres, the filler, the exhaust; the side doors
      ...grille(0, 1.32, -1.35, 1.1, 0.7, 6), P.cyl(0.07, 0.07, 0.04, { x: 0.55, y: 1.36, z: -0.95, color: STEEL }, 10),
      ...exhaust(-0.55, 0.62, -1.95, 0.25, 0.06),
      ...pair((s) => B(0.04, 0.35, 0.6, { x: s * 0.84, y: 1.3, z: 0.3, rz: s * 0.4 })).flat(),
      ...pair((s) => P.box(0.12, 0.08, 0.04, { x: s * 0.6, y: 0.95, z: -2.0, color: RED })).flat(),
      ...tools(-0.5, 1.58, 0.75, ['shovel']),
    ]), 1.0, 0.3),
    turret: { geo: grime(merge([
      plateBox([[0.72, 0.4, 0.55, 0.12], [0.55, 0.66, 0.58, 0.15], [-0.45, 0.66, 0.58, 0.15], [-0.75, 0.42, 0.52, 0.12]]),
      ...hatchSq(0, 0.58, -0.2, 0.7, 0.5), ...periscope(0.3, 0.58, 0.25),
      ...pair((s) => [0, 1].map((k) => P.cyl(0.05, 0.05, 0.3, { x: s * 0.6, y: 0.38, z: 0.0 - k * 0.12, rx: 0.8, color: STEEL }, 8))).flat(), // the smoke dischargers
      ...aerial(-0.35, 0.52, -0.55, 0.8),
    ]), 0.9, 0, 0.3), at: [0, 1.58, -0.1] },
    gun: { geo: merge([
      B(0.5, 0.36, 0.14, { z: 0.06 }), Bc(0.06, 0.07, 0.25, { z: 0.22, rx: HP }),
      barrel(0.3, 1.9, 0.034, 0.028), P.cyl(0.034, 0.034, 0.06, { z: 2.18, rx: HP, color: STEEL }, 10),     // the 2-pounder
      P.cyl(0.022, 0.022, 0.25, { x: 0.15, z: 0.25, rx: HP, color: STEEL }, 6),                                // the coaxial BESA
    ]), at: [0, 0.3, 0.72], pitch: 0.03 },
    muzzle: [0, 0, 2.2],
  };
});

// ---------------------------------------------------------------- Humber armoured car Mk IV: the tall faceted
// hull, big wings over the wheels, the boxy turret with the US 37 mm
export const buildFaHumber = vehicle(() => {
  const r = 0.5, hw = 0.88, roof = 2.0;
  const sec = (z, b, t, w = 0.98) => [z, [[0, b], [0.58, b], [0.58, 1.02], [w, 1.06], [w * 0.93, t], [0, t]]];
  return {
    wheels: wheeled([1.45, -1.45], hw, r),
    hull: grime(merge([
      hullOf([sec(-2.28, 0.62, 1.5, 0.92), sec(-2.15, 0.5, 1.6), sec(-0.95, 0.48, roof), sec(0.95, 0.48, roof), sec(1.5, 0.48, 1.62), sec(2.15, 0.5, 1.2, 0.94), sec(2.28, 0.62, 1.12, 0.86)]),
      B(1.5, 0.3, 0.06, { y: 1.42, z: 1.85, rx: 0.65 }), ...[1.32, 1.42, 1.52].map((y) => P.box(1.1, 0.03, 0.03, { y, z: 1.88 + (1.52 - y) * 0.3, color: DARK })),
      // the driver's visor block on the glacis, the hull's vision ports, lamps, hooks
      B(0.55, 0.3, 0.3, { x: 0.32, y: 1.9, z: 1.1 }), P.box(0.4, 0.05, 0.03, { x: 0.32, y: 1.93, z: 1.26, color: GLASS }), ...hatchSq(0.32, 2.05, 1.05, 0.45, 0.25),
      ...pair((s) => P.box(0.03, 0.06, 0.22, { x: s * 0.86, y: 1.55, z: 0.7, rz: s * 0.25, color: 0x1c1d18 })).flat(),
      ...pair((s) => headlight(s * 0.66, 1.22, 2.18)).flat(), ...pair((s) => shackle(s * 0.35, 0.7, 2.28)).flat(),
      // the wings, front and back, and the long running boards' stowage between them
      ...pair((s) => [...arch(s * (hw + 0.04), 1.14, 1.45, 1.2, 0.46), ...arch(s * (hw + 0.04), 1.14, -1.45, 1.2, 0.46)]).flat(),
      ...pair((s) => [B(0.22, 0.3, 1.3, { x: s * 1.0, y: 1.18, z: 0 }), ...jerrycan(s * 1.0, 1.33, -0.35), ...jerrycan(s * 1.0, 1.33, 0.35)]).flat(),
      // the engine deck sloping down at the back: its louvres, the rear doors and lights
      ...grille(0, roof, -0.65, 1.3, 0.5, 5), ...pair((s) => B(0.5, 0.05, 0.5, { x: s * 0.35, y: 1.83, z: -1.55, rx: 0.33 })).flat(),
      ...pair((s) => P.box(0.12, 0.08, 0.04, { x: s * 0.62, y: 1.05, z: -2.28, color: RED })).flat(),
      ...exhaust(0.6, 0.6, -2.2, 0.3, 0.06),
      ...pair((s) => B(0.04, 0.5, 0.55, { x: s * 0.9, y: 1.35, z: 0.25, rz: s * 0.15 })).flat(),            // the side doors
    ]), 1.0, 0.3),
    turret: { geo: grime(merge([
      plateBox([[0.72, 0.6, 0.6, 0.06], [-0.72, 0.68, 0.6, 0.06], [-0.85, 0.6, 0.58, 0.06]]),
      ...hatchSq(0.2, 0.6, -0.25, 0.5, 0.5), ...hatch(-0.25, 0.6, -0.25, 0.2), ...periscope(0.25, 0.6, 0.25),
      ...pair((s) => [0, 1].map((k) => P.cyl(0.05, 0.05, 0.3, { x: s * 0.6, y: 0.4, z: -0.2 - k * 0.12, rx: 0.8, color: STEEL }, 8))).flat(),
      ...aerial(-0.35, 0.55, -0.7, 0.85),
    ]), 0.9, 0, 0.3), at: [0, roof, 0.05] },
    gun: { geo: merge([
      B(0.62, 0.42, 0.16, { z: 0.06 }), Bc(0.07, 0.08, 0.3, { z: 0.25, rx: HP }),
      barrel(0.35, 1.75, 0.04, 0.034), P.cyl(0.042, 0.042, 0.08, { z: 2.1, rx: HP, color: STEEL }, 10),        // the 37 mm M6
      P.cyl(0.024, 0.024, 0.3, { x: 0.2, z: 0.3, rx: HP, color: STEEL }, 6),                                   // the BESA
    ]), at: [0, 0.3, 0.78], pitch: 0.03 },
    muzzle: [0, 0, 2.15],
  };
});

// ---------------------------------------------------------------- M8 Greyhound: 6×6, the open turret (the pilot,
// with the hull's vision flaps, stowage and the turret's rim and mantlet worked up)
export const buildFaM8 = vehicle(() => {
  const r = 0.48, hw = 0.98;
  const sec = (z, low, top, w = 1.12, rw = 0.95) => [z, [[0, low], [0.62, low], [0.62, 0.95], [w, 1.06], [rw, top], [0, top]]];
  return {
    wheels: wheeled([1.6, -0.33, -1.55], hw, r),
    hull: grime(merge([
      hullOf([sec(-2.5, 0.6, 1.35, 1.0, 0.9), sec(-1.8, 0.5, 1.6), sec(1.15, 0.5, 1.6), [2.5, [[0, 0.62], [0.55, 0.62], [0.55, 0.9], [0.85, 0.98], [0.8, 1.0], [0, 1.0]]]]),
      ...pair((s) => [P.box(0.42, 0.06, 0.3, { x: s * 0.33, y: 1.5, z: 1.4, rx: 0.42, color: DARK }), P.box(0.24, 0.04, 0.03, { x: s * 0.33, y: 1.49, z: 1.52, rx: 0.42, color: GLASS }),
        ...periscope(s * 0.33, 1.58, 1.15)]).flat(),
      ...pair((s) => headlight(s * 0.62, 1.1, 2.42)).flat(),
      ...pair((s) => shackle(s * 0.45, 0.65, 2.5)).flat(),
      // the long flat mudguards and the mine racks, tools and bedrolls on them
      ...pair((s) => B(0.4, 0.04, 4.8, { x: s * 1.12, y: 1.08, z: 0 })).flat(),
      ...pair((s) => [P.box(0.34, 0.22, 0.75, { x: s * 1.12, y: 1.2, z: 0.62, color: DARK }), ...[0.4, 0.62, 0.84].map((z) => P.cyl(0.1, 0.1, 0.07, { x: s * 1.12, y: 1.35, z, color: STEEL }, 10))]).flat(),
      ...tools(-1.15, 1.08, -1.0, ['shovel', 'axe']), P.cyl(0.11, 0.11, 0.9, { x: 1.12, y: 1.21, z: -0.6, rx: HP, color: CANVAS }, 10),
      ...pair((s) => B(0.05, 0.3, 0.55, { x: s * 1.03, y: 1.3, z: -0.1, rz: s * 0.45 })).flat(),             // the side vision doors
      // the engine deck's grille, the rear: lights, the muffler and the jerrycans
      ...grille(0, 1.6, -1.6, 1.3, 0.45, 5),
      ...pair((s) => P.box(0.1, 0.08, 0.05, { x: s * 0.8, y: 1.2, z: -2.52, color: RED })).flat(),
      P.cyl(0.1, 0.1, 0.9, { y: 0.75, z: -2.52, rz: HP, color: STEEL }, 10),
      ...jerrycan(1.12, 1.1, -1.75), ...jerrycan(-1.12, 1.1, -1.75),
    ]), 1.0, 0.3),
    turret: { geo: grime(merge((() => {
      const n = 14, out = [P.cyl(0.7, 0.72, 0.05, { y: 0.025, color: DARK }, 20)];
      for (let k = 0; k < n; k++) out.push(B(0.34, 0.45, 0.05, { y: 0.22, z: 0.72, rx: -0.18 }).rotateY((k / n) * PI * 2));
      out.push(P.torus(0.64, 0.035, { y: 0.5, rx: HP, color: STEEL }, 24), ...heavyMG(0, 0.65, -0.48), P.box(0.06, 0.12, 0.06, { y: 0.54, z: -0.56, color: STEEL }));
      out.push(B(0.55, 0.3, 0.2, { y: 0.25, z: 0.6 }), ...roll(0, 0.0, -0.85, 0.8, 0.1));
      out.push(...pair((s) => B(0.3, 0.25, 0.08, { x: s * 0.3, y: 0.25, z: -0.75, ry: s * 0.4 })).flat()); // stowage boxes on the back
      return out;
    })()), 0.8, 0, 0.3), at: [0, 1.6, -0.15] },
    gun: { geo: merge([
      B(0.5, 0.34, 0.12, { z: 0.06 }), Bc(0.055, 0.06, 0.25, { z: 0.2, rx: HP }),
      barrel(0.1, 1.9, 0.04, 0.035), P.cyl(0.042, 0.042, 0.08, { z: 2.0, rx: HP, color: STEEL }, 10),        // the 37 mm M6
      P.cyl(0.02, 0.02, 0.3, { x: 0.16, z: 0.2, rx: HP, color: STEEL }, 6),
    ]), at: [0, 0.27, 0.7], pitch: 0.03 },
    muzzle: [0, 0, 2.0],
  };
});

// ================================================================ light tanks

// ---------------------------------------------------------------- Light Tank Mk VIB: the little box hull on two
// Horstmann bogies, the driver's box on the left, the turret offset right with the twin Vickers
export const buildFaMkVI = (mats) => rig(once('mkvi', () => {
  const tx = 0.86, wr = 0.25, wy = wr + 0.05, roof = 1.45, fl = 0.95, w = 0.95;
  const bog = [0.55, -0.75], wheels = bog.flatMap((c) => [c + 0.33, c - 0.33]);
  const g = running({ tx, wheels, wr, front: { z: 1.55, y: 0.72, r: 0.28, teeth: 10 }, rear: { z: -1.72, y: 0.44, r: 0.3 }, rollers: [{ z: -0.1, y: 0.86, r: 0.08 }], width: 0.24, pitch: 0.13, wheelW: 0.2 });
  const up = (z, top, ww = w) => [z, [[0, fl], [ww, fl], [ww, top - 0.03], [ww - 0.03, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      // the bogies: bell cranks either side, the horizontal coil spring between, the bracket to the hull
      ...pair((s) => bog.flatMap((c) => [P.box(0.08, 0.1, 0.75, { x: s * (tx - 0.14), y: wy + 0.12, z: c, color: DARK }), P.cyl(0.07, 0.07, 0.4, { x: s * (tx - 0.14), y: wy + 0.24, z: c, rx: HP, color: STEEL }, 8),
        P.box(0.3, 0.25, 0.22, { x: s * (tx - 0.3), y: wy + 0.2, z: c, color: DARK })])).flat(),
      hullOf([[-1.95, [[0, 0.42], [0.62, 0.42], [0.62, fl], [0, fl]]], [1.55, [[0, 0.35], [0.62, 0.35], [0.62, fl], [0, fl]]], [1.95, [[0, 0.6], [0.62, 0.6], [0.62, fl - 0.05], [0, fl - 0.05]]]]),
      // the superstructure out over the tracks, the short glacis
      hullOf([up(-1.98, 1.25), up(-1.85, roof), up(1.05, roof), up(1.62, fl + 0.06, 0.92)]),
      // the driver's armoured box on the left front, its visor and hatch
      B(0.62, 0.2, 0.55, { x: -0.42, y: roof + 0.06, z: 0.95 }), B(0.62, 0.1, 0.28, { x: -0.42, y: roof - 0.02, z: 1.3, rx: 0.55 }),
      P.box(0.34, 0.04, 0.03, { x: -0.42, y: roof + 0.05, z: 1.24, color: GLASS }), ...hatchSq(-0.42, roof + 0.16, 0.9, 0.5, 0.42),
      // the mudguards, the stowage boxes on them, the long silencer on the left, the lamps
      ...pair((s) => [B(0.3, 0.03, 3.85, { x: s * (w + 0.08), y: fl + 0.02, z: -0.05 }), B(0.3, 0.03, 0.3, { x: s * (w + 0.08), y: fl - 0.08, z: 1.98, rx: 0.5 })]).flat(),
      B(0.26, 0.28, 0.6, { x: 1.03, y: fl + 0.17, z: 0.9 }), B(0.26, 0.22, 0.5, { x: -1.03, y: fl + 0.14, z: 0.7 }),
      P.cyl(0.1, 0.1, 1.3, { x: -1.03, y: fl + 0.13, z: -1.0, rx: HP, color: STEEL }, 10), P.cyl(0.04, 0.04, 0.25, { x: -1.03, y: fl + 0.13, z: -1.75, rx: HP, color: STEEL }, 6),
      ...pair((s) => headlight(s * 0.7, fl + 0.12, 1.75, false)).flat(), ...pair((s) => shackle(s * 0.4, 0.6, 1.98)).flat(),
      // the engine deck (right front and rear): louvres, filler, the radiator grille at the back
      ...grille(0.0, roof, -1.2, 1.2, 0.8, 6), ...grille(0.5, roof, 0.75, 0.5, 0.5, 4),
      P.cyl(0.07, 0.07, 0.04, { x: 0.65, y: roof + 0.02, z: -0.4, color: STEEL }, 10),
      ...pair((s) => P.box(0.1, 0.08, 0.04, { x: s * 0.7, y: 1.2, z: -1.99, color: RED })).flat(),
      ...roll(0, roof, -1.75, 1.2, 0.11), ...tools(-0.88, fl + 0.03, 0.0, ['shovel']),
    ]), 1.0, 0.3),
    turret: grime(merge([
      plateBox([[0.62, 0.42, 0.55, 0.1], [0.5, 0.56, 0.6, 0.12], [-0.4, 0.56, 0.6, 0.12], [-0.72, 0.45, 0.56, 0.1]]),
      B(0.7, 0.4, 0.3, { y: 0.27, z: -0.85 }),                                                                     // the radio bustle
      ...hatchSq(-0.1, 0.6, -0.15, 0.55, 0.45), B(0.24, 0.16, 0.2, { x: 0.2, y: 0.68, z: 0.25 }),                 // the hatch, the binocular periscope's hood
      P.box(0.16, 0.04, 0.02, { x: 0.2, y: 0.7, z: 0.36, color: GLASS }), ...aerial(-0.3, 0.46, -0.85, 0.75),
      ...pair((s) => P.cyl(0.04, 0.04, 0.25, { x: s * 0.5, y: 0.35, z: 0.05, rx: 0.9, color: STEEL }, 8)).flat(),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.6, 0.34, 0.16, { z: 0.06 }),
      P.cyl(0.045, 0.045, 0.55, { x: -0.1, z: 0.4, rx: HP, color: STEEL }, 10), P.cyl(0.024, 0.024, 0.8, { x: -0.1, z: 0.9, rx: HP, color: STEEL }, 6), // the .50 Vickers
      P.cyl(0.04, 0.04, 0.5, { x: 0.14, z: 0.35, rx: HP, color: STEEL }, 10), P.cyl(0.015, 0.015, 0.3, { x: 0.14, z: 0.75, rx: HP, color: STEEL }, 6), // the .303 Vickers
    ]),
  };
}), mats, { turretAt: [0.18, 1.45, 0.05], gunAt: [0, 0.3, 0.68], muzzle: 1.3, recoil: 0.04 });

// ---------------------------------------------------------------- M3A1 Stuart: the tall narrow hull, the high
// front sprocket and the big trailing idler on the ground, the rounded horseshoe turret
export const buildFaStuart = (mats) => rig(once('stuart', () => {
  const tx = 0.95, wr = 0.254, wy = wr + 0.05, roof = 1.6, fl = 1.04, w = 1.1;
  const bog = [0.85, -0.55], wheels = bog.flatMap((c) => [c + 0.27, c - 0.27]);
  const g = running({ tx, wheels, wr, front: { z: 1.85, y: 0.8, r: 0.3, teeth: 13 }, rear: { z: -1.6, y: 0.38, r: 0.33 },
    rollers: [{ z: 1.3, y: 0.97, r: 0.1 }, { z: 0.15, y: 0.97, r: 0.1 }, { z: -0.9, y: 0.95, r: 0.1 }], width: 0.3, pitch: 0.14, wheelW: 0.26 });
  const up = (z, top, ww = w) => [z, [[0, fl], [ww, fl], [ww, top - 0.04], [ww - 0.04, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      ...pair((s) => bog.flatMap((c) => [P.box(0.26, 0.28, 0.42, { x: s * (tx - 0.05), y: 0.66, z: c, color: DARK }), ...[-0.1, 0.1].map((d) => P.cyl(0.06, 0.07, 0.22, { x: s * tx, y: 0.55, z: c + d, color: STEEL }, 8)),
        P.box(0.08, 0.06, 0.55, { x: s * (tx + 0.15), y: 0.4, z: c, color: STEEL }), P.box(0.3, 0.2, 0.2, { x: s * (tx - 0.3), y: 0.72, z: c, color: DARK })])).flat(),
      ...pair((s) => [1.3, 0.15, -0.9].map((z) => P.box(0.08, 0.14, 0.08, { x: s * (tx - 0.15), y: 0.87, z, color: STEEL }))).flat(),
      ...pair((s) => P.box(0.08, 0.1, 0.55, { x: s * (tx - 0.1), y: 0.4, z: -1.35, rx: -0.4, color: STEEL })).flat(), // the idler's arm
      // the lower hull and its rounded transmission cover; the tall upper hull with the sponsons over the tracks
      hullOf([[-2.15, [[0, 0.45], [0.7, 0.45], [0.7, fl], [0, fl]]], [1.75, [[0, 0.42], [0.7, 0.42], [0.7, fl], [0, fl]]], [2.0, [[0, 0.45], [0.68, 0.45], [0.66, 0.9], [0, 0.9]]], [2.12, [[0, 0.55], [0.64, 0.55], [0.62, 0.72], [0, 0.72]]]]),
      hullOf([up(-2.15, 1.3), up(-2.02, roof), up(1.42, roof), up(1.72, fl + 0.05, 1.05)]),
      // the driver's and co-driver's hatches in the front plate with their vision blocks, the bow MG, the sponson MG ports
      ...pair((s) => [B(0.5, 0.42, 0.06, { x: s * 0.42, y: 1.32, z: 1.6, rx: 0.3 }), P.box(0.22, 0.05, 0.03, { x: s * 0.42, y: 1.42, z: 1.64, rx: 0.3, color: GLASS }),
        ...periscope(s * 0.42, roof, 1.25)]).flat(),
      ...mgBall(0.42, 1.18, 1.66, 0.3, 0.08),
      ...pair((s) => P.cyl(0.045, 0.045, 0.06, { x: s * 0.95, y: 1.3, z: 1.6, rx: HP, color: 0x1c1d18 }, 8)).flat(),
      ...pair((s) => [B(0.36, 0.03, 0.45, { x: s * tx, y: fl + 0.03, z: 1.85, rx: 0.2 }), B(0.36, 0.03, 0.3, { x: s * tx, y: fl, z: -2.05 })]).flat(),
      ...pair((s) => headlight(s * 0.8, 1.25, 1.78)).flat(), P.cyl(0.06, 0.06, 0.12, { x: -0.25, y: 1.55, z: 1.52, rx: HP, color: STEEL }, 10),
      ...pair((s) => shackle(s * 0.4, 0.6, 2.1)).flat(),
      // the engine deck: the grille doors, filler caps; the rear: the air cleaners, the exhaust deflector, the bedrolls
      ...grille(0, roof, -1.3, 1.3, 0.9, 7), ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 0.85, y: roof + 0.02, z: -0.5, color: STEEL }, 10)).flat(),
      ...pair((s) => P.cyl(0.15, 0.15, 0.45, { x: s * 0.65, y: 1.35, z: -2.25, color: DARK }, 12)).flat(),
      B(1.6, 0.4, 0.05, { y: 0.85, z: -2.2, rx: -0.3 }), ...roll(0, roof, -1.9, 1.2, 0.12),
      ...pair((s) => P.box(0.1, 0.08, 0.04, { x: s * 0.95, y: 1.2, z: -2.17, color: RED })).flat(),
      ...tools(0.75, roof, 0.4, ['shovel', 'axe']), ...pair((s) => rail(s * 1.0, roof, -0.3, 0.4, 'z')).flat(),
    ]), 1.2, 0.3),
    turret: grime(merge([
      castLump([[0.66, 0.42, 0.64, 0], [0.56, 0.6, 0.68, 0], [0.3, 0.7, 0.7, 0], [-0.3, 0.7, 0.7, 0], [-0.62, 0.68, 0.68, 0], [-0.66, 0.6, 0.66, 0]]),
      ...hatchSq(0, 0.7, -0.2, 0.75, 0.55), ...periscope(0.32, 0.7, 0.22), ...periscope(-0.32, 0.7, 0.22),
      P.cyl(0.025, 0.025, 0.35, { x: 0.62, y: 0.75, z: -0.35, color: STEEL }, 6), ...heavyMG(0.62, 0.95, -0.3, 0.6),  // the .30 on its pintle
      ...pair((s) => P.cyl(0.06, 0.06, 0.05, { x: s * 0.69, y: 0.35, z: -0.05, rz: HP, color: DARK }, 8)).flat(),     // the pistol ports
      ...aerial(-0.4, 0.66, -0.55, 0.8),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.7, 0.42, 0.14, { z: 0.04 }), B(0.36, 0.3, 0.2, { z: 0.2 }),                                             // the M22 combination mount's shield
      barrel(0.25, 1.95, 0.042, 0.035), P.cyl(0.045, 0.045, 0.1, { z: 2.22, rx: HP, color: STEEL }, 10),       // the 37 mm M6
      P.cyl(0.022, 0.022, 0.3, { x: 0.2, z: 0.25, rx: HP, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.6, -0.15], gunAt: [0, 0.34, 0.66], muzzle: 2.28 });

// ---------------------------------------------------------------- M24 Chaffee: the torsion-bar hull with the 60°
// glacis and sloped sides, the low turret with the long thin 75 mm, the cupola left
/** The Chaffee's chassis (M24, M19): the running gear, the lower hull, the sloped upper hull up to `roof`, the front
 * fittings, the fenders with their stowage boxes. */
function chaffeeChassis(roof = 1.72) {
  const tx = 1.18, wr = 0.325, wy = wr + 0.05, fl = 1.14;
  const wheels = [1.55, 0.78, 0.0, -0.78, -1.55];
  const g = running({ tx, wheels, wr, front: { z: 2.25, y: 0.92, r: 0.31, teeth: 12 }, rear: { z: -2.28, y: 0.62, r: 0.3 },
    rollers: [{ z: 1.15, y: 1.08, r: 0.1 }, { z: 0.0, y: 1.08, r: 0.1 }, { z: -1.15, y: 1.08, r: 0.1 }], width: 0.41, pitch: 0.15, wheelW: 0.34 });
  const up = (z, top, w = 1.4, k = 0.18) => [z, [[0, fl], [w, fl], [w - k, top], [0, top]]];
  return { gear: g.gear, wheel: g.wheel, fl, parts: [
    ...g.parts, ...arms(tx, wheels, wy, 1, 0.3),
    hullOf([[-2.45, [[0, 0.5], [0.88, 0.5], [0.88, fl], [0, fl]]], [2.2, [[0, 0.45], [0.88, 0.45], [0.88, fl], [0, fl]]], [2.45, [[0, 0.62], [0.86, 0.62], [0.86, fl - 0.08], [0, fl - 0.08]]]]),
    hullOf([up(-2.48, 1.5), up(-2.35, roof), up(1.25, roof), up(2.3, fl + 0.04, 1.38, 0.05)]),
    // the driver's and bow gunner's hatches with periscopes, the bow MG, the lamps, the hooks
    ...pair((s) => [...hatch(s * 0.5, roof, 0.9, 0.27), ...periscope(s * 0.5, roof + 0.05, 1.18)]).flat(),
    ...mgBall(0.5, 1.5, 1.68, 1.05, 0.09),
    ...pair((s) => headlight(s * 1.0, 1.32, 2.05)).flat(), ...pair((s) => shackle(s * 0.55, 0.7, 2.45)).flat(),
    ...spareLinks(-0.15, 1.55, 1.55, 3, 0.42, 1.05, 0.16),
    // the fenders with their stowage boxes and the tools along them
    ...pair((s) => [B(0.5, 0.03, 4.8, { x: s * 1.2, y: fl + 0.02, z: 0 }), B(0.5, 0.03, 0.4, { x: s * 1.2, y: fl - 0.1, z: 2.55, rx: 0.5 }),
      B(0.3, 0.32, 0.9, { x: s * 1.3, y: fl + 0.18, z: -1.1 })]).flat(),
    ...tools(1.0, fl + 0.02, 0.6, ['shovel', 'axe']),
  ] };
}
export const buildFaChaffee = (mats) => rig(once('chaffee', () => {
  const roof = 1.72, c = chaffeeChassis(roof);
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge([
      ...c.parts,
      // the engine deck: two grilles, the access doors; the rear's louvres, exhausts and lights
      ...pair((s) => grille(s * 0.55, roof, -1.6, 0.8, 1.2, 8)).flat(), P.box(1.9, 0.04, 0.6, { y: roof + 0.02, z: -0.55, color: DARK }),
      ...[0.9, 1.05, 1.2, 1.35].map((y) => P.box(1.4, 0.04, 0.05, { y, z: -2.48, color: DARK })),
      ...pair((s) => exhaust(s * 0.75, 1.0, -2.45, 0.2, 0.08)).flat(), ...pair((s) => P.box(0.1, 0.08, 0.04, { x: s * 1.1, y: 1.4, z: -2.47, color: RED })).flat(),
      ...roll(0, roof, -2.3, 1.2, 0.12),
    ]), 1.3, 0.3),
    turret: grime(merge([
      plateBox([[0.82, 0.5, 0.62, 0.14], [0.6, 0.82, 0.72, 0.2], [-0.4, 0.86, 0.74, 0.2], [-1.05, 0.74, 0.68, 0.18], [-1.3, 0.52, 0.6, 0.14]]),
      // the commander's cupola (left) with its vision blocks, the loader's hatch, the .50 on the bustle
      Bc(0.32, 0.34, 0.2, { x: -0.4, y: 0.82, z: -0.35 }, 14), ...hatch(-0.4, 0.92, -0.35, 0.26),
      ...Array.from({ length: 6 }, (_, k) => P.box(0.1, 0.05, 0.02, { x: -0.4 + Math.sin(k * 1.05) * 0.33, y: 0.86, z: -0.35 + Math.cos(k * 1.05) * 0.33, ry: k * 1.05, color: GLASS })),
      ...hatchSq(0.42, 0.74, -0.3, 0.45, 0.5), ...periscope(0.4, 0.74, 0.2), ...periscope(-0.05, 0.74, 0.3),
      P.cyl(0.03, 0.03, 0.4, { x: 0.15, y: 0.92, z: -0.95, color: STEEL }, 6), ...heavyMG(0.15, 1.15, -0.85),
      B(1.0, 0.3, 0.15, { y: 0.4, z: -1.35 }), ...aerial(-0.5, 0.68, -1.0, 0.85),
      ...eyes([[0.55, 0.3], [-0.55, 0.3]], 0.72),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.5, 0.52, 0.2, { z: 0.06 }), Bc(0.09, 0.1, 0.35, { z: 0.3, rx: HP }),                                   // the narrow mantlet
      barrel(0.4, 2.85, 0.05, 0.042), P.cyl(0.05, 0.05, 0.08, { z: 3.25, rx: HP, color: STEEL }, 10),            // the 75 mm M6
      P.cyl(0.022, 0.022, 0.25, { x: 0.2, z: 0.3, rx: HP, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.72, -0.15], gunAt: [0, 0.38, 0.85], muzzle: 3.3 });

// ---------------------------------------------------------------- M19 GMC: the Chaffee's chassis with the engine moved
// forward into the middle, the open-topped turret at the back with the twin 40 mm Bofors M2 side by side, their
// four-round clips standing in the feed guides, the gunners' seats either side, the ready racks round the walls
export const buildFaM19 = (mats) => rig(once('m19', () => {
  const roof = 1.72, c = chaffeeChassis(roof), n = 8, R = 1.02;
  const ring = Array.from({ length: n }, (_, k) => { const a = (k / n) * PI * 2 + PI / n; return [Math.sin(a) * R * 1.05, Math.cos(a) * R * 0.95]; });
  const twin = (x) => [
    B(0.24, 0.3, 0.95, { x, z: -0.1 }),                                                                       // the breech casing
    ...[0, 1, 2, 3].map((k) => P.cyl(0.026, 0.026, 0.45, { x, y: 0.2 + k * 0.06, z: -0.2, rx: HP, color: 0x9a7c3a, surf: 'metal' }, 8)), // a clip of four
    ...pair((s) => P.box(0.025, 0.42, 0.05, { x: x + s * 0.08, y: 0.33, z: -0.2, color: STEEL })).flat(),       // the feed guides
    P.cyl(0.07, 0.07, 0.5, { x, z: 0.6, rx: HP, color: STEEL }, 10), P.cyl(0.045, 0.04, 2.0, { x, z: 1.35, rx: HP, ...cam() }, 10), // the recoil spring, the barrel
    P.cyl(0.08, 0.045, 0.3, { x, z: 2.45, rx: HP, color: STEEL }, 10),                                         // the conical flash hider
  ];
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge([
      ...c.parts,
      // the engine deck in the middle: two grilles, the doors; the rear plate under the turret, the exhausts, lights
      ...pair((s) => grille(s * 0.55, roof, 0.05, 0.8, 0.9, 6)).flat(), P.box(1.9, 0.04, 0.3, { y: roof + 0.02, z: 0.65, color: DARK }),
      ...pair((s) => exhaust(s * 0.75, 1.0, -2.45, 0.2, 0.08)).flat(), ...pair((s) => P.box(0.1, 0.08, 0.04, { x: s * 1.1, y: 1.4, z: -2.47, color: RED })).flat(),
      P.cyl(1.0, 1.0, 0.06, { y: roof + 0.03, z: -1.35, color: STEEL }, 22),                                    // the turret race
      ...aerial(-1.0, roof, 0.9, 0.85),
    ]), 1.3, 0.3),
    turret: grime(merge([
      P.cyl(0.98, 0.98, 0.05, { y: 0.03, color: DARK }, 20),                                                    // the floor
      ...walls(ring, 0.72, 0.2, 0.02),                                                                           // the open box, its plates leaning in
      P.cyl(0.28, 0.34, 0.55, { y: 0.3, z: 0.0, color: DARK }, 12),                                             // the mount's pedestal
      ...pair((s) => [B(0.08, 0.62, 0.5, { x: s * 0.42, y: 0.55, z: 0.05 }),                                    // the cradle's side frames
        P.box(0.3, 0.05, 0.28, { x: s * 0.62, y: 0.45, z: -0.35, color: 0x2e2e28 }), P.box(0.06, 0.4, 0.06, { x: s * 0.62, y: 0.22, z: -0.35, color: STEEL }), // the gunners' seats
        P.box(0.08, 0.12, 0.08, { x: s * 0.6, y: 0.95, z: 0.05, color: STEEL }), P.box(0.08, 0.06, 0.02, { x: s * 0.6, y: 1.0, z: 0.1, rx: -0.6, color: GLASS }), // their reflector sights
      ]).flat(),
      ...[-0.6, -0.2, 0.2, 0.6].map((x) => P.box(0.3, 0.32, 0.18, { x, y: 0.2, z: -0.85, color: AMMO })),         // the ready racks of clips round the back
    ]), 0.9, 0, 0.3),
    gun: merge([P.cyl(0.04, 0.04, 0.85, { rz: HP, color: STEEL }, 8), ...twin(-0.2), ...twin(0.2)].map((g) => g.rotateX(-0.6))),
  };
}), mats, { turretAt: [0, 1.72, -1.35], gunAt: [0, 0.78, 0.1], muzzle: 2.6, recoil: 0.04 });

// ================================================================ the Crusader's chassis (Christie, five big wheels)

const crusaderChassis = () => {
  const tx = 1.16, wr = 0.4, wy = wr + 0.05, roof = 1.55, fl = 1.0;
  const wheels = [1.95, 0.98, 0.0, -0.98, -1.95];
  const g = running({ tx, wheels, wr, front: { z: 2.68, y: 0.62, r: 0.3 }, rear: { z: -2.65, y: 0.62, r: 0.32, teeth: 12 }, sag: true, width: 0.27, pitch: 0.14, wheelW: 0.3, tyre: 0.12 });
  const up = (z, top, w = 1.3) => [z, [[0, fl], [w, fl], [w, top - 0.03], [w - 0.12, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    parts: [
      ...g.parts,
      // the Christie swing arms up into the double hull side, the springs' housings between the plates
      ...pair((s) => wheels.flatMap((z) => [P.box(0.08, 0.38, 0.12, { x: s * (tx - 0.2), y: wy + 0.18, z: z + 0.1, rx: 0.3, color: STEEL }), P.box(0.12, 0.12, 0.2, { x: s * (tx - 0.25), y: wy + 0.36, z: z + 0.18, color: DARK })])).flat(),
      hullOf([[-2.85, [[0, 0.5], [0.95, 0.5], [0.95, fl], [0, fl]]], [2.45, [[0, 0.45], [0.95, 0.45], [0.95, fl], [0, fl]]], [2.75, [[0, 0.62], [0.9, 0.62], [0.9, fl - 0.1], [0, fl - 0.1]]]]),
      // the upper hull: the long low body out over the tracks, the short glacis
      hullOf([up(-2.9, 1.38), up(-2.78, roof), up(1.55, roof), up(1.72, 1.32), up(2.55, 1.18, 1.02), up(2.7, fl + 0.02, 0.92)]),
      // the driver's cab, raised on the right front, its visor; the plate on the left where the Mk I's MG turret was
      B(0.7, 0.18, 0.85, { x: 0.48, y: roof - 0.02, z: 1.95 }), B(0.7, 0.32, 0.06, { x: 0.48, y: 1.42, z: 2.37 }),
      P.box(0.4, 0.05, 0.03, { x: 0.48, y: 1.5, z: 2.41, color: GLASS }), ...hatchSq(0.48, roof + 0.07, 1.85, 0.5, 0.45),
      B(0.65, 0.04, 0.6, { x: -0.48, y: 1.32, z: 2.05 }),
      // the long mudguards over the tracks, the sand shields, the stowage bins and the tools on them
      ...pair((s) => [B(0.36, 0.03, 5.4, { x: s * 1.2, y: 1.22, z: 0.0 }), B(0.36, 0.03, 0.45, { x: s * 1.2, y: 1.12, z: 2.85, rx: 0.45 }),
        B(0.34, 0.35, 0.6, { x: s * 1.2, y: 1.4, z: 1.5 }), ...Array.from({ length: 4 }, (_, k) => B(0.03, 0.28, 0.9, { x: s * 1.39, y: 1.06, z: -1.85 + k * 1.15 }))]).flat(),
      ...tools(-1.25, 1.24, -0.2, ['shovel', 'axe']),
      ...pair((s) => headlight(s * 0.8, 1.32, 2.6)).flat(), ...pair((s) => shackle(s * 0.5, 0.7, 2.75)).flat(),
      // the long engine deck: the big louvred grilles, the fillers, the jettisonable fuel drum on the back
      ...grille(0, roof, -0.9, 1.6, 1.3, 8), ...grille(0, roof, -2.25, 1.8, 0.8, 6),
      ...pair((s) => P.cyl(0.08, 0.08, 0.04, { x: s * 0.95, y: roof + 0.02, z: 0.2, color: STEEL }, 10)).flat(),
      P.cyl(0.28, 0.28, 0.9, { x: -0.55, y: 1.25, z: -3.2, rz: HP, color: DARK }, 14), ...pair((s) => P.box(0.06, 0.4, 0.4, { x: -0.55 + s * 0.3, y: 1.15, z: -3.0, color: STEEL })).flat(),
      ...exhaust(0.6, 0.8, -2.85, 0.25, 0.08), ...pair((s) => P.box(0.1, 0.08, 0.04, { x: s * 1.15, y: 1.3, z: -2.87, color: RED })).flat(),
    ],
  };
};

// ---------------------------------------------------------------- Crusader III: the low faceted turret with the
// re-entrant sides, the 6-pounder in its broad mantlet
export const buildFaCrusader = (mats) => rig(once('crusader', () => {
  const c = crusaderChassis();
  const band = (z, w, h) => [z, [[0, 0], [w, 0], [w, h * 0.42], [w - 0.24, h], [0, h]]];
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge(c.parts), 1.2, 0.3),
    turret: grime(merge([
      stationHull([band(0.85, 0.62, 0.7), band(0.68, 0.96, 0.74), band(-0.6, 0.98, 0.74), band(-1.05, 0.7, 0.7)], cam()),
      ...hatchSq(-0.25, 0.74, -0.25, 0.55, 0.6), ...hatch(0.3, 0.74, -0.35, 0.2), ...periscope(0.3, 0.74, 0.2), ...periscope(-0.2, 0.74, 0.25),
      B(1.1, 0.4, 0.25, { y: 0.34, z: -1.15 }),                                                                    // the stowage bin on the back
      ...pair((s) => P.cyl(0.05, 0.05, 0.28, { x: s * 0.78, y: 0.45, z: 0.25, rx: 0.85, color: STEEL }, 8)).flat(),
      ...aerial(0.45, 0.7, -0.7, 0.85), ...eyes([[0.5, 0.0], [-0.5, 0.0]], 0.72),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.95, 0.54, 0.18, { z: 0.06 }), B(0.42, 0.36, 0.16, { x: -0.05, z: 0.22 }),                                // the broad mantlet
      barrel(0.3, 2.45, 0.05, 0.04), P.cyl(0.055, 0.055, 0.14, { z: 2.6, rx: HP, color: STEEL }, 10),           // the 6-pounder and its counterweight
      P.cyl(0.024, 0.024, 0.3, { x: 0.25, z: 0.25, rx: HP, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.55, 0.45], gunAt: [0, 0.36, 0.93], muzzle: 2.8 });

// ---------------------------------------------------------------- Crusader AA Mk III: the low steep-sided turret
// with the twin 20 mm Oerlikons raised
export const buildFaCrusaderAA = (mats) => rig(once('crusaderAA', () => {
  const c = crusaderChassis();
  const oer = (x) => [P.box(0.14, 0.18, 0.55, { x, z: 0.1, color: STEEL }), P.cyl(0.03, 0.035, 1.6, { x, z: 1.1, rx: HP, color: STEEL }, 8),
    P.cyl(0.045, 0.045, 0.25, { x, z: 0.5, rx: HP, color: STEEL }, 8), P.cyl(0.03, 0.03, 0.1, { x, z: 1.95, rx: HP, color: STEEL }, 8),
    P.cyl(0.16, 0.16, 0.1, { x, y: 0.15, z: 0.0, color: AMMO }, 14)];                                                // the drum magazine
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge(c.parts), 1.2, 0.3),
    turret: grime(merge([
      plateBox([[0.8, 0.5, 0.62, 0.3], [0.55, 0.86, 0.75, 0.38], [-0.55, 0.86, 0.75, 0.38], [-0.85, 0.6, 0.65, 0.3]]),
      ...hatchSq(0, 0.75, -0.35, 0.6, 0.4), ...periscope(0.25, 0.75, 0.0), B(0.08, 0.3, 0.2, { x: -0.2, y: 0.9, z: 0.0 }),
      P.box(0.12, 0.12, 0.04, { x: -0.2, y: 1.05, z: 0.0, color: STEEL }),                                         // the reflector sight
      ...aerial(0.45, 0.68, -0.6, 0.8),
    ]), 0.9, 0, 0.3),
    gun: merge([B(0.75, 0.42, 0.16, { z: 0.0 }), ...oer(-0.2), ...oer(0.2)]).rotateX(-0.7),
  };
}), mats, { turretAt: [0, 1.55, 0.35], gunAt: [0, 0.48, 0.55], muzzle: 1.9, recoil: 0.04 });

// ---------------------------------------------------------------- Comet: Christie with return rollers, the upright
// nose plate, the boxy turret with its cast mantlet and bustle bin, the fishtail exhausts
export const buildFaComet = (mats) => rig(once('comet', () => {
  const tx = 1.29, wr = 0.41, wy = wr + 0.05, roof = 1.88, fl = 1.36;
  const wheels = [1.95, 1.0, 0.05, -0.9, -1.85];
  const g = running({ tx, wheels, wr, front: { z: 2.78, y: 0.78, r: 0.33 }, rear: { z: -2.72, y: 0.8, r: 0.34, teeth: 14 },
    rollers: [1.5, 0.52, -0.42, -1.38].map((z) => ({ z, y: 1.18, r: 0.11 })), width: 0.46, pitch: 0.16, wheelW: 0.38, tyre: 0.12 });
  const up = (z, top, w = 1.4) => [z, [[0, fl], [w, fl], [w, top - 0.04], [w - 0.06, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      ...pair((s) => wheels.flatMap((z) => [P.box(0.08, 0.42, 0.12, { x: s * (tx - 0.3), y: wy + 0.2, z: z + 0.1, rx: 0.3, color: STEEL }), P.box(0.14, 0.14, 0.22, { x: s * (tx - 0.36), y: wy + 0.42, z: z + 0.18, color: DARK })])).flat(),
      hullOf([[-2.95, [[0, 0.55], [0.98, 0.55], [0.98, fl], [0, fl]]], [2.6, [[0, 0.5], [0.98, 0.5], [0.98, fl], [0, fl]]], [2.98, [[0, 0.85], [0.95, 0.85], [0.95, fl], [0, fl]]]]),
      // the upper hull: the near-upright nose plate, the flat roof, the rear plate
      hullOf([up(-3.05, 1.7), up(-2.95, roof), up(2.88, roof), up(2.98, fl + 0.02)]),
      // the driver's visor (right) and the hull BESA (left) on the nose plate, the driver's hatch, the lamps
      B(0.5, 0.18, 0.08, { x: 0.5, y: 1.68, z: 3.0 }), P.box(0.34, 0.05, 0.03, { x: 0.5, y: 1.68, z: 3.05, color: GLASS }),
      ...mgBall(-0.5, 1.62, 2.98, 0, 0.1), ...hatchSq(0.5, roof, 2.5, 0.55, 0.5), ...periscope(0.5, roof + 0.05, 2.78),
      ...pair((s) => headlight(s * 1.05, 1.55, 3.0)).flat(), ...pair((s) => shackle(s * 0.55, 0.9, 2.98)).flat(),
      // the high track guards with the bins along them, front and rear guards
      ...pair((s) => [B(0.5, 0.04, 6.1, { x: s * 1.3, y: fl + 0.04, z: 0 }), B(0.5, 0.04, 0.4, { x: s * 1.3, y: fl - 0.1, z: 3.2, rx: 0.6 }),
        ...[1.8, 0.55, -0.7].map((z) => B(0.4, 0.36, 1.0, { x: s * 1.35, y: fl + 0.24, z })), ...[1.8, 0.55, -0.7].map((z) => P.box(0.12, 0.04, 0.04, { x: s * 1.56, y: fl + 0.3, z, color: STEEL }))]).flat(),
      // the engine deck: the grilles, the hatches; the rear: the fishtail exhausts, the stowage box
      ...grille(0, roof, -1.8, 1.8, 1.1, 8), P.box(2.2, 0.04, 0.7, { y: roof + 0.02, z: -0.75, color: DARK }),
      ...pair((s) => [P.cyl(0.09, 0.09, 0.5, { x: s * 0.75, y: 1.45, z: -3.3, rx: 0.9, color: STEEL }, 10), P.box(0.32, 0.08, 0.3, { x: s * 0.75, y: 1.22, z: -3.5, rx: 0.5, color: STEEL }),
        P.box(0.1, 0.08, 0.04, { x: s * 1.2, y: 1.6, z: -3.06, color: RED })]).flat(),
      B(1.0, 0.4, 0.3, { y: 1.1, z: -3.08 }), ...tools(0.55, roof, -0.3, ['shovel', 'pick']),
    ]), 1.3, 0.3),
    turret: grime(merge([
      plateBox([[1.0, 0.8, 0.8, 0.1], [0.78, 1.07, 0.86, 0.1], [-0.72, 1.07, 0.86, 0.1], [-1.02, 0.96, 0.82, 0.08]]),
      B(1.7, 0.5, 0.35, { y: 0.4, z: -1.17 }),                                                                     // the bustle's stowage bin
      // the commander's all-round vision cupola (left), the loader's hatch, periscopes, the smoke dischargers
      Bc(0.3, 0.33, 0.22, { x: -0.45, y: 0.97, z: -0.25 }, 14), ...hatch(-0.45, 1.08, -0.25, 0.25),
      ...Array.from({ length: 7 }, (_, k) => P.box(0.1, 0.05, 0.02, { x: -0.45 + Math.sin(k * 0.9) * 0.32, y: 1.0, z: -0.25 + Math.cos(k * 0.9) * 0.32, ry: k * 0.9, color: GLASS })),
      ...hatchSq(0.45, 0.86, -0.2, 0.5, 0.55), ...periscope(0.45, 0.86, 0.35),
      ...pair((s) => [0, 1].map((k) => P.cyl(0.05, 0.05, 0.3, { x: s * (0.95 - k * 0.1), y: 0.55, z: 0.5, rx: 0.8, color: STEEL }, 8))).flat(),
      ...aerial(0.55, 0.86, -0.85, 0.85), ...eyes([[0.65, 0.5], [-0.65, 0.5]], 0.86),
    ]), 0.9, 0, 0.3),
    gun: merge([
      Bc(0.32, 0.32, 0.9, { z: 0.05, rz: HP, sx: 0.85 }, 14), B(0.6, 0.45, 0.25, { z: 0.22 }),                    // the cast mantlet
      barrel(0.3, 3.55, 0.065, 0.052), P.cyl(0.06, 0.06, 0.1, { z: 3.82, rx: HP, color: STEEL }, 12),           // the 77 mm HV
      P.cyl(0.024, 0.024, 0.3, { x: 0.28, z: 0.3, rx: HP, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.88, 0.45], gunAt: [0, 0.43, 1.03], muzzle: 3.9 });

// ================================================================ heavy tanks

// ---------------------------------------------------------------- Churchill IV: the tracks round the panniers (the
// pilot, with the side bins, the turret's spare links and the deck's jerrycans added)
export const buildFaChurchill = (mats) => rig(once('churchill', () => {
  const tx = 1.35, wr = 0.2, wy = wr + 0.05;
  const wheels = Array.from({ length: 11 }, (_, k) => 2.75 - k * 0.55);
  const belt = [{ z: -3.5, y: 1.12, r: 0.38 }, { z: -2.95, y: 0.55, r: 0.1 }, ...wheels.slice().reverse().map((z) => ({ z, y: wy, r: wr + 0.03 })),
    { z: 3.0, y: 0.5, r: 0.1 }, { z: 3.45, y: 1.2, r: 0.34 }, { z: 2.9, y: 1.55, r: 0.04 }, { z: -2.9, y: 1.55, r: 0.04 }];
  const gear = { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr };
  const roof = 1.9;
  return {
    gear, wheel: roadWheelGeometry(wr, 0.28, DARK, 0, 0.18),
    hull: grime(merge([
      ...pair((s) => trackBelt(s * tx, belt, { width: 0.36, pitch: 0.2 })).flat(),
      ...pair((s) => [...sprocket(s * tx, 1.12, -3.5, 0.38, 0.32, 9), ...sprocket(s * tx, 1.2, 3.45, 0.34, 0.32)]).flat(),
      // the panniers inside the track loop: the escape doors, the air louvres
      ...pair((s) => [
        B(0.5, 1.01, 6.0, { x: s * 1.3, y: 1.055, z: -0.05 }),
        P.box(0.04, 0.6, 0.75, { x: s * 1.56, y: 1.0, z: 0.1, color: DARK }),
        P.cyl(0.05, 0.05, 0.05, { x: s * 1.58, y: 1.0, z: 0.35, rz: HP, color: STEEL }, 8),
        ...Array.from({ length: 6 }, (_, k) => P.box(0.06, 0.04, 0.5, { x: s * 1.57, y: 0.72 + k * 0.1, z: -2.15, color: DARK })),
        B(0.08, 0.7, 0.6, { x: s * 1.55, y: 1.0, z: -2.15 }),
      ]).flat(),
      ...pair((s) => wheels.map((z) => P.box(0.06, 0.18, 0.4, { x: s * (tx - 0.16), y: 0.4, z, color: STEEL }))).flat(),
      hullOf([[-3.15, [[0, 0.45], [1.05, 0.45], [1.05, 1.82], [1.0, 1.86], [0, 1.86]]], [2.75, [[0, 0.45], [1.05, 0.45], [1.05, roof - 0.04], [1.0, roof], [0, roof]]],
        [3.05, [[0, 0.5], [1.05, 0.5], [1.05, 1.6], [1.0, 1.62], [0, 1.62]]]]),
      // the mudguards over the top runs, their horns; the stowage bins along them
      ...pair((s) => [B(0.56, 0.04, 6.3, { x: s * 1.3, y: 1.66, z: -0.05 }), B(0.5, 0.04, 0.55, { x: s * 1.33, y: 1.58, z: 3.4, rx: 0.5 }),
        B(0.4, 0.3, 1.1, { x: s * 1.3, y: 1.83, z: 1.2 }), B(0.4, 0.3, 0.8, { x: s * 1.3, y: 1.83, z: -1.6 })]).flat(),
      // the nose: the driver's visor (right), the hull BESA (left), the lights, the tow hooks
      P.box(0.5, 0.16, 0.06, { x: 0.45, y: 1.38, z: 3.06, color: DARK }), P.box(0.3, 0.05, 0.03, { x: 0.45, y: 1.38, z: 3.09, color: GLASS }),
      ...mgBall(-0.45, 1.3, 3.08, 0, 0.12),
      ...pair((s) => headlight(s * 0.8, 1.68, 2.98)).flat(), ...pair((s) => shackle(s * 0.6, 0.6, 3.08)).flat(),
      ...spareLinks(0, 1.1, 3.08, 4, 0.36, 1.5, 0.2),
      // the roof: the driver's and gunner's hatches, the engine deck's covers, louvres and the exhausts
      ...pair((s) => [...hatchSq(s * 0.45, roof, 2.2, 0.5, 0.45), ...periscope(s * 0.45, roof + 0.05, 2.55)]).flat(),
      ...grille(0, roof, -2.3, 1.5, 1.1, 8), P.box(1.9, 0.05, 0.8, { y: roof + 0.025, z: -1.2, color: DARK }),
      ...pair((s) => exhaust(s * 0.7, 1.55, -3.15, 0.35, 0.08)).flat(),
      ...tools(-0.9, roof + 0.05, -1.2, ['shovel', 'pick']), ...pair((s) => jerrycan(s * 0.75, roof, -3.0)).flat(),
      ...pair((s) => B(0.4, 0.3, 0.3, { x: s * 0.7, y: 1.2, z: -3.25 })).flat(),
    ]), 1.3, 0.3),
    turret: grime(merge([
      castBox([[0.85, 0.5, 0.56], [0.72, 0.72, 0.66], [0.45, 0.82, 0.7], [-0.3, 0.84, 0.72], [-0.8, 0.8, 0.7], [-1.0, 0.62, 0.64]]),
      ...hatch(-0.35, 0.71, -0.3, 0.28), ...hatchSq(0.35, 0.71, -0.35, 0.45, 0.55),
      ...periscope(-0.35, 0.71, 0.05), ...periscope(0.35, 0.71, 0.1),
      P.cyl(0.07, 0.07, 0.25, { x: 0.6, y: 0.62, z: 0.25, rx: 0.8, color: STEEL }, 8),
      P.box(0.2, 0.08, 0.2, { y: 0.74, z: -0.65, color: DARK }),
      ...eyes([[0.5, 0.3], [-0.5, 0.3]], 0.69), ...aerial(0.4, 0.55, -0.85),
      ...roll(0, 0.25, -1.05, 1.1, 0.12),
      ...pair((s) => [-0.45, -0.27, -0.09].map((z) => P.box(0.05, 0.4, 0.15, { x: s * 0.85, y: 0.36, z, color: 0x2a2a26 }))).flat(),        // spare track links on the sides
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.62, 0.4, 0.22, { z: 0.05 }), Bc(0.08, 0.09, 0.3, { z: 0.3, rx: HP }),
      barrel(0.45, 2.45, 0.042, 0.035), P.cyl(0.045, 0.045, 0.14, { z: 2.6, rx: HP, color: STEEL }, 12),       // the 6-pounder, its counterweight
      P.cyl(0.02, 0.02, 0.2, { x: 0.2, z: 0.25, rx: HP, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.9, 0.85], gunAt: [0, 0.33, 0.82], muzzle: 2.85 });

// ---------------------------------------------------------------- M26 Pershing: torsion bars and six wheels, the
// broad hull with its 46° glacis, the long cast turret, the 90 mm with its double-baffle brake
export const buildFaPershing = (mats) => rig(once('pershing', () => {
  const tx = 1.42, wr = 0.33, wy = wr + 0.05, roof = 1.9, fl = 1.24;
  const wheels = [2.0, 1.25, 0.5, -0.25, -1.0, -1.75];
  const g = running({ tx, wheels, wr, front: { z: 2.7, y: 0.66, r: 0.3 }, rear: { z: -2.58, y: 0.78, r: 0.33, teeth: 13 },
    rollers: [1.62, 0.88, 0.12, -0.62, -1.38].map((z) => ({ z, y: 1.14, r: 0.1 })), extra: [{ z: 2.42, y: 0.32, r: 0.17 }], width: 0.58, pitch: 0.16, wheelW: 0.46 });
  const up = (z, top, w = 1.62) => [z, [[0, fl], [w, fl], [w, top - 0.04], [w - 0.05, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...arms(tx, wheels, wy, -1, 0.36),
      hullOf([[-2.92, [[0, 0.55], [1.08, 0.55], [1.08, fl], [0, fl]]], [2.55, [[0, 0.5], [1.08, 0.5], [1.08, fl], [0, fl]]], [2.95, [[0, 0.72], [1.04, 0.72], [1.04, fl - 0.05], [0, fl - 0.05]]]]),
      hullOf([up(-3.0, 1.6), up(-2.88, roof), up(1.95, roof), up(2.75, fl + 0.04, 1.58)]),
      // the driver's and bow gunner's hatches, periscopes; the bow MG; the lamps; spare links on the glacis
      ...pair((s) => [...hatchSq(s * 0.55, roof, 1.6, 0.5, 0.5), ...periscope(s * 0.55, roof + 0.05, 1.88)]).flat(),
      ...mgBall(0.55, 1.55, 2.4, 0.8, 0.1),
      ...pair((s) => headlight(s * 1.25, 1.45, 2.45)).flat(), ...pair((s) => shackle(s * 0.6, 0.78, 2.95)).flat(),
      ...spareLinks(-0.3, 1.6, 2.35, 4, 0.55, 0.8, 0.16),
      // the fenders, their front flaps, the boxes and tools on them
      ...pair((s) => [B(0.62, 0.03, 5.9, { x: s * 1.45, y: fl + 0.02, z: -0.1 }), B(0.62, 0.03, 0.45, { x: s * 1.45, y: fl - 0.12, z: 2.98, rx: 0.55 }),
        B(0.4, 0.34, 1.2, { x: s * 1.55, y: fl + 0.19, z: -1.4 })]).flat(),
      ...tools(1.25, fl + 0.02, 0.4, ['shovel', 'axe', 'pick']),
      // the engine deck: the grille doors; the rear: the exhaust deflectors, lights, the tow pintle
      ...pair((s) => grille(s * 0.6, roof, -1.85, 0.95, 1.4, 9)).flat(), P.box(2.4, 0.04, 0.7, { y: roof + 0.02, z: -0.7, color: DARK }),
      B(2.4, 0.45, 0.06, { y: 1.05, z: -3.05, rx: -0.35 }), ...pair((s) => P.box(0.12, 0.1, 0.05, { x: s * 1.4, y: 1.55, z: -3.02, color: RED })).flat(),
      P.box(0.14, 0.22, 0.14, { y: 0.72, z: -3.0, color: STEEL }), ...roll(0, roof, -2.7, 1.5, 0.13),
    ]), 1.3, 0.3),
    turret: grime(merge([
      castBox([[1.08, 0.72, 0.72], [0.95, 1.05, 0.84], [0.45, 1.18, 0.9], [-0.5, 1.18, 0.9], [-1.25, 1.0, 0.84], [-1.75, 0.72, 0.74]]),
      // the commander's cupola (right) with its vision blocks and the .50, the loader's hatch, periscopes, the vent
      Bc(0.33, 0.36, 0.22, { x: 0.5, y: 0.98, z: -0.35 }, 14), ...hatch(0.5, 1.09, -0.35, 0.27),
      ...Array.from({ length: 6 }, (_, k) => P.box(0.1, 0.05, 0.02, { x: 0.5 + Math.sin(k * 1.05) * 0.35, y: 1.02, z: -0.35 + Math.cos(k * 1.05) * 0.35, ry: k * 1.05, color: GLASS })),
      P.cyl(0.03, 0.03, 0.3, { x: 0.5, y: 1.22, z: -0.72, color: STEEL }, 6), ...heavyMG(0.5, 1.4, -0.62),
      ...hatchSq(-0.48, 0.9, -0.3, 0.5, 0.55), ...periscope(-0.45, 0.9, 0.3), ...periscope(0.2, 0.9, 0.45),
      P.sphere(0.13, { x: -0.1, y: 0.88, z: -1.0, sy: 0.6, color: DARK }, 10, 6),
      ...aerial(-0.5, 0.78, -1.45, 0.85), ...eyes([[0.75, 0.55], [-0.75, 0.55], [0.0, -1.35]], 0.86),
      B(1.3, 0.3, 0.2, { y: 0.4, z: -1.82, rx: 0.15 }),                                                             // the bustle's rack
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(1.05, 0.68, 0.22, { z: 0.08 }), B(0.6, 0.5, 0.25, { z: 0.28 }),                                            // the big cast mantlet
      barrel(0.4, 4.25, 0.075, 0.062), ...brake(4.65, 0.065, 'double'),                                           // the 90 mm M3
      P.cyl(0.024, 0.024, 0.3, { x: 0.35, z: 0.3, rx: HP, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.9, 0.15], gunAt: [0, 0.45, 1.1], muzzle: 5.1 });

// ---------------------------------------------------------------- Centurion Mk I: three Horstmann units a side
// behind the skirting plates, the pointed glacis, the broad flat turret with the 17-pounder and the 20 mm Polsten
export const buildFaCenturion = (mats) => rig(once('centurion', () => {
  const tx = 1.38, wr = 0.33, wy = wr + 0.05, roof = 1.95, fl = 1.5;
  const units = [1.9, 0.0, -1.9], wheels = units.flatMap((c) => [c + 0.45, c - 0.45]);
  const g = running({ tx, wheels, wr, front: { z: 3.3, y: 0.85, r: 0.35 }, rear: { z: -3.32, y: 0.86, r: 0.36, teeth: 14 },
    rollers: [2.4, 1.45, 0.48, -0.48, -1.45, -2.4].map((z) => ({ z, y: 1.3, r: 0.1 })), width: 0.6, pitch: 0.16, wheelW: 0.48 });
  const up = (z, top, w = 1.55) => [z, [[0, fl], [w, fl], [w, top - 0.04], [w - 0.06, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts,
      // the Horstmann units: the bogie frame, the three horizontal springs, the bracket to the hull
      ...pair((s) => units.flatMap((c) => [P.box(0.14, 0.2, 1.1, { x: s * (tx - 0.36), y: 0.6, z: c, color: DARK }), P.cyl(0.08, 0.08, 0.75, { x: s * (tx - 0.36), y: 0.76, z: c, rx: HP, color: STEEL }, 8),
        P.box(0.3, 0.3, 0.4, { x: s * (tx - 0.5), y: 0.75, z: c, color: DARK })])).flat(),
      hullOf([[-3.55, [[0, 0.6], [1.06, 0.6], [1.06, fl], [0, fl]]], [2.9, [[0, 0.5], [1.06, 0.5], [1.06, fl], [0, fl]]], [3.45, [[0, 1.1], [1.0, 1.1], [1.0, 1.25], [0, 1.25]]]]),
      // the upper hull and the pointed nose: the 57° upper glacis down to the lower plate
      hullOf([up(-3.6, 1.7), up(-3.48, roof), up(2.15, roof), up(3.0, fl + 0.04, 1.45)]),
      // the skirting plates over the top run in four sections, their hangers; the track guards
      ...pair((s) => [...[-2.45, -0.82, 0.82, 2.45].flatMap((z) => [B(0.04, 0.62, 1.6, { x: s * 1.73, y: 1.15, z }), P.box(0.06, 0.1, 0.1, { x: s * 1.72, y: 1.42, z, color: STEEL })]),
        B(0.7, 0.04, 6.9, { x: s * 1.42, y: fl - 0.02, z: -0.1 }), B(0.6, 0.04, 0.45, { x: s * 1.4, y: fl - 0.15, z: 3.5, rx: 0.6 })]).flat(),
      // the bins along the track guards, the tools
      ...pair((s) => [B(0.42, 0.42, 1.5, { x: s * 1.5, y: fl + 0.23, z: 1.1 }), B(0.42, 0.42, 1.6, { x: s * 1.5, y: fl + 0.23, z: -1.6 })]).flat(),
      ...tools(-1.55, fl + 0.44, -0.6, ['shovel', 'axe']),
      // the driver's hatch and periscope (right), the lamps, the tow hooks
      ...hatchSq(0.55, roof, 2.0, 0.6, 0.5), ...periscope(0.55, roof + 0.05, 2.3),
      ...pair((s) => headlight(s * 1.25, 1.5, 2.95)).flat(), ...pair((s) => shackle(s * 0.55, 1.05, 3.45)).flat(),
      // the long engine deck: the grilles, the access plates; the rear: exhaust boxes, lights, a stowage box
      ...grille(0, roof, -1.4, 2.0, 1.3, 9), ...grille(0, roof, -2.9, 2.0, 0.8, 6), P.box(2.4, 0.04, 0.6, { y: roof + 0.02, z: -0.4, color: DARK }),
      ...pair((s) => [P.box(0.5, 0.35, 0.3, { x: s * 0.85, y: 1.45, z: -3.72, color: STEEL }), P.box(0.12, 0.1, 0.05, { x: s * 1.4, y: 1.7, z: -3.62, color: RED })]).flat(),
      B(0.8, 0.4, 0.35, { y: 1.3, z: -3.75 }),
    ]), 1.3, 0.3),
    turret: grime(merge([
      castBox([[1.15, 0.85, 0.7], [0.95, 1.18, 0.82], [0.3, 1.28, 0.86], [-0.8, 1.28, 0.86], [-1.55, 1.15, 0.82], [-1.8, 0.85, 0.74]]),
      // the commander's cupola (right), the loader's hatch, periscopes; the bins round the sides and back
      Bc(0.34, 0.36, 0.22, { x: 0.5, y: 0.93, z: -0.45 }, 14), ...hatch(0.5, 1.04, -0.45, 0.28),
      ...Array.from({ length: 7 }, (_, k) => P.box(0.1, 0.05, 0.02, { x: 0.5 + Math.sin(k * 0.9) * 0.35, y: 0.97, z: -0.45 + Math.cos(k * 0.9) * 0.35, ry: k * 0.9, color: GLASS })),
      ...hatchSq(-0.5, 0.86, -0.4, 0.55, 0.6), ...periscope(-0.5, 0.86, 0.2), ...periscope(0.2, 0.86, 0.5),
      ...pair((s) => [B(0.25, 0.45, 1.5, { x: s * 1.36, y: 0.38, z: -0.75 }), ...[0, 1, 2].map((k) => P.cyl(0.05, 0.05, 0.3, { x: s * (1.15 - k * 0.1), y: 0.6, z: 0.75, rx: 0.8, color: STEEL }, 8))]).flat(),
      B(2.0, 0.45, 0.35, { y: 0.38, z: -1.95 }),
      ...aerial(-0.6, 0.86, -1.3, 0.85), ...aerial(0.65, 0.86, -1.35, 0.7), ...eyes([[0.8, 0.5], [-0.8, 0.5]], 0.84),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(1.1, 0.6, 0.22, { z: 0.08 }), Bc(0.16, 0.18, 0.4, { z: 0.35, rx: HP }),                                    // the mantlet
      barrel(0.5, 4.1, 0.065, 0.055), P.cyl(0.07, 0.07, 0.25, { z: 4.45, rx: HP, color: STEEL }, 12),             // the 17-pounder
      B(0.18, 0.2, 0.3, { x: -0.42, z: 0.25 }), P.cyl(0.028, 0.028, 1.25, { x: -0.42, z: 0.95, rx: HP, color: STEEL }, 8), // the 20 mm Polsten
    ]),
  };
}), mats, { turretAt: [0, 1.95, 0.4], gunAt: [0, 0.42, 1.18], muzzle: 4.6 });

// ================================================================ tank destroyers and self-propelled guns

// ---------------------------------------------------------------- M18 Hellcat: the fast low torsion-bar hull with
// its steep sloped sides, the open turret, the 76 mm with its muzzle brake
export const buildFaHellcat = (mats) => rig(once('hellcat', () => {
  const tx = 1.14, wr = 0.33, wy = wr + 0.05, roof = 1.62, fl = 1.1;
  const wheels = [1.65, 0.85, 0.05, -0.75, -1.55];
  const g = running({ tx, wheels, wr, front: { z: 2.35, y: 0.86, r: 0.31, teeth: 12 }, rear: { z: -2.3, y: 0.56, r: 0.3 },
    rollers: [1.25, 0.45, -0.35, -1.15].map((z) => ({ z, y: 1.08, r: 0.09 })), width: 0.36, pitch: 0.14, wheelW: 0.3 });
  const up = (z, top, w = 1.42, k = 0.3) => [z, [[0, fl], [w, fl], [w - k, top], [0, top]]];
  return {
    gear: g.gear, wheel: g.wheel,
    hull: grime(merge([
      ...g.parts, ...arms(tx, wheels, wy, 1, 0.28),
      hullOf([[-2.55, [[0, 0.5], [0.85, 0.5], [0.85, fl], [0, fl]]], [2.25, [[0, 0.45], [0.85, 0.45], [0.85, fl], [0, fl]]], [2.5, [[0, 0.65], [0.82, 0.65], [0.82, fl - 0.08], [0, fl - 0.08]]]]),
      hullOf([up(-2.65, 1.4), up(-2.5, roof), up(1.25, roof), up(2.5, fl + 0.04, 1.38, 0.05)]),
      // the driver's and bow gunner's hatches, the lamps, the hooks; the fenders with their boxes
      ...pair((s) => [...hatchSq(s * 0.48, roof, 0.95, 0.5, 0.45), ...periscope(s * 0.48, roof + 0.05, 1.2)]).flat(),
      ...pair((s) => headlight(s * 0.95, 1.3, 2.25)).flat(), ...pair((s) => shackle(s * 0.5, 0.72, 2.5)).flat(),
      ...pair((s) => [B(0.4, 0.03, 4.9, { x: s * 1.3, y: fl + 0.02, z: 0 }), B(0.3, 0.28, 1.1, { x: s * 1.22, y: fl + 0.2, z: -1.1, rz: s * 0.25 })]).flat(),
      ...tools(-1.15, fl + 0.02, 0.6, ['shovel', 'axe']), ...spareLinks(0, 1.4, 1.85, 3, 0.4, 1.15),
      // the engine deck's big grilles, the rear plate's louvres, exhausts and lights
      ...pair((s) => grille(s * 0.5, roof, -1.6, 0.7, 1.3, 8)).flat(),
      ...[0.9, 1.05, 1.2].map((y) => P.box(1.4, 0.04, 0.05, { y, z: -2.66, color: DARK })),
      ...pair((s) => [...exhaust(s * 0.7, 0.85, -2.62, 0.2, 0.08), P.box(0.1, 0.08, 0.04, { x: s * 1.05, y: 1.3, z: -2.64, color: RED })]).flat(),
    ]), 1.3, 0.3),
    turret: grime(merge([
      P.cyl(0.92, 0.92, 0.05, { y: 0.03, color: 0x1c1d18 }, 24),
      ...walls([[0.62, 1.0], [-0.62, 1.0], [-1.0, 0.45], [-1.0, -0.62], [-0.85, -0.95], [0.85, -0.95], [1.0, -0.62], [1.0, 0.45]], 0.72, [0.45, 0.42, 0.38, 0.2, 0.2, 0.2, 0.38, 0.42]),
      // the bustle's box hung on the back, the .50 cal on its ring at the right rear, ammunition racks inside
      B(1.5, 0.42, 0.35, { y: 0.38, z: -1.1 }), P.torus(0.4, 0.03, { x: 0.55, y: 0.75, z: -0.55, rx: HP, color: STEEL }, 18),
      P.box(0.08, 0.14, 0.08, { x: 0.55, y: 0.82, z: -0.17, color: STEEL }), ...heavyMG(0.55, 0.9, -0.3),
      ...pair((s) => B(0.25, 0.4, 0.8, { x: s * 0.72, y: 0.25, z: -0.3, color: AMMO })).flat(),
      ...aerial(-0.7, 0.72, -0.8, 0.8),
    ]), 0.9, 0, 0.3),
    gun: merge([
      B(0.75, 0.55, 0.2, { z: 0.02 }), Bc(0.11, 0.12, 0.35, { z: 0.25, rx: HP }), B(0.35, 0.35, 0.7, { z: -0.4, color: DARK }),
      barrel(0.35, 3.3, 0.055, 0.046), ...brake(3.62, 0.05, 'double'),                                             // the 76 mm M1A1C
    ]),
  };
}), mats, { turretAt: [0, 1.62, -0.25], gunAt: [0, 0.42, 1.0], muzzle: 4.0 });

// ---------------------------------------------------------------- the Valentine's chassis: two three-wheel bogies
// a side, a big wheel and two small on each, three return rollers, the rear sprocket
const valentineChassis = () => {
  const tx = 1.1, big = 0.3, small = 0.2, w = 0.36;
  const wl = [[1.75, big], [1.13, small], [0.63, small], [-0.63, small], [-1.13, small], [-1.75, big]];
  const ring = ([z, r]) => ({ z, y: r + 0.05, r: r + 0.03 });
  const rollers = [1.2, 0.0, -1.2].map((z) => ({ z, y: 0.92, r: 0.08 }));
  const belt = [{ z: -2.35, y: 0.62, r: 0.3 }, ...wl.slice().reverse().map(ring), { z: 2.38, y: 0.6, r: 0.3 }, ...rollers];
  const smallWheel = roadWheelGeometry(small, 0.3, DARK, 0, 0.16);
  return {
    gear: { wheels: pair((s) => [1.75, -1.75].map((z) => ({ x: s * tx, y: big + 0.05, z }))).flat(), wheelR: big },
    wheel: roadWheelGeometry(big, 0.3, DARK, 0, 0.14),
    parts: [
      ...pair((s) => trackBelt(s * tx, belt, { width: w, pitch: 0.15 })).flat(),
      ...pair((s) => [...sprocket(s * tx, 0.62, -2.35, 0.3, 0.3, 10), ...sprocket(s * tx, 0.6, 2.38, 0.3, 0.3)]).flat(),
      ...pair((s) => wl.filter(([, r]) => r === small).map(([z]) => smallWheel.clone().translate(s * tx, small + 0.05, z))).flat(),
      ...pair((s) => rollers.flatMap((r) => [P.cyl(0.07, 0.07, 0.22, { x: s * tx, y: r.y, z: r.z, rz: HP, color: DARK }, 10), P.box(0.4, 0.05, 0.05, { x: s * (tx - 0.25), y: r.y, z: r.z, color: STEEL })])).flat(),
      // the bogies: the frame over the three wheels, the spring and the bracket to the hull
      ...pair((s) => [1.2, -1.2].flatMap((c) => [P.box(0.1, 0.14, 1.25, { x: s * (tx - 0.17), y: 0.42, z: c, color: DARK }), P.cyl(0.07, 0.07, 0.5, { x: s * (tx - 0.17), y: 0.55, z: c - Math.sign(c) * 0.1, rx: 1.2, color: STEEL }, 8),
        P.box(0.3, 0.25, 0.3, { x: s * (tx - 0.35), y: 0.55, z: c, color: DARK })])).flat(),
      // the hull: the lower part between the tracks, the curved nose
      hullOf([[-2.6, [[0, 0.42], [0.8, 0.42], [0.8, 1.0], [0, 1.0]]], [2.2, [[0, 0.38], [0.8, 0.38], [0.8, 1.0], [0, 1.0]]], [2.45, [[0, 0.5], [0.78, 0.5], [0.78, 0.9], [0, 0.9]]], [2.6, [[0, 0.65], [0.75, 0.65], [0.75, 0.8], [0, 0.8]]]]),
      // the track guards, the lamps, the hooks; the rear: the engine louvres, the exhaust box, lights
      ...pair((s) => [B(0.5, 0.03, 4.9, { x: s * 1.12, y: 1.02, z: -0.05 }), B(0.45, 0.03, 0.4, { x: s * 1.12, y: 0.92, z: 2.6, rx: 0.5 })]).flat(),
      ...pair((s) => headlight(s * 0.9, 1.15, 2.35, false)).flat(), ...pair((s) => shackle(s * 0.45, 0.62, 2.62)).flat(),
      P.box(1.4, 0.3, 0.25, { y: 1.15, z: -2.72, color: STEEL }), ...pair((s) => P.box(0.1, 0.08, 0.04, { x: s * 0.95, y: 1.25, z: -2.67, color: RED })).flat(),
    ],
  };
};
/** The Valentine's upper hull from z0 back to the tail, its roof at `roof`, the engine deck's louvres. */
const valentineUpper = (roof = 1.62, front = 2.3) => {
  const up = (z, top, w = 1.28, k = 0.22) => [z, [[0, 1.0], [w, 1.0], [w - k, top], [0, top]]];
  return [
    hullOf([up(-2.66, 1.4), up(-2.55, roof), up(front - 0.55, roof), up(front, 1.06, 1.2, 0.05)]),
    ...grille(0, roof, -1.8, 1.4, 1.0, 7), ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 0.8, y: roof + 0.02, z: -0.9, color: STEEL }, 10)).flat(),
  ];
};

// ---------------------------------------------------------------- Archer: the Valentine with the 17-pounder facing
// backwards over the engine deck from a low open-topped compartment, its travel lock behind
export const buildFaArcher = (mats) => rig(once('archer', () => {
  const c = valentineChassis(), roof = 1.55;
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge([
      ...c.parts, ...valentineUpper(roof),
      hole(1.9, 2.2, { y: roof + 0.01, z: 0.6 }),
      // the compartment's walls leaning in, open over the gun at the back
      ...walls([[0.95, 2.3], [-0.95, 2.3], [-1.18, 1.6], [-1.18, -0.45], [1.18, -0.45], [1.18, 1.6]], 0.58, [0.55, 0.35, 0.22, 0, 0.22, 0.35], roof).filter((_, i) => i !== 3),
      // the driver's visor at the front, the travel lock on the deck, stowage
      B(0.5, 0.16, 0.12, { y: 1.95, z: 2.05, rx: 0.65 }), P.box(0.34, 0.04, 0.03, { y: 1.97, z: 2.1, rx: 0.65, color: GLASS }),
      ...pair((s) => P.box(0.06, 0.55, 0.06, { x: s * 0.2, y: roof + 0.27, z: -2.3, rz: s * 0.25, color: STEEL })).flat(),
      P.box(0.5, 0.06, 0.1, { y: roof + 0.53, z: -2.3, color: STEEL }),
      ...pair((s) => B(0.3, 0.42, 0.8, { x: s * 0.85, y: roof + 0.21, z: 0.3, color: AMMO })).flat(),
      ...roll(0, roof, -0.9, 1.2, 0.12), ...pair((s) => jerrycan(s * 1.1, 1.02, -2.0)).flat(),
    ]), 1.3, 0.3),
    turret: grime(merge([B(0.75, 0.3, 1.1, { y: 0.15, z: 0.1, color: DARK }), ...pair((s) => B(0.08, 0.45, 0.9, { x: s * 0.3, y: 0.45, z: 0.05 })).flat()]), 0.9, 0, 0.3),
    gun: merge([
      B(0.38, 0.4, 1.0, { z: 0.35, color: DARK }), B(0.95, 0.6, 0.06, { z: -0.35, y: 0.05 }),                     // the breech, the small shield
      P.cyl(0.065, 0.055, 4.0, { z: -2.35, rx: HP, color: BODY, ...C }, 12), ...brake(-4.55, 0.055, 'double'),   // the 17-pounder, pointing aft
      ...[0.12, -0.12].map((y) => P.cyl(0.045, 0.045, 1.1, { y, z: -0.6, rx: HP, color: STEEL }, 8)),
    ]),
  };
}), mats, { turretAt: [0, 1.55, 0.6], gunAt: [0, 0.6, 0.0], muzzle: -4.6, arc: 0.2, recoil: -0.4 });

// ---------------------------------------------------------------- Bishop: the Valentine under the tall fixed box
// with the 25-pounder looking out of its front plate
export const buildFaBishop = (mats) => rig(once('bishop', () => {
  const c = valentineChassis(), roof = 1.62, top = 2.95;
  const box = (z, t, w = 1.02) => [z, [[0, roof - 0.02], [w, roof - 0.02], [w, t - 0.04], [w - 0.04, t], [0, t]]];
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge([
      ...c.parts, ...valentineUpper(roof),
      // the box: upright sides and back, the front plate leaning back a little, the flat roof
      hullOf([box(-0.75, top), box(1.15, top), box(1.45, roof + 0.6)]),
      ...hatchSq(0.0, top, 0.1, 0.8, 0.6), ...periscope(0.5, top, 0.6), ...periscope(-0.5, top, 0.6),
      ...pair((s) => [B(0.45, 1.0, 0.04, { x: s * 0.27, y: 2.2, z: -0.77 }), P.box(0.04, 0.12, 0.05, { x: s * 0.08, y: 2.2, z: -0.8, color: STEEL })]).flat(), // the double doors at the back
      ...pair((s) => P.box(0.04, 0.06, 0.2, { x: s * 1.04, y: 2.4, z: 0.4, color: 0x1c1d18 })).flat(),
      // the driver's visor below the box, the box's rivets, stowage on the deck
      B(0.5, 0.16, 0.12, { y: 1.6, z: 1.85, rx: 0.4 }), P.box(0.34, 0.04, 0.03, { y: 1.62, z: 1.9, rx: 0.4, color: GLASS }),
      ...pair((s) => rivetsZ(s * 1.03, top - 0.08, -0.7, 1.1, 9)).flat(),
      ...roll(0, roof, -2.25, 1.3, 0.13), ...aerial(-0.8, top, -0.55, 0.8),
    ]), 1.3, 0.3),
    turret: merge([P.box(0.5, 0.2, 0.5, { y: 0.1, color: DARK })]),
    gun: merge([
      B(0.6, 0.55, 0.2, { z: 0.0 }), Bc(0.1, 0.11, 0.3, { z: 0.2, rx: HP }),                                      // the mantlet in the front plate
      barrel(0.3, 2.0, 0.058, 0.05), ...brake(2.3, 0.052, 'single'),                                              // the 25-pounder
    ]),
  };
}), mats, { turretAt: [0, 1.6, 1.2], gunAt: [0, 0.75, 0.25], muzzle: 2.6, arc: 0.1, recoil: 0.3 });
