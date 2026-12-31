import type { Season } from '../data/map.ts';

/** Where you have been. It says nothing about where you haven't. */
export const atlas = {
  title: 'The valley, as far as you know it. The rest is paper.',
  here: 'You are here.',
  wakes: 'If a fight goes wrong, this is where you wake up.',
  seasons: { summer: 'Summer', autumn: 'Autumn', winter: 'Winter', spring: 'Spring' } satisfies Record<Season, string> as Record<Season, string>,
  rooms: (names: readonly string[]) => `Behind its doors: ${names.join(', ')}.`,
  lamps: (lit: number, of: number) => `Lamps lit: ${lit} of ${of}.`,
  lives: 'Who lives here',
  unseen: (n: number) => (n === 1 ? 'And somebody you haven’t seen yet.' : `And ${n} you haven’t seen yet.`),
};
