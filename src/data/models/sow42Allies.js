// The Allies (British and American) for State of War: 1942's research tree: every stage a different, improved
// machine. REG maps the tree's names (tools/units3d/own_plan.json) to builders: Cold Steel's own models as they
// are, variants of them, and new ones from the generators in sow42Kit.js, at their real dimensions.
import { P, merge, pair } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';
import { tank, car, towed, plane, capital, destroyer, kmCarrier } from './sow42Kit.js';
import { lorry, halfTrack, rig } from './ww2Armour.js';
import { heavyAA } from './ww2AirDefence.js';
import { commandGround, commandAir } from './sow42Command.js';
import { KIT } from './ships1945.js';
import { buildUsSherman, buildUsM3 } from './ww2Armour.js';
import { buildUsPershing, buildUsM8, buildUsHellcat as buildM18 } from './ww2Armour2.js';
import { buildUsPriest, buildUsCalliope } from './ww2Fire.js';
import { buildUsWC54, buildUsM3Command } from './ww2Support.js';
import { buildUsM16, buildUs90mm } from './ww2AirDefence.js';
import { buildUsP47, buildUsP51, buildBrDakota, buildUsC47, buildUsF5, buildUsHellcat as buildF6F, buildUsHelldiver, buildUsAvenger, buildBrHurricane } from './ww2Aircraft.js';
import { buildBrBoston, buildBrWellington, buildB26, buildB17 } from './bombers.js';
import { buildBrCrusader, buildBrGrant, buildBrDaimler, buildBr25pdr, buildBrCarrier, buildBrAchilles21, buildBrBishop, buildBrChurchill21, buildBrLandMattress21, buildBr37AA } from './brit45.js';
import { buildBrBofors, buildBrCrusaderAA } from './brit45more.js';
import { buildBrStuart, buildBr6pdrJG, buildBrHumberJG } from './brit14.js';
import { buildBritBattery, buildUsGunCasemate, buildUsBattery } from './coastForts45.js';
import { buildFletcher, buildBuckley, buildBaltimore, buildIowa, buildTexas, buildGato, buildEssex, buildElcoPT, buildCasablanca } from './ships1945.js';
import { buildTribal, buildRiver, buildDido, buildCounty, buildKGV, buildIllustrious, buildTClass, buildVosperMTB, buildAlgerine } from './ships1945eu.js';

const OD = 0x4d4f34, OD_DK = 0x3c3e28, STEEL = 0x2b2d28, DARK = 0x2a2c28;
const plus = (build, extra) => (mats) => { const r = build(mats); meshAdder(r.root.children[0] || r.root)(merge(extra()), mats.body); return r; };
const scaled = (build, k) => (mats) => { const r = build(mats); r.root.scale.setScalar(k); return r; };
const { submarine, sub, torpedoBoat, ship } = KIT;
const subOf = (len, beam, tower, gunZ) => sub(() => merge([submarine({ hull: 0x5a6066, upper: 0x666c72, gun: 0x5a6066, deck: 0x4a4e50, black: 0x141414 }, { len, beam, tower, gunZ })]));
const boatOf = (len, beam, fb, tubes) => ship(() => torpedoBoat({ hull: 0x7a8288, deck: 0x6a6a62, upper: 0x8a9298, gun: 0x6a7278, black: 0x141414, boat: 0x9aa0a0 }, { len, beam, fb, tubes, twin50: false }));

