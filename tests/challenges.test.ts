import { describe, expect, it } from 'vitest';
import { omenOf } from '../src/art/omens.ts';
import { activeOf, canDo, forecast, isOver, MAX_SPEND, startBattle, step, type BattleAction, type BattleEvent, type BattleState, type FoeStyle } from '../src/core/battle.ts';
import { createCreature, effectiveness, grownAt, statsOf } from '../src/core/formulas.ts';
import { answers, elementNow, FOOTING, GUARD_TURNS, MANEUVERS, RIDDLE_TURNS, verdict, type Maneuver, type ManeuverId } from '../src/core/maneuvers.ts';
import { movesOf } from '../src/core/moves.ts';
import { leapsAt, practise } from '../src/core/practice.ts';
import { progressOf } from '../src/core/progress.ts';
import { seededRng } from '../src/core/rng.ts';
import { simulateTeams, type Player } from '../src/core/simulate.ts';
import { backTogether, partyReadiness, rematchTeam, teamOf } from '../src/core/team.ts';
import type { Creature, MoveId, SpeciesId } from '../src/core/types.ts';
import { challenger, won } from '../src/data/challengers.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { nothing } from '../src/data/items.ts';
import { bested, rematch, REMATCH_IDS, THREE, type RematchId } from '../src/data/rematches.ts';
import { FLAGS, objective, type Flag } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { chooseThree, menuFor } from '../src/scenes/chooseThree.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { en } from '../src/text/en.ts';
import { it as italian } from '../src/text/it.ts';

/** Hits, but isn't lucky, and nobody jumps out of the way. */
const middling = () => 0.5;
const tough = (species: SpeciesId, level: number): Creature => ({ ...createCreature(species, level), hp: 9999 });
const move = (state: BattleState, id: MoveId, glory = 0): BattleAction => ({ type: 'move', index: movesOf(activeOf(state)).findIndex((one) => one.id === id), glory });
const types = (events: readonly BattleEvent[]): string[] => events.map(({ type }) => type);
const hitBy = (events: readonly BattleEvent[], side: 'ally' | 'wild') => events.find((event) => event.type === 'attack' && event.side === side) as Extract<BattleEvent, { type: 'attack' }> | undefined;
const damageTo = (before: BattleState, after: BattleState): number => before.wild.hp - after.wild.hp;
const against = (maneuver: ManeuverId, foe: SpeciesId, party: readonly Creature[], reserve: Creature[] = []): BattleState => startBattle(party, tough(foe, 30), { foe: 'rival', maneuver, reserve });

const grown = (levels: readonly number[], who: readonly SpeciesId[]): Creature[] =>
  levels.map((level, i) => practise(createCreature(grownAt(who[i]!, level), level), leapsAt(level) - Math.min(4, leapsAt(level)), seededRng(i + 5)).creature);
const MIXED = ['weirling', 'thatchling', 'potmole'] as const;
const three = (level: number): number[] => [level, level - 1, level - 1];
const ready = { kind: 'charge', ready: true, footing: FOOTING } as const satisfies Maneuver;

