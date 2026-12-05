// State of War: 1942's Pan-Asian (Imperial Japanese Army and Navy) early-warning radar stations, each from the real
// set's layout (z forward, y up, the ground at y = 0): the antenna arrays as their frames, dipole rows and reflector
// screens (the screen a solid plate so the array still reads at sprite size), their masts, turntables, huts and
// trailers. Static, one mesh each. No markings.
//   Type 11 radar  the Navy's Mark 1 Model 1 shore set: the big bedspring array turning on a short tower on its hut
//   Tachi-6        the Army's fixed set: the transmitting dipole curtain hung between two wooden masts, the
//                  operators' hut with its turning frame of receiving Yagis on the roof
//   Tachi-7        the Army's transportable set: the van on its two-axle trailer, jacks down, the turning dipole
//                  array on its mast over the roof, the generator trailer behind
import * as THREE from 'three';
import { P, part, merge, pair, grime } from '../units/geometry.js';
import { meshAdder } from './vehicleCommon.js';
import { STEEL, DARK, GLASS, WOOD, RUBBER, C } from './sow42Detail.js';

const BODY = 0x6a6a4a;
const CONCRETE = 0x8c8a80;  // (as 'deck': keeps its own colour)
const SCREEN = 0x44463e;    // the reflector screens
const PI = Math.PI;
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const camo = (color) => (color === BODY ? C : {});
const B = (o = {}) => ({ color: BODY, ...C, ...o });

/** A geometry built along z, set between points a and b. */
const orient = (g, a, b, color) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz))); g.rotateY(Math.atan2(dx, dz));
  return part(g, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, color, ...camo(color) });
};
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const beam = (a, b, w, h, color = BODY) => orient(new THREE.BoxGeometry(w, h, dist(a, b)), a, b, color);
const rod = (a, b, r, color = STEEL, n = 6) => orient(new THREE.CylinderGeometry(r, r, dist(a, b), n).rotateX(PI / 2), a, b, color);
const statics = (key, make, clean = 1, dirty = 0.2) => (mats) => {
  const root = new THREE.Group();
  meshAdder(root)(once(key, () => grime(merge(make()), clean, dirty, 0.8)), mats.body);
  return { root };
};

/**
 * A broadside dipole array facing +z, its centre at the origin: the frame w across and h high (box bars f thick,
 * the inner bars between the rows and columns), the reflector screen behind, cols × rows horizontal half-wave
 * dipoles on stand-offs in front, their feeder lines. Turned by tilt (back) and ry, set at `at`.
 */
function dipoleArray({ w, h, cols, rows, f = 0.12, at = [0, 0, 0], ry = 0, tilt = 0, screen = true, color = BODY }) {
  const cw = w / cols, rh = h / rows, parts = [];
  for (let i = 0; i <= cols; i++) parts.push(P.box(f, h + f, f, { x: -w / 2 + i * cw, color, ...camo(color) }));     // the uprights
  for (let j = 0; j <= rows; j++) parts.push(P.box(w + f, f, f, { y: -h / 2 + j * rh, color, ...camo(color) }));     // the rails
  if (screen) parts.push(P.box(w, h, 0.03, { z: -0.18, color: SCREEN }),
    ...Array.from({ length: rows * 2 + 1 }, (_, j) => P.box(w, 0.025, 0.03, { y: -h / 2 + (j * h) / (rows * 2), z: -0.15, color: STEEL })));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = -w / 2 + (i + 0.5) * cw, y = -h / 2 + (j + 0.5) * rh;
    parts.push(P.box(cw * 0.86, 0.05, 0.05, { x, y, z: 0.32, color: STEEL }),                                    // the dipole
      P.box(0.04, 0.04, 0.32, { x, y, z: 0.16, color: STEEL }),                                                  // its stand-off
      P.box(0.06, 0.08, 0.06, { x, y, z: 0.32, color: DARK }));                                                  // the feed insulator
  }
  parts.push(...Array.from({ length: cols }, (_, i) => P.box(0.03, h - rh, 0.03, { x: -w / 2 + (i + 0.5) * cw, z: 0.16, color: STEEL }))); // the feeders
  return merge(parts).rotateX(-tilt).rotateY(ry).translate(...at);
}

