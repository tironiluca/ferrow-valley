import { describe, expect, it } from 'vitest';
import { canDo, chanceOfYes, startBattle, step, vowOdds, type BattleState } from '../src/core/battle.ts';
import { canSendHome } from '../src/core/team.ts';
import { rollEncounter } from '../src/core/encounter.ts';
import { changeOf, createCreature, damage, dodgeChance, evolve, gainXp, guardAgainst, luckyChance, MAX_LEVEL, recruitChance, softSpot, statsOf, xpToNext } from '../src/core/formulas.ts';
import { untrained } from '../src/core/practice.ts';
import { moveOf, movesOf } from '../src/core/moves.ts';
import { NO_MODIFIERS, type Modifiers } from '../src/core/modifiers.ts';
import { seededRng } from '../src/core/rng.ts';
import { WANTS, type Creature, type MoveId, type SpeciesId, type TrainedStat, type VowKind, type Want } from '../src/core/types.ts';
import { MOVES, SPECIES, VOWS } from '../src/data/creatures.ts';
import { nothing } from '../src/data/items.ts';
import { en } from '../src/text/en.ts';
import { it as italian } from '../src/text/it.ts';

const cat = (level = 5) => createCreature('lancelynx', level);
const always = () => 0; // hits, lucky, minimum damage, every offer accepted
const never = () => 0.999; // misses anything below 100%, never lucky, every offer refused
/** Sets the button by its name, so the tests don't depend on the order of the menu. */
const use = (creature: Creature, id: MoveId, glory = 0) => ({ type: 'move', index: movesOf(creature).findIndex((m) => m.id === id), glory }) as const;
/** Lancelynx does the talking. */
const chanceOf = (wild: Creature, offer: Want, ...rest: [number?, Parameters<typeof recruitChance>[4]?, Parameters<typeof recruitChance>[5]?]) => recruitChance(cat(), wild, offer, ...rest);

describe('opponents of chapter two', () => {
  const nudge = { type: 'move', index: 1 } as const;

  it('save up in plain sight, and the big hit comes on the third turn', () => {
    let state = startBattle([createCreature('gableback', 20)], { ...createCreature('weirling', 9), hp: 900 }, { foe: 'saving' });
    const spent: number[] = [];
    for (let i = 0; i < 4; i++) {
      const seen = state.foeGlory;
      // Healing, so that the fight lasts long enough to see it start again.
      const turn = step(state, { type: 'move', index: 2 }, never);
      const hit = turn.events.find((e) => e.type === 'attack' && e.side === 'wild');
      spent.push(hit?.type === 'attack' ? hit.glory : -1);
      // Whatever it uses was on the card before you chose.
      if (spent.at(-1)! > 0) expect(seen).toBe(3);
      state = turn.state;
    }
    expect(spent).toEqual([0, 0, 3, 0]);
  });

  it('step forward one after the other, and the next one does not hit you on the way in', () => {
    const [first, ...reserve] = ['thatchling', 'weirling'].map((id) => ({ ...createCreature(id as 'thatchling', 8), hp: 1 }));
    const one = step(startBattle([cat(15)], first!, { foe: 'pact', reserve }), nudge, always);
    expect(one.state).toMatchObject({ phase: 'choose', wild: { species: 'weirling' }, reserve: [] });
    expect(one.events.at(-1)).toMatchObject({ type: 'nextFoe', creature: { species: 'weirling' } });
    expect(one.events.some((e) => e.type === 'attack' && e.side === 'wild')).toBe(false);
    expect(one.events.some((e) => e.type === 'xp')).toBe(true);
    const two = step(one.state, nudge, always);
    expect(two.state.phase).toBe('won');
    expect(two.events.some((e) => e.type === 'found')).toBe(false);
  });

  it('never boost, never improvise and cannot be recruited while bound by a pact', () => {
    let state = startBattle([createCreature('gableback', 20)], createCreature('sootkit', 10), { foe: 'pact', items: { biscuit: 1, apple: 1 } });
    for (const item of ['biscuit', 'apple'] as const) expect(canDo(state, { type: 'item', item })).toBe(false);
    expect(canDo(state, { type: 'offer', offer: 'rest' })).toBe(false);
    const rng = seededRng(5);
    for (let i = 0; i < 3; i++) {
      const { state: next, events } = step(state, { type: 'move', index: 2 }, rng);
      const attack = events.find((e) => e.type === 'attack' && e.side === 'wild');
      expect(attack).toMatchObject({ move: { id: 'brushOff' }, glory: 0 });
      state = next;
    }
  });

  it('can be answered: digging in goes first and softens one hit, going up the flue beats anybody to it', () => {
    const mole = createCreature('tarmole', 9);
    const start = startBattle([mole], createCreature('lampyre', 9));
    const lost = (id: MoveId) => mole.hp - step(start, use(mole, id), always).state.party[0]!.hp;
    expect(lost('digIn')).toBeLessThan(lost('nudge') * 0.5);
    const dug = step(start, use(mole, 'digIn'), always);
    expect(dug.events.map((e) => e.type).slice(0, 2)).toEqual(['attack', 'brace']);
    expect(dug.state.braced.ally).toBe(false);
    expect(canDo({ ...start, glory: 3 }, use(mole, 'digIn', 1))).toBe(false);

    const kit = createCreature('sootkit', 9);
    const sweep = step(startBattle([kit], createCreature('smokestoat', 20)), use(kit, 'upTheFlue'), always);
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
    const wild = createCreature('weirling', 9);
    const two = step(startBattle([weak, createCreature('thatchling', 4)], wild), { type: 'offer', offer: 'meal' }, never);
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
    const twoCats = startBattle([cat()], cat(), { foe: 'pact' });
    expect(canDo(twoCats, { type: 'offer', offer: 'rest' })).toBe(false);
    expect(() => step(twoCats, { type: 'switch', index: 0 }, always)).toThrow(/Illegal/);
  });
});

