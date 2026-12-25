import type { Creature, SpeciesId } from '../core/types.ts';
import type { Cell } from '../core/world.ts';
import { glowOf } from '../core/team.ts';
import { challenger, CHALLENGER_IDS, KEEPERS, won, type ChallengerId, type KeeperId } from './challengers.ts';
import { rootOf } from './creatures.ts';
import { t } from '../text/index.ts';
import { lampId, lampsOf, postOf, type MapId, type Tile } from './map.ts';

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
  'roadSeen', 'savingExplained', 'lampExplained', 'inTallow', 'metJosper', 'metTobin',
  'sootkitAsked', 'sootkitLeft', 'lampsThanked', 'orderRead', 'chapterTwoDone',
  // Chapter three
  'highSeen', 'metTollwether', 'prophecyTold', 'laboursSeen',
  // Everybody you have beaten in a duel
  ...CHALLENGER_IDS.map(won),
] as const;
export type Flag = (typeof FLAGS)[number];

export type PersonNpc = 'odda' | 'pim' | 'bram' | 'nell' | 'josper' | 'tobin' | 'adela' | 'smith' | 'wilmot' | 'ottoline' | 'corvin' | KeeperId;
type Volunteer = 'gableback' | 'bruinoche' | 'lampyre' | 'scarecrew' | 'weirwolf';
export type NpcId =
  | PersonNpc | 'boundThatchling' | 'boundWeirling' | 'boundWickit' | 'sootkit'
  | Volunteer | 'tollwether' | 'sootkitHome' | 'roofer' | 'lighter';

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
  creature?: SpeciesId;
  /** Has their back to you until you talk to them. */
  looksAway?: boolean;
  /** Where they go once you have beaten them. Until then, they are in the way. */
  aside?: Cell;
}

/** What happens after the talking. `more`: there is more to say, so the same talk starts again with whatever has changed. */
export type Outcome = 'duel' | 'sootkitJoins' | 'shop' | 'more';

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
  /** Nobody wants to hear the whole introduction again after losing. */
  onlyOnce?: true;
}

const keeper = (id: KeeperId, name: string): Npc => ({ name, map: 'waterfall', ...postOf(id) });
const upHere = (creature: SpeciesId, x: number, y: number): Npc => ({ name: '', map: 'highMeadow', cell: { x, y }, creature });

