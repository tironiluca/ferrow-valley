import { battleXp, damage, effectiveness, gainXp, hitChance, LUCKY, luckyChance, nailsFor, recruitChance, rollLuck, statsOf, SWAYED, typicalDamage } from './formulas.ts';
import { moveOf, movesOf } from './moves.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import { SPECIES } from '../data/creatures.ts';
import { FINDS, inFight, isOncePerFoe, ITEM_EFFECTS, nothing } from '../data/items.ts';
import { WANTS, type Creature, type ElementId, type ItemId, type Move, type Stats, type TrainedStat, type VowKind, type Want } from './types.ts';
import { charges, comesLast, elementNow, feelsIt, getsThrough, maneuverOf, savesAnyway, trips, turnEnds, type Maneuver, type ManeuverEvent, type ManeuverId } from './maneuvers.ts';
import { learnFrom } from './practice.ts';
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
 * legend: fights like a rival, all by itself, and hasn't promised itself to anybody. This one you can talk to.
 */
export type FoeStyle = 'calm' | 'saving' | 'pact' | 'rival' | 'legend';
/** Knows a good move when it sees one. */
const thinks = (foe: FoeStyle): boolean => foe === 'rival' || foe === 'legend';
/** Agreed on beforehand: somebody has brought a team, and nobody is looking for a new one. */
export const isDuel = ({ foe }: Pick<BattleState, 'foe'>): boolean => foe === 'pact' || foe === 'rival';
export const savesUp = (foe: FoeStyle): boolean => foe === 'saving' || thinks(foe);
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
  /** How much better the next vow goes down. 1 is not at all, and Infinity is a promise. */
  swayed: number;
  /** How much harder whoever is in front hits. Stays behind when you switch. */
  strength: number;
  /** How many more hits your side has something to hide behind, and what is left of them. */
  covered: { hits: number; share: number };
  /** Turns that the other one spends in a net. */
  held: number;
  /** What the one in front of you won't fall for again. */
  wise: ItemId[];
  vows: Record<VowKind, number>;
  items: Record<ItemId, number>;
  /** Won in this battle so far. */
  nails: number;
  /** Your skills, already folded into numbers. Fixed for the whole battle. */
  modifiers: Modifiers;
  /** What the other side is up to, if this is one of the few fights that are about something. See maneuvers.ts. */
  maneuver?: Maneuver;
}

export type BattleSetup = Pick<BattleState, 'vows' | 'modifiers' | 'foe' | 'reserve'> & { items: Partial<BattleState['items']>; maneuver?: ManeuverId };

export type BattleAction =
  | { type: 'move'; index: number; glory?: number }
  | { type: 'offer'; offer: Want; vow?: VowKind; glory?: number }
  /** `index` is who it is for. Only the salts need to know. */
  | { type: 'item'; item: ItemId; index?: number }
  | { type: 'switch'; index: number }
  | { type: 'run' };

