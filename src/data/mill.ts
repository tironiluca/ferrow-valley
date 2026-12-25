import type { Cell } from '../core/world.ts';

/*
 * What is under Odda's mill. There are three channels down there and only one river, so there is never water in more than one of them.
 *
 * That is the whole idea. A lever doesn't open anything, it only moves the problem somewhere else: a race is in your way as long as there is
 * water in it, and a raft is only of any use if there is. A small program drew this one too. It looked for a mill in which you have to pull five
 * levers and can't get stuck, whatever you do, because nobody should have to restart a river.
 *
 * On top of the letters of map.ts:
 *   1 2 3  a race: you get through while it is empty     a b c  a raft on the same three: you get across while it is full
 *   I J K  the levers for 1, 2 and 3                     L      the drain, which is for all of them
 *   +      a low wall
 */
export const MILL = [
  'WWWWWWWWWWLWW',
  'W___+___+___V',
  'W___+___1___V',
  'W+3+++2+++++V',
  'WJ__+___+___V',
  'W___b___2___V',
  'W+1+++3+++c+V',
  'W___+I__+K__V',
  'W___3___a___V',
  'W+2+++++++++V',
  'WK__+J__+__?V',
  'W___1_______V',
  'VVVVVVxVVVVVV',
] as const;

/** Where the water is when you come in. It is right behind the wall next to you, so you hear it before you see it. */
export const AT_FIRST = 1;

export type Channel = 1 | 2 | 3;
/** What a letter is, and which channel it belongs to. 0 is the drain. */
export const WORKS: Readonly<Record<string, readonly [kind: 'race' | 'raft' | 'lever' | 'wall', channel: number]>> = {
  1: ['race', 1], 2: ['race', 2], 3: ['race', 3], a: ['raft', 1], b: ['raft', 2], c: ['raft', 3], I: ['lever', 1], J: ['lever', 2], K: ['lever', 3], L: ['lever', 0], '+': ['wall', 0],
};

/** The floor on its own. */
export const MILL_FLOOR = MILL.map((row) => [...row].map((letter) => (letter === 'L' ? 'W' : letter in WORKS ? '_' : letter)).join(''));

/** In a passage between left and right the water runs from top to bottom, and the other way round. */
export const runsDown = ({ x, y }: Cell): boolean => '+W'.includes(MILL[y - 1]?.[x] ?? 'W') || '+V'.includes(MILL[y + 1]?.[x] ?? 'V');
