import { BEATS, SPECIES } from '../data/creatures.ts';
import { MAX_GLORY, MAX_SPEND } from './battle.ts';
import { powerOf } from './gifts.ts';
import { pick, type Rng } from './rng.ts';
import type { Creature, ElementId } from './types.ts';

/*
 * The last battle of the game, and there is nobody to fight. The river pushes, once an hour, and somebody has to push back.
 *
 * It uses what you know already: ten elements, and glory that you save up for the right moment. Two things are different. Everybody gets
 * one turn, and nobody a second one until all the others have had theirs, so this is the one evening on which it matters how many
 * you asked. And you can see what is coming next, so the question is never "who is the strongest?" but "who can wait?".
 *
 * You can't lose it. When the wall gives, somebody leans in. That is what they have been doing for a hundred years.
 */

/** What the river can think of. Each one is an element, and whoever beats that element in a fight knows what to do about it. */
export const TROUBLES = ['tide', 'gale', 'stone', 'dusk', 'iron', 'ember'] as const satisfies readonly ElementId[];
export type Trouble = (typeof TROUBLES)[number];

export const WALL = 100;
export const MENDED = 100;
/** Work of an average member of your best six, for whom this trouble is neither good nor bad. */
const WORK = 18;
const FITS = 1.6;
const SUITS_NOT = 0.6;
/** What each glory adds. */
const BOOST = 0.5;
/** The river, in the first hour, and how much more it is every hour after that. It stops growing: nights end, too. */
const RIVER = 22;
const RISING = 2.4;
const HIGHEST = 42;
/** There is only so much that anybody can mend in an hour. */
const MOST = 14;
/** Everybody else on the hill, every hour, without being told. They get better at it. */
const NEIGHBOURS = 4;
const PRACTICE = 0.7;
/** Where the wall stands after somebody has leaned in, and where it stands if they can do it with dry feet. */
const LEANED = 50;
const LEANED_DRY = 65;
/** What a great many nails are good for, every hour, if they aren't in a boat. */
const NAILED = 1;

/** What has been done beforehand. The night can be won without any of it, and none of it wins the night. */
export interface Preparation {
  /** How much is mended before it even gets dark. */
  mended: number;
  /** There are so many lights that nobody has to be afraid of the dark. */
  lit: boolean;
  nailed: boolean;
  /** The Oxbough isn't standing in the water. */
  dry: boolean;
}
export const UNPREPARED: Preparation = { mended: 0, lit: false, nailed: false, dry: false };

export interface Night {
  hour: number;
  wall: number;
  mended: number;
  /** Shared by everybody, one more each hour. */
  glory: number;
  now: Trouble;
  next: Trouble;
  /** Who has had a turn, by position in the list you started with. */
  tired: readonly number[];
  /** How often the Oxbough had to help after all. */
  leans: number;
  ready: Preparation;
}

/** What one turn did, for the scene to show. */
export interface Turn {
  night: Night;
  fits: Fit;
  /** What the wall lost, or what is now mended for good. One of them is always 0. */
  lost: number;
  gained: number;
  leaned: boolean;
  /** Everybody has had a turn, so everybody is up again. */
  allRested: boolean;
}
export type Fit = 'good' | 'usual' | 'bad';

/** Never the same trouble twice in a row: a forecast that says "the same again" isn't one. */
const another = (last: Trouble | undefined, rng: Rng): Trouble => pick(TROUBLES.filter((trouble) => trouble !== last), rng);

export function nightfall(rng: Rng, ready: Preparation = UNPREPARED): Night {
  const now = another(undefined, rng);
  return { hour: 1, wall: WALL, mended: ready.mended, glory: 1, now, next: another(now, rng), tired: [], leans: 0, ready };
}

export const isOver = ({ mended }: Night): boolean => mended >= MENDED;
export const riverAt = (hour: number): number => Math.min(HIGHEST, RIVER + RISING * (hour - 1));

export function fitOf(creature: Creature, trouble: Trouble, { lit } = UNPREPARED): Fit {
  const { element } = SPECIES[creature.species];
  return BEATS[element].includes(trouble) ? 'good' : BEATS[trouble].includes(element) && !(trouble === 'dusk' && lit) ? 'bad' : 'usual';
}

/** Compared with the best six you have, and not with a number of ours. Whoever comes up this hill has done enough to be here. */
export function workOf(creature: Creature, crew: readonly Creature[], trouble: Trouble, spend: number, ready = UNPREPARED): number {
  const best = crew.map(({ level }) => level).sort((a, b) => b - a).slice(0, 6);
  const usual = best.reduce((sum, level) => sum + level, 0) / best.length;
  const grown = Math.max(0.6, Math.min(1.2, creature.level / usual));
  const fit = { good: FITS, usual: 1, bad: SUITS_NOT }[fitOf(creature, trouble, ready)];
  return WORK * grown * powerOf(creature) * fit * (1 + BOOST * spend);
}

/** Who can still go. When nobody is left, everybody is. */
export const rested = (night: Night, crew: readonly Creature[]): number[] => crew.map((_, i) => i).filter((i) => !night.tired.includes(i));

/** More than 0 gets mended, less than 0 is what the wall loses. */
export const balanceOf = (night: Night, crew: readonly Creature[], who: number, spend: number): number =>
  Math.min(MOST, Math.round(workOf(crew[who]!, crew, night.now, spend, night.ready) - riverAt(night.hour)));

export function takeTurn(night: Night, crew: readonly Creature[], who: number, spend: number, rng: Rng): Turn {
  const creature = crew[who];
  if (!creature || night.tired.includes(who)) throw new Error(`Nobody can send ${who} to the wall now.`);
  const spent = Math.min(spend, night.glory, MAX_SPEND);
  const balance = balanceOf(night, crew, who, spent);
  const [gained, lost] = [Math.max(0, balance), Math.max(0, -balance)];
  const leaned = night.wall - lost <= 0;
  const tired = [...night.tired, who];
  const allRested = tired.length >= crew.length;
  return {
    fits: fitOf(creature, night.now, night.ready),
    lost,
    gained,
    leaned,
    allRested,
    night: {
      hour: night.hour + 1,
      wall: leaned ? (night.ready.dry ? LEANED_DRY : LEANED) : night.wall - lost,
      mended: Math.min(MENDED, night.mended + gained + Math.round(NEIGHBOURS + PRACTICE * (night.hour - 1)) + (night.ready.nailed ? NAILED : 0)),
      glory: Math.min(MAX_GLORY, night.glory - spent + 1),
      now: night.next,
      next: another(night.next, rng),
      tired: allRested ? [] : tired,
      leans: night.leans + (leaned ? 1 : 0),
      ready: night.ready,
    },
  };
}
