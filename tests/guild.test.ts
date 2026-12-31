import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCreature, evolve } from '../src/core/formulas.ts';
import { GRADES, evenGifts, type Grade } from '../src/core/gifts.ts';
import { encounterHistory, fitting, isLooking, pagesFor, STATUSES, statusOf, toggled } from '../src/core/search.ts';
import { canLeave, isBelow } from '../src/core/team.ts';
import { ELEMENTS, type Creature, type Gifts, type SpeciesId } from '../src/core/types.ts';
import { rootOf, SPECIES } from '../src/data/creatures.ts';
import { WONDER_IDS } from '../src/data/wonders.ts';
import { fromText } from '../src/saves.ts';
import { asText, loadSession, migrate, newSession, saveSession } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';

const ALL = Object.keys(SPECIES) as SpeciesId[];
const weak = (species: SpeciesId, level = 9): Creature =>
  createCreature(species, level, 'company', Object.fromEntries(Object.keys(evenGifts()).map((stat) => [stat, 80])) as unknown as Gifts);
const marked = (creature: Creature): Creature => ({ ...creature, favourite: true });
const names = (creatures: readonly Creature[]) => creatures.map(({ species }) => species);

afterEach(() => { vi.unstubAllGlobals(); setLanguage('en'); });

describe('a favourite', () => {
  it('is never below any grade, so it is never part of a farewell to many', () => {
    const [mine, twin] = [marked(weak('wickit')), weak('wickit')];
    for (const wanted of GRADES.slice(1) as Grade[]) expect(isBelow(mine, wanted), wanted).toBe(false);
    // The mark is on this one, and not on everybody of its kind.
    expect(isBelow(twin, 'S+')).toBe(true);
    expect([mine, twin].filter((c) => !isBelow(c, 'S+'))).toEqual([mine]);
  });

  it('can still leave as soon as you take the mark off', () => {
    const mine = marked(weak('wickit'));
    expect(canLeave(mine)).toBe(true);
    expect(isBelow({ ...mine, favourite: false }, 'S+')).toBe(true);
  });

  it('stays one when it grows up', () => {
    expect(evolve(marked(weak('weirling', 20)), SPECIES.weirling.evolution!.into!).favourite).toBe(true);
  });

  it('comes back after a reload, and in a text that you take along', () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) });
    const session = { ...newSession(), lodge: [weak('wickit'), marked(weak('wickit')), weak('potmole')] };
    saveSession(session);
    const pasted = fromText(asText(session));
    for (const again of [loadSession(), typeof pasted === 'string' ? undefined : pasted]) {
      expect(again?.lodge.map((c) => !!c.favourite)).toEqual([false, true, false]);
    }
  });

  it('is nobody in a save from before there were any', () => {
    const old = { ...newSession(), version: 19, lodge: [weak('wickit')] };
    expect(migrate(structuredClone(old))?.lodge.map((c) => !!c.favourite)).toEqual([false]);
  });
});

describe('looking for somebody at the Guild', () => {
  const grown = SPECIES.weirling.evolution!.into!;
  const lodge = [weak('wickit'), marked(weak('potmole')), weak(grown, 40), weak('weirling'), marked(weak('wickit', 12))];

  it('finds everybody as long as you ask for nobody', () => {
    expect(isLooking({})).toBe(false);
    expect(fitting(lodge, {})).toEqual(lodge);
  });

  it('goes by a few letters, however you write them', () => {
    for (const name of ['wick', 'WICKIT', ' wíck it ']) expect(names(fitting(lodge, { name })), name).toEqual(['wickit', 'wickit']);
    expect(fitting(lodge, { name: 'nobody is called this' })).toEqual([]);
  });

  it('knows what somebody was called when they were small, and doesn’t say what they may become', () => {
    expect(names(fitting(lodge, { name: 'Weirling' }))).toEqual([grown, 'weirling']);
    expect(names(fitting(lodge, { name: SPECIES[grown].name }))).toEqual([grown]);
  });

  it('puts one thing on top of another, and picking it twice takes it off again', () => {
    expect(fitting(lodge, { favourites: true })).toEqual([lodge[1], lodge[4]]);
    expect(fitting(lodge, { favourites: true, element: SPECIES.wickit.element })).toEqual([lodge[4]]);
    const once = toggled({ name: 'a' }, 'element', 'ember');
    expect(once).toEqual({ name: 'a', element: 'ember' });
    expect(toggled(once, 'element', 'moss').element).toBe('moss');
    expect(isLooking(toggled(toggled({}, 'element', 'ember'), 'element', 'ember'))).toBe(false);
  });

  it('knows who can help you with what', () => {
    expect(names(fitting(lodge, { wonder: 'boulder' }))).toContain('potmole');
    for (const wonder of WONDER_IDS) expect(ALL.some((id) => fitting([weak(id)], { wonder }).length > 0), wonder).toBe(true);
  });

  it('only ever sorts people out, and never makes any up', () => {
    for (const element of ELEMENTS) for (const favourites of [true, undefined]) {
      const found = fitting(lodge, { element, favourites });
      expect(new Set(found).size).toBe(found.length);
      expect(found.every((c) => lodge.includes(c))).toBe(true);
    }
  });
});

