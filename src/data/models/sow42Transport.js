// State of War: 1942's transport ships: what every army at sea sails in (no research: troops board at any own
// port). One merchant ship per doctrine, at the detail of the armour (sow42Tanks.js), on the 1945 ship kit
// (models/ships1945.js KIT): the hull with its raised forecastle and poop following the hull's lines, hatch
// coamings under tarpaulins, masts with crosstrees, derricks and winches, kingposts, the superstructure in tiers
// with the wheelhouse and bridge wings, the funnel, cowl vents, lifeboats in davits, the defensive guns in tubs
// and the light flak. No company colours or national markings.
//   Liberty ship (Allies)          135 m, the house amidships, three masts, a 4-inch aft, a 3-inch forward
//   Hansa A (Axis)                 112 m, the house amidships, two masts, 2 cm flak on the bridge, 3.7 cm aft
//   Soviet cargo steamer (Comintern) 105 m, older lines: a tall raked funnel, raked masts, a counter stern
//   Type 2A standard ship (Pan-Asian) 128 m, the house well aft, a squat wartime funnel, kingposts, and the
//                                  Army's landing barges (daihatsu) on her hatches
import { P, merge } from '../units/geometry.js';
import { stationHull } from './vehicleCommon.js';
import { KIT } from './ships1945.js';

const { box, cyl, strut, hull, funnel, windows, boat, oerlikon, mount, ship, BLACK } = KIT;
const TARP = 0x3c4234, WINCH = 0x34383a, CRATE = 0x6a5c44;

/** A raised deck (forecastle, poop, bridge deck) from z0 to z1, h high, following the hull's breadth. */
function raised(H, c, z0, z1, h, steps = 6) {
  const st = [];
  for (let k = 0; k <= steps; k++) {
    const z = z0 + ((z1 - z0) * k) / steps, t = H.top(z), w = Math.max(0.3, H.side(z, t) - 0.12);
    st.push([z, [[0, t - 0.05], [w, t - 0.05], [w, t + h], [0, t + h]]]);
  }
  return stationHull(st, { color: c.hull, surf: 'plate' });
}
/** A hatch at z: the coaming, the tarpaulin drawn over the boards, the battens along its sides. */
function hatch(y, z, w, d) {
  return [box(w, 0.9, d, { y: y + 0.45, z, color: TARP }), P.box(w - 0.3, 0.18, d - 0.3, { y: y + 0.98, z, color: TARP, surf: 'cloth' }),
    ...[-1, 1].map((s) => P.box(0.12, 0.12, d, { x: s * (w / 2 + 0.02), y: y + 0.75, z, color: BLACK })),
    ...[-0.3, 0, 0.3].map((k) => P.box(w - 0.2, 0.06, 0.12, { y: y + 1.08, z: z + k * d, color: 0x2a2c28 }))];
}
/** A mast at z: the lower mast, the crosstree with its lookout platform, the topmast; two derricks resting
 * toward the hatches fore and aft of it (reach), the winches at its foot. */
function cargoMast(c, y, z, h, { rake = 0, reach = [8, -8] } = {}) {
  const top = [0, y + h, z - Math.sin(rake) * h], cross = [0, y + h * 0.62, z - Math.sin(rake) * h * 0.62];
  const g = [strut([0, y, z], top, 0.36, c.upper), strut([0, y + h * 0.6, z - Math.sin(rake) * h * 0.6], [0, y + h * 1.25, z - Math.sin(rake) * h * 1.25], 0.16, c.upper),
    box(3.6, 0.3, 0.5, { y: cross[1], z: cross[2], color: c.upper }), box(1.6, 0.2, 1.6, { y: cross[1] - 0.3, z: cross[2], color: c.upper })];
  for (const r of reach) for (const s of [-1, 1]) { // a derrick each side, its heel at the mast's foot, its head out over the hatch
    g.push(strut([s * 0.22, y + 1.6, z + Math.sign(r) * 0.22], [s * 1.6, y + 3.6, z + r], 0.14, c.upper));
    g.push(strut([s * 1.6, y + 3.6, z + r], [s * 0.2, y + h * 0.58, z + Math.sign(r) * 0.3], 0.03, BLACK)); // the topping lift
  }
  for (const s of [-1, 1]) g.push(box(1.1, 0.9, 1.2, { x: s * 1.6, y: y + 0.45, z: z + (reach[0] > 0 ? 1.4 : -1.4), color: WINCH }),
    P.cyl(0.35, 0.35, 1.3, { x: s * 1.6, y: y + 1.0, z: z + (reach[0] > 0 ? 1.4 : -1.4), rz: Math.PI / 2, color: BLACK }, 10));
  return g;
}
/** Kingposts at z: two posts athwartships with their crossbar and a derrick each. */
function kingposts(c, y, z, h, reach) {
  const g = [];
  for (const s of [-1, 1]) {
    g.push(strut([s * 2.6, y, z], [s * 2.6, y + h, z], 0.26, c.upper));
    g.push(strut([s * 2.6, y + 1.4, z], [s * 2.0, y + 3, z + reach], 0.12, c.upper));
  }
  g.push(box(5.6, 0.3, 0.3, { y: y + h - 0.4, z, color: c.upper }));
  return g;
}
/** A cowl vent at (x, y, z) turned to face ry. */
const cowl = (c, x, y, z, ry = 0, r = 0.45) => [P.cyl(r * 0.7, r * 0.7, 1.6, { x, y: y + 0.8, z, color: c.upper }, 10),
  P.cyl(r, r * 0.8, 1.0, { x: x + Math.sin(ry) * 0.12, y: y + 1.5, z: z + Math.cos(ry) * 0.12, rx: Math.cos(ry) * 1.1, rz: -Math.sin(ry) * 1.1, color: c.upper }, 10)];
