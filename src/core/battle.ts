import { damage, effectiveness, gainXp, hitChance, LUCKY, luckyChance, nailsFor, recruitChance, rollLuck, statsOf, SWAYED, typicalDamage, xpReward } from './formulas.ts';
import { moveOf, movesOf } from './moves.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import { SPECIES } from '../data/creatures.ts';
import { FINDS, ITEM_EFFECTS } from '../data/items.ts';
import type { Creature, ElementId, ItemId, Move, Stats, TrainedStat, VowKind, Want } from './types.ts';
import { pick, pickWeighted, type Rng } from './rng.ts';

/*
 * A battle is a reducer: step(state, action) -> { state, events }.
 * The rules resolve a whole turn instantly. The scene then replays `events` as animations.
 * So the rules know nothing about time or pixels, and can be simulated thousands of times.
 */

/** Glory: gain one per turn, save it up, then spend several on a single action. */
export const MAX_GLORY = 5;
export const MAX_SPEND = 3;

export type Side = 'ally' | 'wild';
/**
 * How the other side fights.
 * calm: just attacks. saving: collects glory like you do, in plain sight, and then uses three at once.
 * pact: somebody else's creatures, one after the other. They do as they are told: always the same move, never a boost.
 * rival: here because they want to be. One after the other too, but they look for the move that hurts, and save up glory for it.
 */
export type FoeStyle = 'calm' | 'saving' | 'pact' | 'rival';
/** Agreed on beforehand: somebody has brought a team, and nobody is looking for a new one. */
export const isDuel = ({ foe }: Pick<BattleState, 'foe'>): boolean => foe === 'pact' || foe === 'rival';
/** How often a rival finds the best move. Always would be a calculator, and you could plan around it. */
const RIVAL_WITS = 0.7;
/**
 * It arrives with one glory, so the big hit comes on its third turn. Starting from zero it came on the fourth, and by then
 * most fights were over: nobody ever saw the mechanic. See docs/lessons/03.
 */
const FOE_HEAD_START = 1;
/** What is left of a hit after bracing for it. Low enough that the right moment pays, and every other moment doesn't. */
export const BRACED = 0.2;
export type Phase = 'choose' | 'mustSwitch' | 'won' | 'lost' | 'recruited' | 'fled';

export interface BattleState {
  phase: Phase;
  party: Creature[];
  active: number;
  wild: Creature;
  foe: FoeStyle;
  /** Who steps forward when `wild` is out. Only in a duel does anybody wait their turn. */
  reserve: Creature[];
  glory: number;
  foeGlory: number;
  /** Whose next attack rolls badly. */
  jinxed: Record<Side, boolean>;
  /** Who has dug in for the next hit. */
  braced: Record<Side, boolean>;
  /** Who has shown where it hurts: the next hit on them is a lucky one. */
  marked: Record<Side, boolean>;
  /** The next vow goes down better. */
  swayed: boolean;
  vows: Record<VowKind, number>;
  items: Record<ItemId, number>;
  /** Won in this battle so far. */
  nails: number;
  /** Your skills, already folded into numbers. Fixed for the whole battle. */
  modifiers: Modifiers;
}

export type BattleSetup = Pick<BattleState, 'vows' | 'items' | 'modifiers' | 'foe' | 'reserve'>;

export type BattleAction =
  | { type: 'move'; index: number; glory?: number }
  | { type: 'offer'; offer: Want; vow?: VowKind; glory?: number }
  /** `index` is who it is for. Only the salts need to know. */
  | { type: 'item'; item: ItemId; index?: number }
  | { type: 'switch'; index: number }
  | { type: 'run' };

