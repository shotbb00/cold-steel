// German soft-skins, half-tracks, armoured cars, guns and self-propelled guns for State of War: 1942's
// research tree (each stage a different, improved machine), real dimensions, nose toward +z:
//   Krupp Protze        the six-wheeled light truck with its personnel body
//   Sd.Kfz. 7           the 8-tonne half-track prime mover: bonnet, open crew benches, the canvas roof
//                       folded behind them, the load bed at the back
//   Sd.Kfz. 250         the light armoured half-track (the 251's little brother)
//   Sd.Kfz. 251/9       the 'Stummel': a 251 with the short 7.5 cm in front of the fighting compartment
//   Wurfrahmen 40       a 251 with three rocket frames a side
//   Sd.Kfz. 222         the light four-wheeled armoured car, its open ten-sided turret under the grenade screen
//   Sd.Kfz. 232 (8-Rad) the heavy eight-wheeled armoured car, double-ended, with its frame aerial
//   Hummel              the 15 cm sFH 18 in an open casemate on the Panzer III/IV chassis
//   PaK 36 / 38 / 40    the anti-tank guns, growing from 3.7 to 7.5 cm
//   15 cm sFH 18        the heavy field howitzer; 17 cm K 18 the long gun on its firing platform
//   Flak 38 / Flak 40   the 10.5 and 12.8 cm heavy flak (the 8.8's kit, bigger)
import { P, merge, pair, grime } from '../units/geometry.js';
import { stationHull, castTurret, plateTurret, trackedHull, runningGear, roadWheelGeometry } from './vehicleCommon.js';
import { rig, halfTrack, lorry } from './ww2Armour.js';
import { heavyAA } from './ww2AirDefence.js';
import { vehicle, wheeled } from './support.js';

const GELB = 0x9a8a5a;
const GELB_DK = 0x7a6c44;
const GREY = 0x55584a;
const STEEL = 0x2b2d28;
const RUBBER = 0x1f201c;
const GLASS = 0x1a1d1c;
const CANVAS = 0x5b5236;
const C = { camo: 1 };
const cache = {};
const once = (key, make) => (cache[key] ??= make());

const tyre = (x, y, z, r, w) => [
  P.cyl(r, r, w, { x, y, z, rz: Math.PI / 2, color: RUBBER, surf: 'rubber' }, 14),
  P.cyl(r * 0.55, r * 0.55, w + 0.02, { x, y, z, rz: Math.PI / 2, color: STEEL }, 10),
];
/** A towed gun's split trail, spread when emplaced, the spades at its ends. */
const trail = (len, spread, color, y = 0.25) => pair((s) => [
  P.box(0.14, 0.16, len, { x: s * Math.sin(spread) * len / 2, y, z: -Math.cos(spread) * len / 2, ry: -s * spread, color }),
  P.box(0.4, 0.3, 0.08, { x: s * Math.sin(spread) * len, y: 0.12, z: -Math.cos(spread) * len, ry: -s * spread, color: STEEL }),
]).flat();
/** A gun barrel along +z: length L, radius r, an optional muzzle brake. */
const barrel = (L, r, brake = '', color = GELB) => merge([
  P.cyl(r, r * 1.15, L, { z: L / 2, rx: Math.PI / 2, color }, 12),
  ...(brake === 'double' ? [P.box(r * 4.2, r * 2.4, r * 5.5, { z: L + r * 1.8, color: STEEL })] : []),
]);

// ---------------------------------------------------------------- trucks and half-tracks

export const buildSowProtze = lorry({ length: 5.1, width: 1.93, color: GELB, dark: GELB_DK, camo: 1, bonnet: 'square', body: 'cargo', r: 0.42, axles: [4.0, 1.3, 0.45] });

