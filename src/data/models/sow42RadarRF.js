// State of War: 1942's Red Army early-warning radars (red_front's "radar" line) at the guns' detail level
// (sow42GunsRF.js): z forward, y up, the ground at y = 0, standing set up (jacks down, the antenna up).
//   RUS-1 Rhubarb  (1939) the transmitter van on the ZiS-6: the rotating dipole frame on its mast over the roof
//   RUS-2 Redut    (1941) the cabin turning on the ZiS-6 with the antenna: two dipole arrays (send, receive) side by side
//   P-3            (1944) the big array of horizontal dipoles with its reflector, on a mast over the cabin on a trailer
// The arrays are frames of dipoles with their feed lines and a wire reflector behind, the members thick enough to read
// at sprite size. Parts that take the doctrine's camouflage are { color: BODY, ...C }. No markings.
import { P, merge, pair, grime } from '../units/geometry.js';
import { vehicle, wheeled } from './support.js';
import { truckUnit } from './truck.js';
import { STEEL, DARK, GLASS, C } from './sow42Detail.js';

const BODY = 0x6a6a4a;
const B = { color: BODY, ...C };
const S = { color: STEEL };
const D = { color: DARK };
const X = Math.PI / 2;
const RUBBER = 0x1f201c;
const WIRE = 0x3a3c36;

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const along = (g, a, b) => g.rotateX(-Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))).rotateY(Math.atan2(b[0] - a[0], b[2] - a[2]))
  .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
/** A round rod from a to b. */
const rod = (a, b, r, o = S, n = 6) => along(P.cyl(r, r, dist(a, b), o, n).rotateX(X), a, b);
/** A square bar from a to b. */
const bar = (a, b, w, o = B) => along(P.box(w, w, dist(a, b), o), a, b);

/**
 * A dipole array facing +z, centred on x = 0, its bottom at y0 and its face at z: the frame w × h (its corners
 * braced), `cols` × `rows` horizontal half-wave dipoles on stand-off posts, the feed line down each column, the
 * reflector wires `gap` behind. k: the members' thickness.
 */
function dipoles({ w, h, cols, rows, y0 = 0, z = 0, gap = 0.45, k = 1.6 }) {
  const fw = 0.07 * k, cw = w / cols, rh = h / rows, x0 = -w / 2, zr = z - gap;
  const parts = [
    // the frame: the outer rectangle at the reflector's plane, the column posts, the diagonal braces
    ...[[x0, y0, x0, y0 + h], [-x0, y0, -x0, y0 + h], [x0, y0, -x0, y0], [x0, y0 + h, -x0, y0 + h]].map(([ax, ay, bx, by]) => bar([ax, ay, zr], [bx, by, zr], fw)),
    ...Array.from({ length: cols - 1 }, (_, i) => bar([x0 + cw * (i + 1), y0, zr], [x0 + cw * (i + 1), y0 + h, zr], fw * 0.7)),
    bar([x0, y0, zr - 0.05], [0, y0 + h, zr - 0.05], fw * 0.7), bar([-x0, y0, zr - 0.05], [0, y0 + h, zr - 0.05], fw * 0.7),
    // the reflector: horizontal wires across the whole frame
    ...Array.from({ length: rows * 2 + 1 }, (_, j) => rod([x0, y0 + (h * j) / (rows * 2), zr + 0.02], [-x0, y0 + (h * j) / (rows * 2), zr + 0.02], 0.012 * k, { color: WIRE }, 4)),
  ];
  for (let i = 0; i < cols; i++) {
    const cx = x0 + cw * (i + 0.5);
    parts.push(rod([cx, y0 + rh * 0.5, z], [cx, y0 + h - rh * 0.5, z], 0.018 * k));                              // the feed line
    for (let j = 0; j < rows; j++) {
      const cy = y0 + rh * (j + 0.5);
      parts.push(
        rod([cx, cy, zr], [cx, cy, z], 0.02 * k),                                                                // the stand-off post
        ...pair((s) => rod([cx + s * 0.04, cy, z], [cx + s * cw * 0.44, cy, z], 0.024 * k)).flat(),               // the two arms of the dipole
        P.box(0.06 * k, 0.06 * k, 0.04, { x: cx, y: cy, z, color: 0x8a8a78 }),                                   // the insulator
      );
    }
  }
  return parts;
}

