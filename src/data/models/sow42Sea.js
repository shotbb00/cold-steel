// Kriegsmarine ships for State of War: 1942's research tree (each stage a different, improved ship), at their
// real size, bow toward +z, on the 1945 kit (models/ships1945.js KIT) and the style of ships1945eu.js:
//   capital ships (one builder, each its own guns and size): Deutschland (two triple 28 cm), Scharnhorst
//     (three triple 28 cm), H-39 (four twin 40.6 cm, a Bismarck grown), Prinz Eugen (four twin 20.3 cm, the
//     longer Hipper), Tirpitz (four twin 38 cm, the AA she gained in Norway)
//   destroyers and escorts: Z 1934 (straight stem, five single 12.7 cm, two funnels), Z 1936 (the Atlantic
//     bow, the same guns), the F-class fleet escort (two single 10.5 cm, one funnel)
//   U-boats: Type IXC (the long-range boat: bigger, the 10.5 cm deck gun), Type XXI (the streamlined
//     Elektroboot: the long faired tower with its twin 2 cm turrets, no deck gun)
//   S-boats: S 100 (the S 38 with the 3.7 cm aft), S 701 (more flak amidships)
//   carriers: Graf Zeppelin, Aquila (the liner Roma converted), Jade (the liner Europa's conversion)
import { P, merge, loft } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';
import { KIT } from './ships1945.js';
import { buildSBoot } from './ships1945eu.js';

const { box, cyl, every, hull, turret, aa, boat, searchlight, mast, funnel, windows, mount, ship, sub,
  oerlikon, airplane, catapult, crane, torpedoMount, submarine, flattop, carrier, BLACK } = KIT;
const KM = { hull: 0x8a9096, deck: 0x8c7c62, upper: 0x9ca2a6, gun: 0x70767a, black: BLACK, boat: 0xa0a29c };
const KM_DD = { ...KM, deck: 0x6e6c66 };
const cap = (c, z, y, r) => P.cyl(r * 1.18, r * 1.05, 1.2, { y, z: z - 0.6, rx: -0.35, sz: 1.3, color: c.upper, surf: 'plate' }, 14);

/** The Atlantic bow (as ships1945eu.js): the stem raked forward, the bows flared at the deck. */
function atlanticBow(H, c, rake, draft) {
  const L = H.len / 2, t = H.top(L - 1);
  const w0 = H.side(L - 14, t);
  const hullS = [], deckS = [];
  for (let k = 0; k <= 10; k++) {
    const f = k / 10, z = L - 14 + f * (14 + rake);
    const lo = -draft * 0.6 + (t - 1.6 + draft * 0.6) * f ** 1.5, hi = t + 0.3 * f;
    const w = Math.max(0.12, w0 * (1 - f) ** 1.1);
    hullS.push([0, (lo + hi) / 2, z, w, (hi - lo) / 2, 4]);
    deckS.push([0, hi + 0.05, z, Math.max(0.06, w * 0.95), 0.07, 6]);
  }
  return [loft(hullS, { color: c.hull, surf: 'plate' }, 12), loft(deckS, { color: c.deck, surf: 'deck' }, 8)];
}

// ---------------------------------------------------------------- capital ships

/**
 * o: len, beam, fb, draft, sheer, main {w, h, d, barrels, len, cal, ears}, fore [z of the forward turrets, the
 * first one forward-most], aft [z aft], bridgeZ, funnelZ, funnelR, sec (the secondary twins' z per side) and
 * secMount (turret | mount), flak (the 3.7 cm twins' z), crane (a catapult and cranes amidships).
 */