export type BattleEvent =
  | { type: 'attack'; side: Side; move: Move; glory: number }
  | { type: 'miss'; side: Side }
  | { type: 'hit'; target: Side; hp: number; effectiveness: number; lucky: boolean }
  /** `drained`: it came out of the other one, with a move of this element. */
  | { type: 'heal'; side: Side; hp: number; drained?: ElementId }
  | { type: 'jinx'; target: Side }
  | { type: 'brace'; side: Side }
  | { type: 'mark'; target: Side }
  | { type: 'sway' }
  | { type: 'glory'; amount: number }
  /** The other side's glory, after its turn. */
  | { type: 'foeGlory'; held: number }
  /** Should have fallen, and didn't. */
  | { type: 'grit' }
  | { type: 'faint'; side: Side }
  | { type: 'item'; item: ItemId }
  | { type: 'revive'; index: number }
  | { type: 'switchIn'; index: number }
  | { type: 'nextFoe'; creature: Creature }
  /** `beats` is how far it got, 0 to 3, before deciding. A near miss really was near. */
  | { type: 'offer'; offer: Want; vow: VowKind; accepted: boolean; fits: boolean; beats: number; saved: boolean }
  | { type: 'found'; vow: VowKind }
  | { type: 'foundItem'; item: ItemId }
  | { type: 'nails'; amount: number }
  /** `before` is what its stats were, so the screen can show what the new level did. */
  | { type: 'xp'; index: number; amount: number; levels: number; before: Stats; leaps: TrainedStat[]; creature: Creature; learned: Move[] }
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
    foeGlory: setup.foe === 'saving' || setup.foe === 'rival' ? FOE_HEAD_START : 0,
    glory: Math.min(MAX_GLORY, modifiers.startingGlory),
    jinxed: { ally: false, wild: false },
    braced: { ally: false, wild: false },
    marked: { ally: false, wild: false },
    swayed: false,
    vows: { plain: 5, solemn: 0, gold: 0, ...setup.vows },
    items: { tea: 0, salts: 0, biscuit: 0, trumpet: 0, ...setup.items },
    nails: 0,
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
  if (action.type === 'item') return state.items[action.item] > 0 && isUseful(state, action.item, action.index);

  const glory = action.glory ?? 0;
  if (!Number.isInteger(glory) || glory < 0 || glory > Math.min(MAX_SPEND, state.glory)) return false;
  if (action.type === 'move') {
    const move = movesOf(activeOf(state))[action.index];
    return !!move && (glory === 0 || takesGlory(move));
  }
  return !isDuel(state) && state.vows[action.vow ?? 'plain'] > 0;
}

/** Nobody drinks tea when they are fine. A button that would waste something is greyed out instead. */
function isUseful(state: BattleState, item: ItemId, index?: number): boolean {
  const me = activeOf(state);
  switch (ITEM_EFFECTS[item].kind) {
    case 'heal': return me.hp < statsOf(me).hp;
    case 'revive': return index === undefined ? state.party.some((c) => c.hp <= 0) : (state.party[index]?.hp ?? 1) <= 0;
    case 'sway': return !state.swayed && !isDuel(state);
    case 'glory': return state.glory < MAX_GLORY;
  }
}

/** What the button promises: an average roll, and how often it hits. Nobody should have to do this sum in their head. */
export function forecast(state: BattleState, move: Move, glory: number): { damage: number; chance: number } {
  const me = activeOf(state);
  const full = typicalDamage(me, state.wild, move, glory) * state.modifiers.dealt * (state.marked.wild ? LUCKY : 1);
  return { damage: Math.round(full), chance: hitChance(me, state.wild, move, glory) };
}

export const isQuicker = (state: BattleState): boolean => statsOf(state.wild).speed > statsOf(activeOf(state)).speed;

/** Glory would do nothing for these. Offering that would be a trap. */
const takesGlory = (move: Move): boolean => !['glory', 'brace', 'sway'].includes(move.effect?.kind ?? '');
const goesFirst = (move: Move): boolean => move.effect?.kind === 'first' || move.effect?.kind === 'brace';

export function step(
  previous: BattleState,
  action: BattleAction,
  rng: Rng,
): { state: BattleState; events: BattleEvent[] } {
  if (!canDo(previous, action)) throw new Error(`Illegal ${action.type} during ${previous.phase}`);
  const state = structuredClone(previous);
  const events: BattleEvent[] = [];
  const glory = (action.type === 'move' || action.type === 'offer' ? action.glory : 0) ?? 0;
  const costsTurn = !(action.type === 'switch' && state.phase === 'mustSwitch');
  state.glory -= glory;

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
      state.marked.ally = false;
      events.push({ type: 'switchIn', index: action.index });
      if (costsTurn) wildTurn(state, events, rng);
      break;
    }

    case 'offer': {
      const vow = action.vow ?? 'plain';
      const chance = Math.min(0.95, recruitChance(activeOf(state), state.wild, action.offer, glory, state.modifiers, vow) * (state.swayed ? SWAYED : 1));
      state.swayed = false;
      const roll = rng();
      const accepted = roll < chance;
      const beats = accepted ? 3 : 2 - Math.min(2, Math.floor(((roll - chance) / (1 - chance)) * 3));
      const saved = !accepted && happens(state.modifiers.vowSaved, rng);
      if (!saved) state.vows[vow] -= 1;
      events.push({ type: 'offer', offer: action.offer, vow, accepted, fits: action.offer === state.wild.want, beats, saved });
      if (accepted) {
        state.phase = 'recruited';
        grantXp(state, events, rng);
        state.nails += nailsFor(state.wild);
        events.push({ type: 'nails', amount: state.nails });
        catchBreath(state);
        state.party.push({ ...state.wild });
      } else {
        wildTurn(state, events, rng);
      }
      break;
    }

    case 'item': {
      state.items[action.item] -= 1;
      events.push({ type: 'item', item: action.item });
      useItem(state, action.item, action.index, events);
      wildTurn(state, events, rng);
      break;
    }

    case 'move': {
      const move = movesOf(activeOf(state))[action.index]!;
      const mine = statsOf(activeOf(state)).speed;
      const theirs = statsOf(state.wild).speed;
      const allyFirst = goesFirst(move) || (mine === theirs ? rng() < 0.5 : mine > theirs);
      const { wild } = state;
      if (allyFirst) {
        act(state, 'ally', move, glory, events, rng);
        // Whoever steps forward next needs a moment, so it doesn't get this turn.
        if (state.phase === 'choose' && state.wild === wild) wildTurn(state, events, rng);
      } else {
        wildTurn(state, events, rng);
        if (state.phase === 'choose') act(state, 'ally', move, glory, events, rng);
      }
      break;
    }
  }
  if (costsTurn && glory === 0 && !isOver(state)) state.glory = Math.min(MAX_GLORY, state.glory + 1);
  return { state, events };
}

