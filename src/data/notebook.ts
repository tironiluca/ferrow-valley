import { t } from '../text/index.ts';
import { won } from './challengers.ts';
import { shadesTold } from './descent.ts';
import { BEAST_IDS, heard, joined } from './legends.ts';
import { SHADES } from './shades.ts';
import { PLEAS, ADDRESSEES, has, objective, type Flag, type StoryState } from './story.ts';
import { NPCS } from './whereabouts.ts';
import { RELAYS, relayCount } from './lanterns.ts';
import { roundsOf, type WorkId } from './works.ts';

/*
 * The Hero's Notebook: where you were, for whoever comes back after a month. It is worked out from the story every time you open it, so it can't
 * be out of date, and there is nothing to save.
 *
 * It only knows what has been on the screen. It never says what something means, and it keeps quiet about four things, on purpose:
 * - The slate that was full from edge to edge, when somebody read six words from it.
 * - The prophecy that nobody has asked you to read out.
 * - Whoever might come along if you kept coming by. See secrets.ts.
 * - Everything, between the day that Lancelynx leaves and the first plea you pick up. Nobody tells you what to do there, and neither does this.
 */

type When = Flag | ((s: StoryState) => boolean);
const holds = (when: When, s: StoryState): boolean => (typeof when === 'function' ? when(s) : s.flags[when]);

/** Saves from before there was anything to do have a mended wheel as well. But nobody writes down what they weren't there for. */
const didIt = (id: WorkId, { works }: StoryState): boolean => (works?.[id] ?? 0) >= roundsOf(id);

/** What happened. It stays true, so it stays on the page. In the order in which it happens. */
const HAPPENED = [
  { call: 'introSeen', cart: 'tookCart', handbook: 'metOdda', mill: 'millRunning', gate: 'gateOpen', cake: 'hildAsked' },
  { josper: 'metJosper', tobin: 'beatTobin', half: 'sootkitAsked', torn: 'sootkitLeft', lamps: 'lampsThanked', prophecy: 'orderRead' },
  { mountain: ({ flags }) => flags.echoSeen && flags.highSeen, everybody: 'highSeen', page: (s) => s.flags.pageShown && didIt('page', s), bell: 'beatTollwether', labours: 'laboursSeen', window: 'beatAtlas' },
  { home: 'homeAgain', drain: 'millDrained', cellar: 'josperTold', shield: 'catLeft' },
  { pleas: 'pleasTaken', wheel: (s) => didIt('wheel', s), beam: (s) => didIt('gate', s), verse: (s) => didIt('verse', s), snow: (s) => didIt('roof', s), dam: 'adelaAnswered' },
  { ice: 'gorgeCrossed', slip: 'voted', no: 'oxboughAsked', water: (s) => didIt('spillways', s), crack: (s) => didIt('crack', s), night: 'damMended', cat: 'catAsked', letter: 'letterOpened' },
  { boat: 'belowSeen', dog: 'threeHeads', up: 'upAgain', field: 'wayDownDone' },
] as const satisfies readonly Record<string, When>[];
type KeysOf<T> = T extends unknown ? keyof T : never;
export type HappenedId = KeysOf<(typeof HAPPENED)[number]>;

/** What you are still wondering about, and since when. As soon as you know, it is gone. */
const OPEN = {
  letter: { since: 'introSeen', until: 'letterOpened' },
  vote: { since: 'millRunning', until: (s) => s.flags.voted || has(s, 'ballotross') },
  drawer: { since: 'metJosper', until: 'josperTold' },
  mark: { since: 'halfFound', until: 'pageFound' },
  mend: { since: (s) => didIt('page', s), until: 'adelaAnswered' },
  pile: { since: 'beatTollwether', until: 'cellarOpen' },
  it: { since: won('sphinx'), until: 'adelaAnswered' },
  hoof: { since: won('atlas'), until: 'adelaAnswered' },
  channels: { since: 'millAsked', until: 'millDrained' },
  groove: { since: 'gorgeSeen', until: 'gorgeCrossed' },
  answers: { since: 'repliesTaken', until: (s) => shadesTold(s) === SHADES.length },
  back: { since: 'repliesTaken', until: 'upAgain' },
  knocking: { since: (s) => s.flags.knockHeard || s.flags.metNoa, until: 'boltOut' },
  asking: { since: 'boatOut', until: 'hildAsked' },
} as const satisfies Record<string, { since: When; until: When }>;
export type OpenId = keyof typeof OPEN;

export interface Notebook {
  /** The same line as at the top of the screen. */
  now: string;
  /** The newest first. */
  open: readonly string[];
  /** The chapter you are in first. Chapters without anything to say aren't there. */
  chapters: readonly { title: string; lines: readonly string[] }[];
}

const nobodyTells = ({ flags }: StoryState): boolean => flags.catLeft && !flags.pleasTaken;

export function notebook(s: StoryState): Notebook {
  const text = t().notebook;
  const now = objective(s).text;
  const beasts = BEAST_IDS.filter((id) => s.flags[heard(id)] && !s.flags[joined(id)]).map((id) => t().legends.goal(id)).filter((line) => line !== now);
  const questions = (Object.keys(OPEN) as OpenId[]).filter((id) => holds(OPEN[id].since, s) && !holds(OPEN[id].until, s)).map((id) => text.open[id]);
  const read = ADDRESSEES.filter((npc) => s.flags[PLEAS[npc]]).map((npc) => NPCS[npc].name);
  const told = shadesTold(s);
  const chapters = HAPPENED.map((moments, i) => ({
    title: text.chapters[i]!,
    lines: [
      ...(Object.entries(moments) as [HappenedId, When][]).filter(([, when]) => holds(when, s)).map(([id]) => text.happened[id]),
      ...(i === 1 && s.flags.roadSeen && s.flags.lampExplained ? [t().lantern.notebook(relayCount(s.lamps), RELAYS.length)] : []),
      ...(i === 4 && read.length > 0 ? [text.read(read)] : []),
      ...(i === 6 && told > 0 ? [text.told(told)] : []),
    ],
  }));
  return { now, open: nobodyTells(s) ? [] : [...beasts, ...questions.reverse()], chapters: chapters.filter(({ lines }) => lines.length > 0).reverse() };
}
