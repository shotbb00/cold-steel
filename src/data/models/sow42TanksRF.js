// State of War: 1942's Red Army armour at full detail (the pilot standard of sow42Tanks.js): every vehicle its own
// builder from real dimensions and shapes (z forward, y up, the ground at y = 0, +x the right side), the tracks a belt
// round the real wheel layout, the fittings that make each one read as itself. No markings, no figures.
import { P, merge, pair, grime } from '../units/geometry.js';
import { stationHull, roadWheelGeometry } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { vehicle, wheeled } from './support.js';
import { truckUnit } from './truck.js';
import {
  STEEL, DARK, GLASS, WOOD, CANVAS, C, trackBelt, sprocket, hatch, hatchSq, periscope, headlight, shackle, tools,
  spareLinks, grille, exhaust, heavyMG, mgBall, rail, roll, aerial, jerrycan, eyes,
} from './sow42Detail.js';

const BODY = 0x6a6a4a;
const B = { color: BODY, ...C };
const X = Math.PI / 2;
const RUBBER = 0x1f201c;
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const hullOf = (stations) => stationHull(stations, B);

/** A cast turret as the real ones: sides leaning in by `lean` (share of the half width), a flat roof, only the top edge
 * rounded (never a dome). sections [[z, halfWidth, height, bottom?], …] front to back; bottom > 0 undercuts a bustle. */
const castS = (sections, lean = 0.1) => stationHull(sections.map(([z, w, h, b = 0]) => [z, [[0, b], [w, b], [w * (1 - lean * 0.45), b + (h - b) * 0.6],
  [w * (1 - lean * 0.85), b + (h - b) * 0.88], [w * (1 - lean) - 0.06, h], [0, h]]]), B);

/** A round (cylindrical or conical) turret seen from above as a circle of radius R with a bustle bl long and bw wide at
 * the back, h tall, its sides leaning in by `lean` (run per metre of height; 0 = upright); `under`: the bustle's undercut. */
function roundTurret(R, h, lean = 0, bl = 0, bw = R * 0.6, under = 0) {
  const st = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = 0.18 + (i / n) * (Math.PI - 0.36), z = R * Math.cos(t);
    if (bl > 0 && z < -R * 0.35) break;
    st.push([z, Math.max(0.05, R * Math.sin(t)), 0]);
  }
  if (bl > 0) st.push([-R * 0.5, Math.max(bw, R * 0.86), 0], [-R - bl * 0.6, bw, under * 0.6], [-R - bl, bw * 0.85, under]);
  else st.push([-R, 0.05, 0]);
  return stationHull(st.map(([z, w, b]) => [z, [[0, b], [w, b], [Math.max(0.04, w - (h - b) * lean), h], [0, h]]]), B);
}

/** A gun tube along +z from z0, len long, radius r0 at the breech end and r1 at the muzzle. */
const tube = (z0, len, r0, r1, o = B, n = 12) => P.cyl(r1, r0, len, { ...o, z: (o.z ?? 0) + z0 + len / 2, rx: X }, n);
/** A double-baffle muzzle brake (ZiS-3, D-25T) centred at z, for a tube of radius r. */
const brake2 = (z, r, k = 1) => [P.box(r * 4.2 * k, r * 2.6, r * 1.6, { z: z - r * 1.6, color: STEEL }), P.box(r * 4.2 * k, r * 2.6, r * 1.6, { z: z + r * 0.9, color: STEEL }),
  P.cyl(r * 1.25, r * 1.25, r * 4.2, { z: z - r * 0.3, rx: X, color: STEEL }, 10)];

/** Soviet external fuel tank (a drum on its brackets) lying along z on a side at x, y, z. */
const drum = (x, y, z, len = 0.62, r = 0.19) => [P.cyl(r, r, len, { x, y, z, rx: X, color: DARK }, 12),
  ...[-0.22, 0.22].map((d) => P.torus(r + 0.01, 0.012, { x, y, z: z + d * len, color: STEEL }, 12)),
  P.box(0.06, 0.08, len * 0.8, { x: x - Math.sign(x) * (r - 0.02), y: y - r * 0.7, z, color: STEEL })];

/** A commander's cupola: a short drum with vision slits round it and its hatch on top. */
const cupola = (x, y, z, r = 0.3, h = 0.22, slits = 6) => [
  P.cyl(r, r * 1.06, h, { x, y: y + h / 2, z, ...B }, 14),
  ...Array.from({ length: slits }, (_, k) => { const a = (k / slits) * Math.PI * 2; return P.box(0.12, 0.035, 0.03, { x: x + Math.sin(a) * r * 1.0, y: y + h * 0.62, z: z + Math.cos(a) * r * 1.0, ry: a, color: GLASS }); }),
  ...hatch(x, y + h, z, r * 0.8),
];

/**
 * Running gear: road wheels (spinning instances), the belt round them, sprocket and idler, return rollers.
 * rear/front: { z, y, r } (the belt wraps them at r); drive 'rear' | 'front' (the toothed one); rollers [{ z, y, r }] or
 * null (the top run lies on the wheels, Christie style). Returns { gear, wheel, parts }.
 */
function running({ tx, wr, wheels, tw, ww = tw * 0.9, tyre = 0.12, front, rear, rollers = null, pitch = 0.16, drive = 'rear', teeth = 10, wheelColor = DARK }) {
  const wy = wr + 0.05;
  const ground = wheels.slice().sort((a, b) => a - b).map((z) => ({ z, y: wy, r: wr + 0.03 }));
  const top = rollers ? rollers.slice().sort((a, b) => b.z - a.z).map((q) => ({ z: q.z, y: q.y, r: q.r + 0.03 })) : ground.slice().reverse();
  const belt = [rear, ...ground, front, ...top];
  const parts = pair((s) => [
    ...trackBelt(s * tx, belt, { width: tw, pitch }),
    ...sprocket(s * tx, rear.y, rear.z, rear.r, tw * 0.9, drive === 'rear' ? teeth : 0),
    ...sprocket(s * tx, front.y, front.z, front.r, tw * 0.9, drive === 'front' ? teeth : 0),
    ...(rollers ?? []).flatMap((q) => [P.cyl(q.r, q.r, tw * 0.55, { x: s * tx, y: q.y, z: q.z, rz: X, color: DARK }, 12),
      P.cyl(q.r * 0.35, q.r * 0.35, tw * 0.9, { x: s * (tx - tw * 0.35), y: q.y, z: q.z, rz: X, color: STEEL }, 8)]),
  ]).flat();
  return { gear: { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr }, wheel: roadWheelGeometry(wr, ww, wheelColor, 0, tyre), parts };
}

// ================================================================ T-34 family: the hull, the running gear

const T34 = { tx: 1.225, wr: 0.415, wheels: [1.85, 0.95, 0.05, -0.85, -1.75], roof: 1.55, fl: 0.98 };
/** A T-34 hull side outline, 5 points: floor out to fw, the side plate up to (rw, top) (the pilot's shape). */
const t34st = (z, top, fw = 1.5, rw = 1.12, floor = T34.fl) => [z, [[0, floor], [fw, floor], [rw + 0.002, top - 0.002], [rw, top], [0, top]]];
/** The SU's casemate station: the side plate at 20° up to the roof at `top`. */
const t34cs = (z, top) => [z, [[0, T34.fl], [1.5, T34.fl], [1.29, 1.55], [1.29 - (top - 1.55) * 0.37, top], [0, top]]];

/**
 * The T-34's hull and Christie running gear. o.casemate: the SU-85/100/122 superstructure (roof at 2.2, the glacis carried
 * up into its front plate); o.bowMG; o.drums: the side fuel tanks (1942 on); o.early: the 1941's wide 550 mm tracks, no
 * drums, the twin headlights.
 */
function t34Chassis({ casemate = false, bowMG = !casemate, drums = true, early = false, rearDrums = false } = {}) {
  const { tx, wr, wheels, roof, fl } = T34;
  const run = running({ tx, wr, wheels, tw: early ? 0.55 : 0.5, ww: 0.48, tyre: 0.1, rear: { z: -2.42, y: 0.62, r: 0.36 }, front: { z: 2.55, y: 0.6, r: 0.33 }, pitch: 0.17, teeth: 6 });
  const top = 2.2;
  const upper = casemate
    ? hullOf([t34st(-2.97, 0.98, 1.5, 1.45, 0.94), t34st(-2.35, roof), t34st(-1.0, roof), t34cs(-0.75, top), t34cs(0.6, top),
      [1.62, [[0, fl], [1.5, fl], [1.29, 1.55], [1.27, 1.61], [0, 1.61]]], t34st(2.98, 0.82, 0.96, 0.92, 0.78)])
    : hullOf([t34st(-2.97, 0.98, 1.5, 1.45, 0.94), t34st(-2.35, roof), t34st(1.62, roof), t34st(2.98, 0.82, 0.96, 0.92, 0.78)]);
  const parts = [
    ...run.parts,
    ...pair((s) => wheels.map((z) => P.box(0.08, 0.5, 0.12, { x: s * 0.97, y: 0.82, z: z - 0.05, rx: 0.4, color: STEEL }))).flat(), // the Christie spring arms
    hullOf([[-2.75, [[0, 0.42], [0.92, 0.42], [0.92, 1.0], [0, 1.0]]], [2.62, [[0, 0.42], [0.92, 0.42], [0.92, 1.0], [0, 1.0]]], [2.97, [[0, 0.8], [0.92, 0.8], [0.92, 0.82], [0, 0.82]]]]),
    upper,
    // the driver's hatch on the glacis with its two periscopes (the 1941's a bigger single-piece one), the lights
    P.box(early ? 0.58 : 0.5, 0.08, early ? 0.5 : 0.42, { x: -0.3, y: 1.27, z: 2.18, rx: 0.49, color: DARK }),
    ...pair((s) => P.box(0.1, 0.06, 0.06, { x: -0.3 + s * 0.12, y: 1.33, z: 2.06, rx: 0.49, color: GLASS })).flat(),
    ...(early ? pair((s) => headlight(s * 0.72, 1.08, 2.66, false)).flat() : headlight(-0.75, 1.1, 2.62, false)),
    ...pair((s) => shackle(s * 0.62, 0.66, 2.96)).flat(),
    ...spareLinks(0.0, 1.0, 2.68, 3, 0.5, 0.49, 0.18),
    // the fenders front and back, the toolboxes, the tow cables along the sides
    ...pair((s) => [P.box(0.55, 0.03, 0.55, { x: s * tx, y: fl, z: 2.78, ...B }), P.box(0.55, 0.03, 0.3, { x: s * tx, y: 0.88, z: 3.08, rx: 0.5, ...B }),
      P.box(0.55, 0.03, 0.4, { x: s * tx, y: 0.95, z: -2.75, ...B })]).flat(),
    P.box(0.3, 0.25, 0.6, { x: 1.3, y: 1.1, z: 1.85, ...B }), P.box(0.3, 0.25, 0.6, { x: -1.3, y: 1.1, z: 1.85, ...B }),
    ...pair((s) => P.cyl(0.025, 0.025, 3.2, { x: s * 1.32, y: 1.25, z: -0.2, rx: X, color: STEEL }, 5)).flat(),
    // the engine deck: the big engine hatch, the louvred air intakes either side, the filler caps
    P.box(0.9, 0.05, 1.1, { y: roof + 0.025, z: -1.5, color: DARK }),
    ...pair((s) => grille(s * 0.78, roof, -1.45, 0.42, 1.0, 6)).flat(),
    ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 0.6, y: roof + 0.02, z: -0.75 - (casemate ? 0.45 : 0), color: STEEL }, 10)).flat(),
    // the rear: the round transmission hatch, the two exhausts in their armoured covers
    P.cyl(0.36, 0.36, 0.05, { y: 1.27, z: -2.66, rx: -0.74, color: DARK }, 16),
    ...pair((s) => [P.cyl(0.075, 0.075, 0.22, { x: s * 0.65, y: 1.08, z: -2.95, rx: -0.74, color: STEEL }, 10), P.box(0.24, 0.14, 0.2, { x: s * 0.65, y: 1.14, z: -2.86, rx: -0.74, ...B })]).flat(),
    ...(drums ? pair((s) => [-1.25, -2.15].flatMap((z) => drum(s * 1.33, 1.35, z))).flat() : []),
    ...(rearDrums ? pair((s) => P.cyl(0.18, 0.18, 0.55, { x: s * 0.6, y: 1.12, z: -2.93, rz: X, color: DARK }, 12)).flat() : []),
  ];
  if (bowMG) parts.push(...mgBall(0.48, 1.18, 2.38, 1.05, 0.12), P.box(0.3, 0.2, 0.08, { x: 0.48, y: 1.19, z: 2.3, rx: 0.49, color: DARK, ...C }));
  return { gear: run.gear, wheel: run.wheel, parts };
}

/** The F-34 76 mm and its mantlet ('41: the welded box; '43: the rounded casting). */
const f34 = (mantlet) => merge([
  ...(mantlet === 'box'
    ? [P.box(0.66, 0.42, 0.26, { z: 0.12, ...B }), P.box(0.56, 0.12, 0.2, { y: 0.24, z: 0.08, rx: -0.5, ...B }), P.box(0.22, 0.3, 0.36, { x: -0.18, z: 0.3, ...B })]
    : [P.cyl(0.24, 0.24, 0.62, { z: 0.12, rz: X, ...B }, 14), P.box(0.55, 0.36, 0.3, { z: 0.28, ...B })]),
  tube(0.38, 0.55, 0.11, 0.09),                                                               // the armoured sleeve
  tube(0.9, 1.25, 0.048, 0.04),                                                              // the 76 mm F-34 (it barely clears the nose)
  P.cyl(0.05, 0.05, 0.08, { z: 2.15, rx: X, color: STEEL }, 12),
  P.cyl(0.02, 0.02, 0.2, { x: 0.22, z: 0.3, rx: X, color: STEEL }, 6),                     // the coaxial DT
]);

