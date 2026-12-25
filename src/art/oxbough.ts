import { hash } from './colour.ts';
import { ball, blob, cut, eye, limb, mark, type Part, type Sculpture, type Solid } from './sculpt.ts';

/*
 * The Oxbough. It is not on the Roll of Honour and there is no scroll for it, so it doesn't live with the other hundred.
 * Older than the valley's paperwork: moss on its back, branches for horns, and one shoulder worn smooth.
 */

const HIDE = '#6f5a4a';
const DARK = '#55443c';
const PALE = '#a48c74';
const MOSSY = '#6f9150';
const LICHEN = '#93b066';
const WOOD = '#7d5f45';
const HOOF = '#3b3036';

/** Bark that has been leaves, once. `x`, `y` is where it grows out of the head; `up` is 1 for high, less for tired. */
function horn(x: number, y: number, side: 1 | -1, up: number, leaf: string): Solid[] {
  const at = (dx: number, dy: number, r: number) => [x + dx * side, y - dy * up, r] as const;
  const twigs: Solid[] = [
    limb(WOOD, [at(8, 6, 1.5), at(8, 13, 1.1), at(10, 19, 0.6)]),
    limb(WOOD, [at(14, 10, 1.3), at(19, 9, 0.9), at(23, 11, 0.5)]),
    limb(WOOD, [at(15, 15, 1.1), at(13, 20, 0.8), at(14, 25, 0.5)]),
    limb(WOOD, [at(17, 19, 0.9), at(22, 20, 0.5)]),
    limb(WOOD, [at(0, 0, 2.7), at(6, 5, 2.2), at(13, 9, 1.8), at(16, 17, 1.2), at(18, 26, 0.6)], { tex: 'fur' }),
  ];
  const leaves = [[10, 19], [23, 11], [14, 25], [18, 26], [22, 20], [19, 9], [8, 13]].map(([dx, dy], i) => ball(leaf, x + dx! * side + hash(i, side, 151) * 2 - 1, y - dy! * up - 0.6, 2.1 + hash(i, side, 152), 1.5, (hash(i, side, 153) - 0.5) * 80, { soft: true }));
  return [...twigs, ...leaves];
}

/** Moss doesn't grow in a pattern, but it does prefer the top. */
const moss = (spots: readonly (readonly [number, number, number, number])[]): Solid[] => spots.flatMap(([x, y, rx, ry], i) => [ball(MOSSY, x, y, rx, ry, 0, { tex: 'leaves', soft: true }), ball(LICHEN, x - rx * 0.2, y - ry * 0.35, rx * 0.55, ry * 0.5, i * 9, { tex: 'leaves', soft: true })]);
const flowers = (spots: readonly (readonly [number, number])[], colours: readonly string[]): Solid[] => spots.flatMap(([x, y], i) => [ball(colours[i % colours.length]!, x, y, 1.1, 1, 0, { soft: true }), ball('#f7cf5e', x, y, 0.4, 0.4, 0, { soft: true, flat: true })]);
const leg = (x: number, top: number, foot: number, colour: string, lean = 0): Solid[] => [limb(colour, [[x, top, 6], [x + lean * 0.5, (top + foot) / 2, 4.2], [x + lean, foot - 4, 4.4]], { tex: 'fur' }), cut(HOOF, [[x + lean - 5, foot], [x + lean - 4, foot - 5], [x + lean + 4, foot - 5], [x + lean + 5, foot]])];

/** The head from the front, a bit to one side, because it has turned around to look at who is there. */
const head = (x: number, y: number, asleep: boolean): Part[] => [
  cut(DARK, [[x - 12, y - 6], [x - 22, y - 3], [x - 20, y + 2], [x - 11, y + 1]], { tex: 'fur' }), cut(DARK, [[x + 12, y - 6], [x + 22, y - 3], [x + 20, y + 2], [x + 11, y + 1]], { tex: 'fur' }),
  blob(HIDE, [[x - 10, y - 9], [x, y - 12], [x + 10, y - 9], [x + 12, y + 1], [x + 9, y + 13], [x + 7, y + 20], [x, y + 23], [x - 7, y + 20], [x - 9, y + 13], [x - 12, y + 1]], { tex: 'fur' }),
  ball(PALE, x, y + 16, 8.4, 6.6, 0, { soft: true }), mark(ball('#3f3134', x - 3.4, y + 15, 1.5, 1.1, 24)), mark(ball('#3f3134', x + 3.4, y + 15, 1.5, 1.1, -24)), mark(limb('#5f4a40', [[x - 4, y + 19.4, 0.5], [x, y + 20.2, 0.5], [x + 4, y + 19.4, 0.5]], { flat: true })),
  ...(asleep
    ? [-6, 6].map((dx) => mark(limb('#2b2024', [[x + dx - 2.6, y + 1.4, 0.55], [x + dx, y + 2.6, 0.6], [x + dx + 2.6, y + 1.4, 0.55]], { flat: true })))
    : [eye(x - 6, y + 1, 2.7, 1.9, -8, '#e9c46a', { lid: 0.34, pupil: 'wide', round: true, gaze: 0 }), eye(x + 6, y + 1, 2.7, 1.9, 8, '#e9c46a', { lid: 0.34, pupil: 'wide', round: true, gaze: 0 })]),
  // A mop of moss between the horns. Nobody has ever cut it.
  ...moss([[x - 5, y - 9, 5, 3.4], [x + 4, y - 10, 5.4, 3.6], [x, y - 7, 4, 3]]),
];