/** The ZiS-6 radar van: the box body on the three-axle chassis, its jacks down at the corners. */
const zis6Van = (bodyH = 1.9) => truckUnit({ length: 6.1, width: 2.235, color: BODY, dark: DARK, camo: 1, bonnet: 'square', body: 'box', r: 0.45, axles: [4.85, 1.55, 0.55], bodyH });
const jacks = (L, xs) => xs.flatMap(([x, z]) => [P.box(0.14, 0.7, 0.14, { x, y: 0.55, z, color: STEEL }), P.box(0.3, 0.05, 0.3, { x, y: 0.025, z, color: DARK })]);
/** The van's fittings: the cable reels and the generator trailer's cable at the back, the ladder to the roof. */
const vanKit = (L) => [
  ...[-0.4, 0.4].map((x) => P.cyl(0.25, 0.25, 0.22, { x, y: L.deck + 0.3, z: L.rear - 0.25, rz: X, color: DARK }, 14)),
  ...pair((s) => rod([s * 0.25, L.deck - 0.2, L.rear - 0.05], [s * 0.25, L.top, L.rear - 0.05], 0.02)).flat(),
  ...Array.from({ length: 6 }, (_, k) => rod([-0.25, L.deck + k * 0.32, L.rear - 0.05], [0.25, L.deck + k * 0.32, L.rear - 0.05], 0.015)),
  ...pair((s) => P.box(0.03, 0.4, 0.6, { x: s * (L.hw + 0.01), y: L.deck + 1.2, z: L.rear + 1.4, color: GLASS })).flat(),     // the side windows
];

// ---------------------------------------------------------------- RUS-1 Rhubarb: the transmitter van, the dipole frame on its mast

export const buildRfRUS1 = vehicle(() => {
  const t = zis6Van(), L = t.layout, mz = (L.bodyFront + L.rear) / 2;
  return {
    wheels: wheeled(L.axles, t.track, 0.45),
    hull: grime(merge([
      ...t.parts, ...vanKit(L),
      ...jacks(L, [[-1.0, L.rear + 0.3], [1.0, L.rear + 0.3], [-1.0, L.cabRear - 0.2], [1.0, L.cabRear - 0.2]]),
      // the mast's bearing on the roof, the four guy stays down to the body's corners
      P.cyl(0.28, 0.34, 0.3, { y: L.top + 0.15, z: mz, ...B }, 14),
    ]), 1.0, 0.4),
    spin: {
      geo: merge([
        P.cyl(0.08, 0.1, 1.6, { y: 0.8, color: STEEL }, 10),
        P.box(0.5, 0.12, 0.3, { y: 1.6, color: STEEL }),
        ...pair((s) => bar([0, 1.0, 0], [s * 1.3, 1.65, -0.35], 0.05, S)).flat(),                                 // the stays out to the frame
        ...dipoles({ w: 4.0, h: 2.0, cols: 4, rows: 3, y0: 1.65, z: 0.1, gap: 0.45 }),
      ]),
      at: [0, L.top + 0.3, mz],
      rate: 0.6,
      always: true,
    },
  };
});

// ---------------------------------------------------------------- RUS-2 Redut: the cabin turning with the two arrays on its roof

export const buildRfRUS2 = vehicle(() => {
  const t = truckUnit({ length: 6.1, width: 2.235, color: BODY, dark: DARK, camo: 1, bonnet: 'square', body: 'flat', r: 0.45, axles: [4.85, 1.55, 0.55] }), L = t.layout;
  const cz = (L.bodyFront + L.rear) / 2, ch = 1.8;
  return {
    wheels: wheeled(L.axles, t.track, 0.45),
    hull: grime(merge([
      ...t.parts,
      P.box(L.hw * 2, 0.08, L.bodyFront - L.rear, { y: L.deck + 0.04, z: cz, ...B }),                            // the platform
      P.cyl(1.05, 1.05, 0.12, { y: L.deck + 0.14, z: cz, color: STEEL }, 24),                                    // the turntable's ring
      ...jacks(L, [[-1.05, L.rear + 0.3], [1.05, L.rear + 0.3], [-1.05, L.cabRear - 0.2], [1.05, L.cabRear - 0.2]]),
    ]), 1.0, 0.4),
    spin: {
      geo: merge([
        // the round-cornered cabin that turns: its door, windows, the roof
        P.cyl(1.0, 1.0, ch, { y: ch / 2, ...B, sz: 1.25 }, 16), P.cyl(1.03, 1.03, 0.08, { y: ch + 0.04, color: DARK, sz: 1.25 }, 16),
        P.box(0.7, 1.4, 0.04, { y: 0.8, z: -1.24, color: DARK }), P.box(0.04, 0.12, 0.04, { x: 0.25, y: 0.8, z: -1.27, color: STEEL }),
        ...pair((s) => P.box(0.04, 0.35, 0.5, { x: s * 1.0, y: 1.3, z: 0, color: GLASS })).flat(),
        // the two arrays on the roof frame: transmitting on the left, receiving on the right
        ...pair((s) => bar([s * 0.5, ch, -0.2], [s * 1.6, ch + 0.35, -0.4], 0.07)).flat(),
        P.box(4.6, 0.1, 0.12, { y: ch + 0.35, z: -0.4, ...B }),
        ...pair((s) => dipoles({ w: 2.1, h: 2.2, cols: 2, rows: 4, y0: ch + 0.35, z: 0.05, gap: 0.45 }).map((g) => g.translate(s * 1.2, 0, 0))).flat(),
      ]),
      at: [0, L.deck + 0.2, cz],
      rate: 0.6,
      always: true,
    },
  };
});

