import { describe, expect, it } from 'vitest';
import { freshBoard, stepOf } from '../src/core/field.ts';
import { DIRECTIONS, neighbour, type Cell, type Direction } from '../src/core/world.ts';
import { createCreature } from '../src/core/formulas.ts';
import { readyFor } from '../src/data/evening.ts';
import { examine } from '../src/data/finds.ts';
import { MAPS, tileAt, tilesOf } from '../src/data/map.ts';
import { notebook } from '../src/data/notebook.ts';
import { fieldOf, numberAt } from '../src/data/obstacles.ts';
import { comesAfter, SIX, SLABS } from '../src/data/oldPath.ts';
import { FLAGS, objective, type Flag } from '../src/data/story.ts';
import { looksLike, talkTo } from '../src/data/talks.ts';
import { PAGE, roundsOf, WORK_DONE, WORK_IDS, type Works } from '../src/data/works.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { cellOf, isAside, key } from './explore.ts';

/*
 * The old path, the page behind the wheel, and the wall. works.test.ts knows how to solve the boards; this is about how you get to them, and about
 * nobody ever standing in front of one without a way back.
 */

const EVERY_LANGUAGE = Object.keys(LANGUAGES) as Language[];
const after = (...flags: Flag[]): Session => {
  const session = newSession();
  for (const flag of flags) session.flags[flag] = true;
  session.party = [createCreature('lancelynx', 14), createCreature('thatchling', 12)];
  return session;
};
/** The laurels are at the end of the list, but nobody gets to chapter four without the first one. */
const upTo = (flag: Flag, ...more: Flag[]): Session => after(...FLAGS.slice(0, FLAGS.indexOf(flag) + 1).filter((one) => !isAside(one)), ...(FLAGS.indexOf(flag) >= FLAGS.indexOf('homeAgain') ? ['beatTollwether' as const] : []), ...more);

