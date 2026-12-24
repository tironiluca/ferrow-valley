import { damage, effectiveness, gainXp, hitChance, movesOf, recruitChance, rollLuck, statsOf, xpReward } from './formulas.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import { SPECIES } from '../data/creatures.ts';
import { relativeOf } from './team.ts';
import type { Creature, LetterKind, Move, SpeciesId, Want } from './types.ts';
import { pick, type Rng } from './rng.ts';

/*
 * A battle is a reducer: step(state, action) -> { state, events }.
 * The rules resolve a whole turn instantly. The scene then replays `events` as animations.
 * So the rules know nothing about time or pixels, and can be simulated thousands of times.
 */

/** Stamps: gain one per turn, save them up, then spend several on a single action. */
export const MAX_STAMPS = 5;
export const MAX_SPEND = 3;

export type Side = 'ally' | 'wild';
/**
 * How the other side fights.
 * calm: just attacks. saving: collects stamps like you do, in plain sight, and then uses three at once.
 * contract: somebody else's creatures, one after the other. They do as they are told: always the same move, never a boost.
 */
export type FoeStyle = 'calm' | 'saving' | 'contract';
/**
 * It arrives with one stamp, so the big hit comes on its third turn. Starting from zero it came on the fourth, and by then
 * most fights were over: nobody ever saw the mechanic. See docs/lessons/03.
 */
const FOE_HEAD_START = 1;
/** What is left of a hit after bracing for it. Low enough that the right moment pays, and every other moment doesn't. */
export const BRACED = 0.25;
export type Phase = 'choose' | 'mustSwitch' | 'won' | 'lost' | 'recruited' | 'fled';

export interface BattleState {
  phase: Phase;
  party: Creature[];
  active: number;
  wild: Creature;
  foe: FoeStyle;
  /** Who steps forward when `wild` is out. Only contracted creatures come in a line. */
  reserve: Creature[];
  stamps: number;
  foeStamps: number;
  /** Whose next attack rolls badly. */
  jinxed: Record<Side, boolean>;
  /** Who has dug in for the next hit. */
  braced: Record<Side, boolean>;
  letters: Record<LetterKind, number>;
  /** Species you already work with, in the party or not. One of each family is enough. */
  known: readonly SpeciesId[];
  /** Your equipped skills, already folded into numbers. Fixed for the whole battle. */
  modifiers: Modifiers;
}

export type BattleSetup = Pick<BattleState, 'letters' | 'known' | 'modifiers' | 'foe' | 'reserve'>;

export type BattleAction =
  | { type: 'move'; index: number; stamps?: number }
  | { type: 'offer'; offer: Want; letter?: LetterKind; stamps?: number }
  | { type: 'switch'; index: number }
  | { type: 'run' };

export type BattleEvent =
  | { type: 'attack'; side: Side; move: Move; stamps: number }
  | { type: 'miss'; side: Side }
  | { type: 'hit'; target: Side; hp: number; effectiveness: number }
  | { type: 'heal'; side: Side; hp: number }
  | { type: 'jinx'; target: Side }
  | { type: 'brace'; side: Side }
  | { type: 'stamps'; amount: number }
  /** The other side's stamps, after its turn. */
  | { type: 'foeStamps'; held: number }
  | { type: 'faint'; side: Side }
  | { type: 'switchIn'; index: number }
  | { type: 'nextFoe'; creature: Creature }
  /** `beats` is how far it got, 0 to 3, before deciding. A near miss really was near. */
  | { type: 'offer'; offer: Want; letter: LetterKind; accepted: boolean; fits: boolean; beats: number }
  | { type: 'found'; letter: LetterKind }
  | { type: 'xp'; index: number; amount: number; levels: number; creature: Creature; learned: Move[] }
  | { type: 'fled' };

export function startBattle(party: readonly Creature[], wild: Creature, setup: Partial<BattleSetup> = {}): BattleState {
  const modifiers = setup.modifiers ?? NO_MODIFIERS;
  const active = party.findIndex((c) => c.hp > 0);
  if (active < 0) throw new Error('A battle needs at least one creature on its feet');
  return {
    phase: 'choose',
    party: structuredClone([...party]),
    active,
    wild: structuredClone(wild),
    foe: setup.foe ?? 'calm',
    reserve: structuredClone(setup.reserve ?? []),
    foeStamps: setup.foe === 'saving' ? FOE_HEAD_START : 0,
    stamps: Math.min(MAX_STAMPS, modifiers.startingStamps),
    jinxed: { ally: false, wild: false },
    braced: { ally: false, wild: false },
    letters: { plain: 5, express: 0, gold: 0, ...setup.letters },
    known: [...new Set([...(setup.known ?? []), ...party.map((c) => c.species)])],
    modifiers: { ...modifiers },
  };
}

