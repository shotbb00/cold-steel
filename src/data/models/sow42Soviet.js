// The Comintern (the Red Army, the VVS, the Red Navy) for State of War: 1942's research tree: every stage a
// different, improved machine. REG maps the tree's names (tools/units3d/own_plan.json) to builders: Cold Steel's own
// models, variants of them, and new ones from sow42Kit.js at their real dimensions.
import { P, merge, pair } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';
import { tank, car, towed, plane, capital, destroyer, kmCarrier, battery } from './sow42Kit.js';
import { lorry, halfTrack, rig } from './ww2Armour.js';
import { heavyAA } from './ww2AirDefence.js';
import { commandGround, commandAir } from './sow42Command.js';
import { KIT } from './ships1945.js';
import { buildSovT34, buildSovStudebaker, buildUsM3 } from './ww2Armour.js';
import { buildSovIS2, buildSovBA64, buildSovSU100, buildSovISU152 } from './ww2Armour2.js';
import { buildSovM30, buildSovKatyusha } from './ww2Fire.js';
import { buildSov61K, buildSov52K, buildSovZSU37 } from './ww2AirDefence.js';
import { buildSovIl2, buildSovYak3, buildSovLi2, buildSovPe2, buildUsC47 } from './ww2Aircraft.js';
import { buildBrBoston, buildPe8 } from './bombers.js';
import { buildMO4 } from './sovietCraft45.js';
import { buildSowGrafZeppelin } from './sow42Sea.js';

const SOV = 0x4a5a34, SOV_DK = 0x3a4628, STEEL = 0x2b2d28, DARK = 0x2a2c28;
const plus = (build, extra) => (mats) => { const r = build(mats); meshAdder(r.root.children[0] || r.root)(merge(extra()), mats.body); return r; };
const scaled = (build, k) => (mats) => { const r = build(mats); r.root.scale.setScalar(k); return r; };
const { submarine, sub, torpedoBoat, ship } = KIT;
const RN = { hull: 0x6e7670, upper: 0x7a827c, gun: 0x5e6660, deck: 0x6a665c, black: 0x141414, boat: 0x8a908a };
const subOf = (len, beam, tower, gunZ) => sub(() => merge([submarine(RN, { len, beam, tower, gunZ })]));
const boatOf = (len, beam, fb, tubes) => ship(() => torpedoBoat(RN, { len, beam, fb, tubes, twin50: false }));
const launcher = (rails, len, y, z) => merge(Array.from({ length: rails }, (_, k) => P.box(0.12, 0.08, len, { x: (k - (rails - 1) / 2) * 0.18, y: y + 0.6, z, rx: -0.35, color: STEEL })).concat(
  [P.box(rails * 0.18 + 0.2, 0.2, 0.3, { y: y + 0.2, z: z - len * 0.35, color: STEEL }), P.box(rails * 0.18 + 0.2, 0.9, 0.2, { y: y + 0.45, z: z + len * 0.3, color: STEEL })]));
const T34 = { len: 5.92, w: 3.0, h: 1.65, style: 'sloped', gear: { kind: 'christie', wheels: 5, r: 0.41, track: 0.5 } };
const KV = { len: 6.75, w: 3.32, h: 1.75, style: 'boxy', gear: { kind: 'torsion', wheels: 6, r: 0.31, rollers: 3, track: 0.7 } };

