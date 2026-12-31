import { afterEach, describe, expect, it } from 'vitest';
import { canDo, forecast, MAX_GLORY, startBattle, step, type BattleState } from '../src/core/battle.ts';
import { createCreature, MAX_LEVEL, statsOf, xpToNext } from '../src/core/formulas.ts';
import { evenGifts, gradeOf, GRADES, MOST, powerOf } from '../src/core/gifts.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { movesOf, repertoire } from '../src/core/moves.ts';
import { seededRng } from '../src/core/rng.ts';
import { helps, treat } from '../src/core/satchel.ts';
import { ITEMS, type Creature, type Gifts, type ItemId, type SpeciesId } from '../src/core/types.ts';
import { neighbour, type Cell } from '../src/core/world.ts';
import { CHALLENGER_IDS, CHALLENGERS, won } from '../src/data/challengers.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { FINDS, inFight, isForOne, isOncePerFoe, ITEM_EFFECTS, nothing, onTheRoad } from '../src/data/items.ts';
import { LEGENDARY, MAPS, START, type MapId } from '../src/data/map.ts';
import { priceOfItem, refusal, stockOf } from '../src/data/smithy.ts';
import { FLAGS, type Flag } from '../src/data/story.ts';
import { glitters, TREASURES, treasureAt, treasureId, treasuresOn } from '../src/data/treasures.ts';
import { migrate, newSession } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { EVERY_LOCK, flood, isAside, key, onFoot, PYRAMID, teach, ICE } from './explore.ts';

afterEach(() => setLanguage('en'));

const [never, always] = [() => 0.999, () => 0];
const cat = (level = 12): Creature => createCreature('lancelynx', level);
const down = (species: SpeciesId): Creature => ({ ...createCreature(species, 5), hp: 0 });
const wild = createCreature('mansaurd', 14, 'rest');
const one = Object.fromEntries(ITEMS.map((id) => [id, 1])) as Record<ItemId, number>;
const fight = (party: Creature[] = [cat()], foe = wild) => startBattle(party, foe, { items: one });
const take = (state: BattleState, item: ItemId, index?: number) => step(state, { type: 'item', item, ...(index !== undefined && { index }) }, never);
const nudge = { type: 'move', index: 0 } as const;
/** What the other one's next move takes off you. */
const damageTo = (state: BattleState): number => {
  const before = state.party[state.active]!.hp;
  const { events } = step(state, { type: 'offer', offer: 'rest' }, () => 0.6);
  const hit = events.find((e) => e.type === 'hit' && e.target === 'ally');
  return hit?.type === 'hit' ? before - hit.hp : 0;
};

