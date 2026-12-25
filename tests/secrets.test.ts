import { afterEach, describe, expect, it } from 'vitest';
import { createCreature } from '../src/core/formulas.ts';
import { gradeOf, LEAST, MOST } from '../src/core/gifts.ts';
import { DIRECTIONS, neighbour, type Cell, type Direction } from '../src/core/world.ts';
import { HOLIDAY_IDS, HOLIDAYS, holidayOn, onceA } from '../src/data/almanac.ts';
import { SOOTKIT } from '../src/data/challengers.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { examine } from '../src/data/finds.ts';
import { MAPS, tileAt, tilesOf, type MapId } from '../src/data/map.ts';
import { befriended, BISCUIT_AT, DANCE, FRIEND_IDS, FRIENDS, isDance, levelOfFriend, type FriendId } from '../src/data/secrets.ts';
import { FLAGS, type Flag } from '../src/data/story.ts';
import { talkTo, type Talk } from '../src/data/talks.ts';
import { friendAt, NPC_IDS, whereIs } from '../src/data/whereabouts.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { EVERY_LOCK, flood, isAside, key } from './explore.ts';

/** Things nobody has to find. All the more reason to be sure that somebody could. */

afterEach(() => setLanguage('en'));

/** The story up to here, and nothing on the side. */
const upTo = (last: Flag, ...more: Flag[]): Session => {
  const session = newSession();
  for (const flag of FLAGS.slice(0, FLAGS.indexOf(last) + 1)) if (!isAside(flag)) session.flags[flag] = true;
  session.flags.sootkitLeft = session.flags.sootkitAsked = false;
  for (const flag of more) session.flags[flag] = true;
  return session;
};
const spring = (...more: Flag[]) => upTo('letterOpened', 'beatTollwether', 'beatTobin', ...more);
const cellOf = (map: MapId, tile: string, s: Session) => {
  const y = tilesOf(map, s.flags).findIndex((row) => row.includes(tile));
  return { x: tilesOf(map, s.flags)[y]!.indexOf(tile), y };
};

/** What you do to talk to each of them. */
const VISIT: Record<FriendId, (s: Session) => Talk> = {
  strawman: (s) => talkTo('strawman', s),
  sootkit: (s) => talkTo('sootkitHome', s),
  tollwether: (s) => talkTo('tollwether', s),
  barrel: (s) => examine('tallow', cellOf('tallow', 'B', s), s)!,
  echo: (s) => examine('echoCave', { x: 0, y: 5 }, s)!,
};
/** What the scene does with it, without the scene. */
const goAndSee = (id: FriendId, s: Session): Talk => {
  const talk = VISIT[id](s);
  if (talk.visit) s.visits[id] = (s.visits[id] ?? 0) + 1;
  if (talk.visit?.joins) s.flags[befriended(id)] = true;
  return talk;
};