export const capital = (o) => ship(() => {
  const c = KM, { len, beam, fb, draft, sheer = 2.8, main, fore, aft, bridgeZ, funnelZ, funnelR, sec, secTurret = false, flak = [], plane = true, bow = 'atlantic', funnels = 1 } = o;
  const H = hull(len, beam, fb, draft, c, sheer);
  const tm = turret(c, main);
  const s2 = secTurret ? turret(c, { w: 6.4, h: 3, d: 7.4, barrels: 2, len: 8.5, cal: 0.18 }) : mount(c, { w: 4.2, h: 2.6, d: 4.6, barrels: 2, len: 5.2, cal: 0.12 });
  const bw = Math.min(beam * 0.55, 20);
  const aft0 = aft.length ? aft[0] : -len * 0.3;                                                     // (Nelson: every turret forward)
  const midZ = (fore[fore.length - 1] + aft0) / 2, midL = fore[fore.length - 1] - aft0 - main.d - 10;
  const arado = airplane(0x6a7068, { span: 12.5, len: 11, floats: true, mark: 0x161616 });
  const mounts = [
    ...fore.map((z, i) => ({ geo: tm, at: [0, i === 0 ? H.top(z) : fb + 3.5, z], arc: 5 })),
    ...aft.map((z, i) => ({ geo: tm, at: [0, i === aft.length - 1 ? fb : fb + 3.5, z], aft: true, arc: 5 })),
  ];
  return {
    fixed: merge([
      ...H.parts,
      ...(bow === 'atlantic' ? atlanticBow(H, c, len / 45, draft) : []),
      ...[...fore.slice(1), ...aft.slice(0, -1)].map((z) => box(main.w + 1, 3.5, main.d + 1, { y: fb + 1.75, z, color: c.upper })),   // the superfiring turrets' barbettes
      box(bw, 5, midL, { y: fb + 2.5, z: midZ, color: c.upper }),                                         // the superstructure deck
      box(bw * 0.62, 9, 12, { y: fb + 9.5, z: bridgeZ, color: c.upper }),                                   // the tower bridge
      ...windows(0, fb + 9, bridgeZ, bw * 0.62, 12), ...windows(0, fb + 13.4, bridgeZ, bw * 0.62, 12),
      cyl(2.6, 2.6, 2.8, { y: fb + 15.4, z: bridgeZ - 1, color: c.upper }, 14),                            // the foretop's rangefinder cupola
      box(bw * 0.6, 1.2, 1.7, { y: fb + 16, z: bridgeZ - 1, color: c.gun }),
      box(3.8, 1.8, 0.3, { y: fb + 16, z: bridgeZ - 2.85, color: c.upper }),                              // FuMO 'mattress', on the cupola's back
      ...mast(c, 0, fb + 17, bridgeZ - 4, 10, { rake: 0.04, yard: 9 }),
      ...funnel(c, 0, fb + 5, funnelZ, funnelR, 11, 0.03, { oval: 1.4 }), ...(bow === 'atlantic' ? [cap(c, funnelZ - 0.3, fb + 16.3, funnelR)] : []),
      ...(funnels > 1 ? funnel(c, 0, fb + 5, funnelZ - funnelR * 3.2, funnelR, 10, 0.03, { oval: 1.4 }) : []),   // a second funnel aft of the first
      ...(plane ? [box(bw * 0.6, 5, 10, { y: fb + 7.5, z: funnelZ - 16, color: c.upper }), catapult(c, 0, fb + 5, funnelZ - 26, Math.PI / 2, arado),
        ...crane(c, bw * 0.35, fb + 5, funnelZ - 12, 9, 11, Math.PI / 2), ...crane(c, -bw * 0.35, fb + 5, funnelZ - 12, 9, 11, -Math.PI / 2)] : []),
      ...mast(c, 0, fb + 5, aft0 + main.d / 2 + 12, 16, { yard: 8 }),
      box(8, 5, 8, { y: fb + 7.5, z: aft0 + main.d / 2 + 6, color: c.upper }),                            // the after control position
      ...[-1, 1].flatMap((s) => sec.map((z) => s2.clone().rotateY(s * Math.PI / 2).translate(s * (bw / 2 + 1.2), fb + (secTurret ? 0.2 : 5), z))),
      ...[-1, 1].flatMap((s) => flak.map((z) => aa(c, s * (bw / 2 - 1), fb + 5, z, { n: 2, ry: s * Math.PI / 2, cal: 0.06, len: 2.6 }))),
      ...[-1, 1].flatMap((s) => every(-len * 0.45, len * 0.45, 16).filter((z) => z > fore[0] + 8 || z < (aft.length ? aft[aft.length - 1] : -len * 0.4) - 8).map((z) => oerlikon(c, s * (H.side(z, fb) - 1.4), H.top(z), z, s * Math.PI / 2))),
      ...[-1, 1].map((s) => boat(c, s * (bw / 2 - 1.5), fb + 5, midZ, 10, s)),
      ...[-1, 1].flatMap((s) => searchlight(c, s * 3.5, fb + 5, funnelZ - 6)),
    ]),
    mounts,
  };
});

export const buildSowDeutschland = capital({ len: 186, beam: 21.6, fb: 7, draft: 7.2, main: { w: 10, h: 4.2, d: 11, barrels: 3, len: 13, cal: 0.3 },
  fore: [52], aft: [-56], bridgeZ: 30, funnelZ: 8, funnelR: 3.6, sec: [24, 10, -16, -30], flak: [16, -22] });
