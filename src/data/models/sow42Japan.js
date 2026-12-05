// The Pan-Asian doctrine (the Imperial Japanese Army and Navy) for State of War: 1942's research tree: every stage a
// different, improved machine. REG maps the tree's names (tools/units3d/own_plan.json) to builders: Cold Steel's own
// models, variants of them, and new ones from sow42Kit.js at their real dimensions.
import * as THREE from 'three';
import { P, merge, pair } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';
import { tank, car, towed, plane, capital, destroyer, kmCarrier, battery } from './sow42Kit.js';
import { lorry } from './ww2Armour.js';
import { heavyAA } from './ww2AirDefence.js';
import { commandGround, commandAir } from './sow42Command.js';
import { KIT } from './ships1945.js';
import { buildJpChiNu, buildJpHoI, buildJpHoHa, buildJpHaTo, buildJpType88 } from './jp45.js';
import { buildJpChiHa, buildJpHaGo, buildJpHoNi, buildJpType91, buildJpType98, buildJpIsuzu, buildJpRocket } from './pacific45.js';
import * as SL from './sow42TanksSL.js';
import * as G from './sow42GunsSL.js';
import * as NSL from './sow42NewSL.js';
import * as NSL2 from './sow42NewSL2.js';
import * as NSL3 from './sow42NewSL3.js';
import * as RSL from './sow42RadarSL.js';
import { buildJpZero, buildJpVal, buildJpKi84, buildJpSaiun, buildJpJill, buildJpKi57, buildUsC47 } from './ww2Aircraft.js';
import { buildJpKi48, buildJpG4M } from './bombers.js';
import { buildKagero, buildKaibokan, buildTakao, buildYamato, buildB1, buildShokaku, buildGyoraitei, buildAgano, buildTaiyo } from './ships1945.js';

const JP = 0x6f6a44, JP_DK = 0x56522f, STEEL = 0x2b2d28, DARK = 0x2a2c28;
const plus = (build, extra) => (mats) => { const r = build(mats); meshAdder(r.root.children[0] || r.root)(merge(extra()), mats.body); return r; };
const scaled = (build, k) => (mats) => { const r = build(mats); r.root.scale.setScalar(k); return r; };
const { submarine, sub, torpedoBoat, ship } = KIT;
const IJN = { hull: 0x727670, upper: 0x7e827c, gun: 0x62665f, deck: 0x7a6a50, black: 0x141414, boat: 0x8a8e8a };
const subOf = (len, beam, tower, gunZ, hangar = false) => sub(() => merge([submarine(IJN, { len, beam, tower, gunZ, hangar })]));
const boatOf = (len, beam, fb, tubes) => ship(() => torpedoBoat(IJN, { len, beam, fb, tubes, twin50: false }));
const CHIHE = { len: 5.73, w: 2.33, h: 1.55, style: 'boxy', gear: { kind: 'bogie', wheels: 6, r: 0.28, rollers: 3, track: 0.33 } };
const rails = (n, len, y, z) => merge(Array.from({ length: n }, (_, k) => P.box(0.14, 0.1, len, { x: (k - (n - 1) / 2) * 0.24, y, z, rx: -0.4, color: STEEL })));

