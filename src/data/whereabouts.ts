import type { SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { KEEPERS, won, type KeeperId } from './challengers.ts';
import { BEASTS, isBeast, type BeastId } from './legends.ts';
import { postOf, type MapId, type Place } from './map.ts';
import { befriended, type FriendId } from './secrets.ts';
import { HAUNTS, shadeOf, told, type Shade, type ShadeNpc } from './shades.ts';
import { AT_THE_FORGE, NOA } from './slipway.ts';
import { isAwake, type StoryState } from './story.ts';

/*
 * Who lives in the valley, and where they are today. Nobody has a timetable: where people stand follows from what has happened,
 * so it can't get out of step with it. Everybody has one place for most of the year, and the end of the story moves them.
 */

export type PersonNpc = 'odda' | 'pim' | 'bram' | 'nell' | 'josper' | 'tobin' | 'adela' | 'smith' | 'noa' | 'wilmot' | 'ottoline' | 'corvin' | 'narcissus' | 'sharon' | 'sid' | 'clotilde' | 'laura' | 'attie' | 'founder' | KeeperId;
export type Volunteer = 'gableback' | 'bruinoche' | 'lampyre' | 'scarecrew' | 'weirwolf';
export type NpcId =
  | PersonNpc | 'boundThatchling' | 'boundWeirling' | 'boundWickit' | 'sootkit'
  | Volunteer | 'tollwether' | 'sootkitHome' | 'roofer' | 'lighter'
  /** Those who asked for something, and got an answer. */
  | 'oldWeirling' | 'gateLifter' | 'singer'
  | 'ballotross' | 'oxbough' | 'lancelynx' | 'jaguar' | 'charybdis'
  /** A scarecrow. */
  | 'strawman'
  /** Those who are waiting, and whoever makes sure that they do. */
  | ShadeNpc | 'gatekeeper'
  | BeastId;

export interface Npc extends Place {
  /** Creatures don't speak, so they have no name on the box. */
  name: string;
  creature?: SpeciesId;
  /** Has their back to you until you talk to them. */
  looksAway?: boolean;
  /** Where they go once you have beaten them. Until then, they are in the way. */
  aside?: Cell;
  /** In tiles, from `cell` to the right and down. For those who need more than one. */
  size?: readonly [wide: number, deep: number];
}

const keeper = (id: KeeperId, name: string): Npc => ({ name, map: 'waterfall', ...postOf(id) });
const creatureAt = (map: MapId) => (creature: SpeciesId, x: number, y: number): Npc => ({ name: '', map, cell: { x, y }, creature });
const beastly = (id: BeastId): Npc => ({ name: '', creature: id, map: BEASTS[id].map, cell: BEASTS[id].cell, size: BEASTS[id].size });
const haunting = (id: Shade, creature: SpeciesId): Npc => ({ name: '', creature, map: HAUNTS[id].map, cell: HAUNTS[id].cell });
const [inTheVillage, inTallow, upHere, atTheDam] = [creatureAt('village'), creatureAt('tallow'), creatureAt('highMeadow'), creatureAt('dam')];

export const NPCS: Record<NpcId, Npc> = {
  odda: { name: 'Odda', map: 'village', cell: { x: 17, y: 7 } },
  pim: { name: 'Pim', map: 'village', cell: { x: 10, y: 6 } },
  bram: { name: 'Bram', map: 'village', cell: { x: 13, y: 2 } },
  smith: { name: 'Hild', map: 'village', cell: { x: 16, y: 17 } },
  noa: { name: 'Noa', ...NOA },
  nell: { name: 'Nell', map: 'tallow', cell: { x: 6, y: 13 } },
  josper: { name: 'Josper', map: 'jospers', cell: { x: 5, y: 3 } },
  tobin: { name: 'Tobin', map: 'tallow', cell: { x: 11, y: 10 } },
  boundThatchling: inTallow('thatchling', 12, 10),
  boundWeirling: inTallow('weirling', 13, 10),
  boundWickit: inTallow('wickit', 14, 10),
  sootkit: inTallow('sootkit', 15, 10),
  adela: { name: 'Adela Ferrow', map: 'tallow', cell: { x: 17, y: 3 }, looksAway: true },

  wilmot: { name: 'Wilmot', map: 'commons', cell: { x: 15, y: 10 } },
  ottoline: { name: 'Ottoline Thwack', map: 'road', cell: { x: 9, y: 23 } },
  corvin: { name: 'Corvin', map: 'further', cell: { x: 17, y: 11 } },

  strawman: creatureAt('further')('scaredycrow', 8, 11),

  tollwether: upHere('tollwether', 13, 11),
  gableback: upHere('gableback', 6, 7),
  bruinoche: upHere('bruinoche', 10, 12),
  lampyre: upHere('lampyre', 10, 6),
  scarecrew: upHere('scarecrew', 22, 9),
  weirwolf: upHere('weirwolf', 17, 6),
  roofer: upHere('thatchling', 4, 13),
  lighter: upHere('wickit', 12, 4),
  sootkitHome: upHere('sootkit', 25, 4),

  oldWeirling: inTheVillage('weirling', 15, 7),
  gateLifter: inTheVillage('portcupine', 14, 2),
  singer: inTheVillage('thatchling', 9, 6),

  ballotross: atTheDam('ballotross', 16, 7),
  oxbough: { name: '', map: 'dam', cell: { x: 9, y: 6 }, size: [5, 2] },
  lancelynx: atTheDam('lancelynx', 10, 8),

  /** Looks familiar. */
  narcissus: { name: '', map: 'pool', cell: { x: 5, y: 1 }, aside: { x: 8, y: 4 } },

  /** Has swallowed a river, and rather too quickly. */
  charybdis: { ...creatureAt('mill')('narwrench', 10, 1), aside: { x: 9, y: 1 } },

  /** Doesn't live here. It has simply never been asked to leave. */
  jaguar: { ...creatureAt('jaguars')('balamocha', 6, 1), aside: { x: 9, y: 1 } },

  fafnirvana: beastly('fafnirvana'),
  itzamnesia: beastly('itzamnesia'),
  krakendelabra: beastly('krakendelabra'),
  cerberest: beastly('cerberest'),
  ragnarook: beastly('ragnarook'),

  sharon: { name: 'Sharon', map: 'landing', cell: { x: 8, y: 10 } },
  sid: { name: 'Sid', map: 'hill', cell: { x: 4, y: 9 } },
  clotilde: { name: 'Clotilde', map: 'loom', cell: { x: 1, y: 23 } },
  laura: { name: 'Laura', map: 'loom', cell: { x: 2, y: 23 } },
  attie: { name: 'Attie', map: 'loom', cell: { x: 3, y: 23 } },
  // Went to fetch a hammer.
  founder: { name: 'Ferrow', map: 'asphodel', cell: { x: 7, y: 11 }, aside: { x: 9, y: 3 } },
  gatekeeper: { name: '', creature: 'cerberest', map: 'asphodel', cell: { x: 9, y: 1 }, size: [3, 1], aside: { x: 11, y: 1 } },
  shadeRoofer: haunting('roofer', 'thatchling'),
  shadeCandle: haunting('candle', 'wickit'),
  shadeWheel: haunting('wheel', 'weirling'),
  shadePlayer: haunting('player', 'tickadee'),
  shadeOx: { name: '', ...HAUNTS.ox, size: [5, 2] },

  // An order with a tradition: whoever joins gets a virtue instead of a name.
  oracle: keeper('oracle', 'Eve'),
  sphinx: keeper('sphinx', 'Prudence'),
  norn: keeper('norn', 'Faith'),
  labyrinth: keeper('labyrinth', 'Grace'),
  loki: keeper('loki', 'Charity'),
  cyclops: keeper('cyclops', 'Ernest'),
  rainbow: keeper('rainbow', 'Unity'),
  heel: keeper('heel', 'Patience'),
  // The jar is supposed to have hope at the bottom of it.
  pandora: keeper('pandora', 'Hope'),
  atlas: keeper('atlas', 'Constance'),
};
export const NPC_IDS = Object.keys(NPCS) as NpcId[];

/** The one evening on which everybody is in the same place, and nobody was told to come. */
const EVERYBODY_AT_THE_DAM: Partial<Record<NpcId, readonly [x: number, y: number]>> = {
  adela: [14, 8], josper: [8, 8], tollwether: [6, 8], odda: [9, 10], oldWeirling: [8, 10], pim: [10, 11], singer: [9, 11], bram: [15, 10], gateLifter: [16, 10],
  tobin: [17, 9], boundThatchling: [18, 9], boundWeirling: [19, 10], smith: [6, 10], nell: [5, 11], wilmot: [7, 12], ottoline: [8, 13], corvin: [16, 12], noa: [11, 14],
  gableback: [3, 8], bruinoche: [4, 9], lampyre: [10, 15], scarecrew: [14, 12], weirwolf: [5, 6], roofer: [2, 11], lighter: [10, 13], sootkitHome: [14, 16],
  oracle: [4, 12], sphinx: [5, 13], norn: [3, 14], labyrinth: [6, 14], loki: [7, 15], cyclops: [15, 14], rainbow: [16, 15], heel: [18, 12], pandora: [17, 13], atlas: [18, 14],
};

const NEWCOMERS = { oldWeirling: 'oddaAnswered', gateLifter: 'bramAnswered', singer: 'pimAnswered' } as const;

/** Who might come along one day. The other two aren't anybody you can see from here. */
export const friendAt = (npc: NpcId): FriendId | undefined => (npc === 'sootkitHome' ? 'sootkit' : npc === 'strawman' || npc === 'tollwether' ? npc : undefined);

/**
 * You never asked the Sootkit, and you never decided for it either. It waits for as long as the others are still in line. Once Tobin has given
 * back their pacts, it decides for itself, and goes where everybody went. Nobody sent it, so nobody has anything to make up for.
 */
export const cameUpAlone = ({ flags }: Pick<StoryState, 'flags'>): boolean => flags.tobinAnswered && !flags.sootkitAsked && !flags.sootkitLeft;

/** Where they are now. Undefined if they are nowhere you could go. */
export function whereIs(npc: NpcId, { flags }: Pick<StoryState, 'flags'>): Npc | undefined {
  const home = NPCS[npc];
  if (isBeast(npc)) return isAwake(npc, { flags }) ? home : undefined;
  const shade = shadeOf(npc);
  // Whoever has had an answer goes and stands at the gate. That is all they had been waiting for.
  if (shade) return flags.threeHeads ? undefined : flags[told(shade)] ? { ...home, map: 'asphodel', cell: HAUNTS[shade].queue } : home;
  const [atDam, spring] = [flags.adelaAnswered && !flags.damMended, flags.damMended];
  switch (npc) {
    // It never moves, and then it only moves over.
    case 'gatekeeper': return flags.wayDownDone ? undefined : flags.threeHeads ? { ...home, cell: home.aside! } : home;
    case 'founder': return flags.threeHeads ? undefined : flags.toldOx ? { ...home, cell: home.aside! } : home;
    // Everybody stays put, except the one who gets to decide. If you told it to go, or never told it anything, you can see where it went.
    case 'sootkit': return flags.sootkitAsked || flags.sootkitLeft || cameUpAlone({ flags }) ? undefined : home;
    case 'ballotross': return atDam ? home : undefined;
    // On one half of the field, later on. The other half is taken.
    case 'oxbough': return spring ? { ...home, map: 'commons', cell: { x: 18, y: flags.wayDownDone ? 11 : 10 }, size: [5, 2] } : atDam ? home : undefined;
    case 'lancelynx':
      if (spring) return flags.catAsked ? undefined : { ...home, map: 'guild', cell: { x: 7, y: 4 } };
      return flags.oxboughAsked ? home : undefined;
    // The first of them to run, the way you run when school is over.
    case 'boundWickit': if (flags.tobinAnswered) return undefined;
  }
  // Those who are with you by now, because you kept coming by.
  const friend = friendAt(npc);
  if (friend && flags[befriended(friend)]) return undefined;
  if (npc === 'sootkitHome' && !flags.sootkitLeft && !cameUpAlone({ flags })) return undefined;
  if (npc in NEWCOMERS && !flags[NEWCOMERS[npc as keyof typeof NEWCOMERS]]) return undefined;

  const now: Npc = npc === 'boundThatchling' && flags.tobinAnswered ? { ...home, creature: 'gableback' } : home;
  const there = atDam && EVERYBODY_AT_THE_DAM[npc];
  if (there) return { ...now, map: 'dam', cell: { x: there[0], y: there[1] }, looksAway: false };
  if (npc === 'noa' && flags.boatOut && !flags.hildAsked) return { ...now, ...AT_THE_FORGE };
  if (npc === 'josper' && spring) return { ...now, map: 'guild', cell: { x: 2, y: 2 } };
  if (npc === 'josper' && flags.homeAgain) return { ...now, map: 'cellar', cell: { x: 4, y: 3 } };
  if (npc === 'adela' && spring) return { ...now, map: 'commons', cell: { x: 17, y: 11 }, looksAway: false };
  if ((npc === 'jaguar' && flags.jaguarFed) || (npc === 'narcissus' && flags.pebbleThrown) || (npc === 'charybdis' && flags.hiccupsGone)) return { ...now, cell: now.aside! };
  // A keeper you have beaten has no reason to stand on the stairs any more.
  return now.aside && flags[won(npc as KeeperId)] ? { ...now, cell: now.aside } : now;
}

/** The nearest of the tiles somebody stands on. For almost everybody there is only one. */
export function nearestCell({ cell, size: [wide, deep] = [1, 1] }: Npc, to: Cell): Cell {
  const between = (from: number, length: number, at: number) => Math.min(from + length - 1, Math.max(from, at));
  return { x: between(cell.x, wide, to.x), y: between(cell.y, deep, to.y) };
}
export const standsOn = (npc: Npc, map: MapId, cell: Cell): boolean => {
  const { x, y } = nearestCell(npc, cell);
  return npc.map === map && x === cell.x && y === cell.y;
};

export const isKeeper = (npc: NpcId): npc is KeeperId => (KEEPERS as readonly string[]).includes(npc);