export const buildSowScharnhorst = capital({ len: 235, beam: 30, fb: 8.5, draft: 9.7, main: { w: 11, h: 4.6, d: 12.5, barrels: 3, len: 14, cal: 0.3, ears: true },
  fore: [80, 64], aft: [-74], bridgeZ: 40, funnelZ: 6, funnelR: 4.6, sec: [32, 18, -40], secTurret: true, flak: [24, -8, -52] });
export const buildSowH39 = capital({ len: 277, beam: 37, fb: 9.5, draft: 10, sheer: 3.2, main: { w: 14, h: 5.6, d: 15, barrels: 2, len: 20, cal: 0.5, ears: true },
  fore: [100, 82], aft: [-78, -96], bridgeZ: 44, funnelZ: 10, funnelR: 5.4, sec: [40, 24, -52], secTurret: true, flak: [30, 0, -20, -62] });
export const buildSowPrinzEugen = capital({ len: 212.5, beam: 21.9, fb: 7.5, draft: 6.6, main: { w: 7.4, h: 3.6, d: 9, barrels: 2, len: 11, cal: 0.24 },
  fore: [78, 65], aft: [-60, -73], bridgeZ: 38, funnelZ: 14, funnelR: 3.8, sec: [28, 14, -18], flak: [6, -30, -44] });
export const buildSowTirpitz = capital({ len: 251, beam: 36, fb: 9, draft: 9.3, sheer: 3, main: { w: 13, h: 5.2, d: 14, barrels: 2, len: 19, cal: 0.45, ears: true },
  fore: [90, 74], aft: [-70, -86], bridgeZ: 38, funnelZ: 10, funnelR: 5, sec: [36, 22, -46], secTurret: true, flak: [28, 12, -2, -16, -30, -54] });

// ---------------------------------------------------------------- destroyers and escorts

/** o: len, beam, fb, draft, atlantic (bow), guns [z of the single mounts], funnels [z], cal, tubes [z]. */
export const destroyer = (o) => ship(() => {
  const c = KM_DD, { len, beam, fb, draft, atlantic = false, guns, funnels, cal = 0.16, tubes = [] } = o;
  const H = hull(len, beam, fb, draft, c, atlantic ? 2.4 : 1.6);
  const single = mount(c, { w: 3.2, h: 2.5, d: 4.0, barrels: 1, len: 6.5, cal });
  const L = len / 2;
  const bridgeZ = Math.max(...guns.filter((z) => z > 0)) - 11;
  const deckhouse = (z0, z1) => box(beam * 0.55, 2.4, z0 - z1, { y: fb + 1.2, z: (z0 + z1) / 2, color: c.upper });
  return {
    fixed: merge([
      ...H.parts,
      ...(atlantic ? atlanticBow(H, c, 3.5, draft) : []),
      box(beam * 0.62, 3, 10, { y: fb + 1.5, z: bridgeZ, color: c.upper }),
      box(beam * 0.5, 3, 6, { y: fb + 4.5, z: bridgeZ + 0.5, color: c.upper }),                              // the bridge
      ...windows(0, fb + 5.4, bridgeZ + 0.5, beam * 0.5, 6),
      box(2.6, 1.6, 2.6, { y: fb + 6.8, z: bridgeZ - 0.5, color: c.gun }),                                      // the rangefinder
      ...mast(c, 0, fb + 3, bridgeZ - 5, 13, { rake: 0.06, yard: 6 }),
      deckhouse(funnels[0] + 5, funnels[funnels.length - 1] - 5),
      ...funnels.flatMap((z) => [...funnel(c, 0, fb + 2.4, z, len > 100 ? 1.9 : 1.6, 6.5, 0.06, { oval: 1.3 }), cap(c, z - 0.4, fb + 8.8, len > 100 ? 1.9 : 1.6)]),
      ...tubes.map((z) => torpedoMount(c, 4).clone().translate(0, H.top(z) + 0.15, z)),
      ...[-1, 1].map((s) => aa(c, s * beam * 0.26, fb + 2.4, funnels[funnels.length - 1] - 1, { n: 2, ry: s * Math.PI / 2, cal: 0.06, len: 2.6 })),
      ...[-1, 1].map((s) => boat(c, s * (beam * 0.4), fb + 0.2, funnels[0] - 4, 6.5, s)),
      ...guns.filter((z, i) => i % 2 === 1 && Math.abs(z) < L - 14).map((z) => box(4.2, 2.4, 5, { y: fb + 1.2, z, color: c.upper })), // superfiring mounts' platforms
    ]),
    mounts: guns.map((z, i) => ({ geo: single, at: [0, i % 2 === 1 && Math.abs(z) < L - 14 ? fb + 2.4 : H.top(z) + 0.1, z], aft: z < 0, arc: 5 })),
  };
});
export const buildSowZ1934 = destroyer({ len: 119, beam: 11.3, fb: 5.3, draft: 4, guns: [48, 40, -36, -46, -54], funnels: [14, -6], tubes: [5, -18] });
export const buildSowZ1936 = destroyer({ len: 123.4, beam: 11.8, fb: 5.5, draft: 4, atlantic: true, guns: [50, 42, -36, -46, -54], funnels: [14, -5], tubes: [5, -18] });
export const buildSowFClass = destroyer({ len: 76, beam: 8.8, fb: 4.2, draft: 3.2, guns: [28, -28], funnels: [2], cal: 0.13 });

