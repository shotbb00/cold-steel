// State of War: 1942's atomic bombs, the parts they share (sow42New{Axis,FA,RF,SL}3.js build the bombs): a free-fall
// bomb along z, the nose toward +z, its axis on y = 0, metres. The casing takes the doctrine's paint (passed in); bands,
// flanges, bolts, lugs, fuzes and struts are bare steel.
import * as THREE from 'three';
import { P, part } from '../units/geometry.js';
import { body, fin } from './airKit.js';

const PI = Math.PI, HP = PI / 2;
export const METAL = { color: 0x2b2d28, surf: 'metal' };
export const DARK = { color: 0x3a3c30, surf: 'metal' };

/** The round casing from [[z, r], …], nose first. */
export const casing = (sec, paint, n = 24) => body(sec.map(([z, r]) => [z, 0, r, r, 2]), paint, n);
/** The casing's radius at z (the loft is straight between sections). */
export const rAt = (sec, z) => {
  for (let i = 1; i < sec.length; i++) {
    const [z0, r0] = sec[i - 1], [z1, r1] = sec[i];
    if (z <= z0 && z >= z1) return r0 + ((r1 - r0) * (z0 - z)) / (z0 - z1);
  }
  return 0;
};
/** A steel band round the casing at z, w wide. */
export const band = (sec, z, w = 0.05, lift = 0.014) => P.cyl(rAt(sec, z) + lift, rAt(sec, z) + lift, w, { z, rx: HP, ...METAL }, 24);
/** The bolted flange where the casing's halves meet: a proud ring and n bolt heads on its rear face. */
export const flange = (sec, z, n = 24) => {
  const r = rAt(sec, z);
  return [P.cyl(r + 0.03, r + 0.03, 0.07, { z, rx: HP, ...METAL }, 32),
    ...Array.from({ length: n }, (_, k) => { const a = (2 * PI * k) / n;
      return P.cyl(0.018, 0.018, 0.04, { x: Math.cos(a) * (r + 0.008), y: Math.sin(a) * (r + 0.008), z: z - 0.035, rx: HP, ...METAL }, 6); })];
};
/** A suspension lug on top at z: the saddle and its eye. */
export const lug = (sec, z) => { const r = rAt(sec, z);
  return [P.box(0.11, 0.06, 0.24, { y: r - 0.01, z, ...METAL }), P.torus(0.05, 0.016, { y: r + 0.06, z, ry: HP, ...METAL }, 10)]; };
/** A fuze or fuze body along z from z0 forward L, at (x, y). */
export const fuze = (x, y, z0, L, r) => P.cyl(r * 0.75, r, L, { x, y, z: z0 + L / 2, rx: HP, ...METAL }, 10);
/** A nose fuze's arming vane (a small two-bladed windmill) at z. */
export const vane = (z, span = 0.2) => [P.cyl(0.03, 0.03, 0.05, { z, rx: HP, ...METAL }, 8),
  P.box(span, 0.012, 0.05, { z, rz: 0.2, rx: 0.35, ...METAL }), P.box(0.012, span, 0.05, { z, rz: 0.2, ry: 0.35, ...METAL })];
/** A fuze pocket set in the casing's side at angle a (radians round z) and z. */
export const pocket = (sec, a, z, r = 0.07) => { const R = rAt(sec, z);
  return P.cyl(r, r, 0.07, { x: Math.cos(a) * R, y: Math.sin(a) * R, z, rz: a - HP, ...METAL }, 12); };
/** A round bar from a to b. */
export function strut(a, b, r = 0.022, o = METAL) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = P.cyl(r, r, L, o, 6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}
/** A square box tail: four plates a out from the axis, d long, centred on z. */
export const boxTail = (a, d, z, o, t = 0.025) => [
  P.box(2 * a + t, t, d, { y: a, z, ...o }), P.box(2 * a + t, t, d, { y: -a, z, ...o }),
  P.box(t, 2 * a + t, d, { x: a, z, ...o }), P.box(t, 2 * a + t, d, { x: -a, z, ...o })];
/** Two flat plates across the axis, R out each way (a cruciform of fins), d long at z, turned by rot. */
export const cross = (R, d, z, o, rot = 0, t = 0.025) => [P.box(t, 2 * R, d, { z, rz: rot, ...o }), P.box(t, 2 * R, d, { z, rz: rot + HP, ...o })];
/** A ring tail (a short drum), radius R, `chord` long, centred on z. */
export const ring = (R, chord, z, o, t = 0.03) => part(new THREE.TorusGeometry(R, t, 6, 36).scale(1, 1, chord / (2 * t)), { z, ...o });
/** A many-sided ring of n flat plates (the German tail rings), radius R, `chord` long at z. */
export const polyRing = (n, R, chord, z, o, t = 0.025) => Array.from({ length: n }, (_, k) => { const a = (2 * PI * k) / n;
  return P.box(2 * R * Math.tan(PI / n) + 0.02, t, chord, { x: Math.cos(a) * R, y: Math.sin(a) * R, z, rz: a + HP, ...o }); });
/** n swept fins round a casing of radius r: the root at z, the tip `span` out and `sweep` back; the first one up, turned by rot. */
export const fins = (n, z, r, span, root, tip, sweep, o, rot = 0, t = 0.03) => Array.from({ length: n }, (_, k) =>
  fin([[0, z, root, t], [span, z - sweep, tip, t * 0.6]], o).translate(0, r - 0.03, 0).rotateZ(rot + (k * 2 * PI) / n));
/** Where those fins' tips are: [x, y, z] of fin k. */
export const finTip = (n, k, z, r, span, sweep, rot = 0) => { const a = HP + rot + (k * 2 * PI) / n, R = r - 0.03 + span;
  return [Math.cos(a) * R, Math.sin(a) * R, z - sweep]; };
/** Parts turned round the axis by a. */
export const turn = (parts, a) => parts.flat(Infinity).map((g) => g.rotateZ(a));
