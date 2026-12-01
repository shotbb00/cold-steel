// State of War: 1942's own infantry, in the style of its armour: faceted, lean figures (not the rounded,
// bulky bodies of Cold Steel's soldiers) on a jointed skeleton, posed by placing the hands on the weapon and the
// feet on the ground (two-bone IK for the elbows and knees), with the real kit of each army on them.
// A squad is a few such figures in different poses. Colours are kept (uniform, leather, wood, steel): the
// renderer's doctrine paint is for the vehicles.
import * as THREE from 'three';
import { P, merge, loft, limb } from '../units/geometry.js';

const V = THREE.Vector3;
const SKIN = 0xb08a6c;
const CL = { surf: 'cloth' };
const col = (color) => ({ color, ...CL });

// ---------------------------------------------------------------- the armies' dress and kit

const ARMY = {
  de: { tunic: 0x5c6150, trousers: 0x55594a, helmet: 0x4c5245, leather: 0x1e1b17, boots: 'jack', helmetKind: 'stahl', webbing: 0x1e1b17, kit: 'de' },
};
const WOOD = 0x6a4428, STEEL = 0x2a2a2a, DARKSTEEL = 0x1f1f1f;

// ---------------------------------------------------------------- the skeleton

const S = { hipY: 0.94, hipX: 0.095, thigh: 0.45, shin: 0.45, ankle: 0.085, shX: 0.19, shY: 1.43, upper: 0.29, fore: 0.27 };

/** Two-bone IK: the middle joint from root a towards target t, bending towards pole. Returns [mid, end]. */
function ik(a, t, l1, l2, pole) {
  const A = new V(...a), d = new V(...t).sub(A), u = d.clone().normalize();
  const L = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(d.length(), l1 + l2 - 1e-3));
  const x = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = new V(...pole); p.addScaledVector(u, -p.dot(u)).normalize();
  return [A.clone().addScaledVector(u, x).addScaledVector(p, h).toArray(), A.clone().addScaledVector(u, L).toArray()];
}
/** A matrix putting a part built along +z (from the origin) between `from` and `to`, its +y towards `up`. */
function frame(from, to, up = [0, 1, 0]) {
  const z = new V(...to).sub(new V(...from)).normalize(), x = new V(...up).cross(z).normalize(), y = z.clone().cross(x);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...from);
}
const at = (m, p) => new V(...p).applyMatrix4(m).toArray();

// ---------------------------------------------------------------- weapons (built along +z from the butt; grips: where the hands go)

