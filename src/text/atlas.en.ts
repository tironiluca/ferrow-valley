import type { Season } from '../data/map.ts';
import type { Refusal } from '../data/routes.ts';

/** Where you have been. It says nothing about where you haven't. */
export const atlas = {
  title: 'The valley, as far as you know it. The rest is paper.',
  here: 'You are here.',
  wakes: 'If a fight goes wrong, this is where you wake up.',
  seasons: { summer: 'Summer', autumn: 'Autumn', winter: 'Winter', spring: 'Spring' } satisfies Record<Season, string> as Record<Season, string>,
  rooms: (names: readonly string[]) => `Behind its doors: ${names.join(', ')}.`,
  lamps: (lit: number, of: number) => `Lamps lit: ${lit} of ${of}.`,
  lives: 'Who lives here',
  walk: 'Walk there',
  /** Why you can't, today. */
  refusals: {
    start: 'You can only set off from outside, and not in the middle of something.',
    way: 'You can’t just walk there at the moment.',
    news: 'Something tells you to use your own two feet this time.',
    lamps: 'Some of the lamps on the way are still out.',
    glow: 'It’s dark between the lamps. You need somebody who glows.',
  } satisfies Record<Refusal, string> as Record<Refusal, string>,
  unseen: (n: number) => (n === 1 ? 'And somebody you haven’t seen yet.' : `And ${n} you haven’t seen yet.`),
};
