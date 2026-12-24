import { describe, expect, it } from 'vitest';
import { canDo, startBattle, step } from '../src/core/battle.ts';
import { rollEncounter } from '../src/core/encounter.ts';
import { createCreature, damage, gainXp, recruitChance, statsOf } from '../src/core/formulas.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { seededRng } from '../src/core/rng.ts';
import { MOVES } from '../src/data/creatures.ts';

const cat = (level = 5) => createCreature('parcelot', level);
const always = () => 0; // hits, minimum damage, every offer accepted
const never = () => 0.999; // misses anything below 100%, every offer refused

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
