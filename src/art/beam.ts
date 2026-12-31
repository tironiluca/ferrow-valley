import { grain, int, times } from './colour.ts';
import type { Model } from './voxels.ts';

/*
 * What holds the gate up at night. A post, a beam across the top, and Hild's weights on one end of it. It looks a bit like a pair of scales, which
 * is what it is.
 */

const WOOD = int('#9c6b3f');
const IRON = int('#5a6378');
const within = (value: number, from: number, to: number): boolean => value >= from && value <= to;

export const BEAM_MODELS: { beam: Model } = {
  beam: {
    size: [1, 1], high: 44, margin: 4,
    solid: (x, y, z) => {
      if (within(x, 14, 18) && within(y, 14, 18) && z < 38) return 1;
      // Two struts, so that it stands in the wind as well.
      if (within(y, 14, 18) && z < 14 && Math.abs(Math.abs(x - 16) - (13 - z) * 0.8) < 1.6) return 1;
      if (within(y, 14, 17) && x >= -3 && x <= 35 && Math.abs(z - (38 + (16 - x) * 0.06)) < 1.8) return 2;
      if (within(z, 30, 37) && y === 16 && (x === 27 || x === 33)) return 3;
      return (within(x, 25, 29) && within(y, 13, 18) && within(z, 22, 29)) || (within(x, 31, 35) && within(y, 14, 17) && within(z, 25, 29)) ? 4 : 0;
    },
    paint: (what, x, y, z, face) => {
      if (what === 3) return int('#d8c49a');
      const light = face === 'top' ? 1.12 : face === 'south' ? 1 : 0.84;
      if (what === 4) return times(IRON, light * (z > 27 ? 1.2 : 1) * (0.94 + grain(x + y, z) * 0.12));
      const lines = what === 2 ? (z + Math.floor(x / 9)) % 3 === 0 : (x + y) % 4 === 0;
      return times(WOOD, light * (lines ? 0.86 : 1) * (0.94 + grain(x + y, z) * 0.12));
    },
  },
};