export const buildSowSdKfz7 = vehicle(() => {
  const gear = runningGear({ halfWidth: 0.9, length: 3.1, wheels: 6, wheelR: 0.36, sprocket: 1, rollers: 0, trackWidth: 0.36, wheelColor: GELB_DK });
  for (const p of gear.parts) p.translate(0, 0, -1.55);
  for (const w of gear.wheels) w.z -= 1.55;
  const seat = (z) => [P.box(1.9, 0.12, 0.5, { y: 1.15, z, color: CANVAS }), P.box(1.9, 0.5, 0.1, { y: 1.4, z: z - 0.25, color: CANVAS })];
  return {
    wheels: { geo: roadWheelGeometry(0.36, 0.2, GELB_DK), list: gear.wheels, r: 0.36 },
    hull: grime(merge([
      ...gear.parts,
      P.box(2.0, 0.14, 6.1, { y: 0.78, z: -0.35, color: STEEL }),                                     // the frame
      P.box(1.15, 0.62, 1.55, { y: 1.18, z: 2.15, color: GELB, ...C }),                               // the bonnet
      P.box(1.0, 0.55, 0.06, { y: 1.15, z: 2.95, color: GELB_DK }),                                   // the radiator
      ...pair((s) => P.box(0.42, 0.05, 1.5, { x: s * 0.98, y: 1.02, z: 2.2, rx: 0.06, color: GELB, ...C })), // mudguards
      ...pair((s) => tyre(s * 0.86, 0.46, 2.3, 0.46, 0.26)).flat(),                                  // the steered front wheels
      P.box(2.25, 0.12, 2.6, { y: 0.95, z: 0.15, color: GELB, ...C }),                                // the crew floor
      ...pair((s) => P.box(0.06, 0.42, 2.6, { x: s * 1.12, y: 1.2, z: 0.15, color: GELB, ...C })),   // its low sides
      ...[1.15, 0.45, -0.25].flatMap(seat),                                                           // three benches
      P.box(1.9, 0.5, 0.05, { y: 1.65, z: 1.42, rx: -0.15, color: GLASS }),                          // the windscreen
      P.cyl(0.18, 0.18, 2.1, { y: 1.64, z: -1.2, rz: Math.PI / 2, color: CANVAS }, 10),              // the folded roof, resting on the bed's sides
      P.box(2.2, 0.12, 2.3, { y: 1.0, z: -2.35, color: GELB, ...C }),                                 // the load bed…
      ...pair((s) => P.box(0.05, 0.45, 2.3, { x: s * 1.1, y: 1.28, z: -2.35, color: GELB, ...C })),  // …its sides
      P.box(2.2, 0.45, 0.05, { y: 1.28, z: -3.5, color: GELB, ...C }),
      ...pair((s) => P.box(0.4, 0.05, 3.3, { x: s * 0.95, y: 0.98, z: -1.55, color: GELB, ...C })),  // track guards
    ]), 1.0, 0.3),
  };
});

const HT251 = { color: GELB, dark: GELB_DK, length: 5.8, width: 2.1, wheelZ: 1.9, trackZ: -1.1, trackLen: 3.0, faceted: true };
export const buildSowSdKfz250 = (mats) => rig(once('sow_250', () => halfTrack({ color: GELB, dark: GELB_DK, length: 4.56, width: 1.95, wheelZ: 1.45, trackZ: -0.75, trackLen: 2.3, faceted: true, mg: 'shield' })),
  mats, { turretAt: [0, 1.75, 0.45], gunAt: [0, 0.15, 0.1], muzzle: 0.7, recoil: 0.02 });

export const buildSowStummel = (mats) => rig(once('sow_stummel', () => ({
  ...halfTrack({ ...HT251, mg: 'shield' }),
  turret: grime(merge([P.box(0.95, 0.6, 0.06, { y: 0.32, z: 0.42, color: GELB, ...C }), P.box(0.42, 0.38, 0.8, { y: 0.2, color: STEEL })]), 0.8, 0, 0.3),
  gun: barrel(1.35, 0.065),
})), mats, { turretAt: [0, 1.75, 1.05], gunAt: [0, 0.3, 0.3], muzzle: 1.4, arc: 0.3 });

export const buildSowWurfrahmen = (mats) => rig(once('sow_wurfrahmen', () => {
  const g = halfTrack({ ...HT251, mg: 'shield' });
  const frame = (s, z) => [
    P.box(0.08, 0.7, 0.7, { x: s * 1.2, y: 1.45, z, rx: -0.6, color: STEEL }),                      // the frame on the side…
    P.box(0.34, 0.34, 0.5, { x: s * 1.42, y: 1.5, z, rx: -0.6, color: 0x6a5a3a }),                  // …the rocket in its crate
  ];
  return { ...g, hull: merge([g.hull, ...pair((s) => [-1.9, -1.15, -0.4].flatMap((z) => frame(s, z))).flat()]) };
}), mats, { turretAt: [0, 1.75, 0.6], gunAt: [0, 0.15, 0.1], muzzle: 0.7, recoil: 0.02 });

