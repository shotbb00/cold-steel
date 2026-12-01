// Doctrine-neutral generators for State of War: 1942's own unit models (every nation's armour, cars and guns from
// real dimensions), on vehicleCommon's running gear and ww2Armour's rig. Colours here are only light and dark:
// the renderer paints the body in the doctrine's scheme.
//   tank(o)  hull: len, w, h (deck height), style 'boxy' (vertical sides, a short glacis) | 'sloped' (the T-34's
//            and Panther's sloped sides and long glacis) | 'step' (a raised driver's front, the 1930s look);
//            gear: { kind 'bogie' | 'christie' | 'leaf' | 'torsion' | 'interleaved', wheels, r, rollers, track };
//            turret: { kind 'cast' | 'plate', l, w, h, at (z), off (x), cupola } or casemate: { l, h, at, open };
//            gun: { L, r, brake 'double' | 'round' | '' , at (height in the turret / casemate) }; mg: a bow MG
//   car(o)   an armoured car: len, w, h, axles [z…], r (wheel), turret (as tank, small), gun, open (no roof)
//   towed(o) a towed gun: L, r, wheelR, track, trailLen, shield 'none' | 'small' | 'wide', brake, carriage
import { P, merge, pair, grime } from '../units/geometry.js';
import { stationHull, castTurret, plateTurret, trackedHull, runningGear, roadWheelGeometry } from './vehicleCommon.js';
import { rig } from './ww2Armour.js';
import { vehicle, wheeled } from './support.js';
export { plane } from './sow42Air.js';
export { capital, destroyer, kmCarrier, battery } from './sow42Sea.js';
export { pak } from './sow42Ground.js';

const BODY = 0x6a6a4a;
const DARK = 0x4a4a34;
const STEEL = 0x2b2d28;
const RUBBER = 0x1f201c;
const GLASS = 0x1a1d1c;
const C = { camo: 1 };

export const barrel = (L, r, brake = '', color = BODY) => merge([
  P.cyl(r, r * 1.15, L, { z: L / 2, rx: Math.PI / 2, color }, 12),
  ...(brake === 'double' ? [P.box(r * 4.2, r * 2.4, r * 5.5, { z: L + r * 1.8, color: STEEL })]
    : brake === 'round' ? [P.cyl(r * 1.9, r * 1.9, r * 5, { z: L + r * 2, rx: Math.PI / 2, color: STEEL }, 12)] : []),
]);

function gearOf(g, len, w) {
  const track = g.track ?? Math.max(0.28, w * 0.15);
  const o = { halfWidth: w / 2 - track / 2 - 0.04, length: len * (g.span ?? 0.7), wheels: g.wheels, wheelR: g.r, sprocket: 1, rollers: g.rollers ?? 0, trackWidth: track, wheelColor: DARK };
  if (g.kind === 'interleaved') {
    const a = runningGear({ ...o, rollers: 0 });
    const b = runningGear({ ...o, wheels: g.wheels - 1, length: o.length - o.length / (g.wheels - 1), rollers: 0 });
    for (const q of b.wheels) q.x += Math.sign(q.x) * -0.16;
    return { ...a, wheels: [...a.wheels, ...b.wheels] };
  }
  const gear = runningGear(o);
  if (g.kind === 'bogie' || g.kind === 'leaf') // the wheels in pairs on their bogies (the volute / leaf spring units)
    gear.parts.push(...pair((s) => Array.from({ length: Math.ceil(g.wheels / 2) }, (_, k) => {
      const z = -o.length / 2 + g.r + ((k * 2 + 0.5) * (o.length - g.r * 2)) / (g.wheels - 1);
      return P.box(0.16, g.r * 0.9, g.r * 2.2, { x: s * (o.halfWidth + (g.kind === 'bogie' ? 0.02 : -0.12)), y: g.r * 1.1, z, color: DARK });
    })).flat());
  return gear;
}

