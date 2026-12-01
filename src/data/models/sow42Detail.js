// State of War: 1942's detail kit for its own armour: tracks laid as a belt round any set of wheels (sprocket,
// idler, road wheels, return rollers, the Churchill's horns), and the small fittings that make a tank read as the
// real one: hatches, periscopes, lights, tools, tow shackles, spare links, grilles, machine guns, stowage.
// Colours only light and dark: the renderer paints parts marked camo in the doctrine's scheme.
import { P, merge, pair } from '../units/geometry.js';

export const STEEL = 0x2b2d28;
export const DARK = 0x3a3c30;
export const RUBBER = 0x1f201c;
export const GLASS = 0x1a1d1c;
export const WOOD = 0x6a5a40;
export const CANVAS = 0x5c5a44;
export const C = { camo: 1 };

/**
 * A track as a belt round circles [{ z, y, r }] given anticlockwise in side view (z forward, y up): the
 * ground run rear to front, up round the front wheel, back over the top, down round the rear one. A circle
 * the belt only touches from inside (a sag) is passed straight. Links of `pitch` metres, `width` wide, at x.
 */
export function trackBelt(x, circles, { width = 0.42, pitch = 0.16, color = 0x2a2a26, horn = true } = {}) {
  const n = circles.length;
  const N = circles.map((a, i) => {          // the outward normal of the straight run from circle i to i+1
    const b = circles[(i + 1) % n], dz = b.z - a.z, dy = b.y - a.y, L = Math.hypot(dz, dy) || 1e-6;
    const uz = dz / L, uy = dy / L, k = Math.max(-1, Math.min(1, (a.r - b.r) / L)), s = Math.sqrt(1 - k * k);
    return [k * uz + s * uy, k * uy - s * uz];
  });
  const pts = [];
  circles.forEach((c, i) => {
    const nin = N[(i + n - 1) % n], nout = N[i];
    const a0 = Math.atan2(nin[1], nin[0]);
    let a1 = Math.atan2(nout[1], nout[0]);
    while (a1 < a0) a1 += Math.PI * 2;
    if (a1 - a0 > Math.PI * 1.5) a1 = a0;     // touched from inside: no wrap
    const steps = Math.max(1, Math.ceil(((a1 - a0) * c.r) / (pitch * 0.5)));
    for (let k = 0; k <= steps; k++) { const a = a0 + ((a1 - a0) * k) / steps; pts.push([c.z + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r]); }
  });
  pts.push(pts[0]);
  const parts = [];
  let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], L = Math.hypot(z1 - z0, y1 - y0);
    if (L < 1e-6) continue;
    const a = Math.atan2(y1 - y0, z1 - z0), iz = -(y1 - y0) / L, iy = (z1 - z0) / L; // (iz, iy): towards the wheels
    for (let d = carry; d < L; d += pitch) {
      const z = z0 + ((z1 - z0) * d) / L, y = y0 + ((y1 - y0) * d) / L;
      parts.push(P.box(width, 0.05, pitch * 0.86, { x, y, z, rx: -a, color }));
      parts.push(P.box(width * 1.02, 0.025, 0.035, { x, y: y - iy * 0.03, z: z - iz * 0.03, rx: -a, color })); // the grouser
      if (horn) parts.push(P.box(0.05, 0.06, pitch * 0.45, { x, y: y + iy * 0.05, z: z + iz * 0.05, rx: -a, color: 0x34342e }));
      carry = d + pitch - L;
    }
    if (carry < 0) carry = 0;
  }
  return parts;
}

/** A sprocket (toothed) or idler at (x, y, z), axis along x. */
export const sprocket = (x, y, z, r, w, teeth = 0, color = DARK) => [
  P.cyl(r * 0.86, r * 0.86, w * 0.8, { x, y, z, rz: Math.PI / 2, color }, 18),
  P.cyl(r * 0.36, r * 0.4, w + 0.06, { x, y, z, rz: Math.PI / 2, color: STEEL }, 10),
  ...Array.from({ length: teeth }, (_, k) => { const a = (k / teeth) * Math.PI * 2; return P.box(w * 0.5, 0.08, 0.07, { x, y: y + Math.sin(a) * r * 0.92, z: z + Math.cos(a) * r * 0.92, rx: -a, color: STEEL }); }),
];