/** A four-legged lattice tower from y0 (base half-width b) to y1 (top half-width t), braced every `bay`. */
function tower(y0, y1, b, t, { bay = 1.4, r = 0.06, color = BODY } = {}) {
  const at = (y) => b + ((t - b) * (y - y0)) / (y1 - y0), n = Math.max(1, Math.round((y1 - y0) / bay)), parts = [];
  const C4 = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  C4.forEach(([sx, sz]) => parts.push(rod([sx * b, y0, sz * b], [sx * t, y1, sz * t], r * 1.4, color, 8)));
  for (let k = 0; k <= n; k++) {
    const y = y0 + ((y1 - y0) * k) / n, w = at(y);
    C4.forEach(([sx, sz], i) => { const [ex, ez] = C4[(i + 1) % 4]; parts.push(rod([sx * w, y, sz * w], [ex * w, y, ez * w], r, color)); });
    if (k < n) {
      const y2 = y0 + ((y1 - y0) * (k + 1)) / n, w2 = at(y2);
      C4.forEach(([sx, sz], i) => { const [ex, ez] = C4[(i + 1) % 4]; parts.push(rod([sx * w, y, sz * w], [ex * w2, y2, ez * w2], r * 0.8, color)); });
    }
  }
  return parts;
}

/** A hut w wide, d deep, h to the eaves at (x, z): plank walls, the pitched roof (ridge along x), the door on the
 * front, windows on the sides, the cable entry on the roof. */
const hut = (w, d, h, x = 0, z = 0, roofH = 0.7) => {
  const half = Math.hypot(d / 2 + 0.2, roofH), a = Math.atan2(roofH, d / 2 + 0.2);
  return [
    P.box(w, h, d, B({ x, y: h / 2, z })),
    ...[-1, 1].map((s) => P.box(w + 0.4, 0.06, half, { x, y: h + roofH / 2, z: z + s * (d / 4 + 0.1), rx: s * a, color: DARK })), // the tar-paper roof
    ...[-1, 1].map((s) => part(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, roofH)]), { depth: 0.04, bevelEnabled: false }).rotateY(PI / 2),
      B({ x: x + s * (w / 2) - (s > 0 ? 0 : 0.04), y: h, z }))),                                                     // the gables
    P.box(0.9, 1.9, 0.05, { x: x - w * 0.25, y: 0.95, z: z + d / 2 + 0.02, color: WOOD }),
    P.box(1.0, 0.1, 0.5, { x: x - w * 0.25, y: 0.05, z: z + d / 2 + 0.25, color: WOOD }),                             // the step
    ...pair((s) => [-0.25, 0.25].map((k) => P.box(0.05, 0.6, 0.8, { x: x + s * (w / 2 + 0.02), y: h * 0.62, z: z + k * d, color: GLASS }))).flat(),
    P.box(0.8, 0.5, 0.05, { x: x + w * 0.2, y: h * 0.62, z: z + d / 2 + 0.02, color: GLASS }),
  ];
};
/** A plain trailer wheel (axis along x). */
const tyre = (x, y, z, r, w) => [P.cyl(r, r, w, { x, y, z, rz: PI / 2, color: RUBBER, surf: 'rubber' }, 18),
  P.cyl(r * 0.6, r * 0.6, w + 0.03, { x, y, z, rz: PI / 2, color: DARK }, 14), P.cyl(r * 0.2, r * 0.2, w + 0.08, { x, y, z, rz: PI / 2, color: STEEL }, 8)];
/** A screw jack down to its pad from y at (x, z). */
const jack = (x, y, z) => [P.cyl(0.05, 0.05, y, { x, y: y / 2, z, color: STEEL }, 6), P.box(0.3, 0.05, 0.3, { x, y: 0.025, z, color: DARK })];
/** Guy wires from (x, y, z) out to their ground anchors. */
const guys = (x, y, z, R, n = 4, a0 = PI / 4) => Array.from({ length: n }, (_, k) => {
  const a = a0 + (k / n) * PI * 2, gx = x + Math.sin(a) * R, gz = z + Math.cos(a) * R;
  return [rod([x, y, z], [gx, 0.1, gz], 0.02, STEEL, 4), P.box(0.2, 0.2, 0.2, { x: gx, y: 0.1, z: gz, color: CONCRETE, surf: 'deck' })];
}).flat();

// ---------------------------------------------------------------- Type 11 (Mark 1 Model 1): the bedspring on its hut