export type BattleEvent =
  | ManeuverEvent
  | { type: 'attack'; side: Side; move: Move; glory: number }
  | { type: 'miss'; side: Side }
  | { type: 'hit'; target: Side; hp: number; effectiveness: number; lucky: boolean }
  /** `drained`: it came out of the other one, with a move of this element. */
  | { type: 'heal'; side: Side; hp: number; drained?: ElementId }
  | { type: 'jinx'; target: Side }
  | { type: 'brace'; side: Side }
  | { type: 'mark'; target: Side }
  /** `sure`: this one can't be turned down. */
  | { type: 'sway'; sure?: true }
  | { type: 'strength' }
  | { type: 'cover'; hits: number }
  /** Caught, and then a turn in which nothing happens. */
  | { type: 'hold' }
  | { type: 'held' }
  | { type: 'halve'; hp: number }
  /** `hp` is what the one in front has now. Everybody else feels better off the screen. */
  | { type: 'healAll'; hp: number }
  | { type: 'glory'; amount: number }
  /** The other side's glory, after its turn. */
  | { type: 'foeGlory'; held: number }
  /** Should have fallen, and didn't. */
  | { type: 'grit' }
  | { type: 'faint'; side: Side }
  | { type: 'item'; item: ItemId; kept?: true }
  | { type: 'revive'; indices: number[] }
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
    foeGlory: savesUp(setup.foe ?? 'calm') && !setup.maneuver ? FOE_HEAD_START : 0,
    glory: Math.min(MAX_GLORY, modifiers.startingGlory),
    jinxed: { ally: false, wild: false },
    braced: { ally: false, wild: false },
    marked: { ally: false, wild: false },
    swayed: 1,
    strength: 1,
    covered: { hits: 0, share: 1 },
    held: 0,
    wise: [],
    vows: { plain: 5, solemn: 0, gold: 0, ...setup.vows },
    items: { ...nothing(), ...setup.items },
    nails: 0,
    modifiers: { ...modifiers },
    ...(setup.maneuver && { maneuver: maneuverOf(setup.maneuver, party[active]!) }),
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
  const effect = ITEM_EFFECTS[item];
  if (!inFight(item) || state.wise.includes(item)) return false;
  switch (effect.kind) {
    case 'heal': return (effect.party ? standing(state) : [me]).some(isHurt) || (!!effect.clears && (state.jinxed.ally || state.marked.ally));
    case 'revive': return index === undefined ? state.party.some((c) => c.hp <= 0) : (state.party[index]?.hp ?? 1) <= 0;
    case 'sway': return state.swayed < effect.factor && !isDuel(state);
    case 'glory': return state.glory < MAX_GLORY;
    case 'strength': return state.strength < effect.factor;
    case 'cover': return state.covered.hits < effect.hits;
    case 'halve': return state.wild.hp > 1;
    default: return true;
  }
}
const standing = ({ party }: BattleState): Creature[] => party.filter((c) => c.hp > 0);
const isHurt = (c: Creature): boolean => c.hp < statsOf(c).hp;

/** What the button promises: an average roll, and how often it hits. Nobody should have to do this sum in their head. */
export function forecast(state: BattleState, move: Move, glory: number): { damage: number; chance: number } {
  const me = activeOf(state);
  const full = typicalDamage(me, state.wild, move, glory) * getsThrough(state, move, glory) * state.modifiers.dealt * state.strength * (state.marked.wild ? LUCKY : 1);
  return { damage: Math.round(full), chance: hitChance(me, state.wild, move, glory) };
}

/** How likely a yes is. The dice and the button both ask this, so the button can't promise something that the dice don't know about. */
export function chanceOfYes(state: BattleState, offer: Want, vow: VowKind, glory: number): number {
  if (state.swayed === Infinity) return 1;
  return Math.min(0.95, recruitChance(activeOf(state), state.wild, offer, glory, state.modifiers, vow) * state.swayed);
}

