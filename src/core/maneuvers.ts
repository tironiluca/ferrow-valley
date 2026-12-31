import { SPECIES } from '../data/creatures.ts';
import { MAX_SPEND, type BattleEvent, type BattleState } from './battle.ts';
import { effectiveness } from './formulas.ts';
import { movesOf } from './moves.ts';
import { pick, type Rng } from './rng.ts';
import { ELEMENTS, type Creature, type ElementId, type Move, type Way } from './types.ts';

/*
 * What the other side is up to, in the few fights that are about more than who hits harder. An ordinary fight doesn't have one of these,
 * never asks this file anything, and rolls exactly the dice it always has.
 *
 * All of them keep the same three promises, and the tests hold them to it:
 * - You are told one whole action before it happens, however slow you are. That is why the big moments come at the end of a turn.
 * - There is an answer, and it is made of things you already know: glory, elements, Attack and Spirit.
 * - The answer spoils the plan and never the turn. Nobody can be kept from moving by doing the same thing over and over.
 */
export const MANEUVERS = ['charge', 'guard', 'riddle'] as const;
export type ManeuverId = (typeof MANEUVERS)[number];

export type Maneuver =
  /** Hits, backs up, and then comes at you with everything. `footing`: how hard you have to push to make it stumble. */
  | { kind: 'charge'; ready: boolean; footing: number }
  /** Closed to one way of hitting, and wide open to the other. Turns round when `turns` runs out. */
  | { kind: 'guard'; closed: Way; turns: number }
  /** Pretends to be another element, for as long as `turns` lasts. Without `shows` it is only itself. */
  | { kind: 'riddle'; shows?: ElementId; turns: number };

/** All that ever happens because of one. The scene plays these like any other event. */
export type ManeuverEvent =
  | { type: 'backsUp'; needs: number }
  | { type: 'charges' }
  | { type: 'stumbles' }
  | { type: 'bounces'; closed: Way }
  /** `pushed`: you did that. */
  | { type: 'turns'; closed: Way; pushed?: true }
  | { type: 'asks'; element: ElementId }
  | { type: 'solved'; element: ElementId }
  | { type: 'unsolved'; element: ElementId };

/** A run-up, on top of the three glory. */
export const RUN_UP = 1.3;
/** With its head down, only a hit that stops it gets past the horns. */
export const HEAD_DOWN = 0.5;
/** One glory and the right element, or two glory. By accident it hardly ever happens. */
export const FOOTING = 2;
/** What gets through on the closed side, and on the open one. */
export const CLOSED = 0.25;
export const OPEN = 1.4;
/** As long as nobody has found out what it is, nothing really gets to it. */
export const HIDDEN = 0.5;
/** Long enough to send in somebody else and still get two hits in. */
export const GUARD_TURNS = 3;
/** What it takes to turn it round before it wants to. */
export const GUARD_FOOTING = 2;
/** Long enough to send in somebody who knows the answer. */
export const RIDDLE_TURNS = 2;

const attacksOf = (creature: Creature): Move[] => movesOf(creature).filter(({ power }) => power > 0);

/** Whoever steps forward starts from the beginning. Nobody walks in with a plan that you haven't seen. */
export function maneuverOf(kind: ManeuverId, facing: Creature): Maneuver {
  switch (kind) {
    case 'charge': return { kind, ready: false, footing: FOOTING };
    // It has had a look at who is in front of it. So the first thing you see is what the whole fight is about.
    case 'guard': return { kind, closed: attacksOf(facing)[0]?.by ?? 'body', turns: GUARD_TURNS };
    case 'riddle': return { kind, turns: 1 };
  }
}

/** What it is at the moment, or what it says it is. */
export const elementNow = ({ wild, maneuver }: Pick<BattleState, 'wild' | 'maneuver'>): ElementId =>
  (maneuver?.kind === 'riddle' && maneuver.shows) || SPECIES[wild.species].element;

/** Some moves go for whichever side is weaker, and a guard only has one. */
const isShutOut = (maneuver: Maneuver, move: Move): boolean => maneuver.kind === 'guard' && move.by === maneuver.closed && move.effect?.kind !== 'pierce';

/** What a maneuver makes of a hit on it. The dice and the number on the button both ask this. */
export function getsThrough(state: Pick<BattleState, 'wild' | 'maneuver'>, move: Move, glory: number): number {
  const { maneuver, wild } = state;
  if (!maneuver) return 1;
  if (maneuver.kind === 'guard') return isShutOut(maneuver, move) ? CLOSED : OPEN;
  if (maneuver.kind === 'charge') return maneuver.ready && !answers(state, move, glory) ? HEAD_DOWN : 1;
  if (!maneuver.shows) return 1;
  const now = effectiveness(move.element, maneuver.shows);
  return (now > 1 ? now : now * HIDDEN) / effectiveness(move.element, SPECIES[wild.species].element);
}

/** How hard a hit pushes: one for each glory in it, and one for an element that the other one can't stand. */
export const pushOf = (state: Pick<BattleState, 'wild' | 'maneuver'>, move: Move, glory: number): number =>
  move.power > 0 ? glory + (effectiveness(move.element, elementNow(state)) > 1 ? 1 : 0) : 0;

/** Would this spoil the plan, if it hits? */
export function answers(state: Pick<BattleState, 'wild' | 'maneuver'>, move: Move, glory: number): boolean {
  const { maneuver } = state;
  if (!maneuver || move.power === 0) return false;
  switch (maneuver.kind) {
    case 'charge': return maneuver.ready && pushOf(state, move, glory) >= maneuver.footing;
    case 'guard': return isShutOut(maneuver, move) && pushOf(state, move, glory) >= GUARD_FOOTING;
    case 'riddle': return !!maneuver.shows && effectiveness(move.element, maneuver.shows) > 1;
  }
}