/** A lifeboat in its davits at the house's side (s), z along. */
function davitBoat(c, x, y, z, len, s) {
  return [boat(c, x, y + 0.15, z, len, s), // in its chocks on the deck, the davits over it
    ...[-1, 1].flatMap((k) => [strut([x - s * 0.9, y, z + k * len * 0.32], [x - s * 0.9, y + 2.6, z + k * len * 0.32], 0.12, c.upper),
      strut([x - s * 0.9, y + 2.6, z + k * len * 0.32], [x, y + 2.3, z + k * len * 0.32], 0.1, c.upper)])];
}
/** A gun tub at z (on the poop or the forecastle) and its gun as a turning mount. */
const tub = (c, y, z) => cyl(2.1, 2.2, 1.1, { y: y + 0.55, z, color: c.upper }, 16);

/**
 * A merchant ship. o: len, beam, fb, draft, sheer, fore (forecastle length), poop (its length), house { z, len,
 * tiers }, funnel { z, r, h, rake }, hatches [z…], masts [{ z, h, reach }], kings [{ z, reach }], rake (masts),
 * guns { aft, fore } (calibre in m, or 0), flak [[x, z]…] oerlikons on the house, cargo 'barges' | 'crates', c (colours).
 */
export const freighter = (o) => ship(() => {
  const { c, len, beam, fb, draft, sheer = 1.4, fore, poop, house, hatches, masts = [], kings = [], rake = 0, guns = {}, flak = [], cargo } = o;
  const L = len / 2;
  const H = hull(len, beam, fb, draft, c, sheer);
  const parts = [...H.parts];
  parts.push(raised(H, c, L - fore, L - 0.8, 2.4), raised(H, c, -L + 1.5, -L + poop, 2.4));                 // forecastle, poop
  // the superstructure in tiers: the bridge deck, the officers' deck, the wheelhouse; the bridge wings
  const hz = house.z, hl = house.len, y0 = H.top(hz);
  parts.push(raised(H, c, hz - hl / 2, hz + hl / 2, 2.6, 4));
  parts.push(box(beam * 0.68, 2.6, hl * 0.72, { y: y0 + 2.6 + 1.3, z: hz + hl * 0.08, color: c.upper }));
  parts.push(box(beam * 0.46, 2.4, 6.5, { y: y0 + 5.2 + 1.2, z: hz + hl * 0.3, color: c.upper }));
  parts.push(...windows(0, y0 + 6.9, hz + hl * 0.3, beam * 0.46, 6.5));
  parts.push(box(beam * 0.98, 0.3, 2.6, { y: y0 + 5.35, z: hz + hl * 0.3 + 1.5, color: c.upper }));          // the bridge wings
  parts.push(...[-1, 1].map((s) => box(0.15, 1.0, 2.6, { x: s * beam * 0.49, y: y0 + 5.9, z: hz + hl * 0.3 + 1.5, color: c.upper })));
  parts.push(box(beam * 0.4, 0.15, 5, { y: y0 + 7.65, z: hz + hl * 0.3, color: c.upper }));                    // the flying bridge
  parts.push(strut([0, y0 + 7.7, hz + hl * 0.3 - 1.5], [0, y0 + 12, hz + hl * 0.3 - 1.8], 0.12, c.upper));   // the signal mast
  // the funnel and its cap, the cowl vents round it
  const f = house.funnel;
  parts.push(...funnel(c, 0, y0 + 5.2, f.z, f.r, f.h, f.rake ?? 0.05, { oval: 1.15 }));
  parts.push(P.cyl(f.r * 1.06, f.r * 1.06, 0.5, { y: y0 + 5.2 + f.h * Math.cos(f.rake ?? 0.05) - 0.3, z: f.z - f.h * Math.sin(f.rake ?? 0.05), color: BLACK }, 14));
  for (const s of [-1, 1]) parts.push(...cowl(c, s * beam * 0.22, y0 + 5.2, f.z + f.r + 1.2, 0), ...cowl(c, s * beam * 0.22, y0 + 5.2, f.z - f.r - 1.4, Math.PI));
  // the lifeboats in their davits on the officers' deck
  for (const s of [-1, 1]) parts.push(...davitBoat(c, s * beam * 0.25, y0 + 5.2, hz + hl * 0.02, 7.5, s));
  // the holds: hatches, masts and derricks, kingposts, vents
  for (const z of hatches) {
    parts.push(...hatch(H.top(z) + (Math.abs(z) > L - Math.max(fore, poop) ? 2.4 : 0), z, beam * 0.42, 9));
    if (cargo === 'barges') parts.push(...landingBarge(c, H.top(z) + 1.1, z));
    if (cargo === 'crates') parts.push(...[-1, 1].map((s) => P.box(2.2, 1.6, 3, { x: s * (beam * 0.32), y: H.top(z) + 0.8, z: z + 1, color: CRATE })));
  }
  for (const m of masts) parts.push(...cargoMast(c, H.top(m.z), m.z, m.h ?? 17, { rake, reach: m.reach }));
  for (const k of kings) parts.push(...kingposts(c, H.top(k.z), k.z, 9, k.reach));
  for (const m of masts) for (const s of [-1, 1]) parts.push(...cowl(c, s * 1.7, H.top(m.z), m.z + (m.reach[0] > 0 ? -2.2 : 2.2), s * 0.6));
  // the defensive guns in their tubs, the flak on the house
  const mounts = [];
  if (guns.aft) { const z = -L + poop * 0.4, y = H.top(z) + 2.4; parts.push(tub(c, y, z)); mounts.push({ geo: mount(c, { w: 2.4, h: 1.8, d: 2.8, barrels: 1, len: guns.aft * 38, cal: guns.aft }), at: [0, y + 1.1, z], aft: true, arc: 4 }); }
  if (guns.fore) { const z = L - fore * 0.45, y = H.top(z) + 2.4; parts.push(tub(c, y, z)); mounts.push({ geo: mount(c, { w: 2.0, h: 1.6, d: 2.4, barrels: 1, len: guns.fore * 40, cal: guns.fore }), at: [0, y + 1.1, z], aft: false, arc: 4 }); }
  for (const [x, z] of flak) parts.push(oerlikon(c, x, y0 + 5.5, hz + z, Math.sign(x) * Math.PI / 2));
  return { fixed: merge(parts), mounts };
});

