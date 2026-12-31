/*
 * West of the High Meadow. This is the way everybody used to come up, a hundred years ago, when there was something to mend. Nobody has
 * walked it since. The river has gone round the slabs so often that they are standing in the middle of it.
 */

/** Everything between column 6 and column 12 is water, and what you can stand on in there is in SLABS. */
export const OLD_PATH = [
  '^^^^^^~~~~~~~^^^^^^',
  '^TTT^^~~~~~~~^^TTT^',
  '^TT..,~~~~~~~...TT^',
  '^.,...~~~~~~~..,..^',
  '^..:..~~~~~~~i..,.^',
  '^.::..~~~~~~~..::.^',
  '^.?:::~~~~~~~::::::',
  '^.....~~~~~~~..,..^',
  '^T.,..~~~~~~~.....^',
  '^TT..,~~~~~~~,..TT^',
  '^^TTT^~~~~~~~^TTT^^',
  '^^^^^^~~~~~~~^^^^^^',
] as const;

/** The stone at the far end. */
export const SIX = { x: 2, y: 6 } as const;
/** A hand, a hoof and a cup, over and over. 0 is a slab that isn't there any more. A small program looked for these: there is one way across. */
export const SLABS = {
  x: 6,
  y: 3,
  rows: [
    [1, 1, 2, 1, 3, 2, 1],
    [1, 1, 3, 1, 3, 2, 2],
    [3, 1, 3, 2, 3, 1, 1],
    [2, 3, 2, 3, 3, 2, 3],
    [2, 1, 1, 1, 2, 3, 1],
    [0, 1, 3, 2, 3, 3, 2],
  ],
} as const;
export const SIGNS = ['hand', 'hoof', 'cup'] as const;
export type Sign = (typeof SIGNS)[number];
/** One for you, one for me, and one to sit down. Then you get up again. */
export const comesAfter = (sign: number): number => (sign % SIGNS.length) + 1;
