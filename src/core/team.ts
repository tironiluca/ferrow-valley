import { challenger, KEEPERS, type ChallengerId, type Fighter } from '../data/challengers.ts';
import { SPECIES } from '../data/creatures.ts';
import { AWE } from '../data/legends.ts';
import { rematch, type RematchId } from '../data/rematches.ts';
import type { Flags } from '../data/map.ts';
import { awake, createCreature, grownAt, MAX_LEVEL, promiseOf, statsOf, strengthOf } from './formulas.ts';
import { seasoned } from './practice.ts';
import { evenGifts, gradeOf, GRADES, type Grade } from './gifts.ts';
import { seededRng } from './rng.ts';
import { ELEMENTS, type Creature, type Gifts } from './types.ts';

export const PARTY_LIMIT = 6;
/** One place stays empty from the day Lancelynx leaves until somebody has asked it what it wants. You can see it, and you can't fill it. */
export const hasGap = (flags: Flags): boolean => flags.catLeft && !flags.catAsked;
export const placesIn = (flags: Flags): number => PARTY_LIMIT - (hasGap(flags) ? 1 : 0);

/** How far your party lights the way, in tiles. Being tired doesn't matter: you can always walk out of the dark again. */
export function glowOf(party: readonly Creature[]): number {
  return Math.max(0, ...party.map((c) => SPECIES[c.species].glow ?? 0));
}

/** Lancelynx never stays behind, unless it has a drawer to go to. */
export const insists = (creature: Creature, flags?: Flags): boolean => creature.species === 'lancelynx' && !flags?.catAsked;
/** And somebody in the party has to be on their feet. */
export const canSendHome = (creature: Creature, party: readonly Creature[], flags?: Flags): boolean => !insists(creature, flags) && party.some((other) => other !== creature && other.hp > 0);

/** Two of them you can't say goodbye to: one wouldn't go, and of the other there is only one. */
export const canLeave = (creature: Creature): boolean => creature.species !== 'lancelynx' && !SPECIES[creature.species].legendary;

/** You may have standards. Whoever doesn't meet them gets asked about, and never disappears without a yes from you. A favourite doesn't have to meet any. */
export const isBelow = (creature: Creature, wanted: Grade): boolean => canLeave(creature) && !creature.favourite && GRADES.indexOf(gradeOf(creature)) < GRADES.indexOf(wanted);

/**
 * The strongest member still matters most, but two companions temper it. A party of one keeps its own level;
 * a pair uses the mean. Only the travelling party is passed here, not the Guild's collection or current HP.
 */
export function partyReadiness(party: readonly Pick<Creature, 'level'>[]): number {
  const [first = 0, second = first, third = second] = party.map(({ level }) => level).sort((a, b) => b - a);
  return Math.round((2 * first + second + third) / 4);
}

/**
 * A challenger trains as well. Up to four levels above them is your reward for having trained more, and after that they make up most
 * of the difference. Most, and not all of it: if everybody were always exactly as strong as you, there would be no point in getting stronger.
 */
const LEAD = 4;
const EFFORT = 0.7;
const topOf = (rival: ChallengerId): number => Math.max(...challenger(rival).team.map(({ level }) => level));
export const levelOf = (rival: ChallengerId, party: readonly Creature[]): number => {
  const [top, ready] = [topOf(rival), partyReadiness(party)];
  return Math.min(MAX_LEVEL, Math.round(top + Math.max(0, ready - top - LEAD) * EFFORT));
};

/** How many legends a keeper has to look at before the first move. The Ballotross counts from the day that all of her is there. */
export const aweOf = (rival: ChallengerId, party: readonly Creature[]): number =>
  (KEEPERS as readonly ChallengerId[]).includes(rival) ? party.filter(({ species, level }) => SPECIES[species].legendary && awake(species, level) === 1).length : 0;
const braced = (gifts: Gifts, awe: number): Gifts => Object.fromEntries(Object.entries(gifts).map(([stat, gift]) => [stat, gift + awe * AWE])) as Gifts;

/** The same friends, down to the last lesson. Only they have been looking at themselves while yours were out, so they are one level behind. */
const reflected = (party: readonly Creature[]): Creature[] => party.map((c) => {
  const level = Math.max(1, c.level - 1);
  const double = { ...c, level, moves: [...c.moves], offered: [] };
  return { ...double, hp: statsOf(double).hp };
});

/** Whoever a challenger brings. They grew up at random like everybody else, but it is the same people every time: a second try is worth something. */
export function teamOf(rival: ChallengerId, party: readonly Creature[] = []): Creature[] {
  if (rival === 'narcissus' && party.length > 0) return reflected(party);
  return bring(challenger(rival).team, levelOf(rival, party) - topOf(rival), aweOf(rival, party));
}
const bring = (team: readonly Fighter[], more: number, awe: number): Creature[] => team.map(({ species, level, gifts }, i) => {
  // Whoever has a story of their own stays who they are.
  const who = more > 0 && !gifts ? grownAt(species, level + more) : species;
  return seasoned(createCreature(who, level + more, 'company', awe ? braced(gifts ?? evenGifts(), awe) : gifts), seededRng(i + 1));
});

/**
 * For a duel with a rule of its own. These are always as strong as you are: being stronger is what the first ten were for, and a rule
 * that you can walk through isn't one.
 */
export function rematchTeam(rival: RematchId, party: readonly Creature[] = []): Creature[] {
  const { team } = rematch(rival);
  const top = Math.max(...team.map(({ level }) => level));
  return bring(team, Math.max(0, partyReadiness(party) - top), aweOf(rival, party));
}

/** Ways to put the Guild in order. Taking in the same creature twice is allowed, so sooner or later somebody has to look for the better one. */
/** After three against three: whoever went in is back in their own place, and whoever was watching never left it. */
export const backTogether = (party: readonly Creature[], chosen: readonly number[], back: readonly Creature[]): Creature[] =>
  party.map((creature, index) => back[chosen.indexOf(index)] ?? creature);

export const SORTS = ['level', 'strength', 'promise', 'grade', 'element', 'newest'] as const;
export type Sort = (typeof SORTS)[number];
export function sorted(lodge: readonly Creature[], by: Sort): Creature[] {
  const latest = [...lodge].reverse();
  if (by === 'newest') return latest;
  const score = (c: Creature): number => (by === 'level' ? c.level : by === 'strength' ? strengthOf(c) : by === 'promise' ? promiseOf(c) : by === 'grade' ? GRADES.indexOf(gradeOf(c)) : -ELEMENTS.indexOf(SPECIES[c.species].element));
  return latest.sort((a, b) => score(b) - score(a) || b.level - a.level);
}