describe('vows', () => {
  const wild = createCreature('thatchling', 4, 'rest');

  it('are used up by every attempt, and you cannot offer without one', () => {
    const start = startBattle([cat()], wild, { vows: { plain: 1, solemn: 0, gold: 0 } });
    const { state } = step(start, { type: 'offer', offer: 'rest' }, never);
    expect(state.vows.plain).toBe(0);
    expect(canDo(state, { type: 'offer', offer: 'rest' })).toBe(false);
    expect(canDo(state, { type: 'offer', offer: 'rest', vow: 'gold' })).toBe(false);
  });

  it('come back as a reward for winning', () => {
    const { state, events } = step(startBattle([cat()], { ...wild, hp: 1 }), { type: 'move', index: 0 }, always);
    expect(events).toContainEqual({ type: 'found', vow: 'solemn' });
    expect(state.vows.solemn).toBe(1);
  });

  it('matter: gold beats solemn beats plain', () => {
    const chance = (vow: 'plain' | 'solemn' | 'gold') => chanceOf({ ...wild, hp: 25 }, 'rest', 0, NO_MODIFIERS, vow);
    expect(chance('gold')).toBeGreaterThan(chance('solemn'));
    expect(chance('solemn')).toBeGreaterThan(chance('plain'));
  });

  it('show honest suspense: more beats means the roll really was closer', () => {
    const beats = (roll: number) => {
      const event = step(startBattle([cat()], wild), { type: 'offer', offer: 'rest' }, () => roll).events[0]!;
      return event.type === 'offer' ? event.beats : -1;
    };
    expect([beats(0), beats(0.25), beats(0.6), beats(0.95)]).toEqual([3, 2, 1, 0]);
  });

  it('work on somebody you already know, because the second one may be the better one', () => {
    const { state } = step(startBattle([cat(), createCreature('thatchling', 5)], wild), { type: 'offer', offer: 'rest' }, always);
    expect(state.phase).toBe('recruited');
  });
});