// ---------------------------------------------------------------- armoured cars

export const carHull = (stations) => stationHull(stations.map(([z, low, w, top, wt]) => [z, [[0, low], [w * 0.75, low], [w, (low + top) / 2 + 0.15], [wt, top], [0, top]]]), { color: GELB, ...C });

/** The German armoured cars' fittings: headlights and the Notek, vision ports with their flaps on the sides, tools
 * and the jack on the mudguards, jerrycans and a stowage bin, the engine grille and the exhausts at the back, tow
 * hooks, a rod aerial (short). L = half length, top = roof height, hw = half width at the mudguards. */
function carDetail(L, top, hw, mudY, aerial = true) {
  return [
    ...pair((s) => [P.cyl(0.08, 0.08, 0.14, { x: s * (hw - 0.2), y: mudY + 0.16, z: L - 0.45, rx: Math.PI / 2, color: GELB_DK }, 10),
      P.cyl(0.065, 0.065, 0.02, { x: s * (hw - 0.2), y: mudY + 0.16, z: L - 0.37, rx: Math.PI / 2, color: 0x9a9a88 }, 10)]).flat(),
    P.cyl(0.05, 0.05, 0.08, { x: -0.25, y: mudY + 0.2, z: L - 0.1, rx: Math.PI / 2, color: GLASS }, 8),                   // the Notek
    ...pair((s) => P.box(0.08, 0.06, 0.14, { x: s * 0.4, y: 0.62, z: L + 0.02, color: STEEL })),                          // tow hooks
    ...pair((s) => [P.box(0.02, 0.06, 0.2, { x: s * (hw - 0.22), y: top - 0.25, z: L * 0.35, color: GLASS }),             // side vision ports...
      P.box(0.03, 0.1, 0.26, { x: s * (hw - 0.2), y: top - 0.17, z: L * 0.35, rz: s * 0.5, color: GELB_DK })]).flat(),     // ...their flaps
    // the left mudguard: a shovel, a pick, the jack; the right: the jerrycans and a stowage bin
    P.box(0.05, 0.04, 0.95, { x: -(hw - 0.08), y: mudY + 0.06, z: 0.2, color: 0x6a5a40 }), P.box(0.05, 0.03, 0.22, { x: -(hw - 0.08), y: mudY + 0.06, z: 0.78, color: STEEL }),
    P.box(0.05, 0.04, 0.8, { x: -(hw - 0.2), y: mudY + 0.06, z: -0.4, color: 0x6a5a40 }), P.box(0.05, 0.05, 0.36, { x: -(hw - 0.2), y: mudY + 0.06, z: -0.05, rx: Math.PI / 2, color: STEEL }),
    P.cyl(0.07, 0.07, 0.4, { x: -(hw - 0.14), y: mudY + 0.12, z: -1.0, color: 0x3a3c32 }, 8),
    ...[0.2, -0.15].map((z) => P.box(0.14, 0.34, 0.24, { x: hw - 0.16, y: mudY + 0.18, z, color: 0x3c4030 })),
    P.box(0.3, 0.3, 0.6, { x: hw - 0.18, y: mudY + 0.16, z: -0.85, color: GELB, ...C }),
    // the back: the engine grille's louvres, the two exhausts
    ...[0, 1, 2, 3, 4].map((k) => P.box(0.8, 0.02, 0.05, { y: top - 0.2 + 0.01, z: -L + 0.55 + k * 0.12, color: GELB_DK })),
    ...pair((s) => P.cyl(0.07, 0.07, 0.5, { x: s * 0.45, y: 0.85, z: -L - 0.02, rz: Math.PI / 2, color: STEEL }, 8)),
    ...(aerial ? [P.cyl(0.012, 0.016, 0.9, { x: hw - 0.35, y: top + 0.45, z: -L + 0.6, color: STEEL }, 5)] : []),
  ];
}

