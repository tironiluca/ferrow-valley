import type { WonderId } from '../data/wonders.ts';
import { neighbour, type Cell, type Direction } from './world.ts';

/*
 * What happens when you walk against something. Pure rules on purpose: the scene plays them, and the tests use the same function to
 * solve every puzzle in the game from both ends. If a program can't get stuck, neither can you.
 */

/** What you would be standing on. `fake` looks exactly like `stone`. That is all that is wrong with it. A `plate` holds, if you come to it from the right number. */
export type Ground = 'land' | 'water' | 'stone' | 'sinking' | 'fake' | 'plate' | 'none';
/** What is standing there already. */
export type Thing = 'thorns' | 'boulder' | 'stele' | 'rope';

/** The part of a puzzle that has moved. Everything that isn't in here is where it was in the beginning. */
export interface Board {
  /** Boulders, by where they started. */
  moved: Record<string, Cell>;
  /** Water that has a boulder in it. You can walk on that. */
  filled: string[];
  /** Stones that have gone under. They were only ever good for one step. */
  sunk: string[];
}
export const freshBoard = (): Board => ({ moved: {}, filled: [], sunk: [] });
export const isUntouched = ({ moved, filled, sunk }: Board): boolean => Object.keys(moved).length + filled.length + sunk.length === 0;

export interface Field {
  ground: (cell: Cell) => Ground;
  thing: (cell: Cell) => Thing | undefined;
  /** Is there nobody in the way? */
  isFree: (cell: Cell) => boolean;
  /** Could a boulder lie here? Not in front of a door. */
  isLevel: (cell: Cell) => boolean;
  /** For plates: does this one hold, if you come from there? */
  holds: (from: Cell, to: Cell) => boolean;
  /** The water is in too much of a hurry to carry anybody. */
  rapids: boolean;
  can: (wonder: WonderId) => boolean;
}

export type Step =
  /** `falls`: you get there, but there is nothing to stand on when you do. */
  | { kind: 'walk' | 'ride' | 'leap'; to: Cell; falls?: true }
  | { kind: 'push'; to: Cell; lands: Cell; splash: boolean }
  | { kind: 'cut'; at: Cell }
  /** `needs`: this is what would help. `stuck`: nothing would. */
  | { kind: 'blocked'; needs?: WonderId; why?: Thing | 'water' | 'rapids' | 'stuck' | 'fake' | 'plate' };

const SOLID: readonly Ground[] = ['land', 'stone', 'sinking', 'fake', 'plate'];

export function stepOf(field: Field, from: Cell, direction: Direction): Step {
  const { ground, thing, isFree, isLevel, holds, rapids, can } = field;
  const to = neighbour(from, direction);
  const beyond = neighbour(to, direction);
  // On somebody's back you can only get off again. Everything else needs two feet on the ground.
  const afloat = ground(from) === 'water';
  if (!isFree(to)) return { kind: 'blocked' };
  switch (thing(to)) {
    case 'stele':
    case 'rope': return { kind: 'blocked', why: thing(to)! };
    case 'thorns': return can('knot') ? { kind: 'cut', at: to } : { kind: 'blocked', needs: 'knot', why: 'thorns' };
    case 'boulder': {
      if (!can('boulder')) return { kind: 'blocked', needs: 'boulder', why: 'boulder' };
      const under = ground(beyond);
      const fits = (under === 'land' || under === 'water') && !thing(beyond) && isFree(beyond) && isLevel(beyond);
      return fits && !afloat ? { kind: 'push', to, lands: beyond, splash: under === 'water' } : { kind: 'blocked', why: 'stuck' };
    }
  }
  const stands = (cell: Cell) => SOLID.includes(ground(cell)) && !thing(cell) && isFree(cell);
  /** You find out by standing on it, unless somebody with you has their doubts. */
  const arrive = (kind: 'walk' | 'leap', cell: Cell): Step => {
    const under = ground(cell);
    if (under !== 'fake' && (under !== 'plate' || holds(from, cell))) return { kind, to: cell };
    return can('doubt') ? { kind: 'blocked', why: under } : { kind, to: cell, falls: true };
  };
  if (stands(to)) return arrive('walk', to);
  if (ground(to) !== 'water') return { kind: 'blocked' };
  const gap = !afloat && stands(beyond);
  if (gap && can('leap')) return arrive('leap', beyond);
  if (!rapids && can('ferry')) return { kind: 'ride', to };
  return { kind: 'blocked', needs: gap ? 'leap' : rapids ? undefined : 'ferry', why: rapids && !gap ? 'rapids' : 'water' };
}

const key = ({ x, y }: Cell): string => `${x},${y}`;

/** What a step leaves behind. `home` says which boulder it was: the one that started there. */
export function after(board: Board, field: Field, from: Cell, step: Step, home?: string): Board {
  if (step.kind === 'blocked' || step.kind === 'cut') return board;
  const sunk = field.ground(from) === 'sinking' ? [...board.sunk, key(from)] : board.sunk;
  if (step.kind !== 'push') return sunk === board.sunk ? board : { ...board, sunk };
  return {
    sunk,
    filled: step.splash ? [...board.filled, key(step.lands)] : board.filled,
    moved: { ...board.moved, [home!]: step.lands },
  };
}