describe('growing up', () => {
  it('raises every stat with every level, and one of them takes a leap that nobody chose', () => {
    const { creature, leaps } = gainXp(cat(), xpToNext(5), seededRng(1));
    expect(leaps).toHaveLength(1);
    const [leap] = leaps;
    const plain = statsOf({ ...creature, training: untrained() });
    expect(statsOf(creature)[leap!]).toBeGreaterThan(plain[leap!]);
    expect({ ...statsOf(creature), [leap!]: 0 }).toEqual({ ...plain, [leap!]: 0 });
    for (const [stat, now] of Object.entries(statsOf(creature))) expect(now, stat).toBeGreaterThan(statsOf(cat())[stat as 'hp']);
  });

  it('never gives two of a kind the same childhood, but the same dice always give the same one', () => {
    const raise = (seed: number) => gainXp(createCreature('wickit', 5), 5000, seededRng(seed)).creature;
    expect(raise(1)).toEqual(raise(1));
    expect(new Set([1, 2, 3, 4, 5, 6].map((seed) => JSON.stringify(raise(seed).training))).size).toBeGreaterThan(4);
  });

  it('stops at the maximum level', () => {
    const { creature } = gainXp(cat(MAX_LEVEL - 1), 100_000, seededRng(1));
    expect(creature).toMatchObject({ level: MAX_LEVEL, xp: 0 });
  });

  it('evolves at the right level and keeps level, leaps and wounds', () => {
    const young = { ...createCreature('thatchling', 7), hp: 10, training: { ...untrained(), attack: 2 } };
    expect(changeOf(createCreature('thatchling', 6))).toBeUndefined();
    expect(changeOf(young)).toEqual({ kind: 'evolve', into: 'gableback' });
    const grown = evolve(young, 'gableback');
    expect(grown).toMatchObject({ level: 7, training: { attack: 2 } });
    expect(statsOf(grown).hp - grown.hp).toBe(statsOf(young).hp - young.hp);
    expect(evolve({ ...young, hp: 0 }, 'gableback').hp).toBe(0);
  });

  it('happens twice, for everybody who is part of a family', () => {
    const middle = createCreature('gableback', SPECIES.gableback.evolution!.level);
    expect(changeOf(middle)).toEqual({ kind: 'evolve', into: 'mansaurd' });
    expect(changeOf(evolve(middle, 'mansaurd'))).toBeUndefined();
  });

  it('replaces the starter move instead of adding another button', () => {
    const grown = gainXp(cat(8), xpToNext(8), seededRng(1)).creature;
    expect(grown).toMatchObject({ level: 9, offered: [] });
    expect(grown.moves).toEqual(['grandFinale', ...cat(8).moves.slice(1)]);
  });

  it('never leaves you travelling with nobody on their feet', () => {
    const fainted = { ...cat(), hp: 0 };
    const [roofer, lamp] = [createCreature('thatchling', 5), createCreature('wickit', 5)];
    expect(canSendHome(roofer, [fainted, roofer])).toBe(false);
    expect(canSendHome(roofer, [fainted, roofer, lamp])).toBe(true);
    expect(canSendHome(fainted, [fainted, roofer])).toBe(false);
  });

  it('is something Lancelynx refuses', () => {
    expect(changeOf(cat(10))).toEqual({ kind: 'refuse' });
  });
});

describe('glory', () => {
  const start = () => ({ ...startBattle([cat()], createCreature('thatchling', 5)), glory: 3 });

  it('gains one per turn, but not on a turn where you spend', () => {
    expect(step(start(), { type: 'move', index: 1 }, never).state.glory).toBe(4);
    expect(step(start(), { type: 'move', index: 1, glory: 2 }, never).state.glory).toBe(1);
  });

  it('never goes over the limit or spends what you do not have', () => {
    expect(step({ ...start(), glory: 5 }, { type: 'move', index: 1 }, never).state.glory).toBe(5);
    expect(canDo({ ...start(), glory: 1 }, { type: 'move', index: 0, glory: 2 })).toBe(false);
    expect(canDo({ ...start(), glory: 5 }, { type: 'move', index: 0, glory: 4 })).toBe(false);
  });

  it('makes hits harder and offers more convincing', () => {
    const wild = { ...createCreature('thatchling', 5, 'rest'), hp: 17 };
    expect(damage(cat(), wild, moveOf('burningZeal', 'lancelynx'), 0.5, 3)).toBeGreaterThan(damage(cat(), wild, moveOf('burningZeal', 'lancelynx'), 0.5) * 1.8);
    expect(chanceOf(wild, 'rest', 3)).toBeGreaterThan(chanceOf(wild, 'rest') * 1.6);
  });
});

