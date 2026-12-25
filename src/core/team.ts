import { challenger, type ChallengerId } from '../data/challengers.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Flags } from '../data/map.ts';
import { createCreature, seasoned } from './formulas.ts';
import { gradeOf, GRADES, type Grade } from './gifts.ts';
import { seededRng } from './rng.ts';
import { ELEMENTS, type Creature } from './types.ts';

export const PARTY_LIMIT = 6;
/** One place stays empty from the day Lancelynx leaves until somebody has asked it what it wants. You can see it, and you can't fill it. */
export const hasGap = (flags: Flags): boolean => flags.catLeft && !flags.catAsked;
export const placesIn = (flags: Flags): number => PARTY_LIMIT - (hasGap(flags) ? 1 : 0);

/** How far your party lights the way, in tiles. Being tired doesn't matter: you can always walk out of the dark again. */
export function glowOf(party: readonly Creature[]): number {
  return Math.max(0, ...party.map((c) => SPECIES[c.species].glow ?? 0));
}

/** Lancelynx never stays behind, unless it has a drawer to go to. And somebody in the party has to be on their feet. */
export function canSendHome(creature: Creature, party: readonly Creature[], flags?: Flags): boolean {
  return (creature.species !== 'lancelynx' || !!flags?.catAsked) && party.some((other) => other !== creature && other.hp > 0);
}

/** Two of them you can't say goodbye to: one wouldn't go, and of the other there is only one. */
export const canLeave = (creature: Creature): boolean => creature.species !== 'lancelynx' && !SPECIES[creature.species].legendary;

/** You may have standards. Whoever doesn't meet them gets asked about, and never disappears without a yes from you. */
export const isBelow = (creature: Creature, wanted: Grade): boolean => canLeave(creature) && GRADES.indexOf(gradeOf(creature)) < GRADES.indexOf(wanted);

/** Whoever a challenger brings. They grew up at random like everybody else, but it is the same people every time: a second try is worth something. */
export const teamOf = (rival: ChallengerId): Creature[] =>
  challenger(rival).team.map(({ species, level, gifts }, i) => seasoned(createCreature(species, level, 'company', gifts), seededRng(i + 1)));

/** Ways to put the Guild in order. Taking in the same creature twice is allowed, so sooner or later somebody has to look for the better one. */
export const SORTS = ['level', 'grade', 'element', 'newest'] as const;
export type Sort = (typeof SORTS)[number];
export function sorted(lodge: readonly Creature[], by: Sort): Creature[] {
  const latest = [...lodge].reverse();
  if (by === 'newest') return latest;
  const score = (c: Creature): number => (by === 'level' ? c.level : by === 'grade' ? GRADES.indexOf(gradeOf(c)) : -ELEMENTS.indexOf(SPECIES[c.species].element));
  return latest.sort((a, b) => score(b) - score(a) || b.level - a.level);
}
