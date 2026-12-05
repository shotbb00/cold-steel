// State of War: 1942's German early-warning and fire-control radars (iron_pact), standing as they did on their sites
// (z the way the array looks, y up, the ground at y = 0), at the guns' detail level (sow42GunsAxis.js):
//   FuMG 80 Freya            the turning cabin on its pedestal, the tall frame over it with its two dipole
//                            mattresses (the transmitter's above, the receiver's below) in front of the reflector grid
//   FuSE 65 Würzburg-Riese   the 7.5 m paraboloid on its yoke over the operators' cabin, tilted up, the feed on its
//                            tube, the ribs on the back, the counterweight
//   FuMG 402 Wassermann      the turning tubular steel mast on its bunker, four dipole fields stacked on its face
//                            (shortened to about 21 m from the real 37-60 m so the station stays a readable sprite)
// Concrete keeps its own colour ('deck'); the rest takes the doctrine's camouflage. No markings.
import * as THREE from 'three';
import { P, merge, pair, grime, part } from '../units/geometry.js';
import { vehicle } from './support.js';
import { rod } from './sow42GunsAxis.js';
import { STEEL, DARK, GLASS, C } from './sow42Detail.js';

const PI = Math.PI;
const BODY = 0x6a6a4a;
const B = { color: BODY, ...C };
const S = { color: STEEL };
const D = { color: DARK };
const CONCRETE = { color: 0x8c8a80, surf: 'deck' };

/** A dipole mattress facing +z, w wide and h high, its bottom centre at (x, y, z): the frame, the reflector grid
 * behind, rows × cols horizontal dipoles standing off in front on their feeders. */
function mattress(w, h, [x, y, z], rows, cols, off = 0.3) {
  const out = [
    ...[y, y + h].map((yy) => P.box(w + 0.1, 0.1, 0.1, { x, y: yy, z, ...B })),
    ...[-1, 1].map((s) => P.box(0.1, h, 0.1, { x: x + (s * w) / 2, y: y + h / 2, z, ...B })),
    ...Array.from({ length: cols - 1 }, (_, k) => P.box(0.06, h, 0.06, { x: x - w / 2 + ((k + 1) * w) / cols, y: y + h / 2, z, ...B })),
    ...Array.from({ length: Math.round(h / 0.22) - 1 }, (_, k) => P.box(w, 0.02, 0.02, { x, y: y + ((k + 1) * h) / Math.round(h / 0.22), z: z - 0.02, ...D })), // the reflector's wires
  ];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cx = x - w / 2 + ((c + 0.5) * w) / cols, cy = y + ((r + 0.5) * h) / rows, half = (w / cols) * 0.42;
    out.push(P.cyl(0.025, 0.025, half * 2, { x: cx, y: cy, z: z + off, rz: PI / 2, ...S }, 6),           // the dipole
      P.box(0.05, 0.05, off, { x: cx, y: cy, z: z + off / 2, ...S }));                                     // its feeder to the grid
  }
  return out;
}

/** A ladder from (x, y0, z) up to y1, its rails along x. */
const ladder = (x, y0, y1, z) => [...[-0.2, 0.2].map((d) => P.box(0.04, y1 - y0, 0.04, { x: x + d, y: (y0 + y1) / 2, z, ...S })),
  ...Array.from({ length: Math.floor((y1 - y0) / 0.3) }, (_, k) => P.box(0.4, 0.03, 0.03, { x, y: y0 + 0.15 + k * 0.3, z, ...S }))];

// ---------------------------------------------------------------- FuMG 80 Freya

