// State of War: 1942's own tanks at full detail, each from its real dimensions and shapes (z forward, y up,
// the ground at y = 0): hull and turret as faceted plates or castings, tracks laid as a belt round the real wheel
// layout, and the fittings that make each one read as itself.
import { P, merge, pair, grime } from '../units/geometry.js';
import { stationHull, castTurret, plateTurret, roadWheelGeometry } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { vehicle, wheeled } from './support.js';
import {
  STEEL, DARK, GLASS, WOOD, C, trackBelt, sprocket, hatch, hatchSq, periscope, headlight, shackle, tools,
  spareLinks, grille, exhaust, heavyMG, mgBall, rail, roll, aerial, jerrycan, eyes,
} from './sow42Detail.js';

const BODY = 0x6a6a4a;
const cache = {};
const once = (key, make) => (cache[key] ??= make());
/** A hull or superstructure from stations [z, [[x, y], …]] (the +x half, bottom centre to top centre). */
const hullOf = (stations) => stationHull(stations, { color: BODY, ...C });
/** A cast turret as the real ones are: near-upright sides, a flat roof, only the top edge rounded off (not a
 * dome). sections: [[z, halfWidth, height], …] front to back. */
const castBox = (sections) => stationHull(sections.map(([z, w, h]) => [z, [[0, 0], [w, 0], [w * 0.985, h * 0.6], [w * 0.95, h * 0.84], [w * 0.88, h * 0.96], [w * 0.8, h], [0, h]]]), { color: BODY, ...C });

// ---------------------------------------------------------------- M4A3 Sherman (75 mm, welded 47° hull, VVSS)