/** What is at stake, without saying which one is right. That is still up to whoever has been paying attention. */
export function vowOdds(state: BattleState, vow: VowKind, glory: number): { right: number; wrong: number } {
  const { want } = state.wild;
  return { right: chanceOfYes(state, want, vow, glory), wrong: chanceOfYes(state, WANTS.find((other) => other !== want)!, vow, glory) };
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
  const { wild } = state;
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
      state.strength = 1;
      events.push({ type: 'switchIn', index: action.index });
      if (costsTurn) wildTurn(state, events, rng);
      break;
    }

    case 'offer': {
      const vow = action.vow ?? 'plain';
      const chance = chanceOfYes(state, action.offer, vow, glory);
      state.swayed = 1;
      const roll = rng();
      const accepted = roll < chance;
      const beats = accepted ? 3 : 2 - Math.min(2, Math.floor(((roll - chance) / (1 - chance)) * 3));
      const saved = !accepted && happens(state.modifiers.vowSaved, rng);
      if (!saved) state.vows[vow] -= 1;
      events.push({ type: 'offer', offer: action.offer, vow, accepted, fits: action.offer === state.wild.want, beats, saved });
      if (accepted) {
        state.phase = 'recruited';
        grantXp(state, events, rng);
        state.nails += Math.round(nailsFor(state.wild) * state.modifiers.nailRate);
        events.push({ type: 'nails', amount: state.nails });
        catchBreath(state);
        state.party.push({ ...state.wild });
      } else {
        wildTurn(state, events, rng);
      }
      break;
    }

    case 'item': {
      const kept = happens(state.modifiers.itemSaved, rng);
      if (!kept) state.items[action.item] -= 1;
      events.push({ type: 'item', item: action.item, ...(kept && { kept }) });
      useItem(state, action.item, action.index, events);
      wildTurn(state, events, rng);
      break;
    }

    case 'move': {
      const move = movesOf(activeOf(state))[action.index]!;
      const mine = statsOf(activeOf(state)).speed;
      const theirs = statsOf(state.wild).speed;
      const allyFirst = goesFirst(move) || comesLast(state) || (mine === theirs ? rng() < 0.5 : mine > theirs);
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
  // Somebody who has only just stepped forward hasn't had a turn yet.
  if (costsTurn && !isOver(state) && state.wild === wild) turnEnds(state, events, rng);
  if (costsTurn && glory === 0 && !isOver(state)) state.glory = Math.min(MAX_GLORY, state.glory + 1);
  return { state, events };
}

/** A chance of zero never rolls, so a game without skills uses exactly the same dice as before there were any. */
const happens = (chance: number, rng: Rng): boolean => chance > 0 && rng() < chance;

function useItem(state: BattleState, item: ItemId, index: number | undefined, events: BattleEvent[]): void {
  const effect = ITEM_EFFECTS[item];
  const max = (c: Creature) => statsOf(c).hp;
  if (isOncePerFoe(item)) state.wise.push(item);
  switch (effect.kind) {
    case 'heal': {
      const me = activeOf(state);
      for (const c of effect.party ? standing(state) : [me]) c.hp = Math.min(max(c), c.hp + Math.round(max(c) * effect.ratio));
      if (effect.clears) state.jinxed.ally = state.marked.ally = false;
      events.push(effect.party ? { type: 'healAll', hp: me.hp } : { type: 'heal', side: 'ally', hp: me.hp });
      return;
    }
    case 'revive': {
      const fallen = state.party.flatMap((c, i) => (c.hp <= 0 ? [i] : []));
      const indices = effect.party ? fallen : [index ?? fallen[0]!];
      for (const i of indices) state.party[i]!.hp = Math.round(max(state.party[i]!) * effect.ratio);
      events.push({ type: 'revive', indices });
      return;
    }
    case 'sway':
      state.swayed = effect.factor;
      events.push({ type: 'sway', ...(effect.factor === Infinity && { sure: true }) });
      return;
    case 'glory': {
      const amount = Math.min(effect.amount, MAX_GLORY - state.glory);
      state.glory += amount;
      events.push({ type: 'glory', amount });
      return;
    }
    case 'strength':
      state.strength = effect.factor;
      events.push({ type: 'strength' });
      return;
    case 'cover':
      state.covered = { hits: effect.hits, share: effect.share };
      events.push({ type: 'cover', hits: effect.hits });
      return;
    case 'hold':
      state.held = effect.turns;
      events.push({ type: 'hold' });
      return;
    case 'halve':
      // Never the last bit. Lightning opens doors, and you still have to walk through them yourself.
      state.wild.hp = Math.ceil(state.wild.hp / 2);
      events.push({ type: 'halve', hp: state.wild.hp });
  }
}

/** What would hurt you most, on average. The same sum your own buttons show. */
function sharpest(state: BattleState, moves: readonly Move[]): Move {
  const worth = (move: Move) => typicalDamage(state.wild, activeOf(state), move) * hitChance(state.wild, activeOf(state), move, 0);
  return moves.reduce((best, move) => (worth(move) > worth(best) ? move : best));
}