// ---------------------------------------------------------------- T-34/76 (1941): the rolled-plate turret, its big hatch

export const buildRfT34_41 = (mats) => rig(once('t34_41', () => {
  const c = t34Chassis({ early: true, drums: false });
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge(c.parts), 1.2, 0.3),
    turret: grime(merge([
      // the welded turret of rolled plate: narrow at the gun, sides at 30°, the long bustle undercut over the engine deck
      stationHull([
        [1.0, [[0, 0.04], [0.58, 0.04], [0.47, 0.55], [0, 0.57]]],
        [0.55, [[0, 0], [0.93, 0], [0.62, 0.68], [0, 0.7]]],
        [-0.6, [[0, 0], [0.96, 0], [0.64, 0.68], [0, 0.7]]],
        [-1.25, [[0, 0.2], [0.72, 0.2], [0.52, 0.62], [0, 0.64]]],
      ], B),
      // the one big hatch over the back of the roof, hinged at its front; the two periscopes, the sight's hood
      P.box(1.0, 0.06, 0.78, { y: 0.69, z: -0.68, rx: 0.035, color: DARK }), P.box(0.8, 0.05, 0.08, { y: 0.73, z: -0.28, color: STEEL }),
      ...periscope(0.32, 0.69, 0.05), ...periscope(-0.32, 0.69, 0.05, 0.3),
      P.box(0.12, 0.1, 0.2, { x: 0.25, y: 0.62, z: 0.55, color: STEEL }),
      // the pistol ports with their plugs, the lifting hooks
      ...pair((s) => P.cyl(0.07, 0.07, 0.05, { x: s * 0.83, y: 0.33, z: -0.1, rz: X - s * 0.45, color: DARK }, 10)).flat(),
      ...pair((s) => P.cyl(0.06, 0.06, 0.05, { x: s * 0.64, y: 0.42, z: -1.15, rx: 0.5, color: DARK }, 10)).flat(),
      ...eyes([[0.5, 0.35], [-0.5, 0.35]], 0.66),
      P.box(0.82, 0.4, 0.2, { y: 0.3, z: 0.98, ...B }),
    ]), 0.9, 0, 0.3),
    gun: f34('box'),
  };
}), mats, { turretAt: [0, 1.55, 0.5], gunAt: [0, 0.32, 1.0], muzzle: 2.2 });

// ---------------------------------------------------------------- T-34/76 (1943): the hexagonal 'nut' turret, the cupola (the pilot)

const t34NutTurret = () => grime(merge([
  stationHull([
    [1.0, [[0, 0], [0.55, 0], [0.48, 0.52], [0, 0.6]]],
    [0.55, [[0, 0], [0.95, 0], [0.72, 0.72], [0, 0.76]]],
    [-0.35, [[0, 0], [1.0, 0], [0.76, 0.74], [0, 0.76]]],
    [-1.05, [[0, 0], [0.6, 0], [0.48, 0.66], [0, 0.68]]],
  ], B),
  ...cupola(-0.38, 0.75, -0.35, 0.3, 0.22, 5), ...hatch(0.38, 0.76, -0.3, 0.27),
  ...periscope(0.35, 0.76, 0.2), P.sphere(0.12, { x: 0.0, y: 0.76, z: -0.75, sy: 0.6, color: DARK }, 10, 6),
  ...pair((s) => [P.box(0.025, 0.025, 0.9, { x: s * 0.93, y: 0.4, z: -0.35, color: STEEL }), ...[-0.42, 0.42].map((d) => P.box(0.1, 0.025, 0.025, { x: s * 0.89, y: 0.4, z: -0.35 + d, color: STEEL }))]).flat(),
  ...pair((s) => P.cyl(0.07, 0.07, 0.05, { x: s * 0.88, y: 0.35, z: 0.15, rz: X - s * 0.3, color: DARK }, 10)).flat(),
  ...eyes([[0.55, 0.45], [-0.55, 0.45]], 0.68),
  P.box(0.9, 0.42, 0.25, { y: 0.32, z: 0.98, ...B }),
]), 0.9, 0, 0.3);

export const buildRfT34_43 = (mats) => rig(once('t34_43', () => {
  const c = t34Chassis();
  return { gear: c.gear, wheel: c.wheel, hull: grime(merge(c.parts), 1.2, 0.3), turret: t34NutTurret(), gun: f34('cast') };
}), mats, { turretAt: [0, 1.55, 0.55], gunAt: [0, 0.34, 0.95], muzzle: 2.2 });

/** The command T-34/76: the 9R set's aerial on the hull's right front (commandGround adds the panel and pennant). */
export const buildRfT34cmd = (mats) => rig(once('t34cmd', () => {
  const c = t34Chassis();
  return { gear: c.gear, wheel: c.wheel, hull: grime(merge([...c.parts, ...aerial(1.15, 1.52, 1.35, 0.8), P.box(0.3, 0.2, 0.3, { x: 1.15, y: 1.5, z: 1.35, ...B })]), 1.2, 0.3),
    turret: t34NutTurret(), gun: f34('cast') };
}), mats, { turretAt: [0, 1.55, 0.55], gunAt: [0, 0.34, 0.95], muzzle: 2.2 });

// ---------------------------------------------------------------- T-34-85: the big three-man cast turret, the 85 mm

const t34_85Turret = () => grime(merge([
  castS([[1.02, 0.62, 0.56], [0.88, 0.94, 0.7], [0.45, 1.05, 0.8], [-0.45, 1.05, 0.82], [-1.15, 0.92, 0.78, 0.04], [-1.5, 0.62, 0.7, 0.14]], 0.16),
  // the commander's cupola (left rear), the loader's hatch, the periscopes, the two mushroom vents on the rear roof
  ...cupola(-0.45, 0.8, -0.62, 0.3, 0.2, 6), ...hatch(0.45, 0.8, -0.45, 0.27),
  ...periscope(0.45, 0.8, 0.12), ...periscope(-0.25, 0.8, 0.3),
  ...[-0.12, 0.12].flatMap((x) => [P.cyl(0.09, 0.11, 0.06, { x, y: 0.83, z: -1.08, color: DARK }, 10), P.cyl(0.12, 0.12, 0.03, { x, y: 0.87, z: -1.08, color: DARK }, 10)]),
  // the hand rails, the pistol ports, the lifting eyes
  ...pair((s) => [P.box(0.025, 0.025, 1.1, { x: s * 0.97, y: 0.48, z: -0.3, color: STEEL }), ...[-0.5, 0.5].map((d) => P.box(0.08, 0.025, 0.025, { x: s * 0.94, y: 0.48, z: -0.3 + d, color: STEEL }))]).flat(),
  ...pair((s) => P.cyl(0.07, 0.07, 0.05, { x: s * 0.94, y: 0.36, z: -0.9, rz: X - s * 0.25, color: DARK }, 10)).flat(),
  ...eyes([[0.6, 0.5], [-0.6, 0.5], [0, -1.3]], 0.78),
  // the mantlet's fixed housing
  P.box(1.0, 0.46, 0.24, { y: 0.3, z: 1.0, ...B }),
]), 0.9, 0, 0.3);
const zis53 = () => merge([
  P.cyl(0.27, 0.27, 0.95, { z: 0.08, rz: X, ...B }, 16),                                    // the rounded mantlet
  P.box(0.95, 0.42, 0.3, { z: 0.02, ...B }),
  tube(0.25, 0.5, 0.13, 0.1),                                                                  // the cast sleeve
  tube(0.72, 2.5, 0.055, 0.045),                                                              // the 85 mm ZiS-S-53
  P.cyl(0.055, 0.055, 0.1, { z: 3.22, rx: X, color: STEEL }, 12),
  P.cyl(0.02, 0.02, 0.2, { x: 0.25, z: 0.3, rx: X, color: STEEL }, 6),
]);

export const buildRfT34_85 = (mats) => rig(once('t34_85', () => {
  const c = t34Chassis();
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge([...c.parts, ...pair((s) => P.cyl(0.07, 0.07, 0.4, { x: s * 0.95, y: 1.3, z: -2.88, rz: X, color: DARK }, 10)).flat()]), 1.2, 0.3), // the MDSh smoke drums
    turret: t34_85Turret(), gun: zis53(),
  };
}), mats, { turretAt: [0, 1.55, 0.72], gunAt: [0, 0.34, 1.05], muzzle: 3.3 });

export const buildRfT34_85cmd = (mats) => rig(once('t34_85cmd', () => {
  const c = t34Chassis();
  return { gear: c.gear, wheel: c.wheel, hull: grime(merge(c.parts), 1.2, 0.3),
    turret: merge([t34_85Turret(), ...aerial(0.75, 0.6, -0.95, 0.85), P.box(0.22, 0.14, 0.22, { x: 0.75, y: 0.56, z: -0.95, ...B })]), gun: zis53() };
}), mats, { turretAt: [0, 1.55, 0.72], gunAt: [0, 0.34, 1.05], muzzle: 3.3 });

// ---------------------------------------------------------------- SU-122 / SU-85 / SU-100: the casemate on the T-34

/** The roof of a T-34 casemate: hatches, periscopes, the fan dome; `cup` the commander's cupola (SU-85: on the roof;
 * SU-100: out over the right side in its sponson). */
const suRoof = (cup) => {
  const y = 2.2, out = [
    ...hatchSq(-0.45, y, -0.25, 0.55, 0.6), ...periscope(-0.45, y, 0.25), ...periscope(0.0, y, 0.35),
    P.sphere(0.13, { x: 0.05, y: y, z: -0.5, sy: 0.55, color: DARK }, 10, 6),
    ...eyes([[0.9, 0.4], [-0.9, 0.4], [0.9, -0.55], [-0.9, -0.55]], y - 0.02),
    ...pair((s) => P.cyl(0.06, 0.06, 0.05, { x: s * 1.12, y: 1.85, z: 0.0, rz: X - s * 0.36, color: DARK }, 10)).flat(), // the pistol ports
  ];
  if (cup === 'roof') out.push(...cupola(0.55, y, 0.05, 0.28, 0.2, 5));
  if (cup === 'side') out.push(P.box(0.45, 0.62, 0.72, { x: 1.15, y: 1.89, z: 0.1, ...B }), P.box(0.4, 0.04, 0.66, { x: 1.13, y: 2.2, z: 0.1, ...B }),
    ...cupola(1.05, 2.2, 0.1, 0.28, 0.22, 6));
  return out;
};
/** The SU's gun mount on the glacis (the turret of the rig: a few degrees of traverse). */
const suMount = (kind) => grime(merge(kind === 'bell'
  ? [P.sphere(0.42, { z: 0.05, sz: 0.8, ...B }, 16, 10), P.box(0.95, 0.75, 0.2, { z: -0.12, ...B })]                     // the SU-122's cast 'bell'
  : [P.sphere(0.33, { z: 0.05, sy: 0.9, ...B }, 14, 10), P.box(0.8, 0.62, 0.2, { z: -0.1, ...B }),                        // the ball mantlet
    ...(kind === '100' ? [P.cyl(0.3, 0.34, 0.25, { z: 0.3, rx: X, ...B }, 14)] : [])]), 0.9, 0, 0.3);

function suT34(name, { cup, mount, gun, muzzle, rearDrums = false }) {
  return (mats) => rig(once(name, () => {
    const c = t34Chassis({ casemate: true, drums: !rearDrums, rearDrums });
    return { gear: c.gear, wheel: c.wheel, hull: grime(merge([...c.parts, ...suRoof(cup)]), 1.2, 0.3), turret: suMount(mount), gun: gun() };
  }), mats, { turretAt: [0.12, 1.72, 1.43], gunAt: [0, 0, 0.25], muzzle, arc: 0.18, recoil: 0.25 });
}

export const buildRfSU122 = suT34('su122', { cup: null, mount: 'bell', muzzle: 2.15,
  gun: () => merge([tube(0.1, 0.75, 0.17, 0.15), P.box(0.16, 0.16, 0.9, { y: 0.17, z: 0.45, ...B }), tube(0.8, 1.3, 0.085, 0.08),   // the M-30S: thick and short, its recoil gear's armour on top
    P.cyl(0.09, 0.09, 0.08, { z: 2.1, rx: X, color: STEEL }, 12)]) });
export const buildRfSU85 = suT34('su85', { cup: 'roof', mount: 'ball', muzzle: 3.4,
  gun: () => merge([tube(0.1, 0.55, 0.13, 0.11), tube(0.6, 2.75, 0.056, 0.046), P.cyl(0.056, 0.056, 0.1, { z: 3.35, rx: X, color: STEEL }, 12)]) });
export const buildRfSU100 = suT34('su100', { cup: 'side', mount: '100', muzzle: 4.65, rearDrums: true,
  gun: () => merge([tube(0.2, 0.7, 0.16, 0.13), tube(0.85, 3.75, 0.07, 0.058), P.cyl(0.066, 0.066, 0.1, { z: 4.58, rx: X, color: STEEL }, 12)]) });

// ================================================================ KV family: the wide boxy hull, six steel wheels, three rollers

const KVW = { tx: 1.31, wr: 0.3, wheels: [2.3, 1.42, 0.54, -0.34, -1.22, -2.1], roof: 1.98 };
/** A KV hull station: the belly between the tracks, the sponsons out over them from the fender line up to the roof. */
const kvSt = (z, top, bottom = 0.45) => [z, [[0, bottom], [0.92, bottom], [0.92, 1.15], [1.62, 1.15], [1.62, top - 0.05], [1.57, top], [0, top]]];

/** The KV's hull and running gear. s1: the KV-1S (the engine deck sloping down to the back, lighter); bowMG; collar: the
 * KV-85's armoured collars round the bigger turret ring. */