/** A chance of zero never rolls, so a game without skills uses exactly the same dice as before there were any. */
const happens = (chance: number, rng: Rng): boolean => chance > 0 && rng() < chance;

function useItem(state: BattleState, item: ItemId, index: number | undefined, events: BattleEvent[]): void {
  const effect = ITEM_EFFECTS[item];
  const max = (c: Creature) => statsOf(c).hp;
  switch (effect.kind) {
    case 'heal': {
      const me = activeOf(state);
      me.hp = Math.min(max(me), me.hp + Math.round(max(me) * effect.ratio));
      events.push({ type: 'heal', side: 'ally', hp: me.hp });
      return;
    }
    case 'revive': {
      const who = index ?? state.party.findIndex((c) => c.hp <= 0);
      const creature = state.party[who]!;
      creature.hp = Math.round(max(creature) * effect.ratio);
      events.push({ type: 'revive', index: who });
      return;
    }
    case 'sway':
      state.swayed = true;
      events.push({ type: 'sway' });
      return;
    case 'glory':
      state.glory = Math.min(MAX_GLORY, state.glory + effect.amount);
      events.push({ type: 'glory', amount: effect.amount });
  }
}

/** What would hurt you most, on average. The same sum your own buttons show. */
function sharpest(state: BattleState, moves: readonly Move[]): Move {
  const worth = (move: Move) => typicalDamage(state.wild, activeOf(state), move) * hitChance(state.wild, activeOf(state), move, 0);
  return moves.reduce((best, move) => (worth(move) > worth(best) ? move : best));
}

function wildTurn(state: BattleState, events: BattleEvent[], rng: Rng): void {
  // Wild creatures only attack. A wild healer would make fights longer without making them more interesting.
  const attacks = movesOf(state.wild).filter((move) => move.power > 0);
  const spots = state.foe === 'rival' && rng() < RIVAL_WITS;
  const move = state.foe === 'pact' ? attacks[0]! : spots ? sharpest(state, attacks) : pick(attacks, rng);
  if (state.foe === 'calm' || state.foe === 'pact') return act(state, 'wild', move, 0, events, rng);

  const spend = state.foeGlory >= MAX_SPEND ? MAX_SPEND : 0;
  state.foeGlory += spend > 0 ? -spend : 1;
  act(state, 'wild', move, spend, events, rng);
  events.push({ type: 'foeGlory', held: state.foeGlory });
}

