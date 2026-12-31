import { CHALLENGER_IDS, KEEPERS, won, type KeeperId } from '../data/challengers.ts';
import { SPECIES } from '../data/creatures.ts';
import { lampId, lampsOf, MAPS, type MapId } from '../data/map.ts';
import { maxRank, rankOf, SKILL_IDS, SLOTS } from '../data/skills.ts';
import { GEAR_IDS, improvements } from '../data/smithy.ts';
import type { Flag } from '../data/story.ts';
import type { Session } from '../state.ts';
import { MAX_LEVEL } from './formulas.ts';
import { levelOf, PARTY_LIMIT } from './team.ts';

/*
 * How far you are. A game that can tell you this has decided what counts, and that is a design decision like any other:
 * if the Roll of Honour were worth 60, this would be a game about collecting.
 *
 * Every step is worth a fixed number of points, 100 altogether, and you get whole points only. That way the bars on the
 * Progress page add up to exactly the number at the bottom, without anybody having to explain rounding to you.
 */

const STEPS = ['story', 'labours', 'duels', 'honour', 'levels', 'skills', 'smith', 'lamps'] as const;
export type StepId = (typeof STEPS)[number];

/** What each is worth. The tests hold them to 100. */
export const WORTH: Record<StepId, number> = { story: 24, labours: 30, duels: 10, honour: 16, levels: 5, skills: 5, smith: 5, lamps: 5 };

/** Four moments each, and the last one ends the chapter. */
export const CHAPTERS: readonly (readonly Flag[])[] = [
  ['tookCart', 'metOdda', 'millRunning', 'chapterDone'],
  ['roadSeen', 'metJosper', 'beatTobin', 'chapterTwoDone'],
  ['echoSeen', 'highSeen', 'metTollwether', 'beatTollwether'],
  ['homeAgain', 'millDrained', 'cellarOpen', 'catLeft'],
  ['pleasTaken', 'oddaAnswered', 'tobinAnswered', 'adelaAnswered'],
  ['gorgeCrossed', 'damMended', 'catAsked', 'letterOpened'],
  ['repliesTaken', 'belowSeen', 'threeHeads', 'wayDownDone'],
];

export interface Step {
  id: StepId;
  /** What you have, out of what there is. In whatever this step counts: chapters, laurels, lamps. */
  done: number;
  of: number;
  worth: number;
  points: number;
  /** Where the bar starts, which is where the one before it stopped. That is all a waterfall chart is. */
  from: number;
}

export interface Ledge {
  keeper: KeeperId;
  state: 'won' | 'next' | 'later';
  /** Of the strongest in the keeper's team. */
  level: number;
}

export interface Progress {
  steps: Step[];
  ledges: Ledge[];
  percent: number;
}

const sum = (numbers: readonly number[]): number => numbers.reduce((a, b) => a + b, 0);

/** The one you are in, from 1. One more than there are, once you have read the last page. */
export function chapterOf({ flags }: Pick<Session, 'flags'>): number {
  const open = CHAPTERS.findIndex((chapter) => !flags[chapter[chapter.length - 1]!]);
  return (open < 0 ? CHAPTERS.length : open) + 1;
}

export function progressOf({ flags, party, lodge, away, met, lamps, gear, skills }: Session): Progress {
  const laurels = KEEPERS.filter((id) => flags[won(id)]).length;
  const others = CHALLENGER_IDS.filter((id) => !(KEEPERS as readonly string[]).includes(id));
  // Whoever is away for a while still counts. Losing a friend is bad enough without losing a percentage.
  const best = [...party, ...lodge, ...(away ? [away] : [])].map((c) => c.level).sort((a, b) => b - a).slice(0, PARTY_LIMIT);
  // Beating the end of a chapter counts as having been there, even in a save from before we wrote down the rest.
  const moments = CHAPTERS.map((chapter) => (flags[chapter[chapter.length - 1]!] ? chapter.length : chapter.filter((flag) => flags[flag]).length));

  // Relays also live in the saved lamps list, but the original progress bar counts lamp posts.
  const posts = (Object.keys(MAPS) as MapId[]).flatMap((map) => lampsOf(map).map((cell) => lampId(map, cell)));
  const count: Record<StepId, readonly [done: number, of: number, share?: number]> = {
    story: [CHAPTERS.filter((chapter, i) => moments[i] === chapter.length).length, CHAPTERS.length, sum(moments) / sum(CHAPTERS.map((c) => c.length))],
    labours: [laurels, KEEPERS.length],
    duels: [others.filter((id) => flags[won(id)]).length, others.length],
    honour: [met.length, Object.keys(SPECIES).length],
    levels: [Math.floor(sum(best) / PARTY_LIMIT), MAX_LEVEL],
    // Nobody can afford every skill. Five at their best is as good as it gets, because five is how many you can use.
    skills: [Math.min(SLOTS, SKILL_IDS.filter((id) => rankOf(skills, id) === maxRank(id)).length), SLOTS],
    smith: [sum(GEAR_IDS.map((id) => gear[id] ?? 0)), sum(GEAR_IDS.map(improvements))],
    lamps: [posts.filter((id) => lamps.includes(id)).length, posts.length],
  };

  let from = 0;
  const steps = STEPS.map((id): Step => {
    const [done, of, share = done / of] = count[id];
    const step = { id, done, of, worth: WORTH[id], points: Math.floor(WORTH[id] * share + 1e-9), from };
    from += step.points;
    return step;
  });
  const ledges = KEEPERS.map((keeper, i): Ledge => ({
    keeper,
    state: i < laurels ? 'won' : i === laurels ? 'next' : 'later',
    level: levelOf(keeper, party),
  }));
  return { steps, ledges, percent: from };
}