// ---------------------------------------------------------------- U-boats

export const buildSowTypeIXC = sub(() => {
  const c = { ...KM, hull: 0x7a8086, upper: 0x8a9096, gun: 0x6a7074, deck: 0x5e5a52 };
  const len = 76.8, beam = 6.8;
  return merge([
    submarine(c, { len, beam, tower: [9.5, 3.6, 2.4], gunZ: 11 }),
    ...[-1, 1].map((s) => loft(every(0, 12, 1).map((k) => [s * beam * 0.44, -0.9, -18 + k * 3.0, 0.15 + Math.sin((k / 12) * Math.PI) * 0.9, 0.25 + Math.sin((k / 12) * Math.PI) * 1.1, 2.4]), { color: c.hull, surf: 'plate' }, 12)),   // the long, flatter saddle tanks
    box(2.6, 0.15, 3.6, { y: beam * 0.13 + 2.8, z: -3.2, color: c.upper }),
    ...[-1, 1].map((s) => P.box(0.05, 0.9, 3.6, { x: s * 1.3, y: beam * 0.13 + 3.3, z: -3.2, color: c.upper, surf: 'metal' })),
    oerlikon(c, 0, beam * 0.13 + 2.9, -3.8, Math.PI),
  ]);
});
export const buildSowTypeXXI = sub(() => {
  const c = { ...KM, hull: 0x6e747a, upper: 0x7a8086, gun: 0x5e6468, deck: 0x55524c };
  const len = 76.7, beam = 6.6, deck = beam * 0.13;
  return merge([
    submarine(c, { len, beam, tower: [14, 3.6, 1.5], gunZ: 1.5 }),                                       // (no deck gun: the tower hides the kit's)
    loft(every(0, 10, 1).map((k) => [0, deck + 2.0, -5.5 + k * 1.4, 0.4 + Math.sin((k / 10) * Math.PI) * 0.9, 0.3 + Math.sin((k / 10) * Math.PI) * 2.0, 2.2]), { color: c.upper, surf: 'plate' }, 12), // the long faired tower
    ...[-3.6, 6.2].map((z) => cyl(0.9, 0.9, 0.8, { y: deck + 3.6, z, color: c.gun }, 12)),             // the twin 2 cm turrets fore and aft on it
    ...[-3.6, 6.2].flatMap((z) => [-1, 1].map((s) => P.cyl(0.04, 0.05, 1.6, { x: s * 0.2, y: deck + 3.8, z: z + (z > 0 ? 0.9 : -0.9), rx: Math.PI / 2, color: BLACK, surf: 'metal' }, 6))),
  ]);
});

// ---------------------------------------------------------------- S-boats: more flak

const plus = (build, extra) => (mats) => { const r = build(mats); meshAdder(r.root.children[0] || r.root)(merge(extra()), mats.body); return r; };
const KMS = { ...KM, hull: 0x9aa0a2, deck: 0x7e7c74, upper: 0xa2a8aa, gun: 0x6e7478 };
export const buildSowS100 = plus(buildSBoot, () => [aa(KMS, 0, 1.9 + 0.05, -11.5, { n: 1, cal: 0.09, len: 3.2, ry: Math.PI })]);   // the 3.7 cm aft
export const buildSowS701 = plus(buildSBoot, () => [
  aa(KMS, 0, 1.9 + 0.05, -11.5, { n: 1, cal: 0.09, len: 3.2, ry: Math.PI }),
  ...[-1, 1].map((s) => aa(KMS, s * 1.4, 1.9 + 0.05, -3.5, { n: 2, cal: 0.06, len: 2.4, ry: s * Math.PI / 2, tub: false })),   // twin 2 cm amidships
]);