export const buildSowSherman = (mats) => rig(once('sherman', () => {
  const tx = 1.055, wr = 0.254, wy = wr + 0.05;
  const bogies = [1.45, 0, -1.45];
  const wheels = bogies.flatMap((c) => [c + 0.3, c - 0.3]);
  const belt = [{ z: -2.45, y: 0.5, r: 0.27 }, ...wheels.slice().reverse().map((z) => ({ z, y: wy, r: wr + 0.03 })), { z: 2.42, y: 0.86, r: 0.34 },
    ...bogies.map((c) => ({ z: c - 0.12, y: 0.92, r: 0.13 }))];
  const gear = { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr };
  const roof = 1.92;
  const upper = (z, top) => [z, [[0, 1.1], [1.31, 1.1], [1.31, top - 0.05], [1.26, top], [0, top]]];
  const lower = (z, t, b, w = 0.82) => [z, [[0, b], [w, b], [w, t], [0, t]]];
  return {
    gear, wheel: roadWheelGeometry(wr, 0.36, DARK),
    hull: grime(merge([
      ...pair((s) => trackBelt(s * tx, belt, { width: 0.42 })).flat(),
      ...pair((s) => [...sprocket(s * tx, 0.86, 2.42, 0.34, 0.36, 13), ...sprocket(s * tx, 0.5, -2.45, 0.27, 0.36)]).flat(),
      // the VVSS bogies: the bracket with its two volute springs, the trailing return roller on top
      ...pair((s) => bogies.flatMap((c) => [
        P.box(0.3, 0.3, 0.5, { x: s * (tx - 0.05), y: 0.72, z: c, color: DARK }),
        ...[-0.12, 0.12].map((d) => P.cyl(0.07, 0.08, 0.26, { x: s * tx, y: 0.6, z: c + d, color: STEEL }, 8)),
        P.box(0.08, 0.06, 0.62, { x: s * (tx + 0.17), y: 0.42, z: c, color: STEEL }),                       // the wheel arms
        P.cyl(0.11, 0.11, 0.22, { x: s * tx, y: 0.92, z: c - 0.12, rz: Math.PI / 2, color: DARK }, 12),
        P.box(0.1, 0.08, 0.3, { x: s * tx, y: 0.88, z: c - 0.05, color: STEEL }),
      ])).flat(),
      // the lower hull between the tracks, the rounded cast transmission cover on the nose
      hullOf([lower(-2.85, 1.1, 0.48), lower(2.2, 1.1, 0.42), lower(2.45, 0.98, 0.4, 0.78), lower(2.6, 0.78, 0.44, 0.74), lower(2.64, 0.6, 0.5, 0.7)]),
      ...[-0.55, 0, 0.55].map((x) => P.box(0.05, 0.04, 0.5, { x, y: 0.97, z: 2.42, rx: -0.75, color: STEEL })), // the cover's bolted seams
      // the upper hull: sponsons over the tracks, the 47° glacis, the sloped rear plate
      hullOf([upper(-2.93, 1.62), upper(-2.78, roof), upper(1.12, roof), upper(2.2, 1.12)]),
      // the hatches over the driver and the bow gunner, their periscopes; the bow MG; the lights and their guards
      ...pair((s) => [...hatchSq(s * 0.5, roof, 0.92, 0.55, 0.42), ...periscope(s * 0.5, roof + 0.05, 1.04)]).flat(),
      ...mgBall(0.5, 1.6, 1.55, 0.82),
      ...pair((s) => headlight(s * 0.95, 1.62, 1.6)).flat(),
      P.cyl(0.06, 0.06, 0.12, { x: -0.65, y: 1.78, z: 1.38, rx: Math.PI / 2, color: STEEL }, 10),            // the siren
      ...pair((s) => shackle(s * 0.55, 0.55, 2.66)).flat(),
      ...spareLinks(0, 1.5, 1.72, 4, 0.42, 0.64),                                                              // spare track blocks on the glacis
      // the fenders and sand shields front and back
      ...pair((s) => [P.box(0.46, 0.03, 0.55, { x: s * tx, y: 1.12, z: 2.45, color: BODY, ...C }), P.box(0.46, 0.03, 0.35, { x: s * tx, y: 1.0, z: 2.78, rx: 0.5, color: BODY, ...C }),
        P.box(0.46, 0.03, 0.4, { x: s * tx, y: 1.12, z: -2.85, color: BODY, ...C })]).flat(),
      // the engine deck: the grille doors, the fuel caps, the tools, a bedroll; the rear plate's exhaust deflector
      ...grille(0, roof, -1.95, 1.4, 0.8, 7),
      ...pair((s) => P.cyl(0.08, 0.08, 0.04, { x: s * 1.0, y: roof + 0.02, z: -0.95, color: STEEL }, 10)).flat(),
      ...tools(-1.05, roof, -1.5, ['shovel', 'axe', 'pick']),
      ...roll(0, roof, -2.6, 1.3),
      P.box(2.0, 0.55, 0.06, { y: 0.95, z: -2.98, rx: -0.35, color: BODY, ...C }),
      ...pair((s) => [P.box(0.12, 0.1, 0.06, { x: s * 1.1, y: 1.5, z: -2.93, color: 0x8a2a1a }), ...shackle(s * 0.6, 0.62, -2.95, -1)]).flat(),
      P.box(0.12, 0.25, 0.12, { y: 0.62, z: -2.95, color: STEEL }),                                             // the tow pintle
      ...pair((s) => rail(s * 1.15, roof, -0.6, 0.6, 'z')).flat(),
    ]), 1.3, 0.3),
    turret: grime(merge([
      castBox([[1.0, 0.5, 0.56], [0.88, 0.72, 0.72], [0.6, 0.9, 0.8], [0.1, 0.95, 0.82], [-0.6, 0.9, 0.8], [-1.0, 0.72, 0.72], [-1.2, 0.45, 0.6]]),
      // the commander's split hatch, the loader's oval hatch, their periscopes, the vent dome
      ...hatchSq(0.4, 0.81, -0.35, 0.5, 0.55), ...hatch(-0.4, 0.81, -0.2, 0.25),
      ...periscope(0.4, 0.82, 0.05), ...periscope(-0.4, 0.82, 0.18), ...periscope(0.15, 0.82, 0.35),
      P.sphere(0.13, { x: 0.15, y: 0.8, z: -0.7, sy: 0.6, color: DARK }, 10, 6),
      // the .50 cal on its pintle behind the hatch, the pistol port, the lifting eyes, the aerial on the bustle
      P.cyl(0.03, 0.03, 0.4, { x: 0.15, y: 1.0, z: -0.55, color: STEEL }, 6), ...heavyMG(0.15, 1.22, -0.45),
      P.cyl(0.09, 0.09, 0.06, { x: -0.9, y: 0.45, z: -0.25, rz: Math.PI / 2, color: DARK }, 10),
      ...eyes([[0.55, 0.45], [-0.55, 0.45], [0.3, -0.85], [-0.3, -0.85]], 0.78),
      ...aerial(-0.35, 0.62, -0.95),
      // the rotor shield's fixed cheeks round the gun opening
      ...pair((s) => P.box(0.18, 0.55, 0.25, { x: s * 0.52, y: 0.38, z: 0.92, color: BODY, ...C })).flat(),
    ]), 0.9, 0, 0.3),
    gun: merge([
      P.box(0.88, 0.5, 0.2, { z: 0.08, color: BODY, ...C }),                                                     // the M34A1 rotor shield
      P.box(0.6, 0.36, 0.14, { z: 0.24, color: BODY, ...C }),
      P.cyl(0.1, 0.1, 0.45, { z: 0.5, rx: Math.PI / 2, color: BODY, ...C }, 12),                                // the gun's sleeve
      P.cyl(0.045, 0.055, 2.8, { z: 1.9, rx: Math.PI / 2, color: BODY, ...C }, 12),                             // the 75 mm M3
      P.cyl(0.058, 0.058, 0.1, { z: 3.28, rx: Math.PI / 2, color: STEEL }, 12),
      P.cyl(0.025, 0.025, 0.2, { x: 0.25, y: 0.02, z: 0.4, rx: Math.PI / 2, color: STEEL }, 6),                // the coaxial MG
      P.box(0.08, 0.08, 0.05, { x: -0.22, y: 0.08, z: 0.34, color: GLASS }),                                     // the telescope's port
    ]),
  };
}), mats, { turretAt: [0, 1.92, -0.1], gunAt: [0, 0.4, 0.95], muzzle: 3.35 });

