// German aircraft for State of War: 1942's research tree, swept from cross-sections (airKit.js) like
// bombers.js's piston bombers, metres, nose toward +z, each with its propellers (ww2Aircraft mountMulti).
// One generator, so each type keeps its own look:
//   nose     'glazed' (the He 111's all-glass bullet), 'stepped' (a glass nose and the cockpit stepped
//            above it, Ju 88 / Do 217), 'solid' (a solid nose, the cockpit glazing on top)
//   fins     1, or 2 (end plates on the tailplane, Do 217)
//   wing     'low' | 'mid' | 'high', struts (a high wing's V struts down to the fuselage), gear (fixed legs)
//   floats   two big floats under the wing (He 115); boat: a deep flying-boat hull with floats at the tips
//   booms    twin booms from the engines to the tail, the crew in a short glazed pod (Fw 189)
//   nose engine (Ju 352, Storch); pylon: the engines in one nacelle on a pylon over the wing (Do 18)
//   Me 410 · He 111 · Do 217 · He 115 · Ju 352 · Me 323 · Storch · Fw 189 · Do 18 · Fw 200 · BV 222 · Fw 58
// and the variants of Cold Steel's: Ju 87 C (the arrester hook), Ju 88 A-17 (two torpedoes), the Fw 200
// command flight (the aerial masts).
import * as THREE from 'three';
import { P, merge, pair } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';
import { body, surface, fin } from './airKit.js';
import { mountMulti, buildFjJu87 } from './ww2Aircraft.js';
import { buildJu88 } from './bombers.js';

const GLASS = 0x1b2126;
const DARK = 0x2a2c28;
const HOLE = 0x141414;
const RLM = 0x5a6248;
const C = { camo: 1 };
const M = (parts) => merge(parts.flat(Infinity));
const along = (secs, at) => {
  let i = 0;
  while (i < secs.length - 2 && at > secs[i + 1][0]) i++;
  const a = secs[i], b = secs[i + 1], k = Math.min(1, Math.max(0, (at - a[0]) / (b[0] - a[0] || 1)));
  return a.map((v, j) => v + (b[j] - v) * k);
};