/** A round hatch on a flat roof at y, its hinge on the -z side and its grip. */
export const hatch = (x, y, z, r, color = DARK) => [
  P.cyl(r, r * 1.04, 0.06, { x, y: y + 0.03, z, color }, 16),
  P.box(r * 0.9, 0.05, 0.08, { x, y: y + 0.06, z: z - r * 0.9, color: STEEL }),
  P.box(r * 0.5, 0.03, 0.04, { x, y: y + 0.08, z: z + r * 0.4, color: STEEL }),
];
/** A rectangular hatch, w across, l long. */
export const hatchSq = (x, y, z, w, l, color = DARK, ry = 0) => [
  P.box(w, 0.05, l, { x, y: y + 0.025, z, ry, color }),
  P.box(w * 0.8, 0.05, 0.07, { x, y: y + 0.05, z: z - l / 2 + 0.04, ry, color: STEEL }),
];
/** A periscope head on a roof, its glass facing ry. */
export const periscope = (x, y, z, ry = 0) => [
  P.box(0.13, 0.1, 0.16, { x, y: y + 0.05, z, ry, color: STEEL }),
  P.box(0.11, 0.05, 0.02, { x: x + Math.sin(ry) * 0.085, y: y + 0.06, z: z + Math.cos(ry) * 0.085, ry, color: GLASS }),
];
/** A headlight facing +z with its brush guard. */
export const headlight = (x, y, z, guard = true) => [
  P.cyl(0.09, 0.08, 0.14, { x, y, z, rx: Math.PI / 2, color: STEEL }, 12),
  P.cyl(0.075, 0.075, 0.02, { x, y, z: z + 0.075, rx: Math.PI / 2, color: 0xa8a898 }, 12),
  ...(guard ? [...[-0.12, 0.12].map((d) => P.box(0.03, 0.3, 0.03, { x: x + d, y: y + 0.0, z: z + 0.1, color: STEEL })), P.box(0.27, 0.03, 0.03, { x, y: y + 0.14, z: z + 0.1, color: STEEL }),
    P.box(0.2, 0.03, 0.1, { x, y: y - 0.1, z: z + 0.05, color: STEEL })] : []),
];
/** A tow shackle / hook facing +z (s = -1 faces -z). */
export const shackle = (x, y, z, s = 1) => [P.box(0.14, 0.18, 0.1, { x, y, z, color: STEEL }), P.torus(0.07, 0.022, { x, y: y - 0.05, z: z + s * 0.09, ry: Math.PI / 2, color: STEEL }, 10)];
/** Pioneer tools lying along z on a deck or fender at y: the shovel, the axe, the crowbar, the sledge. */
export const tools = (x, y, z, kinds = ['shovel', 'axe', 'bar']) => kinds.flatMap((k, i) => {
  const xx = x + i * 0.13;
  if (k === 'shovel') return [P.box(0.04, 0.04, 0.85, { x: xx, y: y + 0.03, z, color: WOOD }), P.box(0.22, 0.03, 0.28, { x: xx, y: y + 0.025, z: z + 0.55, color: STEEL })];
  if (k === 'axe') return [P.box(0.04, 0.04, 0.75, { x: xx, y: y + 0.03, z, color: WOOD }), P.box(0.05, 0.04, 0.2, { x: xx, y: y + 0.03, z: z + 0.4, color: STEEL })];
  if (k === 'sledge') return [P.box(0.04, 0.04, 0.8, { x: xx, y: y + 0.03, z, color: WOOD }), P.box(0.1, 0.08, 0.16, { x: xx, y: y + 0.05, z: z + 0.42, color: STEEL })];
  if (k === 'pick') return [P.box(0.04, 0.04, 0.8, { x: xx, y: y + 0.03, z, color: WOOD }), P.box(0.5, 0.04, 0.05, { x: xx, y: y + 0.03, z: z + 0.38, color: STEEL })];
  return [P.box(0.04, 0.04, 1.4, { x: xx, y: y + 0.025, z, color: STEEL })];                       // the crowbar
}).concat(P.box(0.06, 0.03, 0.04, { x: x + ((kinds.length - 1) * 0.13) / 2, y: y + 0.05, z: z - 0.2, sx: kinds.length * 2.2, color: STEEL })); // a clamp across them
/** Spare track links (n) laid across at y on a plate tilted rx. */
export const spareLinks = (x, y, z, n, w = 0.4, rx = 0, pitch = 0.17) => Array.from({ length: n }, (_, k) =>
  P.box(w, 0.05, pitch * 0.85, { x, y: y - Math.sin(rx) * (k - (n - 1) / 2) * pitch, z: z + Math.cos(rx) * (k - (n - 1) / 2) * pitch, rx, color: 0x2a2a26 }));