export function isOver(state: BattleState): boolean {
  return state.phase !== 'choose' && state.phase !== 'mustSwitch';
}

export function activeOf(state: BattleState): Creature {
  const creature = state.party[state.active];
  if (!creature) throw new Error(`No party member at ${state.active}`);
  return creature;
}

/** The single place that says what is legal. The UI greys out buttons with it, and step() enforces it. */
export function canDo(state: BattleState, action: BattleAction): boolean {
  if (isOver(state)) return false;
  if (action.type === 'switch') {
    const target = state.party[action.index];
    return !!target && target.hp > 0 && action.index !== state.active;
  }
  if (state.phase === 'mustSwitch') return false;
  if (action.type === 'run') return true;

  const stamps = action.stamps ?? 0;
  if (!Number.isInteger(stamps) || stamps < 0 || stamps > Math.min(MAX_SPEND, state.stamps)) return false;
  if (action.type === 'move') {
    const move = movesOf(activeOf(state))[action.index];
    return !!move && (stamps === 0 || takesStamps(move));
  }
  return state.foe !== 'contract' && !relativeOf(state.wild.species, state.known) && state.letters[action.letter ?? 'plain'] > 0;
}

/** Stamps would do nothing for these two. Offering that would be a trap. */
const takesStamps = (move: Move): boolean => move.effect?.kind !== 'stamps' && move.effect?.kind !== 'brace';
const goesFirst = (move: Move): boolean => move.effect?.kind === 'first' || move.effect?.kind === 'brace';

export function step(
  previous: BattleState,
  action: BattleAction,
  rng: Rng,
): { state: BattleState; events: BattleEvent[] } {
  if (!canDo(previous, action)) throw new Error(`Illegal ${action.type} during ${previous.phase}`);
  const state = structuredClone(previous);
  const events: BattleEvent[] = [];
  const stamps = (action.type === 'move' || action.type === 'offer' ? action.stamps : 0) ?? 0;
  const costsTurn = !(action.type === 'switch' && state.phase === 'mustSwitch');
  state.stamps -= stamps;

  switch (action.type) {
    case 'run':
      state.phase = 'fled';
      events.push({ type: 'fled' });
      break;

    case 'switch': {
      // Replacing a fainted creature is free. Switching by choice costs your turn.
      state.active = action.index;
      state.phase = 'choose';
      state.jinxed.ally = false;
      state.braced.ally = false;
      events.push({ type: 'switchIn', index: action.index });
      if (costsTurn) wildTurn(state, events, rng);
      break;
    }

    case 'offer': {
      const letter = action.letter ?? 'plain';
      state.letters[letter] -= 1;
      const chance = recruitChance(state.wild, action.offer, stamps, state.modifiers, letter);
      const roll = rng();
      const accepted = roll < chance;
      const beats = accepted ? 3 : 2 - Math.min(2, Math.floor(((roll - chance) / (1 - chance)) * 3));
      events.push({ type: 'offer', offer: action.offer, letter, accepted, fits: action.offer === state.wild.want, beats });
      if (accepted) {
        state.phase = 'recruited';
        grantXp(state, events);
        state.party.push({ ...state.wild });
      } else {
        wildTurn(state, events, rng);
      }
      break;
    }

    case 'move': {
      const move = movesOf(activeOf(state))[action.index]!;
      const mine = statsOf(activeOf(state)).speed;
      const theirs = statsOf(state.wild).speed;
      const allyFirst = goesFirst(move) || (mine === theirs ? rng() < 0.5 : mine > theirs);
      const { wild } = state;
      if (allyFirst) {
        act(state, 'ally', move, stamps, events, rng);
        // Whoever steps forward next needs a moment, so it doesn't get this turn.
        if (state.phase === 'choose' && state.wild === wild) wildTurn(state, events, rng);
      } else {
        wildTurn(state, events, rng);
        if (state.phase === 'choose') act(state, 'ally', move, stamps, events, rng);
      }
      break;
    }
  }
  if (costsTurn && stamps === 0 && !isOver(state)) state.stamps = Math.min(MAX_STAMPS, state.stamps + 1);
  return { state, events };
}