describe('the run-up', () => {
  // Fire on dusk is neither good nor bad, so only the glory counts.
  const start = () => against('charge', 'moosoleum', [tough('lancelynx', 30), tough('weirling', 30)]);
  const plain: MoveId = 'curtainCall';

  it('is an ordinary hit first, and only then somebody backs up', () => {
    const { state, events } = step(start(), move(start(), plain), middling);
    expect(hitBy(events, 'wild')!.glory).toBe(0);
    expect(types(events).slice(-2)).toEqual(['foeGlory', 'backsUp']);
    expect(state).toMatchObject({ foeGlory: MAX_SPEND, maneuver: ready });
  });

  it('comes with three glory if nothing stops it, always after you, and starts over', () => {
    const { state } = step(start(), move(start(), plain), middling);
    const quick = { ...state, wild: { ...state.wild, gifts: { ...state.wild.gifts, speed: 900 } } };
    expect(statsOf(quick.wild).speed).toBeGreaterThan(statsOf(activeOf(quick)).speed);
    const { state: after, events } = step(quick, move(quick, plain), middling);
    expect(events.findIndex((event) => event.type === 'attack' && event.side === 'ally')).toBeLessThan(types(events).indexOf('charges'));
    expect(hitBy(events, 'wild')!.glory).toBe(MAX_SPEND);
    expect(after).toMatchObject({ foeGlory: 0, maneuver: { ready: false, footing: FOOTING } });
    expect(types(events)).not.toContain('backsUp');
  });

  it('is stopped by two glory, or by one and an element it can’t stand, but by neither alone', () => {
    const state = { ...start(), maneuver: ready, foeGlory: 3, glory: 3 };
    const push = (from: BattleState, id: MoveId, glory: number) => types(step(from, move(from, id, glory), middling).events).includes('stumbles');
    expect([0, 1, 2, 3].map((glory) => push(state, plain, glory))).toEqual([false, false, true, true]);
    expect(effectiveness('iron', SPECIES.moosoleum.element)).toBeGreaterThan(1);
    expect([0, 1].map((glory) => push({ ...state, party: [tough('ironmongrel', 30)] }, 'hammerAndTongs', glory))).toEqual([false, true]);
  });

  it('spoils the plan and not the turn: whoever trips still hits, with nothing left', () => {
    const state = { ...start(), maneuver: ready, foeGlory: 3, glory: 3 };
    const { state: after, events } = step(state, move(state, plain, 2), middling);
    expect(types(events)).toContain('stumbles');
    expect(hitBy(events, 'wild')!.glory).toBe(0);
    expect(after.foeGlory).toBe(0);
    // And it stands more firmly next time, but never so firmly that nothing would do.
    expect(after.maneuver).toMatchObject({ footing: 3 });
    const again = step({ ...after, maneuver: { ...ready, footing: 3 }, glory: 5 }, move(after, plain, 3), middling);
    expect(again.state.maneuver).toMatchObject({ footing: MAX_SPEND });
  });

  it('only lets half through, unless it is the hit that stops it', () => {
    const state = { ...start(), glory: 3 };
    const braced = { ...state, maneuver: ready, foeGlory: 3 };
    const id = movesOf(activeOf(state)).find((one) => one.id === plain)!;
    // Give or take the one that rounding makes of it.
    expect(Math.abs(forecast(braced, id, 0).damage * 2 - forecast(state, id, 0).damage)).toBeLessThanOrEqual(1);
    expect(forecast(braced, id, 2).damage).toBe(forecast(state, id, 2).damage);
  });

  it('gets caught in a net like anybody else', () => {
    const state = { ...startBattle([tough('lancelynx', 30)], tough('moosoleum', 30), { foe: 'rival', maneuver: 'charge', items: { net: 1 } }), maneuver: { ...ready }, foeGlory: 3 };
    const { state: after, events } = step(state, { type: 'item', item: 'net' }, middling);
    expect(types(events)).toContain('stumbles');
    expect(after).toMatchObject({ foeGlory: 0, maneuver: { ready: false } });
  });

  it('hurts, but never knocks out somebody of the same level who is well', () => {
    for (const { species } of rematch('cyclops').team) {
      for (const level of [46, 80, 100]) {
        const crowd = [...MIXED, 'lancelynx', 'wickit', 'clockatoo'] as const;
        for (const who of crowd) {
          const hero = grown([level], [who])[0]!;
          const state = { ...startBattle([hero], createCreature(species, level), { foe: 'rival', maneuver: 'charge' }), maneuver: { ...ready }, foeGlory: 3 };
          const heal = movesOf(hero).findIndex(({ power }) => power > 0);
          expect(step(state, { type: 'move', index: heal, glory: 0 }, middling).state.party[0]!.hp, `${species} ${level} ${who}`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('the two doors', () => {
  const spirit: MoveId = 'curtainCall';
  const start = () => against('guard', 'grandfeather', [tough('lancelynx', 30), tough('thatchling', 30)]);

  it('are shut to whoever is standing in front of them', () => {
    for (const who of ['lancelynx', 'thatchling'] as const) expect(against('guard', 'grandfeather', [tough(who, 30)]).maneuver).toMatchObject({ closed: movesOf(createCreature(who, 30))[0]!.by });
  });

  it('swap after three turns, whatever you do in between', () => {
    let state = start();
    const seen: string[] = [];
    for (let i = 0; i < 2 * GUARD_TURNS; i++) {
      seen.push((state.maneuver as Extract<Maneuver, { kind: 'guard' }>).closed);
      state = step(state, move(state, spirit), middling).state;
    }
    expect(seen).toEqual(['spirit', 'spirit', 'spirit', 'body', 'body', 'body']);
  });

  it('let a quarter through on one side and more than usual on the other, and pay out for the shut one', () => {
    const shut = start();
    const open = { ...shut, maneuver: { kind: 'guard', closed: 'body', turns: 2 } as const };
    const [one, two] = [shut, open].map((state) => step(state, move(state, spirit), middling));
    expect(damageTo(shut, one!.state) * 4).toBeLessThan(damageTo(open, two!.state));
    expect(types(one!.events)).toContain('bounces');
    expect(types(two!.events)).not.toContain('bounces');
  });

  it('turn at once if somebody pushes hard enough, and that pays nobody', () => {
    const state = { ...start(), glory: 3 };
    const { state: after, events } = step(state, move(state, spirit, 2), middling);
    expect(events).toContainEqual({ type: 'turns', closed: 'body', pushed: true });
    expect(types(events)).not.toContain('bounces');
    // The new three turns begin with the next one.
    expect(after.maneuver).toEqual({ kind: 'guard', closed: 'body', turns: GUARD_TURNS });
  });

  it('are no use against whatever finds the soft spot', () => {
    const state = against('guard', 'grandfeather', [tough('weirling', 30)]);
    const finder = movesOf(activeOf(state)).find(({ effect }) => effect?.kind === 'pierce');
    expect(finder).toBeDefined();
    expect(verdict(state, finder!, 0)).toBeUndefined();
    expect(types(step(state, move(state, finder!.id), middling).events)).not.toContain('bounces');
  });
});

describe('what am I now?', () => {
  const party = () => [tough('weirling', 30), tough('thatchling', 30), tough('potmole', 30)];
  const asked = (seed = 1): BattleState => {
    const state = against('riddle', 'owlmanac', party());
    return step(state, { type: 'move', index: 0, glory: 0 }, seededRng(seed)).state;
  };
  const shown = (state: BattleState) => (state.maneuver as Extract<Maneuver, { kind: 'riddle' }>).shows;

  it('is quiet for one turn, and then asks something that somebody here could know', () => {
    const start = against('riddle', 'owlmanac', party());
    expect(start.maneuver).toEqual({ kind: 'riddle', turns: 1 });
    const questions = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const state = asked(seed);
      const element = shown(state)!;
      questions.add(element);
      expect(element).not.toBe(SPECIES.owlmanac.element);
      expect(state.maneuver).toMatchObject({ turns: RIDDLE_TURNS });
      expect(state.party.some((creature) => movesOf(creature).some((one) => answers(state, one, 0)))).toBe(true);
    }
    expect(questions.size).toBeGreaterThan(2);
  });

  it('gives you exactly two turns, and then serves itself', () => {
    let state = asked();
    const wrong = () => movesOf(activeOf(state)).find((one) => one.power > 0 && !answers(state, one, 0))!;
    const one = step(state, move(state, wrong().id), middling);
    expect(types(one.events)).not.toContain('unsolved');
    expect(one.state.foeGlory).toBe(0);
    state = one.state;
    const two = step(state, move(state, wrong().id), middling);
    expect(types(two.events).slice(-3)).toEqual(['foeGlory', 'unsolved', 'asks']);
    expect(two.state.foeGlory).toBe(MAX_SPEND);
    expect(shown(two.state)).not.toBe(shown(state));
  });

  it('drops the act for the right answer, and the next hit is a lucky one', () => {
    const base = asked();
    const knows = base.party.findIndex((creature) => movesOf(creature).some((one) => answers(base, one, 0)));
    const state = { ...base, active: knows };
    const right = movesOf(activeOf(state)).find((one) => answers(state, one, 0))!;
    const { state: after, events } = step(state, move(state, right.id), middling);
    expect(events).toContainEqual({ type: 'solved', element: shown(state)! });
    expect(elementNow({ ...after, maneuver: { kind: 'riddle', turns: 1 } })).toBe(SPECIES.owlmanac.element);
    const next = { ...after, maneuver: { kind: 'riddle', turns: 1 } as const, marked: { ...after.marked, wild: true } };
    const hit = movesOf(activeOf(next)).find(({ power }) => power > 0)!;
    expect(step(next, move(next, hit.id), middling).events.some((event) => event.type === 'hit' && event.lucky)).toBe(true);
  });

  it('asks the others once somebody has got one right', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const state = { ...asked(seed), maneuver: { kind: 'riddle', turns: 1 } as const };
      const after = step(state, { type: 'move', index: 0, glory: 0 }, seededRng(seed)).state;
      expect(movesOf(activeOf(after)).some((one) => answers(after, one, 0)), `seed ${seed}`).toBe(false);
    }
  });
});

describe('all three of them', () => {
  const playable = (state: BattleState, rng: () => number): BattleAction => {
    if (state.phase === 'mustSwitch') return { type: 'switch', index: state.party.findIndex((one, at) => one.hp > 0 && at !== state.active) };
    const moves = movesOf(activeOf(state));
    const wish: BattleAction = { type: 'move', index: Math.floor(rng() * moves.length), glory: Math.floor(rng() * (MAX_SPEND + 1)) };
    return canDo(state, wish) ? wish : { ...wish, glory: 0 };
  };

  it.each(MANEUVERS)('%s: anything big was on the card before you chose, and no fight goes on forever', (maneuver) => {
    const id = REMATCH_IDS.find((one) => rematch(one).maneuver === maneuver)!;
    for (let seed = 1; seed <= 60; seed++) {
      const rng = seededRng(seed);
      const party = grown(three([18, 60, 100][seed % 3]!), MIXED);
      const [first, ...reserve] = rematchTeam(id, party);
      let state = startBattle(party, first!, { foe: 'rival', reserve, maneuver });
      let turns = 0;
      while (!isOver(state)) {
        const before = structuredClone(state);
        const { state: after, events } = step(state, playable(state, rng), rng);
        // Nothing is changed behind anybody's back, and that includes the plan.
        expect(state).toEqual(before);
        const hit = hitBy(events, 'wild');
        if (hit?.glory) {
          expect(hit.glory).toBeLessThanOrEqual(before.foeGlory + (maneuver === 'guard' ? 1 : 0));
          if (maneuver === 'charge') expect(omenOf(before.maneuver)?.shape).toBe('burst');
        }
        if (types(events).includes('charges')) expect(before.maneuver).toMatchObject({ ready: true });
        state = after;
        expect(++turns, `seed ${seed}`).toBeLessThan(150);
      }
      expect(['won', 'lost']).toContain(state.phase);
    }
  });

  it.each(MANEUVERS)('%s: nobody can be kept from having their turn', (maneuver) => {
    // The hardest answer there is, every single turn, with glory that never runs out.
    let state: BattleState = against(maneuver, 'moosoleum', [tough('lancelynx', 60), tough('thatchling', 60)]);
    for (let i = 0; i < 12; i++) {
      const { state: after, events } = step({ ...state, glory: 5 }, { type: 'move', index: 0, glory: 3 }, middling);
      expect(hitBy(events, 'wild'), `turn ${i}`).toBeDefined();
      state = { ...after, wild: { ...after.wild, hp: 9999 }, party: after.party.map((one) => ({ ...one, hp: 9999 })) };
    }
  });

  it.each(MANEUVERS)('%s: the number on the button is what the dice do', (maneuver) => {
    const plans: Maneuver[] = maneuver === 'charge' ? [ready, { ...ready, ready: false }] : maneuver === 'guard' ? (['body', 'spirit'] as const).map((closed) => ({ kind: 'guard', closed, turns: 2 })) : (['ember', 'moss', 'tide', 'iron'] as const).map((shows) => ({ kind: 'riddle', shows, turns: 2 }));
    for (const plan of plans) {
      for (const who of [...MIXED, 'lancelynx'] as const) {
        const state = { ...against(maneuver, 'grandfeather', [tough(who, 30)]), maneuver: plan, glory: 3, foeGlory: 0 };
        for (const one of movesOf(activeOf(state)).filter(({ power, accuracy }) => power > 0 && accuracy > 0.5)) {
          for (const glory of [0, 2]) {
            const { damage } = forecast(state, one, glory);
            const dealt = damageTo(state, step(state, move(state, one.id, glory), middling).state);
            expect(Math.abs(dealt - damage), `${who} ${one.id} ${glory} ${JSON.stringify(plan)}`).toBeLessThanOrEqual(Math.max(2, damage * 0.12));
          }
        }
      }
    }
  });

  it('whoever steps forward starts from the beginning', () => {
    for (const maneuver of MANEUVERS) {
      const foes = rematchTeam(REMATCH_IDS.find((one) => rematch(one).maneuver === maneuver)!).map((one) => ({ ...one, hp: 1 }));
      const state = { ...startBattle([tough('lancelynx', 90)], foes[0]!, { foe: 'rival', maneuver, reserve: foes.slice(1) }), foeGlory: 3 };
      const { state: after, events } = step(state, move(state, 'curtainCall'), middling);
      expect(types(events).at(-1)).toBe('nextFoe');
      expect(after.foeGlory).toBe(0);
      expect(omenOf(after.maneuver)?.shape).toBe(maneuver === 'guard' ? 'shield' : undefined);
      expect(hitBy(events, 'wild')).toBeUndefined();
    }
  });

  it('nobody else has heard of any of this', () => {
    const strange = new Set(['backsUp', 'charges', 'stumbles', 'bounces', 'turns', 'asks', 'solved', 'unsolved']);
    for (const foe of ['calm', 'saving', 'pact', 'rival', 'legend'] as const satisfies FoeStyle[]) {
      const rng = seededRng(3);
      let state = startBattle(grown(three(40), MIXED), createCreature('moosoleum', 44), { foe });
      expect(state).not.toHaveProperty('maneuver');
      for (let i = 0; i < 60 && !isOver(state); i++) {
        const { state: after, events } = step(state, playable(state, rng), rng);
        expect(types(events).filter((type) => strange.has(type))).toEqual([]);
        state = after;
      }
    }
  });
});

describe('who wins', () => {
  const rate = (id: RematchId, party: readonly Creature[], player: Player): number =>
    simulateTeams(party, rematchTeam(id, party), { foe: 'rival', maneuver: rematch(id).maneuver }, 80, player).winRate;
  const top = (id: RematchId): number => Math.max(...rematch(id).team.map(({ level }) => level));

  it.each(REMATCH_IDS)('%s: it takes reading, and thirty levels don’t replace it', (id) => {
    for (const more of [0, 30]) {
      const party = grown(three(top(id) + more), MIXED);
      const [reads, doesnt, neither] = (['attentive', 'careful', 'careless'] as const).map((player) => rate(id, party, player));
      expect(reads!, `+${more}`).toBeGreaterThan(doesnt! + 0.2);
      expect(reads!).toBeGreaterThan(0.35);
      expect(neither!).toBeLessThan(0.1);
    }
  });

  it.each(REMATCH_IDS)('%s: neither a legend nor one giant makes it impossible, or gets by without thinking', (id) => {
    const at = top(id);
    const legend = [createCreature('fafnirvana', 45), ...grown(three(at), MIXED).slice(1)];
    const uneven = grown([at + 12, at - 8, at - 10], MIXED);
    for (const party of [legend, uneven]) {
      expect(rate(id, party, 'attentive')).toBeGreaterThan(0.6);
      expect(rate(id, party, 'careless')).toBeLessThan(0.5);
    }
  });

  it('brings three who are as strong as you are, and never weaker than four levels below the laurel', () => {
    for (const id of REMATCH_IDS) {
      expect(rematchTeam(id)).toHaveLength(THREE);
      const laurel = Math.max(...challenger(id).team.map(({ level }) => level));
      expect(Math.max(...rematchTeam(id).map(({ level }) => level))).toBe(laurel - 4);
      const party = grown(three(80), MIXED);
      expect(Math.max(...rematchTeam(id, party).map(({ level }) => level))).toBe(partyReadiness(party));
      // It isn't about more health: they are exactly what you could have caught yourself.
      for (const foe of rematchTeam(id, party)) expect(foe.gifts).toEqual(teamOf(id, party)[0]!.gifts);
      const strongest = Array.from({ length: 6 }, () => createCreature('fafnirvana', 100));
      for (const { level } of rematchTeam(id, strongest)) expect(level).toBeLessThanOrEqual(100);
    }
  });
});

describe('at the Waterfall', () => {
  const upTo = (last: Flag, more: readonly Flag[] = []): Session => {
    const session = newSession();
    for (const flag of FLAGS.slice(0, FLAGS.indexOf(last) + 1)) session.flags[flag] = true;
    for (const flag of more) session.flags[flag] = true;
    session.party = grown([30, 29, 29, 28, 28, 28], [...MIXED, 'lancelynx', 'wickit', 'clockatoo']);
    return session;
  };
  const offers = (session: Session, id: RematchId) => (talkTo(id, session).choice?.options ?? []).filter(({ then }) => then === 'rematch');

  it('nobody mentions it before you have the laurel, and nobody insists after that', () => {
    for (const id of REMATCH_IDS) {
      const before = upTo('laboursSeen');
      expect(offers(before, id)).toEqual([]);
      const after = upTo('laboursSeen', [won(id)]);
      const talk = talkTo(id, after);
      expect(offers(after, id)).toHaveLength(1);
      // Saying no is what you get for pressing on, and the old duel is still there.
      expect(talk.choice!.options[0]!.then).toBeUndefined();
      expect(talk.choice!.options.map(({ then }) => then)).toEqual([undefined, 'duel', 'rematch']);
      expect(talk.choice!.prompt).toBe(en.challenges.keepers[id].offer);
      expect(offers(after, id)[0]!.lines).toEqual(en.challenges.keepers[id].rule);
      after.flags[bested(id)] = true;
      expect(talkTo(id, after).choice!.prompt).not.toBe(en.challenges.keepers[id].offer);
      expect(offers(after, id)).toHaveLength(1);
    }
  });

  it('the story never asks for it, and doesn’t count it either', () => {
    const done = upTo(FLAGS.at(-1)!);
    const without = structuredClone(done);
    for (const id of REMATCH_IDS) without.flags[bested(id)] = false;
    expect(objective(without)).toEqual(objective(done));
    expect(progressOf(without)).toEqual(progressOf(done));
  });

  it('an old save has never won one', () => {
    const { flags, ...rest } = upTo('laboursSeen');
    const old = Object.fromEntries(Object.entries(flags).filter(([flag]) => !flag.startsWith('bested')));
    const now = migrate({ ...rest, version: 24, flags: old })!;
    expect(now.version).toBe(newSession().version);
    expect(Object.keys(now.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
    expect(REMATCH_IDS.map((id) => now.flags[bested(id)])).toEqual([false, false, false]);
  });

  it('prizes are worth it, and nobody needs them', () => {
    for (const id of REMATCH_IDS) {
      const { points, items = {} } = rematch(id).prize;
      expect(points).toBe(2);
      // Something for the satchel that you have had before, so nobody is missing out on a thing that only exists here.
      expect(Object.keys(items)).toHaveLength(1);
      for (const item of Object.keys(items)) expect(Object.keys(nothing())).toContain(item);
    }
  });
});

describe('choosing three', () => {
  const party = () => grown([30, 29, 29, 28, 28], [...MIXED, 'lancelynx', 'wickit']);
  /** Presses these, one after the other, and writes down what the menu looked like. */
  const pressing = (...presses: (number | 'go' | undefined)[]) => {
    const seen: { prompt: string; focus: number; labels: string[]; open: unknown[] }[] = [];
    const choose = async (prompt: string, options: readonly { label: string; value: unknown; disabled?: boolean }[], { focus = 0 } = {}) => {
      const open = options.filter(({ disabled }) => !disabled).map(({ value }) => value);
      seen.push({ prompt, focus, labels: options.map(({ label }) => label), open });
      const next = presses.shift();
      expect(open).toContain(next);
      return next;
    };
    return { seen, ui: { choose } as unknown as Parameters<typeof chooseThree>[0] };
  };

  it('goes in the order you say, and lets you change your mind', async () => {
    const { ui, seen } = pressing(3, 0, 3, 4, 1, 'go');
    expect(await chooseThree(ui, party())).toEqual([0, 4, 1]);
    // With three it is one press to start, and the other two can't come any more.
    expect(seen.at(-1)!.open).toEqual([0, 1, 4, 'go', undefined]);
    expect(seen.at(-1)!.open[seen.at(-1)!.focus]).toBe('go');
    // Before that you stay where you are, so that nobody loses their place in the list.
    expect(seen[1]!.open[seen[1]!.focus]).toBe(3);
  });

  it('is off if you go back, and is satisfied with two if there are only two', async () => {
    expect(await chooseThree(pressing(0, undefined).ui, party())).toBeUndefined();
    const tired = party().map((creature, i) => (i % 2 ? { ...creature, hp: 0 } : creature)).slice(0, 4);
    expect(await chooseThree(pressing(2, 0, 'go').ui, tired)).toEqual([2, 0]);
  });

  it('says in words who is coming and what they hit with', () => {
    const menu = menuFor(party(), [2, 0], 3);
    expect(menu.map(({ aside }) => aside)).toEqual(['Second', undefined, 'Goes first', undefined, undefined, undefined, undefined]);
    for (const { detail } of menu.slice(0, 5)) expect(detail).toMatch(/Attack|Spirit/);
  });

  it('puts everybody back where they were', () => {
    const six = party();
    const back = [3, 0, 4].map((index) => ({ ...six[index]!, hp: 1 }));
    const after = backTogether(six, [3, 0, 4], back);
    expect(after.map(({ species }) => species)).toEqual(six.map(({ species }) => species));
    expect(after.map(({ hp }) => hp === 1)).toEqual([true, false, false, true, true]);
    expect(after[1]).toBe(six[1]);
  });
});

describe('what it says', () => {
  it('has a picture with a shape of its own for each of them, and none when there is nothing to see', () => {
    const omens = [ready, { kind: 'guard', closed: 'body', turns: 3 }, { kind: 'riddle', shows: 'moss', turns: 2 }].map((one) => omenOf(one as Maneuver)!);
    expect(new Set(omens.map(({ shape }) => shape)).size).toBe(3);
    expect(new Set(omens.map(({ sign }) => sign)).size).toBe(3);
    for (const quiet of [undefined, { ...ready, ready: false }, { kind: 'riddle', turns: 1 }] as (Maneuver | undefined)[]) expect(omenOf(quiet)).toBeUndefined();
  });

  it('names the threat and the answer, short enough for a card, in both languages', () => {
    for (const { challenges } of [en, italian]) {
      const { card, comes, was, says, keepers } = challenges;
      const cards = [card.charge(true, 2), card.charge(false, 2), card.guard('body', 3), card.guard('spirit', 1), card.riddle(undefined, 1), card.riddle('moss', 2)];
      for (const line of cards.flatMap((one) => one.split('\n'))) expect(line.length, line).toBeLessThanOrEqual(34);
      for (const one of cards) expect(one.split('\n').length).toBeLessThanOrEqual(2);
      expect(card.charge(true, 3)).toContain('3');
      expect(comes.charge(true, 3)).toContain('3');
      expect(comes.guard('body', 2, 2)).not.toBe(comes.guard('spirit', 2, 2));
      expect(new Set(Object.values(was)).size).toBe(Object.keys(was).length);
      expect(Object.keys(says).sort()).toEqual(Object.keys(was).sort());
      for (const id of REMATCH_IDS) expect(keepers[id].rule.length).toBeLessThanOrEqual(3);
    }
  });

  it('puts on a button exactly what a hit will do', () => {
    const state = { ...against('guard', 'grandfeather', [tough('lancelynx', 30)]), glory: 3 };
    const shut = movesOf(activeOf(state))[0]!;
    expect([verdict(state, shut, 0), verdict(state, shut, 2)]).toEqual(['shut', 'answers']);
    expect(verdict({ ...state, maneuver: { kind: 'guard', closed: 'body', turns: 1 } }, shut, 0)).toBeUndefined();
    expect([verdict({ ...state, maneuver: ready }, shut, 0), verdict({ ...state, maneuver: ready }, shut, 2)]).toEqual(['half', 'answers']);
    const { maneuver: _none, ...ordinary } = state;
    expect(verdict(ordinary, shut, 3)).toBeUndefined();
  });
});