describe('the old path', () => {
  const ENTRY: Cell = MAPS.highMeadow.exits.find(({ to }) => to === 'oldPath')!.arrive;
  const field = (s: Session) => fieldOf({ map: 'oldPath', flags: s.flags, party: s.party, opened: [], board: freshBoard() }, () => true);
  /** Everywhere you can get to without getting wet, and how long it takes. */
  const walk = (s: Session, from: Cell, stop = (_: Cell): boolean => false): Map<string, number> => {
    const [here, found, queue] = [field(s), new Map([[key(from), 0]]), [from]];
    for (let next = queue.shift(); next; next = queue.shift()) for (const direction of DIRECTIONS) {
      const step = stepOf(here, next, direction);
      if (step.kind === 'walk' && !step.falls && !found.has(key(step.to))) {
        found.set(key(step.to), found.get(key(next))! + 1);
        if (!stop(step.to)) queue.push(step.to);
      }
    }
    return found;
  };
  const beside = (found: Map<string, number>, cell: Cell): boolean => DIRECTIONS.some((dir) => found.has(key(neighbour(cell, dir))));

  it('can be crossed by anybody who can count to three, and there is one shortest way', () => {
    const session = after('highSeen');
    const found = walk(session, ENTRY);
    expect(beside(found, SIX)).toBe(true);
    // From the far bank back to the entry: how many ways are there that don't take a detour?
    const ways = (cell: Cell): number => {
      const far = found.get(key(cell))!;
      if (far === 0) return 1;
      const before = DIRECTIONS.map((dir) => neighbour(cell, dir)).filter((at) => found.get(key(at)) === far - 1 && DIRECTIONS.some((dir) => { const step = stepOf(field(session), at, dir); return step.kind === 'walk' && !step.falls && key(step.to) === key(cell); }));
      return before.reduce((sum, at) => sum + ways(at), 0);
    };
    // Whoever is over there can step back on to a hand from that side. That doesn't count as having come across.
    const across = walk(session, ENTRY, ({ x }) => x < SLABS.x);
    const landing = [...across.keys()].map(cellOf).filter(({ x, y }) => x === SLABS.x && numberAt('oldPath', { x, y }) !== undefined);
    expect(landing).toHaveLength(1);
    const first = [...found.keys()].map(cellOf).filter(({ x }) => x === SLABS.x + 6).filter((cell) => numberAt('oldPath', cell) !== undefined);
    expect(first.length).toBeGreaterThan(1);
    expect(ways(landing[0]!)).toBeGreaterThan(0);
    expect(found.get(key(landing[0]!))! - found.get(key(first[0]!))!).toBeGreaterThan(8);
  });

  it('goes hand, hoof, cup, and then the hand again', () => {
    expect([1, 2, 3].map(comesAfter)).toEqual([2, 3, 1]);
    const here = field(after('highSeen'));
    let wrong = 0;
    SLABS.rows.forEach((row, dy) => row.forEach((sign, dx) => {
      const cell = { x: SLABS.x + dx, y: SLABS.y + dy };
      expect(tileAt('oldPath', cell, newSession().flags)).toBe('~');
      if (sign === 0) return expect(numberAt('oldPath', cell)).toBeUndefined();
      for (const direction of DIRECTIONS as readonly Direction[]) {
        const step = stepOf(here, cell, direction);
        const next = numberAt('oldPath', neighbour(cell, direction));
        if (next === undefined || step.kind !== 'walk') continue;
        expect(!step.falls, `${cell.x},${cell.y} ${direction}`).toBe(next === comesAfter(sign));
        if (step.falls) wrong++;
      }
    }));
    expect(wrong).toBeGreaterThan(20);
  });

  it('is the only way across, whoever is with you, and nobody gets ferried', () => {
    for (const species of ['dripphin', 'weirling', 'tickadee', 'potmole', 'owlphabet'] as const) {
      const session = after('highSeen');
      session.party = [createCreature(species, 20)];
      for (const direction of DIRECTIONS) for (let y = 1; y < 11; y++) expect(stepOf(field(session), { x: 13, y }, direction).kind).not.toBe('ride');
    }
  });

  it('lets everybody back, and doesn’t ask twice', () => {
    const session = after('highSeen', 'halfFound');
    const back = walk(session, { x: 3, y: 6 });
    expect(back.has(key(ENTRY))).toBe(true);
    // Every slab holds now, in every direction, and there are enough of them to walk straight.
    expect(back.get(key(ENTRY))!).toBeLessThan(18);
    // There is something for whoever has a look round while they are there.
    expect(beside(back, { x: 2, y: 3 })).toBe(true);
  });

  it('says how it goes before you have to know', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      const session = after('highSeen');
      const at = (tile: string): Cell => {
        const y = tilesOf('oldPath', session.flags).findIndex((row) => row.includes(tile));
        return { x: tilesOf('oldPath', session.flags)[y]!.indexOf(tile), y };
      };
      const sign = examine('oldPath', at('i'), session)!;
      for (const word of Object.values(t().works.path.signs)) expect(sign.lines.join(' ')).toContain(word);
      expect(at('i').x).toBeGreaterThan(SLABS.x + 6);
      expect(examine('oldPath', at('?'), session)!.sets).toBe('halfFound');
      session.flags.halfFound = true;
      expect(examine('oldPath', at('?'), session)!.sets).toBeUndefined();
    }
    setLanguage('en');
  });
});

