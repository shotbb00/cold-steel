// Axis artillery for State of War: 1942, on the detailed towed-gun generator (sow42Kit.js towed): the leFH 18 on its
// split trails and spoked wheels with the shield, the sFH 18 (bigger, no shield, recoil cylinders above and below),
// the 17 cm K 18 on its box trail.
import { towed } from './sow42Kit.js';
export const buildSowLeFH18 = towed('lefh18', { L: 2.94, r: 0.065, wheelR: 0.65, track: 1.86, trailLen: 3.3, shield: 'small', spokes: true, recoil: 'over', pitch: 0.3 });
export const buildSowSfh18 = towed('sfh18', { L: 4.4, r: 0.09, wheelR: 0.66, track: 2.0, trailLen: 4.2, heavy: true, recoil: 'both', pitch: 0.38 });
export const buildSowK18 = towed('k18', { L: 8.5, r: 0.1, wheelR: 0.6, track: 2.2, trailLen: 5.6, heavy: true, recoil: 'both', box: true, pitch: 0.2 });