describe('signature moves', () => {
  const at = (species: Parameters<typeof createCreature>[0], level: number) => createCreature(species, level);

  it('unlock by level and are announced once', () => {
    const almost = { ...cat(5), xp: xpToNext(5) - 1 };
    const { events } = step(startBattle([almost], { ...at('thatchling', 3), hp: 1 }), { type: 'move', index: 0 }, always);
    expect(events.find((e) => e.type === 'xp')).toMatchObject({ levels: 1, learned: [MOVES.heroicPose] });
  });

  it('Heroic Pose fills your glory and cannot be boosted itself', () => {
    const start = startBattle([cat(6)], at('thatchling', 3));
    expect(step(start, use(cat(6), 'heroicPose'), never).state.glory).toBe(5);
    expect(canDo(start, use(cat(6), 'heroicPose', 1))).toBe(false);
  });

  it('Patch Up heals without going over the maximum', () => {
    const hurt = { ...at('thatchling', 5), hp: 20 };
    const { events } = step(startBattle([hurt], at('wickit', 3)), use(hurt, 'patchUp'), always);
    const before = events.find((e) => e.type === 'hit');
    const heal = events.find((e) => e.type === 'heal');
    expect(heal!.hp).toBeGreaterThan(before!.hp);
    const healthy = step(startBattle([at('thatchling', 5)], at('wickit', 3)), use(hurt, 'patchUp', 1), never);
    expect(healthy.state.party[0]!.hp).toBeLessThanOrEqual(statsOf(at('thatchling', 5)).hp);
  });

  it('Floodgate spoils exactly one enemy roll', () => {
    // Weirling 9 outspeeds Thatchling 3: jinx lands first, then the reply uses it up.
    const { state, events } = step(startBattle([at('weirling', 9)], at('thatchling', 3)), use(at('weirling', 9), 'floodgate'), seededRng(3));
    expect(events.some((e) => e.type === 'jinx')).toBe(true);
    expect(state.jinxed.wild).toBe(false);
  });
});

describe('formulas', () => {
  it('rewards both sparring and paying attention when recruiting', () => {
    const fresh = createCreature('weirling', 5, 'meal');
    const tired = { ...fresh, hp: 4 };
    expect(chanceOf(tired, 'meal')).toBeGreaterThan(0.75);
    expect(chanceOf(tired, 'rest')).toBeLessThan(0.35);
    expect(chanceOf(fresh, 'meal')).toBeLessThan(0.2);
  });

  it('applies the element triangle', () => {
    const hit = (target: 'thatchling' | 'weirling') => damage(cat(), createCreature(target, 5), moveOf('burningZeal', 'lancelynx'), 0.5);
    expect(hit('thatchling')).toBeGreaterThan(hit('weirling') * 2);
  });

  it('levels up through several levels at once and never loses HP', () => {
    const hurt = { ...cat(), hp: 10 };
    const { creature, levels } = gainXp(hurt, xpToNext(5) + xpToNext(6), seededRng(1));
    expect(levels).toBe(2);
    expect(creature.level).toBe(7);
    expect(creature.hp).toBe(10 + statsOf(creature).hp - statsOf(hurt).hp);
  });

  it('guarantees some quiet steps after a battle', () => {
    expect(rollEncounter(4, NO_MODIFIERS, always)).toBe(false);
    expect(rollEncounter(5, NO_MODIFIERS, always)).toBe(true);
  });
});