describe('things to take out in a fight', () => {
  it('cost a turn and the thing itself, and refuse to waste either', () => {
    const start = fight();
    for (const item of ['tea', 'nectar', 'stew', 'salts', 'feather'] as const) expect(canDo(start, { type: 'item', item }), item).toBe(false);
    const { state, events } = take(fight([{ ...cat(), hp: 5 }]), 'tea');
    expect(state.items.tea).toBe(0);
    expect(canDo(state, { type: 'item', item: 'tea' })).toBe(false);
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['item', 'heal', 'attack']));
  });

  it('what is for the road stays in the satchel', () => {
    for (const item of ITEMS) {
      expect(inFight(item) || onTheRoad(item), item).toBe(true);
      if (!inFight(item)) expect(canDo(fight([{ ...cat(), hp: 5 }]), { type: 'item', item }), item).toBe(false);
    }
  });

  it('tea is for one, nectar is for one who has seen things, and stew is for everybody', () => {
    const hurt = () => [{ ...cat(), hp: 5 }, { ...createCreature('wickit', 9), hp: 1 }, down('weirling')];
    const max = statsOf(cat()).hp;
    const healed = (item: ItemId) => take(fight(hurt()), item).events.find((e) => e.type === 'heal' || e.type === 'healAll');
    expect(healed('tea')).toMatchObject({ hp: 5 + Math.round(max * 0.6) });
    expect(healed('nectar')).toMatchObject({ hp: max });
    const { state } = take(fight(hurt()), 'stew');
    expect(state.party[1]!.hp).toBeGreaterThan(1);
    // It is a good stew, but it isn't that good.
    expect(state.party[2]!.hp).toBe(0);
    const dizzy = { ...fight(), jinxed: { ally: true, wild: false } };
    expect(canDo(dizzy, { type: 'item', item: 'tea' })).toBe(false);
    expect(take(dizzy, 'nectar').state.jinxed.ally).toBe(false);
  });

  it('salts put one back on their feet, and a feather all of them', () => {
    const start = fight([cat(), down('wickit'), down('weirling')]);
    expect(canDo(start, { type: 'item', item: 'salts', index: 0 })).toBe(false);
    expect(take(start, 'salts', 2).state.party.map((c) => c.hp > 0)).toEqual([true, false, true]);
    const { state, events } = take(start, 'feather');
    expect(state.party.slice(1).map((c) => c.hp)).toEqual(state.party.slice(1).map((c) => statsOf(c).hp));
    expect(events).toContainEqual({ type: 'revive', indices: [1, 2] });
  });

  it('a trumpet fills you up, and says how much of it was new', () => {
    const start = { ...fight(), glory: 2 };
    const { state, events } = take(start, 'trumpet');
    expect(state.glory).toBe(MAX_GLORY);
    expect(events).toContainEqual({ type: 'glory', amount: MAX_GLORY - 2 });
  });

  it('porridge hits harder, the promise on the button knows it, and it stays behind when you switch', () => {
    const start = fight([cat(), createCreature('wickit', 12)]);
    const strong = take(start, 'porridge').state;
    const move = movesOf(strong.party[0]!)[0]!;
    const [before, after] = [start, strong].map((state) => forecast(state, move, 0).damage);
    expect(after! / before!).toBeGreaterThan(1.35);
    expect(after! / before!).toBeLessThan(1.65);
    expect(step(strong, { type: 'switch', index: 1 }, never).state.strength).toBe(1);
  });

  it('the Aegis takes half of three hits, whoever is behind it', () => {
    const start = fight([cat(30), createCreature('wickit', 30)]);
    const open = damageTo(start);
    let state: BattleState = { ...start, covered: { hits: 3, share: 0.5 } };
    expect(open).toBeGreaterThan(3);
    expect(damageTo(state) / open).toBeCloseTo(0.5, 0);
    state = step(state, { type: 'switch', index: 1 }, () => 0.6).state;
    expect(state.covered.hits).toBe(2);
    expect(take(start, 'aegis').state.covered.hits).toBeGreaterThanOrEqual(2);
  });

  it('a net is two quiet turns, and nobody walks into it twice', () => {
    const caught = take({ ...fight(), items: { ...one, net: 2 } }, 'net');
    expect(caught.events.map((e) => e.type)).toEqual(expect.arrayContaining(['hold', 'held']));
    const next = step(caught.state, { type: 'offer', offer: 'rest' }, never);
    for (const { events } of [caught, next]) expect(events.some((e) => e.type === 'attack' && e.side === 'wild')).toBe(false);
    expect(next.state.held).toBe(0);
    expect(canDo(next.state, { type: 'item', item: 'net' })).toBe(false);
    expect(step(next.state, { type: 'offer', offer: 'rest' }, never).events.some((e) => e.type === 'attack' && e.side === 'wild')).toBe(true);
  });

  it('a thunderbolt takes half, never the rest, and works again on the next one', () => {
    const start = { ...startBattle([cat(40)], wild, { foe: 'rival', reserve: [createCreature('wickit', 5)], items: { bolt: 3 } }) };
    const { state } = take(start, 'bolt');
    expect(state.wild.hp).toBe(Math.ceil(start.wild.hp / 2));
    expect(canDo(state, { type: 'item', item: 'bolt' })).toBe(false);
    expect(canDo({ ...start, wild: { ...start.wild, hp: 1 } }, { type: 'item', item: 'bolt' })).toBe(false);
    const next = step({ ...state, wild: { ...state.wild, hp: 1 } }, nudge, always).state;
    expect(next.wild.species).toBe('wickit');
    expect(canDo(next, { type: 'item', item: 'bolt' })).toBe(true);
  });

  it('a biscuit opens doors, and nobody has ever said no to a golden apple', () => {
    const fed = take({ ...fight(), items: { ...one, biscuit: 2 } }, 'biscuit').state;
    expect(fed.swayed).toBe(2);
    expect(canDo(fed, { type: 'item', item: 'biscuit' })).toBe(false);
    // Changing your mind upwards is allowed.
    expect(canDo(fed, { type: 'item', item: 'apple' })).toBe(true);
    for (const foe of [wild, createCreature(LEGENDARY.species, 40, 'rest')]) {
      const { state } = take(startBattle([cat()], foe, { items: one, vows: { plain: 5, solemn: 0, gold: 0 } }), 'apple');
      expect(step(state, { type: 'offer', offer: 'meal' }, never).state.phase).toBe('recruited');
    }
  });

  it('never finds more than fits into the bag', () => {
    const { bag } = NO_MODIFIERS;
    const full = Object.fromEntries(ITEMS.map((id) => [id, bag]));
    const { events } = step(startBattle([cat()], { ...wild, hp: 1 }, { items: full }), nudge, always);
    expect(events.some((e) => e.type === 'foundItem')).toBe(false);
  });
});

