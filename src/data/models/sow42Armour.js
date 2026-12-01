// German armour for State of War: 1942's research tree (a different, improved machine at every stage),
// real dimensions, nose toward +z, on vehicleCommon's running gear and ww2Armour's rig — usable here too:
//   Panzer II Ausf. C   the small riveted hull, five leaf-sprung road wheels, the little turret with its
//                       2 cm KwK 30 and the commander's cupola
//   Panzer 38(t)        the Czech hull: four big road wheels a side, the riveted superstructure and turret,
//                       the 3.7 cm KwK 38(t)
//   Panzer II Luchs     the reconnaissance tank: interleaved road wheels, the wider turret, the 2 cm KwK 38
//   Panzer III Ausf. J  six road wheels on torsion bars, the boxy turret with the long 5 cm KwK 39 L/60,
//                       the stowage bin on the turret's back
//   Tiger II            the Panther-like sloped hull grown big, nine overlapping wheels a side, the long
//                       Henschel turret and the 8.8 cm KwK 43 L/71
//   Maus                the 188-tonne giant: hull sides down over the tracks, the round-fronted turret at the
//                       back with the 12.8 cm KwK 44 and the coaxial 7.5 cm
//   Jagdpanther         the Panther hull with its sloped casemate, the 8.8 cm Pak 43 in the 'Saukopf' mantlet
import { P, merge, pair, grime } from '../units/geometry.js';
import { stationHull, castTurret, plateTurret, trackedHull, runningGear, roadWheelGeometry } from './vehicleCommon.js';
import { rig, skirts } from './ww2Armour.js';

const GELB = 0x9a8a5a;
const GELB_DK = 0x7a6c44;
const STEEL = 0x2b2d28;
const GLASS = 0x1a1d1c;
const C = { camo: 1 };
const cache = {};
const once = (key, make) => (cache[key] ??= make());

/** A gun barrel along +z from the mantlet: length L, radius r, and a muzzle brake ('double', 'round' or none). */
const barrel = (L, r, brake = '') => merge([
  P.cyl(r, r * 1.15, L, { z: L / 2, rx: Math.PI / 2, color: GELB }, 12),
  ...(brake === 'double' ? [P.box(r * 4.2, r * 2.4, r * 5.5, { z: L + r * 1.8, color: STEEL })]
    : brake === 'round' ? [P.cyl(r * 1.9, r * 1.9, r * 5, { z: L + r * 2, rx: Math.PI / 2, color: STEEL }, 12)] : []),
]);
/** Interleaved road wheels: two staggered rows a side. */
function interleaved(o) {
  const g = runningGear({ ...o, rollers: 0 });
  const extra = runningGear({ ...o, wheels: o.wheels - 1, length: o.length - (o.length / (o.wheels - 1)), rollers: 0 });
  for (const w of extra.wheels) w.x += Math.sign(w.x) * -0.16;
  return { ...g, wheels: [...g.wheels, ...extra.wheels] };
}
const visor = (x, y, z, w = 0.36) => P.box(w, 0.12, 0.04, { x, y, z, color: GLASS });
const bowMG = (x, y, z) => P.cyl(0.07, 0.07, 0.12, { x, y, z, rx: Math.PI / 2, color: STEEL }, 8);
const cupola = (x, y, z, r = 0.28) => P.cyl(r, r + 0.02, 0.24, { x, y, z, color: GELB, ...C }, 14);

// ---------------------------------------------------------------- Panzer II Ausf. C

