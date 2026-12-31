import { afterEach, describe, expect, it } from 'vitest';
import { BEAST_IDS, heard, joined, solved } from '../src/data/legends.ts';
import { notebook, type Notebook } from '../src/data/notebook.ts';
import { befriended, FRIEND_IDS } from '../src/data/secrets.ts';
import { ADDRESSEES, FLAGS, objective, PLEAS, type Flag } from '../src/data/story.ts';
import { SHADES, told } from '../src/data/shades.ts';
import { roundsOf, WORK_DONE, WORK_IDS } from '../src/data/works.ts';
import { newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';

/** It may only know what the player knows, and it has to know when to say nothing. */

const languages = Object.keys(LANGUAGES) as Language[];
const after = (...flags: Flag[]): Session => {
  const session = newSession();
  for (const flag of flags) session.flags[flag] = true;
  // Nobody gets one of these flags without having done the work, except for saves from before there was any. Those are in expansion.test.ts.
  for (const id of WORK_IDS) if (session.flags[WORK_DONE[id]]) session.works[id] = roundsOf(id);
  return session;
};
/** FLAGS keeps all duels together at the end. Two of them are part of the story, so here they are where they happen. */
const STORY: readonly Flag[] = FLAGS.filter((flag) => flag !== 'beatTobin' && flag !== 'beatTollwether').flatMap((flag): Flag[] =>
  flag === 'sootkitAsked' ? ['beatTobin', flag] : flag === 'laboursSeen' ? ['beatTollwether', flag] : [flag]);
/** Everything up to and including this, in the order in which it happens. */
const until = (last: Flag, ...without: Flag[]): Session => after(...STORY.slice(0, STORY.indexOf(last) + 1).filter((flag) => !without.includes(flag)));
const pages = ({ now, open, chapters }: Notebook): string[] => [now, ...open, ...chapters.flatMap(({ lines }) => lines)];

afterEach(() => setLanguage('en'));

describe('the notebook', () => {
  it('is nearly empty on the first day', () => {
    const { open, chapters } = notebook(newSession());
    expect(open).toEqual([]);
    expect(chapters).toEqual([]);
    const morning = notebook(after('introSeen'));
    expect(morning.open).toEqual([t().notebook.open.letter]);
    expect(morning.chapters.map(({ lines }) => lines)).toEqual([[t().notebook.happened.call]]);
  });

  it('always starts with the same line that is at the top of the screen', () => {
    for (const flag of STORY) {
      const session = until(flag);
      expect(notebook(session).now, flag).toBe(objective(session).text);
    }
  });

  it('writes down one thing after the other, and never before it has happened', () => {
    const { happened } = t().notebook;
    let known = new Set<string>();
    for (const [i, flag] of STORY.entries()) {
      const now = new Set(pages(notebook(until(flag))).filter((line) => Object.values(happened).includes(line)));
      // What happened stays true, so nothing disappears again.
      for (const line of known) expect(now.has(line), `${flag}: ${line}`).toBe(true);
      // And whatever is new has something to do with what has just happened.
      // Whoever sees the High Meadow for the first time has also got to the other side of the mountain.
      if (i > 0 && now.size > known.size) expect(now.size - known.size, flag).toBe(flag === 'highSeen' ? 2 : 1);
      known = now;
    }
    expect(known.size).toBe(Object.keys(happened).length);
  });

  it('has the chapter you are in at the top', () => {
    const { chapters } = notebook(until('orderRead'));
    expect(chapters.map(({ title }) => title)).toEqual([t().notebook.chapters[1], t().notebook.chapters[0]]);
  });

  it('stops wondering as soon as you know', () => {
    const { open } = t().notebook;
    const questions: [keyof typeof open, Flag, Flag][] = [
      ['letter', 'introSeen', 'letterOpened'], ['vote', 'millRunning', 'voted'], ['drawer', 'metJosper', 'josperTold'], ['pile', 'beatTollwether', 'cellarOpen'],
      ['it', 'beatSphinx', 'adelaAnswered'], ['hoof', 'beatAtlas', 'adelaAnswered'], ['channels', 'millAsked', 'millDrained'], ['groove', 'gorgeSeen', 'gorgeCrossed'],
      ['back', 'repliesTaken', 'upAgain'],
    ];
    for (const [id, since, known] of questions) {
      expect(notebook(newSession()).open, id).not.toContain(open[id]);
      expect(notebook(after(since)).open, id).toContain(open[id]);
      expect(notebook(after(since, known)).open, id).not.toContain(open[id]);
    }
    const all = SHADES.map(told);
    expect(notebook(after('repliesTaken', ...all.slice(1))).open).toContain(open.answers);
    expect(notebook(after('repliesTaken', ...all)).open).not.toContain(open.answers);
  });

  it('says who has had their plea, and how many answers have arrived, but not who is still waiting for one', () => {
    const some = after('pleasTaken', 'sealed', 'oddaAnswered', 'pimAnswered');
    expect(pages(notebook(some))).toContain(t().notebook.read(['Odda', 'Pim']));
    expect(pages(notebook(after('repliesTaken', told(SHADES[0]))))).toContain(t().notebook.told(1));
    for (const flag of [...ADDRESSEES.map((npc) => PLEAS[npc]), ...SHADES.map(told)]) expect(pages(notebook(after(flag))).join(' '), flag).not.toMatch(/undefined/);
  });
});

describe('the notebook keeps quiet', () => {
  it('while nobody tells you what to do', () => {
    // From the moment Lancelynx is gone until there is a plea in your hand. There is no arrow either.
    const alone = until('catLeft');
    expect(notebook(alone).open).toEqual([]);
    expect(notebook(alone).now).toBe(t().later.goals.nobodyTells);
    expect(notebook(until('pleasTaken')).open).not.toEqual([]);
  });

  it('about the prophecy that nobody has asked you to read out', () => {
    for (const last of ['metTollwether', 'beatTollwether'] as const) {
      expect(notebook(until(last, 'prophecyTold'))).toEqual(notebook({ ...until(last), flags: { ...until(last).flags, prophecyTold: true } }));
    }
  });

  it('about the slate', () => {
    for (const [language, slate] of [['en', /slate|six words/i], ['it', /lavagna|sei parole/i]] as const) {
      setLanguage(language);
      for (const flag of STORY) expect(pages(notebook(until(flag))).join(' '), flag).not.toMatch(slate);
    }
  });

  it('about whoever might come along if you kept coming by', () => {
    for (const last of ['chapterTwoDone', 'homeAgain', 'letterOpened'] as const) {
      const before = notebook(until(last));
      for (const friend of FRIEND_IDS) {
        const session = until(last);
        session.flags[befriended(friend)] = true;
        session.visits = { [friend]: 5 };
        expect(notebook(session), `${last}, ${friend}`).toEqual(before);
      }
    }
  });

  it('about what you walked past', () => {
    // Nobody has to take the cart, light the lamps, ask the Sootkit, climb down the Labours or go under the mill.
    const skipped = ['tookCart', 'lampsThanked', 'sootkitAsked', 'sootkitLeft', 'laboursSeen'] as const;
    const lines = pages(notebook(until('beatTollwether', ...skipped)));
    const { cart, lamps, half, torn, labours, window } = t().notebook.happened;
    for (const line of [cart, lamps, half, torn, labours, window]) expect(lines).not.toContain(line);
  });
});

it('mentions a beast from the day you hear about it until it comes along, and only once', () => {
  for (const id of BEAST_IDS) {
    const goal = t().legends.goal(id);
    const spring = until('letterOpened');
    const count = (session: Session) => pages(notebook(session)).filter((line) => line === goal).length;
    expect(count(spring), id).toBeLessThanOrEqual(1);
    spring.flags[heard(id)] = true;
    expect(count(spring), id).toBe(1);
    spring.flags[solved(id)] = true;
    expect(count(spring), id).toBe(1);
    spring.flags[joined(id)] = true;
    expect(notebook(spring).open, id).not.toContain(goal);
  }
});

it.each(languages)('is written in short lines in "%s"', (language) => {
  setLanguage(language);
  const { happened, open, read, told: arrived, chapters } = t().notebook;
  expect(chapters).toHaveLength(7);
  for (const line of [...Object.values(happened), ...Object.values(open), read(['Odda', 'Bram', 'Pim', 'Tobin Rook', 'Adela Ferrow']), arrived(5)]) {
    expect(line.match(/[.?!](?=\s|$)/g)!.length, line).toBeLessThanOrEqual(3);
    expect(line.length, line).toBeLessThanOrEqual(120);
    // It is the Hero's own handwriting, so nobody is talking to "you".
    expect(line, line).not.toMatch(/^\(|\byou\b|\byour\b/i);
  }
});