export const buildSlType11Radar = statics('type11radar', () => {
  const top = 2.6, ty = top + 0.8 + 1.6, ay = ty + 0.6 + 2.2;
  return [
    P.box(6.4, 0.25, 5.6, { y: 0.125, color: CONCRETE, surf: 'deck' }),
    ...hut(5.0, 4.2, top, 0, 0, 0.5).map((g) => g.translate(0, 0.25, 0)),
    // the short tower on the hut's roof, the turntable, the yoke the array turns on
    ...tower(top + 0.9, ty, 1.0, 0.55, { bay: 0.8, r: 0.05 }),
    P.box(2.3, 0.12, 2.3, B({ y: top + 0.9 })),
    P.cyl(0.85, 0.9, 0.2, { y: ty + 0.1, color: DARK }, 22), P.cyl(0.6, 0.6, 0.3, B({ y: ty + 0.35 }), 18),
    P.box(3.2, 0.2, 0.3, B({ y: ty + 0.55 })), ...pair((s) => beam([s * 1.5, ty + 0.55, 0], [s * 2.4, ay - 0.6, -0.25], 0.14, 0.14)).flat(),
    rod([0, ty + 0.6, 0], [0, ay, -0.25], 0.1, BODY, 8),
    // the array: 6 x 4 dipoles over the screen, 8 m by 4.4 m, tilted back a little
    dipoleArray({ w: 8.0, h: 4.4, cols: 6, rows: 4, f: 0.14, at: [0, ay, 0], tilt: 0.06 }),
    // the feeder trunk down to the hut, the cable drum, the generator shed's exhaust
    rod([0.3, ay - 2.2, -0.35], [0.3, top + 1.0, 0.3], 0.06, DARK, 6),
    P.cyl(0.08, 0.08, 1.2, { x: 2.1, y: top + 0.85, z: -1.4, color: STEEL }, 8),
  ];
}, 1.0, 0.25);

// ---------------------------------------------------------------- Tachi-6: the curtain between masts, the receiving Yagis

export const buildSlTachi6 = statics('tachi6', () => {
  const mh = 10, mz = -2.6, mx = 4.6, rows = 3, cols = 4, cy = 8.6;
  const curtain = [];
  for (let j = 0; j < rows; j++) {
    const y = cy - j * 1.6;
    curtain.push(rod([-mx, y, mz], [mx, y, mz], 0.05, STEEL, 6));                                                    // the catenary wire
    for (let i = 0; i < cols; i++) {
      const x = -mx + ((i + 0.5) * 2 * mx) / cols;
      curtain.push(P.box(1.7, 0.12, 0.12, { x, y: y - 0.35, z: mz, color: STEEL }), P.box(0.06, 0.35, 0.06, { x, y: y - 0.17, z: mz, color: STEEL }),
        P.box(0.1, 0.12, 0.1, { x, y: y - 0.35, z: mz, color: DARK }));                                              // the dipoles hanging
    }
  }
  return [
    // the two wooden masts with their steps, guyed four ways, the spreaders the wires hang from
    ...pair((s) => [P.cyl(0.13, 0.2, mh, { x: s * mx, y: mh / 2, z: mz, color: WOOD }, 10), P.box(0.6, 0.6, 0.6, { x: s * mx, y: 0.3, z: mz, color: CONCRETE, surf: 'deck' }),
      ...Array.from({ length: 6 }, (_, k) => P.box(0.3, 0.05, 0.05, { x: s * mx, y: 1.5 + k * 1.3, z: mz, ry: PI / 2, color: WOOD })),
      ...[0, 1, 2].map((j) => P.box(0.12, 0.12, 0.9, { x: s * mx, y: cy - j * 1.6 + 0.05, z: mz, color: WOOD })),
      ...guys(s * mx, mh - 0.3, mz, 3.2, 3, s > 0 ? PI / 3 : -PI / 3)]).flat(),
    ...curtain,
    // the feeder down to the transmitter hut
    rod([0, cy - 3.6, mz], [0, 2.6, mz + 1.8], 0.05, DARK, 6),
    // the operators' hut, the turning post on its roof, the frame of four receiving Yagis (3 elements each)
    ...hut(4.6, 3.4, 2.4, 0, 1.6, 0.5),
    P.cyl(0.12, 0.12, 2.0, { x: 1.0, y: 3.4, z: 1.6, color: STEEL }, 8), P.cyl(0.3, 0.35, 0.2, { x: 1.0, y: 2.95, z: 1.6, color: DARK }, 12),
    ...[[-0.6, 4.4], [0.6, 4.4], [-0.6, 5.3], [0.6, 5.3]].flatMap(([dx, y]) => [
      P.box(0.07, 0.07, 1.8, { x: 1.0 + dx, y, z: 1.8, color: BODY, ...C }),                                        // the boom
      ...[-0.6, 0.0, 0.7].map((dz, k) => P.box(k === 0 ? 1.1 : k === 1 ? 0.95 : 0.85, 0.05, 0.05, { x: 1.0 + dx, y, z: 1.8 + dz, color: STEEL })),
    ]),
    P.box(1.4, 0.1, 0.1, { x: 1.0, y: 4.4, z: 1.6, color: BODY, ...C }), P.box(1.4, 0.1, 0.1, { x: 1.0, y: 5.3, z: 1.6, color: BODY, ...C }),
    P.box(0.1, 1.2, 0.1, { x: 1.0, y: 4.85, z: 1.6, color: BODY, ...C }),
    // a generator under its lean-to
    P.box(1.2, 0.9, 0.8, { x: -3.2, y: 0.45, z: 2.2, color: DARK }), P.box(1.6, 0.06, 1.2, { x: -3.2, y: 1.4, z: 2.2, rx: 0.15, color: WOOD }),
    ...pair((s) => P.box(0.08, 1.4, 0.08, { x: -3.2 + s * 0.7, y: 0.7, z: 2.75, color: WOOD })).flat(),
  ];
}, 1.0, 0.25);