import { buildSowSherman, buildSowChurchill, buildSowM8 } from './sow42Tanks.js';
import {
  buildFaSherman, buildFaShermanCmd, buildFaCalliope, buildFaWhizbang, buildFaKangaroo, buildFaGrant, buildFaPriest, buildFaSexton, buildFaAchilles,
  buildFaM3HT, buildFaM16, buildFaM3Cmd, buildFaCarrier, buildFaDaimler, buildFaHumber, buildFaM8,
  buildFaMkVI, buildFaStuart, buildFaChaffee, buildFaM19, buildFaCrusader, buildFaCrusaderAA, buildFaComet,
  buildFaChurchill, buildFaPershing, buildFaCenturion, buildFaHellcat, buildFaArcher, buildFaBishop,
} from './sow42TanksFA.js';
import {
  buildFa2pdr, buildFa6pdr, buildFa17pdr, buildFaBofors, buildFa37AA, buildFaM55, buildFaM1_37, buildFa90mm, buildFa120mm, buildFa25pdr, buildFa105, buildFaLongTom, buildFaLandMattress,
} from './sow42GunsFA.js';
import {
  buildFaT66, buildFaT66E2, buildFaT27, buildFaLvtA1, buildFaLvtA4, buildFaShermanDD, buildFaJB1, buildFaJB2, buildFaJB10,
  buildFaHermesA1, buildFaCorporalE, buildFaHermesC, buildFaFlyingBombAir, buildFaRocketAir,
} from './sow42NewFA.js';
import { buildFaSCR270, buildFaSCR584, buildFaCPS1 } from './sow42RadarFA.js';
import { buildFaMeteor, buildFaP80, buildFaVampire, buildFaMX324, buildFaXP79, buildFaRocketRam, buildFaLark, buildFaLark2, buildFaSkyhook, buildFaLarkFlight } from './sow42NewFA2.js';
import { buildFaBL12Rail, buildFaBL18Rail, buildFaM1920Rail, buildFaGB1, buildFaAzon, buildFaBat, buildFaLittleBoy, buildFaFatMan, buildFaMkIII } from './sow42NewFA3.js';
export const REG = {
  // motorized
  'Bedford QL': lorry({ length: 6.0, width: 2.39, color: OD, dark: OD_DK, camo: 1, bonnet: 'square', body: 'cargo', r: 0.48, axles: [4.6, 1.2] }),
  'GMC CCKW': lorry({ length: 6.9, width: 2.24, color: OD, dark: OD_DK, camo: 1, bonnet: 'round', body: 'cargo', r: 0.46, axles: [5.4, 1.75, 0.65] }),
  'Dodge WC-62': lorry({ length: 5.7, width: 2.1, color: OD, dark: OD_DK, camo: 1, bonnet: 'square', body: 'cargo', r: 0.44, axles: [4.4, 1.55, 0.55] }),
  // mechanized
  'Universal Carrier': buildFaCarrier,
  'M3 half-track': buildFaM3HT,
  'Kangaroo': buildFaKangaroo,
  // armoured cars
  'Daimler armoured car': buildFaDaimler,
  'Humber armoured car': buildFaHumber,
  'M8 Greyhound': buildFaM8,
  // tanks
  'Light Tank Mk VI': buildFaMkVI,
  'M3 Stuart': buildFaStuart,
  'M24 Chaffee': buildFaChaffee,
  'Crusader III': buildFaCrusader,
  'M4 Sherman': buildFaSherman,
  'Comet': buildFaComet,
  'Churchill': buildFaChurchill,
  'M26 Pershing': buildFaPershing,
  'Centurion Mk I': buildFaCenturion,
  // tank destroyers and self-propelled guns
  'Archer': buildFaArcher,
  'M10 Achilles': buildFaAchilles,
  'M18 Hellcat': buildFaHellcat,
  'Bishop': buildFaBishop,
  'M7 Priest': buildFaPriest,
  'Sexton': buildFaSexton,
  // rockets
  'Land Mattress': buildFaLandMattress,
  'T34 Calliope': buildFaCalliope,
  'T40 Whizbang': buildFaWhizbang,
  'T66 launcher': buildFaT66,
  'T66E2 launcher': buildFaT66E2,
  'T27 Xylophone': buildFaT27,
  // amphibious tanks
  'LVT(A)-1': buildFaLvtA1,
  'LVT(A)-4': buildFaLvtA4,
  'M4 Sherman DD': buildFaShermanDD,
  // flying bombs and ballistic rockets (on their launchers, and in flight)
  'JB-1 Bat': buildFaJB1,
  'JB-2 Loon': buildFaJB2,
  'JB-10': buildFaJB10,
  'Hermes A-1': buildFaHermesA1,
  'Corporal E': buildFaCorporalE,
  'Hermes C': buildFaHermesC,
  'Flying bomb in flight': buildFaFlyingBombAir,
  'Ballistic rocket in flight': buildFaRocketAir,
  // jet fighters, rocket interceptors, vertical-launch interceptors (sow42NewFA2.js)
  'Gloster Meteor F.1': buildFaMeteor,
  'P-80A Shooting Star': buildFaP80,
  'Vampire F.1': buildFaVampire,
  'MX-324': buildFaMX324,
  'XP-79': buildFaXP79,
  'Rocket Ram (planned)': buildFaRocketRam,
  'Lark manned interceptor (planned)': buildFaLark,
  'Lark II interceptor (planned)': buildFaLark2,
  'Skyhook interceptor (planned)': buildFaSkyhook,
  'Lark in flight': buildFaLarkFlight,
  // railway guns and glide bombs (sow42NewFA3.js)
  'BL 12-inch railway howitzer': buildFaBL12Rail,
  'BL 18-inch railway howitzer': buildFaBL18Rail,
  '14-inch M1920 railway gun': buildFaM1920Rail,
  'GB-1 glide bomb': buildFaGB1,
  'Azon VB-1': buildFaAzon,
  'Bat glide bomb': buildFaBat,
  'Little Boy': buildFaLittleBoy,
  'Fat Man': buildFaFatMan,
  'Mk III': buildFaMkIII,
  // artillery and guns
  'Ordnance QF 25-pounder': buildFa25pdr,
  'M2A1 105 mm': buildFa105,
  '155 mm Long Tom': buildFaLongTom,
  '2-pounder': buildFa2pdr,
  '6-pounder': buildFa6pdr,
  '17-pounder': buildFa17pdr,
  // air defence
  'Bofors 40 mm': buildFaBofors,
  'M16 MGMC': buildFaM16,
  'Crusader AA': buildFaCrusaderAA,
  'M55 quad .50 trailer': buildFaM55,
  'M1 37 mm': buildFaM1_37,
  'M19 GMC': buildFaM19,
  // radar stations
  'SCR-270': buildFaSCR270,
  'SCR-584': buildFaSCR584,
  'AN/CPS-1': buildFaCPS1,
  'QF 3.7-inch': buildFa37AA,
  'M1 90 mm': buildFa90mm,
  'M2 120 mm': buildFa120mm,
  // coastal batteries
  '6-inch BL battery': buildBritBattery,
  '8-inch casemate': buildUsGunCasemate,
  '16-inch battery': buildUsBattery,
  // aircraft
  'Hurricane': buildBrHurricane,
  'P-47 Thunderbolt': buildUsP47,
  'P-51 Mustang': buildUsP51,
  'A-20 Boston': buildBrBoston,
  'B-26 Marauder': buildB26,
  'Mosquito': plane('mosquito', { len: 13.6, span: 16.5, engines: [0.3], fat: 0.62, chord: 1.6, r: 1.65, nose: 'solid' }),
  'Wellington': buildBrWellington,
  'B-17 Flying Fortress': buildB17,
  'Lancaster': plane('lancaster', { len: 21.1, span: 31.1, engines: [0.22, 0.42], fat: 1.0, chord: 2.6, r: 1.7, nose: 'stepped', fins: 2 }),
  'SB2C Helldiver': buildUsHelldiver,
  'TBF Avenger': buildUsAvenger,
  'F6F Hellcat (bomb)': plus(buildF6F, () => [P.cyl(0.25, 0.25, 1.8, { y: 1.3, z: 0.4, rx: Math.PI / 2, color: 0x4a4c48 }, 10), P.box(0.06, 0.3, 0.3, { y: 1.55, z: 0.4, color: DARK })]), // a 1,000 lb bomb on the centreline
  'C-47 Dakota': buildUsC47,
  'C-46 Commando': plane('c46', { len: 23.3, span: 32.9, engines: [0.28], fat: 1.25, chord: 2.6, r: 2.0, nose: 'solid' }),
  'C-54 Skymaster': plane('c54', { len: 28.6, span: 35.8, engines: [0.22, 0.45], fat: 1.25, chord: 2.8, r: 2.0, nose: 'solid' }),
  'Westland Lysander': plane('lysander', { len: 9.3, span: 15.2, noseEngine: true, fat: 0.6, chord: 1.2, r: 1.5, nose: 'solid', wing: 'high', struts: true, gear: true }),
  'Piper L-4 Grasshopper': plane('l4', { len: 6.8, span: 10.7, noseEngine: true, fat: 0.45, chord: 0.9, r: 0.95, blades: 2, nose: 'solid', wing: 'high', struts: true, gear: true }),
  'F-5 Lightning': buildUsF5,
  'Short Sunderland': plane('sunderland', { len: 26.0, span: 34.4, engines: [0.2, 0.42], fat: 1.4, chord: 3.0, r: 1.7, nose: 'solid', wing: 'high', boat: true }),
  'PBY Catalina': plane('pby', { len: 19.5, span: 31.7, engines: [0.15], fat: 0.9, chord: 2.2, r: 1.6, nose: 'glazed', wing: 'high', boat: true }),
  'PB4Y Liberator': plane('pb4y', { len: 20.6, span: 33.5, engines: [0.2, 0.42], fat: 1.05, chord: 2.4, r: 1.75, nose: 'glazed', wing: 'high', fins: 2 }),
  // command
  'M3 command half-track': commandGround(buildFaM3Cmd, [2.43, -1.6, 1.3, 1.6]),
  'M3 Grant command tank': commandGround(buildFaGrant, [2.17, -2.0, 1.4, 0.9]),
  'Sherman command tank': commandGround(buildFaShermanCmd, [1.96, -2.0, 1.5, 1.1]),
  'Group HQ flight (Dakota)': commandAir(buildBrDakota),
  'C-47 command flight': commandAir(buildUsC47),
  'B-17 command flight': commandAir(buildB17),
  // light craft and escorts
  'Vosper MTB': buildVosperMTB,
  'Elco PT boat': buildElcoPT,
  'Fairmile D': boatOf(35.0, 6.4, 2.2, [[-1.5, 6], [1.5, 6]]),
  'River-class frigate': buildRiver,
  'Algerine minesweeper': buildAlgerine,
  'Buckley-class destroyer escort': buildBuckley,
  'Tribal class': buildTribal,
  'T-class': destroyer({ len: 110.6, beam: 10.9, fb: 5, draft: 3.5, guns: [42, 34, -34, -42], funnels: [2], cal: 0.13, tubes: [-14] }),
  'Fletcher': buildFletcher,
  'S-class': subOf(66.1, 7.2, [8, 3.6, 4], 9),
  'T-class submarine': buildTClass,
  'Gato': buildGato,
  // big ships
  'Dido': buildDido,
  'County class': buildCounty,
  'Baltimore': buildBaltimore,
  'USS Texas': buildTexas,
  'King George V': buildKGV,
  'Iowa': buildIowa,
  'Casablanca escort carrier': buildCasablanca,
  'Illustrious': buildIllustrious,
  'Essex': buildEssex,
  'HMS Nelson (flagship)': capital({ len: 216.4, beam: 32.3, fb: 8.5, draft: 9.1, bow: 'straight', plane: false, main: { w: 12, h: 5, d: 13, barrels: 3, len: 17, cal: 0.42 }, fore: [78, 62, 46], aft: [], bridgeZ: 22, funnelZ: 2, funnelR: 4.4, sec: [-30, -46], secTurret: true, flak: [10, -10] }),
  'USS Baltimore (flagship)': buildBaltimore,
  'HMS Duke of York (flagship)': buildKGV,
};