export const buildSowAxFreya = vehicle(() => {
  const cy = 0.55, roof = cy + 2.3, w = 6.2, y0 = roof + 0.3, h = 2.8, gap = 0.3, az = 0.7;
  return {
    hull: grime(merge([
      P.box(5.2, 0.25, 5.2, { y: 0.125, ...CONCRETE }),                                                  // the concrete pad
      P.cyl(1.0, 1.2, cy - 0.25, { y: 0.25 + (cy - 0.25) / 2, ...B }, 16), P.cyl(1.3, 1.3, 0.06, { y: cy, ...S }, 20), // the pedestal, the turntable
      // the operators' cabin turning with the array: the door, the windows, the cable entry, the steps
      P.box(3.0, 2.3, 2.6, { y: cy + 1.15, z: -0.3, ...B }), P.box(3.2, 0.08, 2.8, { y: roof + 0.04, z: -0.3, ...B }),
      P.box(0.8, 1.7, 0.05, { x: 0.8, y: cy + 0.95, z: -1.63, ...D }),
      ...pair((s) => P.box(0.05, 0.4, 0.7, { x: s * 1.52, y: cy + 1.6, z: -0.3, color: GLASS })).flat(),
      ...[0, 1, 2].map((k) => P.box(0.9, 0.06, 0.3, { x: 0.8, y: 0.3 + k * 0.1, z: -1.8 - (2 - k) * 0.28, ...S })),
      // the central mast through the roof, the frame's struts back to it
      P.cyl(0.14, 0.18, y0 + 2 * h + gap - roof, { y: (roof + y0 + 2 * h + gap) / 2, z: 0, ...S }, 10),
      ...pair((s) => [y0 + 0.3, y0 + h, y0 + 2 * h].flatMap((yy) => [rod([0, yy, 0], [s * w * 0.42, yy, az], 0.05, B), rod([0, yy - 1, 0], [s * w * 0.25, yy, az], 0.04, B)])).flat(),
      ...[y0, y0 + h + gap].map((yy) => rod([0, yy + 0.2, 0], [0, yy + 0.2, az], 0.06, B)),
      // the receiver's mattress below, the transmitter's above, the walkway between them with its rail
      ...mattress(w, h, [0, y0, az], 4, 6),
      ...mattress(w, h, [0, y0 + h + gap, az], 4, 6),
      P.box(w, 0.05, 0.6, { y: y0 + h + gap / 2, z: az - 0.35, ...S }),
      ...ladder(-1.2, cy + 0.1, roof, -1.62),
      // the cable to the generator, the earth spike
      P.box(0.1, 0.1, 1.2, { x: -1.4, y: 0.3, z: 2.0, ...D }),
    ]), 2, 0.2, 0.3),
  };
});

// ---------------------------------------------------------------- FuSE 65 Würzburg-Riese

export const buildSowAxWuerzburgRiese = vehicle(() => {
  const cy = 0.6, roof = cy + 2.2, R = 3.75, f = 2.6, e = 0.6, piv = [0, roof + 1.6, 0];
  const d = new THREE.Vector3(0, Math.sin(e), Math.cos(e));
  const tip = 0.2;                                                                                         // the vertex's offset from the axis
  // the paraboloid about +y from its vertex, turned to look along d and set on the yoke
  const dishGeo = (o) => {
    const pts = Array.from({ length: 9 }, (_, k) => { const r = (R * k) / 8; return new THREE.Vector2(Math.max(r, 0.001), (r * r) / (4 * f)); });
    return part(new THREE.LatheGeometry(pts, 28), o);
  };
  const aim = (g) => { g.translate(0, tip, 0); g.rotateX(PI / 2 - e); g.translate(...piv); return g; };
  const ribs = Array.from({ length: 12 }, (_, k) => {
    const a = (k / 12) * PI * 2, pts = [0.4, 1.4, 2.6, R].map((r) => [Math.cos(a) * r, (r * r) / (4 * f) - 0.06, Math.sin(a) * r]);
    return pts.slice(1).map((p, i) => aim(rod(pts[i], p, 0.035, B)));
  }).flat();
  return {
    hull: grime(merge([
      P.cyl(3.4, 3.6, 0.3, { y: 0.15, ...CONCRETE }, 8),                                                 // the octagonal foundation
      P.cyl(1.4, 1.6, cy - 0.3, { y: 0.3 + (cy - 0.3) / 2, ...B }, 16), P.cyl(1.7, 1.7, 0.06, { y: cy, ...S }, 22),
      // the operators' cabin turning with the dish: windows, the door, the steps, the roof edge
      P.box(3.2, 2.2, 3.4, { y: cy + 1.1, z: -0.3, ...B }), P.box(3.4, 0.08, 3.6, { y: roof + 0.04, z: -0.3, ...B }),
      ...pair((s) => P.box(0.05, 0.45, 1.0, { x: s * 1.62, y: cy + 1.5, z: -0.6, color: GLASS })).flat(),
      P.box(0.8, 1.7, 0.05, { x: -0.8, y: cy + 0.95, z: -2.02, ...D }),
      ...[0, 1, 2].map((k) => P.box(0.9, 0.06, 0.3, { x: -0.8, y: 0.38 + k * 0.1, z: -2.2 - (2 - k) * 0.28, ...S })),
      // the yoke on the roof up to the elevation axis, the elevating arc
      ...pair((s) => [rod([s * 1.1, roof, -0.8], [s * 1.0, piv[1], 0], 0.12, B), rod([s * 1.1, roof, 0.8], [s * 1.0, piv[1], 0], 0.12, B),
        P.box(0.3, 0.3, 0.3, { x: s * 1.0, y: piv[1], z: 0, ...D })]).flat(),
      rod([-1.15, piv[1], 0], [1.15, piv[1], 0], 0.1, S),
      ...Array.from({ length: 6 }, (_, k) => { const a = -0.2 + k * 0.25; return P.box(0.08, 0.12, 0.3, { x: 0.75, y: piv[1] - Math.cos(a) * 1.1, z: Math.sin(a) * 1.1, rx: a, ...S }); }),
      // the dish, its ribs and rim, the feed on its tube at the focus, the counterweight behind
      aim(dishGeo(B)),
      ...ribs,
      aim(P.torus(R, 0.05, { y: (R * R) / (4 * f), rx: PI / 2, ...B }, 40)),
      aim(rod([0, 0, 0], [0, f - 0.1, 0], 0.05, S)), aim(P.cyl(0.12, 0.12, 0.3, { y: f, ...D }, 10)),
      aim(P.box(0.9, 0.04, 0.04, { y: f + 0.1, ...S })),
      aim(P.box(1.0, 0.8, 0.6, { y: -0.6, z: 0, ...D })), aim(rod([0, -0.2, 0], [0, 0.05, 0], 0.15, S)),
    ]), 2, 0.2, 0.3),
  };
});