// ---------------------------------------------------------------- T-34/76 (1943): the hexagonal 'nut' turret, the cupola

export const buildSowT34_43 = (mats) => rig(once('t34_43', () => {
  const tx = 1.225, wr = 0.415, wy = wr + 0.05;
  const wheels = [1.85, 0.95, 0.05, -0.85, -1.75];
  const belt = [{ z: -2.42, y: 0.62, r: 0.36 }, ...wheels.slice().reverse().map((z) => ({ z, y: wy, r: wr + 0.03 })), { z: 2.55, y: 0.6, r: 0.33 },
    ...wheels.map((z) => ({ z, y: wy, r: wr + 0.03 }))];
  const gear = { wheels: pair((s) => wheels.map((z) => ({ x: s * tx, y: wy, z }))).flat(), wheelR: wr };
  const roof = 1.55, fl = 0.98;
  const up = (z, top, fw = 1.5, rw = 1.12, floor = fl) => [z, [[0, floor], [fw, floor], [rw, top], [0, top]]];
  return {
    gear, wheel: (() => { const g = roadWheelGeometry(wr, 0.48, DARK, 0, 0.1); return g; })(),
    hull: grime(merge([
      ...pair((s) => trackBelt(s * tx, belt, { width: 0.5, pitch: 0.17 })).flat(),
      ...pair((s) => [...sprocket(s * tx, 0.62, -2.42, 0.36, 0.46, 6), ...sprocket(s * tx, 0.6, 2.55, 0.33, 0.44)]).flat(),
      ...pair((s) => wheels.map((z) => P.box(0.08, 0.5, 0.12, { x: s * 0.97, y: 0.82, z: z - 0.05, rx: 0.4, color: STEEL }))).flat(), // the Christie spring housings' arms
      // the lower hull between the tracks with its sloped lower nose plate
      hullOf([[-2.75, [[0, 0.42], [0.92, 0.42], [0.92, 1.0], [0, 1.0]]], [2.62, [[0, 0.42], [0.92, 0.42], [0.92, 1.0], [0, 1.0]]], [2.97, [[0, 0.8], [0.92, 0.8], [0.92, 0.82], [0, 0.82]]]]),
      // the upper hull: sloped sides out over the tracks, the 60° glacis, the sloped rear plate
      hullOf([up(-2.97, 0.98, 1.5, 1.45, 0.94), up(-2.35, roof), up(1.62, roof), up(2.98, 0.82, 0.96, 0.92, 0.78)]),
      // the driver's hatch with its two periscopes on the glacis, the bow DT ball, the headlight
      P.box(0.5, 0.08, 0.42, { x: -0.3, y: 1.27, z: 2.18, rx: 0.49, color: DARK }),
      ...pair((s) => P.box(0.1, 0.06, 0.06, { x: -0.3 + s * 0.12, y: 1.33, z: 2.06, rx: 0.49, color: GLASS })).flat(),
      ...mgBall(0.48, 1.18, 2.38, 1.05, 0.12), P.box(0.3, 0.2, 0.08, { x: 0.48, y: 1.19, z: 2.3, rx: 0.49, color: DARK, ...C }),
      ...headlight(-0.75, 1.1, 2.62, false),
      ...pair((s) => shackle(s * 0.62, 0.66, 2.96)).flat(),
      ...spareLinks(0.0, 1.0, 2.68, 3, 0.5, 0.49, 0.18),
      // the fenders front and back, a toolbox and spare links on them; the tow cables along the sides
      ...pair((s) => [P.box(0.55, 0.03, 0.55, { x: s * tx, y: fl, z: 2.78, color: BODY, ...C }), P.box(0.55, 0.03, 0.3, { x: s * tx, y: 0.88, z: 3.08, rx: 0.5, color: BODY, ...C })]).flat(),
      P.box(0.3, 0.25, 0.6, { x: 1.3, y: 1.1, z: 1.85, color: BODY, ...C }), P.box(0.3, 0.25, 0.6, { x: -1.3, y: 1.1, z: 1.85, color: BODY, ...C }),
      ...pair((s) => P.cyl(0.025, 0.025, 3.2, { x: s * 1.32, y: 1.25, z: -0.2, rx: Math.PI / 2, color: STEEL }, 5)).flat(),
      // the engine deck: the big engine hatch, the louvred air intakes either side, the filler caps
      P.box(0.9, 0.05, 1.1, { y: roof + 0.025, z: -1.5, color: DARK }),
      ...pair((s) => grille(s * 0.78, roof, -1.45, 0.42, 1.0, 6)).flat(),
      ...pair((s) => P.cyl(0.07, 0.07, 0.04, { x: s * 0.6, y: roof + 0.02, z: -0.75, color: STEEL }, 10)).flat(),
      // the rear: the round transmission hatch, the two exhausts, the fuel drums in their brackets
      P.cyl(0.36, 0.36, 0.05, { y: 1.27, z: -2.66, rx: -0.74, color: DARK }, 16),
      ...pair((s) => P.cyl(0.075, 0.075, 0.22, { x: s * 0.65, y: 1.08, z: -2.95, rx: -0.74, color: STEEL }, 10)).flat(),
      ...pair((s) => [-1.25, -2.15].map((z) => P.cyl(0.19, 0.19, 0.62, { x: s * 1.33, y: 1.35, z, rx: Math.PI / 2, color: DARK }, 12))).flat(),
      ...pair((s) => [-1.25, -2.15].map((z) => P.box(0.06, 0.08, 0.5, { x: s * 1.32, y: 1.15, z, color: STEEL }))).flat(),
    ]), 1.2, 0.3),
    turret: grime(merge([
      // the hexagonal cast turret: a narrow front, the widest at the trunnions, angled rear faces; sides sloped
      stationHull([
        [1.0, [[0, 0], [0.55, 0], [0.48, 0.52], [0, 0.6]]],
        [0.55, [[0, 0], [0.95, 0], [0.72, 0.72], [0, 0.76]]],
        [-0.35, [[0, 0], [1.0, 0], [0.76, 0.74], [0, 0.76]]],
        [-1.05, [[0, 0], [0.6, 0], [0.48, 0.66], [0, 0.68]]],
      ], { color: BODY, ...C }),
      // the commander's cupola with its vision slits (left), the loader's round hatch (right), the periscope, the vent
      P.cyl(0.3, 0.32, 0.22, { x: -0.38, y: 0.86, z: -0.35, color: BODY, ...C }, 12),
      ...Array.from({ length: 5 }, (_, k) => P.box(0.12, 0.03, 0.02, { x: -0.38 + Math.sin(k * 1.26) * 0.3, y: 0.9, z: -0.35 + Math.cos(k * 1.26) * 0.3, ry: k * 1.26, color: GLASS })),
      ...hatch(-0.38, 0.97, -0.35, 0.24), ...hatch(0.38, 0.76, -0.3, 0.27),
      ...periscope(0.35, 0.76, 0.2), P.sphere(0.12, { x: 0.0, y: 0.76, z: -0.75, sy: 0.6, color: DARK }, 10, 6),
      // the hand rails round the sides, the pistol ports' plugs, the lifting hooks
      ...pair((s) => [P.box(0.025, 0.025, 0.9, { x: s * 0.93, y: 0.4, z: -0.35, color: STEEL }), ...[-0.42, 0.42].map((d) => P.box(0.1, 0.025, 0.025, { x: s * 0.89, y: 0.4, z: -0.35 + d, color: STEEL }))]).flat(),
      ...pair((s) => P.cyl(0.07, 0.07, 0.05, { x: s * 0.88, y: 0.35, z: 0.15, rz: Math.PI / 2 - s * 0.3, color: DARK }, 10)).flat(),
      ...eyes([[0.55, 0.45], [-0.55, 0.45]], 0.68),
      // the cast mantlet's fixed housing
      P.box(0.9, 0.42, 0.25, { y: 0.32, z: 0.98, color: BODY, ...C }),
    ]), 0.9, 0, 0.3),
    gun: merge([
      P.cyl(0.24, 0.24, 0.62, { y: 0, z: 0.12, rz: Math.PI / 2, color: BODY, ...C }, 14),                       // the rounded mantlet
      P.box(0.55, 0.36, 0.3, { z: 0.28, color: BODY, ...C }),
      P.cyl(0.09, 0.11, 0.55, { z: 0.65, rx: Math.PI / 2, color: BODY, ...C }, 12),                           // the armoured sleeve
      P.cyl(0.04, 0.048, 2.6, { z: 2.2, rx: Math.PI / 2, color: BODY, ...C }, 12),                            // the 76 mm F-34
      P.cyl(0.05, 0.05, 0.08, { z: 3.48, rx: Math.PI / 2, color: STEEL }, 12),
      P.cyl(0.02, 0.02, 0.2, { x: 0.22, z: 0.48, rx: Math.PI / 2, color: STEEL }, 6),                          // the coaxial DT
    ]),
  };
}), mats, { turretAt: [0, 1.55, 0.55], gunAt: [0, 0.34, 0.95], muzzle: 3.5 });

