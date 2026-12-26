import { ball, blob, both, cut, eye, limb, mark, spikes, type Sculpture, type Solid } from '../sculpt.ts';
import { claws, crack, fang, flame, line } from './kit.ts';

/*
 * The five that stories are about. Everybody else is drawn on a sheet of 64 or 78, and these get 96: they should be too big for
 * the picture, and know it. Each one brings its own light, because nobody here is going to lend them any.
 */

const turn = (degrees: number) => [Math.cos(degrees / 57.3), Math.sin(degrees / 57.3)] as const;
const ring = (colour: string, x: number, y: number, r: number, thick: number, from = 0, to = 360): Solid =>
  limb(colour, Array.from({ length: 37 }, (_, i) => { const [c, s] = turn(from + ((to - from) * i) / 36); return [x + c * r, y + s * r, thick] as const; }), { glow: true });

const GOLD = '#f2b632';
const WAX = '#f4ead2';

/** Holds one candle, and has never dropped it. */
const candle = (x: number, y: number, tall: number, lean = 0): Solid[] => [
  cut(WAX, [[x - 2.3, y], [x - 2.1, y - tall], [x + 2.1, y - tall], [x + 2.3, y]]), limb(WAX, [[x - 1.8, y - tall + 0.6, 0.9], [x - 1.9, y - tall * 0.45, 0.8]]),
  ball(GOLD, x, y + 0.6, 4.8, 1.8, 0, { tex: 'metal' }), ball(GOLD, x, y + 2.6, 2.2, 1.8, 0, { tex: 'metal' }),
  ...flame(x, y - tall + 0.4, 6.4, 12.5, lean, '#39c8ff', '#f2ffff'),
];

/** One leaf of a lotus: round at the foot, pointed at the end, with a fold down the middle. */
const petal = (colour: string, x: number, y: number, long: number, angle: number): Solid => {
  const [c, s] = turn(angle);
  const at = (r: number, off: number) => [x + c * r - s * off, y + s * r + c * off] as const;
  return cut(colour, [at(-4, 0), at(0, -5.4), at(long * 0.45, -7.8), at(long, 0), at(long * 0.45, 7.8), at(0, 5.4)]);
};

/** A flight feather, from a shoulder outwards. */
const plume = (colour: string, x: number, y: number, angle: number, from: number, to: number, wide: number): Solid => {
  const [c, s] = turn(angle);
  const at = (r: number, off: number) => [x + c * r - s * off, y + s * r + c * off] as const;
  return cut(colour, [at(from, -wide * 0.6), at(from + (to - from) * 0.55, -wide), at(to, 0), at(from + (to - from) * 0.6, wide), at(from, wide * 0.6)], { tex: 'feather' });
};

const WHITE_OF_EYE = '#fff6d8';
/** Soft, and folded over at the top, where a hell hound would have a horn. */
const ear = (colour: string, x: number, y: number, angle: number, size = 1): Solid[] => {
  const [c, s] = turn(angle);
  const at = (across: number, up: number) => [x + (c * across + s * up) * size, y + (s * across - c * up) * size] as const;
  return [cut(colour, [at(-7, -4), at(-6, 11), at(-1, 19), at(5, 12), at(7, -4)], { tex: 'fur' }), cut('#c98a8a', [at(-3.4, -1), at(-3, 9), at(-0.6, 13.6), at(2.4, 8), at(3.4, -1)])];
};