export const buildSowSdKfz222 = vehicle(() => ({
  wheels: wheeled([1.35, -1.25], 0.82, 0.42),
  hull: grime(merge([
    carHull([[-2.4, 0.55, 0.9, 1.35, 0.7], [-1.7, 0.45, 0.98, 1.5, 0.8], [1.3, 0.45, 0.98, 1.5, 0.8], [2.4, 0.6, 0.78, 1.05, 0.55]]),
    P.box(0.5, 0.12, 0.04, { x: -0.3, y: 1.35, z: 1.62, rx: 0.5, color: GLASS }),
    ...pair((s) => P.box(0.36, 0.05, 1.1, { x: s * 0.92, y: 0.95, z: 1.35, color: GELB, ...C })),
    ...pair((s) => P.box(0.36, 0.05, 0.9, { x: s * 0.92, y: 0.95, z: -1.25, color: GELB, ...C })),
    ...carDetail(2.4, 1.5, 1.05, 0.95),
  ]), 1.0, 0.3),
  turret: { geo: grime(merge([
    P.cyl(0.62, 0.7, 0.42, { y: 0.21, color: GELB, ...C }, 10),                                       // the open ten-sided turret
    ...pair((s) => P.box(0.72, 0.03, 1.25, { x: s * 0.34, y: 0.5, rz: s * 0.22, color: STEEL })),   // the grenade screen: a shallow wire roof just over it
    ...pair((s) => P.box(0.02, 0.05, 0.15, { x: s * 0.66, y: 0.3, z: 0.1, color: GLASS })),          // vision ports in the turret's sides
  ]), 0.8, 0, 0.3), at: [0, 1.5, -0.2] },
  gun: { geo: merge([barrel(1.4, 0.03), P.cyl(0.025, 0.025, 0.5, { x: 0.15, z: 0.25, rx: Math.PI / 2, color: STEEL }, 6), P.box(0.16, 0.12, 0.4, { z: -0.1, color: STEEL })]), at: [0, 0.3, 0.3], pitch: 0.05 },
  muzzle: [0, 0, 1.5],
}));

export const buildSowSdKfz232 = vehicle(() => ({
  wheels: wheeled([1.95, 0.7, -0.7, -1.95], 0.88, 0.48),
  hull: grime(merge([
    carHull([[-2.9, 0.65, 0.85, 1.25, 0.6], [-2.1, 0.55, 1.1, 1.65, 0.9], [2.1, 0.55, 1.1, 1.65, 0.9], [2.9, 0.65, 0.85, 1.25, 0.6]]),
    P.box(0.5, 0.12, 0.04, { x: -0.3, y: 1.5, z: 2.25, rx: 0.5, color: GLASS }),
    ...pair((s) => P.box(0.4, 0.05, 4.6, { x: s * 1.0, y: 1.05, color: GELB, ...C })),               // the long mudguards
    ...pair((s) => P.box(0.03, 0.55, 0.5, { x: s * 1.1, y: 1.25, z: 0.0, color: GELB_DK })),          // the side doors
    // the frame aerial over the turret on its four posts
    ...pair((s) => [1.3, -1.3].map((z) => P.box(0.06, 0.95, 0.06, { x: s * 0.85, y: 2.1, z, color: STEEL }))).flat(),
    ...pair((s) => P.box(0.06, 0.06, 2.7, { x: s * 0.85, y: 2.58, color: STEEL })),
    ...[1.3, -1.3].map((z) => P.box(1.76, 0.06, 0.06, { y: 2.58, z, color: STEEL })),
    ...carDetail(2.9, 1.65, 1.15, 1.05, false),
  ]), 1.0, 0.3),
  turret: { geo: grime(merge([plateTurret([[0.75, 0.6, 0.5, 0.6], [0.55, 0.72, 0.55], [-0.6, 0.72, 0.55], [-0.8, 0.6, 0.5]], { color: GELB, ...C }, 0.3),
    ...pair((s) => P.box(0.02, 0.05, 0.15, { x: s * 0.6, y: 0.3, z: 0.1, color: GLASS }))]), 0.8, 0, 0.3), at: [0, 1.65, 0] },
  gun: { geo: merge([barrel(1.4, 0.03), P.cyl(0.025, 0.025, 0.5, { x: 0.16, z: 0.25, rx: Math.PI / 2, color: STEEL }, 6), P.box(0.16, 0.12, 0.4, { z: -0.1, color: STEEL })]), at: [0, 0.28, 0.75], pitch: 0.05 },
  muzzle: [0, 0, 1.5],
}));