function act(state: BattleState, side: Side, move: Move, glory: number, events: BattleEvent[], rng: Rng): void {
  const ally = activeOf(state);
  const [attacker, defender] = side === 'ally' ? [ally, state.wild] : [state.wild, ally];
  const target: Side = side === 'ally' ? 'wild' : 'ally';

  events.push({ type: 'attack', side, move, glory });

  if (move.effect?.kind === 'heal') {
    const max = statsOf(attacker).hp;
    attacker.hp = Math.min(max, attacker.hp + Math.round(max * move.effect.ratio * (1 + 0.5 * glory)));
    events.push({ type: 'heal', side, hp: attacker.hp });
    return;
  }
  if (move.effect?.kind === 'brace') {
    state.braced[side] = true;
    events.push({ type: 'brace', side });
    return;
  }
  if (move.effect?.kind === 'sway') {
    state.swayed = true;
    events.push({ type: 'sway' });
    return;
  }
  if (move.effect?.kind === 'glory') {
    state.glory = Math.min(MAX_GLORY, state.glory + move.effect.amount);
    events.push({ type: 'glory', amount: move.effect.amount });
    return;
  }

  const edge =
    (side === 'ally' ? extraDice(state.modifiers.extraDice, rng) : 0) + (move.effect?.kind === 'lucky' ? 1 : 0) - (state.jinxed[side] ? 1 : 0);
  state.jinxed[side] = false;
  // What can't miss can't be dodged either, whatever you have on your feet.
  const dodge = side === 'wild' && move.accuracy < 1 ? state.modifiers.dodge : 0;
  if (rng() >= hitChance(attacker, defender, move, glory) - dodge) {
    events.push({ type: 'miss', side });
    return;
  }
  const { dealt, taken, luckyBonus, foeLuck } = state.modifiers;
  const full = damage(attacker, defender, move, rollLuck(edge, rng), glory) * (side === 'ally' ? dealt : taken);
  const chance = luckyChance(attacker, defender);
  const lucky = state.marked[target] || rng() < (side === 'ally' ? chance + luckyBonus : chance * foeLuck);
  state.marked[target] = false;
  const landed = Math.max(1, Math.round(lucky ? full * LUCKY : full));
  const before = defender.hp;
  defender.hp = Math.max(0, before - (state.braced[target] ? Math.ceil(landed * BRACED) : landed));
  const holdsOn = target === 'ally' && defender.hp === 0 && before > 1 && happens(state.modifiers.grit, rng);
  if (holdsOn) defender.hp = 1;
  state.braced[target] = false;
  events.push({
    type: 'hit',
    target,
    hp: defender.hp,
    effectiveness: effectiveness(move.element, SPECIES[defender.species].element),
    lucky,
  });
  if (holdsOn) events.push({ type: 'grit' });
  if (move.effect?.kind === 'drain') {
    attacker.hp = Math.min(statsOf(attacker).hp, attacker.hp + Math.ceil((before - defender.hp) / 2));
    events.push({ type: 'heal', side, hp: attacker.hp, drained: move.element });
  }
  if (defender.hp > 0) {
    if (move.effect?.kind === 'jinx') {
      state.jinxed[target] = true;
      events.push({ type: 'jinx', target });
    }
    if (move.effect?.kind === 'mark') {
      state.marked[target] = true;
      events.push({ type: 'mark', target });
    }
    return;
  }

  events.push({ type: 'faint', side: target });
  if (target === 'wild') {
    grantXp(state, events, rng);
    state.nails += nailsFor(state.wild);
    const next = state.reserve.shift();
    if (next) {
      state.wild = next;
      state.jinxed.wild = false;
      state.marked.wild = false;
      events.push({ type: 'nextFoe', creature: { ...next } });
      return;
    }
    state.phase = 'won';
    events.push({ type: 'nails', amount: state.nails });
    catchBreath(state);
    if (isDuel(state)) return;
    // Winning pays for the next attempt at recruiting.
    const vow = rng() < 0.25 ? 'solemn' : 'plain';
    state.vows[vow] += 1;
    events.push({ type: 'found', vow });
    const wanted = FINDS.filter(({ item }) => state.items[item] < state.modifiers.bag);
    if (wanted.length === 0 || rng() >= state.modifiers.findRate) return;
    const { item } = pickWeighted(wanted, rng);
    state.items[item] += 1;
    events.push({ type: 'foundItem', item });
  } else {
    state.phase = state.party.some((c) => c.hp > 0) ? 'mustSwitch' : 'lost';
  }
}

/** 0.35 is no extra die most of the time, and one about every third time. 1 is always one. */
const extraDice = (amount: number, rng: Rng): number => Math.floor(amount) + +happens(amount % 1, rng);

function catchBreath(state: BattleState): void {
  const { rest } = state.modifiers;
  for (const c of state.party) if (c.hp > 0) c.hp = Math.min(statsOf(c).hp, c.hp + Math.round(statsOf(c).hp * rest));
}

/** Recruiting pays the same as winning, so the game never punishes you for making a friend. */
function grantXp(state: BattleState, events: BattleEvent[], rng: Rng): void {
  const full = Math.round(xpReward(state.wild) * state.modifiers.xpRate);
  state.party = state.party.map((member, index) => {
    if (member.hp <= 0) return member;
    const amount = index === state.active ? full : Math.floor(full * state.modifiers.benchShare);
    const { creature, levels, leaps, learned } = gainXp(member, amount, rng);
    events.push({ type: 'xp', index, amount, levels, before: statsOf(member), leaps, creature: { ...creature }, learned: learned.map((id) => moveOf(id, creature.species)) });
    return creature;
  });
}