export const LEGENDS = {
  // Sat on a hoard for a thousand years, and then let go of it. One coin is still here. It is a very good coin.
  fafnirvana: {
    aura: '#ffd34a',
    size: 96,
    parts: [
      ...Array.from({ length: 32 }, (_, i) => { const [c, s] = turn(i * 11.25); const far = [66, 53, 58, 53][i % 4]!; return limb('#ffe48a', [[48 + c * 46, 6 + s * 46, i % 4 ? 1.2 : 2.2], [48 + c * far, 6 + s * far, 0.3]], { glow: true }); }),
      ring('#ffcf4a', 48, 6, 44, 1.7), ring('#fff2b8', 48, 6, 37, 0.8),
      ...Array.from({ length: 16 }, (_, i) => { const [c, s] = turn(i * 22.5 + 11.25); return ball('#fff2b8', 48 + c * 40.5, 6 + s * 40.5, 1.4, 1.4, 0, { glow: true }); }),
      // Wings, folded out like a screen behind somebody important.
      ...both(48,
        cut('#a8243c', [[60, 46], [76, 14], [96, -8], [104, 12], [112, 22], [106, 34], [108, 48], [96, 50], [88, 62], [78, 56], [66, 62]]), mark(blob('#d8483e', [[70, 38], [84, 14], [95, 4], [96, 26], [90, 44], [76, 50]])),
        limb('#d99a2a', [[60, 48, 3.4], [78, 14, 2.8], [96, -9, 1]], { tex: 'scales' }), limb('#d99a2a', [[78, 15, 2.2], [98, 14, 1.6], [112, 22, 0.6]]), limb('#d99a2a', [[76, 19, 2.2], [94, 32, 1.6], [108, 48, 0.6]]), limb('#d99a2a', [[73, 26, 2], [82, 44, 1.4], [88, 62, 0.6]]),
        cut('#ffe9b0', [[93, -5], [99, -8], [98, -17], [94, -11]])),
      // The tail goes round once, and has a look at you from the other side.
      limb('#e09a24', [[60, 82, 7], [82, 86, 6.4], [98, 78, 5], [104, 64, 3.6], [100, 54, 2.2]], { tex: 'scales' }), ...[[80, 80], [90, 77], [97, 71], [100, 63]].map(([x, y]) => cut('#ffe9b0', [[x! - 2.6, y! + 1], [x! + 1, y! - 6.5], [x! + 2.4, y! + 1.6]])),
      cut('#ffcf4a', [[100, 56], [92, 48], [97, 38], [101, 30], [107, 40], [109, 50]], { tex: 'metal' }),
      // Somebody has to sit on something, and gold was available.
      ...both(48, ...([[84, 88, 42, -16, '#c94f78'], [78, 86, 42, -36, '#e87a9a'], [72, 84, 40, -56, '#c94f78'], [82, 93, 34, 1, '#ff9db4']] as const).map(([x, y, r, a, colour]) => petal(colour, x, y, r, a))),
      blob('#f0ac2c', [[24, 88], [30, 60], [36, 48], [60, 48], [66, 60], [72, 88], [48, 95]], { tex: 'scales' }),
      blob('#ffe7a6', [[36, 88], [37, 62], [42, 50], [54, 50], [59, 62], [60, 88], [48, 92]]), ...[58, 65, 72, 79].map((y) => line([[38.6, y, 0.4], [48, y + 2.4, 0.9], [57.4, y, 0.4]], '#d99a2a')),
      ...both(48, limb('#f8bd3e', [[62, 78, 9], [78, 84, 8], [70, 90, 6.6], [50, 90, 5.4]], { tex: 'scales' }), ...claws(38, 91, 3, 3, '#fff2d0')),
      ...both(48, petal('#e87a9a', 80, 95.4, 21, -72), petal('#ffb3c4', 65, 96, 18, -83)), petal('#ffd3dc', 48, 96.4, 17, -90),
      // Cupped hands. What is above them stays there by itself.
      ...both(48, limb('#f8bd3e', [[61, 53, 6.6], [73, 66, 5.6], [64, 76, 4.6], [53, 76, 4]], { tex: 'scales' }), ball('#f8bd3e', 61, 51, 8, 7.2, 20, { tex: 'scales' }), cut('#ffe9b0', [[66, 46], [76, 40], [71, 52]]), ...claws(50, 74.6, 2, 2.6, '#fff2d0')),
      ring('#fff6d0', 48, 65, 7.6, 0.5), ball('#ffcf4a', 48, 65, 5.4, 5.4, 0, { glow: true }), ball('#fff6d0', 47, 64, 3, 3, 0, { glow: true, soft: true }), mark(cut('#d99a2a', [[48, 61.4], [50, 65], [48, 68.6], [46, 65]], { flat: true })),
      // Neck, mane and a head that has forgiven you already.
      limb('#f0ac2c', [[48, 52, 10], [48, 38, 9], [48, 28, 9.6]], { tex: 'scales' }), spikes('#b5303c', 48, 24, 13, 27, 15, 150, 390, { sweep: 9 }),
      ...both(48, limb('#ffe9b0', [[56, 8, 3.8], [66, -4, 3.2], [68, -18, 2.4], [61, -30, 0.7]], { tex: 'metal' }), limb('#ffe9b0', [[66, -5, 2.2], [76, -10, 1.6], [80, -19, 0.5]], { tex: 'metal' }), cut('#f8bd3e', [[60, 18], [76, 10], [70, 26], [60, 28]], { tex: 'scales' })),
      blob('#f8bd3e', [[33, 14], [38, 4], [48, 0], [58, 4], [63, 14], [60, 26], [54, 38], [48, 41], [42, 38], [36, 26]], { tex: 'scales' }),
      blob('#ffd77a', [[39, 28], [43, 22], [53, 22], [57, 28], [56, 36], [48, 40], [40, 36]], { tex: 'scales' }), ...both(48, ball('#7a3a10', 52.6, 27.4, 1.5, 1, 30, { flat: true }), fang(54.6, 34.6, 5, 2)), line([[38.6, 33, 0.5], [43, 35.8, 0.8], [48, 35, 0.8], [53, 35.8, 0.8], [57.4, 33, 0.5]], '#5a2408'),
      ...both(48, limb('#fff2c0', [[56, 30, 1.7], [70, 34, 1.5], [82, 28, 1.2], [90, 34, 0.9], [100, 28, 0.3]], { glow: true })), cut('#fff2c0', [[44, 39], [52, 39], [50, 48], [48, 55], [46, 48]], { tex: 'fur' }),
      ...both(48, limb('#ffe9b0', [[50.6, 15, 1.3], [57, 10.4, 1.8], [63, 11, 0.7]])),
      cut('#1f6a5a', [[48, 0.6], [51.4, 7], [48, 13.4], [44.6, 7]]), cut('#7affd8', [[48, 2.6], [50, 7], [48, 11.4], [46, 7]], { glow: true }),
      eye(40.4, 17.4, 5, 2.5, 6, '#fff6c8', { lid: 0.44, pupil: 'none', trail: [-10, -5] }), eye(55.6, 17.4, 5, 2.5, -6, '#fff6c8', { lid: 0.44, pupil: 'none', trail: [10, -5] }),
    ],
  },

  // Invented writing. This is what it has written so far.
  itzamnesia: {
    aura: '#5affb0',
    size: 96,
    parts: [
      // One long book, folded like a screen, and open at every page at once.
      ...both(48, ...Array.from({ length: 7 }, (_, i): Solid[] => {
        const [from, to] = [-98 + i * 19, -98 + (i + 1) * 19];
        const [near, far] = [i % 2 ? 27 : 23, i % 2 ? 70 : 62];
        const at = (angle: number, r: number) => { const [c, s] = turn(angle); return [48 + c * r, 40 + s * r] as const; };
        const [near2, far2] = [i % 2 ? 23 : 27, i % 2 ? 62 : 70];
        const [a, b] = [at(from, far), at(to, far2)];
        const middle = from + 9.5;
        return [
          cut(i % 2 ? '#d8bd86' : '#f8eac6', [at(from, near), a, b, at(to, near2)]),
          limb('#b5402f', [[a[0], a[1], 1.5], [b[0], b[1], 1.5]]),
          ...[36, 44, 52].flatMap((r, row): Solid[] => {
            const [x, y] = at(middle, r);
            const [c, s] = turn(middle + 90);
            if ((i + row) % 3 === 0) return [-3, 0, 3].slice(0, 1 + ((i * 2 + row) % 3)).map((off) => mark(ball('#8a2f22', x + c * off, y + s * off, 1.15, 1.15, 0, { flat: true })));
            return [mark(limb((i + row) % 3 === 1 ? '#8a2f22' : '#1f7a6a', [[x - c * 4.4, y - s * 4.4, 1], [x + c * 4.4, y + s * 4.4, 1]], { flat: true }))];
          }),
        ];
      }).flat()),
      ring('#5affb0', 48, 40, 74, 0.6, 175, 365),
      // The tail comes round, and holds the place.
      limb('#23805a', [[62, 84, 9], [84, 91, 8], [103, 82, 6.2], [111, 64, 4.6], [105, 50, 3.2], [97, 52, 1.8]], { tex: 'scales' }), ...[[78, 84], [90, 82], [100, 74], [106, 62]].map(([x, y]) => cut('#ff9a4a', [[x! - 3, y! + 2], [x! + 2, y! - 7], [x! + 3.4, y! + 1.4]])),
      cut('#8a2f22', [[94, 50], [101, 47], [104, 66], [98, 62], [94, 68]]),
      // A hat that used to be several birds. They have all been asked.
      ...both(48, ...Array.from({ length: 5 }, (_, i) => plume(i % 2 ? '#1f9d7c' : '#2fc29a', 50 + i * 2.6, 0, -88 + i * 17, 2, 41 - i * 3.4, 4.6)), ...Array.from({ length: 3 }, (_, i) => plume(i % 2 ? '#e8c25a' : '#d9503f', 52 + i * 3, 1, -80 + i * 22, 0, 22 - i * 2, 3.6))),
      blob('#2f9464', [[25, 88], [28, 62], [36, 47], [60, 47], [68, 62], [71, 88], [48, 95]], { tex: 'scales' }),
      blob('#f0e2a0', [[36, 88], [37, 62], [42, 50], [54, 50], [59, 62], [60, 88], [48, 92]]), ...[60, 67, 74, 81].map((y) => line([[38.4, y, 0.4], [48, y + 2.4, 0.9], [57.6, y, 0.4]], '#c9a24a')),
      ...both(48, limb('#37a571', [[62, 80, 9.6], [80, 86, 8.2], [72, 92, 6.8], [56, 92, 5.4]], { tex: 'scales' }), ...claws(52, 93, 3, 3.4, '#fff2d0'), ...[[70, 74, 1.8], [76, 80, 1.5], [66, 68, 1.4]].map(([x, y, r]) => mark(ball('#8ff0b8', x!, y!, r!, r!, 0, { glow: true, soft: true })))),
      // Jade, for the shoulders. It clinks when it nods.
      ...both(48, limb('#e8b84a', [[50, 58, 1.8], [58, 54, 2], [66, 47, 1.8]], { tex: 'metal' }), ...[[53, 58.6], [58.4, 56], [63.4, 52]].map(([x, y]) => ball('#3fd0a0', x!, y! + 1.6, 2.5, 3.1, 0)), ball('#3fd0a0', 48, 61, 3.4, 4.2, 0)),
      // The page it is on, and the pen that it was looking for.
      cut('#f8eac6', [[21, 68], [47, 73], [45, 90], [19, 85]]), cut('#d8bd86', [[21, 68], [47, 73], [46.8, 75.4], [20.8, 70.4]]),
      ...[0, 1, 2].map((i) => limb('#ffb02e', [[24.6, 74 + i * 3.6, 0.9], [34, 75.8 + i * 3.6, 0.9]], { glow: true })), ...[0, 1, 2, 3].map((i) => ball('#ffb02e', 38 + (i % 2) * 3.4, 77 + Math.floor(i / 2) * 4.4 + (i % 2) * 0.6, 1.1, 1.1, 0, { glow: true })),
      limb('#37a571', [[33, 53, 7.4], [20, 63, 6.2], [19, 76, 5], [25, 80, 4]], { tex: 'scales' }), ...claws(23, 80, 3, 3, '#fff2d0'),
      limb('#37a571', [[63, 53, 7.4], [79, 61, 6.2], [84, 48, 5]], { tex: 'scales' }), plume('#ff6a4a', 84, 45, -64, -4, 44, 4.6), limb('#fff2d0', [[78, 57, 1], [84, 45, 1.2], [101, 10, 0.5]]), cut('#17131f', [[76, 61], [79.4, 54], [81, 56]]), ball('#37a571', 84, 46, 4.8, 4.8, 0, { tex: 'scales' }), ...claws(81, 44, 3, 2.6, '#fff2d0'),
      // An iguana wears its chin outside.
      cut('#e88a3c', [[36, 31], [60, 31], [58, 46], [48, 59], [38, 46]], { tex: 'scales' }), ...[[44, 40], [52, 40], [48, 46], [48, 35]].map(([x, y]) => mark(ball('#ffe27a', x!, y!, 1.6, 1.6, 0, { glow: true, soft: true }))),
      blob('#3fae78', [[28, 20], [32, 6], [41, -2], [55, -2], [64, 6], [68, 20], [61, 31], [48, 36], [35, 31]], { tex: 'scales' }),
      ...both(48, ball('#c8f0b0', 64, 26, 5.2, 5.2, 0), mark(ring('#1f7a5a', 64, 26, 3, 0.5)), ball('#e8b84a', 70, 15, 4.6, 4.6, 0, { tex: 'metal' }), ball('#3fd0a0', 70, 15, 2.4, 2.4, 0, { glow: true }), limb('#d9503f', [[70, 20, 1.4], [71, 30, 1.1], [70, 38, 0.6]])),
      blob('#8fdca0', [[37, 24], [42, 17], [54, 17], [59, 24], [56, 31], [48, 33.6], [40, 31]], { tex: 'scales' }), ...both(48, ball('#1c4a3a', 51.8, 22.4, 1.4, 1, 24, { flat: true })), line([[35, 27.4, 0.5], [41, 30.2, 0.8], [48, 29, 0.8], [55, 30.2, 0.8], [61, 27.4, 0.5]]),
      ...[44.5, 48, 51.5].map((x, i) => cut('#ff9a4a', [[x - 1.6, 18 - (i % 2)], [x, 11 - (i % 2) * 2], [x + 1.6, 18 - (i % 2)]])),
      limb('#e8b84a', [[31, 3, 2.4], [40, -2.4, 3], [48, -3.6, 3.4], [56, -2.4, 3], [65, 3, 2.4]], { tex: 'metal' }), cut('#d9503f', [[48, -14], [55, -6], [48, 3], [41, -6]]), ball('#3fd0a0', 48, -5.4, 3.6, 3.6, 0, { glow: true }), ball('#eafff6', 47, -6.4, 1.3, 1.3, 0, { glow: true, soft: true }),
      // It knows exactly where the glasses are, for once.
      eye(39, 13.6, 5.2, 3.6, 4, '#fff2a0', { lid: 0.36, pupil: 'slit', gaze: 0.15, trail: [-15, -7] }), eye(57, 13.6, 5.2, 3.6, -4, '#fff2a0', { lid: 0.36, pupil: 'slit', gaze: -0.15, trail: [15, -7] }),
      ring('#ffe6a0', 39, 13.6, 7.4, 0.95), ring('#ffe6a0', 57, 13.6, 7.4, 0.95), limb('#ffe6a0', [[46, 12.6, 0.9], [48, 11.6, 0.9], [50, 12.6, 0.9]], { glow: true }),
    ],
  },

  // Dinner for two hundred, at the bottom of the lagoon. Nobody has ever answered the invitation.
  krakendelabra: {
    aura: '#3ae0ff',
    size: 96,
    parts: [
      ring('#1f8ab0', 48, 22, 44, 0.7, 150, 390), ring('#7af0ff', 48, 22, 39, 0.5, 165, 375),
      // Two at the back, two in the middle, two in front, and two that go wherever they like.
      ...both(48,
        limb('#0e4656', [[58, 58, 6], [76, 48, 5.4], [88, 26, 4.4], [86, 4, 3.6], [82, -14, 2.8]], { tex: 'scales' }), ...candle(82, -17, 10, 1),
        limb('#125a6a', [[58, 64, 7], [84, 62, 6.4], [103, 46, 5.2], [106, 26, 4], [102, 11, 3]], { tex: 'scales' }), ...candle(102, 8, 11, -1)),
      // The mantle. It is the size of a mill, and it can blush.
      cut('#0f5262', [[48, -40], [58, -24], [76, -22], [68, -6], [66, 10], [30, 10], [28, -6], [20, -22], [38, -24]], { tex: 'scales' }),
      blob('#176e80', [[48, -38], [60, -20], [68, 6], [70, 28], [64, 46], [48, 54], [32, 46], [26, 28], [28, 6], [36, -20]], { tex: 'scales' }),
      mark(blob('#22909c', [[42, -28], [48, -34], [52, -20], [50, 4], [42, 10], [36, -2]])), ...both(48, ...[[59, -8, 2.2], [62, 4, 1.7], [55, -18, 1.5], [57, 8, 1.3], [64, 16, 1.4]].map(([x, y, r]) => mark(ball('#7affe8', x!, y!, r!, r! * 1.25, 0, { glow: true })))),
      // Chandelier, worn as a crown.
      limb(GOLD, [[29, 13, 1.7], [38, 19, 1.9], [48, 21, 2.1], [58, 19, 1.9], [67, 13, 1.7]], { tex: 'metal' }), cut(GOLD, [[48, 28.5], [44.4, 21], [48, 13], [51.6, 21]], { tex: 'metal' }), cut('#7affe8', [[48, 25.6], [46.2, 21], [48, 16.6], [49.8, 21]], { glow: true }),
      ...both(48, ball(GOLD, 58, 19, 2.6, 2.6, 0, { tex: 'metal' }), limb(GOLD, [[67, 13, 1.8], [73, 8, 1.4], [72, 2, 1]], { tex: 'metal' })), 
      // Everybody expects it to be furious. It is only the brow.
      ...both(48, cut('#0b3c4a', [[50, 34], [57, 27], [69, 23], [72, 30], [64, 32], [54, 37]], { tex: 'scales' })),
      eye(38.4, 35, 7, 4.2, 14, '#ffe27a', { lid: 0.2, pupil: 'bar', gaze: 0.1, trail: [-16, -5] }), eye(57.6, 35, 7, 4.2, -14, '#ffe27a', { lid: 0.2, pupil: 'bar', gaze: 0.1, trail: [16, -5] }),
      // A beard with opinions.
      ...both(48, ...[[53, 5, 74, 3.4], [58, 11, 72, 3.2], [63, 17, 66, 3]].map(([x, out, end, r]) => limb('#1c7c8c', [[x!, 46, r! + 1.2], [x! + out! * 0.5, 56, r!], [x! + out!, end! - 4, r! * 0.7], [x! + out! * 0.6, end!, 0.5]]))),
      limb('#22909c', [[48, 46, 4.6], [47, 58, 3.8], [50, 70, 2.8], [46, 79, 0.7]]),
      ...both(48,
        limb('#176e80', [[56, 62, 8], [80, 79, 7.4], [108, 78, 6], [122, 62, 4.8], [121, 44, 3.4]], { tex: 'scales' }), ...[[72, 75, 40], [96, 81, 0], [116.4, 71, -52]].map(([x, y, a]) => ball(GOLD, x!, y!, 2.4, 7.8 - Math.abs(x! - 72) * 0.05, a!, { tex: 'metal' })), ...candle(121, 41, 12, 1),
        limb('#1d8090', [[53, 66, 8.6], [62, 86, 8], [80, 93, 6.4], [90, 90, 4.4], [92, 84, 2.4], [87, 82, 1]], { tex: 'scales' }), ...[[62, 90, 4], [70, 93.4, 3], [78, 95, 2.4]].map(([x, y, r]) => ball('#bff5ee', x!, y! - 2, r! * 0.8, r! * 0.55))),
      ...both(48, ball(GOLD, 58, 77, 9, 2.6, 58, { tex: 'metal' })),
      // The best one, for guests.
      cut(GOLD, [[44, 72], [52, 72], [50, 80], [54, 90], [42, 90], [46, 80]], { tex: 'metal' }), ball(GOLD, 48, 91, 11, 3, 0, { tex: 'metal' }), ...candle(48, 70, 12),
    ],
  },

  // Three thousand years at the gate, and this is the day off. One of it is hungry, one of it is asleep, and the one in the middle is so glad that you came.
  cerberest: {
    aura: '#ff9a5a',
    size: 96,
    parts: [
      // The evening that it has brought along, coming through a gate that is standing open for once.
      ...Array.from({ length: 26 }, (_, i) => { const a = 188 + i * 6.6; const [c, s] = turn(a); const far = [70, 56, 62, 56][i % 4]!; return limb('#ffb27a', [[48 + c * 47, 30 + s * 47, i % 4 ? 0.9 : 1.8], [48 + c * far, 30 + s * far, 0.3]], { glow: true }); }),
      ring('#ff9a5a', 48, 30, 46, 1.5, 180, 360), ring('#ffe0a8', 48, 30, 40, 0.7, 180, 360),
      ...both(48, cut('#5a5070', [[88, 88], [88, 28], [100, 28], [100, 88]], { tex: 'roof' }), cut('#6d6288', [[85, 30], [85, 23], [103, 23], [103, 30]], { tex: 'roof' }), cut('#6d6288', [[85, 93], [85, 86], [103, 86], [103, 93]], { tex: 'roof' }), ...flame(94, 22, 8, 16, 1, '#ff7a3a', '#ffe08a')),
      // The tail is a snake. It is also in a very good mood.
      limb('#4f9a78', [[72, 88, 6], [90, 92, 5.4], [106, 88, 4.8], [111, 76, 4.2], [108, 68, 3.6], [116, 66, 4]], { tex: 'scales' }), ball('#5cb088', 118, 65, 6, 4.4, 14, { tex: 'scales' }), line([[115, 68.4, 0.4], [120, 69, 0.6], [123.4, 66.4, 0.4]]), limb('#d8453a', [[123, 67, 0.7], [128, 68, 0.6], [131, 66, 0.3]]), limb('#d8453a', [[128, 68, 0.6], [131, 70, 0.3]]),
      ball(WHITE_OF_EYE, 118.6, 62.6, 1.7, 1.7, 0, { flat: true }), ball('#17131f', 119, 62.8, 0.9, 0.9, 0, { flat: true, soft: true }),
      // One dog.
      blob('#463a5c', [[17, 90], [20, 66], [32, 52], [64, 52], [76, 66], [79, 90], [48, 97]], { tex: 'fur' }),
      ...both(48, blob('#51446a', [[62, 94], [62, 78], [72, 70], [82, 78], [84, 94], [73, 98]], { tex: 'fur' }), ball('#5e5078', 75, 95, 9.4, 4.8, 0, { tex: 'fur' }), ...claws(69, 97, 4, 3, '#fff2d0')),
      blob('#e8b48a', [[34, 90], [35, 68], [42, 58], [54, 58], [61, 68], [62, 90], [48, 95]], { tex: 'fur' }),
      ...both(48, limb('#51446a', [[60, 64, 8.6], [62, 80, 7.4], [61, 92, 6.8]], { tex: 'fur' }), ball('#5e5078', 60, 95, 8, 4.8, 0, { tex: 'fur' }), ...claws(55, 97, 4, 3, '#fff2d0')),
      ...both(48, spikes('#3a304e', 72, 62, 6, 13, 7, -80, 70, { tex: 'fur' })),

      // Left: has read the sign with the opening hours of the kitchen. The bib was its own idea.
      limb('#463a5c', [[33, 60, 11], [20, 50, 10], [10, 38, 9.4]], { tex: 'fur' }), limb('#b8453f', [[13, 51, 2.6], [20, 49, 2.8], [27, 42, 2.6]], { tex: 'metal' }),
      cut('#fff6e4', [[4, 46], [20, 42], [25, 60], [14, 70], [2, 62]]), line([[5.6, 60, 0.5], [13.6, 66, 0.6], [22.4, 58, 0.5]], '#d8604a'),
      ...ear('#3a304e', -4, 20, -34), ...ear('#3a304e', 23, 14, 22),
      blob('#5a4c74', [[-8, 30], [-4, 16], [8, 10], [20, 12], [26, 24], [22, 36], [8, 42], [-4, 40]], { tex: 'fur' }), blob('#e8b48a', [[-9, 36], [-4, 28], [6, 27], [12, 34], [9, 43], [-2, 46], [-8, 43]], { tex: 'fur' }),
      cut('#7a2a3a', [[-8, 38], [1, 40.6], [10, 37], [7, 46.5], [-2, 49], [-7, 45]]), blob('#ff8a96', [[-2, 43], [4, 42], [5, 52], [2, 58], [-2, 54]]), line([[1.4, 44, 0.3], [1.8, 54, 0.4]], '#c94f60'), fang(-5.4, 39, 4, 2.2), fang(7.2, 38.6, 4, 2.2),
      ball('#1d1626', -1.6, 30.4, 4.2, 3, -8), ball('#8f86a8', -2.8, 29.2, 1.2, 0.8, 0, { flat: true, soft: true }),
      eye(3.4, 22, 4.6, 4.6, 6, '#ffd34a', { lid: 0, pupil: 'dot', gaze: 0.3, trail: [-8, -3] }), eye(16, 21, 4.6, 4.8, -6, '#ffd34a', { lid: 0, pupil: 'dot', gaze: 0.3, trail: [8, -3] }),

      // Right: on watch. It has been on watch for so long that somebody has knitted it something.
      limb('#463a5c', [[63, 60, 11], [78, 54, 10], [88, 47, 9.4]], { tex: 'fur' }), limb('#b8453f', [[70, 46, 2.6], [78, 54, 2.8], [83, 62, 2.6]], { tex: 'metal' }),
      ...ear('#3a304e', 75, 33, -30), ...ear('#3a304e', 105, 38, 40),
      blob('#5a4c74', [[72, 46], [74, 33], [85, 26], [99, 29], [106, 41], [102, 53], [90, 59], [77, 57]], { tex: 'fur' }), blob('#e8b48a', [[80, 54], [84, 46], [93, 45], [101, 51], [100, 60], [91, 64], [82, 61]], { tex: 'fur' }),
      ball('#1d1626', 91, 48.4, 4.2, 3, 8), ball('#8f86a8', 90, 47.2, 1.2, 0.8, 0, { flat: true, soft: true }), line([[84, 57, 0.4], [88, 59.4, 0.7], [91, 57, 0.6], [94.4, 59.6, 0.7], [98.6, 57.4, 0.4]]),
      line([[77.6, 42, 0.5], [81, 44.2, 0.9], [85, 42.8, 0.5]]), line([[95, 43.6, 0.5], [98.8, 45.4, 0.9], [102, 43.6, 0.5]]),
      cut('#6fa0d8', [[73, 34], [82, 24], [96, 24], [103, 33], [112, 40], [120, 54], [113, 52], [104, 45], [99, 33], [86, 30]]), limb('#f4f0ff', [[72.6, 35, 2.8], [80, 29.6, 3], [90, 28.4, 3.2], [99, 31.4, 3], [104, 36.6, 2.6]], { tex: 'fur' }), ball('#f4f0ff', 118, 56, 4.4, 4.4, 0, { tex: 'fur' }), ...[[84, 25.6], [94, 25.4], [107, 40]].map(([x, y]) => mark(ball('#ffe27a', x!, y!, 1.2, 1.2, 0, { glow: true, soft: true }))),
      ...[[106, 22, 1.4], [113, 14, 2], [122, 4, 2.8]].map(([x, y, r]) => ring('#cfe4ff', x!, y!, r!, 0.6)),

      // Middle. Nobody has ever run towards it before.
      limb('#4d4066', [[48, 66, 13], [48, 48, 12.6], [48, 30, 12]], { tex: 'fur' }), ...both(48, spikes('#3a304e', 58, 46, 5, 12, 6, -70, 60, { tex: 'fur' })),
      limb('#c8504a', [[34, 47, 3], [41, 51.6, 3.4], [48, 53, 3.6], [55, 51.6, 3.4], [62, 47, 3]], { tex: 'metal' }), ...both(48, ball(GOLD, 57, 50.4, 1.6, 1.6, 0, { tex: 'metal' })),
      ...ear('#3a304e', 30, 0, -26, 1.25), ...ear('#3a304e', 66, 0, 26, 1.25),
      blob('#66577f', [[28, 14], [31, -4], [42, -13], [54, -13], [65, -4], [68, 14], [61, 28], [48, 33], [35, 28]], { tex: 'fur' }),
      cut('#8a7aa8', [[48, -13], [52, 0], [48, 12], [44, 0]], { tex: 'fur' }), blob('#f0c49a', [[34, 22], [40, 12], [48, 10], [56, 12], [62, 22], [58, 33], [48, 38], [38, 33]], { tex: 'fur' }),
      cut('#7a2a3a', [[37, 25], [48, 28.4], [59, 25], [55, 35], [48, 39], [41, 35]]), blob('#ff8a96', [[44, 32], [52, 32], [53, 41], [48, 46], [43, 41]]), line([[48, 33, 0.4], [48, 42, 0.5]], '#c94f60'), fang(40.4, 26, 4.4, 2.6), fang(55.6, 26, 4.4, 2.6),
      ball('#1d1626', 48, 15.6, 5.4, 3.8, 0), ball('#8f86a8', 46.2, 14, 1.6, 1, 0, { flat: true, soft: true }), line([[48, 19, 0.5], [48, 26, 0.7]]),
      eye(38.6, 5.4, 6.4, 6, 8, '#ff9a3a', { lid: 0.08, pupil: 'dot', gaze: 0.1, trail: [-14, -6] }), eye(57.4, 5.4, 6.4, 6, -8, '#ff9a3a', { lid: 0.08, pupil: 'dot', gaze: -0.1, trail: [14, -6] }),

      // It says SPOT. He had thought about it for a week.
      ring('#ffe08a', 48, 57.6, 2, 0.8), cut(GOLD, [[40, 62], [44, 58.4], [52, 58.4], [56, 62], [54, 71], [48, 74.4], [42, 71]], { tex: 'metal' }), blob('#8a4a1a', [[44.6, 64], [48, 62], [51.6, 64], [51.8, 67.6], [48, 70], [44.4, 67.6]]),
      // Every key there is. Nobody has ever asked for one.
      ring('#d8b45a', 48, 80, 6.4, 1.1), ...[-34, -6, 26].flatMap((a) => { const [c, s] = turn(a + 90); const at = (r: number, off = 0) => [48 + c * r - s * off, 80 + s * r + c * off] as const; return [limb('#e8c878', [[...at(6), 1.1], [...at(15), 1.1]], { tex: 'metal' }), limb('#e8c878', [[...at(12.4), 0.9], [...at(12.4, 3), 0.9]], { tex: 'metal' }), limb('#e8c878', [[...at(14.8), 0.9], [...at(14.8, 3.4), 0.9]], { tex: 'metal' })]; }),
      // For later.
      limb('#f8eedc', [[30, 98, 2.2], [48, 99.4, 2], [66, 98, 2.2]]), ...both(48, ball('#f8eedc', 67, 96, 3, 3), ball('#f8eedc', 67.6, 100, 3, 3)),
    ],
  },

  // The end of the world. It came for that, it was early, and it has been asked to take a seat.
  ragnarook: {
    aura: '#ff5a3a',
    size: 96,
    parts: [
      // An eclipse it has brought from home.
      ...Array.from({ length: 30 }, (_, i) => { const [c, s] = turn(i * 12 + 4); const far = 58 + ((i * 7) % 5) * 4.6; return cut('#ff4a26', [[48 + c * 42 - s * 5, s * 42 + c * 5], [48 + c * far + s * 3, s * far - c * 3], [48 + c * 42 + s * 5, s * 42 - c * 5]], { glow: true, soft: true }); }),
      ball('#ffdf9a', 48, 0, 46.6, 46.6, 0, { glow: true }), ball('#0b0812', 48, 0, 43.4, 43.4, 0, { flat: true, soft: true }), ring('#ff8a4a', 48, 0, 37, 0.35, 190, 350),
      ...both(48,
        ...Array.from({ length: 8 }, (_, i) => plume(i % 2 ? '#1d1830' : '#151122', 86 - i * 0.6, 4 + i * 4, -78 + i * 17, 2, 60 - i * 1.8, 6.4)),
        ...Array.from({ length: 6 }, (_, i) => plume(i % 2 ? '#2c2448' : '#241d3c', 82 - i * 4, 14 + i * 6, 18 + i * 13, 2, 42 - i * 2, 6)),
        ...Array.from({ length: 7 }, (_, i) => plume(i % 2 ? '#4a3c74' : '#3a2f5c', 84 - i * 3.4, 4 + i * 6, -50 + i * 17, 0, 24 - i * 0.6, 4.6)),
        limb('#574a84', [[60, 48, 7], [74, 26, 6], [85, 4, 4.6], [84, -10, 2]], { tex: 'feather' }), cut('#c9a24a', [[82, -6], [88, -8], [83, -24]], { tex: 'metal' }),
        // All that is left of the night sky, for safekeeping.
        ...[[96, -26, 1], [112, -14, 1.4], [122, 8, 0.9], [106, 4, 1.1], [124, 30, 1.3], [104, 26, 0.9], [112, 46, 1.2], [94, 44, 0.9], [90, 60, 1.1], [78, 62, 0.8]].map(([x, y, r]) => ball('#ffe6b0', x!, y!, r!, r!, 0, { glow: true, soft: true }))),
      cut('#151122', [[36, 74], [60, 74], [72, 95], [60, 90], [54, 98], [48, 91], [42, 98], [36, 90], [24, 95]], { tex: 'feather' }),
      blob('#241d38', [[26, 42], [36, 32], [60, 32], [70, 42], [70, 62], [60, 80], [48, 85], [36, 80], [26, 62]], { tex: 'feather' }),
      // The gate. It is only ever opened once, and somebody has mislaid the key.
      cut('#5a5474', [[33, 78], [33, 54], [38, 44], [48, 39], [58, 44], [63, 54], [63, 78], [48, 84]], { tex: 'roof' }), cut('#ff6a2a', [[38, 77], [38, 56], [42, 49], [48, 46], [54, 49], [58, 56], [58, 77], [48, 80]], { glow: true }), cut('#ffe08a', [[43, 77], [43, 62], [48, 54], [53, 62], [53, 77], [48, 79]], { glow: true, soft: true }),
      ...[42, 48, 54].map((x) => limb('#17131f', [[x, 48, 0.9], [x, 79, 0.9]], { tex: 'metal' })), ...[56, 63, 70].map((y) => limb('#17131f', [[38, y, 0.8], [58, y, 0.8]], { tex: 'metal' })),
      ...both(48, spikes('#3a2f5c', 62, 42, 7, 16, 7, 200, 380, { tex: 'feather' })), spikes('#2c2448', 48, 34, 10, 22, 13, 0, 180, { tex: 'feather' }),
      limb('#241d38', [[48, 40, 10], [49, 28, 9.4], [47, 18, 10]], { tex: 'feather' }), blob('#2c2448', [[32, 14], [36, 5], [48, 1], [59, 6], [62, 16], [57, 26], [46, 29], [36, 25]], { tex: 'feather' }),
      // The beak, with which it is going to say something, any moment now.
      cut('#4a4560', [[40, 9], [42, 19], [26, 22], [12, 25], [4, 33], [2, 24], [10, 14], [26, 9]], { tex: 'metal' }), cut('#2b2740', [[40, 21], [40, 27], [26, 29], [11, 29.4], [14, 25], [26, 22.4]], { tex: 'metal' }), line([[9, 25.4, 0.5], [24, 21.8, 0.7], [40, 19.8, 0.5]], '#ff7a3a'),
      // A rook wears its castle on its head.
      cut('#6a6488', [[31, 6], [30, -10], [26, -13], [26, -24], [32, -24], [32, -19], [38, -19], [38, -25], [45, -25], [45, -19], [52, -19], [52, -25], [59, -25], [59, -19], [65, -19], [65, -24], [71, -24], [70, -13], [66, -10], [64, 7], [48, 2]], { tex: 'roof' }),
      ...[[39, -8], [56, -8]].map(([x, y]) => cut('#ffb84a', [[x! - 2.2, y! + 5], [x! - 2.2, y!], [x!, y! - 3], [x! + 2.2, y!], [x! + 2.2, y! + 5]], { glow: true })), ...flame(48.5, -21, 10, 20, 2, '#ff5a26', '#ffe08a'),
      cut('#241d38', [[30, 11], [40, 5], [54, 6], [50, 11], [40, 12]], { tex: 'feather' }),
      eye(44, 14, 5.6, 2.8, -10, '#ffd34a', { lid: 0.24, pupil: 'slit', gaze: -0.4, trail: [22, -8] }),
      ...both(48, limb('#c9a24a', [[56, 80, 3], [57, 90, 2.4]], { tex: 'metal' }), ...[[50, 97], [57, 99], [65, 96]].map(([x, y]) => limb('#c9a24a', [[57, 90, 2.4], [x!, y! - 1.6, 1.8], [x! - 1, y! + 1, 0.5]], { tex: 'metal' }))),
      crack([[18, 97, 0.4], [32, 94, 1], [46, 98, 0.8], [66, 95, 1], [80, 98, 0.4]], '#ff7a3a'),
    ],
  },
} satisfies Record<string, Sculpture>;