function hullOf({ len, w, h, style = 'boxy' }) {
  const L = len / 2, hw = w / 2;
  if (style === 'sloped') {
    const side = (t) => [[0, 0.5], [hw * 0.62, 0.5], [hw * 0.62, h * 0.55], [hw, h * 0.55], [hw * 0.82, t], [0, t]];
    return stationHull([[-L, side(h)], [L - len * 0.28, side(h)], [L, [[0, 0.58], [hw * 0.62, 0.58], [hw * 0.62, h * 0.5], [hw * 0.92, h * 0.5], [hw * 0.8, h * 0.56], [0, h * 0.56]]]], { color: BODY, ...C });
  }
  const st = style === 'step'
    ? [[-L, h * 0.92, 0.42], [L - len * 0.3, h * 0.92, 0.42], [L - len * 0.29, h, 0.42], [L - 0.35, h, 0.5], [L, h * 0.62, 0.55]]
    : [[-L, h, 0.45], [L - len * 0.16, h, 0.45], [L, h * 0.6, 0.55]];
  return trackedHull(st, { belly: hw - 0.32, fender: hw, fenderY: h * 0.6, chamfer: 0.04 }, { color: BODY, ...C });
}

function turretOf(t) {
  const { l, w, h } = t, hw = w / 2;
  if (t.kind === 'cast') return castTurret([[l / 2, hw * 0.55, h * 0.72], [l * 0.3, hw * 0.95, h], [-l * 0.3, hw, h], [-l / 2, hw * 0.72, h * 0.78]], { color: BODY, ...C }, 2.6);
  return plateTurret([[l / 2, hw * 0.72, h * 0.95, 0.55], [l * 0.38, hw, h], [-l * 0.4, hw, h], [-l / 2, hw * 0.86, h * 0.92]], { color: BODY, ...C }, t.slope ?? 0.3);
}

/** A tank, a self-propelled gun or a tank destroyer. */
export const tank = (key, o) => {
  const cache = {};
  const { casemate: cm, gun, h } = o;
  return (mats) => rig((cache.g ??= (() => {
    const { len, w, gear: g, turret: t } = o;
    const gear = gearOf(g, len, w);
    const extra = [];
    // the visor and the bow MG sit on the front plate: a quarter of the way down the glacis (the step's upright plate)
    const L = len / 2, style = o.style ?? 'boxy';
    // a quarter of the way down from the glacis' top edge, on its surface
    const [fz, fy, tilt] = style === 'sloped' ? [L - len * 0.28 * 0.75, h - h * 0.44 * 0.25, Math.atan2(len * 0.28, h * 0.44)]
      : style === 'step' ? [L - 0.33, h * 0.86, 0] : [L - len * 0.16 * 0.75, h - h * 0.4 * 0.25, Math.atan2(len * 0.16, h * 0.4)];
    if (o.mg) extra.push(P.cyl(0.06, 0.06, 0.16, { x: w * 0.18, y: fy, z: fz, rx: Math.PI / 2, color: STEEL }, 8));
    extra.push(P.box(w * 0.18, 0.06, 0.12, { x: -w * 0.18, y: fy, z: fz, rx: tilt, color: GLASS }));               // the driver's visor, set into the plate
    extra.push(P.box(w * 0.7, 0.04, len * 0.2, { y: (style === 'step' ? h * 0.92 : h) + 0.01, z: -len * 0.36, color: DARK })); // the engine deck's grilles
    if (cm) { // the casemate: sloped plates on the hull, open-topped for the self-propelled guns
      const hw = w / 2 - 0.08, top = h + cm.h, z0 = cm.at - cm.l / 2, z1 = cm.at + cm.l / 2;
      if (cm.open) extra.push(...pair((s) => P.box(0.05, cm.h, cm.l, { x: s * hw * 0.95, y: h + cm.h / 2, z: cm.at, rz: s * 0.12, color: BODY, ...C })),
        P.box(w - 0.3, cm.h, 0.05, { y: h + cm.h / 2, z: z1, rx: 0.3, color: BODY, ...C }));
      else extra.push(stationHull([[z0, [[0, h - 0.05], [hw, h - 0.05], [hw * 0.82, top], [0, top]]], [z1 - cm.h * 0.6, [[0, h - 0.05], [hw, h - 0.05], [hw * 0.82, top], [0, top]]],
        [z1, [[0, h - 0.05], [hw, h - 0.05], [hw * 0.82, h + cm.h * 0.25], [0, h + cm.h * 0.25]]]], { color: BODY, ...C }));
    }
    const tur = cm ? merge([castTurret([[0.45, 0.16, 0.26], [0.2, 0.3, 0.36], [0, 0.32, 0.38]], { color: BODY, ...C }, 2.4)])
      : !t ? merge([P.cyl(0.4, 0.42, 0.2, { y: 0.1, color: BODY, ...C }, 12)])                                 // no turret (a carrier): the hatch ring
      : merge([turretOf(t), ...(t.cupola ? [P.cyl(0.26, 0.28, 0.22, { x: t.cupola === 'left' ? -t.w * 0.22 : 0, y: t.h + 0.08, z: -t.l * 0.2, color: BODY, ...C }, 12)] : []),
        P.box(t.w * 0.42, t.h * 0.75, 0.22, { y: t.h * 0.42, z: t.l / 2, color: BODY, ...C })]);                       // the mantlet
    return {
      gear, wheel: roadWheelGeometry(g.r, g.kind === 'interleaved' ? 0.18 : 0.26, DARK),
      hull: grime(merge([...gear.parts, hullOf(o), ...extra]), 1.0, 0.3),
      turret: grime(tur, 0.9, 0, 0.3),
      gun: barrel(gun.L, gun.r, gun.brake ?? ''),
    };
  })()), mats, cm
    ? { turretAt: [o.offX ?? 0, h0(o), cm.at + cm.l / 2 - 0.1], gunAt: [0, cm.open ? 0.4 : 0.1, 0.3], muzzle: gun.L + 0.3, arc: 0.25 }
    : !o.turret ? { turretAt: [0, h, 0.3], gunAt: [0, 0.25, 0.2], muzzle: gun.L }
    : { turretAt: [o.turret.off ?? 0, h, o.turret.at ?? 0], gunAt: [0, gun.at ?? o.turret.h * 0.45, o.turret.l / 2 + 0.1], muzzle: gun.L + o.turret.l / 2 });
};
const h0 = (o) => o.h + (o.casemate.open ? 0.3 : o.casemate.h * 0.45);