describe('whoever you keep going to see', () => {
  it('says something else every time, and one day comes along', () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      for (const id of FRIEND_IDS) {
        const s = spring('sootkitLeft');
        const heard: string[] = [];
        const times = t().secrets.friends[id].length;
        expect(times, id).toBeGreaterThanOrEqual(5);
        for (let time = 1; time <= times; time++) {
          const talk = goAndSee(id, s);
          expect(talk.visit, `${id}, visit ${time}`).toEqual({ friend: id, joins: time === times });
          heard.push(talk.lines.join(' '));
        }
        const said = heard.filter((line) => line !== '');
        expect(new Set(said).size, id).toBe(said.length);
        // Creatures don't speak. Not even these.
        for (const line of said) expect(line, id).toMatch(/^\(.*\)$/s);
        // And that was that: nobody joins twice.
        const after = id === 'barrel' || id === 'echo' ? VISIT[id](s) : undefined;
        expect(after?.visit, id).toBeUndefined();
      }
    }
  });

  it('is as often as the number it used to have', () => {
    expect(t().story.pacts.sootkit.join()).toContain('9');
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      expect(t().secrets.friends.sootkit).toHaveLength(9);
      // It says six on the slate, so it had better be six.
      expect(t().secrets.friends.tollwether).toHaveLength(6);
    }
    // The same one. Not one of the same kind.
    expect({ ...FRIENDS.sootkit.gifts }).toEqual({ ...SOOTKIT.gifts });
  });

  it('is gone from where it was, and from nowhere else', () => {
    for (const npc of NPC_IDS) {
      const friend = friendAt(npc);
      if (!friend) continue;
      const s = spring('sootkitLeft');
      expect(whereIs(npc, s), npc).toBeDefined();
      s.flags[befriended(friend)] = true;
      expect(whereIs(npc, s), npc).toBeUndefined();
    }
    const s = spring();
    for (let i = 0; i < 9; i++) goAndSee('barrel', s);
    expect(VISIT.barrel(s).lines).toEqual(t().secrets.barrelLeft);
  });

  it('can be reached, long before anybody needs them', () => {
    const near = (s: Session, map: MapId, cell: Cell) => { const reach = flood({ ...s, opened: [...EVERY_LOCK] }).get(map); return DIRECTIONS.some((dir) => reach?.has(key(neighbour(cell, dir)))); };
    // The scarecrow in the first chapter, if you go for a walk in the wrong direction.
    expect(near(upTo('gateOpen'), 'further', whereIs('strawman', newSession())!.cell)).toBe(true);
    expect(near(upTo('chapterTwoDone'), 'tallow', cellOf('tallow', 'B', newSession()))).toBe(true);
    expect(tileAt('echoCave', { x: 0, y: 5 }, newSession().flags)).toBe('^');
    expect(MAPS.echoCave.cave).toBe(true);
  });

  it('has something else to do before that', () => {
    // It leads a whole village, and it has asked you a question. This is not the time.
    expect(talkTo('tollwether', upTo('laboursSeen', 'beatTollwether')).visit).toBeUndefined();
    expect(talkTo('tollwether', spring()).visit).toBeDefined();
    // On the night at the dam nobody is counting.
    const night = upTo('damSeen', 'sootkitLeft', 'beatTobin');
    for (const npc of ['tollwether', 'sootkitHome'] as const) {
      expect(whereIs(npc, night)?.map).toBe('dam');
      expect(talkTo(npc, night).visit, npc).toBeUndefined();
    }
    // Whoever asked the Sootkit right away has it already.
    expect(whereIs('sootkitHome', spring('sootkitAsked'))).toBeUndefined();
  });

  it('takes nothing away: you can still have your duel, and shout what you like', () => {
    const s = spring();
    expect(goAndSee('tollwether', s).choice?.options.map(({ then }) => then)).toContain('duel');
    expect(goAndSee('tollwether', s).choice?.options.map(({ then }) => then)).toContain('duel');
    expect(goAndSee('echo', s).choice?.options).toHaveLength(4);
  });

  it('is good company, and not a legend', () => {
    for (const id of FRIEND_IDS) {
      const { species, level, gifts } = FRIENDS[id];
      expect(SPECIES[species], id).toBeDefined();
      for (const gift of Object.values(gifts)) expect(gift >= LEAST && gift <= MOST, id).toBe(true);
      expect(['B', 'A', 'S'], id).toContain(gradeOf(createCreature(species, level, 'company', { ...gifts })));
      expect(levelOfFriend(id, 1)).toBe(level);
      expect(levelOfFriend(id, 100)).toBe(96);
    }
  });
});

describe('small things', () => {
  it('knows a dance when it sees one', () => {
    const walk = (steps: string): Direction[] => [...steps].map((step) => ({ u: 'up', d: 'down', l: 'left', r: 'right' } as const)[step]!);
    expect(isDance(walk('uuddlrlr'))).toBe(true);
    expect(isDance(walk('lluuddlrlr'))).toBe(true);
    for (const almost of ['', 'u', 'uuddlrl', 'uuddlrrl', 'uuddlrlru']) expect(isDance(walk(almost)), almost).toBe(false);
    expect(DANCE).toHaveLength(8);
  });

  it('knows a few days of the year, and gives you something once', () => {
    const on = (month: number, day: number, year = 2027) => holidayOn(new Date(year, month - 1, day, 12));
    expect([on(1, 6), on(4, 1), on(10, 31), on(12, 24), on(12, 26), on(2, 29, 2028)]).toEqual(['befana', 'fish', 'lanterns', 'yule', 'yule', 'leap']);
    expect([on(1, 5), on(12, 23), on(12, 27), on(7, 14), on(3, 1)]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect(onceA('yule', new Date(2026, 11, 24))).toBe(onceA('yule', new Date(2026, 11, 26)));
    expect(onceA('yule', new Date(2026, 11, 24))).not.toBe(onceA('yule', new Date(2027, 11, 24)));
    for (const id of HOLIDAY_IDS) expect(Object.keys(HOLIDAYS[id].gift).length, id).toBeGreaterThan(0);
  });

  it('is written down in every language', () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      const { cat, days, dance, friends, barrelLeft } = t().secrets;
      expect(new Set(cat).size).toBe(cat.length);
      expect(cat[BISCUIT_AT - 1]).toContain({ en: 'biscuit', it: 'biscotto' }[language]);
      for (const id of HOLIDAY_IDS) expect(days[id].length, id).toBeGreaterThan(0);
      for (const line of [...cat, ...dance, ...barrelLeft, ...Object.values(days).flat(), ...Object.values(friends).flat(2)]) {
        expect(line).toMatch(/^\(.*\)$/s);
        expect(line.length, line).toBeLessThanOrEqual(175);
      }
    }
  });

  it('starts at zero for everybody who was here before', () => {
    const { visits: _visits, surprises: _surprises, ...old } = { ...newSession(), version: 19 } as unknown as Record<string, unknown>;
    const flags = { ...(old.flags as Record<string, boolean>) };
    for (const id of FRIEND_IDS) delete flags[befriended(id)];
    const now = migrate({ ...old, flags })!;
    expect(now.visits).toEqual({});
    expect(now.surprises).toEqual([]);
    for (const id of FRIEND_IDS) expect(now.flags[befriended(id)]).toBe(false);
  });
});