function kvChassis({ s1 = false, bowMG = true, collar = false } = {}) {
  const { tx, wr, wheels, roof } = KVW;
  const run = running({ tx, wr, wheels, tw: 0.7, ww: 0.42, tyre: 0.08, rear: { z: -2.95, y: 0.62, r: 0.36 }, front: { z: 2.95, y: 0.6, r: 0.32 },
    rollers: [1.85, 0.1, -1.65].map((z) => ({ z, y: 0.95, r: 0.12 })), pitch: 0.16, teeth: 14 });
  const back = s1 ? 1.8 : roof;
  const parts = [
    ...run.parts,
    ...pair((s) => wheels.map((z) => P.box(0.12, 0.14, 0.42, { x: s * 0.97, y: 0.38, z: z + 0.16, rx: -0.3, color: STEEL }))).flat(), // the torsion arms
    hullOf([kvSt(-3.22, 1.35, 0.55), kvSt(-2.8, back), ...(s1 ? [kvSt(-0.9, roof)] : []), kvSt(2.6, roof), kvSt(2.88, 1.5)]),
    hullOf([[2.86, [[0, 0.45], [0.92, 0.45], [0.92, 1.5], [0, 1.5]]], [3.24, [[0, 0.92], [0.92, 0.92], [0.92, 0.95], [0, 0.95]]]]),     // the nose
    // the mudguards over the idlers and sprockets
    ...pair((s) => [P.box(0.72, 0.04, 0.5, { x: s * 1.27, y: 1.13, z: 3.1, rx: 0.12, ...B }), P.box(0.72, 0.04, 0.4, { x: s * 1.27, y: 1.15, z: -3.0, ...B })]).flat(),
    // the driver's visor block and his periscope on the upper front plate, the headlight, the tow hooks, spare links on the nose
    P.box(0.42, 0.2, 0.14, { x: -0.25, y: 1.72, z: 2.77, rx: 1.04 - X, ...B }), P.box(0.24, 0.04, 0.03, { x: -0.25, y: 1.74, z: 2.84, rx: 1.04 - X, color: GLASS }),
    ...periscope(-0.25, roof, 2.45),
    ...headlight(-0.95, 1.62, 2.8, false),
    ...pair((s) => shackle(s * 0.55, 0.62, 3.12)).flat(),
    ...spareLinks(0, 1.22, 3.05, 3, 0.66, 0.99, 0.16),
    // the sides: the tow cables, spare links hung on the sponsons, the stowage boxes on the fender line
    ...pair((s) => [P.cyl(0.025, 0.025, 4.0, { x: s * 1.64, y: 1.62, z: 0.0, rx: X, color: STEEL }, 5),
      ...[0.8, 1.0].map((z) => P.box(0.05, 0.6, 0.15, { x: s * 1.65, y: 1.55, z: -z, color: 0x2a2a26 })),
      P.box(0.22, 0.32, 0.8, { x: s * 1.5, y: 1.33, z: -2.55, ...B })]).flat(),
    // the engine deck: the round engine access cover, the louvres, the filler caps; the rear plate's exhausts and its hatch
    P.cyl(0.38, 0.4, 0.05, { y: back + (roof - back) * 0.55 + 0.02, z: -1.55, rx: s1 ? -0.1 : 0, color: DARK }, 16),
    ...pair((s) => grille(s * 0.95, roof + (s1 ? -0.09 : 0), -1.6, 0.42, 1.2, 7)).flat(),
    P.box(1.5, 0.05, 0.4, { y: back + 0.02, z: -2.55, color: DARK }),
    ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 0.6, y: roof + 0.02, z: -0.65, color: STEEL }, 10)).flat(),
    ...pair((s) => [P.cyl(0.08, 0.08, 0.3, { x: s * 0.62, y: 1.05, z: -3.25, rx: -0.6, color: STEEL }, 10), P.box(0.3, 0.2, 0.25, { x: s * 0.62, y: 1.12, z: -3.2, rx: -0.6, ...B })]).flat(),
    P.box(0.6, 0.4, 0.04, { y: 0.95, z: -3.23, color: DARK }),
    ...pair((s) => shackle(s * 0.6, 0.65, -3.24, -1)).flat(),
  ];
  if (bowMG) parts.push(...mgBall(0.45, 1.75, 2.74, 0, 0.12), P.box(0.32, 0.26, 0.08, { x: 0.45, y: 1.75, z: 2.72, rx: 1.04 - X, ...B }));
  if (collar) parts.push(...pair((s) => P.box(0.3, 0.22, 1.5, { x: s * 1.42, y: roof + 0.1, z: 0.3, ...B })).flat());
  return { gear: run.gear, wheel: run.wheel, parts };
}

// ---------------------------------------------------------------- KV-1 (1941): the welded turret with its overhanging bustle

