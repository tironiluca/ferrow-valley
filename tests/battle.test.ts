import { describe, expect, it } from 'vitest';
import { canDo, startBattle, step } from '../src/core/battle.ts';
import { canSendHome } from '../src/core/team.ts';
import { rollEncounter } from '../src/core/encounter.ts';
import { changeOf, createCreature, damage, evolve, gainXp, MAX_LEVEL, movesOf, recruitChance, statsOf, train } from '../src/core/formulas.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { seededRng } from '../src/core/rng.ts';
import { MOVES } from '../src/data/creatures.ts';

const cat = (level = 5) => createCreature('parcelot', level);
const always = () => 0; // hits, minimum damage, every offer accepted
const never = () => 0.999; // misses anything below 100%, every offer refused

describe('opponents of chapter two', () => {
  const nudge = { type: 'move', index: 1 } as const;

  it('save up in plain sight, and the big hit comes on the third turn', () => {
    let state = startBattle([createCreature('gableback', 20)], createCreature('weirling', 9), { foe: 'saving' });
    const spent: number[] = [];
    for (let i = 0; i < 4; i++) {
      const seen = state.foeStamps;
      // Healing, so that the fight lasts long enough to see it start again.
      const turn = step(state, { type: 'move', index: 2 }, never);
      const hit = turn.events.find((e) => e.type === 'attack' && e.side === 'wild');
      spent.push(hit?.type === 'attack' ? hit.stamps : -1);
      // Whatever it uses was on the card before you chose.
      if (spent.at(-1)! > 0) expect(seen).toBe(3);
      state = turn.state;
    }
    expect(spent).toEqual([0, 0, 3, 0]);
  });

  it('step forward one after the other, and the next one does not hit you on the way in', () => {
    const [first, ...reserve] = ['thatchling', 'weirling'].map((id) => ({ ...createCreature(id as 'thatchling', 8), hp: 1 }));
    const one = step(startBattle([cat(15)], first!, { foe: 'contract', reserve }), nudge, always);
    expect(one.state).toMatchObject({ phase: 'choose', wild: { species: 'weirling' }, reserve: [] });
    expect(one.events.at(-1)).toMatchObject({ type: 'nextFoe', creature: { species: 'weirling' } });
    expect(one.events.some((e) => e.type === 'attack' && e.side === 'wild')).toBe(false);
    expect(one.events.some((e) => e.type === 'xp')).toBe(true);
    const two = step(one.state, nudge, always);
    expect(two.state.phase).toBe('won');
    expect(two.events.some((e) => e.type === 'found')).toBe(false);
  });

  it('never boost, never improvise and cannot be recruited while under contract', () => {
    let state = startBattle([createCreature('gableback', 20)], createCreature('sootkit', 10), { foe: 'contract' });
    expect(canDo(state, { type: 'offer', offer: 'rest' })).toBe(false);
    const rng = seededRng(5);
    for (let i = 0; i < 3; i++) {
      const { state: next, events } = step(state, { type: 'move', index: 2 }, rng);
      const attack = events.find((e) => e.type === 'attack' && e.side === 'wild');
      expect(attack).toMatchObject({ move: { id: 'brushOff' }, stamps: 0 });
      state = next;
    }
  });

  it('can be answered: digging in goes first and softens one hit, going up the flue beats anybody to it', () => {
    const wild = createCreature('lampyre', 9);
    const lost = (index: number) => {
      const start = startBattle([createCreature('tarmole', 9)], wild);
      return start.party[0]!.hp - step(start, { type: 'move', index }, always).state.party[0]!.hp;
    };
    expect(lost(2)).toBeLessThan(lost(1) * 0.5);
    const dug = step(startBattle([createCreature('tarmole', 9)], wild), { type: 'move', index: 2 }, always);
    expect(dug.events.map((e) => e.type).slice(0, 2)).toEqual(['attack', 'brace']);
    expect(dug.state.braced.ally).toBe(false);
    expect(canDo(startBattle([createCreature('tarmole', 9)], wild), { type: 'move', index: 2, stamps: 1 })).toBe(false);

    const sweep = step(startBattle([createCreature('sootkit', 9)], createCreature('smokestoat', 20)), { type: 'move', index: 2 }, always);
    expect(sweep.events[0]).toMatchObject({ type: 'attack', side: 'ally' });
  });
});