// ---------------------------------------------------------------- Churchill IV: the tracks round the panniers

export const buildSowChurchill = (mats) => rig(once('churchill', () => {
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
      // the panniers inside the track loop: the suspension behind them, the escape doors, the air louvres
      ...pair((s) => [
        P.box(0.5, 1.01, 6.0, { x: s * 1.3, y: 1.055, z: -0.05, color: BODY, ...C }),
        P.box(0.04, 0.6, 0.75, { x: s * 1.56, y: 1.0, z: 0.1, color: DARK }),                                    // the escape door
        P.cyl(0.05, 0.05, 0.05, { x: s * 1.58, y: 1.0, z: 0.35, rz: Math.PI / 2, color: STEEL }, 8),
        ...Array.from({ length: 6 }, (_, k) => P.box(0.06, 0.04, 0.5, { x: s * 1.57, y: 0.72 + k * 0.1, z: -2.15, color: DARK })), // the louvres
        P.box(0.08, 0.7, 0.6, { x: s * 1.55, y: 1.0, z: -2.15, color: BODY, ...C }),
      ]).flat(),
      ...pair((s) => wheels.map((z) => P.box(0.06, 0.18, 0.4, { x: s * (tx - 0.16), y: 0.4, z, color: STEEL }))).flat(), // the bogie springs' brackets
      // the hull between: a tall box with the upright nose plate, the flat roof, the upright rear
      hullOf([[-3.15, [[0, 0.45], [1.05, 0.45], [1.05, 1.82], [1.0, 1.86], [0, 1.86]]], [2.75, [[0, 0.45], [1.05, 0.45], [1.05, roof - 0.04], [1.0, roof], [0, roof]]],
        [3.05, [[0, 0.5], [1.05, 0.5], [1.05, 1.6], [1.0, 1.62], [0, 1.62]]]]),
      // the mudguards over the top runs, their front and rear horns
      ...pair((s) => [P.box(0.56, 0.04, 6.3, { x: s * 1.3, y: 1.66, z: -0.05, color: BODY, ...C }), P.box(0.5, 0.04, 0.55, { x: s * 1.33, y: 1.58, z: 3.4, rx: 0.5, color: BODY, ...C })]).flat(),
      // the nose: the driver's visor (right), the hull BESA (left), the lights, the tow hooks
      P.box(0.5, 0.16, 0.06, { x: 0.45, y: 1.38, z: 3.06, color: DARK }), P.box(0.3, 0.05, 0.03, { x: 0.45, y: 1.38, z: 3.09, color: GLASS }),
      ...mgBall(-0.45, 1.3, 3.08, 0, 0.12),
      ...pair((s) => headlight(s * 0.8, 1.68, 2.98)).flat(),
      ...pair((s) => shackle(s * 0.6, 0.6, 3.08)).flat(),
      ...spareLinks(0, 1.1, 3.08, 4, 0.36, 1.5, 0.2),
      // the roof: the driver's and gunner's hatches, the engine deck's covers, louvres and the exhausts
      ...pair((s) => [...hatchSq(s * 0.45, roof, 2.2, 0.5, 0.45), ...periscope(s * 0.45, roof + 0.05, 2.55)]).flat(),
      ...grille(0, roof, -2.3, 1.5, 1.1, 8),
      P.box(1.9, 0.05, 0.8, { y: roof + 0.025, z: -1.2, color: DARK }),
      ...pair((s) => exhaust(s * 0.7, 1.55, -3.15, 0.35, 0.08)).flat(),
      ...tools(-0.9, roof + 0.05, -1.2, ['shovel', 'pick']),
      ...pair((s) => P.box(0.4, 0.3, 0.3, { x: s * 0.7, y: 1.2, z: -3.25, color: BODY, ...C })).flat(),            // stowage bins on the rear plate
    ]), 1.3, 0.3),
    turret: grime(merge([
      castBox([[0.85, 0.5, 0.56], [0.72, 0.72, 0.66], [0.45, 0.82, 0.7], [-0.3, 0.84, 0.72], [-0.8, 0.8, 0.7], [-1.0, 0.62, 0.64]]),
      ...hatch(-0.35, 0.71, -0.3, 0.28), ...hatchSq(0.35, 0.71, -0.35, 0.45, 0.55),
      ...periscope(-0.35, 0.71, 0.05), ...periscope(0.35, 0.71, 0.1),
      P.cyl(0.07, 0.07, 0.25, { x: 0.6, y: 0.62, z: 0.25, rx: 0.8, color: STEEL }, 8),                       // the smoke bomb thrower
      P.box(0.2, 0.08, 0.2, { x: 0.0, y: 0.74, z: -0.65, color: DARK }),                                       // the vent's armoured cover
      ...eyes([[0.5, 0.3], [-0.5, 0.3]], 0.69), ...aerial(0.4, 0.55, -0.85),
      ...roll(0, 0.25, -1.05, 1.1, 0.12),
    ]), 0.9, 0, 0.3),
    gun: merge([
      P.box(0.62, 0.4, 0.22, { z: 0.05, color: BODY, ...C }),                                                 // the internal mantlet's face
      P.cyl(0.08, 0.09, 0.3, { z: 0.3, rx: Math.PI / 2, color: BODY, ...C }, 12),
      P.cyl(0.035, 0.042, 2.45, { z: 1.6, rx: Math.PI / 2, color: BODY, ...C }, 12),                         // the 6-pounder
      P.cyl(0.045, 0.045, 0.14, { z: 2.6, rx: Math.PI / 2, color: STEEL }, 12),                              // its counterweight
      P.cyl(0.02, 0.02, 0.2, { x: 0.2, z: 0.25, rx: Math.PI / 2, color: STEEL }, 6),                          // the coaxial BESA
    ]),
  };
}), mats, { turretAt: [0, 1.9, 0.85], gunAt: [0, 0.33, 0.82], muzzle: 2.85 });