function wildTurn(state: BattleState, events: BattleEvent[], rng: Rng): void {
  if (state.held > 0) {
    state.held -= 1;
    events.push({ type: 'held' });
    // Nobody takes a run-up in a net.
    trips(state, events);
    return;
  }
  // Wild creatures only attack. A wild healer would make fights longer without making them more interesting.
  const attacks = movesOf(state.wild).filter((move) => move.power > 0);
  const spots = thinks(state.foe) && rng() < RIVAL_WITS;
  const move = state.foe === 'pact' ? attacks[0]! : spots ? sharpest(state, attacks) : pick(attacks, rng);
  if (!savesUp(state.foe)) return act(state, 'wild', move, 0, events, rng);

  const spend = state.foeGlory >= MAX_SPEND ? MAX_SPEND : 0;
  state.foeGlory += spend > 0 ? -spend : savesAnyway(state) ? 1 : 0;
  act(state, 'wild', move, spend, events, rng, charges(state, events));
  events.push({ type: 'foeGlory', held: state.foeGlory });
}

function act(state: BattleState, side: Side, move: Move, glory: number, events: BattleEvent[], rng: Rng, weight = 1): void {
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
    state.swayed = Math.max(state.swayed, SWAYED);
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
  const full = damage(attacker, defender, move, rollLuck(edge, rng), glory) * (side === 'ally' ? dealt * state.strength * getsThrough(state, move, glory) : taken * weight);
  const chance = luckyChance(attacker, defender);
  const lucky = state.marked[target] || rng() < (side === 'ally' ? chance + luckyBonus : chance * foeLuck);
  state.marked[target] = false;
  const behind = target === 'ally' && state.covered.hits > 0;
  if (behind) state.covered.hits -= 1;
  const landed = Math.max(1, Math.round((lucky ? full * LUCKY : full) * (behind ? state.covered.share : 1)));
  const before = defender.hp;
  defender.hp = Math.max(0, before - (state.braced[target] ? Math.ceil(landed * BRACED) : landed));
  const holdsOn = target === 'ally' && defender.hp === 0 && before > 1 && happens(state.modifiers.grit, rng);
  if (holdsOn) defender.hp = 1;
  state.braced[target] = false;
  events.push({
    type: 'hit',
    target,
    hp: defender.hp,
    effectiveness: effectiveness(move.element, side === 'ally' ? elementNow(state) : SPECIES[defender.species].element),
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
    if (target === 'wild') feelsIt(state, move, glory, events);
    return;
  }

  events.push({ type: 'faint', side: target });
  if (target === 'wild') {
    grantXp(state, events, rng);
    state.nails += Math.round(nailsFor(state.wild) * state.modifiers.nailRate);
    const next = state.reserve.shift();
    if (next) {
      state.wild = next;
      state.jinxed.wild = false;
      state.marked.wild = false;
      state.held = 0;
      state.wise = [];
      if (state.maneuver) {
        state.maneuver = maneuverOf(state.maneuver.kind, activeOf(state));
        state.foeGlory = 0;
      }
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
  state.party = state.party.map((member, index) => {
    if (member.hp <= 0) return member;
    const amount = battleXp(member.level, state.wild, index === state.active, state.modifiers);
    // Everybody watches, but only whoever stood in front learns from it.
    const lesson = index === state.active ? learnFrom(member, state.wild.species, rng, state.modifiers.lessons) : { creature: member, leaps: [] };
    const { creature, levels, leaps, learned } = gainXp(lesson.creature, amount, rng);
    events.push({ type: 'xp', index, amount, levels, before: statsOf(member), leaps: [...lesson.leaps, ...leaps], creature: { ...creature }, learned: learned.map((id) => moveOf(id, creature.species)) });
    return creature;
  });
}