// ---------------------------------------------------------------- carriers

/** o: len, beam, fb, draft, islandZ, sec [z] (the 15 cm casemates per side, Graf Zeppelin), twins (10.5 cm twins' z on the island side). */
export const kmCarrier = (o) => carrier(() => {
  const c = KM, { len, beam, fb, draft, islandZ, sec = [], twins = [], trunk = false, stacks = 1, bow = 'atlantic', down = false } = o;
  const H = hull(len, beam, fb, draft, c, 1.4, { rails: false });
  const dy = fb + 7.5;
  const tw = mount(c, { w: 4.2, h: 2.6, d: 4.6, barrels: 2, len: 5.2, cal: 0.12 });
  return {
    fixed: merge([
      flattop(c, H, { len, beam, fb, deck: 0x7a7468, islandZ, mark: 0x9ca2a6, aaN: 2, aaCal: 0.06, funnel: down ? 'down' : 'stack' }),   // (the flight deck overhangs the bow, as carriers' did)
      ...(bow === 'atlantic' ? atlanticBow(H, c, len / 50, draft) : []),
      ...(trunk ? [box(4.5, 6, 12, { x: beam * 0.55, y: dy + 12, z: islandZ - 5, color: c.upper })] : []),             // Aquila: the big funnel trunk on the island
      ...(stacks > 1 ? funnel(c, beam * 0.55, dy + 9, islandZ - 13, 2.6, 7, 0.08, { oval: 1.6 }) : []),                // Jade: a second stack
      ...[-1, 1].flatMap((s) => sec.map((z) => box(3.5, 2.4, 5, { x: s * (H.side(z, fb) + 1.2), y: fb + 2.2, z, color: c.upper }))),   // the casemates
      ...[-1, 1].flatMap((s) => sec.map((z) => P.cyl(0.1, 0.12, 4.5, { x: s * (H.side(z, fb) + 1.6), y: fb + 2.4, z: z + 2.5, rx: Math.PI / 2, color: BLACK, surf: 'metal' }, 6))),
    ]),
    mounts: twins.map((z) => ({ geo: tw, at: [beam * 0.55, dy, z], aft: z < 0, arc: 4 })),             // the 10.5 cm twins fore and aft of the island
  };
});
export const buildSowGrafZeppelin = kmCarrier({ len: 262.5, beam: 31.5, fb: 9, draft: 8.5, islandZ: 22, sec: [70, 50, -60, -80], twins: [46, 2] });
export const buildSowAquila = kmCarrier({ len: 231.5, beam: 29.4, fb: 8.5, draft: 7.3, islandZ: 30, twins: [52, 10], trunk: true });
export const buildSowJade = kmCarrier({ len: 285, beam: 32, fb: 10, draft: 8.8, islandZ: 40, twins: [62, 20], stacks: 2 });

// ---------------------------------------------------------------- coastal batteries: naval turrets on concrete

import * as THREE from 'three';
import { buildCasemate } from './atlanticWall.js';
const CONCRETE = 0xa9a598;
/** A naval turret on its concrete emplacement: the round pit wall, the apron, the turret in it. */
export const battery = (main, r) => {
  let geo = null;
  return (mats) => {
    geo ??= merge([
      P.cyl(r + 3, r + 4, 1.2, { y: 0.6, color: CONCRETE }, 24),                     // the apron
      P.cyl(r + 0.6, r + 0.9, 2.4, { y: 1.2, color: CONCRETE }, 24),                 // the pit's wall
      turret(KM, main).clone().translate(0, 2.0, 0),
    ]);
    const root = new THREE.Group();
    meshAdder(root)(geo, mats.body);
    return { root, muzzle: root };
  };
};
export const buildSowCasemate15 = buildCasemate(1.3, 7.5)();                                                          // 15 cm SK C/28 in its casemate
export const buildSowBattery203 = battery({ w: 7.4, h: 3.6, d: 9, barrels: 2, len: 11, cal: 0.24 }, 5);               // a twin 20.3 cm turret
export const buildSowBattery28 = battery({ w: 11, h: 4.6, d: 12.5, barrels: 3, len: 14, cal: 0.3, ears: true }, 7);   // a triple 28 cm turret