describe('battle', () => {
  it('is reproducible from a seed and never mutates its input', () => {
    const start = startBattle([cat()], createCreature('wickit', 4));
    const snapshot = structuredClone(start);
    const a = step(start, { type: 'move', index: 0 }, seededRng(7));
    const b = step(start, { type: 'move', index: 0 }, seededRng(7));
    expect(a).toEqual(b);
    expect(start).toEqual(snapshot);
  });

  it('lets the faster creature go first', () => {
    const { events } = step(startBattle([cat()], createCreature('wickit', 5)), { type: 'move', index: 1 }, always);
    expect(events[0]).toMatchObject({ type: 'attack', side: 'wild' });
  });

  it('gives a fainted creature no last attack', () => {
    const wild = { ...createCreature('thatchling', 3), hp: 1 };
    const { state, events } = step(startBattle([cat()], wild), { type: 'move', index: 0 }, always);
    expect(state.phase).toBe('won');
    expect(events.filter((e) => e.type === 'attack')).toHaveLength(1);
  });

  it('forces a free switch when a party member faints, and is lost when nobody is left', () => {
    const weak = { ...cat(), hp: 1 };
    const wild = createCreature('weirling', 5);
    const two = step(startBattle([weak, createCreature('thatchling', 4)], wild), { type: 'offer', offer: 'meal' }, never);
    // `never` also makes the wild creature pick its 100% accurate move.
    expect(two.state.phase).toBe('mustSwitch');
    expect(canDo(two.state, { type: 'move', index: 0 })).toBe(false);
    const after = step(two.state, { type: 'switch', index: 1 }, never);
    expect(after.state.phase).toBe('choose');
    expect(after.events).toHaveLength(1);

    const one = step(startBattle([weak], wild), { type: 'offer', offer: 'meal' }, never);
    expect(one.state.phase).toBe('lost');
  });

  it('adds a recruit to the party, keeps its wounds, and still pays XP', () => {
    const wild = { ...createCreature('thatchling', 4, 'rest'), hp: 9 };
    const { state, events } = step(startBattle([cat()], wild), { type: 'offer', offer: 'rest' }, always);
    expect(state.phase).toBe('recruited');
    expect(state.party[1]).toMatchObject({ species: 'thatchling', hp: 9 });
    expect(events.some((e) => e.type === 'xp')).toBe(true);
  });

  it('refuses illegal actions', () => {
    const twoCats = startBattle([cat()], cat());
    expect(canDo(twoCats, { type: 'offer', offer: 'rest' })).toBe(false);
    expect(() => step(twoCats, { type: 'switch', index: 0 }, always)).toThrow(/Illegal/);
  });
});