const WEAPONS = {
  kar98k: () => ({
    len: 1.11, grips: [[0.012, -0.03, 0.33], [0, -0.025, 0.68]],
    parts: [
      loft([[0, 0, 0, 0.02, 0.07], [0, 0.005, 0.16, 0.019, 0.055], [0, 0.012, 0.3, 0.017, 0.03], [0, 0.012, 0.4, 0.02, 0.035], [0, 0.012, 0.98, 0.016, 0.022], [0, 0.014, 1.0, 0.012, 0.018]], col(WOOD), 6),
      P.box(0.032, 0.035, 0.2, { y: 0.035, z: 0.48, color: STEEL }),
      P.box(0.05, 0.012, 0.012, { x: 0.035, y: 0.04, z: 0.47, color: STEEL }), P.sphere(0.012, { x: 0.06, y: 0.035, z: 0.47, color: STEEL }, 6, 4), // the bolt
      P.cyl(0.009, 0.009, 0.55, { y: 0.03, z: 0.84, rx: Math.PI / 2, color: STEEL }, 6),
      ...[0.72, 0.95].map((z) => P.box(0.04, 0.045, 0.02, { y: 0.02, z, color: STEEL })),                       // the bands
      P.box(0.006, 0.02, 0.6, { y: -0.055, z: 0.5, color: 0x3a3226 }),                                          // the sling
    ],
  }),
  mp40: () => ({
    len: 0.83, grips: [[0, -0.07, 0.3], [0, -0.1, 0.45]],
    parts: [
      ...[-0.02, 0.02].map((x) => P.box(0.008, 0.008, 0.22, { x, y: 0.0, z: 0.11, color: STEEL })), P.box(0.06, 0.04, 0.01, { y: -0.01, z: 0.0, color: STEEL }), // the folding stock
      P.cyl(0.021, 0.021, 0.4, { y: 0.02, z: 0.4, rx: Math.PI / 2, color: DARKSTEEL }, 8),
      P.cyl(0.011, 0.011, 0.24, { y: 0.02, z: 0.71, rx: Math.PI / 2, color: STEEL }, 6),
      P.box(0.03, 0.09, 0.035, { y: -0.04, z: 0.3, rx: 0.3, color: 0x3a2a20 }),                                 // the grip
      P.box(0.028, 0.2, 0.035, { y: -0.1, z: 0.46, color: STEEL }),                                              // the magazine
      P.box(0.04, 0.045, 0.09, { y: -0.01, z: 0.55, color: DARKSTEEL }),
    ],
  }),
  mg34: () => ({
    len: 1.22, grips: [[0, -0.07, 0.36], [0, 0.07, 0.62]],
    parts: [
      loft([[0, 0, 0, 0.025, 0.075], [0, 0.01, 0.12, 0.022, 0.06], [0, 0.02, 0.3, 0.02, 0.035]], col(0x2c2824), 6),
      P.box(0.05, 0.08, 0.3, { y: 0.02, z: 0.45, color: DARKSTEEL }),
      P.cyl(0.027, 0.027, 0.5, { y: 0.02, z: 0.85, rx: Math.PI / 2, color: DARKSTEEL }, 8),                      // the perforated jacket
      ...[0.68, 0.8, 0.92, 1.04].map((z) => P.cyl(0.029, 0.029, 0.02, { y: 0.02, z, rx: Math.PI / 2, color: 0x111111 }, 8)),
      P.cyl(0.012, 0.022, 0.13, { y: 0.02, z: 1.16, rx: Math.PI / 2, color: DARKSTEEL }, 8),                     // the muzzle booster
      P.box(0.03, 0.08, 0.035, { y: -0.05, z: 0.36, rx: 0.3, color: 0x2c2824 }),
      P.cyl(0.06, 0.06, 0.06, { x: -0.05, y: -0.02, z: 0.47, rz: Math.PI / 2, color: DARKSTEEL }, 10),          // the 50-round drum
      P.box(0.012, 0.012, 0.34, { x: -0.015, y: -0.02, z: 0.86, color: STEEL }), P.box(0.012, 0.012, 0.34, { x: 0.015, y: -0.02, z: 0.86, color: STEEL }), // the bipod, folded
      P.box(0.02, 0.06, 0.02, { y: 0.07, z: 0.62, color: DARKSTEEL }), P.box(0.02, 0.02, 0.1, { y: 0.1, z: 0.62, color: DARKSTEEL }), // the carrying handle
    ],
  }),
};

// ---------------------------------------------------------------- headgear, kit

