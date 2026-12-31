import { MAX_LEVEL } from '../core/formulas.ts';
import { glowOf } from '../core/team.ts';
import type { Creature, ItemId, SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { t } from '../text/index.ts';
import { challenger, CHALLENGER_IDS, KEEPERS, won, type Prize } from './challengers.ts';
import { rootOf } from './creatures.ts';
import { bested, REMATCH_IDS } from './rematches.ts';
import { befriended, FRIEND_IDS, type Visits } from './secrets.ts';
import { SHADES, told } from './shades.ts';
import { beast, BEAST_IDS, heard, joined, solved, type BeastId } from './legends.ts';
import type { MapId } from './map.ts';
import type { Shed } from './slipway.ts';
import type { NpcId, PersonNpc } from './whereabouts.ts';
import { RELAYS, relayCount } from './lanterns.ts';

/*
 * How far the story is, and what you are supposed to do next.
 * The quest is a set of yes/no flags, and everything else is derived from them: where people stand (whereabouts.ts), what they
 * say (talks.ts), what you find when you look at something (finds.ts), and what happens when you arrive somewhere (arrivals.ts).
 * Nothing can get out of step. docs/STORY.md has the whole arc, and the words are in src/text, by language.
 */

export const FLAGS = [
  // Chapter one
  'introSeen', 'steppedOut', 'tookCart', 'metOdda', 'millRunning', 'gateOpen', 'chapterDone', 'boostExplained', 'statsExplained', 'vowsExplained', 'lancelynxRefused',
  // Not on the way to anything
  'furtherSeen', 'metSmith', 'knowsKnot', 'knowsBoulder', 'knowsFerry', 'knowsLeap',
  // Chapter two
  'roadSeen', 'savingExplained', 'lampExplained', 'inTallow', 'metJosper', 'metTobin',
  'sootkitAsked', 'sootkitLeft', 'lampsThanked', 'orderRead', 'chapterTwoDone',
  // Chapter three
  'echoSeen', 'firstGlassDone', 'secondGlassDone', 'pebbleThrown', 'highSeen', 'metTollwether', 'prophecyTold', 'laboursSeen',
  // Chapter four
  'homeAgain', 'millAsked', 'hiccupsGone', 'millDrained', 'cellarOpen', 'josperTold', 'catLeft',
  // Chapter five
  'snowSeen', 'pleasTaken', 'sealed', 'oddaAnswered', 'bramAnswered', 'pimAnswered', 'tobinAnswered', 'adelaAnswered',
  // Chapter six
  'gorgeSeen', 'gorgeCrossed', 'stepsFound', 'damSeen', 'voted', 'oxboughAsked', 'damMended',
  // The second drawer
  'catAsked', 'letterOpened',
  // Chapter seven. Five answers that come too late, and the way there.
  'repliesTaken', 'landingSeen', 'mayBoard', 'belowSeen', 'hillClimbed', 'topReached', 'firstWeave', 'secondWeave', 'loomWoven', 'letheCrossed', 'riverCrossed',
  ...SHADES.map(told), 'wallPutDown', 'threeHeads', 'firstFlight', 'upAgain', 'lookedBack', 'yourMove', 'adelaKnows', 'wayDownDone',
  // Whoever came along because you kept coming by
  ...FRIEND_IDS.map(befriended),
  // The pyramid
  'lordsGreeted', 'darkCrossed', 'jaguarFed', 'roofSeen',
  // Noa's boat
  'knockHeard', 'metNoa', 'boatSeen', 'nailsSeen', 'boltSeen', 'boltOut', 'frontUp', 'noaReady', 'boatOut', 'shedBuilds', 'shedOpens', 'hildAsked',
  // Everybody you have beaten in a duel
  ...CHALLENGER_IDS.map(won),
  // And once more, by their own rules
  ...REMATCH_IDS.map(bested),
  // The beasts, and what they wanted to know first
  ...BEAST_IDS.map(heard), ...BEAST_IDS.map(solved), ...BEAST_IDS.map(joined),
] as const;
export type Flag = (typeof FLAGS)[number];

export interface StoryState {
  flags: Record<Flag, boolean>;
  party: readonly Creature[];
  /** Those who joined you but are staying at the Guild for now. */
  lodge: readonly Creature[];
  lamps: readonly string[];
  /** What is in the satchel. Only a few people ask. */
  items?: Readonly<Partial<Record<ItemId, number>>>;
  /** Who you have been to see, and how often. */
  visits?: Readonly<Visits>;
  /** Who has said what about a bolt. */
  shed?: Readonly<Shed>;
}

/** Grown-up creatures count as what they were, and it doesn't matter who stayed at home. */
export const has = (s: StoryState, species: SpeciesId): boolean => [...s.party, ...s.lodge].some((c) => rootOf(c.species) === species);
export const hasWeirling = (s: StoryState): boolean => has(s, 'weirling');
/** How many laurels you have. They come in order, or not at all. */
export const laurels = ({ flags }: Pick<StoryState, 'flags'>): number => KEEPERS.filter((id) => flags[won(id)]).length;

/** Out there, and waiting for somebody like you. First the valley has to be all right again: nobody wants to hear about a dragon when the water is coming. */
export function isAwake(id: BeastId, s: Pick<StoryState, 'flags'>): boolean {
  const { laurels: wants, since } = beast(id);
  return s.flags.damMended && (!since || s.flags[since]) && laurels(s) >= wants && !s.flags[joined(id)];
}

/** How strong they get out there, by how far you are. The first line is the first day. */
const WILDER: readonly (readonly [level: number, since?: Flag])[] = [
  [8], [10, 'millRunning'], [12, 'chapterDone'], [14, 'beatTobin'], [15, 'echoSeen'], [16, 'highSeen'], [19, 'beatTollwether'], [22, 'catLeft'], [26, 'damMended'],
];
/**
 * They follow the story, and after that the laurels: always up to the level of the next keeper, never past it. This is the brake.
 * Without it you could reach level 50 on the first evening, next to the first field, and from then on nothing in the valley was a fight.
 */
export function wildLimit(s: Pick<StoryState, 'flags'>): number {
  const { flags } = s;
  const next = KEEPERS[laurels(s)];
  const labours = !next ? MAX_LEVEL : laurels(s) > 0 ? Math.max(...challenger(next).team.map(({ level }) => level)) : 0;
  return Math.max(labours, ...WILDER.filter(([, since]) => !since || flags[since]).map(([level]) => level));
}

/** Five pleas that were waiting in the cellar, and the flag for each answer. Hers comes last. */
export const PLEAS = { odda: 'oddaAnswered', pim: 'pimAnswered', bram: 'bramAnswered', tobin: 'tobinAnswered', adela: 'adelaAnswered' } as const satisfies Partial<Record<PersonNpc, Flag>>;
export type Addressee = keyof typeof PLEAS;
export const ADDRESSEES = Object.keys(PLEAS) as Addressee[];
export const isAddressee = (npc: NpcId): npc is Addressee => npc in PLEAS;
export const unanswered = ({ flags }: Pick<StoryState, 'flags'>): Addressee[] => ADDRESSEES.filter((npc) => !flags[PLEAS[npc]]);

/** Some things people don't let you do for nothing. */
export const THANKS: Partial<Record<Flag, Prize>> = {
  millRunning: { points: 2, nails: 0, vows: { gold: 1 } },
  millDrained: { points: 2, nails: 0 },
  lampsThanked: { points: 0, nails: 0, vows: { gold: 1 } },
  oddaAnswered: { points: 0, nails: 0, vows: { gold: 1 } },
  bramAnswered: { points: 0, nails: 0, vows: { solemn: 2 } },
  pimAnswered: { points: 2, nails: 0 },
  tobinAnswered: { points: 2, nails: 0 },
  topReached: { points: 1, nails: 0 },
  loomWoven: { points: 1, nails: 0 },
  riverCrossed: { points: 1, nails: 0 },
  wayDownDone: { points: 2, nails: 0, vows: { gold: 2 } },
  roofSeen: { points: 3, nails: 0 },
  hildAsked: { points: 2, nails: 30, vows: { gold: 1 } },
};

export interface Objective {
  text: string;
  /** Whom to see. */
  npc?: NpcId;
  /** Or where to go. Without a cell, the way there is all you get told. */
  at?: { map: MapId; cell?: Cell };
}

const DESK = { map: 'guild', cell: { x: 7, y: 4 } } as const;

/** The player should always be able to answer "what am I doing?" by glancing at one line. */
export function objective(s: StoryState): Objective {
  const { flags } = s;
  const { goals } = t().story;
  if (flags.beatTollwether) return lateObjective(s);
  if (flags.highSeen) return { text: goals.meetTollwether, npc: 'tollwether' };
  if (flags.echoSeen) return { text: flags.secondGlassDone ? goals.meetYourself : goals.throughTheCave };
  if (flags.chapterTwoDone) return { text: goals.followTracks, at: { map: 'echoCave' } };
  if (flags.orderRead) return { text: goals.uphill, at: { map: 'echoCave' } };
  if (flags.inTallow && !flags.metJosper) return { text: goals.getWarm, npc: 'josper' };
  if (flags.beatTobin) return { text: goals.seeAdela, npc: 'adela' };
  if (flags.inTallow) return { text: goals.meetTobin, npc: 'tobin' };
  if (flags.roadSeen) {
    if (glowOf(s.party) > 0 || relayCount(s.lamps) === RELAYS.length) return { text: goals.followRoad };
    return { text: glowOf(s.lodge) > 0 ? goals.bringLight : goals.findLight };
  }
  if (flags.gateOpen) return { text: goals.goNorth };
  if (flags.millRunning) return { text: goals.bringBread, npc: 'bram' };
  if (flags.metOdda && hasWeirling(s)) return { text: goals.bringWeirling, npc: 'odda' };
  if (flags.metOdda) return { text: goals.recruit };
  if (flags.steppedOut) return { text: goals.findOdda, npc: 'odda' };
  return { text: goals.lookAround };
}

/** From chapter four on, nobody hands out quests any more. You still get told what is left, because that is only polite. */
function lateObjective(s: StoryState): Objective {
  const { flags } = s;
  const { goals } = t().story;
  const { goals: late } = t().later;
  if (flags.damMended) {
    if (!flags.catAsked) return { text: late.askCat, npc: 'lancelynx' };
    if (!flags.letterOpened) return { text: late.letter, at: DESK };
    const down = descending(s);
    if (down) return down;
    const next = KEEPERS.find((id) => !flags[won(id)]);
    if (next) return { text: goals.labours(laurels(s)), npc: next };
    const beast = BEAST_IDS.find((id) => isAwake(id, s));
    if (beast) return { text: t().legends.goal(beast), npc: beast };
    return { text: has(s, 'ballotross') ? goals.complete : goals.rumour };
  }
  if (flags.adelaAnswered) {
    if (!flags.damSeen) return { text: flags.gorgeSeen ? late.overTheIce : late.upTheHill, at: { map: 'dam' } };
    if (!flags.voted) return { text: late.vote, npc: 'ballotross' };
    return { text: flags.oxboughAsked ? late.holdOut : late.askOxbough, npc: 'oxbough' };
  }
  if (flags.sealed) {
    const [next, ...others] = unanswered(s);
    return { text: others.length > 0 ? late.deliver(ADDRESSEES.length - 1 - others.length) : late.lastPlea, npc: next };
  }
  if (flags.pleasTaken) return { text: late.otherSeal, at: DESK };
  // No arrow here, and that is on purpose.
  if (flags.catLeft) return { text: late.nobodyTells };
  if (flags.cellarOpen) return { text: late.stairs, at: { map: 'cellar' } };
  if (flags.homeAgain && !flags.millDrained) return flags.millAsked ? { text: late.findDrain, at: { map: 'mill' } } : { text: late.askMiller, npc: 'odda' };
  return { text: flags.homeAgain ? late.searchGuild : late.goHome, at: { map: 'guild' } };
}

/** Five answers, and everything that has to happen before all of them have arrived. Nobody tells you which one is for whom. */
function descending({ flags }: StoryState): Objective | undefined {
  const { goals } = t().below;
  if (flags.wayDownDone) return undefined;
  if (!flags.repliesTaken) return { text: goals.askJosper, npc: 'josper' };
  if (!flags.landingSeen) return { text: goals.south, at: { map: 'landing' } };
  if (!flags.mayBoard) return { text: goals.askSharon, npc: 'sharon' };
  if (!flags.belowSeen) return { text: goals.board, at: { map: 'asphodel' } };
  const left = SHADES.filter((id) => !flags[told(id)]).length;
  if (left > 0) return { text: goals.answers(left) };
  if (!flags.threeHeads) return { text: goals.gate, npc: 'gatekeeper' };
  if (!flags.upAgain) return { text: goals.climb, at: { map: flags.firstFlight ? 'lastStairs' : 'stairs' } };
  return flags.yourMove ? { text: goals.tellOxbough, npc: 'oxbough' } : { text: goals.tellJosper, npc: 'josper' };
}