/** Sd.Kfz. 234/2 Puma: the long, smooth eight-wheeled hull; the low welded turret with its sides sloping steeply
 * in, the cast Saukopf mantlet, the 5 cm KwK 39/1 with its double-baffle brake, three smoke dischargers a side,
 * the roof hatches. */
export const buildSowPuma = vehicle(() => ({
  wheels: wheeled([2.0, 0.7, -0.7, -2.0], 0.92, 0.5),
  hull: grime(merge([
    carHull([[-3.0, 0.62, 0.92, 1.3, 0.66], [-2.3, 0.52, 1.12, 1.62, 0.92], [2.1, 0.52, 1.12, 1.62, 0.92], [3.0, 0.65, 0.88, 1.15, 0.58]]),
    P.box(0.5, 0.1, 0.05, { x: -0.3, y: 1.48, z: 2.35, rx: 0.55, color: GLASS }),                     // the driver's visor
    ...pair((s) => P.box(0.42, 0.05, 4.7, { x: s * 1.05, y: 1.08, color: GELB, ...C })),               // the long mudguards
    ...pair((s) => P.box(0.03, 0.5, 0.55, { x: s * 1.13, y: 1.28, z: -0.2, color: GELB_DK })),         // the side doors
    ...carDetail(3.0, 1.62, 1.2, 1.08),
  ]), 1.0, 0.3),
  turret: { geo: grime(merge([
    plateTurret([[0.85, 0.52, 0.52, 0.9], [0.65, 0.8, 0.56], [-0.75, 0.82, 0.56], [-1.0, 0.68, 0.52]], { color: GELB, ...C }, 0.62), // steep, faceted sides
    castTurret([[1.18, 0.16, 0.24], [0.98, 0.3, 0.36], [0.78, 0.34, 0.4]], { color: GELB, ...C }, 2.4).translate(0, 0.12, 0), // the Saukopf mantlet
    ...pair((s) => [0, 1, 2].map((k) => P.cyl(0.04, 0.04, 0.22, { x: s * 0.62, y: 0.42, z: 0.35 - k * 0.12, rz: s * 0.7, rx: -0.3, color: STEEL }, 6))).flat(), // smoke dischargers
    ...pair((s) => P.box(0.38, 0.04, 0.5, { x: s * 0.22, y: 0.57, z: -0.25, color: GELB_DK })),        // the roof hatches
    P.box(0.12, 0.08, 0.1, { x: 0.3, y: 0.6, z: 0.35, color: STEEL }),                                   // the gunner's periscope
  ]), 0.8, 0, 0.3), at: [0, 1.62, 0.1] },
  gun: { geo: merge([barrel(2.3, 0.04, 'double'), P.cyl(0.025, 0.025, 0.5, { x: 0.18, z: 0.25, rx: Math.PI / 2, color: STEEL }, 6)]), at: [0, 0.3, 1.15], pitch: 0.03 },
  muzzle: [0, 0, 2.6],
}));

// ---------------------------------------------------------------- self-propelled: Hummel