export const buildRfKV1 = (mats) => rig(once('kv1', () => {
  const c = kvChassis();
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge(c.parts), 1.3, 0.3),
    turret: grime(merge([
      stationHull([
        [1.0, [[0, 0], [0.82, 0], [0.7, 0.72], [0, 0.74]]],
        [0.62, [[0, 0], [1.02, 0], [0.84, 0.74], [0, 0.76]]],
        [-0.75, [[0, 0], [1.02, 0], [0.84, 0.74], [0, 0.76]]],
        [-1.35, [[0, 0.26], [0.78, 0.26], [0.66, 0.72], [0, 0.74]]],
      ], B),
      // the big round hatch, the two periscopes, the sight's hood; the rear DT ball, the pistol ports, the lifting eyes
      ...hatch(0, 0.75, -0.5, 0.34), ...periscope(0.5, 0.75, 0.2), ...periscope(-0.5, 0.75, -0.2, 0.4),
      P.box(0.12, 0.1, 0.2, { x: 0.3, y: 0.79, z: 0.62, color: STEEL }),
      P.sphere(0.1, { x: 0.3, y: 0.5, z: -1.3, color: DARK, ...C }, 10, 8), P.cyl(0.02, 0.02, 0.2, { x: 0.3, y: 0.5, z: -1.42, rx: X, color: STEEL }, 6),
      ...pair((s) => P.cyl(0.07, 0.07, 0.05, { x: s * 0.92, y: 0.36, z: -0.1, rz: X - s * 0.22, color: DARK }, 10)).flat(),
      ...eyes([[0.6, 0.5], [-0.6, 0.5], [0, -1.1]], 0.74),
      // the cast mantlet's fixed housing: the cheeks round the gun
      ...pair((s) => P.box(0.2, 0.52, 0.22, { x: s * 0.42, y: 0.32, z: 1.0, ...B })).flat(),
    ]), 0.9, 0, 0.3),
    gun: merge([
      P.box(0.66, 0.5, 0.28, { z: 0.1, ...B }), P.box(0.5, 0.36, 0.2, { z: 0.3, ...B }),
      tube(0.38, 0.5, 0.11, 0.1),
      tube(0.85, 1.4, 0.05, 0.043),                                                         // the 76 mm ZiS-5
      P.cyl(0.053, 0.053, 0.08, { z: 2.25, rx: X, color: STEEL }, 12),
      P.cyl(0.02, 0.02, 0.2, { x: 0.25, z: 0.3, rx: X, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.98, 0.25], gunAt: [0, 0.38, 1.02], muzzle: 2.3 });

// ---------------------------------------------------------------- the IS turret (IS-85 on the KV-85, IS-2): one long casting

const isTurret = (dshk) => grime(merge([
  castS([[1.02, 0.66, 0.5], [0.85, 1.0, 0.68], [0.4, 1.1, 0.8], [-0.4, 1.06, 0.82], [-1.05, 0.88, 0.76, 0.05], [-1.42, 0.55, 0.64, 0.16]], 0.2),
  // the commander's cupola (left rear), the loader's hatch, the periscopes; the rear DT ball; hand rails, pistol ports, eyes
  ...cupola(-0.45, 0.8, -0.55, 0.3, 0.22, 6), ...hatch(0.45, 0.8, -0.35, 0.27),
  ...periscope(0.45, 0.8, 0.15), ...periscope(-0.3, 0.8, 0.25),
  P.sphere(0.1, { x: 0.35, y: 0.45, z: -1.38, color: DARK, ...C }, 10, 8), P.cyl(0.02, 0.02, 0.2, { x: 0.35, y: 0.45, z: -1.5, rx: X, color: STEEL }, 6),
  ...pair((s) => [P.box(0.025, 0.025, 1.2, { x: s * 0.99, y: 0.5, z: -0.35, color: STEEL }), ...[-0.55, 0.55].map((d) => P.box(0.08, 0.025, 0.025, { x: s * 0.96, y: 0.5, z: -0.35 + d, color: STEEL }))]).flat(),
  ...pair((s) => P.cyl(0.07, 0.07, 0.05, { x: s * 0.97, y: 0.36, z: -0.75, rz: X - s * 0.3, color: DARK }, 10)).flat(),
  ...eyes([[0.65, 0.5], [-0.65, 0.5]], 0.78),
  P.box(1.0, 0.5, 0.22, { y: 0.3, z: 1.0, ...B }),
  ...(dshk ? [P.torus(0.3, 0.025, { x: 0.45, y: 0.93, z: -0.35, rx: X, color: STEEL }, 16), P.box(0.06, 0.4, 0.06, { x: 0.45, y: 1.0, z: -0.62, color: STEEL }), ...heavyMG(0.45, 1.22, -0.45, 1.0)] : []),
]), 0.9, 0, 0.3);

// ---------------------------------------------------------------- KV-85: the KV-1S hull, the IS-85 turret on its collars

export const buildRfKV85 = (mats) => rig(once('kv85', () => {
  const c = kvChassis({ s1: true, collar: true });
  return {
    gear: c.gear, wheel: c.wheel, hull: grime(merge(c.parts), 1.3, 0.3), turret: isTurret(false),
    gun: merge([
      P.cyl(0.26, 0.26, 0.95, { z: 0.08, rz: X, ...B }, 16), P.box(0.95, 0.44, 0.28, { z: 0.02, ...B }),
      tube(0.25, 0.55, 0.12, 0.1), tube(0.78, 2.95, 0.056, 0.047),                          // the 85 mm D-5T
      P.cyl(0.056, 0.056, 0.1, { z: 3.7, rx: X, color: STEEL }, 12),
      P.cyl(0.02, 0.02, 0.2, { x: 0.27, z: 0.3, rx: X, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.98, 0.3], gunAt: [0, 0.34, 1.08], muzzle: 3.75 });

// ================================================================ IS family: the sloped-side hull, the straight 1944 glacis

const ISW = { tx: 1.21, wr: 0.275, wheels: [2.25, 1.39, 0.53, -0.33, -1.19, -2.05], roof: 1.8 };
/** An IS hull station: the belly, the track shelf, the upper sides leaning in to the roof (top), 6 points. */
const isSt = (z, top, bottom = 0.45, lean = 0.3) => [z, [[0, bottom], [0.88, bottom], [0.88, 1.0], [1.53, 1.02], [Math.max(0.3, 1.53 - (top - 1.02) * lean), top], [0, top]]];

function isChassis({ casemate = false } = {}) {
  const { tx, wr, wheels, roof } = ISW;
  const run = running({ tx, wr, wheels, tw: 0.65, ww: 0.44, tyre: 0.12, rear: { z: -2.95, y: 0.6, r: 0.33 }, front: { z: 2.92, y: 0.58, r: 0.3 },
    rollers: [1.82, 0.1, -1.62].map((z) => ({ z, y: 0.86, r: 0.11 })), pitch: 0.16, teeth: 14 });
  const ct = 2.45;
  const hull = casemate
    // the ISU: the tall casemate over the front two-thirds, its sides nearly upright, its front plate above a short lower glacis
    ? hullOf([isSt(-3.25, 1.2, 0.55), isSt(-2.9, roof), isSt(-0.9, roof), isSt(-0.7, ct, 0.45, 0.1), isSt(2.35, ct, 0.45, 0.1),
      isSt(2.85, 1.55, 0.45, 0.1), isSt(3.25, 1.05, 1.0, 0.1)])
    : hullOf([isSt(-3.25, 1.2, 0.55), isSt(-2.9, roof), isSt(1.75, roof), isSt(2.9, 1.225), isSt(3.28, 1.05, 1.0)]);
  const glacisY = (z) => roof - (z - 1.75) * 0.5;
  const parts = [
    ...run.parts,
    ...pair((s) => wheels.map((z) => P.box(0.12, 0.12, 0.38, { x: s * 0.93, y: 0.34, z: z + 0.15, rx: -0.3, color: STEEL }))).flat(),
    hull,
    // the fenders, front and back; the tow cables; the stowage boxes on the shelves
    ...pair((s) => [P.box(0.66, 0.04, 0.55, { x: s * 1.24, y: 1.0, z: 3.05, rx: 0.15, ...B }), P.box(0.66, 0.04, 0.4, { x: s * 1.24, y: 1.02, z: -3.05, ...B }),
      P.cyl(0.025, 0.025, 3.6, { x: s * (casemate ? 1.52 : 1.47), y: 1.3, z: 0.2, rx: X, color: STEEL }, 5),
      P.box(0.3, 0.3, 0.9, { x: s * 1.38, y: 1.2, z: -1.9, ...B })]).flat(),
    // the engine deck: the louvres, the big round access cover, the filler caps; the rear: the exhausts, the hinged rear plate
    ...pair((s) => grille(s * 0.75, roof, -1.95, 0.5, 1.4, 8)).flat(),
    P.cyl(0.32, 0.34, 0.05, { y: roof + 0.025, z: -1.3, color: DARK }, 16),
    ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 0.45, y: roof + 0.02, z: -2.65, color: STEEL }, 10)).flat(),
    ...pair((s) => [P.cyl(0.08, 0.08, 0.32, { x: s * 0.55, y: 1.42, z: -3.08, rx: -0.9, color: STEEL }, 10), P.box(0.28, 0.16, 0.3, { x: s * 0.55, y: 1.48, z: -3.0, rx: -0.9, ...B })]).flat(),
    ...pair((s) => shackle(s * 0.6, 0.7, -3.27, -1)).flat(),
    ...pair((s) => shackle(s * 0.55, 0.85, 3.3)).flat(),
  ];
  if (!casemate) parts.push(
    // the driver's visor in the glacis (a one-piece plate), the headlights, spare links, the driver's periscope
    P.box(0.45, 0.16, 0.12, { x: -0.3, y: glacisY(2.25) + 0.02, z: 2.25, rx: 0.46, ...B }), P.box(0.28, 0.04, 0.03, { x: -0.3, y: glacisY(2.25) + 0.08, z: 2.29, rx: 0.46, color: GLASS }),
    ...headlight(-0.95, 1.38, 2.6, false), ...headlight(0.95, 1.38, 2.6, false),
    ...spareLinks(0.35, glacisY(2.5) + 0.02, 2.5, 3, 0.6, 0.46, 0.16),
    ...periscope(-0.3, roof, 1.6),
  );
  return { gear: run.gear, wheel: run.wheel, parts, ct };
}

// ---------------------------------------------------------------- IS-2 (1944): the 122 mm D-25T with its double-baffle brake

export const buildRfIS2 = (mats) => rig(once('is2', () => {
  const c = isChassis();
  return {
    gear: c.gear, wheel: c.wheel, hull: grime(merge(c.parts), 1.2, 0.3), turret: isTurret(true),
    gun: merge([
      P.cyl(0.3, 0.3, 1.0, { z: 0.08, rz: X, ...B }, 16), P.box(1.0, 0.5, 0.3, { z: 0.0, ...B }),
      tube(0.3, 0.75, 0.15, 0.13),                                                           // the mantlet's long cast sleeve
      tube(1.0, 3.6, 0.075, 0.066),                                                         // the 122 mm D-25T
      ...brake2(4.75, 0.075),
      P.cyl(0.02, 0.02, 0.2, { x: 0.3, z: 0.5, rx: X, color: STEEL }, 6),
    ]),
  };
}), mats, { turretAt: [0, 1.8, 0.45], gunAt: [0, 0.36, 1.08], muzzle: 4.95 });

// ---------------------------------------------------------------- ISU-152: the tall casemate on the IS, the ML-20S

export const buildRfISU152 = (mats) => rig(once('isu152', () => {
  const c = isChassis({ casemate: true });
  const y = c.ct;
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge([...c.parts,
      // the roof: the commander's and the gunner's hatches, the periscopes, the vents; the DShK on its ring by the loader's hatch
      ...hatchSq(-0.5, y, 0.2, 0.55, 0.6), ...hatch(0.55, y, -0.2, 0.28), ...periscope(-0.5, y, 0.75), ...periscope(0.0, y, 1.6), ...periscope(0.55, y, 0.6),
      ...[-0.2, 0.2].map((x) => P.cyl(0.1, 0.12, 0.08, { x, y: y + 0.04, z: -0.4, color: DARK }, 10)),
      P.torus(0.3, 0.025, { x: 0.55, y: y + 0.12, z: -0.2, rx: X, color: STEEL }, 16), P.box(0.06, 0.36, 0.06, { x: 0.55, y: y + 0.18, z: -0.48, color: STEEL }),
      ...heavyMG(0.55, y + 0.38, -0.3, 1.0),
      ...eyes([[1.0, 1.6], [-1.0, 1.6], [1.0, -0.5], [-1.0, -0.5]], y - 0.02),
      // the driver's visor in the casemate front, the fuel drums on the rear plate, the headlights, spare links
      P.box(0.45, 0.18, 0.12, { x: -0.5, y: 2.12, z: 2.52, rx: 0.5, ...B }), P.box(0.28, 0.04, 0.03, { x: -0.5, y: 2.15, z: 2.58, rx: 0.5, color: GLASS }),
      ...pair((s) => P.cyl(0.19, 0.19, 0.6, { x: s * 0.6, y: 1.25, z: -3.25, rz: X, color: DARK }, 12)).flat(),
      ...pair((s) => headlight(s * 1.0, 1.42, 2.95, false)).flat(),
      ...spareLinks(0.5, 1.55, 2.98, 3, 0.55, 1.0, 0.16),
      ...tools(-1.3, y, -0.2, ['shovel', 'axe']),
    ]), 1.2, 0.3),
    turret: grime(merge([P.box(0.95, 0.8, 0.35, { z: 0.05, ...B }), P.box(0.8, 0.6, 0.3, { z: 0.3, ...B })]), 0.9, 0, 0.3),   // the big box mantlet
    gun: merge([
      tube(0.15, 0.9, 0.2, 0.18),                                                             // the armoured recoil sleeve
      tube(1.0, 2.25, 0.095, 0.085),                                                          // the 152 mm ML-20S
      P.cyl(0.1, 0.1, 0.08, { z: 3.25, rx: X, color: STEEL }, 12),
    ]),
  };
}), mats, { turretAt: [0.15, 1.75, 2.6], gunAt: [0, 0, 0.35], muzzle: 3.3, arc: 0.18, recoil: 0.25 });

// ---------------------------------------------------------------- SU-152: the box casemate on the KV-1S

export const buildRfSU152 = (mats) => rig(once('su152', () => {
  const c = kvChassis({ s1: true, bowMG: false });
  const y = 2.5, sc = (z, top) => [z, [[0, 1.97], [1.6, 1.97], [Math.max(0.4, 1.6 - (top - 1.97) * 0.55), top], [0, top]]];
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge([...c.parts,
      hullOf([sc(2.6, 1.99), sc(2.3, y), sc(-0.6, y), sc(-0.9, 1.99)]),
      // the roof: two hatches, the periscopes, the fan; the pistol ports; the tools
      ...hatchSq(-0.5, y, -0.1, 0.55, 0.62), ...hatch(0.55, y, -0.25, 0.28), ...periscope(-0.5, y, 0.5), ...periscope(0.55, y, 0.35), ...periscope(0.0, y, 1.6),
      P.sphere(0.14, { x: 0.0, y, z: -0.35, sy: 0.6, color: DARK }, 10, 6),
      ...pair((s) => P.cyl(0.06, 0.06, 0.05, { x: s * 1.45, y: 2.2, z: 0.4, rz: X - s * 0.5, color: DARK }, 10)).flat(),
      ...eyes([[1.0, 2.0], [-1.0, 2.0], [1.0, -0.4], [-1.0, -0.4]], y - 0.02),
      ...tools(-1.4, 1.98, -1.6, ['shovel', 'axe']),
    ]), 1.3, 0.3),
    turret: grime(merge([P.box(0.9, 0.8, 0.35, { z: 0.05, ...B }), P.box(0.7, 0.6, 0.3, { z: 0.28, ...B })]), 0.9, 0, 0.3),
    gun: merge([
      tube(0.15, 0.85, 0.2, 0.18),
      tube(0.95, 2.1, 0.095, 0.085),                                                          // the 152 mm ML-20S
      P.cyl(0.1, 0.1, 0.08, { z: 3.05, rx: X, color: STEEL }, 12),
    ]),
  };
}), mats, { turretAt: [0.15, 2.22, 2.45], gunAt: [0, 0, 0.3], muzzle: 3.1, arc: 0.18, recoil: 0.25 });

// ================================================================ light tanks

/** A 45 mm 20-K tank gun in its mantlet (T-26, BT-7, T-70, BA-10/11), the coaxial DT beside it; `len` the tube out front. */
const gun45 = (len, mantlet = 'box') => merge([
  ...(mantlet === 'box' ? [P.box(0.5, 0.32, 0.16, { z: 0.06, ...B }), P.box(0.3, 0.2, 0.16, { z: 0.18, ...B })]
    : [P.cyl(0.17, 0.17, 0.5, { z: 0.06, rz: X, ...B }, 12), P.box(0.4, 0.26, 0.16, { z: 0.02, ...B })]),
  tube(0.2, 0.3, 0.06, 0.055),
  tube(0.45, len, 0.034, 0.03),
  P.cyl(0.036, 0.036, 0.06, { z: 0.45 + len, rx: X, color: STEEL }, 10),
  P.cyl(0.018, 0.018, 0.2, { x: 0.16, z: 0.18, rx: X, color: STEEL }, 6),
]);

// ---------------------------------------------------------------- T-26 (1937): eight small wheels in leaf-sprung bogies, the round turret

export const buildRfT26 = (mats) => rig(once('t26', () => {
  const tx = 1.08, bogies = [1.4, 0.45, -0.5, -1.45];
  const run = running({ tx, wr: 0.15, wheels: bogies.flatMap((c) => [c + 0.19, c - 0.19]), tw: 0.26, ww: 0.2, tyre: 0.2,
    front: { z: 1.98, y: 0.58, r: 0.24 }, rear: { z: -2.0, y: 0.55, r: 0.25 }, rollers: [1.3, 0.45, -0.45, -1.3].map((z) => ({ z, y: 0.82, r: 0.09 })),
    drive: 'front', teeth: 10, pitch: 0.12 });
  const st = (z, top, b = 0.38, w = 0.92) => [z, [[0, b], [w, b], [w - 0.03, top - 0.02], [w - 0.05, top], [0, top]]];
  return {
    gear: run.gear, wheel: run.wheel,
    hull: grime(merge([
      ...run.parts,
      // the bogies: the bracket on the hull side, the quarter-elliptic leaf spring over the pair, the balance arms
      ...pair((s) => bogies.flatMap((c) => [P.box(0.12, 0.26, 0.24, { x: s * 0.96, y: 0.38, z: c, color: STEEL }),
        ...[0.04, 0.08, 0.12].map((d, k) => P.box(0.08, 0.03, 0.46 - k * 0.1, { x: s * (tx - 0.02), y: 0.36 + d, z: c, color: STEEL })),
        P.box(0.05, 0.08, 0.42, { x: s * (tx - 0.12), y: 0.24, z: c, color: STEEL })])).flat(),
      // the riveted hull: the low engine deck behind, the sloped nose, the driver's cab on the right front
      hullOf([st(-2.31, 1.05, 0.58), st(-2.12, 1.42), st(-0.75, 1.45), st(-0.62, 1.6), st(1.25, 1.6), st(1.8, 1.25), st(2.31, 0.95, 0.62)]),
      P.box(0.62, 0.22, 0.5, { x: 0.42, y: 1.68, z: 1.18, ...B }), P.box(0.62, 0.22, 0.04, { x: 0.42, y: 1.65, z: 1.44, rx: -0.4, ...B }),
      P.box(0.3, 0.035, 0.03, { x: 0.42, y: 1.68, z: 1.47, rx: -0.4, color: GLASS }), ...hatchSq(0.42, 1.79, 1.1, 0.45, 0.35),
      // the wide flat fenders over the tracks, their sloped ends; the toolboxes; the rivet lines
      ...pair((s) => [P.box(0.36, 0.03, 3.9, { x: s * 1.08, y: 0.99, z: 0.0, ...B }), P.box(0.36, 0.03, 0.42, { x: s * 1.08, y: 0.88, z: 2.12, rx: 0.5, ...B }),
        P.box(0.36, 0.03, 0.3, { x: s * 1.08, y: 0.92, z: -2.08, rx: -0.5, ...B }), P.box(0.24, 0.22, 0.6, { x: s * 1.1, y: 1.12, z: -1.0, ...B }),
        P.box(0.03, 0.03, 1.8, { x: s * 0.89, y: 1.5, z: 0.3, color: DARK })]).flat(),
      ...tools(0.95, 1.0, 0.5, ['shovel', 'axe']),
      // the headlights on the nose, the tow hooks; the engine deck's louvres and big round air intake; the muffler across the tail
      ...pair((s) => headlight(s * 0.62, 1.18, 2.1)).flat(),
      ...pair((s) => shackle(s * 0.55, 0.62, 2.32)).flat(),
      ...grille(0, 1.45, -1.5, 1.2, 0.9, 6), P.cyl(0.3, 0.3, 0.06, { y: 1.47, z: -0.95, color: DARK }, 14),
      P.cyl(0.14, 0.14, 1.3, { y: 1.18, z: -2.38, rz: X, color: STEEL }, 12), ...pair((s) => P.box(0.06, 0.2, 0.12, { x: s * 0.5, y: 1.1, z: -2.33, color: STEEL })).flat(),
      P.box(1.4, 0.03, 0.3, { y: 1.33, z: -2.38, ...B }),
    ]), 1.0, 0.25),
    turret: grime(merge([
      roundTurret(0.66, 0.58, 0.0, 0.42, 0.42, 0.1),
      // the hatch, the PT-1 panoramic sight, the twin searchlights over the gun (1937), the rear DT ball, pistol ports
      ...hatch(0.1, 0.58, -0.2, 0.28), P.cyl(0.07, 0.08, 0.2, { x: -0.3, y: 0.68, z: 0.3, color: STEEL }, 10), P.box(0.12, 0.08, 0.12, { x: -0.3, y: 0.8, z: 0.3, color: STEEL }),
      ...pair((s) => [P.cyl(0.08, 0.07, 0.14, { x: s * 0.22, y: 0.68, z: 0.62, rx: X, color: STEEL }, 10), P.cyl(0.065, 0.065, 0.02, { x: s * 0.22, y: 0.68, z: 0.7, rx: X, color: 0xa8a898 }, 10),
        P.box(0.04, 0.1, 0.04, { x: s * 0.22, y: 0.6, z: 0.6, color: STEEL })]).flat(),
      P.sphere(0.08, { y: 0.32, z: -1.06, color: DARK, ...C }, 10, 8), P.cyl(0.018, 0.018, 0.2, { y: 0.32, z: -1.16, rx: X, color: STEEL }, 6),
      ...pair((s) => P.cyl(0.06, 0.06, 0.04, { x: s * 0.64, y: 0.3, z: -0.1, rz: X, color: DARK }, 10)).flat(),
      P.box(0.5, 0.36, 0.08, { y: 0.27, z: 0.62, ...B }),
    ]), 0.8, 0, 0.3),
    gun: gun45(0.95),
  };
}), mats, { turretAt: [-0.12, 1.6, 0.35], gunAt: [0, 0.28, 0.66], muzzle: 1.45 });

// ---------------------------------------------------------------- BT-7 (1937): four big Christie wheels, the pointed nose, the conical turret

export const buildRfBT7 = (mats) => rig(once('bt7', () => {
  const tx = 1.0, wr = 0.415, wheels = [1.65, 0.55, -0.55, -1.65];
  const run = running({ tx, wr, wheels, tw: 0.26, ww: 0.3, tyre: 0.13, rear: { z: -2.38, y: 0.62, r: 0.33 }, front: { z: 2.36, y: 0.6, r: 0.33 }, teeth: 6, pitch: 0.25 });
  const st = (z, top, b = 0.42, w = 0.86) => [z, [[0, b], [w, b], [w, top - 0.04], [w - 0.04, top], [0, top]]];
  return {
    gear: run.gear, wheel: run.wheel,
    hull: grime(merge([
      ...run.parts,
      ...pair((s) => wheels.map((z) => P.box(0.08, 0.42, 0.12, { x: s * 0.86, y: 0.72, z: z - 0.05, rx: 0.45, color: STEEL }))).flat(),   // the Christie arms
      // the hull: the rounded tail, the engine deck, the fighting compartment, the nose narrowing to a point in plan
      hullOf([st(-2.83, 1.15, 0.72, 0.62), st(-2.62, 1.5), st(-2.4, 1.6), st(-0.25, 1.62), st(-0.15, 1.7), st(1.5, 1.7), st(2.83, 0.92, 0.6, 0.3)]),
      // the fenders over the tracks the whole length, the stowage boxes on them
      ...pair((s) => [P.box(0.34, 0.03, 4.4, { x: s * 1.0, y: 0.97, z: -0.05, ...B }), P.box(0.34, 0.03, 0.45, { x: s * 1.0, y: 0.86, z: 2.35, rx: 0.5, ...B }),
        P.box(0.34, 0.03, 0.4, { x: s * 1.0, y: 0.88, z: -2.43, rx: -0.5, ...B }), P.box(0.26, 0.24, 0.7, { x: s * 1.0, y: 1.1, z: 0.9, ...B })]).flat(),
      // the driver's hatch at the top of the nose, the twin headlights on their brackets, the tow hooks
      P.box(0.52, 0.06, 0.4, { y: 1.62, z: 1.72, rx: 0.55, color: DARK }), P.box(0.3, 0.03, 0.03, { y: 1.63, z: 1.82, rx: 0.55, color: GLASS }),
      ...pair((s) => [...headlight(s * 0.32, 1.28, 2.4, false), P.box(0.04, 0.2, 0.04, { x: s * 0.32, y: 1.13, z: 2.35, color: STEEL })]).flat(),
      ...pair((s) => shackle(s * 0.25, 0.62, 2.82)).flat(),
      // the engine deck: the big louvred grille, the filler caps; the two exhaust pipes out of the tail, angled up
      ...grille(0, 1.6, -1.45, 1.1, 1.3, 7),
      ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 0.55, y: 1.62, z: -0.5, color: STEEL }, 10)).flat(),
      ...pair((s) => [P.cyl(0.08, 0.08, 0.5, { x: s * 0.42, y: 1.45, z: -2.7, rx: -0.6, color: STEEL }, 10), P.cyl(0.11, 0.11, 0.06, { x: s * 0.42, y: 1.57, z: -2.86, rx: -0.6, color: 0x1a1a18 }, 10)]).flat(),
      ...tools(-0.98, 0.98, -1.2, ['shovel', 'axe']),
    ]), 1.0, 0.25),
    turret: grime(merge([
      roundTurret(0.72, 0.6, 0.3, 0.45, 0.42, 0.12),
      ...hatch(0.0, 0.6, -0.2, 0.3), ...periscope(-0.25, 0.6, 0.25), P.cyl(0.06, 0.07, 0.16, { x: 0.25, y: 0.66, z: 0.2, color: STEEL }, 10),
      P.cyl(0.09, 0.08, 0.14, { y: 0.66, z: 0.42, rx: X, color: STEEL }, 10), P.cyl(0.07, 0.07, 0.02, { y: 0.66, z: 0.5, rx: X, color: 0xa8a898 }, 10),   // the searchlight
      P.sphere(0.08, { y: 0.3, z: -1.1, color: DARK, ...C }, 10, 8), P.cyl(0.018, 0.018, 0.2, { y: 0.3, z: -1.2, rx: X, color: STEEL }, 6),
      ...pair((s) => P.cyl(0.06, 0.06, 0.04, { x: s * 0.62, y: 0.3, z: 0.0, rz: X - s * 0.3, color: DARK }, 10)).flat(),
      P.box(0.48, 0.34, 0.1, { y: 0.27, z: 0.65, ...B }),
    ]), 0.8, 0, 0.3),
    gun: gun45(0.95),
  };
}), mats, { turretAt: [0, 1.7, 0.72], gunAt: [0, 0.28, 0.72], muzzle: 1.45 });

