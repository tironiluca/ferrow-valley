import { afterEach, describe, expect, it } from 'vitest';
import { examine, FLAGS, NPCS, objective, talkTo, type Flag, type NpcId } from '../src/data/story.ts';
import { newSession } from '../src/state.ts';
import { en } from '../src/text/en.ts';
import { it as italian } from '../src/text/it.ts';
import { bestLanguage, LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';

/*
 * The compiler already guarantees that nothing is missing. These tests look for what it can't see:
 * lines that were skipped, texts that were copied but never translated, and clues that got lost on the way.
 */

type Entry = [path: string, value: string | ((...args: never[]) => string)];

function entries(value: unknown, path = ''): Entry[] {
  if (typeof value === 'string' || typeof value === 'function') return [[path, value as Entry[1]]];
  return Object.entries(value as object).flatMap(([key, child]) => entries(child, path ? `${path}.${key}` : key));
}

afterEach(() => setLanguage('en'));

describe('Italian', () => {
  const english = new Map(entries(en));
  const translated = new Map(entries(italian));

  it('has exactly the same texts, line by line', () => {
    expect([...translated.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it('is really translated', () => {
    const copied = [...english].filter(([path, text]) => typeof text === 'string' && text.length > 5 && translated.get(path) === text);
    expect(copied.map(([path]) => path)).toEqual([]);
  });

  it('gives every line to the same voice: brackets stay brackets', () => {
    for (const [path, text] of english) {
      const other = translated.get(path);
      if (typeof text !== 'string' || typeof other !== 'string') continue;
      expect(other.startsWith('('), path).toBe(text.startsWith('('));
      expect(other.trim(), path).not.toBe('');
    }
  });

  it('gets its articles and plurals right', () => {
    expect(italian.battle.appears('ballotross')).toMatch(/^Una Ballotross selvatica/);
    expect(italian.battle.appears('wickit')).toMatch(/^Un Wickit selvatico/);
    expect(italian.battle.appears('smokestoat')).toMatch(/^Uno Smokestoat selvatico/);
    expect(italian.battle.who('smokestoat', true)).toBe('Lo Smokestoat');
    expect(italian.battle.who('sootkit', true)).toBe('Il Sootkit');
    expect(italian.menu.vows({ plain: 1, solemn: 2, gold: 0 })).toBe('Giuramenti: 1 semplice, 2 solenni, 0 bordati d’oro.');
    expect(italian.skillBook.status('locked', 1)).toBe('Serve 1 punto');
    expect(italian.skillBook.status('locked', 2)).toBe('Servono 2 punti');
  });
});

describe('the clues for the ending', () => {
  const clues: Record<Language, { advert: RegExp; drawer: RegExp; odda: RegExp; letter: RegExp; quest: RegExp }> = {
    en: { advert: /crooked.*smudge/, drawer: /second.*cat/, odda: /didn’t know we’d asked/, letter: /open it later/, quest: /stamped: QUEST/ },
    it: { advert: /storte.*macchia/, drawer: /secondo.*gatto/, odda: /Non sapevo che ne avessimo chiesto/, letter: /aprirai più tardi/, quest: /timbro: IMPRESA/ },
  };

  it.each(Object.keys(LANGUAGES) as Language[])('are all there in "%s"', (language) => {
    setLanguage(language);
    const { advert, drawer, odda, letter, quest } = clues[language];
    expect(examine('guild', 'A')!.join(' ')).toMatch(advert);
    expect(examine('guild', 'R')).toHaveLength(2);
    expect(examine('guild', 'D')!.join(' ')).toMatch(drawer);
    expect(talkTo('odda', newSession()).lines[0]).toMatch(odda);
    expect(t().story.intro.join(' ')).toMatch(letter);
    expect(examine('guild', 'p')!.join(' ')).toMatch(quest);
  });
});

describe('the clues in chapter two', () => {
  const clues: Record<Language, { drawer: RegExp; doorstep: RegExp; hill: RegExp; oil: RegExp; hook: RegExp; flood: RegExp; upsideDown: RegExp; stamps: RegExp }> = {
    en: { drawer: /second drawer/, doorstep: /wouldn’t, either/, hill: /up the hill, towards the dam/, oil: /Eleven/, hook: /shape of a cape/, flood: /over all of them/, upsideDown: /upside down/, stamps: /two stamps/ },
    it: { drawer: /secondo cassetto/, doorstep: /nemmeno io/, hill: /su per la collina, verso la diga/, oil: /Undici/, hook: /forma di un mantello/, flood: /superate tutte/, upsideDown: /sottosopra/, stamps: /due timbri/ },
  };
  const after = (...flags: Flag[]) => {
    const session = newSession();
    for (const flag of flags) session.flags[flag] = true;
    return session;
  };

  it.each(Object.keys(LANGUAGES) as Language[])('are all there in "%s"', (language) => {
    setLanguage(language);
    const clue = clues[language];
    const josper = talkTo('josper', newSession());
    expect(josper.lines.join(' ')).toMatch(clue.drawer);
    expect(josper.after!.join(' ')).toMatch(clue.doorstep);
    expect(talkTo('nell', newSession()).lines.join(' ')).toMatch(new RegExp(clue.oil, 'i'));
    expect(examine('jospers', 'S')!.join(' ')).toMatch(clue.oil);
    expect(examine('jospers', 'C')!.join(' ')).toMatch(clue.hook);
    expect(examine('road', 'q')!.join(' ')).toMatch(clue.flood);
    expect(talkTo('tobin', newSession()).lines.join(' ')).toMatch(clue.upsideDown);
    expect(talkTo('registrar', after('beatTobin', 'metJosper')).lines.join(' ')).toMatch(clue.hill);
    expect(talkTo('josper', after('beatTobin', 'metJosper', 'orderRead')).lines.join(' ')).toMatch(clue.stamps);
  });

  it('keep "please" for letters and ballots, so it stays worth something', () => {
    for (const [messages, word] of [[en, /please/i], [italian, /per favore/i]] as const) {
      const used = entries(messages).filter(([, text]) => typeof text === 'string' && word.test(text)).map(([path]) => path);
      expect(used).toEqual(['story.legendaryJoined.2']);
    }
  });

  it('leave nobody speechless: everybody has something to say after every step', () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      for (let i = 0; i <= FLAGS.length; i++) {
        const session = after(...FLAGS.slice(0, i));
        for (const npc of Object.keys(NPCS) as NpcId[]) expect(talkTo(npc, session).lines.length, npc).toBeGreaterThan(0);
        expect(objective(session).text).not.toBe('');
      }
    }
  });
});

describe('choosing a language', () => {
  it('takes the first one we have', () => {
    expect(bestLanguage(['it-IT', 'en'])).toBe('it');
    expect(bestLanguage([null, 'fr-CH', 'IT', 'en'])).toBe('it');
    expect(bestLanguage(['fr', 'de'])).toBe('en');
    expect(bestLanguage([])).toBe('en');
  });
});