describe('the seven stats', () => {
  const trained = (species: SpeciesId, stat: TrainedStat, points = 10) => {
    const creature = createCreature(species, 9);
    return { ...creature, training: { ...creature.training, [stat]: points } };
  };
  const plain = (species: SpeciesId) => createCreature(species, 9);
  const average = (a: Creature, b: Creature, id: MoveId) => damage(a, b, moveOf(id, a.species), 0.5);

  it('come in pairs: Attack meets Defence, Spirit meets Resolve', () => {
    const [me, you] = [plain('lancelynx'), plain('gableback')];
    const byBody = (Object.keys(MOVES) as MoveId[]).find((id) => MOVES[id].by === 'body' && MOVES[id].power >= 70 && !MOVES[id].effect)!;
    const bySpirit = (Object.keys(MOVES) as MoveId[]).find((id) => MOVES[id].by === 'spirit' && MOVES[id].power >= 70 && !MOVES[id].effect)!;
    expect(average(trained('lancelynx', 'attack'), you, byBody)).toBeGreaterThan(average(me, you, byBody));
    expect(average(trained('lancelynx', 'attack'), you, bySpirit)).toBe(average(me, you, bySpirit));
    expect(average(trained('lancelynx', 'spirit'), you, bySpirit)).toBeGreaterThan(average(me, you, bySpirit));
    expect(average(me, trained('gableback', 'defence'), byBody)).toBeLessThan(average(me, you, byBody));
    expect(average(me, trained('gableback', 'defence'), bySpirit)).toBe(average(me, you, bySpirit));
    expect(average(me, trained('gableback', 'resolve'), bySpirit)).toBeLessThan(average(me, you, bySpirit));
  });

  it('Speed also dodges, but not forever, and Luck works in both directions', () => {
    const [me, you] = [plain('lancelynx'), plain('lancelynx')];
    expect(dodgeChance(me, you)).toBe(0);
    expect(dodgeChance(me, trained('lancelynx', 'speed'))).toBeGreaterThan(0.1);
    expect(dodgeChance(me, trained('lancelynx', 'speed', 90))).toBe(0.2);
    expect(luckyChance(trained('lancelynx', 'luck'), you)).toBeGreaterThan(luckyChance(me, you));
    expect(luckyChance(me, trained('lancelynx', 'luck'))).toBeLessThan(luckyChance(me, you));
  });

  it('Charm is for talking, and Resolve is for not listening', () => {
    const wild = { ...createCreature('thatchling', 9, 'rest'), hp: 15 };
    expect(recruitChance(trained('lancelynx', 'charm'), wild, 'rest')).toBeGreaterThan(recruitChance(plain('lancelynx'), wild, 'rest'));
    const stubborn = { ...trained('thatchling', 'resolve'), hp: 15, want: 'rest' as const };
    expect(recruitChance(plain('lancelynx'), stubborn, 'rest')).toBeLessThan(recruitChance(plain('lancelynx'), wild, 'rest'));
  });

  it('piercing moves look for the weaker guard, and the hint on the card names the same one', () => {
    for (const id of Object.keys(SPECIES) as SpeciesId[]) {
      const creature = plain(id);
      expect([undefined, guardAgainst(moveOf('canOpener', id), creature)], id).toContain(softSpot(creature));
    }
  });
});

describe('moves with a trick', () => {
  const hitOn = (events: ReturnType<typeof step>['events'], target: 'ally' | 'wild') => events.find((e) => e.type === 'hit' && e.target === target);
  /** A creature that knows the move, whatever level that takes. */
  const knows = (id: MoveId): Creature => {
    for (const species of Object.keys(SPECIES) as SpeciesId[]) {
      const entry = SPECIES[species].moves.find((m) => m.id === id);
      if (entry) return createCreature(species, Math.max(entry.level, 8));
    }
    throw new Error(`Nobody knows ${id}`);
  };
  const tank = () => createCreature('mansaurd', 20);

  it('a marked creature takes a lucky hit next, exactly once', () => {
    const me = { ...knows('redInk'), hp: 900 };
    const first = step(startBattle([me], tank()), use(me, 'redInk'), () => 0.6);
    expect(first.state.marked.wild).toBe(true);
    const second = step({ ...first.state, wild: tank() }, use(me, 'redInk'), () => 0.6);
    expect(hitOn(first.events, 'wild')).toMatchObject({ lucky: false });
    expect(hitOn(second.events, 'wild')).toMatchObject({ lucky: true });
  });

  it('draining gives back half of what it took', () => {
    const me = { ...createCreature(knows('condolences').species, 20), hp: 9 };
    const slow = { ...createCreature('thatchling', 3), hp: 500 };
    const { events } = step(startBattle([me], slow), use(me, 'condolences'), always);
    const hit = hitOn(events, 'wild');
    if (hit?.type !== 'hit') throw new Error('It should have hit');
    expect(events).toContainEqual({ type: 'heal', side: 'ally', hp: 9 + Math.ceil((500 - hit.hp) / 2), drained: MOVES.condolences.element });
  });

  it('puppy eyes make the next vow go down better, and only the next one', () => {
    const me = knows('puppyEyes');
    const wild = { ...createCreature('mansaurd', 20, 'rest'), hp: 60 };
    const { state } = step(startBattle([me], wild), use(me, 'puppyEyes'), never);
    expect(state.swayed).toBeGreaterThan(1);
    expect(step(state, { type: 'offer', offer: 'rest' }, never).state.swayed).toBe(1);
  });
});