// ---------------------------------------------------------------- T-70: torsion bars, five rubber-tyred wheels, the offset one-man turret

export const buildRfT70 = (mats) => rig(once('t70', () => {
  const tx = 1.03;
  const run = running({ tx, wr: 0.275, wheels: [1.35, 0.68, 0.0, -0.68, -1.35], tw: 0.26, ww: 0.22, tyre: 0.15, drive: 'front', teeth: 12,
    front: { z: 1.88, y: 0.56, r: 0.25 }, rear: { z: -1.93, y: 0.38, r: 0.27 }, rollers: [1.0, 0.0, -1.0].map((z) => ({ z, y: 0.72, r: 0.1 })), pitch: 0.12 });
  const st = (z, top, b = 0.4, w = 0.8) => [z, [[0, b], [w, b], [w - 0.02, top - 0.02], [w - 0.04, top], [0, top]]];
  return {
    gear: run.gear, wheel: run.wheel,
    hull: grime(merge([
      ...run.parts,
      ...pair((s) => [1.35, 0.68, 0.0, -0.68, -1.35].map((z) => P.box(0.1, 0.1, 0.3, { x: s * 0.86, y: 0.3, z: z + 0.12, rx: -0.4, color: STEEL }))).flat(),
      // the welded hull: two-piece sloped nose, the long flat deck, the sloped tail
      hullOf([st(-2.14, 0.85, 0.48), st(-1.78, 1.38), st(1.12, 1.4), st(1.82, 0.9, 0.4), st(2.14, 0.72, 0.62)]),
      ...pair((s) => [P.box(0.34, 0.03, 3.8, { x: s * 1.03, y: 0.88, z: 0.0, ...B }), P.box(0.34, 0.03, 0.38, { x: s * 1.03, y: 0.8, z: 2.06, rx: 0.4, ...B }),
        P.box(0.34, 0.03, 0.3, { x: s * 1.03, y: 0.8, z: -2.04, rx: -0.4, ...B })]).flat(),
      // the driver's hatch in the nose plate with its periscope, the headlight, tow hooks, spare links
      P.box(0.5, 0.06, 0.4, { x: 0.1, y: 1.2, z: 1.45, rx: 0.62, color: DARK }), ...periscope(0.1, 1.3, 1.36, 0),
      ...headlight(-0.55, 1.12, 1.6, false), ...pair((s) => shackle(s * 0.5, 0.62, 2.15)).flat(),
      ...spareLinks(0.0, 0.8, 2.03, 3, 0.26, 1.0, 0.12),
      // the engine deck on the right: the grilles, the round radiator cover; the exhaust and its guard on the tail
      ...grille(0.38, 1.4, -1.1, 0.6, 1.0, 6), P.cyl(0.22, 0.22, 0.05, { x: -0.35, y: 1.42, z: -1.3, color: DARK }, 14),
      ...exhaust(0.4, 1.0, -2.2, 0.3, 0.08), P.box(0.3, 0.2, 0.2, { x: 0.4, y: 1.0, z: -2.2, ...B }),
      ...tools(0.85, 0.88, -0.8, ['shovel', 'axe']),
      P.box(0.4, 0.3, 0.5, { x: -1.03, y: 1.04, z: -1.3, ...B }),
    ]), 1.0, 0.25),
    turret: grime(merge([
      // the welded seven-sided turret, its sides leaning in
      stationHull([[0.66, [[0, 0], [0.42, 0], [0.34, 0.52], [0, 0.56]]], [0.32, [[0, 0], [0.66, 0], [0.5, 0.6], [0, 0.62]]],
        [-0.42, [[0, 0], [0.66, 0], [0.5, 0.6], [0, 0.62]]], [-0.8, [[0, 0], [0.42, 0], [0.32, 0.56], [0, 0.58]]]], B),
      ...hatch(-0.05, 0.6, -0.15, 0.27), ...periscope(0.25, 0.6, 0.15), ...periscope(-0.25, 0.6, 0.3, -0.4),
      ...pair((s) => P.cyl(0.05, 0.05, 0.04, { x: s * 0.6, y: 0.3, z: -0.1, rz: X - s * 0.25, color: DARK }, 10)).flat(),
      ...eyes([[0.4, 0.2], [-0.4, 0.2]], 0.58),
      P.box(0.5, 0.36, 0.12, { y: 0.27, z: 0.62, ...B }),
    ]), 0.8, 0, 0.3),
    gun: gun45(0.85, 'cast'),
  };
}), mats, { turretAt: [-0.2, 1.4, 0.15], gunAt: [0, 0.28, 0.66], muzzle: 1.35 });

// ================================================================ SU-76M and ZSU-37: the lengthened T-70 chassis, six wheels

function su76Chassis(len = 4.97) {
  const tx = 1.21, h = len / 2;
  const wheels = [1.75, 1.08, 0.41, -0.26, -0.93, -1.6];
  const run = running({ tx, wr: 0.275, wheels, tw: 0.3, ww: 0.24, tyre: 0.15, drive: 'front', teeth: 12,
    front: { z: h - 0.2, y: 0.56, r: 0.25 }, rear: { z: -h + 0.25, y: 0.4, r: 0.27 }, rollers: [1.4, 0.2, -1.0].map((z) => ({ z, y: 0.74, r: 0.1 })), pitch: 0.12 });
  const st = (z, top, b = 0.4, w = 0.92) => [z, [[0, b], [w, b], [w - 0.02, top - 0.02], [w - 0.04, top], [0, top]]];
  const parts = [
    ...run.parts,
    ...pair((s) => wheels.map((z) => P.box(0.14, 0.12, 0.34, { x: s * 0.95, y: 0.38, z: z + 0.12, rx: -0.4, color: STEEL }))).flat(),
    hullOf([st(-h, 1.4, 0.5), st(1.45, 1.45), st(h - 0.3, 0.92, 0.4), st(h, 0.72, 0.62)]),
    // the wide fenders the fighting compartment stands on
    ...pair((s) => [P.box(0.5, 0.04, len - 0.5, { x: s * 1.17, y: 0.92, z: -0.05, ...B }), P.box(0.5, 0.04, 0.4, { x: s * 1.17, y: 0.83, z: h - 0.15, rx: 0.4, ...B })]).flat(),
    // the driver's hatch in the middle of the nose plate, the headlight; the engine's grilles on the front deck; the twin exhausts on the right fender
    P.box(0.55, 0.06, 0.42, { y: 1.22, z: h - 0.62, rx: 0.65, color: DARK }), ...periscope(0, 1.33, h - 0.75),
    ...headlight(-0.6, 1.1, h - 0.4, false), ...pair((s) => shackle(s * 0.5, 0.62, h + 0.02)).flat(),
    ...grille(-0.45, 1.45, 0.85, 0.6, 0.9, 6), ...grille(0.45, 1.45, 0.85, 0.5, 0.9, 6),
    ...[0.9, 0.3].flatMap((z) => [P.cyl(0.1, 0.1, 0.5, { x: -1.15, y: 1.06, z, rx: X, color: STEEL }, 10), P.box(0.05, 0.12, 0.08, { x: -1.15, y: 0.98, z, color: STEEL })]),
    ...tools(1.05, 0.94, 1.2, ['shovel', 'axe']),
    ...spareLinks(0.0, 0.82, h - 0.1, 2, 0.3, 1.0, 0.12),
  ];
  return { gear: run.gear, wheel: run.wheel, parts };
}

// ---------------------------------------------------------------- SU-76M: the open fighting compartment at the back, the ZiS-3

export const buildRfSU76 = (mats) => rig(once('su76', () => {
  const c = su76Chassis();
  const zf = -0.15, zr = -2.48, mid = (zf + zr) / 2, L = zf - zr;
  return {
    gear: c.gear, wheel: c.wheel,
    hull: grime(merge([...c.parts,
      // the fighting compartment: thin plates, open on top: sides leaning in, the sloped front with the gun's slot, a low back with its door
      ...pair((s) => [P.box(0.04, 1.12, L, { x: s * 1.19, y: 1.5, z: mid, rz: s * 0.12, ...B }),
        P.box(0.42, 0.55, 0.04, { x: s * 1.03, y: 1.22, z: zf + 0.02, ...B }),
        P.box(0.06, 0.04, L, { x: s * 1.12, y: 2.06, z: mid, color: STEEL })]).flat(),
      ...pair((s) => P.box(0.72, 0.72, 0.04, { x: s * 0.82, y: 1.78, z: zf - 0.12, rx: -0.35, ...B })).flat(),
      P.box(0.95, 0.26, 0.04, { y: 2.02, z: zf - 0.24, rx: -0.35, ...B }),
      P.box(2.36, 0.62, 0.05, { y: 1.72, z: zr + 0.02, ...B }), P.box(0.55, 0.5, 0.03, { x: 0.45, y: 1.68, z: zr - 0.01, color: DARK }),
      // inside: the ammunition racks along the walls, the radio, a bench; on the back: a toolbox, a log
      ...pair((s) => P.box(0.2, 0.45, 1.3, { x: s * 0.98, y: 1.67, z: mid - 0.25, color: DARK })).flat(),
      P.box(0.4, 0.35, 0.3, { x: 0.7, y: 1.62, z: zr + 0.3, color: 0x3c4030 }), P.box(1.0, 0.16, 0.3, { x: -0.3, y: 1.48, z: zr + 0.3, color: WOOD }),
      P.cyl(0.11, 0.11, 2.1, { y: 1.05, z: zr - 0.12, rz: X, color: WOOD }, 10), ...pair((s) => P.box(0.05, 0.25, 0.14, { x: s * 0.8, y: 1.08, z: zr - 0.06, color: STEEL })).flat(),
    ]), 1.0, 0.25),
    turret: grime(merge([P.box(0.7, 0.55, 0.08, { z: 0.1, rx: -0.35, ...B }), P.box(0.34, 0.4, 0.7, { z: -0.3, color: DARK }),  // the gun's sloped shield, its cradle
      ...pair((s) => P.cyl(0.04, 0.04, 0.8, { x: s * 0.1, y: -0.15, z: -0.3, rx: X, color: STEEL }, 8)).flat()]), 0.8, 0, 0.3),
    gun: merge([P.box(0.3, 0.28, 0.45, { z: -0.25, color: STEEL }), tube(0.0, 2.45, 0.05, 0.045), ...brake2(2.55, 0.045)]),   // the 76 mm ZiS-3 and its double-baffle brake
  };
}), mats, { turretAt: [0, 1.78, -0.2], gunAt: [0, 0, 0.15], muzzle: 2.7, arc: 0.25, recoil: 0.25 });

