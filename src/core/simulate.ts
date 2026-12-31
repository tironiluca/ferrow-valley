import { activeOf, canDo, forecast, isOver, MAX_SPEND, startBattle, step, type BattleAction, type BattleSetup, type BattleState } from './battle.ts';
import { legendaryChance } from './encounter.ts';
import { answers, GUARD_TURNS } from './maneuvers.ts';
import { appeal, battleXp, createCreature, effectiveness, gainXp, hitChance, typicalDamage } from './formulas.ts';
import { movesOf } from './moves.ts';
import { NO_MODIFIERS, type Modifiers } from './modifiers.ts';
import { SPECIES } from '../data/creatures.ts';
import { pick, seededRng, type Rng } from './rng.ts';
import type { Creature, Gifts, SpeciesId, TrainedStat, Training } from './types.ts';

export interface Matchup {
  winRate: number;
  /** Average turns per battle: how long a fight feels. */
  turns: number;
}

/** Stand-in for a sensible player: the attack with the best expected damage. */
function bestMove(state: BattleState, glory: number): number {
  const me = activeOf(state);
  const scores = movesOf(me).map((m) => (m.power > 0 ? typicalDamage(me, state.wild, m, glory) * hitChance(me, state.wild, m, glory) : 0));
  return scores.indexOf(Math.max(...scores));
}

function anyAttack(state: BattleState, rng: Rng): number {
  const moves = movesOf(activeOf(state));
  return moves.indexOf(pick(moves.filter((m) => m.power > 0), rng));
}

function bestSwitch(state: BattleState): number {
  const target = SPECIES[state.wild.species].element;
  const scores = state.party.map((c) => (c.hp > 0 ? c.hp * effectiveness(SPECIES[c.species].element, target) : -1));
  return scores.indexOf(Math.max(...scores));
}

/** One-on-one, fought many times. The seed is fixed so two runs only differ if the data did. */
export function simulate(
  ally: Fighter,
  wild: Fighter,
  modifiers: Modifiers = NO_MODIFIERS,
  battles = 2000,
): Matchup {
  return simulateTeams([ally], [wild], { modifiers }, battles);
}

type Fighter = { species: SpeciesId; level: number; training?: Partial<Training>; gifts?: Gifts };

/**
 * careful: the best attack, saved-up glory, and whoever suits the opponent goes in next.
 * careless: any attack, no glory, next in line. Real players are somewhere in between, so look at both.
 * attentive: careful, and reads what it says on the other card. Only makes a difference where there is something to read: see maneuvers.ts.
 */
export type Player = 'careful' | 'careless' | 'attentive';

/** What the buttons say, multiplied out. It knows about everything that the other side is up to. */
const worth = (state: BattleState, index: number, glory: number): number => {
  const move = movesOf(activeOf(state))[index]!;
  if (move.power === 0 || !canDo(state, { type: 'move', index, glory })) return 0;
  const { damage, chance } = forecast(state, move, glory);
  return damage * chance;
};
const inFrontOf = (state: BattleState, active: number): BattleState => ({ ...state, active });

/**
 * Three rules of thumb, one for each maneuver, and none of them looks at anything that isn't on the screen:
 * spoil the plan with as little glory as it takes; if you can't, take cover or send in somebody who can; and keep the big hits for when it is open.
 */
function attentively(state: BattleState): BattleAction {
  const { maneuver, glory: held } = state;
  const moves = movesOf(activeOf(state));
  const most = Math.min(MAX_SPEND, held);
  const best = (glory: number) => moves.reduce((top, _, i) => (worth(state, i, glory) > worth(state, top, glory) ? i : top), bestMove(state, 0));
  const attack = (glory: number): BattleAction => ({ type: 'move', index: best(glory), glory });
  const spoils = (who: BattleState, glory: number) => movesOf(activeOf(who)).flatMap((move, i) => (answers(who, move, glory) ? [i] : []));
  const relief = state.party.findIndex((c, i) => i !== state.active && c.hp > 0 && spoils(inFrontOf(state, i), 0).length > 0);
  const finds = (c: Creature) => maneuver?.kind === 'guard' && movesOf(c).some((move) => move.power > 0 && (move.by !== maneuver.closed || move.effect?.kind === 'pierce'));
  const shut = maneuver?.kind === 'guard' && !finds(activeOf(state));
  const planning = maneuver?.kind === 'charge' ? maneuver.ready : maneuver?.kind === 'guard' ? shut : !!(maneuver?.kind === 'riddle' && maneuver.shows);

  if (planning) {
    for (let glory = 0; glory <= most; glory++) {
      const [first, ...others] = spoils(state, glory);
      if (first !== undefined) return { type: 'move', glory, index: others.reduce((top, i) => (worth(state, i, glory) > worth(state, top, glory) ? i : top), first) };
    }
    const cover = moves.findIndex((move) => move.effect?.kind === 'brace');
    if (maneuver?.kind === 'charge' && cover >= 0) return { type: 'move', index: cover };
    if (maneuver?.kind === 'guard') {
      const open = state.party.findIndex((c, i) => i !== state.active && c.hp > 0 && finds(c));
      if (open >= 0 && maneuver.turns === GUARD_TURNS) return { type: 'switch', index: open };
    }
    if (maneuver?.kind === 'riddle' && maneuver.turns > 1 && relief >= 0) return { type: 'switch', index: relief };
    return attack(0);
  }
  // A run-up is coming, and it takes something to stop it.
  const spare = maneuver?.kind === 'charge' ? held - maneuver.footing : held;
  return attack(spare >= MAX_SPEND ? MAX_SPEND : 0);
}