describe('looking for somebody in the Roll of Honour', () => {
  const [small, middle, big] = ALL.filter((id) => rootOf(id) === 'weirling') as [SpeciesId, SpeciesId, SpeciesId];
  const known = { met: ['lancelynx', 'wickit', small] as SpeciesId[], seen: ['lancelynx', 'wickit', small, middle] as SpeciesId[] };

  it('shows the whole book, in its own order, until you ask for somebody', () => {
    expect(pagesFor({}, known)).toEqual(ALL);
  });

  it('has every page under exactly one heading', () => {
    const pages = STATUSES.map((status) => pagesFor({ status }, known));
    expect(pages.map((ids) => ids.length)).toEqual([3, 1, ALL.length - 4]);
    expect(new Set(pages.flat()).size).toBe(ALL.length);
    expect([small, middle, big].map((id) => statusOf(id, known))).toEqual(['met', 'seen', 'unknown']);
  });

  it('brings the whole family, because that is how the book is laid out', () => {
    expect(pagesFor({ name: SPECIES[small].name }, known)).toEqual([small, middle, big]);
    expect(pagesFor({ name: SPECIES[small].name, status: 'seen' }, known)).toEqual([middle]);
  });

  it('never tells you who is on an empty page', () => {
    // Asking by name for somebody you haven't seen finds the same as asking for somebody who doesn't exist.
    const nobodyYet = { met: [] as SpeciesId[], seen: [] as SpeciesId[] };
    for (const id of ALL) expect(pagesFor({ name: SPECIES[id].name }, nobodyYet), id).toEqual([]);
    for (const element of ELEMENTS) {
      expect(pagesFor({ element }, nobodyYet), element).toEqual([]);
      expect(pagesFor({ element }, known).every((id) => known.seen.includes(id)), element).toBe(true);
    }
  });
});

it('says what you are looking for, in every language', () => {
  for (const language of Object.keys(LANGUAGES) as Language[]) {
    setLanguage(language);
    const { looking, show, element, status } = t().search;
    const all = looking({ name: 'wick', favourites: true, element: 'ember', wonder: 'boulder' });
    for (const part of ['wick', t().elements.ember, t().wonders.names.boulder]) expect(all, language).toContain(part);
    expect(all, language).not.toMatch(/undefined|false|, ,/);
    expect(new Set(STATUSES.map((s) => looking({ status: s }))).size).toBe(STATUSES.length);
    expect(new Set(Object.values(status)).size).toBe(STATUSES.length);
    expect(new Set(ELEMENTS.map(element)).size).toBe(ELEMENTS.length);
    expect(show(0)).not.toContain('0');
  }
});

describe('encounter collection indicator', () => {
  it('snapshots new, seen and recruited species before marking the current encounter seen', () => {
    const known = newSession();
    known.seen.push('canoodle');
    known.met.push('tickadee'); // Recruited in the past, regardless of the current roster.
    const foes = (['thatchling', 'canoodle', 'tickadee'] as const).map((species) => createCreature(species, 4));
    const history = encounterHistory(foes, known);
    expect(history).toEqual({ thatchling: 'unknown', canoodle: 'seen', tickadee: 'met' });
    known.seen.push('thatchling', 'tickadee');
    known.met.push('canoodle');
    expect(history).toEqual({ thatchling: 'unknown', canoodle: 'seen', tickadee: 'met' });
    expect(encounterHistory(foes, known)).toEqual({ thatchling: 'seen', canoodle: 'met', tickadee: 'met' });
  });
});