// ---------------------------------------------------------------- ZSU-37: the SU-76M chassis, the open-topped box turret, the 37 mm 61-K

export const buildRfZSU37 = vehicle(() => {
  const c = su76Chassis(5.29);
  const wall = (w, h, d, o) => P.box(w, h, d, { ...o, ...B });
  return {
    wheels: { geo: c.wheel, list: c.gear.wheels, r: c.gear.wheelR },
    hull: grime(merge([...c.parts, P.cyl(1.0, 1.0, 0.06, { y: 1.47, z: -1.25, color: DARK }, 20)]), 1.0, 0.25),
    turret: { geo: grime(merge([
      // the armoured box: four sloped walls round the gun, open on top; the ready-round racks inside
      P.cyl(1.0, 1.0, 0.05, { y: 0.025, color: DARK }, 20),
      ...pair((s) => wall(0.04, 1.0, 2.3, { x: s * 1.12, y: 0.5, rz: s * 0.1 })).flat(),
      wall(2.25, 0.95, 0.04, { y: 0.47, z: 1.12, rx: -0.2 }), wall(2.25, 0.8, 0.04, { y: 0.4, z: -1.15 }),
      ...pair((s) => P.box(0.06, 0.04, 2.3, { x: s * 1.07, y: 1.0, color: STEEL })).flat(),
      ...pair((s) => P.box(0.25, 0.5, 1.2, { x: s * 0.92, y: 0.3, z: -0.3, color: DARK })).flat(),
      // the 61-K's pedestal and its two seats
      P.cyl(0.28, 0.35, 0.5, { y: 0.27, color: STEEL }, 12), ...pair((s) => P.box(0.3, 0.06, 0.25, { x: s * 0.45, y: 0.55, z: -0.25, color: DARK })).flat(),
      ...pair((s) => P.box(0.04, 0.3, 0.04, { x: s * 0.45, y: 0.4, z: -0.25, color: STEEL })).flat(),
    ]), 0.8, 0, 0.3), at: [0, 1.5, -1.25] },
    gun: { geo: merge([
      // the 61-K: the cradle between its side plates, the five-round clip standing on the breech, the barrel and its flash hider
      P.box(0.3, 0.3, 0.9, { z: 0.1, color: STEEL }), ...pair((s) => P.box(0.03, 0.4, 0.6, { x: s * 0.16, z: 0.0, color: STEEL })).flat(),
      P.box(0.12, 0.35, 0.22, { y: 0.32, z: -0.05, color: 0x4a4c38 }),
      tube(0.5, 2.0, 0.045, 0.035, { color: STEEL }), P.cyl(0.06, 0.04, 0.35, { z: 2.65, rx: X, color: STEEL }, 10),
      P.cyl(0.07, 0.07, 0.5, { y: -0.14, z: 0.65, rx: X, color: STEEL }, 10),                                  // the recuperator under it
      P.box(0.04, 0.2, 0.2, { x: -0.3, y: 0.15, z: 0.2, color: STEEL }), P.cyl(0.05, 0.05, 0.25, { x: -0.3, y: 0.3, z: 0.25, rx: X, color: STEEL }, 8), // the sight
    ]).rotateX(-(0.85)), at: [0, 0.75, 0.05], pitch: 0 },
    muzzle: [0, Math.sin(0.85) * 2.85, Math.cos(0.85) * 2.85],   // (the elevation is built in: the export shows the rest pose)
    recoil: 0.1,
  };
});

// ================================================================ mechanized

// ---------------------------------------------------------------- Komsomolets: the armoured cab, the outward-facing bench seats

export const buildRfKomsomolets = (mats) => rig(once('komsomolets', () => {
  const tx = 0.78;
  const run = running({ tx, wr: 0.15, wheels: [0.75, 0.35, -0.35, -0.75], tw: 0.2, ww: 0.17, tyre: 0.18, drive: 'front', teeth: 8,
    front: { z: 1.32, y: 0.45, r: 0.2 }, rear: { z: -1.38, y: 0.4, r: 0.2 }, rollers: [0.55, -0.55].map((z) => ({ z, y: 0.58, r: 0.07 })), pitch: 0.1 });
  const st = (z, top, b = 0.32, w = 0.66) => [z, [[0, b], [w, b], [w - 0.02, top - 0.02], [w - 0.03, top], [0, top]]];
  return {
    gear: run.gear, wheel: run.wheel,
    hull: grime(merge([
      ...run.parts,
      ...pair((s) => [0.55, -0.55].flatMap((c) => [P.box(0.1, 0.2, 0.2, { x: s * 0.7, y: 0.3, z: c, color: STEEL }), P.box(0.06, 0.04, 0.5, { x: s * tx, y: 0.36, z: c, color: STEEL })])).flat(),
      // the low hull, the armoured cab at the front with its sloped nose and front plate
      hullOf([st(-1.72, 0.7, 0.42), st(-1.55, 0.82), st(0.5, 0.85), st(0.56, 1.42), st(1.22, 1.42), st(1.55, 0.95, 0.35), st(1.72, 0.72, 0.5)]),
      // the cab: the driver's vision flap (left), the two roof hatches; the headlights; the tow hooks
      P.box(0.4, 0.2, 0.05, { x: -0.3, y: 1.25, z: 1.32, rx: -0.75, color: DARK }), P.box(0.26, 0.03, 0.03, { x: -0.3, y: 1.26, z: 1.35, rx: -0.75, color: GLASS }),
      ...pair((s) => hatchSq(s * 0.3, 1.42, 0.85, 0.48, 0.5)).flat(),
      ...pair((s) => headlight(s * 0.5, 1.0, 1.6, false)).flat(), ...pair((s) => shackle(s * 0.4, 0.55, 1.72)).flat(),
      // the fenders, the engine cover between the seats, the seats facing out over the tracks with their backrests
      ...pair((s) => [P.box(0.3, 0.03, 2.9, { x: s * 0.8, y: 0.74, z: -0.1, ...B }), P.box(0.3, 0.03, 0.3, { x: s * 0.8, y: 0.66, z: 1.43, rx: 0.5, ...B })]).flat(),
      P.box(0.6, 0.32, 1.7, { y: 1.0, z: -0.55, ...B }), ...grille(0, 1.16, -0.55, 0.5, 1.4, 7),
      ...pair((s) => [P.box(0.4, 0.08, 1.5, { x: s * 0.75, y: 0.95, z: -0.55, color: CANVAS }), P.box(0.06, 0.26, 1.5, { x: s * 0.33, y: 1.22, z: -0.55, rz: s * 0.15, color: CANVAS }),
        ...[0.1, -1.2].map((z) => P.box(0.04, 0.2, 0.04, { x: s * 0.75, y: 0.82, z, color: STEEL }))]).flat(),
      // the tail: the muffler, the towing hook, the stowage
      P.cyl(0.08, 0.08, 0.8, { y: 0.6, z: -1.77, rz: X, color: STEEL }, 10), ...shackle(0, 0.45, -1.75, -1),
      ...tools(0.72, 0.75, 0.6, ['shovel']),
    ]), 0.9, 0.22),
    turret: merge([P.sphere(0.12, { ...B }, 12, 8), P.box(0.32, 0.3, 0.06, { z: -0.06, ...B })]),   // the bow DT's ball
    gun: merge([P.cyl(0.022, 0.022, 0.45, { z: 0.2, rx: X, color: STEEL }, 6), P.cyl(0.035, 0.035, 0.18, { z: 0.08, rx: X, color: STEEL }, 8)]),
  };
}), mats, { turretAt: [0.3, 1.16, 1.36], gunAt: [0, 0, 0.05], muzzle: 0.45, arc: 0.3, recoil: 0.02 });

// ================================================================ armoured cars

/** A body cross-section for a wheeled car, 6 points: the floor (b, wl), the waist where the upper plates flare out over the
 * wheels (yw, wu), the roof (top, wt). */
const carSt = (z, b, wl, yw, wu, top, wt) => [z, [[0, b], [wl, b], [wl, yw], [wu, yw + 0.04], [wt, top], [0, top]]];
/** A mudguard arching over a wheel at (x, z) of radius r: its crown and the sloped pieces fore and aft, a stay to the hull at xi. */
const mudguard = (x, z, r, w = 0.4, xi = null) => [
  P.box(w, 0.03, r * 1.1, { x, y: r * 2 + 0.1, z, ...B }),
  P.box(w, 0.03, r * 0.9, { x, y: r * 1.75 + 0.06, z: z + r * 0.92, rx: 0.65, ...B }),
  P.box(w, 0.03, r * 0.9, { x, y: r * 1.75 + 0.06, z: z - r * 0.92, rx: -0.65, ...B }),
  ...(xi !== null ? [P.box(Math.abs(x) - Math.abs(xi) + w / 2, 0.03, r * 0.7, { x: (x + xi) / 2 - Math.sign(x) * w / 4, y: r * 2 + 0.1, z, ...B })] : []),
];
/** A spare wheel hung on the hull side on its stub axle (BA-10/11: they also carried the belly over rough ground). */
const spareWheel = (x, y, z, r, xi) => [P.cyl(r, r, 0.22, { x, y, z, rz: X, color: RUBBER, surf: 'rubber' }, 16), P.cyl(r * 0.55, r * 0.55, 0.24, { x, y, z, rz: X, color: DARK }, 12),
  P.cyl(0.05, 0.05, Math.abs(x - xi), { x: (x + xi) / 2, y, z, rz: X, color: STEEL }, 8)];

/** The six-wheeled heavy armoured cars on a lorry chassis (BA-10 on the GAZ-AAA, BA-11 on the ZIS-6). */
function baHeavy({ len, r, hw, axles, b, wl, yw, wu, top, wt, bonnetZ, bonnetTop, bonnetW, turret, turretZ, gunLen, rearDT }) {
  const h = len / 2;
  return {
    wheels: wheeled(axles, hw, r),
    hull: grime(merge([
      // the body: the rear plate sloping in, the fighting compartment, the sloped cab front, the narrow armoured bonnet
      hullOf([carSt(-h, b + 0.1, wl - 0.04, yw, wu - 0.06, top - 0.18, wt - 0.06), carSt(-h + 0.16, b, wl, yw, wu, top, wt), carSt(bonnetZ - 0.55, b, wl, yw, wu, top, wt),
        carSt(bonnetZ - 0.05, b, wl, yw, wu - 0.02, bonnetTop + 0.04, wt), carSt(bonnetZ, b, bonnetW, yw, bonnetW + 0.01, bonnetTop, bonnetW - 0.05),
        carSt(h - 0.06, b, bonnetW - 0.04, yw - 0.05, bonnetW - 0.03, bonnetTop - 0.12, bonnetW - 0.12), carSt(h, b + 0.08, bonnetW - 0.06, yw - 0.1, bonnetW - 0.05, bonnetTop - 0.2, bonnetW - 0.16)]),
      // the radiator's armoured louvres in the nose plate, the bumper, the headlights on the wings, the tow hooks
      ...Array.from({ length: 5 }, (_, k) => P.box((bonnetW - 0.12) * 1.8, 0.035, 0.04, { y: b + 0.15 + k * 0.1, z: h + 0.005, rx: -0.4, color: DARK })),
      P.box(wu * 2 - 0.2, 0.16, 0.14, { y: b - 0.05, z: h + 0.05, color: STEEL }),
      ...pair((s) => [...headlight(s * (hw + 0.02), r * 2 + 0.25, axles[0] + 0.3, false), P.box(0.05, 0.14, 0.05, { x: s * (hw + 0.02), y: r * 2 + 0.16, z: axles[0] + 0.3, color: STEEL }),
        ...shackle(s * 0.45, b, h + 0.12)]).flat(),
      // the front wheels' arched mudguards; the spare wheels on stub axles behind them
      ...pair((s) => mudguard(s * hw, axles[0], r, 0.42, s * bonnetW)).flat(),
      ...pair((s) => spareWheel(s * (wl + 0.2), r + 0.05, axles[0] - r * 2 - 0.12, r * 0.95, s * wl)).flat(),
      // the cab front: the driver's visor flap, the hull MG's ball; the side doors with their vision slits; roof hatch
      P.box(0.42, 0.22, 0.05, { x: -0.3, y: (top + bonnetTop) / 2 + 0.02, z: bonnetZ - 0.3, rx: -0.7, color: DARK }),
      ...mgBall(0.32, (top + bonnetTop) / 2, bonnetZ - 0.28, 0, 0.1),
      ...pair((s) => [P.box(0.04, 0.6, 0.6, { x: s * (wu - 0.05), y: yw + 0.4, z: bonnetZ - 1.0, rz: s * 0.14, color: DARK }), P.box(0.05, 0.03, 0.2, { x: s * (wu - 0.03), y: yw + 0.55, z: bonnetZ - 1.0, rz: s * 0.14, color: GLASS })]).flat(),
      ...hatchSq(0, top, bonnetZ - 0.9, 0.5, 0.4),
      // the back: the rear door, the tail lights; the tools on the wings
      P.box(0.5, 0.6, 0.04, { x: 0.3, y: (b + top) / 2 + 0.05, z: -h + 0.06, rx: -0.15, color: DARK }),
      ...pair((s) => P.box(0.1, 0.08, 0.05, { x: s * (wl - 0.1), y: b + 0.2, z: -h + 0.01, color: 0x8a2a1a })).flat(),
      ...tools(wu - 0.25, top, -h + 0.9, ['shovel']),
    ]), 1.0, 0.3),
    turret: { geo: grime(merge([
      turret,
      ...hatch(0.0, 0.55, -0.2, 0.26), ...periscope(-0.28, 0.55, 0.25), P.cyl(0.06, 0.07, 0.16, { x: 0.28, y: 0.6, z: 0.15, color: STEEL }, 10),
      ...(rearDT ? [P.sphere(0.08, { y: 0.3, z: -1.0, color: DARK, ...C }, 10, 8), P.cyl(0.018, 0.018, 0.2, { y: 0.3, z: -1.1, rx: X, color: STEEL }, 6)] : []),
      ...pair((s) => P.cyl(0.05, 0.05, 0.04, { x: s * 0.6, y: 0.28, z: -0.1, rz: X - s * 0.2, color: DARK }, 10)).flat(),
      P.box(0.46, 0.32, 0.1, { y: 0.26, z: 0.62, ...B }),
    ]), 0.8, 0, 0.3), at: [0, top, turretZ] },
    gun: { geo: gun45(gunLen), at: [0, 0.27, 0.64], pitch: 0.03 },
    muzzle: [0, 0, gunLen + 0.5],
  };
}