describe('what the button says about a vow', () => {
  const wild = { ...createCreature('thatchling', 8, 'rest'), hp: 12 };
  const kinds = Object.keys(VOWS) as VowKind[];

  it('is what the dice do, for every kind of vow and every star', () => {
    const state = { ...startBattle([cat(10)], wild), glory: 3 };
    for (const vow of kinds) for (const glory of [0, 1, 2, 3]) for (const offer of WANTS) {
      const { right, wrong } = vowOdds(state, vow, glory);
      const said = offer === 'rest' ? right : wrong;
      const accepted = (roll: number) => step({ ...state, vows: { plain: 1, solemn: 1, gold: 1 } }, { type: 'offer', offer, vow, glory }, () => roll).state.phase === 'recruited';
      expect(accepted(said - 0.001), `${vow} ${offer} ${glory}`).toBe(true);
      expect(accepted(said + 0.001), `${vow} ${offer} ${glory}`).toBe(false);
    }
  });

  it('makes being right worth more than good paper', () => {
    const state = startBattle([cat(10)], wild);
    expect(vowOdds(state, 'plain', 0).right).toBeGreaterThan(vowOdds(state, 'gold', 0).wrong);
    expect(chanceOfYes({ ...state, swayed: Infinity }, 'meal', 'plain', 0)).toBe(1);
  });

  it('is explained with the numbers from the rules', () => {
    for (const [text, comma] of [[en, '.'], [italian, ',']] as const) {
      const lesson = text.battle.vowsLesson.join(' ');
      for (const vow of ['solemn', 'gold'] as const) expect(lesson).toContain(String(VOWS[vow].rate).replace('.', comma));
    }
  });
});

describe('what skills do in a fight', () => {
  const wild = createCreature('thatchling', 4, 'rest');

  it('Stiff Upper Lip leaves one HP, but not to somebody who only had one', () => {
    const modifiers = { ...NO_MODIFIERS, grit: 1 };
    const big = createCreature('mansaurd', 20);
    const held = step(startBattle([{ ...cat(), hp: 5 }], big, { modifiers }), { type: 'offer', offer: 'rest' }, () => 0.7);
    expect(held.state.party[0]!.hp).toBe(1);
    expect(held.events.some((e) => e.type === 'grit')).toBe(true);
    expect(step(startBattle([{ ...cat(), hp: 1 }], big, { modifiers }), { type: 'offer', offer: 'rest' }, () => 0.7).state.phase).toBe('lost');
  });

  it('Fine Print gives a refused vow back', () => {
    const { state, events } = step(startBattle([cat()], wild, { modifiers: { ...NO_MODIFIERS, vowSaved: 1 } }), { type: 'offer', offer: 'rest' }, () => 0.99);
    expect(events[0]).toMatchObject({ type: 'offer', accepted: false, saved: true });
    expect(state.vows.plain).toBe(5);
  });

  it('the late ones change what you keep: the thing you used, the lesson, the nails', () => {
    const items = { ...nothing(), trumpet: 1 };
    const used = (itemSaved: number) => step(startBattle([cat()], wild, { items, modifiers: { ...NO_MODIFIERS, itemSaved } }), { type: 'item', item: 'trumpet', index: 0 }, () => 0.5);
    expect(used(0).state.items.trumpet).toBe(0);
    expect(used(1).state.items.trumpet).toBe(1);
    expect(used(1).events[0]).toMatchObject({ type: 'item', kept: true });
    const won = (modifiers: Partial<Modifiers>) => step(startBattle([cat()], { ...wild, hp: 1 }, { modifiers: { ...NO_MODIFIERS, ...modifiers } }), { type: 'move', index: 0 }, always).state;
    expect(won({ nailRate: 2 }).nails).toBe(won({}).nails * 2);
    const learned = (state: BattleState) => Object.values(state.party[0]!.lessons).reduce((a, b) => a + b, 0);
    expect(learned(won({ lessons: 2 }))).toBe(learned(won({})) + 1);
  });

  it('Packed Lunch heals everybody who is still standing after a win', () => {
    const party = [{ ...cat(), hp: 10 }, { ...createCreature('wickit', 5), hp: 0 }, { ...createCreature('weirling', 5), hp: 3 }];
    const { state } = step(startBattle(party, { ...wild, hp: 1 }, { modifiers: { ...NO_MODIFIERS, rest: 0.2 } }), { type: 'move', index: 0 }, always);
    expect(state.phase).toBe('won');
    expect(state.party[0]!.hp).toBeGreaterThan(10);
    expect(state.party[1]!.hp).toBe(0);
    expect(state.party[2]!.hp).toBeGreaterThan(3);
  });
});