export function plane(key, o) {
  const { len, span, engines = [], noseEngine = false, pylon = false, fat = 0.8, chord = 2.0, r = 1.7, blades = 3,
    nose = 'stepped', fins = 1, wing = 'low', struts = false, gear = false, floats = false, boat = false, booms = false, biplane = false } = o;
  const L = len / 2, H = span / 2, y0 = 2.4, c = { color: RLM, ...C };
  const deep = boat ? 1.6 : 1;
  const wy = wing === 'high' ? y0 + fat * deep * 0.9 : wing === 'mid' ? y0 : y0 - fat * 0.4;
  const zw = L * (booms ? 0.25 : 0.12);
  const wingSecs = [[fat * 0.7, wy, zw, chord, chord * 0.13], [H * 0.4, wy + 0.12, zw - 0.2, chord * 0.82, chord * 0.1], [H, wy + 0.4, zw - 0.7, chord * 0.38, 0.06]];
  const nac = engines.map((f) => {
    const ex = H * f, [, y, z, hc] = along(wingSecs, ex);
    return { ex, y: y - 0.05, f: z + hc + 1.0, z, hc };
  });
  const tailZ = -L + 1.0;
  const geo = () => {
    const parts = [];
    // the fuselage (a short pod for twin booms)
    const fl = booms ? L * 0.55 : L;
    const tailEnd = booms ? -fl * 0.6 : -L + 0.3;
    parts.push(body([[fl, y0, 0.1, 0.1], [fl - 0.8, y0, fat * 0.65, fat * 0.7 * deep], [fl - 2.5, y0, fat, fat * 1.05 * deep], [0, y0 + 0.05, fat, fat * 1.1 * deep, 2.6],
      ...(booms ? [[tailEnd, y0 + 0.1, fat * 0.5, fat * 0.6]] : [[-L * 0.55, y0 + 0.25, fat * 0.55, fat * 0.7 * Math.sqrt(deep)], [tailEnd, y0 + 0.45, 0.15, 0.22]])], c));
    if (nose === 'glazed') parts.push(body([[fl + 0.03, y0, 0.08, 0.08], [fl - 0.6, y0, fat * 0.6, fat * 0.66], [fl - 2.0, y0 + 0.05, fat * 0.92, fat * 0.98]], { color: GLASS }));
    if (nose === 'stepped') parts.push(body([[fl + 0.02, y0, 0.06, 0.06], [fl - 0.5, y0, fat * 0.5, fat * 0.55], [fl - 1.0, y0, fat * 0.62, fat * 0.68]], { color: GLASS }));
    if (nose !== 'glazed') parts.push(body([[fl - 1.6, y0 + fat * 0.85 * deep, 0.05, 0.05], [fl - 2.2, y0 + fat * 1.02 * deep, fat * 0.6, 0.3], [fl - 3.4, y0 + fat * 1.05 * deep, fat * 0.6, 0.3], [fl - 4.0, y0 + fat * 0.9 * deep, 0.2, 0.1]], { color: GLASS }));
    if (noseEngine) parts.push(body([[fl + 0.4, y0, fat * 0.55, fat * 0.55], [fl - 0.6, y0, fat * 0.85, fat * 0.85]], c), P.cyl(fat * 0.5, fat * 0.5, 0.02, { y: y0, z: fl + 0.41, rx: Math.PI / 2, color: HOLE }, 14));
    // the wing, the engines (a biplane: the upper wing on its struts, a little forward)
    parts.push(...pair((s) => surface(wingSecs.map(([x, ...v]) => [s * x, ...v]), c)));
    if (biplane) {
      parts.push(...pair((s) => surface(wingSecs.map(([x, y, z, ...v]) => [s * x, y + 1.6, z + 0.3, ...v]), c)));
      parts.push(...pair((s) => [0.35, 0.75].flatMap((k) => { const [, y, z] = along(wingSecs, H * k); // wing to wing, wherever the dihedral puts them
        return [0.35, -0.35].map((dz) => P.box(0.06, 1.7, 0.06, { x: s * H * k, y: y + 0.8, z: z + dz + 0.15, color: DARK })); })).flat());
    }
    parts.push(...pair((s) => nac.map(({ ex, y, f, z, hc }) => [
      body([[f, y, 0.5, 0.5], [f - 0.4, y, 0.62, 0.62], [z - hc * 0.5, y, 0.5, 0.55], [z - hc * 1.1, y, 0.12, 0.15]], { x: s * ex, ...c }),
      P.cyl(0.45, 0.45, 0.02, { x: s * ex, y, z: f + 0.005, rx: Math.PI / 2, color: HOLE }, 14),
    ])));
    if (pylon) parts.push( // one nacelle on a pylon over the wing, a propeller at each end
      P.box(0.3, 1.0, chord, { y: wy + 0.6, z: zw, color: RLM, ...C }),
      body([[zw + chord + 1.2, wy + 1.3, 0.5, 0.5], [zw + chord, wy + 1.3, 0.62, 0.62], [zw - chord, wy + 1.3, 0.62, 0.62], [zw - chord - 1.2, wy + 1.3, 0.5, 0.5]], c));
    // the tail
    const tz = booms ? -L + 1.6 : tailZ;
    const tspan = booms ? H * engines[0] : H * 0.3;
    const kt = booms ? 1 : Math.max(0.55, Math.min(1, len / 11));
    parts.push(...pair((s) => surface([[s * 0.15, y0 + 0.45 * kt, tz + 0.2 * kt, 1.1 * kt, 0.15 * kt], [s * tspan, y0 + 0.45 * kt, tz - 0.4 * kt, 0.55 * kt, 0.06 * kt]], c)));
    if (fins === 2 || booms) {
      for (const s of [-1, 1]) parts.push(fin([[y0 - 0.3, tz, 1.2, 0.1, s * tspan], [y0 + 1.5, tz - 0.2, 0.9, 0.08, s * tspan], [y0 + 2.0, tz - 0.3, 0.5, 0.05, s * tspan]], c));
    } else { // the fin in proportion: a 6 m fighter's stands about 1 m over the fuselage, a bomber's 2.5 m
      const k = Math.max(0.45, Math.min(1, len / 14)), hf = Math.max(0.85, Math.min(2.6, len * 0.13)); // hf: its height over the fuselage
      parts.push(fin([[y0 + 0.4 * k, -L + 1.4 * k, 1.5 * k, 0.14 * k], [y0 + fat + hf * 0.6, -L + 0.9 * k, 1.0 * k, 0.1 * k], [y0 + fat + hf, -L + 0.7 * k, 0.5 * k, 0.06 * k]], c));
    }
    if (booms) for (const { ex, y, z } of nac) for (const s of [-1, 1]) parts.push(body([[z, y, 0.45, 0.5], [tz + 0.6, y0 + 0.3, 0.25, 0.3], [tz - 0.6, y0 + 0.35, 0.15, 0.2]], { x: s * ex, ...c }));
    // floats, struts, gear
    if (floats) for (const { ex, z } of nac) for (const s of [-1, 1]) {
      parts.push(body([[z + 4.5, 0.55, 0.08, 0.08], [z + 3.2, 0.6, 0.45, 0.4], [z - 2.0, 0.6, 0.45, 0.4], [z - 4.0, 0.7, 0.08, 0.1]], { x: s * ex, ...c }));
      parts.push(P.box(0.1, wy - 0.9, 0.12, { x: s * ex, y: (wy + 0.9) / 2, z: z + 0.8, color: DARK }), P.box(0.1, wy - 0.9, 0.12, { x: s * ex, y: (wy + 0.9) / 2, z: z - 0.8, color: DARK }));
    }
    if (boat) for (const s of [-1, 1]) {
      const [, y, z] = along(wingSecs, H * 0.85);
      parts.push(body([[z + 1.2, y - 1.6, 0.06, 0.06], [z + 0.6, y - 1.6, 0.3, 0.25], [z - 0.8, y - 1.6, 0.3, 0.25], [z - 1.4, y - 1.6, 0.06, 0.08]], { x: s * H * 0.85, ...c }));
      parts.push(P.box(0.1, 1.75, 0.12, { x: s * H * 0.85, y: y - 0.8, z, color: DARK }));            // the strut, float to wing
    }
    if (struts) for (const s of [-1, 1]) {
      const [, y, z] = along(wingSecs, H * 0.4);
      for (const dz of [0.4, -0.4]) {
        const a = new THREE.Vector3(s * fat * 0.8, y0 - fat * 0.8, zw + dz), b = new THREE.Vector3(s * H * 0.4, y, z + dz);
        const m = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a);
        parts.push(P.box(0.06, d.length(), 0.08, { x: m.x, y: m.y, z: m.z, rz: -Math.atan2(d.x, d.y), color: RLM }));
      }
    }
    if (gear) for (const s of [-1, 1]) { // a leg from under the fuselage out and down to the wheel's hub
      const a = new THREE.Vector3(s * fat * 0.45, y0 - fat * 0.9, zw + 1.0), w = new THREE.Vector3(s * (fat * 1.1 + 0.25), 0.32, zw + 1.0);
      const m = a.clone().add(w).multiplyScalar(0.5), d = w.clone().sub(a);
      parts.push(P.box(0.08, d.length() + 0.1, 0.1, { x: m.x, y: m.y, z: m.z, rz: -Math.atan2(d.x, d.y), color: DARK }));
      parts.push(P.cyl(0.32, 0.32, 0.14, { x: w.x, y: w.y, z: w.z, rz: Math.PI / 2, color: 0x1f201c, surf: 'rubber' }, 12));
    }
    return M(parts);
  };
  const props = [
    ...pair((s) => nac.map(({ ex, y, f }) => [s * ex, y, f + 0.1])).flat(),
    ...(noseEngine ? [[0, y0, (booms ? L * 0.55 : L) + 0.45]] : []),
    ...(pylon ? [[0, wy + 1.3, zw + chord + 1.3], [0, wy + 1.3, zw - chord - 1.3]] : []),
  ];
  return (mats) => mountMulti(key, mats, geo, { props, blades, r, door: [0, y0 - fat, zw] });
}