// ---------------------------------------------------------------- BA-10M: GAZ-AAA 6×4, the conical turret with the 45 mm

export const buildRfBA10 = vehicle(() => baHeavy({ len: 4.65, r: 0.42, hw: 0.82, axles: [1.55, -0.55, -1.55], b: 0.72, wl: 0.58, yw: 1.0, wu: 0.98, top: 1.85, wt: 0.86,
  bonnetZ: 1.08, bonnetTop: 1.45, bonnetW: 0.5, turret: roundTurret(0.6, 0.55, 0.22, 0.25, 0.36, 0.05), turretZ: -0.55, gunLen: 0.95, rearDT: false }));

// ---------------------------------------------------------------- BA-11: the heavier ZIS-6 car, the T-26 style turret and its rear DT

export const buildRfBA11 = vehicle(() => baHeavy({ len: 5.3, r: 0.46, hw: 0.9, axles: [1.85, -0.6, -1.7], b: 0.8, wl: 0.64, yw: 1.1, wu: 1.12, top: 1.98, wt: 0.98,
  bonnetZ: 1.32, bonnetTop: 1.55, bonnetW: 0.56, turret: roundTurret(0.66, 0.56, 0.0, 0.42, 0.42, 0.1), turretZ: -0.5, gunLen: 1.05, rearDT: true }));

// ---------------------------------------------------------------- BA-64B: the little 4×4 of sloped plates, the open eight-sided turret

export const buildRfBA64 = vehicle(() => {
  const r = 0.38, hw = 0.72, axles = [1.0, -1.1];
  const s5 = (z, b, wl, yw, wu, top, wt) => [z, [[0, b], [wl, b], [wu, yw], [wt, top], [0, top]]];
  const n = 8, R = 0.47;
  return {
    wheels: wheeled(axles, hw, r),
    hull: grime(merge([
      // every face a sloped plate: the lower plates flaring out to the waist, the upper ones leaning in, the long sloped bonnet
      hullOf([s5(-1.84, 0.7, 0.36, 0.95, 0.66, 1.25, 0.4), s5(-1.55, 0.6, 0.4, 1.0, 0.78, 1.5, 0.5), s5(0.3, 0.6, 0.4, 1.0, 0.78, 1.5, 0.5),
        s5(0.92, 0.6, 0.4, 0.98, 0.74, 1.12, 0.42), s5(1.84, 0.64, 0.36, 0.8, 0.58, 0.9, 0.34)]),
      // the driver's visor in the sloped front, the radiator louvres in the bonnet, the armoured headlight boxes, tow hooks
      P.box(0.4, 0.14, 0.05, { x: -0.18, y: 1.32, z: 0.63, rx: -0.95, color: DARK }), P.box(0.24, 0.03, 0.03, { x: -0.18, y: 1.33, z: 0.66, rx: -0.95, color: GLASS }),
      ...Array.from({ length: 5 }, (_, k) => P.box(0.55, 0.025, 0.04, { y: 1.07 - k * 0.03, z: 1.15 + k * 0.13, rx: 0.25, color: DARK })),
      ...pair((s) => [P.box(0.16, 0.14, 0.18, { x: s * 0.5, y: 0.95, z: 1.75, ...B }), P.cyl(0.05, 0.05, 0.02, { x: s * 0.5, y: 0.95, z: 1.85, rx: X, color: 0xa8a898 }, 8),
        ...shackle(s * 0.3, 0.62, 1.86)]).flat(),
      // the mudguards over all four wheels, the vision blocks in the upper side plates, the door on the left
      ...pair((s) => axles.flatMap((z) => mudguard(s * hw, z, r, 0.36, s * 0.55))).flat(),
      ...pair((s) => [0.0, -1.0].map((z) => P.box(0.04, 0.05, 0.16, { x: s * 0.66, y: 1.22, z, rz: s * 0.5, color: GLASS }))).flat(),
      P.box(0.04, 0.42, 0.55, { x: -0.68, y: 1.2, z: -0.3, rz: -0.5, color: DARK }),
      // the back: the fuel filler, the tail light, a jerrycan bracket
      P.cyl(0.06, 0.06, 0.04, { x: 0.2, y: 1.42, z: -1.3, color: STEEL }, 10), P.box(0.1, 0.08, 0.04, { x: -0.3, y: 1.05, z: -1.79, color: 0x8a2a1a }),
      ...tools(0.32, 1.5, -1.0, ['shovel']),
    ]), 0.9, 0.3),
    turret: { geo: grime(merge([
      P.cyl(R + 0.02, R + 0.02, 0.04, { y: 0.02, color: DARK }, 16),
      ...Array.from({ length: n }, (_, k) => P.box(2 * R * Math.tan(Math.PI / n) + 0.02, 0.44, 0.035, { y: 0.21, z: R - 0.04, rx: -0.3, ...B }).rotateY(((k + 0.5) / n) * Math.PI * 2)),
      P.box(0.16, 0.1, 0.06, { y: 0.3, z: R - 0.02, rx: -0.3, color: DARK }),                                                   // the MG's embrasure
      P.cyl(0.03, 0.03, 0.25, { y: 0.12, z: 0.1, color: STEEL }, 6),
    ]), 0.8, 0, 0.3), at: [0, 1.5, -0.4] },
    gun: { geo: merge([P.box(0.08, 0.1, 0.45, { z: 0.0, color: STEEL }), P.cyl(0.11, 0.11, 0.06, { y: 0.09, z: 0.05, color: STEEL }, 12),   // the DT and its pan magazine
      P.cyl(0.022, 0.022, 0.55, { z: 0.45, rx: X, color: STEEL }, 6)]), at: [0, 0.3, 0.12], pitch: 0.04 },
    muzzle: [0, 0, 0.72],
  };
});

// ---------------------------------------------------------------- BA-20 (command): the GAZ-M1 4×2, the conical turret, the handrail aerial

export const buildRfBA20 = vehicle(() => {
  const r = 0.37, hw = 0.68, axles = [1.3, -1.2];
  const s6 = (z, b, wl, yw, wu, top, wt) => carSt(z, b, wl, yw, wu, top, wt);
  return {
    wheels: wheeled(axles, hw, r),
    hull: grime(merge([
      hullOf([s6(-2.15, 0.62, 0.5, 0.88, 0.6, 1.42, 0.5), s6(-1.9, 0.55, 0.52, 0.9, 0.72, 1.62, 0.62), s6(0.15, 0.55, 0.52, 0.9, 0.72, 1.62, 0.62),
        s6(0.58, 0.55, 0.52, 0.9, 0.7, 1.3, 0.6), s6(0.62, 0.55, 0.45, 0.9, 0.5, 1.28, 0.42), s6(2.15, 0.6, 0.4, 0.8, 0.44, 1.02, 0.34)]),
      ...Array.from({ length: 4 }, (_, k) => P.box(0.55, 0.03, 0.04, { y: 0.72 + k * 0.08, z: 2.16, color: DARK })),
      P.box(1.3, 0.12, 0.12, { y: 0.62, z: 2.2, color: STEEL }),
      ...pair((s) => [...mudguard(s * hw, axles[0], r, 0.36, s * 0.45), ...headlight(s * 0.55, 1.0, 1.9, false), P.box(0.05, 0.22, 0.05, { x: s * 0.55, y: 0.86, z: 1.88, color: STEEL }),
        P.box(0.32, 0.03, 1.9, { x: s * hw, y: 0.5, z: 0.1, ...B })]).flat(),                                                             // the running boards
      P.box(0.4, 0.18, 0.05, { x: -0.25, y: 1.48, z: 0.36, rx: -0.95, color: DARK }), P.box(0.26, 0.03, 0.03, { x: -0.25, y: 1.49, z: 0.39, rx: -0.95, color: GLASS }),
      ...pair((s) => P.box(0.04, 0.55, 0.6, { x: s * 0.68, y: 1.22, z: -0.2, rz: s * 0.15, color: DARK })).flat(),
      // the handrail aerial of the radio car: a rail round the roof on short posts
      ...pair((s) => [P.box(0.025, 0.025, 2.0, { x: s * 0.58, y: 1.84, z: -0.85, color: STEEL }), ...[0.12, -0.85, -1.82].map((z) => P.box(0.025, 0.22, 0.025, { x: s * 0.58, y: 1.73, z, color: STEEL }))]).flat(),
      P.box(1.16, 0.025, 0.025, { y: 1.84, z: 0.15, color: STEEL }), P.box(1.16, 0.025, 0.025, { y: 1.84, z: -1.85, color: STEEL }),
      // the spare wheel on the tail, the tail light
      P.cyl(r * 0.95, r * 0.95, 0.2, { y: 0.95, z: -2.15, rx: X - 0.3, color: RUBBER, surf: 'rubber' }, 16), P.cyl(r * 0.5, r * 0.5, 0.22, { y: 0.95, z: -2.15, rx: X - 0.3, color: DARK }, 12),
      P.box(0.1, 0.08, 0.05, { x: 0.4, y: 0.75, z: -2.17, color: 0x8a2a1a }),
    ]), 0.9, 0.3),
    turret: { geo: grime(merge([roundTurret(0.46, 0.45, 0.4), ...hatch(0, 0.45, -0.05, 0.2), P.box(0.24, 0.2, 0.1, { y: 0.2, z: 0.43, ...B })]), 0.8, 0, 0.3), at: [0, 1.62, -0.85] },
    gun: { geo: merge([P.sphere(0.07, { color: DARK }, 10, 8), P.cyl(0.02, 0.02, 0.55, { z: 0.3, rx: X, color: STEEL }, 6)]), at: [0, 0.22, 0.45], pitch: 0.03 },
    muzzle: [0, 0, 0.58],
  };
});

// ================================================================ ZIS-42: the ZIS-5 lorry on a tracked rear bogie

export const buildRfZIS42 = vehicle(() => {
  const t = truckUnit({ length: 6.0, width: 2.36, color: BODY, dark: DARK, camo: 1, bonnet: 'square', body: 'flat', r: 0.45, axles: [4.9] });
  const L = t.layout, tx = t.track;
  const run = running({ tx, wr: 0.2, wheels: [-0.85, -1.25, -1.95, -2.35], tw: 0.4, ww: 0.3, tyre: 0.2, drive: 'front', teeth: 10,
    front: { z: -0.35, y: 0.52, r: 0.3 }, rear: { z: -2.8, y: 0.42, r: 0.27 }, rollers: [{ z: -1.6, y: 0.66, r: 0.08 }], pitch: 0.14 });
  const roadWheels = run.gear.wheels.map((w) => run.wheel.clone().translate(w.x, w.y, w.z));
  const zb = L.bodyFront, zr = L.rear, mid = (zb + zr) / 2, len = zb - zr;
  return {
    wheels: wheeled([L.axles[0]], tx, 0.45),
    hull: grime(merge([...t.parts, ...run.parts, ...roadWheels,
      // the bogie frames hung from the rails, their springs and the cross shaft
      ...pair((s) => [P.box(0.12, 0.2, 2.2, { x: s * (tx - 0.25), y: 0.52, z: -1.6, color: STEEL }), ...[-1.05, -2.15].map((z) => P.box(0.1, 0.3, 0.14, { x: s * (tx - 0.12), y: 0.4, z, color: STEEL })),
        P.box(0.12, 0.35, 0.18, { x: s * 0.42, y: 0.65, z: -1.6, color: STEEL })]).flat(),
      P.box(tx * 2 - 0.4, 0.1, 0.1, { y: 0.52, z: -0.35, color: STEEL }),
      // the plank-sided cargo body, its drop sides' hinges and stakes, the bench across the front
      ...pair((s) => [P.box(0.05, 0.55, len, { x: s * (L.hw - 0.02), y: L.deck + 0.33, z: mid, ...B }),
        ...[0.2, 0.42].map((y) => P.box(0.06, 0.025, len, { x: s * (L.hw + 0.005), y: L.deck + y, z: mid, color: DARK })),
        ...[0.25, 0.5, 0.75].map((k) => P.box(0.07, 0.6, 0.06, { x: s * (L.hw + 0.01), y: L.deck + 0.32, z: zr + len * k, color: DARK }))]).flat(),
      P.box(L.hw * 2, 0.55, 0.05, { y: L.deck + 0.33, z: zr + 0.02, ...B }), P.box(L.hw * 2, 0.55, 0.05, { y: L.deck + 0.33, z: zb - 0.02, ...B }),
      P.box(L.hw * 2 - 0.2, 0.3, 0.35, { y: L.deck + 0.2, z: zb - 0.3, color: WOOD }),
      ...jerrycan(0.6, L.deck + 0.05, zr + 0.4), ...jerrycan(0.8, L.deck + 0.05, zr + 0.4),
    ]), 1.0, 0.3),
    muzzle: [0, 2, 0],
  };
});