/** Louvres of a grille on a deck at y: n slats across x, w wide, over l. */
export const grille = (x, y, z, w, l, n, color = DARK) => [P.box(w + 0.06, 0.02, l + 0.06, { x, y: y + 0.01, z, color: STEEL }),
  ...Array.from({ length: n }, (_, k) => P.box(w, 0.04, (l / n) * 0.55, { x, y: y + 0.03, z: z - l / 2 + (l / n) * (k + 0.5), rx: 0.5, color }))];
/** An exhaust pipe from (x, y, z) along a direction: 'back' (-z) or 'up'. */
export const exhaust = (x, y, z, len, r = 0.07, dir = 'back') => dir === 'up'
  ? [P.cyl(r, r, len, { x, y: y + len / 2, z, color: STEEL }, 10), P.cyl(r * 1.25, r * 1.25, 0.06, { x, y: y + len, z, color: 0x1a1a18 }, 10)]
  : [P.cyl(r, r, len, { x, y, z: z - len / 2, rx: Math.PI / 2, color: STEEL }, 10)];
/** A .50 cal M2 (or any heavy MG) pointing +z, its receiver at (x, y, z). */
export const heavyMG = (x, y, z, len = 1.15) => [
  P.box(0.11, 0.13, 0.42, { x, y, z, color: STEEL }), P.box(0.06, 0.06, 0.12, { x, y: y - 0.02, z: z - 0.26, color: STEEL }),
  P.cyl(0.03, 0.03, len, { x, y: y + 0.02, z: z + 0.21 + len / 2, rx: Math.PI / 2, color: STEEL }, 8),
  P.cyl(0.042, 0.042, 0.3, { x, y: y + 0.02, z: z + 0.35, rx: Math.PI / 2, color: STEEL }, 8),                 // the barrel's jacket
  P.box(0.09, 0.1, 0.12, { x: x + 0.1, y: y - 0.02, z: z + 0.02, color: 0x4a4c38 }),                            // the ammunition box
];
/** A light MG in a ball mount on a plate tilted `tilt` from upright (0: an upright plate), facing +z. */
export const mgBall = (x, y, z, tilt = 0, r = 0.1) => [
  P.sphere(r, { x, y, z, color: DARK, ...C }, 12, 8),
  P.cyl(0.022, 0.022, 0.4, { x, y: y - Math.sin(tilt) * 0.0, z: z + 0.2, rx: Math.PI / 2, color: STEEL }, 6),
];
/** A grab rail (a bent bar) along z or x. */
export const rail = (x, y, z, len, along = 'z', h = 0.07) => along === 'z'
  ? [P.box(0.025, 0.025, len, { x, y: y + h, z, color: STEEL }), ...[-1, 1].map((s) => P.box(0.025, h, 0.025, { x, y: y + h / 2, z: z + (s * len) / 2, color: STEEL }))]
  : [P.box(len, 0.025, 0.025, { x, y: y + h, z, color: STEEL }), ...[-1, 1].map((s) => P.box(0.025, h, 0.025, { x: x + (s * len) / 2, y: y + h / 2, z, color: STEEL }))];
/** A rolled tarpaulin or bedroll lying across x. */
export const roll = (x, y, z, len, r = 0.13) => [P.cyl(r, r, len, { x, y: y + r, z, rz: Math.PI / 2, color: CANVAS }, 10),
  ...[-0.3, 0.3].map((k) => P.cyl(r + 0.01, r + 0.01, 0.04, { x: x + k * len, y: y + r, z, rz: Math.PI / 2, color: 0x3a3828 }, 10))];
/** A rod aerial, short (a tall one shrinks the sprite), with its base. */
export const aerial = (x, y, z, len = 0.9) => [P.cyl(0.05, 0.06, 0.1, { x, y: y + 0.05, z, color: STEEL }, 8), P.cyl(0.01, 0.014, len, { x, y: y + 0.1 + len / 2, z, color: STEEL }, 5)];
/** A jerrycan standing at (x, y, z). */
export const jerrycan = (x, y, z, ry = 0) => [P.box(0.16, 0.34, 0.24, { x, y: y + 0.17, z, ry, color: 0x3c4030 }), P.box(0.03, 0.05, 0.12, { x, y: y + 0.36, z, ry, color: STEEL })];
/** Lifting eyes on a roof. */
export const eyes = (pts, y) => pts.map(([x, z]) => P.torus(0.05, 0.015, { x, y: y + 0.04, z, ry: Math.PI / 2, color: STEEL }, 8));

export { P, merge, pair };
