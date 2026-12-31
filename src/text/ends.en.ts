import type { EndId, Left } from '../core/ends.ts';
import type { MapId } from '../data/map.ts';

/** Every place in the game, in the middle of a sentence. */
export const places: Record<MapId, string> = {
  village: 'the village', guild: 'the Guild', cellar: 'the cellar', mill: 'under the mill', commons: 'the Commons', further: 'Slightly Further', road: 'the north road', tallow: 'Tallow',
  jospers: 'Josper’s house', echoCave: 'the Echo Cave', firstGlass: 'the first mirror', secondGlass: 'the second mirror', pool: 'the pool in the mountain', highMeadow: 'the High Meadow', oldPath: 'the old path',
  waterfall: 'the Labours', gorge: 'the frozen gorge', icefall: 'the icefall', dam: 'the dam', lords: 'the pyramid, by the six lords', counting: 'the pyramid, on the counting floor',
  landing: 'the landing', asphodel: 'the meadow downstairs', hill: 'Sid’s hill', hilltop: 'the top of Sid’s hill', loom: 'the loom', lethe: 'the river Lethe', farBank: 'the far bank of the Lethe',
  slipway: 'the slipway', boatshed: 'Noa’s boat shed',
  stairs: 'the stairs', lastStairs: 'the last stairs',
  darkHouse: 'the pyramid, in the dark', jaguars: 'the pyramid, among the jaguars', roof: 'the roof of the pyramid',
};

/** What is left, and where. It names places and never corners. */
export const ends = {
  title: 'Loose ends',
  note: 'It’s spring, and there is no hurry. If you wonder whether you missed something, this is the answer.',
  names: { legends: 'Legends', detours: 'Ways you went around', treasures: 'Treasures', lamps: 'Lamps' } satisfies Record<EndId, string> as Record<EndId, string>,
  count: (done: number, of: number) => `${done} of ${of}`,
  done: { legends: 'All of them are in the ballad.', detours: 'You have been everywhere that is out of your way.', treasures: 'Every corner has been looked into.', lamps: 'The whole valley can see where it is going.' } satisfies Record<EndId, string> as Record<EndId, string>,
  left: ({ map, count, buried }: Left): string => `${places[map]}${count > 1 || buried ? ` (${count > 1 ? count : ''}${count > 1 && buried ? ', ' : ''}${buried ? (buried === count ? 'buried' : `${buried} buried`) : ''})` : ''}`,
  /** A nose finds what is buried, and you have one if you ask. */
  buried: 'For the buried ones you need a cat.',
};
