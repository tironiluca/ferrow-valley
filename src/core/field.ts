import type { WonderId } from '../data/wonders.ts';
import { neighbour, type Cell, type Direction } from './world.ts';

/*
 * What happens when you walk against something. Pure rules on purpose: the scene plays them, and the tests use the same function to
 * solve every puzzle in the game from both ends. If a program can't get stuck, neither can you.
 */

/**
 * What you would be standing on. `fake` looks exactly like `stone`. That is all that is wrong with it. A `plate` holds, if you come to it
 * from the right number. On `ice` you don't stop. A `race` is water in a hurry: nobody jumps it, and nobody swims it. `low` is where a raft
 * lies when there is no water to lift it. A `pit` is something you would never step into, because you look where you are going.
 */
export type Ground = 'land' | 'water' | 'stone' | 'sinking' | 'fake' | 'plate' | 'ice' | 'race' | 'low' | 'pit' | 'none';
/** What is standing there already. */
export type Thing = 'thorns' | 'boulder' | 'stele' | 'rope' | 'glass' | 'lever' | 'wall';

/** The part of a puzzle that has moved. Everything that isn't in here is where it was in the beginning. */
export interface Board {
  /** Boulders, by where they started. */
  moved: Record<string, Cell>;
  /** Water that has a boulder in it. You can walk on that. */
  filled: string[];
  /** Stones that have gone under. They were only ever good for one step. */
  sunk: string[];
  /** Where your reflection is, once it has moved. */
  double?: Cell;
  /** Where the water is, once somebody has pulled a lever. */
  full?: number;
}
export const freshBoard = (): Board => ({ moved: {}, filled: [], sunk: [] });
export const isUntouched = ({ moved, filled, sunk, double, full }: Board): boolean => Object.keys(moved).length + filled.length + sunk.length === 0 && !double && full === undefined;

export interface Field {
  ground: (cell: Cell) => Ground;
  thing: (cell: Cell) => Thing | undefined;
  /** Is there nobody in the way? */
  isFree: (cell: Cell) => boolean;
  /** Could a boulder lie here? Not in front of a door. */
  isLevel: (cell: Cell) => boolean;
  /** Does this lead somewhere else? You don't slide through a door, that would be rude. */
  isDoor: (cell: Cell) => boolean;
  /** For plates: does this one hold, if you come from there? */
  holds: (from: Cell, to: Cell) => boolean;
  /** The water is in too much of a hurry to carry anybody. */
  rapids: boolean;
  /** Somebody who does everything that you do, the other way round. Doesn't look where it is going. */
  double?: { cell: Cell; turn: (direction: Direction) => Direction };
  /** Where a lever sends the water. Undefined if it is there already. */
  leads?: (lever: Cell) => number | undefined;
  can: (wonder: WonderId) => boolean;
}

export type Step =
  /** `falls`: you get there, but there is nothing to stand on when you do. */
  | { kind: 'walk' | 'ride' | 'leap'; to: Cell; falls?: true; double?: Shadow }
  /** Over the ice, until something stops you. */
  | { kind: 'slide'; to: Cell; falls?: true }
  | { kind: 'push'; to: Cell; lands: Cell; splash: boolean }
  /** On ice it is enough to lean on a boulder. It goes, and you stay. */
  | { kind: 'shove'; at: Cell; lands: Cell; splash: boolean }
  | { kind: 'pull'; at: Cell }
  | { kind: 'cut'; at: Cell }
  /** `needs`: this is what would help. `stuck`: nothing would. */
  | { kind: 'blocked'; needs?: WonderId; why?: Exclude<Thing, 'wall'> | 'water' | 'rapids' | 'stuck' | 'fake' | 'plate' | 'race' | 'low' | 'pit' };
/** What your reflection does in the meantime. */
export interface Shadow { to: Cell; falls: boolean }

const SOLID: readonly Ground[] = ['land', 'stone', 'sinking', 'fake', 'plate', 'ice'];