describe('letters', () => {
  const wild = createCreature('thatchling', 4, 'rest');

  it('are used up by every attempt, and you cannot offer without one', () => {
    const start = startBattle([cat()], wild, { letters: { plain: 1, express: 0, gold: 0 } });
    const { state } = step(start, { type: 'offer', offer: 'rest' }, never);
    expect(state.letters.plain).toBe(0);
    expect(canDo(state, { type: 'offer', offer: 'rest' })).toBe(false);
    expect(canDo(state, { type: 'offer', offer: 'rest', letter: 'gold' })).toBe(false);
  });

  it('come back as a reward for winning', () => {
    const { state, events } = step(startBattle([cat()], { ...wild, hp: 1 }), { type: 'move', index: 0 }, always);
    expect(events.at(-1)).toEqual({ type: 'found', letter: 'express' });
    expect(state.letters.express).toBe(1);
  });

  it('matter: gold beats express beats plain', () => {
    const chance = (letter: 'plain' | 'express' | 'gold') => recruitChance({ ...wild, hp: 25 }, 'rest', 0, NO_MODIFIERS, letter);
    expect(chance('gold')).toBeGreaterThan(chance('express'));
    expect(chance('express')).toBeGreaterThan(chance('plain'));
  });

  it('show honest suspense: more beats means the roll really was closer', () => {
    const beats = (roll: number) => {
      const event = step(startBattle([cat()], wild), { type: 'offer', offer: 'rest' }, () => roll).events[0]!;
      return event.type === 'offer' ? event.beats : -1;
    };
    expect([beats(0), beats(0.2), beats(0.6), beats(0.95)]).toEqual([3, 2, 1, 0]);
  });

  it('are not needed for somebody who already works with you, grown up or at home', () => {
    for (const known of ['thatchling', 'gableback'] as const) {
      expect(canDo(startBattle([cat()], wild, { known: [known] }), { type: 'offer', offer: 'rest' })).toBe(false);
    }
    expect(canDo(startBattle([cat()], wild, { known: ['weirwolf'] }), { type: 'offer', offer: 'rest' })).toBe(true);
  });
});

describe('growing up', () => {
  it('gives one training point per level, worth something in one stat only', () => {
    const { creature } = gainXp(cat(), 50);
    expect(creature.points).toBe(1);
    const trained = train(creature, 'speed');
    expect(statsOf(trained).speed).toBeGreaterThan(statsOf(creature).speed);
    expect(statsOf(trained).attack).toBe(statsOf(creature).attack);
    expect(train(trained, 'speed')).toEqual(trained);
  });

  it('stops at the maximum level', () => {
    const { creature } = gainXp(cat(MAX_LEVEL - 1), 100_000);
    expect(creature).toMatchObject({ level: MAX_LEVEL, xp: 0 });
  });

  it('evolves at the right level and keeps level, training and wounds', () => {
    const young = { ...createCreature('thatchling', 7), hp: 10, training: { attack: 2, defence: 0, speed: 0 } };
    expect(changeOf(createCreature('thatchling', 6))).toBeUndefined();
    expect(changeOf(young)).toEqual({ kind: 'evolve', into: 'gableback' });
    const grown = evolve(young, 'gableback');
    expect(grown).toMatchObject({ level: 7, training: { attack: 2 } });
    expect(statsOf(grown).hp - grown.hp).toBe(statsOf(young).hp - young.hp);
    expect(evolve({ ...young, hp: 0 }, 'gableback').hp).toBe(0);
  });

  it('replaces the starter move instead of adding a fourth button', () => {
    expect(movesOf(cat(9))).toContain(MOVES.specialDelivery);
    expect(movesOf(cat(9))).not.toContain(MOVES.hotStamp);
  });

  it('never leaves you travelling with nobody on their feet', () => {
    const fainted = { ...cat(), hp: 0 };
    const [roofer, lamp] = [createCreature('thatchling', 5), createCreature('wickit', 5)];
    expect(canSendHome(roofer, [fainted, roofer])).toBe(false);
    expect(canSendHome(roofer, [fainted, roofer, lamp])).toBe(true);
    expect(canSendHome(fainted, [fainted, roofer])).toBe(false);
  });

  it('is something Parcelot refuses', () => {
    expect(changeOf(cat(10))).toEqual({ kind: 'refuse' });
  });
});

describe('stamps', () => {
  const start = () => ({ ...startBattle([cat()], createCreature('thatchling', 5)), stamps: 3 });

  it('gains one per turn, but not on a turn where you spend', () => {
    expect(step(start(), { type: 'move', index: 1 }, never).state.stamps).toBe(4);
    expect(step(start(), { type: 'move', index: 1, stamps: 2 }, never).state.stamps).toBe(1);
  });

  it('never goes over the limit or spends what you do not have', () => {
    expect(step({ ...start(), stamps: 5 }, { type: 'move', index: 1 }, never).state.stamps).toBe(5);
    expect(canDo({ ...start(), stamps: 1 }, { type: 'move', index: 0, stamps: 2 })).toBe(false);
    expect(canDo({ ...start(), stamps: 5 }, { type: 'move', index: 0, stamps: 4 })).toBe(false);
  });

  it('makes hits harder and offers more convincing', () => {
    const wild = { ...createCreature('thatchling', 5, 'rest'), hp: 17 };
    expect(damage(cat(), wild, MOVES.nudge, 0.5, 3)).toBeGreaterThan(damage(cat(), wild, MOVES.nudge, 0.5) * 1.8);
    expect(recruitChance(wild, 'rest', 3)).toBeGreaterThan(recruitChance(wild, 'rest') * 1.6);
  });
});