function wildTurn(state: BattleState, events: BattleEvent[], rng: Rng): void {
  // Wild creatures only attack. A wild healer would make fights longer without making them more interesting.
  const attacks = movesOf(state.wild).filter((move) => move.power > 0);
  const move = state.foe === 'contract' ? attacks[0]! : pick(attacks, rng);
  if (state.foe !== 'saving') return act(state, 'wild', move, 0, events, rng);

  const spend = state.foeStamps >= MAX_SPEND ? MAX_SPEND : 0;
  state.foeStamps += spend > 0 ? -spend : 1;
  act(state, 'wild', move, spend, events, rng);
  events.push({ type: 'foeStamps', held: state.foeStamps });
}

function act(state: BattleState, side: Side, move: Move, stamps: number, events: BattleEvent[], rng: Rng): void {
  const ally = activeOf(state);
  const [attacker, defender] = side === 'ally' ? [ally, state.wild] : [state.wild, ally];
  const target: Side = side === 'ally' ? 'wild' : 'ally';

  events.push({ type: 'attack', side, move, stamps });

  if (move.effect?.kind === 'heal') {
    const max = statsOf(attacker).hp;
    attacker.hp = Math.min(max, attacker.hp + Math.round(max * move.effect.ratio * (1 + 0.5 * stamps)));
    events.push({ type: 'heal', side, hp: attacker.hp });
    return;
  }
  if (move.effect?.kind === 'brace') {
    state.braced[side] = true;
    events.push({ type: 'brace', side });
    return;
  }
  if (move.effect?.kind === 'stamps') {
    state.stamps = Math.min(MAX_STAMPS, state.stamps + move.effect.amount);
    events.push({ type: 'stamps', amount: move.effect.amount });
    return;
  }

  const edge =
    (side === 'ally' ? state.modifiers.extraDice : 0) + (move.effect?.kind === 'lucky' ? 1 : 0) - (state.jinxed[side] ? 1 : 0);
  state.jinxed[side] = false;
  if (rng() >= hitChance(move, stamps)) {
    events.push({ type: 'miss', side });
    return;
  }
  const full = damage(attacker, defender, move, rollLuck(edge, rng), stamps);
  defender.hp = Math.max(0, defender.hp - (state.braced[target] ? Math.ceil(full * BRACED) : full));
  state.braced[target] = false;
  events.push({
    type: 'hit',
    target,
    hp: defender.hp,
    effectiveness: effectiveness(move.element, SPECIES[defender.species].element),
  });
  if (defender.hp > 0) {
    if (move.effect?.kind === 'jinx') {
      state.jinxed[target] = true;
      events.push({ type: 'jinx', target });
    }
    return;
  }

  events.push({ type: 'faint', side: target });
  if (target === 'wild') {
    grantXp(state, events);
    const next = state.reserve.shift();
    if (next) {
      state.wild = next;
      state.jinxed.wild = false;
      events.push({ type: 'nextFoe', creature: { ...next } });
      return;
    }
    state.phase = 'won';
    if (state.foe === 'contract') return;
    // Winning pays for the next attempt at recruiting.
    const letter = rng() < 0.25 ? 'express' : 'plain';
    state.letters[letter] += 1;
    events.push({ type: 'found', letter });
  } else {
    state.phase = state.party.some((c) => c.hp > 0) ? 'mustSwitch' : 'lost';
  }
}

/** Recruiting pays the same as winning, so the game never punishes you for making a friend. */
function grantXp(state: BattleState, events: BattleEvent[]): void {
  const full = Math.round(xpReward(state.wild) * state.modifiers.xpRate);
  state.party = state.party.map((member, index) => {
    if (member.hp <= 0) return member;
    const amount = index === state.active ? full : Math.floor(full / 2);
    const { creature, levels } = gainXp(member, amount);
    const known = movesOf(member);
    const learned = movesOf(creature).filter((move) => !known.includes(move));
    events.push({ type: 'xp', index, amount, levels, creature: { ...creature }, learned });
    return creature;
  });
}