// ================================================================ rockets: the Katyushas on the Studebaker

const stude = () => truckUnit({ length: 6.2, width: 2.24, color: BODY, dark: DARK, camo: 1, bonnet: 'square', body: 'none', r: 0.48, axles: [4.9, 1.75, 0.6] });
/** The armoured shutters let down over the cab's windscreen for firing, the launcher's subframe on the rails. */
const firingCab = (L) => [P.box(L.hw * 1.6, 0.42, 0.03, { y: L.cabTop - 0.33, z: L.cabFront + 0.03, rx: 0.12, ...B }),
  ...pair((s) => P.box(0.04, 0.3, 0.04, { x: s * L.hw * 0.75, y: L.cabTop - 0.12, z: L.cabFront + 0.01, color: STEEL })).flat(),
  P.box(1.5, 0.22, L.bodyFront - L.rear, { y: L.deck + 0.05, z: (L.bodyFront + L.rear) / 2, color: DARK }),
  ...pair((s) => P.box(0.12, 0.5, 0.12, { x: s * 0.9, y: L.deck - 0.15, z: L.rear + 0.15, color: STEEL })).flat(),            // the jacks let down at the back
  ...pair((s) => P.box(0.3, 0.04, 0.3, { x: s * 0.9, y: 0.03, z: L.rear + 0.15, color: STEEL })).flat()];

/** A strut in the turret's frame from (y0, z0) to a point (gy, gz) of the launcher pitched p about its pivot at (py, pz). */
const strut = (y0, z0, py, pz, p, gy, gz, w = 0.1) => {
  const y1 = py + gz * Math.sin(p) + gy * Math.cos(p), z1 = pz + gz * Math.cos(p) - gy * Math.sin(p);
  const l = Math.hypot(y1 - y0, z1 - z0);
  return pair((s) => P.box(w, w, l, { x: s * 0.55, y: (y0 + y1) / 2, z: (z0 + z1) / 2, rx: -Math.atan2(y1 - y0, z1 - z0), color: STEEL })).flat();
};

// ---------------------------------------------------------------- BM-13N: eight launch rails at firing elevation, sixteen M-13s on them

export const buildRfBM13 = vehicle(() => {
  const t = stude(), L = t.layout, p = 0.55, len = 5.0;
  const rocket = (x, y, z) => [P.cyl(0.066, 0.066, 1.1, { x, y, z, rx: X, color: 0x4a4c40 }, 10), P.cone(0.066, 0.3, { x, y, z: z + 0.7, rx: X, color: 0x4a4c40 }, 10),
    P.box(0.3, 0.015, 0.2, { x, y, z: z - 0.48, color: STEEL }), P.box(0.015, 0.3, 0.2, { x, y, z: z - 0.48, color: STEEL })];
  return {
    wheels: wheeled(L.axles, t.track, 0.48),
    hull: grime(merge([...t.parts, ...firingCab(L)]), 1.0, 0.4),
    turret: { geo: grime(merge([
      P.box(1.7, 0.16, 1.4, { y: 0.08, color: DARK }),
      ...pair((s) => P.box(0.12, 0.62, 0.5, { x: s * 0.82, y: 0.45, z: -0.35, color: STEEL })).flat(),                     // the trunnion brackets
      ...strut(0.15, 0.55, 0.62, -0.45, p, -0.2, 1.9, 0.09),                                                              // the elevating struts
    ]), 0.8, 0, 0.3), at: [0, L.deck + 0.16, L.rear + 0.9] },
    gun: { geo: merge([
      // the rail pack: eight I-section rails, the side girders and the cross members of its truss
      ...Array.from({ length: 8 }, (_, k) => { const x = (k - 3.5) * 0.21; return [P.box(0.03, 0.13, len, { x, z: len / 2, color: STEEL }),
        P.box(0.1, 0.02, len, { x, y: 0.065, z: len / 2, color: STEEL }), P.box(0.1, 0.02, len, { x, y: -0.065, z: len / 2, color: STEEL })]; }).flat(),
      ...pair((s) => P.box(0.08, 0.3, len, { x: s * 0.86, y: -0.15, z: len / 2, ...B })).flat(),
      ...[0.15, 1.7, 3.3, 4.85].map((z) => P.box(1.8, 0.07, 0.07, { y: -0.12, z, color: STEEL })),
      ...[0.9, 2.5, 4.05].map((z) => P.box(1.8, 0.05, 0.05, { y: -0.27, z, color: STEEL })),
      // the sixteen 132 mm rockets: one riding on top of each rail, one hanging under it
      ...Array.from({ length: 8 }, (_, k) => { const x = (k - 3.5) * 0.21; return [...rocket(x, 0.142, 1.0), ...rocket(x, -0.142, 1.0)]; }).flat(),
    ]).rotateX(-(p)), at: [0, 0.62, -0.45], pitch: 0 },
    muzzle: [0, Math.sin(p) * len, Math.cos(p) * len],   // (the elevation is built in: the export shows the rest pose)
    recoil: 0.0,
  };
});

// ---------------------------------------------------------------- BM-31-12: twelve frame cells of 300 mm M-31s, no cargo body

export const buildRfBM31 = vehicle(() => {
  const t = stude(), L = t.layout, p = 0.5, len = 2.6, c = 0.34;
  const cell = (x, y) => [
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => P.box(0.03, 0.03, len, { x: x + (a * c) / 2, y: y + (b * c) / 2, z: len / 2, color: STEEL })),   // its four rails
    ...[0.1, len / 2, len - 0.1].flatMap((z) => [P.box(c, 0.03, 0.03, { x, y: y + c / 2, z, color: STEEL }), P.box(c, 0.03, 0.03, { x, y: y - c / 2, z, color: STEEL }),
      P.box(0.03, c, 0.03, { x: x + c / 2, y, z, color: STEEL }), P.box(0.03, c, 0.03, { x: x - c / 2, y, z, color: STEEL })]),
    // the rocket inside: its slim motor and the fat 300 mm warhead at the front of the cell
    P.cyl(0.065, 0.065, 1.2, { x, y, z: 0.85, rx: X, color: 0x4a4c40 }, 10), P.box(c - 0.02, 0.02, 0.15, { x, y, z: 0.3, color: STEEL }), P.box(0.02, c - 0.02, 0.15, { x, y, z: 0.3, color: STEEL }),
    P.sphere(0.15, { x, y, z: len - 0.45, sz: 1.6, color: 0x4a4c40 }, 12, 8), P.cone(0.1, 0.22, { x, y, z: len - 0.12, rx: X, color: 0x4a4c40 }, 10),
  ];
  return {
    wheels: wheeled(L.axles, t.track, 0.48),
    hull: grime(merge([...t.parts, ...firingCab(L)]), 1.0, 0.4),
    turret: { geo: grime(merge([
      P.box(1.7, 0.16, 1.4, { y: 0.08, color: DARK }),
      ...pair((s) => P.box(0.12, 0.6, 0.5, { x: s * 1.12, y: 0.44, z: -0.4, color: STEEL })).flat(),
      ...strut(0.15, 0.55, 0.6, -0.5, p, -0.42, 1.6, 0.09),
    ]), 0.8, 0, 0.3), at: [0, L.deck + 0.16, L.rear + 0.9] },
    gun: { geo: merge([
      // the twelve cells in two tiers of six, the frame round them
      ...Array.from({ length: 12 }, (_, k) => cell(((k % 6) - 2.5) * c, (Math.floor(k / 6) - 0.5) * c)).flat(),
      ...pair((s) => P.box(0.06, c * 2 + 0.06, len, { x: s * (c * 3 + 0.03), z: len / 2, ...B })).flat(),
      ...[0.1, len - 0.1].map((z) => P.box(c * 6 + 0.1, 0.06, 0.06, { y: -c - 0.03, z, color: STEEL })),
    ]).rotateX(-(p)), at: [0, 0.6, -0.5], pitch: 0 },
    muzzle: [0, Math.sin(p) * len, Math.cos(p) * len],   // (the elevation is built in: the export shows the rest pose)
    recoil: 0.0,
  };
});

// ================================================================ B-4 203 mm: the howitzer on its tracked carriage (no hull)

export const buildRfB4 = vehicle(() => {
  const tx = 0.98;
  const run = running({ tx, wr: 0.18, wheels: [0.75, 0.25, -0.25, -0.75], tw: 0.46, ww: 0.3, tyre: 0.2, drive: 'none',
    front: { z: 1.3, y: 0.45, r: 0.36 }, rear: { z: -1.3, y: 0.45, r: 0.36 }, rollers: [{ z: 0, y: 0.78, r: 0.08 }], pitch: 0.2 });
  const p = 0.42, trailY = 0.85, trailZ = -1.0, end = -5.6, tl = Math.hypot(trailY - 0.25, end - trailZ);
  return {
    wheels: { geo: run.wheel, list: run.gear.wheels, r: run.gear.wheelR },
    hull: grime(merge([
      ...run.parts,
      // the lower carriage: the box frame between the tracks, the axle beams to them, the turntable
      P.box(1.5, 0.4, 2.3, { y: 0.78, color: DARK }), ...[1.3, -1.3, 0].map((z) => P.box(tx * 2 - 0.3, 0.16, 0.2, { y: 0.45 + (z ? 0 : 0.3), z, color: STEEL })),
      ...pair((s) => P.box(0.14, 0.3, 2.6, { x: s * (tx - 0.3), y: 0.6, color: STEEL })).flat(),
      P.cyl(0.75, 0.8, 0.12, { y: 1.02, color: STEEL }, 20),
      // the long box trail down to its spade, the handspike sockets, the trail's lifting gear
      P.box(0.55, 0.42, tl, { y: (trailY + 0.25) / 2, z: (trailZ + end) / 2, rx: -Math.atan2(trailY - 0.25, trailZ - end), ...B }),
      P.box(1.0, 0.75, 0.08, { y: 0.15, z: end - 0.05, rx: 0.25, ...B }), ...pair((s) => P.box(0.06, 0.5, 0.6, { x: s * 0.45, y: 0.3, z: end + 0.25, rx: 0.4, ...B })).flat(),
      ...pair((s) => P.cyl(0.04, 0.04, 0.4, { x: s * 0.35, y: 0.45, z: end + 0.8, rz: X, color: STEEL }, 6)).flat(),
      P.box(0.25, 0.3, 0.3, { y: 0.6, z: end + 1.6, color: STEEL }),
    ]), 1.0, 0.2),
    turret: { geo: grime(merge([
      // the upper carriage: the turntable, the two tall cheeks carrying the trunnions, the elevating arc, the layers' platforms
      P.cyl(0.72, 0.72, 0.1, { y: 0.05, color: DARK }, 20),
      ...pair((s) => stationHull([[0.7, [[0, 0.05], [0.07, 0.05], [0.07, 0.4], [0, 0.4]]], [0.2, [[0, 0.05], [0.07, 0.05], [0.07, 1.0], [0, 1.0]]],
        [-0.5, [[0, 0.05], [0.07, 0.05], [0.07, 1.0], [0, 1.0]]], [-0.9, [[0, 0.05], [0.07, 0.05], [0.07, 0.35], [0, 0.35]]]], B).translate(s * 0.5, 0, 0)).flat(),
      P.cyl(0.65, 0.65, 0.06, { x: 0.6, y: 0.85, z: -0.1, rz: X, color: STEEL }, 16, ), P.cyl(0.09, 0.09, 0.2, { x: 0.68, y: 0.55, z: 0.25, rz: X, color: STEEL }, 10),
      ...pair((s) => P.box(0.5, 0.05, 0.6, { x: s * 0.8, y: 0.35, z: -0.4, color: STEEL })).flat(),
      P.cyl(0.12, 0.12, 0.08, { x: -0.62, y: 0.6, z: 0.0, rz: X, color: STEEL }, 12),
    ]), 0.8, 0, 0.3), at: [0, 1.08, 0.0] },
    gun: { geo: merge([
      // the cradle and the recoil gear above and below the barrel, the big breech, the 203 mm barrel (L/25)
      P.box(0.75, 0.5, 2.0, { z: 0.0, ...B }), P.cyl(0.13, 0.13, 2.2, { y: 0.34, z: 0.35, rx: X, ...B }, 12), P.cyl(0.12, 0.12, 1.9, { y: -0.32, z: 0.25, rx: X, ...B }, 12),
      P.box(0.48, 0.48, 0.5, { z: -1.2, color: STEEL }), P.box(0.1, 0.1, 0.4, { x: 0.3, z: -1.25, color: STEEL }),
      tube(0.9, 3.9, 0.17, 0.135), P.cyl(0.15, 0.15, 0.14, { z: 4.75, rx: X, color: STEEL }, 14),
    ]).rotateX(-(p)), at: [0, 0.9, 0.1], pitch: 0 },
    muzzle: [0, Math.sin(p) * 4.85, Math.cos(p) * 4.85],   // (the elevation is built in: the export shows the rest pose)
    recoil: 0.4,
  };
});