/** A daihatsu landing barge lashed on a hatch: the ramp bow, the well, the coxswain's shelter aft. */
function landingBarge(c, y, z) {
  return [box(3.2, 1.3, 13, { y: y + 0.65, z, color: c.boat }), box(3.0, 0.9, 1.6, { y: y + 0.9, z: z + 6.6, rx: -0.4, color: c.boat }),
    P.box(2.4, 0.3, 9, { y: y + 1.0, z: z - 0.5, color: 0x2e3032 }), box(1.4, 1.2, 1.6, { y: y + 1.9, z: z - 5.4, color: c.boat })];
}

const MERCHANT = { hull: 0x5c6266, deck: 0x7a6e5a, upper: 0x8a9094, gun: 0x60666a, black: BLACK, boat: 0x8e928c };
export const buildSowLiberty = freighter({ c: MERCHANT, len: 135, beam: 17.3, fb: 6.2, draft: 8.2, fore: 15, poop: 17, rake: 0.02,
  house: { z: -4, len: 22, funnel: { z: -8, r: 1.5, h: 9.5, rake: 0.04 } },
  hatches: [48, 33, 15, -27, -45], masts: [{ z: 41, reach: [7, -7] }, { z: 24, reach: [8, -8] }, { z: -36, reach: [-8, 8] }],
  guns: { aft: 0.1, fore: 0.076 }, flak: [[-6.5, 8], [6.5, 8], [-6, -10], [6, -10]] });
export const buildSowHansaA = freighter({ c: MERCHANT, len: 112, beam: 16.2, fb: 5.8, draft: 7, fore: 12, poop: 14,
  house: { z: -2, len: 20, funnel: { z: -6, r: 1.7, h: 8.5, rake: 0.05 } },
  hatches: [39, 24, -24, -38], masts: [{ z: 31.5, reach: [7, -7] }, { z: -31, reach: [7, -7] }], kings: [{ z: 15, reach: 8 }],
  guns: { aft: 0.037 }, flak: [[-6, 6], [6, 6]], cargo: 'crates' });
export const buildSowSovietSteamer = freighter({ c: MERCHANT, len: 105, beam: 14.6, fb: 5.4, draft: 6.6, sheer: 2.2, fore: 11, poop: 13, rake: 0.09,
  house: { z: 0, len: 18, funnel: { z: -3, r: 1.3, h: 12, rake: 0.12 } },
  hatches: [36, 22, -22, -35], masts: [{ z: 29, h: 19, reach: [7, -7] }, { z: -28.5, h: 18, reach: [7, -7] }],
  guns: { aft: 0.045 }, flak: [[-5, 4], [5, 4]] });
export const buildSowType2A = freighter({ c: MERCHANT, len: 128, beam: 17.2, fb: 6, draft: 8, fore: 14, poop: 12,
  house: { z: -26, len: 24, funnel: { z: -32, r: 2.1, h: 6.5, rake: 0 } },
  hatches: [46, 31, 14, -3], masts: [{ z: 38.5, reach: [7, -7] }], kings: [{ z: 22.5, reach: 8 }, { z: 5.5, reach: -8 }],
  guns: { aft: 0.075, fore: 0.075 }, flak: [[-6.5, 6], [6.5, 6]], cargo: 'barges' });