describe('things to take out on the road', () => {
  const rng = seededRng(3);

  it('heal and wake exactly like in a fight, and refuse to be wasted', () => {
    const hurt = { ...cat(), hp: 5 };
    expect(treat('tea', hurt, rng).creature.hp).toBe(5 + Math.round(statsOf(hurt).hp * 0.6));
    expect(treat('salts', down('wickit'), rng).creature.hp).toBeGreaterThan(0);
    for (const item of ['tea', 'nectar', 'stew', 'salts', 'feather'] as const) expect(helps(item, cat()), item).toBe(false);
    for (const item of ['tea', 'nectar', 'stew'] as const) expect(helps(item, down('wickit')), item).toBe(false);
  });

  it('a fig is one level, and nothing that was already learned is lost', () => {
    const before = { ...createCreature('wickit', 9), xp: 7 };
    const { creature } = treat('fig', before, rng);
    expect(creature).toMatchObject({ level: 10, xp: 7 });
    expect(creature.xp).toBeLessThan(xpToNext(10));
    // Whatever there is to learn on the way, it learns, fig or no fig.
    const wise = Array.from({ length: 12 }).reduce<Creature>((c) => treat('fig', c, rng).creature, createCreature('wickit', 5));
    const lessons = SPECIES.wickit.moves.filter(({ level }) => level > 5 && level <= wise.level).map(({ id }) => id);
    expect(lessons.length).toBeGreaterThan(0);
    expect([...repertoire(wise), ...wise.offered]).toEqual(expect.arrayContaining(lessons));
    expect(helps('fig', createCreature('wickit', MAX_LEVEL))).toBe(false);
  });

  it('a spark makes somebody better than they were born, up to a point', () => {
    const born = Object.fromEntries(Object.keys(evenGifts()).map((stat, i) => [stat, i % 2 ? 88 : MOST - 1])) as Gifts;
    const before = createCreature('wickit', 20, 'rest', born);
    const { creature } = treat('spark', before, rng);
    for (const [stat, gift] of Object.entries(creature.gifts)) expect(gift).toBe(Math.min(MOST, born[stat as keyof Gifts] + 3));
    expect(statsOf(creature).hp).toBeGreaterThanOrEqual(statsOf(before).hp);
    const best = Array.from({ length: 20 }).reduce<Creature>((c) => treat('spark', c, rng).creature, before);
    expect(Object.values(best.gifts).every((gift) => gift === MOST)).toBe(true);
    expect(gradeOf(best)).toBe('S+');
    expect(helps('spark', best)).toBe(false);
    expect(treat('spark', { ...before, hp: 0 }, rng).creature.hp).toBe(0);
  });

  it('a candle is worth anything from nothing to three grades, and never less than that', () => {
    const plain = createCreature('wickit', 20, 'rest', evenGifts());
    const jumps = Array.from({ length: 200 }, () => GRADES.indexOf(gradeOf(treat('candle', plain, rng).creature)) - GRADES.indexOf(gradeOf(plain)));
    expect([...new Set(jumps)].sort()).toEqual([0, 1, 2, 3]);
  });

  it('a lantern does most for whoever needs it most', () => {
    const uneven = createCreature('wickit', 20, 'rest', { ...evenGifts(), speed: 82, charm: 85 });
    const { creature } = treat('lantern', uneven, rng);
    expect(creature.gifts).toEqual({ ...evenGifts(), speed: MOST, charm: MOST });
    const better = (gifts: Gifts) => powerOf(treat('lantern', createCreature('wickit', 20, 'rest', gifts), rng).creature) - powerOf({ gifts });
    expect(better(uneven.gifts)).toBeGreaterThan(better(evenGifts()));
  });
});