describe('page one', () => {
  const wheel = { x: 19, y: 5 };
  it('is behind the wheel, once you know that there is something to look for', () => {
    expect(tileAt('highMeadow', wheel, newSession().flags)).toBe('w');
    expect(examine('highMeadow', wheel, after('highSeen'))!.then).toBeUndefined();
    expect(examine('highMeadow', wheel, after('highSeen', 'halfFound'))!.then).toBe('page');
    expect(examine('highMeadow', wheel, after('highSeen', 'halfFound', 'pageFound'))!.then).toBeUndefined();
  });

  it('comes before the duel, in whatever order you find things', () => {
    const duel = (s: Session) => talkTo('tollwether', s).choice?.options.some(({ then }) => then === 'duel') ?? false;
    const session = after('highSeen', 'metTollwether');
    expect(duel(session)).toBe(false);
    expect(talkTo('tollwether', session).sets).toBe('pathShown');
    for (const flag of ['pathShown', 'halfFound', 'pageFound'] as const) {
      session.flags[flag] = true;
      expect(duel(session), flag).toBe(false);
    }
    expect(talkTo('tollwether', session)).toMatchObject({ sets: 'pageShown', then: 'more' });
    session.flags.pageShown = true;
    expect(duel(session)).toBe(true);
    // Whoever has gone for a walk first has it with them already.
    expect(talkTo('tollwether', after('highSeen', 'halfFound', 'pageFound')).sets).toBe('metTollwether');
    expect(talkTo('tollwether', after('highSeen', 'halfFound', 'pageFound', 'metTollwether')).sets).toBe('pageShown');
  });

  it('is what you are doing, and only the round mark doesn’t come with an arrow', () => {
    const goal = (...flags: Flag[]) => objective(after('highSeen', 'metTollwether', ...flags));
    const { look, half, show } = t().works.path.goals;
    expect(goal('pathShown')).toMatchObject({ text: look, at: { map: 'oldPath' } });
    expect(goal('pathShown', 'halfFound')).toEqual({ text: half });
    expect(goal('halfFound')).toEqual({ text: half });
    expect(goal('halfFound', 'pageFound')).toMatchObject({ text: show, npc: 'tollwether' });
    expect(goal('pathShown', 'halfFound', 'pageFound', 'pageShown').npc).toBe('tollwether');
  });

  it('doesn’t say what the plan is for', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      const { path, page } = t().works;
      const said = JSON.stringify([path, page, Object.values(path.signs), t().notebook.open.mend, t().notebook.happened.page]);
      expect(said).not.toMatch(/oxbough|\bdam\b|diga|ferrow|sluice|paratoi/i);
    }
    setLanguage('en');
    expect(PAGE).toHaveLength(1);
  });
});

describe('the evening before the night', () => {
  it('goes page by page, and everybody who is asked about it says the same', () => {
    const session = upTo('oxboughAsked');
    const steps = [['pagesLaid', undefined], ['waterRouted', 'spillways'], ['wallShored', 'crack']] as const;
    for (const [flag, work] of steps) {
      const { npc } = objective(session);
      const talk = talkTo(npc!, session);
      if (work) {
        for (const who of ['adela', 'tollwether', 'oxbough'] as const) expect(talkTo(who, session).choice!.options.map(({ then }) => then), `${who} before ${flag}`).toEqual([work, undefined]);
        expect(WORK_DONE[work]).toBe(flag);
      } else expect(talk).toMatchObject({ sets: flag, then: 'more' });
      expect([...talk.lines, ...(talk.choice ? [talk.choice.prompt] : [])].join('')).not.toBe('');
      for (const who of ['adela', 'tollwether', 'oxbough'] as const) expect(JSON.stringify(talkTo(who, session)), `${who} before ${flag}`).not.toContain('"night"');
      session.flags[flag] = true;
    }
    expect(objective(session)).toMatchObject({ npc: 'oxbough', text: t().later.goals.holdOut });
    for (const who of ['adela', 'tollwether', 'oxbough'] as const) expect(talkTo(who, session).choice!.options.map(({ then }) => then), who).toEqual(['night', undefined]);
  });

  it('remembers who you stopped for', () => {
    expect(readyFor(after())).toEqual({ mended: 0, lit: false, nailed: false, dry: false });
    expect(readyFor(after('beatOracle', 'beatSphinx', 'lampsThanked', 'boatOut', 'hoovesDry'))).toEqual({ mended: 2, lit: true, nailed: true, dry: true });
    expect(readyFor(after(...FLAGS)).mended).toBe(10);
  });

  it('has a verse with a gap in it, until somebody has said what goes in there', () => {
    const line = (s: Session) => talkTo('singer', s).lines.join(' ');
    expect(line(upTo('damSeen'))).toBe(t().later.dam.crowd.singer.join(' '));
    expect(line(upTo('oxboughAsked'))).toBe(t().works.verse.hums.join(' '));
    expect(looksLike('singer', upTo('damSeen'))).toBe('thatchling');
  });
});

