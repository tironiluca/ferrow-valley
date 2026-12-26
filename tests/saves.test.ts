import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCreature } from '../src/core/formulas.ts';
import { chapterOf } from '../src/core/progress.ts';
import { FLAGS, type Flag } from '../src/data/story.ts';
import { canKeep, fromText, isSaved, keep, slotAt, SLOT_IDS } from '../src/saves.ts';
import { asText, loadSession, newSession, saveSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';

/** The one thing in this game that must never surprise anybody. */

/** As much of a browser as this needs. `full`: it says no to everything. */
function shelf({ full = false } = {}): Map<string, string> {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => { if (full) throw new Error('blocked'); return kept.get(key) ?? null; },
    setItem: (key: string, value: string) => { if (full) throw new Error('quota'); kept.set(key, value); },
    removeItem: (key: string) => void kept.delete(key),
  });
  return kept;
}
beforeEach(() => void shelf());
afterEach(() => { vi.unstubAllGlobals(); setLanguage('en'); });

const halfway = (last: Flag = 'chapterTwoDone'): Session => {
  const session = newSession();
  for (const flag of FLAGS.slice(0, FLAGS.indexOf(last) + 1)) session.flags[flag] = true;
  session.party = [createCreature('mansaurd', 31), createCreature('wickit', 12)];
  session.nails = 77;
  return session;
};

describe('a slot', () => {
  it('is empty until you put something in, and then it gives exactly that back', () => {
    for (const id of SLOT_IDS) expect(slotAt(id)).toBe('empty');
    const session = halfway();
    const at = new Date(2026, 11, 26, 0, 40);
    expect(keep('2', session, at)).toBe(true);
    expect(slotAt('2')).toEqual({ at, session });
    expect([slotAt('1'), slotAt('3'), slotAt('before')]).toEqual(['empty', 'empty', 'empty']);
  });

  it('stays the way it is while the game goes on', () => {
    const session = halfway();
    keep('1', session);
    session.nails = 0;
    session.party.pop();
    saveSession(session);
    const slot = slotAt('1');
    expect(isSaved(slot) && slot.session.nails).toBe(77);
    expect(isSaved(slot) && slot.session.party).toHaveLength(2);
    // And the other way round: what the game writes for itself is somewhere else.
    expect(loadSession().nails).toBe(0);
  });

  it('can be opened by a later version of the game', () => {
    const { visits: _visits, surprises: _surprises, ...old } = halfway();
    const kept = shelf();
    kept.set('ferrow-valley.slot.3', JSON.stringify({ at: 0, session: { ...old, version: 19 } }));
    const slot = slotAt('3');
    expect(isSaved(slot) && slot.session.version).toBe(newSession().version);
    expect(isSaved(slot) && slot.session.visits).toEqual({});
  });

  it('says so if it can’t be opened, and never pretends to be empty', () => {
    const kept = shelf();
    kept.set('ferrow-valley.slot.1', '{"at":1,"sess');
    kept.set('ferrow-valley.slot.2', JSON.stringify({ at: 0, session: { ...newSession(), version: newSession().version + 1 } }));
    kept.set('ferrow-valley.slot.3', 'null');
    expect([slotAt('1'), slotAt('2'), slotAt('3')]).toEqual(['unreadable', 'newer', 'unreadable']);
  });

  it('doesn’t promise anything in a browser that keeps nothing', () => {
    expect(canKeep()).toBe(true);
    shelf({ full: true });
    expect(canKeep()).toBe(false);
    expect(keep('1', newSession())).toBe(false);
    expect(slotAt('1')).toBe('unreadable');
  });
});

describe('a text', () => {
  it('that was copied can be pasted', () => {
    const session = halfway();
    expect(fromText(asText(session))).toEqual(session);
    expect(fromText(`\n  ${asText(session)}  \n`)).toEqual(session);
  });

  it('that isn’t a save is not a save', () => {
    const whole = asText(halfway());
    const nonsense = ['', 'milk, eggs, a boulder', 'null', '[]', '42', '"hello"', '{}', '{"version":"20"}', '{"version":1}', whole.slice(0, -1), whole.slice(1), whole.slice(0, 200),
      JSON.stringify({ ...halfway(), party: [] }), JSON.stringify({ ...halfway(), cell: undefined }), '{"version":-3}'];
    for (const text of nonsense) expect(fromText(text), text.slice(0, 40)).toBe('unreadable');
    expect(fromText(JSON.stringify({ version: 999 }))).toBe('newer');
  });
});

describe('what it says on it', () => {
  it('is the chapter you are in', () => {
    expect(chapterOf(newSession())).toBe(1);
    expect(chapterOf(halfway('chapterDone'))).toBe(2);
    expect(chapterOf(halfway('chapterTwoDone'))).toBe(3);
    expect(chapterOf({ flags: { ...halfway('letterOpened').flags, beatTollwether: true } })).toBe(7);
  });

  it('is something else before and after the end, in every language', () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      const { where, slot, goBack, before } = t().saves;
      expect(where(slot('1'), 6, 80)).not.toBe(where(slot('1'), 7, 80));
      expect(where(slot('1'), 6, 80)).toContain('80%');
      // It says what it is called in the list.
      expect(goBack).toContain(before);
      expect(t().restart.prompt).toContain(before);
    }
  });
});