describe('where things come from', () => {
  it('the shop gets odder as you go, and never sells what is certain to make somebody better', () => {
    const at = (...raised: Flag[]) => stockOf({ ...newSession().flags, ...Object.fromEntries(raised.map((flag) => [flag, true])) });
    expect(at()).toEqual(expect.arrayContaining(['tea', 'biscuit', 'salts', 'trumpet']));
    const [first, then, last] = [at(), at('inTallow'), at('inTallow', 'highSeen', 'laboursSeen')];
    expect(then.length).toBeGreaterThan(first.length);
    expect(last.length).toBeGreaterThan(then.length);
    const priceless = ITEMS.filter((id) => !last.includes(id));
    expect(priceless.sort()).toEqual(['apple', 'fig', 'lantern', 'spark']);
    for (const item of priceless) {
      expect(priceOfItem(item)).toBeUndefined();
      expect(refusal({ nails: 9999, items: nothing(), gear: {} }, item, 9)).toBe('nails');
      expect(FINDS.some((find) => find.item === item), item).toBe(false);
    }
  });

  it('and there is always somewhere to get one', () => {
    const given = [...TREASURES, ...CHALLENGER_IDS.map((id) => CHALLENGERS[id].prize as { items?: Partial<Record<ItemId, number>> })];
    for (const item of ITEMS) expect(given.some(({ items }) => items?.[item]), item).toBe(true);
  });
});

/** The story, one flag at a time, and everywhere you can get to at that point. */
const MAIN_STORY = FLAGS.filter((flag) => !isAside(flag) && !CHALLENGER_IDS.some((id) => won(id) === flag));
const at = (count: number) => {
  const session = newSession();
  const { flags } = session;
  for (const flag of MAIN_STORY.slice(0, count)) flags[flag] = true;
  if (flags.chapterTwoDone) flags.beatTobin = true;
  if (flags.homeAgain) flags.beatTollwether = true;
  if (flags.laboursSeen) for (const id of CHALLENGER_IDS) flags[won(id)] = true;
  flags.sootkitAsked = false;
  // By now you have read what there is to read, and cut what was in your way.
  teach(session).opened = [...EVERY_LOCK];
  const open = (map: MapId, cell: Cell) => onFoot(session, map)(cell);
  return { session, flags, open };
};