/** On its feet, with all its weight against the wall behind it. */
export const OXBOUGH: Sculpture = {
  size: 100,
  aura: '#c9e6a0',
  parts: [
    limb(DARK, [[91, 44, 2], [97, 54, 1.4], [96, 68, 1.2]]), ball(MOSSY, 96, 72, 3, 5, 0, { tex: 'leaves' }),
    ...leg(78, 66, 96, DARK, 3), ...leg(42, 68, 96, DARK, 2),
    blob(HIDE, [[14, 50], [24, 34], [40, 27], [58, 29], [76, 32], [90, 42], [93, 58], [86, 72], [66, 79], [40, 80], [20, 72]], { tex: 'fur' }),
    // The shoulder. It has been leaning on a wall for a hundred years, and stone wins in the end.
    ball('#836b57', 44, 40, 13, 11, -14, { soft: true, tex: 'fur' }), mark(ball('#b59a80', 45, 33, 8, 4.4, -8)), mark(ball('#cdb59a', 45, 32, 4.6, 2.2, -8)),
    ball(PALE, 58, 72, 20, 6, 0, { soft: true }),
    ...leg(88, 64, 99, HIDE, -1), ...leg(30, 68, 99, HIDE, -3),
    ...moss([[66, 29, 12, 5], [80, 35, 9, 5], [57, 27, 7, 4], [30, 33, 7, 4.4], [88, 45, 5, 6], [72, 38, 7, 4]]),
    ...horn(13, 38, -1, 1, '#d79c38'), ...horn(29, 38, 1, 1, '#c9622a'),
    ...head(21, 46, false),
  ],
};

/** The same one in the grass, some time in spring, with its feet up. */
export const OXBOUGH_ASLEEP: Sculpture = {
  size: 100,
  aura: '#c9e6a0',
  parts: [
    limb(DARK, [[92, 78, 2], [99, 86, 1.4], [95, 94, 1.2]]), ball(MOSSY, 92, 96, 5, 2.6, 0, { tex: 'leaves' }),
    blob(HIDE, [[18, 82], [26, 66], [42, 57], [60, 57], [78, 61], [92, 72], [96, 86], [90, 97], [60, 99], [28, 99]], { tex: 'fur' }),
    ball('#836b57', 46, 72, 13, 11, -10, { soft: true, tex: 'fur' }), mark(ball('#b59a80', 47, 64, 7, 4, -8)),
    limb(DARK, [[78, 88, 7], [66, 95, 4.6], [54, 97, 4]], { tex: 'fur' }), cut(HOOF, [[46, 99], [48, 93.5], [54, 94], [55, 99]]),
    limb(HIDE, [[42, 88, 6], [52, 95, 4.4], [40, 98, 4]], { tex: 'fur' }),
    ...moss([[66, 58, 13, 5], [82, 65, 9, 5], [55, 56, 7, 4], [34, 63, 7, 4.4], [92, 78, 5, 6], [74, 68, 8, 4]]),
    ...flowers([[60, 55], [68, 54.5], [76, 58], [84, 62], [71, 60], [55, 57], [90, 72], [36, 61]], ['#fdf9f0', '#f7a8b8', '#fdf9f0', '#c9a6f0']),
    ...horn(13, 70, -1, 0.92, '#8fc05c'), ...horn(29, 70, 1, 0.92, '#8fc05c'),
    ...flowers([[4, 52], [-3, 60], [36, 52], [45, 60], [2, 47]], ['#fbd3d6', '#fdf9f0']),
    ...head(21, 77, true),
  ],
};
