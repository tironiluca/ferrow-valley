/*
 * What is inside of the pyramid. In the Popol Vuh, the book of the K'iche' Maya, the lords of the underworld invite two brothers to a
 * ball game, and put them up for the night: once in a house full of darkness, once in a house full of jaguars. Before that, they had to
 * greet everybody, and half of those present were made of wood. The brothers come through because they know when to laugh.
 *
 * We have added a floor of our own, because the same people had a sign for nothing at all, centuries before anybody in Europe did.
 *
 * The letters are those of map.ts and trials.ts.
 */

/** Six on their benches, and one of them is pretending. The door at the back opens for whoever finds out which. */
export const LORDS = [
  'WWWWW0WWWWW',
  'W_________V',
  'W_g_____g_V',
  'W_________V',
  'W_g_____g_V',
  'W_________V',
  'W_g_____g_V',
  'W?________V',
  'VVVVVxVVVVV',
] as const;
/** Nearest the door on the right. By then most people have stopped looking. */
export const AWAKE = { x: 8, y: 4 } as const;

/** Plates with numbers on them, and nothing underneath. */
const COUNTING_HOUSE = [
  'WWWWvWWWW',
  'W_______V',
  'W       V',
  'W       V',
  'W       V',
  'W       V',
  'W       V',
  'W_______V',
  'W?______V',
  'W       V',
  'W       V',
  'W       V',
  'W       V',
  'W______?V',
  'W_______V',
  'VVVVQVVVV',
] as const;

/**
 * You walk them in order. A small program drew these: it made several hundred thousand floors with one way through, and kept the ones on
 * which the most people would have been sure about something else.
 */
export const COUNTS: readonly { x: number; y: number; rows: readonly (readonly number[])[] }[] = [
  // Where they put the twenty is the whole joke, and it is a very old one: the bars run out, and the number moves up a floor.
  {
    x: 1, y: 2,
    rows: [
      [22, 19, 19, 21, 20, 21, 19],
      [21, 21, 17, 16, 13, 14, 22],
      [20, 19, 18, 15, 14, 13, 12],
      [21, 20, 19, 16, 15, 12, 13],
      [20, 21, 20, 15, 12, 11, 14],
    ],
  },
  {
    x: 1, y: 9,
    rows: [
      [4, 5, 4, 5, 6, 7, 9],
      [3, 6, 4, 3, 6, 7, 8],
      [2, 0, 3, 4, 5, 8, 9],
      [0, 1, 2, 5, 6, 7, 8],
    ],
  },
];
/** Where you may step on from the ground: at the beginning, or at the end if you are on your way down. */
export const ENDS: ReadonlySet<number> = new Set(COUNTS.flatMap(({ rows }) => [Math.min(...rows.flat()), Math.max(...rows.flat())]));
/** Whoever has made it across the first floor doesn't have to do it again because of the second. */
export const midwayAt = ({ y }: { y: number }): boolean => COUNTING_HOUSE[y]?.[4] === '_';

/** Two rivers with no light on them. In the book they are worse. */
export const DARK_HOUSE = [
  'WWWWWWWvWWWWWWW',
  'W____^___^_^__V',
  'W~~~1~~~~~~~~~V',
  'W~2~~~~~~2~~~~V',
  'W_^^^^^__@____V',
  'W____@____^___V',
  'W2~~~~2~1~~~~~V',
  'W~~~~~~~~~~~~~V',
  'W2~~~~~~~~~~~~V',
  'W_^^^_______@_V',
  'W^_^__________V',
  'VVVVVVVQVVVVVVV',
] as const;
const UNDER: Record<string, string> = { 1: '~', 2: '~', '@': '_' };
const inTheDark = DARK_HOUSE.map((row) => row.replace(/[12@]/g, (tile) => UNDER[tile]!));
/** Somebody has put down planks behind you. They would like you to be able to leave. */
const planks = inTheDark.map((row) => row.replace(/^(.{7})~/, '$1='));

/** No roof, a great deal of grass, and one of them in front of the stairs. They aren't angry. They are hungry. */
const JAGUARS = [
  'WWWWWWvWWWWWW',
  'W___________V',
  'W_ooo___ooo_V',
  'Woooo_^_ooooV',
  'Wooooo_oooooV',
  'Woooo_^_ooooV',
  'W_ooo___ooo_V',
  'W___________V',
  'W__k_____?__V',
  'VVVVVVQVVVVVV',
] as const;

/** The top. On one side the stairs go all the way down, in the sun. */
const ROOF = [
  '             ',
  ' ::::::::::: ',
  ' ::::::::::: ',
  ' ::::::::::: ',
  ' ::::::::::: ',
  ' ::Q:::::::: ',
  ' :::::::::?: ',
  '%%%%%%t%%%%%%',
  '%%%%%%t%%%%%%',
  '      :      ',
] as const;

const open = LORDS.map((row) => row.replace('0', 'v'));
export const HOUSES = {
  lords: LORDS, lordsOpen: open,
  /** They have decided that you are staying, so they have shown you the lift. */
  shortcut: open.map((row, y) => (y === 0 ? 'WWWWWvWWWvW' : row)),
  counting: COUNTING_HOUSE, darkHouse: inTheDark, planks, jaguars: JAGUARS, roof: ROOF,
};
