import type { MapCreature } from '../art/cast.ts';
import type { Creature, Gifts, SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { glowOf } from '../core/team.ts';
import { rootOf } from './creatures.ts';
import { t } from '../text/index.ts';
import { lampId, lampsOf, type MapId, type Tile } from './map.ts';

/*
 * When things are said. The words themselves are in src/text, one file per language.
 * The quest is a set of yes/no flags, and everything else is derived from them: what people say, what the goal is,
 * who has a "!" over their head. Nothing can get out of step. docs/STORY.md has the whole arc.
 */

export const FLAGS = [
  // Chapter one
  'introSeen', 'steppedOut', 'tookCart', 'metOdda', 'millRunning', 'gateOpen', 'chapterDone', 'boostExplained', 'statsExplained', 'lancelynxRefused',
  // Not on the way to anything
  'furtherSeen', 'metSmith',
  // Chapter two
  'roadSeen', 'savingExplained', 'lampExplained', 'inTallow', 'metJosper', 'metTobin', 'beatTobin',
  'sootkitAsked', 'sootkitLeft', 'lampsThanked', 'orderRead', 'chapterTwoDone',
] as const;
export type Flag = (typeof FLAGS)[number];

export type PersonNpc = 'odda' | 'pim' | 'bram' | 'nell' | 'josper' | 'tobin' | 'registrar' | 'smith';
export type NpcId = PersonNpc | 'contractThatchling' | 'contractWeirling' | 'contractWickit' | 'sootkit';

export interface StoryState {
  flags: Record<Flag, boolean>;
  party: readonly Creature[];
  /** Those who joined you but are staying at the Guild for now. */
  lodge: readonly Creature[];
  lamps: readonly string[];
}

export interface Npc {
  /** Creatures don't speak, so they have no name on the box. */
  name: string;
  map: MapId;
  cell: Cell;
  creature?: MapCreature;
  /** Has their back to you until you talk to them. */
  looksAway?: boolean;
}

/** What happens after the talking. */
export type Outcome = 'duel' | 'sootkitJoins' | 'shop';

export interface Choice {
  label: string;
  detail: string;
  /** How the world answers. */
  lines: readonly string[];
  sets?: Flag;
  then?: Outcome;
}

/** Played in order: lines, then the choice and its answer, then `after`. A line in (brackets) is nobody's voice. */
export interface Talk {
  lines: readonly string[];
  choice?: { prompt: string; options: readonly Choice[] };
  after?: readonly string[];
  then?: Outcome;
  /** Flag to raise once everything has been read. */
  sets?: Flag;
}

export const NPCS: Record<NpcId, Npc> = {
  odda: { name: 'Odda', map: 'village', cell: { x: 17, y: 7 } },
  pim: { name: 'Pim', map: 'village', cell: { x: 10, y: 6 } },
  bram: { name: 'Bram', map: 'village', cell: { x: 13, y: 2 } },
  smith: { name: 'Hild', map: 'village', cell: { x: 16, y: 17 } },
  nell: { name: 'Nell', map: 'tallow', cell: { x: 6, y: 13 } },
  josper: { name: 'Josper', map: 'jospers', cell: { x: 5, y: 3 } },
  tobin: { name: 'Tobin', map: 'tallow', cell: { x: 11, y: 10 } },
  contractThatchling: { name: '', map: 'tallow', cell: { x: 12, y: 10 }, creature: 'thatchling' },
  contractWeirling: { name: '', map: 'tallow', cell: { x: 13, y: 10 }, creature: 'weirling' },
  contractWickit: { name: '', map: 'tallow', cell: { x: 14, y: 10 }, creature: 'wickit' },
  sootkit: { name: '', map: 'tallow', cell: { x: 15, y: 10 }, creature: 'sootkit' },
  registrar: { name: 'Adela Ferrow', map: 'tallow', cell: { x: 17, y: 3 }, looksAway: true },
};

/** Everybody stays put, except the one who gets to decide. */
export const isAround = (npc: NpcId, { flags }: Pick<StoryState, 'flags'>): boolean =>
  npc !== 'sootkit' || !(flags.sootkitAsked || flags.sootkitLeft);

/**
 * In this order. The first three should have grown up levels ago. They haven't, and Tobin has filled in a form about it.
 * A careful player nearly always wins this, a careless one about half the time. The tests hold it there.
 */
export const TOBINS_TEAM: readonly { species: SpeciesId; level: number; gifts?: Gifts }[] = [
  { species: 'thatchling', level: 11 },
  { species: 'weirling', level: 11 },
  { species: 'wickit', level: 10 },
  // Quick, lucky, and a good deal more charming than anybody has written down.
  { species: 'sootkit', level: 10, gifts: { hp: 100, attack: 100, defence: 98, spirit: 100, resolve: 100, speed: 106, luck: 108, charm: 120 } },
];
/** The one who tore up the paper. */
export const SOOTKIT = TOBINS_TEAM[3]!;

/** What you find when you look at something. */
export function examine(map: MapId, tile: Tile): readonly string[] | undefined {
  const { forge, anvil, crate, barrel, advert, rug, desk, shelves, pleas, sign, commonsSign, commonsRules, furtherSign, pyramid, stairs, emptyPole, floodStone, townDoor, hall, oil, hook, table } = t().story.examine;
  const found: Partial<Record<Tile, readonly string[]>> = {
    F: forge, l: anvil, X: crate, B: barrel, A: advert, R: rug, D: desk, S: map === 'jospers' ? oil : shelves, p: pleas,
    i: map === 'village' ? commonsSign : map === 'commons' ? commonsRules : map === 'further' ? furtherSign : sign, a: pyramid, s: stairs, y: emptyPole, q: floodStone, N: townDoor, I: hall, H: hall, C: hook, u: table,
  };
  return found[tile];
}

/** Grown-up creatures count as what they were, and it doesn't matter who stayed at home. */
const has = (s: StoryState, species: SpeciesId) => [...s.party, ...s.lodge].some((c) => rootOf(c.species) === species);
const hasWeirling = (s: StoryState) => has(s, 'weirling');
const townIsLit = (s: StoryState) => lampsOf('tallow').every((cell) => s.lamps.includes(lampId('tallow', cell)));

const TALKS: Record<NpcId, (s: StoryState) => Talk> = {
  odda: (s) => {
    const says = t().story.odda;
    if (s.flags.millRunning) return { lines: says.breakfast };
    if (s.flags.metOdda && hasWeirling(s)) return { lines: says.millTurns, sets: 'millRunning' };
    // Call, refusal, mentor. Refusing is allowed, and the answer to it is a clue.
    return {
      sets: 'metOdda',
      lines: says.hello,
      choice: { prompt: says.cart, options: [says.stay, { ...says.leave, sets: 'tookCart' }] },
      after: [...(hasWeirling(s) ? says.alreadyWeirling : says.findWeirling), ...says.advice],
    };
  },
  pim: (s) => {
    const says = t().story.pim;
    if (has(s, 'ballotross')) return { lines: says.metHer };
    if (s.flags.millRunning) return { lines: says.rumour };
    return { lines: has(s, 'thatchling') ? says.thatchling : says.song };
  },
  bram: (s) => {
    const says = t().story.bram;
    if (s.flags.gateOpen) return { lines: says.open };
    // Threshold guardian: he doesn't want to fight you, he wants to know if you mean it.
    if (s.flags.millRunning) return { lines: says.bread, sets: 'gateOpen' };
    return { lines: [...(s.flags.tookCart ? says.tookCart : []), ...says.closed] };
  },

  // Not needed for the quest either, but every fight brings something she wants.
  smith: (s) => {
    const says = t().story.smith;
    return s.flags.metSmith ? { lines: says.again, then: 'shop' } : { lines: says.hello, sets: 'metSmith', then: 'shop' };
  },

  // Not needed for the quest. She is how you learn that lighting a lamp matters to somebody.
  nell: (s) => {
    const says = t().story.nell;
    if (s.flags.lampsThanked) return { lines: says.later };
    if (townIsLit(s)) return { lines: says.thanks, sets: 'lampsThanked' };
    return { lines: says.hello };
  },
  josper: (s) => {
    const says = t().story.josper;
    if (s.flags.orderRead) return { lines: says.order };
    if (s.flags.metJosper) return { lines: says.later };
    return {
      sets: 'metJosper',
      lines: says.hello,
      choice: { prompt: says.drawer, options: [says.itDoes, says.howDoYouKnow] },
      after: says.goodbye,
    };
  },
  tobin: (s) => {
    const says = t().story.tobin;
    if (s.flags.beatTobin) return { lines: says.later };
    return {
      lines: s.flags.metTobin ? says.again : says.hello,
      choice: { prompt: says.demonstration, options: [{ ...says.show, then: 'duel' }, says.notNow] },
      sets: 'metTobin',
    };
  },
  contractThatchling: () => ({ lines: t().story.contracts.thatchling }),
  contractWeirling: () => ({ lines: t().story.contracts.weirling }),
  contractWickit: () => ({ lines: t().story.contracts.wickit }),
  /**
   * The one creature you can lose by assuming, whether you assume it wants to stay or assume it wants to go.
   * The first option does nothing, so nobody loses it by pressing Space once too often.
   */
  sootkit: (s) => {
    const says = t().story.contracts;
    if (!s.flags.beatTobin) return { lines: says.sootkit };
    return {
      lines: says.waiting,
      choice: {
        prompt: says.itIsWaiting,
        options: [
          says.wait,
          { ...says.welcome, sets: 'sootkitLeft' },
          { ...says.free, sets: 'sootkitLeft' },
          { ...says.ask, sets: 'sootkitAsked', then: 'sootkitJoins' },
        ],
      },
    };
  },
  registrar: (s) => {
    const says = t().story.registrar;
    if (s.flags.orderRead) return { lines: says.later };
    if (!s.flags.beatTobin) return { lines: says.busy };
    // She isn't cruel. It also means that nobody can miss what Josper says about the drawer.
    if (!s.flags.metJosper) return { lines: says.goAndGetWarm };
    return { lines: says.order, choice: { prompt: says.holdsItOut, options: [says.take, says.cantRead] }, after: says.goodbye, sets: 'orderRead' };
  },
};

export const talkTo = (npc: NpcId, state: StoryState): Talk => TALKS[npc](state);

export interface Objective {
  text: string;
  npc?: NpcId;
}

/** The player should always be able to answer "what am I doing?" by glancing at one line. */
export function objective(s: StoryState): Objective {
  const { flags } = s;
  const { goals } = t().story;
  if (flags.chapterTwoDone) return { text: has(s, 'ballotross') ? goals.complete : goals.rumour };
  if (flags.orderRead) return { text: goals.uphill };
  if (flags.inTallow && !flags.metJosper) return { text: goals.getWarm, npc: 'josper' };
  if (flags.beatTobin) return { text: goals.seeRegistrar, npc: 'registrar' };
  if (flags.inTallow) return { text: goals.meetTobin, npc: 'tobin' };
  if (flags.roadSeen) {
    if (glowOf(s.party) > 0) return { text: goals.followRoad };
    return { text: glowOf(s.lodge) > 0 ? goals.bringLight : goals.findLight };
  }
  if (flags.gateOpen) return { text: goals.goNorth };
  if (flags.millRunning) return { text: goals.bringBread, npc: 'bram' };
  if (flags.metOdda && hasWeirling(s)) return { text: goals.bringWeirling, npc: 'odda' };
  if (flags.metOdda) return { text: goals.recruit };
  if (flags.steppedOut) return { text: goals.findOdda, npc: 'odda' };
  return { text: goals.lookAround };
}