import * as RF from './sow42TanksRF.js';
import * as GRF from './sow42GunsRF.js';
import * as NRF from './sow42NewRF.js';
import * as NRF2 from './sow42NewRF2.js';
import * as NRF3 from './sow42NewRF3.js';
import * as RRF from './sow42RadarRF.js';
export const REG = {
  // motorized
  'GAZ-AA': lorry({ length: 5.3, width: 2.03, color: SOV, dark: SOV_DK, camo: 1, bonnet: 'round', body: 'cargo', r: 0.4, axles: [4.0, 1.0] }),
  'ZIS-5': lorry({ length: 6.06, width: 2.24, color: SOV, dark: SOV_DK, camo: 1, bonnet: 'square', body: 'cargo', r: 0.45, axles: [4.6, 1.2] }),
  'Studebaker US6': buildSovStudebaker,
  // mechanized
  'Komsomolets tractor': RF.buildRfKomsomolets,
  'ZIS-42 half-track': RF.buildRfZIS42,
  'M3 half-track (Lend-Lease)': buildUsM3,
  // armoured cars
  'BA-10': RF.buildRfBA10,
  'BA-64': RF.buildRfBA64,
  'BA-11': RF.buildRfBA11,
  // tanks
  'T-26': RF.buildRfT26,
  'BT-7': RF.buildRfBT7,
  'T-70': RF.buildRfT70,
  'T-34/76 (1941)': RF.buildRfT34_41,
  'T-34/76 (1943)': RF.buildRfT34_43,
  'T-34-85': RF.buildRfT34_85,
  'KV-1': RF.buildRfKV1,
  'KV-85': RF.buildRfKV85,
  'IS-2': RF.buildRfIS2,
  // self-propelled guns and tank destroyers
  'SU-76': RF.buildRfSU76,
  'SU-85': RF.buildRfSU85,
  'SU-100': RF.buildRfSU100,
  'SU-122': RF.buildRfSU122,
  'SU-152': RF.buildRfSU152,
  'ISU-152': RF.buildRfISU152,
  // rockets
  'BM-8 (on ZIS-6)': GRF.buildRfBM8,
  'BM-13 Katyusha': RF.buildRfBM13,
  'BM-31-12': RF.buildRfBM31,
  // guns
  'M-30 122 mm': GRF.buildRfM30,
  'ML-20 152 mm': GRF.buildRfML20,
  'B-4 203 mm': RF.buildRfB4,
  '45 mm M1937': GRF.buildRf45,
  '57 mm ZiS-2': GRF.buildRfZiS2,
  '100 mm BS-3': GRF.buildRfBS3,
  // air defence
  'DShK on GAZ-AA': GRF.buildRfDShKGaz,
  '61-K 37 mm': GRF.buildRf61K,
  'DShK AA mount': GRF.buildRfDShKMount,
  '72-K 25 mm': GRF.buildRf72K,
  '61-K on ZiS-5': GRF.buildRf61KZiS5,
  'ZSU-37': RF.buildRfZSU37,
  '76 mm 3-K': GRF.buildRf3K,
  '85 mm 52-K': GRF.buildRf52K,
  '100 mm KS-19': GRF.buildRfKS19,
  // radars (sow42RadarRF.js)
  'RUS-1 Rhubarb': RRF.buildRfRUS1,
  'RUS-2 Redut': RRF.buildRfRUS2,
  'P-3': RRF.buildRfP3,
  // coastal batteries
  '130 mm B-13 battery': battery({ w: 4.2, h: 2.6, d: 4.6, barrels: 1, len: 7, cal: 0.14 }, 3),
  '180 mm MO-1 turret': battery({ w: 7, h: 3.4, d: 8.4, barrels: 1, len: 10, cal: 0.2 }, 4.5),
  '305 mm turret battery': battery({ w: 12, h: 4.8, d: 13, barrels: 2, len: 16, cal: 0.34, ears: true }, 7),
  // aircraft
  'I-16': plane('i16', { len: 6.1, span: 9.0, noseEngine: true, fat: 0.7, chord: 1.3, r: 1.4, nose: 'solid' }),
  'La-5': plane('la5', { len: 8.7, span: 9.8, noseEngine: true, fat: 0.62, chord: 1.15, r: 1.5, nose: 'solid' }),
  'Yak-3': buildSovYak3,
  'SB': plane('sb', { len: 12.3, span: 20.3, engines: [0.28], fat: 0.6, chord: 1.7, r: 1.6, nose: 'glazed' }),
  'Il-2 Sturmovik': buildSovIl2,
  'Pe-2': buildSovPe2,
  'DB-3': plane('db3', { len: 14.2, span: 21.4, engines: [0.26], fat: 0.62, chord: 1.9, r: 1.6, nose: 'glazed' }),
  'Il-4': plane('il4', { len: 14.8, span: 21.4, engines: [0.26], fat: 0.65, chord: 1.9, r: 1.65, nose: 'stepped' }),
  'Pe-8': buildPe8,
  'MBR-2': plane('mbr2', { len: 13.5, span: 19.0, pylon: true, fat: 0.7, chord: 1.6, r: 1.5, nose: 'glazed', wing: 'high', boat: true }),
  'Il-4T': plus(plane('il4t', { len: 14.8, span: 21.4, engines: [0.26], fat: 0.65, chord: 1.9, r: 1.65, nose: 'stepped' }), () => [P.cyl(0.27, 0.27, 5.0, { y: 1.45, z: 0.4, rx: Math.PI / 2, color: 0x4a4c48 }, 12), P.box(0.08, 0.35, 0.3, { y: 1.8, z: 0.4, color: DARK })]),
  'A-20 (Lend-Lease)': buildBrBoston,
  'TB-3 transport': plane('tb3', { len: 24.4, span: 41.8, engines: [0.22, 0.48], fat: 1.0, chord: 3.4, r: 1.8, nose: 'glazed', gear: true }),
  'Li-2': buildSovLi2,
  'C-47 (Lend-Lease)': buildUsC47,
  'Po-2': plane('po2', { len: 8.2, span: 11.4, noseEngine: true, fat: 0.5, chord: 0.9, r: 1.3, blades: 2, nose: 'solid', biplane: true, gear: true }),
  'R-5': plane('r5', { len: 10.6, span: 15.5, noseEngine: true, fat: 0.6, chord: 1.1, r: 1.6, blades: 2, nose: 'solid', biplane: true, gear: true }),
  'Pe-2R': plus(buildSovPe2, () => [P.box(0.5, 0.06, 0.8, { y: 1.55, z: -1.2, color: 0x1b2126 })]), // the camera window under the fuselage
  'MBR-2 patrol': plane('mbr2p', { len: 13.5, span: 19.0, pylon: true, fat: 0.72, chord: 1.6, r: 1.5, nose: 'glazed', wing: 'high', boat: true, fins: 2 }),
  'Be-4': plane('be4', { len: 10.5, span: 12.0, pylon: true, fat: 0.6, chord: 1.2, r: 1.3, nose: 'solid', wing: 'high', boat: true }),
  'PBN Nomad': plane('pbn', { len: 19.5, span: 31.7, engines: [0.15], fat: 0.9, chord: 2.2, r: 1.6, nose: 'glazed', wing: 'high', boat: true }),
  // command
  'BA-20 command car': commandGround(RF.buildRfBA20, [1.62, -1.6, 1.0, 0.5]),
  'T-34 command tank': commandGround(RF.buildRfT34cmd, [1.58, -1.6, 1.5, 1.0]),
  'T-34-85 command tank': commandGround(RF.buildRfT34_85cmd, [1.58, -1.75, 1.5, 1.0]),
  'Air division staff flight (Po-2)': commandAir(plane('po2cmd', { len: 8.2, span: 11.4, noseEngine: true, fat: 0.5, chord: 0.9, r: 1.3, blades: 2, nose: 'solid', biplane: true, gear: true })),
  'Li-2 command flight': commandAir(buildSovLi2),
  'Air army staff flight (Pe-2)': commandAir(buildSovPe2),
  // light craft and escorts
  'G-5': boatOf(19.1, 3.5, 1.4, [[0, -6]]),
  'D-3': boatOf(21.6, 3.9, 1.6, [[-1.0, 4], [1.0, 4]]),
  'MO-4 sub chaser': buildMO4,
  'Uragan-class guard ship': destroyer({ len: 71.5, beam: 7.4, fb: 3.6, draft: 2.1, guns: [24, -24], funnels: [-2], cal: 0.13 }),
  'Fugas-class minesweeper': destroyer({ len: 62, beam: 7.6, fb: 3.4, draft: 2.3, guns: [20, -22], funnels: [0], cal: 0.12 }),
  'Project 122 sub chaser': destroyer({ len: 49.5, beam: 6.2, fb: 3.0, draft: 2.0, guns: [16], funnels: [-4], cal: 0.1 }),
  'Gnevny': destroyer({ len: 112.8, beam: 10.2, fb: 4.8, draft: 4.1, guns: [44, 36, -36, -46], funnels: [10, -6], tubes: [0, -20] }),
  'Storozhevoy': destroyer({ len: 112.5, beam: 10.2, fb: 4.8, draft: 4.1, guns: [44, 36, -36, -46], funnels: [4], tubes: [-8, -22] }),
  'Tashkent': destroyer({ len: 139.7, beam: 13.7, fb: 5.6, draft: 4.1, atlantic: true, guns: [56, 46, -52], funnels: [16, 0, -16], tubes: [8, -6, -26] }),
  'Shchuka': subOf(58.8, 6.2, [7, 3.4, 3], 8),
  'S-class': subOf(77.8, 6.4, [9, 3.6, 3], 10),
  'K-class': subOf(97.7, 7.4, [11, 3.8, 4], 13),
  // big ships
  'Krasny Kavkaz': capital({ len: 169.5, beam: 15.7, fb: 6.5, draft: 6.6, bow: 'straight', plane: false, funnels: 2, main: { w: 6, h: 3, d: 7, barrels: 1, len: 9, cal: 0.18 }, fore: [62, 48], aft: [-48, -62], bridgeZ: 34, funnelZ: 14, funnelR: 2.6, sec: [], flak: [0, -20] }),
  'Kirov': capital({ len: 191.4, beam: 17.7, fb: 7, draft: 6.2, bow: 'straight', main: { w: 9, h: 3.6, d: 10, barrels: 3, len: 10, cal: 0.18 }, fore: [62, 48], aft: [-56], bridgeZ: 32, funnelZ: 8, funnelR: 3.0, funnels: 2, sec: [], flak: [14, -26] }),
  'Maxim Gorky': capital({ len: 191.4, beam: 17.5, fb: 7, draft: 6.3, bow: 'straight', main: { w: 9.4, h: 3.8, d: 10.5, barrels: 3, len: 10.5, cal: 0.18 }, fore: [64, 50], aft: [-58], bridgeZ: 34, funnelZ: 10, funnelR: 3.0, funnels: 2, sec: [], flak: [16, 0, -28] }),
  'Marat': capital({ len: 184.5, beam: 26.9, fb: 6, draft: 9.3, sheer: 1.2, bow: 'straight', plane: false, funnels: 2, main: { w: 10, h: 4, d: 11, barrels: 3, len: 14, cal: 0.32 }, fore: [66], aft: [-30, -66], bridgeZ: 50, funnelZ: 28, funnelR: 3.2, sec: [40, 10, -48], flak: [16, -10] }),
  'Oktyabrskaya Revolutsiya': capital({ len: 184.5, beam: 26.9, fb: 6, draft: 9.3, sheer: 1.2, bow: 'straight', plane: false, funnels: 2, main: { w: 10, h: 4, d: 11, barrels: 3, len: 14, cal: 0.32 }, fore: [66, 10], aft: [-30, -66], bridgeZ: 50, funnelZ: 28, funnelR: 3.2, sec: [40, -48], flak: [36, 18, -10, -50] }),
  'Sovetsky Soyuz': capital({ len: 269.4, beam: 38.9, fb: 9.5, draft: 10.5, main: { w: 15, h: 5.8, d: 16, barrels: 3, len: 20, cal: 0.5, ears: true }, fore: [96, 76], aft: [-80], bridgeZ: 46, funnelZ: 8, funnelR: 5, sec: [40, 20, -50], secTurret: true, flak: [28, -6, -30] }),
  'Project 71 carrier': kmCarrier({ len: 210, beam: 25, fb: 7.5, draft: 6.5, islandZ: 20, bow: 'straight', twins: [40, 0] }),
  'Project 72 carrier': kmCarrier({ len: 260, beam: 31, fb: 9, draft: 8.5, islandZ: 30, bow: 'straight', twins: [50, 10], stacks: 2 }),
  'Graf Zeppelin (captured)': buildSowGrafZeppelin,
  'Kirov (flagship)': capital({ len: 191.4, beam: 17.7, fb: 7, draft: 6.2, bow: 'straight', main: { w: 9, h: 3.6, d: 10, barrels: 3, len: 10, cal: 0.18 }, fore: [62, 48], aft: [-56], bridgeZ: 32, funnelZ: 8, funnelR: 3.0, funnels: 2, sec: [], flak: [14, -26] }),
  'Marat (flagship)': capital({ len: 184.5, beam: 26.9, fb: 6, draft: 9.3, sheer: 1.2, bow: 'straight', plane: false, funnels: 2, main: { w: 10, h: 4, d: 11, barrels: 3, len: 14, cal: 0.32 }, fore: [66], aft: [-30, -66], bridgeZ: 50, funnelZ: 28, funnelR: 3.2, sec: [40, 10, -48], flak: [16, -10] }),
  'Oktyabrskaya Revolutsiya (flagship)': capital({ len: 184.5, beam: 26.9, fb: 6, draft: 9.3, sheer: 1.2, bow: 'straight', plane: false, funnels: 2, main: { w: 10, h: 4, d: 11, barrels: 3, len: 14, cal: 0.32 }, fore: [66, 10], aft: [-30, -66], bridgeZ: 50, funnelZ: 28, funnelR: 3.2, sec: [40, -48], flak: [36, 18, -10, -50] }),
  // later additions (sow42NewRF.js): launch frames, amphibious tanks, flying bombs, ballistic rockets
  'M-30 launch frame': NRF.buildRfM30Frame,
  'M-31 launch frame': NRF.buildRfM31Frame,
  'M-31 double frame': NRF.buildRfM31Double,
  'T-37A': NRF.buildRfT37A,
  'T-38': NRF.buildRfT38,
  'T-40': NRF.buildRfT40,
  '10Kh': NRF.buildRf10Kh,
  '14Kh': NRF.buildRf14Kh,
  '16Kh': NRF.buildRf16Kh,
  'R-1': NRF.buildRfR1,
  'R-2': NRF.buildRfR2,
  'R-3': NRF.buildRfR3,
  'Flying bomb in flight': NRF.buildRfFlyingBombFlight,
  'Ballistic rocket in flight': NRF.buildRfRocketFlight,
  // jets, rocket interceptors, vertical interceptors (sow42NewRF2.js)
  'MiG-9': NRF2.buildRfMiG9,
  'Yak-15': NRF2.buildRfYak15,
  'Su-9': NRF2.buildRfSu9,
  'BI-1': NRF2.buildRfBI1,
  'BI-2': NRF2.buildRfBI2,
  'I-270': NRF2.buildRfI270,
  'RP-1 vertical interceptor (planned)': NRF2.buildRfRP1,
  'RP-1 in flight': NRF2.buildRfRP1Flight,
  'RP-2 vertical interceptor (planned)': NRF2.buildRfRP2,
  'RP-3 vertical interceptor (planned)': NRF2.buildRfRP3,
  // railway guns, glide bombs (sow42NewRF3.js)
  'TM-1-180': NRF3.buildRfTM1_180,
  'TM-1-14': NRF3.buildRfTM1_14,
  'TM-3-12': NRF3.buildRfTM3_12,
  'PSN-2 glide bomb': NRF3.buildRfPSN2,
  'PSN-1 glide bomb': NRF3.buildRfPSN1,
  'UPAB glide bomb (planned)': NRF3.buildRfUPAB,
  'RDS-1 (planned)': NRF3.buildRfRDS1,
  'RDS-2 (planned)': NRF3.buildRfRDS2,
  'RDS-3 (planned)': NRF3.buildRfRDS3,
};