/** The same with whole teams. */
export function simulateTeams(
  party: readonly Fighter[],
  foes: readonly Fighter[],
  setup: Partial<BattleSetup> = {},
  battles = 1000,
  player: Player = 'careful',
): Matchup {
  const create = ({ species, level, training, gifts }: Fighter): Creature => {
    const creature = createCreature(species, level, 'company', gifts);
    return { ...creature, training: { ...creature.training, ...training } };
  };
  const rng = seededRng(1);
  let wins = 0;
  let turns = 0;
  for (let i = 0; i < battles; i++) {
    const [first, ...reserve] = foes.map(create);
    let state = startBattle(party.map(create), first!, { ...setup, reserve });
    while (!isOver(state)) {
      if (state.phase === 'mustSwitch') {
        const index = player === 'careless' ? state.party.findIndex((c) => c.hp > 0) : bestSwitch(state);
        state = step(state, { type: 'switch', index }, rng).state;
        continue;
      }
      const glory = player === 'careful' && state.glory >= MAX_SPEND ? MAX_SPEND : 0;
      const action: BattleAction = player === 'attentive' ? attentively(state) : { type: 'move', index: player === 'careful' ? bestMove(state, glory) : anyAttack(state, rng), glory };
      state = step(state, action, rng).state;
      turns++;
    }
    if (state.phase === 'won') wins++;
  }
  return { winRate: wins / battles, turns: turns / battles };
}

/**
 * What a few training points buy, averaged over a list of opponents: percentage points of win rate, or for Charm,
 * how much more often a vow works. A stat that is worth nothing to everybody should not exist, and neither should
 * one that is the best choice for everybody.
 */
export function trainingWorth(species: SpeciesId, stat: TrainedStat, points: number, level: number, foes: readonly SpeciesId[], battles = 400): number {
  const average = (value: (foe: SpeciesId) => number) => foes.reduce((sum, foe) => sum + value(foe), 0) / foes.length;
  if (stat === 'charm') {
    const plain = createCreature(species, level);
    const trained = { ...plain, training: { ...plain.training, charm: points } };
    return average((foe) => appeal(trained, createCreature(foe, level)) / appeal(plain, createCreature(foe, level)) - 1) * 100;
  }
  const rate = (training: Partial<Training>) => average((foe) => simulate({ species, level, training }, { species: foe, level }, NO_MODIFIERS, battles).winRate);
  return (rate({ [stat]: points }) - rate({})) * 100;
}

/** Won battles needed to get from one level to another, applying the real battle XP rules. */
export function battlesToReach(from: number, to: number, wildLevel: number, bench = false): number {
  let creature = createCreature('thatchling', from);
  const wild = createCreature('thatchling', wildLevel);
  let battles = 0;
  for (; creature.level < to; battles++) creature = gainXp(creature, battleXp(creature.level, wild, !bench), () => 0.5).creature;
  return battles;
}

/** How many encounters until a given share of players has met the legendary. No dice needed: this is exact. */
export function encountersUntilLegendary(share: number, modifiers: Modifiers = NO_MODIFIERS): number {
  let stillLooking = 1;
  for (let missed = 0; ; missed++) {
    stillLooking *= 1 - legendaryChance(missed, modifiers);
    if (1 - stillLooking >= share) return missed + 1;
  }
}
