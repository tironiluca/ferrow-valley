import { afterEach, describe, expect, it } from 'vitest';
import { examine, talkTo } from '../src/data/story.ts';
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
    expect(italian.menu.letters({ plain: 1, express: 2, gold: 0 })).toBe('Lettere: 1 semplice, 2 prioritarie, 0 bordate d’oro.');
    expect(italian.skillBook.status('locked', 1)).toBe('Serve 1 punto');
    expect(italian.skillBook.status('locked', 2)).toBe('Servono 2 punti');
  });
});

describe('the clues for the ending', () => {
  const clues: Record<Language, { advert: RegExp; drawer: RegExp; odda: RegExp; letter: RegExp }> = {
    en: { advert: /crooked.*smudge/, drawer: /second.*cat/, odda: /didn’t know we’d asked/, letter: /open it later/ },
    it: { advert: /storte.*macchia/, drawer: /secondo.*gatto/, odda: /Non sapevo che ne avessimo chiesto/, letter: /aprirai più tardi/ },
  };

  it.each(Object.keys(LANGUAGES) as Language[])('are all there in "%s"', (language) => {
    setLanguage(language);
    const { advert, drawer, odda, letter } = clues[language];
    expect(examine('A')!.join(' ')).toMatch(advert);
    expect(examine('R')).toHaveLength(2);
    expect(examine('D')!.join(' ')).toMatch(drawer);
    expect(talkTo('odda', newSession()).lines[0]).toMatch(odda);
    expect(t().story.intro.join(' ')).toMatch(letter);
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