/** What there is to say about a move before you use it. The same as what the dice will do with it. */
export function verdict(state: Pick<BattleState, 'wild' | 'maneuver'>, move: Move, glory: number): 'answers' | 'shut' | 'half' | undefined {
  const { maneuver } = state;
  if (!maneuver || move.power === 0) return undefined;
  if (answers(state, move, glory)) return 'answers';
  if (maneuver.kind === 'guard') return isShutOut(maneuver, move) ? 'shut' : undefined;
  return (maneuver.kind === 'charge' ? maneuver.ready : maneuver.shows) ? 'half' : undefined;
}

/** Whoever has to come from over there arrives last. So you always get one action first, whatever your speed. */
export const comesLast = ({ maneuver }: Pick<BattleState, 'maneuver'>): boolean => maneuver?.kind === 'charge' && maneuver.ready;

/** Glory comes from the plan and not from waiting. Only behind a guard does anybody save up the ordinary way. */
export const savesAnyway = ({ maneuver }: Pick<BattleState, 'maneuver'>): boolean => !maneuver || maneuver.kind === 'guard';

const other = (way: Way): Way => (way === 'body' ? 'spirit' : 'body');
const setGlory = (state: BattleState, held: number, events: BattleEvent[]): void => {
  state.foeGlory = Math.min(MAX_SPEND, held);
  events.push({ type: 'foeGlory', held: state.foeGlory });
};

/** Your hit has landed, and it is still standing. */
export function feelsIt(state: BattleState, move: Move, glory: number, events: BattleEvent[]): void {
  const { maneuver } = state;
  if (!maneuver) return;
  const spoiled = answers(state, move, glory);
  if (maneuver.kind === 'charge' && spoiled) {
    trips(state, events);
    // It plants its feet. But it never takes more than you can put into one hit.
    maneuver.footing = Math.min(MAX_SPEND, maneuver.footing + 1);
  }
  if (maneuver.kind === 'guard' && isShutOut(maneuver, move)) {
    if (spoiled) turnRound(maneuver, events, true);
    else {
      events.push({ type: 'bounces', closed: maneuver.closed });
      setGlory(state, state.foeGlory + 1, events);
    }
  }
  if (maneuver.kind === 'riddle' && spoiled) {
    events.push({ type: 'solved', element: maneuver.shows! });
    delete maneuver.shows;
    state.marked.wild = true;
  }
}

/** The run-up was for nothing. It still has its turn, and spends it on an ordinary hit. */
export function trips(state: BattleState, events: BattleEvent[]): void {
  const { maneuver } = state;
  if (maneuver?.kind !== 'charge' || !maneuver.ready) return;
  maneuver.ready = false;
  setGlory(state, 0, events);
  events.push({ type: 'stumbles' });
}

/** Here it comes. Whoever has got through once is careless about their feet again. Returns how much heavier the hit is. */
export function charges(state: BattleState, events: BattleEvent[]): number {
  const { maneuver } = state;
  if (maneuver?.kind !== 'charge' || !maneuver.ready) return 1;
  events.push({ type: 'charges' });
  maneuver.ready = false;
  maneuver.footing = FOOTING;
  return RUN_UP;
}

function turnRound(maneuver: Extract<Maneuver, { kind: 'guard' }>, events: BattleEvent[], pushed = false): void {
  maneuver.closed = other(maneuver.closed);
  maneuver.turns = GUARD_TURNS;
  events.push({ type: 'turns', closed: maneuver.closed, ...(pushed && { pushed }) });
}

/**
 * It only asks what somebody on your side could answer, as long as there is anybody like that. Once somebody has got one right,
 * the next one is for the others.
 */
function nextRiddle({ party, active, wild }: BattleState, before: ElementId | undefined, wary: boolean, rng: Rng): ElementId {
  const knows = (creature: Creature, element: ElementId) => attacksOf(creature).some((move) => effectiveness(move.element, element) > 1);
  const riddles = ELEMENTS.filter((element) => element !== before && element !== SPECIES[wild.species].element && element !== 'plain');
  const fair = riddles.filter((element) => party.some((creature) => creature.hp > 0 && knows(creature, element)));
  const mean = fair.filter((element) => !knows(party[active]!, element));
  return pick(wary && mean.length > 0 ? mean : fair.length > 0 ? fair : riddles, rng);
}

/** Both sides have had their turn. */
export function turnEnds(state: BattleState, events: BattleEvent[], rng: Rng): void {
  const { maneuver } = state;
  // Whoever has just been stopped, turned round or come running doesn't start on the next thing in the same breath.
  if (events.some(({ type }) => type === 'turns' || type === 'stumbles' || type === 'charges')) return;
  if (maneuver?.kind === 'charge') {
    maneuver.ready = true;
    setGlory(state, MAX_SPEND, events);
    events.push({ type: 'backsUp', needs: maneuver.footing });
  }
  if (maneuver?.kind === 'guard') {
    maneuver.turns -= 1;
    if (maneuver.turns === 0) turnRound(maneuver, events);
  }
  if (maneuver?.kind === 'riddle') {
    maneuver.turns -= 1;
    if (maneuver.turns > 0) return;
    const { shows } = maneuver;
    if (shows) {
      setGlory(state, MAX_SPEND, events);
      events.push({ type: 'unsolved', element: shows });
    }
    maneuver.shows = nextRiddle(state, shows, !shows, rng);
    maneuver.turns = RIDDLE_TURNS;
    events.push({ type: 'asks', element: maneuver.shows });
  }
}