function helmet(a) {
  if (a.helmetKind === 'stahl') return [ // the M35: the dome, the flared skirt dropping lower at the sides and back
    loft([[0, 1.8, -0.005, 0.02, 0.02], [0, 1.785, -0.005, 0.085, 0.09], [0, 1.75, -0.01, 0.12, 0.13], [0, 1.705, -0.015, 0.13, 0.142], [0, 1.67, -0.02, 0.145, 0.158], [0, 1.655, -0.025, 0.155, 0.168]], col(a.helmet), 18),
  ];
  return [];
}
/** The German rifleman's kit: belt, Y-straps, ammunition pouches, bread bag, canteen, mess tin, spade, bayonet, gas mask canister. */
function kitDe(a, M, kind) {
  const L = a.leather, out = [
    loft([[0, 0.955, 0, 0.176, 0.128], [0, 1.0, 0, 0.176, 0.128]], col(L), 10),                                // the belt
    P.box(0.06, 0.05, 0.02, { y: 0.978, z: 0.128, color: 0x5a5a50 }),                                            // the buckle
    ...[-1, 1].flatMap((s) => [
      P.box(0.035, 0.012, 0.3, { x: s * 0.09, y: 1.28, z: 0.1, rx: 1.35, color: L, ...CL }),                     // the Y-straps, front
      P.box(0.035, 0.012, 0.22, { x: s * 0.09, y: 1.43, z: 0.0, rx: 0, ry: 0, color: L, ...CL }),
    ]),
    P.box(0.035, 0.32, 0.012, { y: 1.2, z: -0.125, color: L, ...CL }),                                         // the strap down the back
    P.box(0.2, 0.15, 0.06, { x: 0.12, y: 0.88, z: -0.12, ry: -0.5, color: 0x6a6650, ...CL }),                   // the bread bag
    P.cyl(0.045, 0.045, 0.17, { x: 0.165, y: 0.86, z: -0.06, color: 0x5a4632 }, 8),                             // the canteen in its felt
    P.box(0.1, 0.12, 0.05, { x: 0.05, y: 0.86, z: -0.17, color: 0x3c4030 }),                                    // the mess tin
    P.box(0.04, 0.2, 0.08, { x: -0.17, y: 0.83, z: -0.08, rx: 0.2, color: L, ...CL }), P.box(0.12, 0.14, 0.02, { x: -0.18, y: 0.74, z: -0.08, color: 0x4a4a40 }), // the spade and its blade
    P.box(0.02, 0.24, 0.03, { x: -0.175, y: 0.86, z: -0.02, rx: 0.1, color: L, ...CL }),                       // the bayonet
    P.cyl(0.06, 0.06, 0.26, { x: 0.02, y: 1.0, z: -0.2, rz: 1.3, color: 0x4a5040 }, 10),                         // the gas mask canister on the back
    ...[0.55, 0.65, 0.75].map((k) => P.cyl(0.063, 0.063, 0.012, { x: 0.02 + (k - 0.65) * 0.25 * Math.cos(1.3), y: 1.0 + (k - 0.65) * 0.25 * Math.sin(1.3), z: -0.2, rz: 1.3, color: 0x3a4030 }, 10)),
  ];
  if (kind === 'rifle') out.push(...[-1, 1].flatMap((s) => [0.06, 0.1, 0.14].map((x) => P.box(0.038, 0.07, 0.035, { x: s * x, y: 0.99, z: 0.135, color: L, ...CL })))); // the cartridge pouches
  if (kind === 'smg') out.push(...[-1, 1].map((s) => P.box(0.05, 0.2, 0.035, { x: s * 0.1, y: 0.97, z: 0.13, color: 0x5a5440, ...CL }))); // the MP 40 magazine pouches
  if (kind === 'mg') out.push(P.box(0.08, 0.1, 0.05, { x: 0.12, y: 0.98, z: 0.13, color: L, ...CL }), P.box(0.1, 0.06, 0.05, { x: -0.1, y: 0.98, z: 0.13, color: L, ...CL })); // the gunner's tool pouch, the pistol
  return out.map((g) => g.applyMatrix4(M));
}

// ---------------------------------------------------------------- one figure

/**
 * A soldier. pose: hip [x, y, z] (the pelvis), lean (forward, rad), twist (the upper body's yaw), feet [left, right]
 * ankle positions and footYaw, weapon { kind, butt, muzzle, up } in world space (the hands go on its grips), or
 * hands [left, right] for empty hands; head [yaw, pitch]; extra(M): more parts in the upper body's frame.
 */