describe('what is lying around in the valley', () => {
  it('is where you can pick it up, from the day it appears until the end', () => {
    for (let count = 0; count <= MAIN_STORY.length; count++) {
      const { flags, open } = at(count);
      for (const treasure of TREASURES) {
        if (PYRAMID.includes(treasure.map) || ICE.includes(treasure.map) || (treasure.since && !flags[treasure.since])) continue;
        expect(open(treasure.map, treasure.cell), `${treasureId(treasure)} after ${MAIN_STORY[count - 1]}`).toBe(true);
      }
    }
    const reach = flood(at(MAIN_STORY.length).session);
    for (const { map, cell } of TREASURES) expect(PYRAMID.includes(map) || reach.get(map)?.has(key(cell)), treasureId({ map, cell })).toBe(true);
  });

  it('is each somewhere else, and never on a doorstep', () => {
    expect(new Set(TREASURES.map(treasureId)).size).toBe(TREASURES.length);
    for (const { map, cell, items, nails, vows } of TREASURES) {
      expect(items ?? nails ?? vows, treasureId({ map, cell })).toBeDefined();
      expect(cell).not.toEqual(START.cell);
      for (const from of Object.keys(MAPS) as MapId[]) for (const exit of MAPS[from].exits) expect(exit.to === map && exit.arrive.x === cell.x && exit.arrive.y === cell.y, treasureId({ map, cell })).toBe(false);
    }
  });

  it('starts in the first room, and turns up again in every place you come back to', () => {
    const first = at(1);
    expect(treasuresOn('guild', first.session).length).toBeGreaterThan(0);
    const places = (since: Flag) => new Set(TREASURES.filter((treasure) => treasure.since === since).map(({ map }) => map));
    for (const since of ['homeAgain', 'catLeft'] as const) expect(places(since).size, since).toBeGreaterThanOrEqual(3);
    // Nobody has left anything in the cellar, and whoever is at the dam that night has other things to do.
    expect(TREASURES.filter(({ map, since }) => map === 'cellar' || (map === 'dam' && since !== 'damMended'))).toEqual([]);
  });

  it('can be found once', () => {
    const { session } = at(1);
    const [treasure] = treasuresOn('guild', session);
    expect(treasureAt('guild', treasure!.cell, session)).toBe(treasure);
    session.found.push(treasureId(treasure!));
    expect(treasureAt('guild', treasure!.cell, session)).toBeUndefined();
    expect(treasuresOn('guild', session)).not.toContain(treasure);
  });

  it('takes a nose to find if it is buried, and you had one until you didn’t', () => {
    const buried = TREASURES.filter((treasure) => treasure.buried);
    expect(buried.length).toBeGreaterThan(8);
    for (const treasure of buried) {
      const near = { x: treasure.cell.x + 4, y: treasure.cell.y };
      expect(glitters(treasure, near, true)).toBe(true);
      expect(glitters(treasure, near, false)).toBe(false);
      // You can still trip over it.
      expect(glitters(treasure, neighbour(treasure.cell, 'left'), false)).toBe(true);
    }
  });
});

describe('an old save', () => {
  it('from version 9 keeps its satchel, and has everything still to find', () => {
    const { found: _found, unseen: _unseen, ...rest } = newSession();
    const old = JSON.parse(JSON.stringify({ ...rest, version: 9, items: { tea: 4, salts: 2, biscuit: 0, trumpet: 7 } }));
    const now = migrate(old)!;
    expect(now).toMatchObject({ version: 22, items: { tea: 4, salts: 2, trumpet: 7, fig: 0 }, found: [], unseen: 0 });
    expect(Object.keys(now.items).sort()).toEqual([...ITEMS].sort());
    expect(Object.keys(now).sort()).toEqual(Object.keys(newSession()).sort());
  });
});

describe('what it says on the label', () => {
  it('is true, in every language', () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      const { items } = t();
      for (const item of ITEMS) {
        const { name, detail, used, found } = items[item];
        const effect = ITEM_EFFECTS[item];
        const said = (number: number) => expect(detail, `${language} ${name}`).toContain(String(number));
        if (effect.kind === 'heal' && !effect.party && effect.ratio < 1) said(effect.ratio * 100);
        if (effect.kind === 'revive' && !effect.party) said(effect.ratio * 100);
        if (effect.kind === 'strength') said((effect.factor - 1) * 100);
        if (effect.kind === 'cover') said(effect.hits);
        if (effect.kind === 'gifts') { said(effect.amount); said(effect.upTo ?? effect.amount); said(MOST); }
        if (effect.kind === 'mend') said(MOST);
        if (effect.kind === 'hide') said(effect.steps);
        // It goes on a button on a phone.
        expect(name.length, name).toBeLessThanOrEqual(26);
        expect(detail.length, detail).toBeLessThanOrEqual(70);
        for (const line of [used, found]) expect(line.length, line).toBeLessThanOrEqual(130);
      }
    }
  });

  it('and nobody has to be asked who gets it if everybody does', () => {
    expect(ITEMS.filter(isForOne)).toEqual(['tea', 'nectar', 'salts', 'fig', 'spark', 'candle', 'lantern']);
    expect(ITEMS.filter(isOncePerFoe)).toEqual(['net', 'bolt']);
  });
});
