import { damage, effectiveness, gainXp, hitChance, movesOf, recruitChance, rollLuck, statsOf, xpReward } from './formulas.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Creature, Move, Want } from './types.ts';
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
export type Phase = 'choose' | 'mustSwitch' | 'won' | 'lost' | 'recruited' | 'fled';

export interface BattleState {
  phase: Phase;
  party: Creature[];
  active: number;
  wild: Creature;
  stamps: number;
  /** Whose next attack rolls badly. */
  jinxed: Record<Side, boolean>;
  /** Your equipped skills, already folded into numbers. Fixed for the whole battle. */
  modifiers: Modifiers;
}

export type BattleAction =
  | { type: 'move'; index: number; stamps?: number }
  | { type: 'offer'; offer: Want; stamps?: number }
  | { type: 'switch'; index: number }
  | { type: 'run' };

export type BattleEvent =
  | { type: 'attack'; side: Side; move: Move; stamps: number }
  | { type: 'miss'; side: Side }
  | { type: 'hit'; target: Side; hp: number; effectiveness: number }
  | { type: 'heal'; side: Side; hp: number }
  | { type: 'jinx'; target: Side }
  | { type: 'stamps'; amount: number }
  | { type: 'faint'; side: Side }
  | { type: 'switchIn'; index: number }
  | { type: 'offer'; offer: Want; accepted: boolean; fits: boolean }
  | { type: 'xp'; index: number; amount: number; levels: number; creature: Creature; learned: Move[] }
  | { type: 'fled' };

export function startBattle(party: readonly Creature[], wild: Creature, modifiers: Modifiers = NO_MODIFIERS): BattleState {
  const active = party.findIndex((c) => c.hp > 0);
  if (active < 0) throw new Error('A battle needs at least one creature on its feet');
  return {
    phase: 'choose',
    party: structuredClone([...party]),
    active,
    wild: structuredClone(wild),
    stamps: Math.min(MAX_STAMPS, modifiers.startingStamps),
    jinxed: { ally: false, wild: false },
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
    // Paying stamps to get stamps would be a trap, so it is not offered.
    return !!move && !(stamps > 0 && move.effect?.kind === 'stamps');
  }
  // One of each species. It also means the party can never fill up with the wrong ones and block the quest.
  return !state.party.some((c) => c.species === state.wild.species);
}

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
      events.push({ type: 'switchIn', index: action.index });
      if (costsTurn) wildTurn(state, events, rng);
      break;
    }

    case 'offer': {
      const accepted = rng() < recruitChance(state.wild, action.offer, stamps, state.modifiers);
      events.push({ type: 'offer', offer: action.offer, accepted, fits: action.offer === state.wild.want });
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
      const allyFirst = mine === theirs ? rng() < 0.5 : mine > theirs;
      if (allyFirst) {
        act(state, 'ally', move, stamps, events, rng);
        if (state.phase === 'choose') wildTurn(state, events, rng);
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
  act(state, 'wild', pick(attacks, rng), 0, events, rng);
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
  defender.hp = Math.max(0, defender.hp - damage(attacker, defender, move, rollLuck(edge, rng), stamps));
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
    state.phase = 'won';
    grantXp(state, events);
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