export const buildSowHummel = (mats) => rig(once('sow_hummel', () => {
  const gear = runningGear({ halfWidth: 1.12, length: 3.9, wheels: 8, wheelR: 0.235, sprocket: 1, rollers: 4, trackWidth: 0.4, wheelColor: GELB_DK });
  return {
    gear, wheel: roadWheelGeometry(0.235, 0.32, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      trackedHull([[-2.95, 1.55, 0.45], [1.95, 1.62, 0.45], [2.25, 1.62, 0.6], [2.95, 1.0, 0.55]], { belly: 0.82, fender: 1.2, fenderY: 1.0, chamfer: 0.04 }, { color: GELB, ...C }),
      P.box(0.75, 0.42, 0.85, { x: -0.5, y: 1.82, z: 1.55, color: GELB, ...C }),                     // the driver's hood
      // the open fighting compartment: thin plates round the back two thirds
      ...pair((s) => P.box(0.05, 1.05, 3.7, { x: s * 1.12, y: 2.1, z: -1.05, rz: s * 0.12, color: GELB, ...C })),
      P.box(2.2, 1.05, 0.05, { y: 2.1, z: 0.8, rx: 0.32, color: GELB, ...C }),
      P.box(2.2, 0.6, 0.05, { y: 1.88, z: -2.88, color: GELB, ...C }),
    ]), 1.25, 0.3),
    turret: grime(merge([P.box(0.55, 0.5, 1.5, { y: 0.25, color: STEEL }), P.box(1.0, 0.25, 1.2, { y: 0.0, color: STEEL })]), 0.9, 0, 0.3),
    gun: barrel(4.5, 0.085, '', GELB),
  };
}), mats, { turretAt: [0, 1.65, -0.7], gunAt: [0, 0.6, 0.2], muzzle: 4.5, arc: 0.25 });

// ---------------------------------------------------------------- towed guns

/** A towed anti-tank gun: two wheels, the split trail, the barrel (brake optional), and its own shield:
 * 'small' (PaK 36: a small plate, angled back), 'double' (PaK 38: two spaced plates, the apron below),
 * 'wide' (PaK 40: a low, wide plate with its top edge sloping down to the sides). */
export const pak = ({ L, r, wheelR, shieldW, trailLen, brake = '', shield }) => {
  const plate = (w, h, y, z, rx = -0.12, ry = 0) => P.box(w, h, 0.04, { y, z, rx, ry, color: GELB, ...C });
  const shields = {
    small: [plate(shieldW, 0.62, 0.36, 0.3, -0.25)],
    double: [plate(shieldW, 0.72, 0.42, 0.3, -0.1), plate(shieldW * 0.92, 0.62, 0.42, 0.42, -0.1),
      plate(shieldW * 0.85, 0.28, -0.08, 0.38, 0.35)],                                                   // the lower apron, angled forward
    wide: [plate(shieldW * 0.45, 0.55, 0.32, 0.3, -0.2, 0.18).translate(-shieldW * 0.27, 0, 0), plate(shieldW * 0.45, 0.55, 0.32, 0.3, -0.2, -0.18).translate(shieldW * 0.27, 0, 0),
      plate(0.5, 0.75, 0.42, 0.33, -0.2)],
  }[shield];
  return vehicle(() => ({
    hull: grime(merge([...trail(trailLen, 0.38, GELB), ...pair((s) => tyre(s * (shieldW / 2 - 0.05), wheelR, 0.0, wheelR, 0.16)).flat(),
      P.box(shieldW - 0.2, 0.1, 0.12, { y: wheelR, color: STEEL })]), 1, 0.3),
    turret: { geo: grime(merge([...shields, P.box(0.3, 0.26, 0.9, { y: 0.1, color: STEEL })]), 0.8, 0, 0.3), at: [0, wheelR + 0.05, 0] },
    gun: { geo: barrel(L, r, brake), at: [0, 0.32, 0.2], pitch: 0.03 },
    muzzle: [0, 0, L],
    recoil: 0.3,
  }));
};
export const buildSowPak36 = pak({ L: 1.7, r: 0.035, wheelR: 0.36, shieldW: 1.1, trailLen: 1.6, shield: 'small' });
export const buildSowPak38 = pak({ L: 3.0, r: 0.045, wheelR: 0.38, shieldW: 1.4, trailLen: 2.0, brake: 'double', shield: 'double' });
export const buildSowPak40 = pak({ L: 3.45, r: 0.055, wheelR: 0.42, shieldW: 2.0, trailLen: 2.4, brake: 'double', shield: 'wide' });

// ---------------------------------------------------------------- heavy flak: the 8.8's kit, bigger

const scaled = (build, k) => (mats) => { const r = build(mats); r.root.scale.setScalar(k); return r; };
export const buildSowFlak38 = scaled(heavyAA(GREY, 5.7, 0x44473a, 'round'), 1.12);   // 10.5 cm
export const buildSowFlak40 = scaled(heavyAA(GREY, 6.0, 0x44473a, 'round'), 1.3);    // 12.8 cm