export const buildSowPz2 = (mats) => rig(once('sow_pz2', () => {
  const gear = runningGear({ halfWidth: 0.86, length: 3.3, wheels: 5, wheelR: 0.27, sprocket: 1, rollers: 4, trackWidth: 0.3, wheelColor: GELB_DK });
  return {
    gear, wheel: roadWheelGeometry(0.27, 0.26, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      trackedHull([[-2.4, 1.3, 0.4], [1.55, 1.32, 0.4], [1.95, 1.32, 0.56], [2.4, 0.85, 0.5]], { belly: 0.68, fender: 1.1, fenderY: 0.9, chamfer: 0.03 }, { color: GELB, ...C }),
      visor(-0.4, 1.22, 1.97),
      P.box(1.6, 0.05, 1.2, { y: 1.33, z: -1.7, color: GELB_DK }),                                  // the engine deck
      P.cyl(0.07, 0.07, 0.4, { x: 0.45, y: 0.9, z: -2.45, rx: Math.PI / 2, color: STEEL }, 8),      // the exhaust
    ]), 1.0, 0.25),
    turret: grime(merge([
      plateTurret([[0.75, 0.52, 0.48, 0.6], [0.6, 0.62, 0.52], [-0.7, 0.62, 0.52], [-0.85, 0.52, 0.46]], { color: GELB, ...C }, 0.25),
      cupola(-0.15, 0.6, -0.35, 0.24),
      P.box(0.5, 0.36, 0.18, { y: 0.27, z: 0.78, color: GELB, ...C }),                               // the mantlet
    ]), 0.7, 0.0, 0.3),
    gun: merge([barrel(1.55, 0.03), P.cyl(0.025, 0.025, 0.6, { x: 0.14, z: 0.3, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 1.32, 0.0], gunAt: [-0.05, 0.27, 0.85], muzzle: 1.6 });

// ---------------------------------------------------------------- Panzer 38(t)

export const buildSowPz38t = (mats) => rig(once('sow_pz38t', () => {
  const gear = runningGear({ halfWidth: 0.8, length: 3.0, wheels: 4, wheelR: 0.39, sprocket: 1, rollers: 2, trackWidth: 0.29, wheelColor: GELB_DK });
  return {
    gear, wheel: roadWheelGeometry(0.39, 0.24, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      trackedHull([[-2.3, 1.5, 0.45], [1.15, 1.58, 0.45], [1.75, 1.58, 0.5], [2.3, 1.0, 0.55]], { belly: 0.66, fender: 1.07, fenderY: 1.0, chamfer: 0.03 }, { color: GELB, ...C }),
      P.box(1.35, 0.32, 0.6, { y: 1.72, z: 1.35, color: GELB, ...C }),                               // the driver's and radio operator's raised front
      visor(-0.35, 1.72, 1.66, 0.3), bowMG(0.35, 1.7, 1.67),
      ...pair((s) => [-1.2, -0.2, 0.8].map((z) => P.box(0.03, 0.03, 0.03, { x: s * 1.08, y: 1.3, z, color: STEEL }))).flat(), // rivets
      P.box(1.5, 0.05, 1.1, { y: 1.53, z: -1.6, color: GELB_DK }),
    ]), 1.0, 0.25),
    turret: grime(merge([
      plateTurret([[0.75, 0.6, 0.55, 0.3], [0.6, 0.66, 0.6], [-0.6, 0.66, 0.6], [-0.8, 0.6, 0.55]], { color: GELB, ...C }, 0.12),
      cupola(-0.15, 0.68, -0.2, 0.24),
      P.box(0.55, 0.42, 0.2, { y: 0.3, z: 0.82, color: GELB, ...C }),
    ]), 0.75, 0.0, 0.3),
    gun: merge([barrel(1.8, 0.035), P.cyl(0.025, 0.025, 0.5, { x: 0.16, z: 0.25, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 1.58, 0.3], gunAt: [-0.05, 0.3, 0.9], muzzle: 2.7 });

// ---------------------------------------------------------------- Panzer II Luchs

export const buildSowLuchs = (mats) => rig(once('sow_luchs', () => {
  const gear = interleaved({ halfWidth: 1.0, length: 3.3, wheels: 5, wheelR: 0.37, sprocket: 1, trackWidth: 0.36, wheelColor: GELB_DK });
  return {
    gear, wheel: roadWheelGeometry(0.37, 0.16, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      trackedHull([[-2.3, 1.45, 0.45], [1.75, 1.48, 0.45], [2.3, 0.95, 0.55]], { belly: 0.75, fender: 1.24, fenderY: 1.0, chamfer: 0.03 }, { color: GELB, ...C }),
      visor(-0.45, 1.38, 1.94),
      P.box(1.7, 0.05, 1.2, { y: 1.47, z: -1.6, color: GELB_DK }),
      ...pair((s) => P.cyl(0.07, 0.07, 0.4, { x: s * 0.5, y: 1.0, z: -2.35, rx: Math.PI / 2, color: STEEL }, 8)),
    ]), 1.0, 0.25),
    turret: grime(merge([
      plateTurret([[0.85, 0.68, 0.55, 0.55], [0.7, 0.82, 0.6], [-0.85, 0.82, 0.6], [-1.0, 0.72, 0.55]], { color: GELB, ...C }, 0.3),
      ...pair((s) => P.box(0.1, 0.12, 0.1, { x: s * 0.4, y: 0.65, z: 0.1, color: STEEL })),          // the two periscopes (no cupola)
      P.box(0.6, 0.4, 0.2, { y: 0.3, z: 0.92, color: GELB, ...C }),
    ]), 0.75, 0.0, 0.3),
    gun: merge([barrel(1.5, 0.032), P.cyl(0.025, 0.025, 0.5, { x: 0.18, z: 0.25, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 1.48, -0.1], gunAt: [-0.05, 0.3, 1.0], muzzle: 3.0 });

// ---------------------------------------------------------------- Panzer III Ausf. J

export const buildSowPz3 = (mats) => rig(once('sow_pz3', () => {
  const gear = runningGear({ halfWidth: 1.1, length: 3.6, wheels: 6, wheelR: 0.26, sprocket: 1, rollers: 3, trackWidth: 0.38, wheelColor: GELB_DK });
  return {
    gear, wheel: roadWheelGeometry(0.26, 0.3, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      trackedHull([[-2.75, 1.45, 0.45], [1.9, 1.48, 0.45], [2.3, 1.48, 0.62], [2.75, 0.95, 0.55]], { belly: 0.8, fender: 1.18, fenderY: 0.98, chamfer: 0.04 }, { color: GELB, ...C }),
      visor(-0.45, 1.38, 2.32), bowMG(0.45, 1.36, 2.32),
      P.box(1.9, 0.05, 1.3, { y: 1.47, z: -1.9, color: GELB_DK }),                                    // the engine deck and its hatches
      P.cyl(0.08, 0.08, 0.7, { y: 0.95, z: -2.85, rz: Math.PI / 2, color: STEEL }, 8),                // the muffler across the rear
    ]), 1.2, 0.3),
    turret: grime(merge([
      plateTurret([[1.0, 0.62, 0.56, 0.5], [0.85, 0.85, 0.62], [-0.7, 0.9, 0.62], [-1.15, 0.84, 0.6], [-1.2, 0.72, 0.55]], { color: GELB, ...C }, 0.38),
      cupola(0, 0.72, -0.85, 0.3),
      P.box(1.3, 0.45, 0.5, { y: 0.33, z: -1.43, color: GELB, ...C }),                               // the stowage bin on the back
      P.box(0.8, 0.5, 0.22, { y: 0.32, z: 1.05, color: GELB, ...C }),                                // the mantlet
    ]), 0.9, 0.0, 0.3),
    gun: merge([barrel(2.3, 0.045), P.cyl(0.025, 0.025, 0.5, { x: 0.22, z: 0.25, rx: Math.PI / 2, color: STEEL }, 6)]),
  };
}), mats, { turretAt: [0, 1.48, 0.2], gunAt: [0, 0.32, 1.15], muzzle: 3.45 });

// ---------------------------------------------------------------- Tiger II

const sloped = (top, front = false) => front
  ? [[0, 0.62], [1.05, 0.62], [1.05, 0.95], [1.72, 0.95], [1.5, 1.05], [0, 1.05]]
  : [[0, 0.55], [1.05, 0.55], [1.05, 1.1], [1.9, 1.1], [1.6, top], [0, top]];

export const buildSowTiger2 = (mats) => rig(once('sow_tiger2', () => {
  const gear = interleaved({ halfWidth: 1.5, length: 5.0, wheels: 9, wheelR: 0.4, sprocket: 1, trackWidth: 0.8, wheelColor: GELB_DK });
  return {
    gear, wheel: roadWheelGeometry(0.4, 0.2, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      stationHull([[-3.6, sloped(2.0)], [1.9, sloped(2.0)], [3.7, sloped(0, true)]], { color: GELB, ...C }),
      visor(-0.6, 1.9, 2.15, 0.4), bowMG(0.6, 1.85, 2.2),
      P.box(2.2, 0.04, 1.8, { y: 2.01, z: -2.6, color: GELB_DK }),
      ...pair((s) => P.cyl(0.09, 0.09, 0.55, { x: s * 0.5, y: 1.55, z: -3.8, rx: Math.PI / 2, color: STEEL }, 8)),
    ]), 1.3, 0.3),
    turret: grime(merge([
      plateTurret([[1.3, 0.75, 0.7, 0.9], [1.05, 1.1, 0.82], [-1.5, 1.18, 0.82], [-2.6, 1.12, 0.78], [-2.75, 0.95, 0.72]], { color: GELB, ...C }, 0.4),
      cupola(-0.5, 0.86, -0.65, 0.33),
      castTurret([[1.75, 0.22, 0.3], [1.45, 0.38, 0.44], [1.15, 0.42, 0.48]], { color: GELB, ...C }, 2.4).translate(0, 0.18, 0), // the 'Saukopf' mantlet
    ]), 1.0, 0.0, 0.3),
    gun: barrel(4.7, 0.065, 'double'),
  };
}), mats, { turretAt: [0, 2.0, -0.2], gunAt: [0, 0.42, 1.7], muzzle: 5.1 });

// ---------------------------------------------------------------- Maus

export const buildSowMaus = (mats) => rig(once('sow_maus', () => {
  const gear = runningGear({ halfWidth: 1.55, length: 6.6, wheels: 12, wheelR: 0.28, sprocket: 1, rollers: 0, trackWidth: 1.1, wheelColor: GELB_DK });
  const box_ = (top, low = 0.5) => [[0, low], [1.86, low], [1.86, top], [0, top]];
  return {
    gear, wheel: roadWheelGeometry(0.28, 0.4, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      // the hull sides come down over the tracks like skirts; the glacis slopes to the nose
      stationHull([[-4.5, box_(2.1, 0.35)], [2.8, box_(2.1, 0.35)], [4.5, box_(1.2, 0.5)]], { color: GELB, ...C }),
      visor(-0.7, 1.85, 3.3, 0.45),
      P.box(2.6, 0.05, 2.4, { y: 2.11, z: -3.2, color: GELB_DK }),
      ...pair((s) => P.cyl(0.11, 0.11, 0.7, { x: s * 0.8, y: 2.35, z: -4.0, color: STEEL }, 8)),      // the exhausts up from the deck
    ]), 1.4, 0.3),
    turret: grime(merge([
      plateTurret([[1.6, 0.95, 1.0, 0.45], [1.45, 1.3, 1.1], [1.15, 1.48, 1.15], [-1.6, 1.52, 1.15], [-2.6, 1.42, 1.08], [-2.75, 1.2, 1.0]], { color: GELB, ...C }, 0.3),
      ...pair((s) => P.cyl(0.14, 0.14, 0.3, { x: s * 1.47, y: 0.85, z: -0.4, rz: Math.PI / 2, color: GELB, ...C }, 10)), // the rangefinder ears
      P.box(1.1, 0.8, 0.45, { y: 0.55, z: 1.5, color: GELB, ...C }),
    ]), 1.1, 0.0, 0.3),
    gun: merge([barrel(5.3, 0.09), P.cyl(0.05, 0.055, 2.4, { x: 0.38, y: 0.02, z: 1.2, rx: Math.PI / 2, color: GELB }, 10)]), // the 12.8 cm and the coaxial 7.5 cm
  };
}), mats, { turretAt: [0, 2.1, -1.6], gunAt: [-0.1, 0.55, 1.7], muzzle: 7.0 });

// ---------------------------------------------------------------- tank destroyers' fittings

/**
 * A casemate tank destroyer's fittings. o: roof (y), roofZ [front, back], roofHW (half width of the roof), glacis
 * [zTop, yTop, zBottom, yBottom] (the front plate, for the MG ball, the travel lock and the spare track links),
 * rear (z of the rear plate), hw (half width over the tracks), fenderY, mgX (the MG ball's side).
 */
function tdDetail(o) {
  const { roof, roofZ, roofHW, glacis: [zt, yt, zb, yb], rear, hw, fenderY, mgX = 0.55, deck = roof } = o;
  const onGlacis = (k) => [zt + (zb - zt) * k, yt + (yb - yt) * k];
  const tilt = Math.atan2(zb - zt, yt - yb);
  const [mz, my] = onGlacis(0.3), [tz, ty] = onGlacis(0.72), [sz, sy] = onGlacis(0.55);
  return [
    // the roof: periscopes along the front edge, the commander's scissor periscope, two hatches at the back
    ...[-0.5, -0.2, 0.25].map((x) => P.box(0.14, 0.08, 0.12, { x, y: roof + 0.04, z: roofZ[0] - 0.2, color: STEEL })),
    P.cyl(0.05, 0.05, 0.35, { x: -roofHW * 0.6, y: roof + 0.17, z: roofZ[0] - 0.7, color: STEEL }, 6),
    ...pair((s) => P.box(0.5, 0.05, 0.62, { x: s * roofHW * 0.5, y: roof + 0.025, z: roofZ[1] + 0.45, color: GELB_DK })),
    P.cyl(0.13, 0.13, 0.12, { x: roofHW * 0.4, y: roof + 0.06, z: roofZ[0] - 1.1, color: STEEL }, 10),           // the close-defence weapon
    // the front plate: the MG ball, the travel lock folded down, spare track links
    P.sphere(0.12, { x: mgX, y: my, z: mz + 0.02, color: GELB, ...C }, 10, 8), P.cyl(0.03, 0.03, 0.2, { x: mgX, y: my, z: mz + 0.12, rx: Math.PI / 2 - tilt, color: STEEL }, 6),
    ...pair((s) => P.box(0.06, 0.06, 0.55, { x: s * 0.18, y: ty + 0.05, z: tz + 0.05, rx: tilt - Math.PI / 2 + 0.3, color: STEEL })),
    ...[-0.9, -0.55, 0.55, 0.9].map((x) => P.box(0.28, 0.05, 0.16, { x, y: sy + 0.03, z: sz + 0.02, rx: -tilt, color: 0x2a2a26 })),
    // the fenders: tools, the jack, a tow cable along each side
    P.box(0.05, 0.05, 1.0, { x: -(hw - 0.12), y: fenderY + 0.05, z: 0.6, color: 0x6a5a40 }), P.box(0.05, 0.04, 0.24, { x: -(hw - 0.12), y: fenderY + 0.05, z: 1.2, color: STEEL }),
    P.cyl(0.08, 0.08, 0.45, { x: hw - 0.15, y: fenderY + 0.1, z: -1.2, color: 0x3a3c32 }, 8),
    ...pair((s) => P.cyl(0.03, 0.03, 2.6, { x: s * (hw - 0.05), y: fenderY + 0.06, z: -0.3, rx: Math.PI / 2, color: STEEL }, 5)),
    // the back: the two upright exhausts, the stowage bin, the aerial
    ...pair((s) => P.cyl(0.08, 0.08, 0.6, { x: s * 0.45, y: fenderY + 0.55, z: rear - 0.08, color: STEEL }, 8)),
    P.box(0.9, 0.3, 0.3, { y: fenderY + 0.35, z: rear - 0.2, color: GELB, ...C }),
    P.cyl(0.012, 0.016, 0.9, { x: roofHW * 0.8, y: deck + 0.45, z: rear + 0.6, color: STEEL }, 5),                      // the aerial, on the engine deck
  ];
}
const sideSkirts = (hw, y, z0, z1, h, n) => pair((s) => skirts(s * hw, y, z0, z1, h, n, GELB)).flat();

// ---------------------------------------------------------------- Jagdpanzer IV/70

export const buildSowJgPz4 = (mats) => rig(once('sow_jgpz4', () => {
  const gear = runningGear({ halfWidth: 1.12, length: 3.9, wheels: 8, wheelR: 0.235, sprocket: 1, rollers: 4, trackWidth: 0.4, wheelColor: GELB_DK });
  const deck = (t) => [[0, 0.45], [0.82, 0.45], [0.82, 1.0], [1.4, 1.0], [1.3, t], [0, t]];
  const cas = (t) => [[0, 0.45], [0.82, 0.45], [0.82, 1.0], [1.4, 1.0], [1.08, t], [0, t]];
  return {
    gear, wheel: roadWheelGeometry(0.235, 0.32, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      // the engine deck at Panzer IV height, the low casemate, the two sloped front plates meeting at a point
      stationHull([[-2.95, deck(1.55)], [-1.41, deck(1.6)], [-1.4, cas(1.85)], [0.95, cas(1.85)], [1.9, cas(1.42)], [2.95, [[0, 0.55], [0.82, 0.55], [0.82, 0.95], [1.3, 0.95], [1.1, 1.0], [0, 1.0]]]], { color: GELB, ...C }),
      ...sideSkirts(1.47, 1.15, -2.6, 1.9, 0.6, 5),
      P.box(1.9, 0.04, 1.2, { y: 1.6, z: -2.2, color: GELB_DK }),                                       // the engine deck's hatches
      ...tdDetail({ roof: 1.85, roofZ: [0.95, -1.4], roofHW: 1.08, glacis: [0.95, 1.85, 2.95, 1.0], rear: -2.95, hw: 1.4, fenderY: 1.0, mgX: -0.55, deck: 1.55 }),
    ]), 1.25, 0.3),
    turret: grime(merge([castTurret([[0.45, 0.25, 0.32], [0.2, 0.36, 0.38], [0.0, 0.38, 0.4]], { color: GELB, ...C }, 2.4)]), 0.9, 0.0, 0.3),
    gun: barrel(3.5, 0.055),
  };
}), mats, { turretAt: [0.2, 1.42, 1.85], gunAt: [0, 0.08, 0.3], muzzle: 3.8, arc: 0.18 });

// ---------------------------------------------------------------- Jagdpanther

export const buildSowJagdpanther = (mats) => rig(once('sow_jagdpanther', () => {
  const gear = interleaved({ halfWidth: 1.42, length: 4.4, wheels: 8, wheelR: 0.43, sprocket: 1, trackWidth: 0.66, wheelColor: GELB_DK });
  const deck = (t) => [[0, 0.55], [1.0, 0.55], [1.0, 1.05], [1.75, 1.05], [1.45, t], [0, t]];
  const casemate = (t) => [[0, 0.55], [1.0, 0.55], [1.0, 1.05], [1.75, 1.05], [1.22, t], [0, t]];
  return {
    gear, wheel: roadWheelGeometry(0.43, 0.2, GELB_DK),
    hull: grime(merge([
      ...gear.parts,
      // the engine deck at the back, the casemate over the fighting compartment, its glacis running to the nose
      stationHull([[-3.4, deck(1.85)], [-1.46, deck(1.85)], [-1.45, casemate(2.65)], [1.0, casemate(2.65)],
        [3.45, [[0, 0.62], [1.0, 0.62], [1.0, 0.9], [1.6, 0.9], [1.4, 1.0], [0, 1.0]]]], { color: GELB, ...C }),
      cupola(-0.6, 2.75, -0.4, 0.26),
      bowMG(0.55, 1.6, 2.6),
      P.box(2.0, 0.04, 1.4, { y: 1.86, z: -2.4, color: GELB_DK }),
      ...pair((s) => P.cyl(0.08, 0.08, 0.5, { x: s * 0.45, y: 1.4, z: -3.55, rx: Math.PI / 2, color: STEEL }, 8)),
      ...sideSkirts(1.78, 1.2, -2.9, 2.1, 0.55, 6),
      ...tdDetail({ roof: 2.65, roofZ: [1.0, -1.45], roofHW: 1.22, glacis: [1.0, 2.65, 3.45, 1.0], rear: -3.4, hw: 1.75, fenderY: 1.05, mgX: 0.55, deck: 1.85 }),
    ]), 1.25, 0.3),
    turret: grime(merge([castTurret([[0.6, 0.15, 0.3], [0.32, 0.34, 0.42], [0.0, 0.38, 0.45]], { color: GELB, ...C }, 2.4)]), 0.9, 0.0, 0.3),
    gun: barrel(3.6, 0.065, 'double'),
  };
}), mats, { turretAt: [0.2, 1.75, 1.95], gunAt: [0, 0.22, 0.55], muzzle: 4.2, arc: 0.2 });

// ---------------------------------------------------------------- command tanks: the radio sets' aerials

import { meshAdder } from './vehicleCommon.js';
import { buildWhPanther } from './ww2Armour2.js';
const aerials = (build, extra) => (mats) => { const r = build(mats); meshAdder(r.root.children[0])(merge(extra()), mats.body); return r; };
/** Panzerbefehlswagen III: the frame aerial over the engine deck. */
export const buildSowPzBef3 = aerials(buildSowPz3, () => [
  ...[[-0.8, -1.4], [0.8, -1.4], [-0.8, -2.5], [0.8, -2.5]].map(([x, z]) => P.box(0.05, 0.45, 0.05, { x, y: 1.7, z, color: STEEL })),
  P.box(1.65, 0.05, 0.05, { y: 1.93, z: -1.4, color: STEEL }), P.box(1.65, 0.05, 0.05, { y: 1.93, z: -2.5, color: STEEL }),
  ...pair((s) => P.box(0.05, 0.05, 1.15, { x: s * 0.8, y: 1.93, z: -1.95, color: STEEL })),
]);
/** Befehls-Panther: two whip aerials and the star aerial on the engine deck. */
export const buildSowBefPanther = aerials(buildWhPanther, () => [
  ...pair((s) => P.cyl(0.015, 0.02, 1.2, { x: s * 0.7, y: 2.45, z: -2.6, color: STEEL }, 5)),          // (short: tall aerials shrink the sprite)
  P.cyl(0.03, 0.03, 1.2, { y: 2.45, z: -3.1, color: STEEL }, 5),
  ...[0, 1, 2, 3].map((k) => P.box(0.6, 0.02, 0.02, { y: 3.05, z: -3.1, ry: k * Math.PI / 4, color: STEEL })),
]);