export function soldier(a, pose) {
  const parts = [];
  const hip = pose.hip ?? [0, S.hipY, 0];
  // the upper body's frame: pivot at the pelvis, lean forward, twist
  const M = new THREE.Matrix4().makeTranslation(...hip)
    .multiply(new THREE.Matrix4().makeRotationY(pose.twist ?? 0))
    .multiply(new THREE.Matrix4().makeRotationX(pose.lean ?? 0))
    .multiply(new THREE.Matrix4().makeTranslation(0, -S.hipY, 0));
  const up = (g) => g.applyMatrix4(M);
  // the tunic: skirt, hips, waist, chest, shoulders, collar
  // (a real body under a loose tunic: the skirt over the seat, the waist, the chest, the shoulder line, the collar)
  parts.push(up(loft([[0, 0.76, -0.005, 0.2, 0.148], [0, 0.85, -0.012, 0.195, 0.15], [0, 0.95, -0.008, 0.178, 0.134], [0, 1.05, 0, 0.166, 0.122],
    [0, 1.15, 0.006, 0.175, 0.126], [0, 1.26, 0.014, 0.192, 0.136], [0, 1.35, 0.008, 0.205, 0.132], [0, 1.41, -0.002, 0.212, 0.118],
    [0, 1.46, -0.006, 0.17, 0.1], [0, 1.5, 0, 0.078, 0.074], [0, 1.53, 0.002, 0.07, 0.068]], col(a.tunic), 14)));
  parts.push(...[-1, 1].map((s) => up(loft([[s * 0.17, 1.43, -0.005, 0.07, 0.07], [s * 0.2, 1.4, -0.005, 0.075, 0.075], [s * 0.22, 1.33, 0, 0.062, 0.064]], col(a.tunic), 10)))); // the shoulders' deltoids
  parts.push(...[-1, 1].map((s) => up(P.box(0.08, 0.09, 0.02, { x: s * 0.09, y: 0.87, z: 0.135, rx: -0.08, color: a.tunic, ...CL })))); // the skirt pockets
  parts.push(...[-1, 1].map((s) => up(P.box(0.075, 0.08, 0.02, { x: s * 0.09, y: 1.27, z: 0.125, color: a.tunic, ...CL }))));      // the breast pockets
  if (a.kit === 'de') parts.push(...kitDe(a, M, pose.kind));
  // the head and helmet, turned on the neck
  const neck = at(M, [0, 1.5, 0]);
  const H = new THREE.Matrix4().makeTranslation(...neck).multiply(new THREE.Matrix4().makeRotationY(pose.twist ?? 0))
    .multiply(new THREE.Matrix4().makeRotationY(pose.head?.[0] ?? 0)).multiply(new THREE.Matrix4().makeRotationX((pose.head?.[1] ?? 0) + (pose.lean ?? 0) * 0.3))
    .multiply(new THREE.Matrix4().makeTranslation(0, -1.5, 0));
  parts.push(...[
    loft([[0, 1.47, 0, 0.056, 0.058], [0, 1.57, 0.008, 0.054, 0.056]], col(SKIN), 10),                          // the neck
    // the head: the jaw and chin, the cheekbones, the skull (under the helmet); the brow, the nose, the ears
    loft([[0, 1.56, 0.045, 0.03, 0.03], [0, 1.585, 0.035, 0.058, 0.062], [0, 1.625, 0.015, 0.074, 0.092], [0, 1.67, 0.008, 0.08, 0.1],
      [0, 1.72, 0.0, 0.078, 0.098], [0, 1.76, -0.008, 0.06, 0.08], [0, 1.785, -0.01, 0.025, 0.035]], col(SKIN), 12),
    P.box(0.11, 0.018, 0.03, { y: 1.69, z: 0.092, color: SKIN, ...CL }),                                        // the brow
    loft([[0, 1.685, 0.1, 0.012, 0.012], [0, 1.66, 0.118, 0.016, 0.016], [0, 1.645, 0.112, 0.014, 0.012]], col(SKIN), 6), // the nose
    ...[-1, 1].map((s) => P.box(0.016, 0.05, 0.035, { x: s * 0.078, y: 1.665, z: -0.005, color: SKIN, ...CL })),  // the ears
    ...[-1, 1].map((s) => P.box(0.022, 0.008, 0.01, { x: s * 0.03, y: 1.675, z: 0.097, color: 0x2a2420, ...CL })), // the eyes' shadow
    ...helmet(a),
  ].map((g) => g.applyMatrix4(H)));
  // the weapon, and the arms reaching for it
  let hands = pose.hands;
  if (pose.weapon) {
    const w = WEAPONS[pose.weapon.kind](), W = frame(pose.weapon.butt, pose.weapon.muzzle, pose.weapon.up);
    parts.push(...w.parts.map((g) => g.applyMatrix4(W)));
    hands = [at(W, w.grips[1]), at(W, w.grips[0])];                                                             // left on the fore-end, right on the grip
    if (pose.handsSwap) hands = [hands[1], hands[0]];
  }
  [-1, 1].forEach((s, i) => {
    const sh = at(M, [s * S.shX, S.shY, 0]);
    const [el, wr] = ik(sh, hands[i], S.upper, S.fore, pose.elbows?.[i] ?? [s * 0.6, -0.6, -0.3]);
    parts.push(limb(sh, el, [[0, 0.066, 0.066], [0.2, 0.064, 0.062], [0.6, 0.054, 0.054], [1, 0.047, 0.047]], col(a.tunic), 10)); // the sleeve over the upper arm
    parts.push(limb(el, wr, [[0, 0.048, 0.048], [0.3, 0.05, 0.047], [0.8, 0.039, 0.036], [0.92, 0.043, 0.04], [1, 0.043, 0.04]], col(a.tunic), 10)); // the forearm, the cuff
    // the hand round the grip: the back of the hand, the curled fingers, the thumb along
    const dir = new V(...wr).sub(new V(...el)).normalize(), tip = new V(...wr).addScaledVector(dir, 0.1).toArray();
    parts.push(limb(new V(...wr).addScaledVector(dir, -0.01).toArray(), tip, [[0, 0.03, 0.022], [0.4, 0.043, 0.028], [0.8, 0.042, 0.032], [1, 0.03, 0.026]], col(SKIN), 8));
    const side = new V(0, 1, 0).cross(dir).normalize().multiplyScalar(s * 0.025);
    parts.push(limb(new V(...wr).add(side).toArray(), new V(...wr).add(side).addScaledVector(dir, 0.075).toArray(), [[0, 0.013, 0.013], [1, 0.011, 0.011]], col(SKIN), 6));
  });
  // the legs: breeches and the boots, the feet flat on the ground
  [-1, 1].forEach((s, i) => {
    const hj = new V(s * S.hipX, 0, 0).applyAxisAngle(new V(0, 1, 0), pose.twist ?? 0).add(new V(...hip)).toArray();
    const ank = pose.feet?.[i] ?? [s * 0.12, S.ankle, 0];
    const [kn, an] = ik(hj, ank, S.thigh, S.shin, pose.knees?.[i] ?? [0, 0, 1]);
    // the thigh in the breeches (full over the thigh, gathered to the knee), the knee
    parts.push(limb(hj, kn, [[0, 0.098, 0.1], [0.25, 0.095, 0.1], [0.65, 0.078, 0.084], [1, 0.064, 0.068]], col(a.trousers), 10));
    parts.push(loft([[kn[0], kn[1] + 0.02, kn[2], 0.06, 0.064], [kn[0], kn[1] - 0.03, kn[2], 0.058, 0.062]], col(a.trousers), 10));
    if (a.boots === 'jack') { // the jackboot from just under the knee: the wide top, the calf, the ankle
      const k2 = new V(...kn).lerp(new V(...an), 0.14).toArray();
      parts.push(limb(kn, k2, [[0, 0.058, 0.062], [1, 0.056, 0.06]], col(a.trousers), 10));
      parts.push(limb(k2, an, [[0, 0.066, 0.07], [0.3, 0.062, 0.068], [0.8, 0.05, 0.054], [1, 0.047, 0.05]], col(a.leather), 10));
    } else parts.push(limb(kn, an, [[0, 0.058, 0.062], [0.3, 0.06, 0.068], [1, 0.045, 0.048]], col(a.trousers), 10));
    // the boot's foot: the heel, the instep, the ball and the toe cap, flat on the ground
    const fy = pose.footYaw?.[i] ?? 0, fx = Math.sin(fy), fz = Math.cos(fy), g = Math.max(0.0, an[1] - S.ankle);
    parts.push(loft([[an[0] - fx * 0.06, g + 0.05, an[2] - fz * 0.06, 0.042, 0.045], [an[0], g + 0.07, an[2], 0.048, 0.06], [an[0] + fx * 0.11, g + 0.045, an[2] + fz * 0.11, 0.05, 0.04],
      [an[0] + fx * 0.19, g + 0.035, an[2] + fz * 0.19, 0.042, 0.03], [an[0] + fx * 0.215, g + 0.03, an[2] + fz * 0.215, 0.02, 0.02]], col(a.leather), 10));
    parts.push(P.box(0.09, 0.022, 0.27, { x: an[0] + fx * 0.075, y: g + 0.011, z: an[2] + fz * 0.075, ry: fy, color: 0x141210, ...CL })); // the sole
  });
  return parts;
}