describe('what people see afterwards', () => {
  it('is a beam next to the gate, from the day it has been built', () => {
    const beam = (s: Session) => tilesOf('village', s.flags).join('').includes('/');
    const first = FLAGS.indexOf('gatePropped');
    for (const flag of FLAGS.slice(0, FLAGS.indexOf('letterOpened')).filter((one) => !isAside(one))) expect(beam(upTo(flag)), flag).toBe(FLAGS.indexOf(flag) >= first);
    expect(examine('village', { x: 13, y: 1 }, upTo('gatePropped'))!.lines).toEqual(t().works.gate.look);
  });
});

describe('a save from before there was anything to do', () => {
  const old = (flag: Flag): Record<string, unknown> => {
    const { works: _, ...rest } = upTo(flag);
    const flags = Object.fromEntries(Object.entries(rest.flags).filter(([one]) => !['pathShown', 'halfFound', 'pageFound', 'pageShown', 'pagesLaid', 'waterRouted', 'hoovesDry', 'wallShored', 'wheelMended', 'gatePropped', 'verseFound', 'roofCleared'].includes(one)));
    return { ...JSON.parse(JSON.stringify(rest)), flags, version: 25 };
  };

  it('is never in front of something that it has long been past', () => {
    // In the middle of chapter three, nobody has been to look yet.
    expect(migrate({ ...old('metTollwether'), flags: { ...(old('metTollwether').flags as object), beatTollwether: false } })!.flags).toMatchObject({ pageShown: false, wheelMended: false });
    for (const flag of FLAGS.slice(FLAGS.indexOf('homeAgain'), FLAGS.indexOf('letterOpened')).filter((one) => !isAside(one))) {
      const before = old(flag);
      const now = migrate(before)!;
      expect(now.version).toBe(newSession().version);
      expect(now.works).toEqual({});
      expect(now.flags.pageShown, flag).toBe(true);
      expect(now.flags.wheelMended, flag).toBe((before.flags as Record<string, boolean>).adelaAnswered);
      expect(now.flags.wallShored, flag).toBe((before.flags as Record<string, boolean>).damMended);
      expect(objective(now).text, flag).toBeTruthy();
    }
  });

  it('that has read some of the pleas gets to do something about them', () => {
    for (const read of [['oddaAnswered'], ['oddaAnswered', 'bramAnswered', 'pimAnswered', 'tobinAnswered']] as const) {
      const now = migrate({ ...old('sealed'), flags: { ...(old('sealed').flags as object), ...Object.fromEntries(read.map((flag) => [flag, true])) } })!;
      expect(objective(now).text).toBe(t().works.goals.wheel);
      expect(talkTo('odda', now).choice!.options[0]!.then).toBe('wheel');
    }
  });

  it('doesn’t claim to have been there', () => {
    const pages = (s: Session) => JSON.stringify(notebook(s));
    const { page, wheel, beam, verse, snow, water, crack } = t().notebook.happened;
    const veteran = migrate(old('damMended'))!;
    for (const line of [page, wheel, beam, verse, snow, water, crack]) expect(pages(veteran)).not.toContain(line);
    const fresh = upTo('damMended');
    fresh.works = Object.fromEntries(WORK_IDS.map((id) => [id, roundsOf(id)])) as Works;
    for (const line of [page, wheel, beam, verse, snow, water, crack]) expect(pages(fresh)).toContain(JSON.stringify(line).slice(1, -1));
  });
});