// ---------------------------------------------------------------- M8 Greyhound: 6×6, the open turret

export const buildSowM8 = vehicle(() => {
  const r = 0.48, hw = 0.98;
  const sec = (z, low, top, w = 1.12, rw = 0.95) => [z, [[0, low], [0.62, low], [0.62, 0.95], [w, 1.06], [rw, top], [0, top]]];
  return {
    wheels: wheeled([1.6, -0.33, -1.55], hw, r),
    hull: grime(merge([
      // the low hull: the long sloped front with its two vision hatches, the sloped sides over the mudguards
      hullOf([sec(-2.5, 0.6, 1.35, 1.0, 0.9), sec(-1.8, 0.5, 1.6), sec(1.15, 0.5, 1.6), [2.5, [[0, 0.62], [0.55, 0.62], [0.55, 0.9], [0.85, 0.98], [0.8, 1.0], [0, 1.0]]]]),
      ...pair((s) => [P.box(0.42, 0.06, 0.3, { x: s * 0.33, y: 1.5, z: 1.4, rx: 0.42, color: DARK }), P.box(0.24, 0.04, 0.03, { x: s * 0.33, y: 1.49, z: 1.52, rx: 0.42, color: GLASS })]).flat(),
      ...pair((s) => headlight(s * 0.62, 1.1, 2.42)).flat(),
      ...pair((s) => shackle(s * 0.45, 0.65, 2.5)).flat(),
      // the long flat mudguards and the mine racks and tools on them
      ...pair((s) => P.box(0.4, 0.04, 4.8, { x: s * 1.12, y: 1.08, z: 0, color: BODY, ...C })).flat(),
      ...pair((s) => [P.box(0.34, 0.22, 0.75, { x: s * 1.12, y: 1.2, z: 0.62, color: DARK }), ...[0.4, 0.62, 0.84].map((z) => P.cyl(0.1, 0.1, 0.07, { x: s * 1.12, y: 1.35, z, color: STEEL }, 10))]).flat(),
      ...tools(-1.15, 1.08, -1.0, ['shovel', 'axe']),
      // the engine deck's grille, the rear: lights and the jerrycans
      ...grille(0, 1.6, -1.6, 1.3, 0.45, 5),
      ...pair((s) => P.box(0.1, 0.08, 0.05, { x: s * 0.8, y: 1.2, z: -2.52, color: 0x8a2a1a })).flat(),
      ...jerrycan(1.12, 1.1, -1.75), ...jerrycan(-1.12, 1.1, -1.75),
    ]), 1.0, 0.3),
    turret: { geo: grime(merge((() => {
      // the open turret: its side plates round the ring, no roof; the .50 cal on the M49 ring at the back
      const n = 14, out = [P.cyl(0.7, 0.72, 0.05, { y: 0.025, color: DARK }, 20)];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        out.push(P.box(0.34, 0.45, 0.05, { y: 0.22, z: 0.72, rx: -0.18, color: BODY, ...C }).rotateY(a));
      }
      out.push(P.torus(0.64, 0.035, { y: 0.5, rx: Math.PI / 2, color: STEEL }, 24));
      out.push(...heavyMG(0, 0.65, -0.48));
      out.push(P.box(0.06, 0.12, 0.06, { y: 0.54, z: -0.56, color: STEEL }));
      out.push(P.box(0.55, 0.3, 0.2, { y: 0.25, z: 0.6, color: BODY, ...C }));                                // the gun's mount
      out.push(...roll(0, 0.0, -0.85, 0.8, 0.1));
      return out;
    })()), 0.8, 0, 0.3), at: [0, 1.6, -0.15] },
    gun: { geo: merge([
      P.box(0.5, 0.34, 0.12, { z: 0.06, color: BODY, ...C }),                                                  // the shield
      P.cyl(0.035, 0.04, 1.9, { z: 1.0, rx: Math.PI / 2, color: BODY, ...C }, 10),                          // the 37 mm M6
      P.cyl(0.02, 0.02, 0.3, { x: 0.16, z: 0.2, rx: Math.PI / 2, color: STEEL }, 6),
    ]), at: [0, 0.27, 0.7], pitch: 0.03 },
    muzzle: [0, 0, 2.0],
  };
});