describe('signature moves', () => {
  const at = (species: Parameters<typeof createCreature>[0], level: number) => createCreature(species, level);

  it('unlock by level and are announced once', () => {
    const almost = { ...cat(5), xp: 49 };
    const { events } = step(startBattle([almost], { ...at('thatchling', 3), hp: 1 }), { type: 'move', index: 0 }, always);
    expect(events.find((e) => e.type === 'xp')).toMatchObject({ levels: 1, learned: [MOVES.sortPost] });
  });

  it('Sort the Post fills your stamps and cannot be boosted itself', () => {
    const start = startBattle([at('parcelot', 6)], at('thatchling', 3));
    expect(step(start, { type: 'move', index: 2 }, never).state.stamps).toBe(5);
    expect(canDo(start, { type: 'move', index: 2, stamps: 1 })).toBe(false);
  });

  it('Patch Up heals without going over the maximum', () => {
    const hurt = { ...at('thatchling', 5), hp: 20 };
    const { events } = step(startBattle([hurt], at('wickit', 3)), { type: 'move', index: 2 }, never);
    const before = events.find((e) => e.type === 'hit');
    const heal = events.find((e) => e.type === 'heal');
    expect(heal!.hp).toBeGreaterThan(before!.hp);
    const healthy = step(startBattle([at('thatchling', 5)], at('wickit', 3)), { type: 'move', index: 2, stamps: 1 }, never);
    expect(healthy.state.party[0]!.hp).toBeLessThanOrEqual(statsOf(at('thatchling', 5)).hp);
  });

  it('Floodgate spoils exactly one enemy roll', () => {
    // Weirling 9 outspeeds Thatchling 3: jinx lands first, then the reply uses it up.
    const { state, events } = step(startBattle([at('weirling', 9)], at('thatchling', 3)), { type: 'move', index: 2 }, seededRng(3));
    expect(events.some((e) => e.type === 'jinx')).toBe(true);
    expect(state.jinxed.wild).toBe(false);
  });
});

describe('formulas', () => {
  it('rewards both sparring and paying attention when recruiting', () => {
    const fresh = createCreature('weirling', 5, 'meal');
    const tired = { ...fresh, hp: 4 };
    expect(recruitChance(tired, 'meal')).toBeGreaterThan(0.75);
    expect(recruitChance(tired, 'rest')).toBeLessThan(0.35);
    expect(recruitChance(fresh, 'meal')).toBeLessThan(0.2);
  });

  it('applies the element triangle', () => {
    const hit = (target: 'thatchling' | 'weirling') => damage(cat(), createCreature(target, 5), MOVES.hotStamp, 0.5);
    expect(hit('thatchling')).toBeGreaterThan(hit('weirling') * 2);
  });

  it('levels up through several levels at once and never loses HP', () => {
    const hurt = { ...cat(), hp: 10 };
    const { creature, levels } = gainXp(hurt, 50 + 60);
    expect(levels).toBe(2);
    expect(creature.level).toBe(7);
    expect(creature.hp).toBe(10 + statsOf(creature).hp - statsOf(hurt).hp);
  });

  it('guarantees some quiet steps after a battle', () => {
    expect(rollEncounter(4, NO_MODIFIERS, always)).toBe(false);
    expect(rollEncounter(5, NO_MODIFIERS, always)).toBe(true);
  });
});