export const REG = {
  // motorized
  'Type 94 truck': lorry({ length: 5.4, width: 1.9, color: JP, dark: JP_DK, camo: 1, bonnet: 'square', body: 'cargo', r: 0.42, axles: [4.1, 1.3, 0.45] }),
  'Isuzu Type 97': buildJpIsuzu,
  'Type 1 Ho-Ki': SL.buildSlHoKi,
  // mechanized
  'Type 98 So-Da': SL.buildSlSoDa,
  'Type 1 Ho-Ha': SL.buildSlHoHa,
  'Type 1 Ho-Ki armoured': SL.buildSlHoKiArmoured,
  // armoured cars
  'Sumida Type 91': SL.buildSlSumida,
  'Type 93': SL.buildSlType93,
  'Type 2 Ke-To': SL.buildSlKeTo,
  // tanks
  'Type 94 tankette': SL.buildSlType94,
  'Type 95 Ha-Go': SL.buildSlHaGo,
  'Type 98 Ke-Ni': SL.buildSlKeNi,
  'Type 89 I-Go': SL.buildSlIGo,
  'Type 97 Chi-Ha': SL.buildSlChiHa,
  'Type 1 Chi-He': SL.buildSlChiHe,
  'Type 3 Chi-Nu': SL.buildSlChiNu,
  'Type 4 Chi-To': SL.buildSlChiTo,
  'Type 5 Chi-Ri': SL.buildSlChiRi,
  // tank destroyers and self-propelled guns
  'Type 1 Ho-Ni I': SL.buildSlHoNi1,
  'Type 3 Ho-Ni III': SL.buildSlHoNi3,
  'Type 5 Na-To': SL.buildSlNaTo,
  'Type 1 Ho-I': SL.buildSlHoI,
  'Type 4 Ho-Ro': SL.buildSlHoRo,
  'Type 4 Ha-To': SL.buildSlHaTo,
  // rockets
  'Type 4 20 cm rocket': G.buildSlT4Rocket20,
  'Type 10 rocket on Isuzu': G.buildSlType10Isuzu,
  'Type 4 40 cm rocket': SL.buildSlRocket40,
  'Type 4 30 cm rocket': NSL.buildSlT4Rocket30,
  'Type 4 rocket half-track': NSL.buildSlRocketHalfTrack,
  'Type 5 rocket tank': NSL.buildSlRocketTank,
  // amphibious tanks
  'Type 2 Ka-Mi': NSL.buildSlKaMi,
  'Type 3 Ka-Chi': NSL.buildSlKaChi,
  'Type 5 To-Ku': NSL.buildSlToKu,
  // flying bombs and ballistic rockets
  'Type 4 flying bomb': NSL.buildSlFlyingBomb4,
  'Type 5 flying bomb': NSL.buildSlFlyingBomb5,
  'Type 6 flying bomb': NSL.buildSlFlyingBomb6,
  'Type 5 rocket': NSL.buildSlRocket5,
  'Type 6 rocket': NSL.buildSlRocket6,
  'Type 7 rocket': NSL.buildSlRocket7,
  'Flying bomb in flight': NSL.buildSlFlyingBombFlight,
  'Ballistic rocket in flight': NSL.buildSlRocketFlight,
  // jet fighters, rocket interceptors, vertical interceptors
  'Kikka': NSL2.buildSlKikka,
  'Ki-201 Karyu': NSL2.buildSlKaryu,
  'Kikka-Kai (planned)': NSL2.buildSlKikkaKai,
  'J8M Shusui': NSL2.buildSlShusui,
  'Ki-200': NSL2.buildSlKi200,
  'J8M2 Shusui': NSL2.buildSlShusui2,
  'Shinryu vertical interceptor (planned)': NSL2.buildSlShinryu1,
  'Shinryu II vertical interceptor (planned)': NSL2.buildSlShinryu2,
  'Shinryu III vertical interceptor (planned)': NSL2.buildSlShinryu3,
  'Shinryu in flight': NSL2.buildSlShinryuFlight,
  'Type 90 24 cm railway gun': NSL3.buildSlRailgun90,
  'Type 3 28 cm railway gun (planned)': NSL3.buildSlRailgun3,
  'Type 5 41 cm railway gun (planned)': NSL3.buildSlRailgun5,
  'I-Go-1-B': NSL3.buildSlIGo1B,
  'I-Go-1-A': NSL3.buildSlIGo1A,
  'Ke-Go guided bomb': NSL3.buildSlKeGo,
  'Ni-Go bomb (planned)': NSL3.buildSlNiGo,
  'F-Go bomb (planned)': NSL3.buildSlFGo,
  'Ni-Go II (planned)': NSL3.buildSlNiGo2,
  // anti-tank guns
  'Type 94 37 mm': G.buildSlT94At,
  'Type 1 47 mm': G.buildSlT1At,
  'Type 90 75 mm': G.buildSlT90,
  // air defence
  'Type 98 20 mm': G.buildSlT98Aa,
  'Type 96 25 mm': G.buildSlT96Aa,
  'Type 98 Ta-Se': SL.buildSlTaSe,
  'Type 4 40 mm': G.buildSlT4Aa40,
  'Type 98 20 mm on Type 94 truck': G.buildSlT98Truck,
  'Ta-Ha': SL.buildSlTaHa,
  // radar
  'Type 11 radar': RSL.buildSlType11Radar,
  'Tachi-6': RSL.buildSlTachi6,
  'Tachi-7': RSL.buildSlTachi7,
  'Type 88 75 mm': G.buildSlT88,
  'Type 99 88 mm': G.buildSlT99,
  'Type 3 12 cm': G.buildSlT3_12,
  // artillery
  'Type 91 105 mm': G.buildSlT91,
  'Type 96 150 mm': G.buildSlT96How,
  'Type 45 240 mm': SL.buildSlType45,
  // coastal batteries
  '14 cm coastal gun': battery({ w: 4.2, h: 2.6, d: 4.6, barrels: 1, len: 7, cal: 0.14 }, 3),
  '15 cm Type 96 coastal gun': battery({ w: 5, h: 3, d: 5.6, barrels: 1, len: 8, cal: 0.15 }, 3.6),
  '30 cm turret battery': battery({ w: 12, h: 4.8, d: 13, barrels: 2, len: 16, cal: 0.34, ears: true }, 7),
  // aircraft
  'A6M Zero': buildJpZero,
  'Ki-61 Hien': plane('ki61', { len: 8.9, span: 12.0, noseEngine: true, fat: 0.55, chord: 1.2, r: 1.5, nose: 'solid' }),
  'Ki-84 Hayate': buildJpKi84,
  'D3A Val': buildJpVal,
  'Ki-48': buildJpKi48,
  'Ki-67 Hiryu': plane('ki67', { len: 18.7, span: 22.5, engines: [0.28], fat: 0.75, chord: 2.0, r: 1.8, nose: 'glazed' }),
  'G3M': plane('g3m', { len: 16.5, span: 25.0, engines: [0.26], fat: 0.7, chord: 2.3, r: 1.7, nose: 'solid', fins: 2 }),
  'G4M Betty': buildJpG4M,
  'G8N Renzan': plane('g8n', { len: 23.0, span: 32.5, engines: [0.22, 0.44], fat: 1.1, chord: 2.7, r: 1.8, nose: 'glazed' }),
  'B5N Kate': plus(plane('b5n', { len: 10.3, span: 15.5, noseEngine: true, fat: 0.6, chord: 1.4, r: 1.5, nose: 'solid' }), () => [P.cyl(0.23, 0.23, 4.5, { y: 1.55, z: 0.2, rx: Math.PI / 2, color: 0x4a4c48 }, 12), P.box(0.1, 0.25, 0.5, { y: 1.8, z: 0.2, color: DARK })]), // the torpedo on its rack
  'B6N Jill': buildJpJill,
  'B7A Ryusei': plane('b7a', { len: 11.5, span: 14.4, noseEngine: true, fat: 0.62, chord: 1.35, r: 1.6, nose: 'solid' }),
  'Ki-57': buildJpKi57,
  'L2D': buildUsC47,
  'Ki-49 transport': plane('ki49', { len: 16.8, span: 20.4, engines: [0.28], fat: 0.85, chord: 2.0, r: 1.7, nose: 'solid' }),
  'Ki-15': plane('ki15', { len: 8.7, span: 12.0, noseEngine: true, fat: 0.55, chord: 1.2, r: 1.4, nose: 'solid', gear: true }),
  'Ki-46': plane('ki46', { len: 11.0, span: 14.7, engines: [0.3], fat: 0.55, chord: 1.4, r: 1.5, nose: 'solid' }),
  'C6N Saiun': buildJpSaiun,
  'H6K': plane('h6k', { len: 25.6, span: 40.0, engines: [0.16, 0.34], fat: 1.1, chord: 2.8, r: 1.7, nose: 'solid', wing: 'high', boat: true }),
  'H8K': plane('h8k', { len: 28.1, span: 38.0, engines: [0.18, 0.38], fat: 1.4, chord: 3.0, r: 1.8, nose: 'solid', wing: 'high', boat: true }),
  'Q1W Tokai': plane('q1w', { len: 12.1, span: 16.0, engines: [0.28], fat: 0.6, chord: 1.5, r: 1.5, nose: 'glazed' }),
  // command
  'Type 97 command tank': commandGround(SL.buildSlChiHa, [1.52, -1.3, 1.3, 0.9]),
  'Type 1 Chi-He command': commandGround(SL.buildSlChiHe, [1.58, -1.5, 1.4, 1.0]),
  'Type 3 Chi-Nu command': commandGround(SL.buildSlChiNu, [1.58, -1.5, 1.4, 1.0]),
  'Air brigade staff flight (Ki-57)': commandAir(buildJpKi57),
  'Ki-48 command flight': commandAir(buildJpKi48),
  'Air division staff flight (G4M)': commandAir(buildJpG4M),
  // light craft and escorts
  'Gyoraitei': buildGyoraitei,
  'Type T-14': boatOf(15.0, 3.0, 1.2, [[0, -5]]),
  'Shinyo': boatOf(6.0, 1.7, 0.6, []),
  'Shimushu-class kaibokan': destroyer({ len: 77.7, beam: 9.1, fb: 4.2, draft: 3.1, guns: [26, -28, -34], funnels: [0], cal: 0.12 }),
  'Etorofu-class kaibokan': destroyer({ len: 77.7, beam: 9.1, fb: 4.2, draft: 3.1, guns: [26, -26, -32], funnels: [-2], cal: 0.12 }),
  'Ukuru-class kaibokan': buildKaibokan,
  'Fubuki': destroyer({ len: 118.4, beam: 10.4, fb: 5.2, draft: 3.2, guns: [46, -34, -44], funnels: [16, -2], tubes: [4, -16, -24] }),
  'Kagero': buildKagero,
  'Akizuki': destroyer({ len: 134.2, beam: 11.6, fb: 5.4, draft: 4.1, guns: [52, 44, -40, -50], funnels: [6], cal: 0.12, tubes: [-14] }),
  'Type A midget submarine': subOf(23.9, 1.9, [3, 1.4, 1], 2.4),
  'B1 type (I-15)': buildB1,
  'I-400': subOf(122, 12, [16, 5, 4], 20, true),
  // big ships
  'Agano': buildAgano,
  'Mogami': capital({ len: 200.6, beam: 20.2, fb: 7, draft: 6, bow: 'straight', main: { w: 7.6, h: 3.6, d: 9, barrels: 2, len: 11, cal: 0.22 }, fore: [76, 64, 52], aft: [-48, -60], bridgeZ: 36, funnelZ: 14, funnelR: 3.4, sec: [24, 8], flak: [0, -22] }),
  'Takao': buildTakao,
  'Kongo': capital({ len: 222, beam: 31, fb: 7.5, draft: 9.7, bow: 'straight', funnels: 2, main: { w: 11, h: 4.6, d: 12, barrels: 2, len: 16, cal: 0.38 }, fore: [80, 66], aft: [-56, -72], bridgeZ: 46, funnelZ: 20, funnelR: 3.6, sec: [], flak: [30, 0, -30] }),
  'Nagato': capital({ len: 224.9, beam: 34.6, fb: 8, draft: 9.5, bow: 'straight', main: { w: 13, h: 5.2, d: 14, barrels: 2, len: 18, cal: 0.45 }, fore: [82, 66], aft: [-56, -72], bridgeZ: 44, funnelZ: 16, funnelR: 4.6, sec: [], flak: [30, 0, -30] }),
  'Yamato': buildYamato,
  'Taiyo escort carrier': buildTaiyo,
  'Akagi': kmCarrier({ len: 260.7, beam: 31.3, fb: 8.5, draft: 8.7, islandZ: -10, bow: 'straight', down: true, twins: [60, 20] }),
  'Shokaku': buildShokaku,
  'Chokai (flagship)': buildTakao,
  'Oyodo (fleet flagship)': capital({ len: 192, beam: 16.6, fb: 7, draft: 6, bow: 'straight', main: { w: 8, h: 3.6, d: 9.5, barrels: 3, len: 10, cal: 0.16 }, fore: [66, 54], aft: [], bridgeZ: 38, funnelZ: 14, funnelR: 3.2, sec: [], flak: [0, -20, -40] }),
  'Yamato (fleet flagship)': buildYamato,
};
