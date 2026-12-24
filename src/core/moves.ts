import { MOVES, SPECIES } from '../data/creatures.ts';
import type { Creature, Move, MoveId, SpeciesId, Way } from './types.ts';

/*
 * Learning and remembering are two things. Somebody learns a lot on the way to level 100, but in a fight only five moves come to mind.
 * Which five is up to you, and nothing is ever lost: whatever was learned once can be picked again later.
 */
export const MOVE_SLOTS = 5;

/** Which way a species prefers to hit. Some moves don't care, and go with this. */
const bestWay = (species: SpeciesId): Way => (SPECIES[species].stats.attack > SPECIES[species].stats.spirit ? 'body' : 'spirit');

export function moveOf(id: MoveId, species: SpeciesId): Move {
  const { by, ...rest } = MOVES[id];
  return { ...rest, by: by === 'best' ? bestWay(species) : by };
}

export const movesOf = ({ moves, species }: Pick<Creature, 'moves' | 'species'>): Move[] => moves.map((id) => moveOf(id, species));

/** Everything a creature has learned by this level, without the small versions of what it now does better. */
export function repertoire({ species, level }: Pick<Creature, 'species' | 'level'>): MoveId[] {
  const known: MoveId[] = [];
  for (const move of SPECIES[species].moves) {
    if (move.level > level) continue;
    const old = move.replaces ? known.indexOf(move.replaces) : -1;
    if (old >= 0) known[old] = move.id;
    else known.push(move.id);
  }
  return known;
}

/** What somebody has ready when you first meet them: their trade, their own trick, and whatever they learned last. */
export function firstMoves(species: SpeciesId, level: number): MoveId[] {
  const known = repertoire({ species, level });
  if (known.length <= MOVE_SLOTS) return known;
  const [trade, , trick, ...later] = known;
  const chosen = new Set([trade, trick, ...later.slice(2 - MOVE_SLOTS)]);
  return known.filter((id) => chosen.has(id));
}

/** Reaching a level. Bigger versions take the place of smaller ones, new things take a free place, and the rest has to wait for you. */
export function learnAt(creature: Creature): { creature: Creature; learned: MoveId[] } {
  const next = { ...creature, moves: [...creature.moves], offered: [...creature.offered] };
  const learned: MoveId[] = [];
  for (const { id, level, replaces } of SPECIES[creature.species].moves) {
    if (level !== creature.level || next.moves.includes(id)) continue;
    const old = replaces ? next.moves.indexOf(replaces) : -1;
    if (old >= 0) next.moves[old] = id;
    else if (next.moves.length < MOVE_SLOTS) next.moves.push(id);
    else {
      next.offered.push(id);
      continue;
    }
    learned.push(id);
  }
  return { creature: next, learned };
}

/** The same moves in a new body. The trade becomes the grown-up one. */
export function movesAfterGrowing({ moves, offered, species, level }: Creature, into: SpeciesId): Pick<Creature, 'moves' | 'offered'> {
  const known = repertoire({ species: into, level });
  const [small, big] = [SPECIES[species].moves[0]!.id, SPECIES[into].moves[0]!.id];
  const grown = (ids: readonly MoveId[]) => [...new Set(ids.map((id) => (id === small ? big : id)))].filter((id) => known.includes(id));
  return { moves: grown(moves), offered: grown(offered) };
}

const isAttack = (id: MoveId): boolean => MOVES[id].power > 0;

/** Can this move be put away? Not if it is the last one that hurts anybody. */
export const canForget = ({ moves }: Creature, id: MoveId): boolean => moves.some((other) => other !== id && isAttack(other));

/** Takes a move out, or puts one in. With `instead`, it takes the place of that one. */
export function remember(creature: Creature, id: MoveId, instead?: MoveId): Creature {
  const offered = creature.offered.filter((other) => other !== id);
  if (instead) return { ...creature, offered, moves: creature.moves.map((other) => (other === instead ? id : other)) };
  if (creature.moves.includes(id)) return canForget(creature, id) ? { ...creature, moves: creature.moves.filter((other) => other !== id) } : creature;
  return creature.moves.length < MOVE_SLOTS && repertoire(creature).includes(id) ? { ...creature, offered, moves: [...creature.moves, id] } : creature;
}

/** "No, thank you." It stays in the repertoire, for whenever you change your mind. */
export const decline = (creature: Creature, id: MoveId): Creature => ({ ...creature, offered: creature.offered.filter((other) => other !== id) });