export const NPCS: Record<NpcId, Npc> = {
  odda: { name: 'Odda', map: 'village', cell: { x: 17, y: 7 } },
  pim: { name: 'Pim', map: 'village', cell: { x: 10, y: 6 } },
  bram: { name: 'Bram', map: 'village', cell: { x: 13, y: 2 } },
  smith: { name: 'Hild', map: 'village', cell: { x: 16, y: 17 } },
  nell: { name: 'Nell', map: 'tallow', cell: { x: 6, y: 13 } },
  josper: { name: 'Josper', map: 'jospers', cell: { x: 5, y: 3 } },
  tobin: { name: 'Tobin', map: 'tallow', cell: { x: 11, y: 10 } },
  boundThatchling: { name: '', map: 'tallow', cell: { x: 12, y: 10 }, creature: 'thatchling' },
  boundWeirling: { name: '', map: 'tallow', cell: { x: 13, y: 10 }, creature: 'weirling' },
  boundWickit: { name: '', map: 'tallow', cell: { x: 14, y: 10 }, creature: 'wickit' },
  sootkit: { name: '', map: 'tallow', cell: { x: 15, y: 10 }, creature: 'sootkit' },
  adela: { name: 'Adela Ferrow', map: 'tallow', cell: { x: 17, y: 3 }, looksAway: true },

  wilmot: { name: 'Wilmot', map: 'commons', cell: { x: 15, y: 10 } },
  ottoline: { name: 'Ottoline Thwack', map: 'road', cell: { x: 9, y: 23 } },
  corvin: { name: 'Corvin', map: 'further', cell: { x: 17, y: 11 } },

  tollwether: upHere('tollwether', 13, 11),
  gableback: upHere('gableback', 6, 7),
  bruinoche: upHere('bruinoche', 10, 12),
  lampyre: upHere('lampyre', 10, 6),
  scarecrew: upHere('scarecrew', 22, 9),
  weirwolf: upHere('weirwolf', 18, 6),
  roofer: upHere('thatchling', 4, 13),
  lighter: upHere('wickit', 12, 4),
  sootkitHome: upHere('sootkit', 25, 4),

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

/** Everybody stays put, except the one who gets to decide. If you told it to go, you can see where it went. */
export function isAround(npc: NpcId, { flags }: Pick<StoryState, 'flags'>): boolean {
  if (npc === 'sootkit') return !(flags.sootkitAsked || flags.sootkitLeft);
  return npc !== 'sootkitHome' || flags.sootkitLeft;
}

/** A keeper you have beaten has no reason to stand on the stairs any more. */
export function whereIs(npc: NpcId, { flags }: Pick<StoryState, 'flags'>): Cell {
  const { cell, aside } = NPCS[npc];
  return aside && flags[won(npc as KeeperId)] ? aside : cell;
}

export const isKeeper = (npc: NpcId): npc is KeeperId => (KEEPERS as readonly string[]).includes(npc);
/** Who is talking, and on the Waterfall also what for. */
export const speaker = (npc: NpcId): string => (isKeeper(npc) ? `${NPCS[npc].name}, ${t().story.labours.trials[npc]}` : NPCS[npc].name);
/** How many laurels you have. They come in order, or not at all. */
export const laurels = ({ flags }: Pick<StoryState, 'flags'>): number => KEEPERS.filter((id) => flags[won(id)]).length;

/** What you find when you look at something. The same thing can mean something else in another place. */
export function examine(map: MapId, tile: Tile): readonly string[] | undefined {
  const {
    forge, anvil, crate, barrel, call, rug, desk, shelves, pleas, sign, commonsSign, commonsRules, furtherSign, pyramid, stairs, emptyPole,
    floodStone, townDoor, hall, oil, hook, table, lantern, smallDoor, longTable, looseWheel, meadowSign, labours,
  } = t().story.examine;
  const here: Partial<Record<MapId, Partial<Record<Tile, readonly string[]>>>> = {
    village: { i: commonsSign },
    commons: { i: commonsRules },
    further: { i: furtherSign },
    jospers: { S: oil },
    highMeadow: { i: meadowSign, u: longTable, w: looseWheel },
    waterfall: { i: labours.sign, p: labours.papers, D: labours.desk, X: labours.crate, B: labours.barrel, l: labours.bench, N: labours.hut },
  };
  const found: Partial<Record<Tile, readonly string[]>> = {
    F: forge, l: anvil, X: crate, B: barrel, A: call, R: rug, D: desk, S: shelves, p: pleas,
    i: sign, a: pyramid, s: stairs, y: emptyPole, q: floodStone, N: townDoor, I: hall, H: hall, C: hook, u: table, L: lantern, Z: smallDoor,
  };
  return here[map]?.[tile] ?? found[tile];
}

/** Grown-up creatures count as what they were, and it doesn't matter who stayed at home. */
const has = (s: StoryState, species: SpeciesId) => [...s.party, ...s.lodge].some((c) => rootOf(c.species) === species);
const hasWeirling = (s: StoryState) => has(s, 'weirling');
const townIsLit = (s: StoryState) => lampsOf('tallow').every((cell) => s.lamps.includes(lampId('tallow', cell)));

/** Everybody who only wants a duel works the same way: what they say first, what they say when they lose, and what they say from then on. */
export interface Dare {
  hello: readonly string[];
  dare: string;
  beaten: readonly string[];
  later: readonly string[];
}
export function dareOf(id: ChallengerId): Dare {
  const { chosenOnes, volunteers, labours, tobin, tollwether } = t().story;
  const dares: Record<ChallengerId, Dare> = {
    ...chosenOnes, ...volunteers, ...labours.keepers,
    tobin: { ...tobin, dare: tobin.demonstration },
    tollwether: { ...tollwether, dare: tollwether.waits },
  };
  return dares[id];
}
/** What you are letting yourself in for. You always get told, because losing is only a lesson if you could have known. */
function sizeOf(id: ChallengerId): string {
  const { team } = challenger(id);
  return t().story.duel.yes.detail(team.length, Math.max(...team.map(({ level }) => level)));
}
const dares = (id: ChallengerId) => (s: StoryState): Talk => {
  const { hello, dare, later } = dareOf(id);
  const { yes, no, again } = t().story.duel;
  const fight = { ...yes, detail: sizeOf(id), then: 'duel' as const };
  if (!s.flags[won(id)]) return { lines: hello, choice: { prompt: dare, options: [fight, no] }, onlyOnce: true };
  // "No" comes first here, so nobody ends up in a fight by pressing Space once too often.
  return { lines: later, choice: { prompt: again.prompt, options: [no, { ...fight, label: again.label }] } };
};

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
  boundThatchling: () => ({ lines: t().story.pacts.thatchling }),
  boundWeirling: () => ({ lines: t().story.pacts.weirling }),
  boundWickit: () => ({ lines: t().story.pacts.wickit }),
  /**
   * The one creature you can lose by assuming, whether you assume it wants to stay or assume it wants to go.
   * The first option does nothing, so nobody loses it by pressing Space once too often.
   */
  sootkit: (s) => {
    const says = t().story.pacts;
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
  adela: (s) => {
    const says = t().story.adela;
    if (s.flags.orderRead) return { lines: says.later };
    if (!s.flags.beatTobin) return { lines: says.busy };
    // She isn't cruel. It also means that nobody can miss what Josper says about the drawer.
    if (!s.flags.metJosper) return { lines: says.goAndGetWarm };
    return { lines: says.order, choice: { prompt: says.holdsItOut, options: [says.take, says.cantRead] }, after: says.goodbye, sets: 'orderRead' };
  },

  // There is a paper in your bag that is about all of them. The game doesn't mention it. It only keeps the button there.
  tollwether: (s) => {
    const says = t().story.tollwether;
    if (s.flags.beatTollwether) return { lines: says.later };
    if (!s.flags.metTollwether) {
      return { lines: says.hello, choice: { prompt: says.slate, options: [says.whatAnswer, says.missed] }, after: says.sizesUp, sets: 'metTollwether', then: 'more' };
    }
    const prophecy = { ...says.prophecy, sets: 'prophecyTold' as const, then: 'more' as const };
    return { lines: says.again, choice: { prompt: says.waits, options: [{ ...says.spar, detail: sizeOf('tollwether'), then: 'duel' }, ...(s.flags.prophecyTold ? [] : [prophecy]), says.notNow] } };
  },
  roofer: () => ({ lines: t().story.upHere.roofer }),
  lighter: () => ({ lines: t().story.upHere.lighter }),
  sootkitHome: () => ({ lines: t().story.upHere.sootkit }),
  ...(Object.fromEntries((['wilmot', 'ottoline', 'corvin', 'gableback', 'bruinoche', 'lampyre', 'scarecrew', 'weirwolf', ...KEEPERS] as const).map((id) => [id, dares(id)])) as Record<
    'wilmot' | 'ottoline' | 'corvin' | Volunteer | KeeperId, (s: StoryState) => Talk>),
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
  if (flags.beatTollwether) {
    const next = KEEPERS.find((id) => !flags[won(id)]);
    if (next) return { text: goals.labours(laurels(s)), npc: next };
    return { text: has(s, 'ballotross') ? goals.complete : goals.rumour };
  }
  if (flags.highSeen) return { text: goals.meetTollwether, npc: 'tollwether' };
  if (flags.chapterTwoDone) return { text: goals.followTracks };
  if (flags.orderRead) return { text: goals.uphill };
  if (flags.inTallow && !flags.metJosper) return { text: goals.getWarm, npc: 'josper' };
  if (flags.beatTobin) return { text: goals.seeAdela, npc: 'adela' };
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