/** A wheeled armoured car. */
export const car = (key, o) => vehicle(() => {
  const { len, w, h, axles, r, turret: t, gun } = o, L = len / 2, hw = w / 2;
  const section = (low, top, k = 1) => [[0, low], [hw * 0.75 * k, low], [hw * k, (low + top) / 2 + 0.1], [hw * 0.82 * k, top], [0, top]];
  return {
    wheels: wheeled(axles, hw - 0.18, r),
    hull: grime(merge([
      stationHull([[-L, section(r + 0.1, h * 0.88, 0.9)], [-L + 0.6, section(r, h)], [L - 0.9, section(r, h)], [L, section(r + 0.15, h * 0.68, 0.8)]], { color: BODY, ...C }),
      P.box(w * 0.3, 0.12, 0.04, { x: -w * 0.18, y: h * 0.85, z: L - 0.55, rx: 0.4, color: GLASS }),
      ...pair((s) => P.box(0.36, 0.05, len * 0.8, { x: s * (hw - 0.05), y: r * 2 + 0.05, color: BODY, ...C })),        // the mudguards
    ]), 1.0, 0.3),
    ...(t ? {
      turret: { geo: grime(merge([turretOf(t)]), 0.8, 0, 0.3), at: [0, h, t.at ?? 0] },
      gun: { geo: barrel(gun.L, gun.r, gun.brake ?? ''), at: [0, t.h * 0.45, t.l / 2], pitch: 0.04 },
      muzzle: [0, 0, gun.L],
    } : {}),
  };
});

/**
 * A towed gun, in detail: o: L (barrel), r (bore radius), wheelR, track, trailLen, shield 'none' | 'small' | 'wide',
 * brake, heavy, pitch, spokes (spoked wheels, else discs with their bolts), recoil 'over' | 'under' | 'both' (the
 * recoil and recuperator cylinders along the barrel), box (a single box trail, else split trails), seats (the layers' seats on the axle).
 */