// ---------------------------------------------------------------- poses

const POSES = {
  // advancing, rifle at the ready across the chest, the left foot forward
  advance: () => ({ kind: 'rifle', hip: [0, 0.92, 0], lean: 0.12, twist: 0.15,
    feet: [[-0.1, 0.12, 0.3], [0.12, 0.17, -0.32]], footYaw: [0, 0.1], knees: [[0, 0, 1], [0, 0, 1]],
    weapon: { kind: 'kar98k', butt: [0.2, 1.0, 0.2], muzzle: [-0.42, 1.6, 0.62], up: [0.3, 0.6, 0.6] }, elbows: [[-0.5, -0.8, 0], [0.8, -0.6, -0.2]] }),
  // kneeling on the right knee, rifle in the shoulder, aiming
  kneel: () => ({ kind: 'rifle', hip: [0.02, 0.58, -0.05], lean: 0.15, twist: -0.35,
    feet: [[-0.15, 0.09, 0.4], [0.15, 0.1, -0.48]], footYaw: [-0.2, 0.3], knees: [[0, 0.2, 1], [0, -1, 0.2]],
    weapon: { kind: 'kar98k', butt: [0.08, 1.12, 0.02], muzzle: [-0.12, 1.2, 1.1], up: [0, 1, 0] }, head: [0.2, 0.1], elbows: [[-0.3, -1, 0.2], [0.9, -0.3, -0.2]] }),
  // the MG 34 gunner, moving up with the gun at the hip
  mg: () => ({ kind: 'mg', hip: [0, 0.91, 0], lean: 0.1, twist: 0.1,
    feet: [[-0.13, 0.1, 0.22], [0.13, 0.14, -0.28]], footYaw: [-0.1, 0.15],
    weapon: { kind: 'mg34', butt: [0.17, 1.02, -0.22], muzzle: [0.02, 1.2, 0.98], up: [0, 1, 0] }, elbows: [[-0.7, -0.6, 0], [0.8, -0.6, -0.2]] }),
  // the squad leader with the MP 40, the left arm waving the squad forward
  leader: () => ({ kind: 'smg', hip: [0, 0.93, 0], lean: 0.05, twist: -0.1,
    feet: [[-0.12, 0.1, 0.18], [0.12, 0.12, -0.22]], footYaw: [-0.1, 0.1], head: [0.4, 0],
    weapon: { kind: 'mp40', butt: [0.16, 1.02, 0.0], muzzle: [0.1, 1.08, 0.82], up: [0, 1, 0] }, handsSwap: false,
    hands: null, wave: true, elbows: [[-0.7, -0.5, 0], [0.8, -0.6, -0.2]] }),
};