export const buildSowMe410 = plane('me410', { len: 12.5, span: 16.4, engines: [0.32], fat: 0.62, chord: 1.6, r: 1.7, nose: 'solid' });
export const buildSowHe111 = plane('he111', { len: 16.4, span: 22.6, engines: [0.3], fat: 0.85, chord: 2.3, r: 1.75, nose: 'glazed' });
export const buildSowDo217 = plane('do217', { len: 18.2, span: 19.0, engines: [0.32], fat: 0.8, chord: 1.9, r: 1.8, nose: 'stepped', fins: 2 });
export const buildSowHe115 = plane('he115', { len: 17.3, span: 22.3, engines: [0.3], fat: 0.7, chord: 2.1, r: 1.6, nose: 'glazed', wing: 'mid', floats: true });
export const buildSowJu352 = plane('ju352', { len: 24.6, span: 34.2, engines: [0.3], noseEngine: true, fat: 1.3, chord: 2.8, r: 1.8, nose: 'solid' });
export const buildSowMe323 = plane('me323', { len: 28.2, span: 55.2, engines: [0.18, 0.36, 0.54], fat: 1.8, chord: 3.5, r: 1.6, nose: 'solid', wing: 'high', gear: true });
export const buildSowStorch = plane('storch', { len: 9.9, span: 14.25, noseEngine: true, fat: 0.5, chord: 1.1, r: 1.3, blades: 2, nose: 'solid', wing: 'high', struts: true, gear: true });
export const buildSowFw189 = plane('fw189', { len: 12.0, span: 18.4, engines: [0.2], fat: 0.6, chord: 1.6, r: 1.4, blades: 2, nose: 'glazed', booms: true });
export const buildSowDo18 = plane('do18', { len: 19.4, span: 23.7, pylon: true, fat: 0.8, chord: 2.2, r: 1.6, nose: 'solid', wing: 'high', boat: true });
export const buildSowFw200 = plane('fw200', { len: 23.5, span: 32.9, engines: [0.2, 0.42], fat: 1.05, chord: 2.7, r: 1.7, nose: 'solid' });
export const buildSowBv222 = plane('bv222', { len: 37.0, span: 46.0, engines: [0.14, 0.28, 0.42], fat: 1.5, chord: 3.6, r: 1.7, nose: 'solid', wing: 'high', boat: true });
export const buildSowFw58 = plane('fw58', { len: 14.1, span: 21.0, engines: [0.25], fat: 0.65, chord: 1.5, r: 1.3, blades: 2, nose: 'glazed' });

// ---------------------------------------------------------------- variants of Cold Steel's types

const plus = (build, extra) => (mats) => { const r = build(mats); meshAdder(r.root)(M(extra()), mats.body); return r; };
export const buildSowJu87C = plus(buildFjJu87, () => [P.box(0.06, 0.06, 1.4, { y: 1.85, z: -4.6, rx: 0.35, color: DARK })]);   // the arrester hook
export const buildSowJu88A17 = plus(buildJu88, () => pair((s) => [                                                                   // two torpedoes under the wing roots
  P.cyl(0.27, 0.27, 5.0, { x: s * 1.5, y: 1.35, z: 0.8, rx: Math.PI / 2, color: 0x4a4c48 }, 12),
  P.box(0.08, 0.4, 0.3, { x: s * 1.5, y: 1.7, z: 0.8, color: DARK }),
]));
export const buildSowFw200Cmd = plus(buildSowFw200, () => [0, 4, -5].map((z) => P.box(0.06, 1.2, 0.06, { y: 4.0, z, color: DARK })));  // the command flight's aerial masts