export const towed = (key, o) => vehicle(() => {
  const { L, r, wheelR, track = 1.6, trailLen = 3, shield = 'none', brake = '', heavy = false, pitch = 0.1, spokes = false, recoil = 'over', box = false, seats = heavy } = o;
  const hub = wheelR, tw = heavy ? 0.3 : 0.18, spread = box ? 0 : 0.4, k = heavy ? 1.3 : 1;
  const wheel = (x) => [
    P.cyl(wheelR, wheelR, tw, { x, y: hub, rz: Math.PI / 2, color: RUBBER, surf: 'rubber' }, 18),
    P.cyl(wheelR * 0.82, wheelR * 0.82, tw + 0.02, { x, y: hub, rz: Math.PI / 2, color: STEEL }, 16),                  // the rim
    P.cyl(wheelR * 0.18, wheelR * 0.22, tw + 0.1, { x, y: hub, rz: Math.PI / 2, color: DARK }, 10),                   // the hub
    ...(spokes ? Array.from({ length: 8 }, (_, i) => P.box(0.05, wheelR * 1.5, 0.05, { x: x + Math.sign(x) * 0.02, y: hub, rx: (i * Math.PI) / 8, color: BODY, ...C }))
      : Array.from({ length: 6 }, (_, i) => P.cyl(0.025, 0.025, tw + 0.06, { x, y: hub + Math.cos(i) * wheelR * 0.5, z: Math.sin(i) * wheelR * 0.5, rz: Math.PI / 2, color: DARK }, 6))),
  ];
  const trailArm = (s) => {
    const len = trailLen, dx = s * Math.sin(spread) * len, dz = -Math.cos(spread) * len, ry = -s * spread;
    return [
      P.box(0.18 * k, 0.2 * k, len, { x: dx / 2, y: 0.3, z: dz / 2, ry, color: BODY, ...C }),                         // the trail
      P.box(0.5 * k, 0.36, 0.08, { x: dx, y: 0.14, z: dz, ry, color: STEEL }),                                          // the spade...
      ...[-1, 0, 1].map((j) => P.box(0.03, 0.3, 0.2, { x: dx + j * 0.15 * k * Math.cos(spread), y: 0.16, z: dz + 0.1, ry, color: STEEL })), // ...its ribs
      P.box(0.22, 0.06, 0.06, { x: dx * 0.82, y: 0.44, z: dz * 0.82, ry, color: STEEL }),                               // a handspike socket
      P.cyl(0.06, 0.06, 0.08, { x: dx * 0.97, y: 0.36, z: dz * 0.97, color: STEEL }, 8),                                 // the lunette
    ];
  };
  const trails = box ? trailArm(0) : [...trailArm(-1), ...trailArm(1), P.box(track * 0.55, 0.08, 0.1, { y: 0.32, z: -0.7, color: STEEL })]; // (split: the crossbar)
  const sh = {
    none: [],
    small: [P.box(track * 0.75, 0.62, 0.035, { y: 0.4, z: 0.32, rx: -0.18, color: BODY, ...C }), P.box(track * 0.75, 0.2, 0.035, { y: 0.8, z: 0.28, rx: -0.5, color: BODY, ...C })],
    wide: [P.box(track * 0.6, 0.62, 0.035, { x: -track * 0.28, y: 0.38, z: 0.3, rx: -0.2, ry: 0.18, color: BODY, ...C }), P.box(track * 0.6, 0.62, 0.035, { x: track * 0.28, y: 0.38, z: 0.3, rx: -0.2, ry: -0.18, color: BODY, ...C })],
  }[shield];
  if (sh.length) sh.push(P.box(0.14, 0.12, 0.05, { x: -0.25, y: 0.5, z: 0.36, color: 0x141414 }),                    // the sight window
    P.box(track * 0.7, 0.3, 0.035, { y: -hub * 0.5 + 0.1, z: 0.3, rx: 0.15, color: BODY, ...C }));                     // the apron under the axle
  const cyls = [];
  const cylLen = Math.min(L * 0.55, 2.6) * k;
  if (recoil === 'over' || recoil === 'both') cyls.push(P.cyl(r * 1.1, r * 1.1, cylLen, { y: r * 2.4, z: cylLen / 2 - 0.2, rx: Math.PI / 2, color: STEEL }, 10));
  if (recoil === 'under' || recoil === 'both') cyls.push(P.cyl(r * 1.3, r * 1.3, cylLen, { y: -r * 2.4, z: cylLen / 2 - 0.2, rx: Math.PI / 2, color: STEEL }, 10));
  return {
    hull: grime(merge([
      ...trails, ...wheel(-track / 2), ...wheel(track / 2),
      P.box(track - 0.15, 0.12, 0.16, { y: hub, color: STEEL }),                                                         // the axle
      ...pair((s) => P.box(0.2, 0.18, 0.4, { x: s * (track / 2 - 0.3), y: hub - 0.05, color: DARK })),                   // the spring housings
      ...(seats ? pair((s) => [P.box(0.3, 0.05, 0.3, { x: s * (track / 2 - 0.45), y: hub + 0.22, z: -0.1, color: DARK }), P.box(0.04, 0.22, 0.04, { x: s * (track / 2 - 0.45), y: hub + 0.1, z: -0.1, color: STEEL })]).flat() : []),
      ...(heavy ? [P.box(0.36, 0.26, 0.4, { x: -Math.sin(spread) * 1.3, y: 0.3 + 0.1 * k + 0.13, z: -Math.cos(spread) * 1.3, ry: spread, color: 0x4a4c38 })] : []), // an ammunition box on the trail
    ]), 1, 0.3),
    turret: { geo: grime(merge([...sh,
      ...pair((s) => P.box(0.06, 0.5 * k, 0.7 * k, { x: s * 0.24 * k, y: 0.2, z: 0, color: BODY, ...C })),             // the side cheeks up to the trunnions
      P.box(0.5 * k, 0.12, 0.6 * k, { y: -0.06, color: BODY, ...C }),                                                     // the saddle
      ...pair((s) => P.cyl(0.05 * k, 0.05 * k, 0.6 * k, { x: s * 0.32 * k, y: 0.15, z: 0.15, rx: -0.6, color: STEEL }, 8)),   // the equilibrators
      P.cyl(0.12, 0.12, 0.04, { x: -0.29 * k, y: 0.3, z: -0.25, rz: Math.PI / 2, color: STEEL }, 12),                      // the elevating handwheel, on the cheek
      P.cyl(0.11, 0.11, 0.04, { x: 0.29 * k, y: 0.15, z: -0.3, rz: Math.PI / 2, color: STEEL }, 12),                       // the traverse handwheel, on the cheek
      P.box(0.08, 0.14, 0.18, { x: -0.3 * k, y: 0.45, z: 0.05, color: STEEL }), P.cyl(0.035, 0.035, 0.2, { x: -0.3 * k, y: 0.55, z: 0.12, rx: Math.PI / 2, color: 0x1a1d1c }, 8), // the sight
    ]), 0.8, 0, 0.3), at: [0, wheelR + 0.05, 0] },
    gun: { geo: merge([
      P.box(r * 5.2, r * 4, Math.min(L * 0.45, 2.2) * k, { z: Math.min(L * 0.45, 2.2) * k / 2 - 0.35, color: STEEL }),   // the cradle
      ...cyls,
      P.box(r * 5, r * 4.6, 0.5 * k, { z: -0.2 - 0.25 * k, color: DARK }),                                               // the breech ring, against the cradle
      P.box(0.04, 0.2, 0.04, { x: r * 2.8, y: 0.05, z: -0.62 * k, rx: 0.6, color: STEEL }),                                // the breech lever
      barrel(L, r, brake),
    ]), at: [0, 0.32 * k, 0.15], pitch },
    muzzle: [0, 0, L],
    recoil: 0.4,
  };
});