/** A squad: figures in poses at offsets [x, z] (metres), each turned by ry. */
function squad(army, members) {
  const a = ARMY[army], all = [];
  for (const { pose, x = 0, z = 0, ry = 0 } of members) {
    const p = POSES[pose]();
    if (p.wave) { // the leader: the MP 40 in the right hand alone, the left arm up and forward
      const w = WEAPONS.mp40(), W = frame(p.weapon.butt, p.weapon.muzzle, p.weapon.up);
      p.hands = [[-0.6, 1.8, 0.32], at(W, w.grips[0])];
      const keep = p.weapon; p.weapon = null;
      const parts = soldier(a, p);
      parts.push(...w.parts.map((g) => g.applyMatrix4(W)));
      p.weapon = keep;
      parts.push(...[-0.035, 0.035].map((dx) => P.cyl(0.026, 0.024, 0.1, { x: dx, y: 1.3, z: 0.16, rx: Math.PI / 2, color: 0x1e1e1e }, 8))); // binoculars on the chest
      all.push(...parts.map((g) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z))));
      continue;
    }
    all.push(...soldier(a, p).map((g) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z))));
  }
  return all;
}

// (everything keeps its colour: no part of a soldier takes the doctrine's vehicle paint)
const asModel = (make) => () => {
  const geo = merge(make()), pa = geo.attributes.paint;
  for (let i = 0; i < pa.count; i++) if (pa.getX(i) < 2) pa.setX(i, 8);   // 'paint' (unmarked) -> 'cloth'
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true }))); return { root: g };
};

/** The pilot: a German rifle squad 1942 — the leader with the MP 40, the MG 34 gunner, two riflemen (one aiming). */
export const buildSowSquadDe = asModel(() => squad('de', [
  { pose: 'leader', x: 0.0, z: 0.9 },
  { pose: 'mg', x: -1.0, z: 0.0, ry: 0.1 },
  { pose: 'advance', x: 1.0, z: -0.1, ry: -0.1 },
  { pose: 'kneel', x: 0.1, z: -1.0, ry: 0.15 },
]));
/** One figure of each pose, side by side, for the review. */
export const buildSowPosesDe = asModel(() => squad('de', [
  { pose: 'leader', x: -1.8 }, { pose: 'mg', x: -0.6 }, { pose: 'advance', x: 0.6 }, { pose: 'kneel', x: 1.8 },
]));