// ---------------------------------------------------------------- Tachi-7: the van, its turning array, the generator

export const buildSlTachi7 = statics('tachi7', () => {
  const fy = 0.95, vh = 2.0, top = fy + vh, ay = top + 1.6 + 1.3;
  return [
    // the trailer chassis on its two axles, the drawbar, the jacks down; the van body with its door and windows
    ...pair((s) => P.box(0.12, 0.2, 4.8, { x: s * 0.8, y: fy - 0.1, color: DARK })).flat(),
    ...[1.2, -1.2].flatMap((z) => [P.box(1.9, 0.08, 0.1, { y: 0.45, z, color: STEEL }), ...pair((s) => tyre(s * 0.95, 0.45, z, 0.45, 0.26)).flat(),
      ...pair((s) => P.box(0.32, 0.04, 1.1, B({ x: s * 0.95, y: 0.98, z }))).flat()]),
    beam([0, fy - 0.15, 2.4], [0, 0.5, 3.6], 0.12, 0.12, DARK), P.torus(0.08, 0.025, { y: 0.48, z: 3.65, rx: PI / 2, color: STEEL }, 10),
    ...jack(0, 0.5, 3.5), ...[[1, 2.2], [-1, 2.2], [1, -2.3], [-1, -2.3]].flatMap(([s, z]) => jack(s * 0.85, fy - 0.15, z)),
    P.box(2.1, vh, 4.6, B({ y: fy + vh / 2 })), P.box(2.2, 0.08, 4.7, { y: top + 0.04, color: DARK }),
    P.box(0.05, 1.8, 0.8, { x: 1.08, y: fy + 0.9, z: -1.2, color: WOOD }), P.box(0.6, 0.06, 0.4, { x: 1.35, y: fy - 0.1, z: -1.2, color: STEEL }),
    ...pair((s) => [0.6, 1.6].map((z) => P.box(0.04, 0.4, 0.7, { x: s * 1.06, y: fy + 1.4, z, color: GLASS }))).flat(),
    // the mast through the roof, the turntable, the array 4 x 3 with its screen
    P.cyl(0.4, 0.45, 0.2, { y: top + 0.18, color: DARK }, 16), P.cyl(0.12, 0.14, 1.6, B({ y: top + 0.9 }), 10),
    P.box(2.4, 0.14, 0.2, B({ y: top + 1.7 })), ...pair((s) => beam([s * 1.1, top + 1.7, 0], [s * 1.7, ay - 0.9, -0.2], 0.1, 0.1)).flat(),
    dipoleArray({ w: 5.0, h: 2.6, cols: 4, rows: 3, f: 0.12, at: [0, ay, 0] }),
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => rod([0, top + 1.3, 0], [a * 0.9, top + 0.08, b * 1.6], 0.025, STEEL, 4)), // the mast's stays to the roof
    // the generator trailer behind, coupled by its cable
    ...tyre(-0.6, 0.35, -3.6, 0.35, 0.2), ...tyre(0.6, 0.35, -3.6, 0.35, 0.2),
    P.box(1.1, 0.9, 1.5, { y: 0.95, z: -3.6, color: DARK }), P.box(1.2, 0.05, 1.6, B({ y: 1.42, z: -3.6 })),
    P.cyl(0.05, 0.05, 0.5, { x: 0.35, y: 1.65, z: -4.1, color: STEEL }, 6), beam([0, 0.6, -2.9], [0, fy - 0.2, -2.4], 0.08, 0.08, DARK),
  ];
}, 1.0, 0.25);