export function stepOf(field: Field, from: Cell, direction: Direction): Step {
  const { ground, thing, isFree, isLevel, isDoor, holds, rapids, can } = field;
  const to = neighbour(from, direction);
  const beyond = neighbour(to, direction);
  // On somebody's back you can only get off again. Everything else needs two feet on the ground.
  const afloat = ground(from) === 'water';
  if (!isFree(to)) return { kind: 'blocked' };
  const stands = (cell: Cell) => SOLID.includes(ground(cell)) && !thing(cell) && isFree(cell);
  /** From here on in the same direction, for as long as there is ice. Ends on the last piece of it, on solid ground, or in the water. */
  const glide = (start: Cell, isOpen: (cell: Cell) => boolean): Cell | undefined => {
    if (!isOpen(start)) return undefined;
    let at = start;
    while (ground(at) === 'ice') {
      const next = neighbour(at, direction);
      if (!isOpen(next) || !(SOLID.includes(ground(next)) || ground(next) === 'water')) break;
      at = next;
    }
    return at;
  };
  switch (thing(to)) {
    case 'stele':
    case 'glass':
    case 'rope': return { kind: 'blocked', why: thing(to) as 'stele' };
    case 'wall': return { kind: 'blocked' };
    case 'lever': return field.leads?.(to) === undefined ? { kind: 'blocked', why: 'lever' } : { kind: 'pull', at: to };
    case 'thorns': return can('knot') ? { kind: 'cut', at: to } : { kind: 'blocked', needs: 'knot', why: 'thorns' };
    case 'boulder': {
      const under = ground(beyond);
      // On ice you don't have to ask Sisyphus. A finger will do.
      if (under === 'ice') {
        const lands = glide(beyond, (cell) => !thing(cell) && isFree(cell) && isLevel(cell));
        return lands && !afloat ? { kind: 'shove', at: to, lands, splash: ground(lands) === 'water' } : { kind: 'blocked', why: 'stuck' };
      }
      if (!can('boulder')) return { kind: 'blocked', needs: 'boulder', why: 'boulder' };
      const fits = (under === 'land' || under === 'water') && !thing(beyond) && isFree(beyond) && isLevel(beyond);
      return fits && !afloat ? { kind: 'push', to, lands: beyond, splash: under === 'water' } : { kind: 'blocked', why: 'stuck' };
    }
  }
  /** You find out by standing on it, unless somebody with you has their doubts. */
  const arrive = (kind: 'walk' | 'leap', cell: Cell): Step => {
    const under = ground(cell);
    if (under !== 'fake' && (under !== 'plate' || holds(from, cell))) return { kind, to: cell };
    return can('doubt') ? { kind: 'blocked', why: under } : { kind, to: cell, falls: true };
  };
  if (stands(to) && ground(to) === 'ice') {
    const end = glide(to, (cell) => !thing(cell) && isFree(cell) && !isDoor(cell))!;
    return { kind: 'slide', to: end, ...(ground(end) === 'water' && { falls: true }) };
  }
  if (stands(to)) return { ...arrive('walk', to), ...(field.double && { double: shadowOf(field, direction) }) } as Step;
  if (['race', 'low', 'pit'].includes(ground(to))) return { kind: 'blocked', why: ground(to) as 'race' };
  if (ground(to) !== 'water') return { kind: 'blocked' };
  const gap = !afloat && stands(beyond);
  if (gap && can('leap')) return arrive('leap', beyond);
  if (!rapids && can('ferry')) return { kind: 'ride', to };
  return { kind: 'blocked', needs: gap ? 'leap' : rapids ? undefined : 'ferry', why: rapids && !gap ? 'rapids' : 'water' };
}

/** It only moves when you do. If there is a wall on its side, it walks against it, very elegantly, and stays where it is. */
function shadowOf({ double, ground, thing, isFree }: Field, direction: Direction): Shadow {
  const { cell, turn } = double!;
  const to = neighbour(cell, turn(direction));
  if (ground(to) === 'pit') return { to, falls: true };
  return { to: SOLID.includes(ground(to)) && !thing(to) && isFree(to) ? to : cell, falls: false };
}

const key = ({ x, y }: Cell): string => `${x},${y}`;

/** What a step leaves behind. `home` says which boulder it was: the one that started there. */
export function after(board: Board, field: Field, from: Cell, step: Step, home?: string): Board {
  if (step.kind === 'blocked' || step.kind === 'cut') return board;
  if (step.kind === 'pull') return { ...board, full: field.leads?.(step.at) };
  if (step.kind === 'shove') return { ...board, moved: { ...board.moved, [home!]: step.lands }, filled: step.splash ? [...board.filled, key(step.lands)] : board.filled };
  if (step.kind === 'walk' && step.double) return { ...board, double: step.double.to };
  const sunk = field.ground(from) === 'sinking' ? [...board.sunk, key(from)] : board.sunk;
  if (step.kind !== 'push') return sunk === board.sunk ? board : { ...board, sunk };
  return {
    ...board,
    sunk,
    filled: step.splash ? [...board.filled, key(step.lands)] : board.filled,
    moved: { ...board.moved, [home!]: step.lands },
  };
}