// ---------------------------------------------------------------- FuMG 402 Wassermann

export const buildSowAxWassermann = vehicle(() => {
  const base = 2.4, top = 21, w = 6.0, fh = 2.6, gap = 0.25, az = 1.0, y0 = 9.2;
  return {
    hull: grime(merge([
      // the bunker the mast stands on: the concrete block, its door, the vents, the turning ring on its roof
      P.box(4.4, base, 4.4, { y: base / 2, ...CONCRETE }), P.box(1.0, 1.9, 0.1, { y: 0.95, z: -2.22, ...D }),
      ...pair((s) => P.box(0.06, 0.3, 0.8, { x: s * 2.22, y: 1.8, color: DARK })).flat(),
      P.cyl(1.2, 1.2, 0.12, { y: base + 0.06, ...S }, 22),
      // the tubular mast in its riveted sections, the ladder up its back
      P.cyl(0.55, 0.7, top - base, { y: (top + base) / 2, ...B }, 16),
      ...Array.from({ length: 9 }, (_, k) => P.cyl(0.66 - k * 0.016, 0.66 - k * 0.016, 0.08, { y: base + 0.5 + k * 2.2, ...S }, 16)),
      ...ladder(0, base, top - 0.3, -0.72),
      P.cyl(0.7, 0.55, 0.3, { y: top + 0.15, ...S }, 16), P.cyl(0.04, 0.04, 1.2, { y: top + 0.9, ...S }, 6), // the cap, the lightning rod
      // the four stacked fields on the face, the arms out to them, the bracing behind
      ...Array.from({ length: 4 }, (_, k) => mattress(w, fh, [0, y0 + k * (fh + gap), az], 3, 6, 0.32)).flat(),
      ...Array.from({ length: 5 }, (_, k) => { const yy = y0 + k * (fh + gap) - (k ? gap / 2 : 0); return [
        ...pair((s) => rod([s * 0.4, yy, 0.3], [s * w * 0.45, yy, az], 0.05, B)).flat(), rod([0, yy, 0.5], [0, yy, az], 0.07, B)]; }).flat(),
      ...pair((s) => rod([s * 0.4, y0 - 2.2, 0.35], [s * w * 0.45, y0, az], 0.06, B)).flat(),
      // the service platform under the fields, its rail
      P.box(w + 0.4, 0.06, 1.2, { y: y0 - 0.3, z: az - 0.2, ...S }), P.box(w + 0.4, 0.04, 0.04, { y: y0 + 0.6, z: az - 0.75, ...S }),
    ]), 3, 0.2, 0.3),
  };
});