// ---------------------------------------------------------------- P-3: the big dipole array on its mast over the cabin on a trailer

export const buildRfP3 = vehicle(() => {
  const len = 5.2, fy = 0.95, wr = 0.42, ch = 1.8, mz = -0.6;
  const wheel = (x, z) => [P.cyl(wr, wr, 0.26, { x, y: wr, z, rz: X, color: RUBBER, surf: 'rubber' }, 18), P.cyl(wr * 0.6, wr * 0.6, 0.3, { x, y: wr, z, rz: X, color: DARK }, 14)];
  return {
    hull: grime(merge([
      // the two-axle trailer: the frame, the drawbar, the wheels, the four jacks let down
      ...pair((s) => P.box(0.14, 0.2, len, { x: s * 0.6, y: fy - 0.25, ...B })).flat(),
      ...[-1.6, 1.6].flatMap((z) => [P.box(1.9, 0.08, 0.1, { y: wr, z, color: STEEL }), ...wheel(-0.95, z), ...wheel(0.95, z), P.box(1.3, 0.1, 0.12, { y: fy - 0.25, z, color: STEEL })]),
      bar([0.4, fy - 0.3, len / 2], [0, 0.55, len / 2 + 1.2], 0.08), bar([-0.4, fy - 0.3, len / 2], [0, 0.55, len / 2 + 1.2], 0.08),
      P.torus(0.08, 0.025, { y: 0.55, z: len / 2 + 1.28, rx: X, color: STEEL }, 10),
      ...[[-1.1, -2.3], [1.1, -2.3], [-1.1, 2.3], [1.1, 2.3]].flatMap(([x, z]) => [bar([Math.sign(x) * 0.6, fy - 0.25, z], [x, fy - 0.25, z], 0.1),
        P.cyl(0.06, 0.06, fy - 0.2, { x, y: (fy - 0.2) / 2, z, color: STEEL }, 8), P.box(0.3, 0.05, 0.3, { x, y: 0.025, z, color: DARK })]),
      // the equipment cabin: walls, the door at the back, windows, the roof with its ventilator
      P.box(2.2, ch, len - 0.3, { y: fy + ch / 2 - 0.15, ...B }), P.box(2.28, 0.08, len - 0.2, { y: fy + ch - 0.11, color: DARK }),
      P.box(0.8, 1.4, 0.04, { y: fy + 0.6, z: -(len - 0.3) / 2 - 0.02, color: DARK }),
      ...pair((s) => [0.8, -1.4].map((z) => P.box(0.04, 0.4, 0.6, { x: s * 1.11, y: fy + 1.05, z, color: GLASS }))).flat(),
      P.cyl(0.15, 0.15, 0.25, { y: fy + ch, z: 1.6, color: STEEL }, 10),
      P.cyl(0.32, 0.38, 0.3, { y: fy + ch, z: mz, color: STEEL }, 14),                                           // the mast's bearing through the roof
      // the generator and its cables
      P.box(0.7, 0.5, 0.6, { x: -0.55, y: fy - 0.1, z: 2.55, color: DARK }),
    ]), 1.0, 0.4),
    spin: {
      geo: merge([
        P.cyl(0.1, 0.13, 3.2, { y: 1.6, color: STEEL }, 10),                                                     // the mast
        P.box(0.6, 0.15, 0.6, { y: 3.2, color: STEEL }),
        ...pair((s) => bar([0, 1.6, 0], [s * 2.0, 3.25, -0.45], 0.06, S)).flat(),
        P.box(6.4, 0.14, 0.14, { y: 3.2, z: -0.45, ...B }),
        ...dipoles({ w: 6.4, h: 2.6, cols: 8, rows: 4, y0: 3.2, z: 0.05, gap: 0.5 }),
      ]),
      at: [0, fy + ch + 0.15, mz],
      rate: 0.6,
      always: true,
    },
  };
});
