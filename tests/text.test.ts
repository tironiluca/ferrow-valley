import { afterEach, describe, expect, it } from 'vitest';
import { examine } from '../src/data/finds.ts';
import { MAPS, type MapId } from '../src/data/map.ts';
import { FLAGS, objective, type Flag } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { NPC_IDS, whereIs } from '../src/data/whereabouts.ts';
import { NO_MODIFIERS } from '../src/core/modifiers.ts';
import { GEAR_IDS, improvements, wearing, type GearId } from '../src/data/smithy.ts';
import { maxRank, modifiersOf, SKILL_IDS, type SkillId } from '../src/data/skills.ts';
import { legendJoined, meet, newSession } from '../src/state.ts';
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

/** What it says when you look at the first one of these on the first day. */
function read(map: MapId, tile: string): readonly string[] {
  const y = MAPS[map].tiles.findIndex((row) => row.includes(tile));
  return examine(map, { x: MAPS[map].tiles[y]!.indexOf(tile), y }, newSession())!.lines;
}

describe('Italian', () => {
  const english = new Map(entries(en));
  const translated = new Map(entries(italian));

  it('has exactly the same texts, line by line', () => {
    expect([...translated.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it('is really translated', () => {
    const copied = [...english].filter(([path, text]) => typeof text === 'string' && text.length > 5 && translated.get(path) === text);
    // The valley and its one town have the same name everywhere.
    expect(copied.map(([path]) => path).sort()).toEqual(['later.credits.title', 'places.tallow']);
  });

  it('gives every line to the same voice: brackets stay brackets', () => {
    for (const [path, text] of english) {
      const other = translated.get(path);
      if (typeof text !== 'string' || typeof other !== 'string') continue;
      expect(other.startsWith('('), path).toBe(text.startsWith('('));
      expect(other === '', path).toBe(text === '');
    }
  });

  it('gets its articles and plurals right', () => {
    expect(italian.battle.appears('ballotross')).toMatch(/^Una Ballotross selvatica/);
    expect(italian.battle.appears('wickit')).toMatch(/^Un Wickit selvatico/);
    expect(italian.battle.appears('smokestoat')).toMatch(/^Uno Smokestoat selvatico/);
    expect(italian.battle.who('smokestoat', true)).toBe('Lo Smokestoat');
    expect(italian.battle.who('sootkit', true)).toBe('Il Sootkit');
    expect(italian.menu.vows({ plain: 1, solemn: 2, gold: 0 })).toBe('Giuramenti: 1 semplice, 2 solenni, 0 bordati d’oro.');
    expect(italian.skillBook.costs(1, false)).toBe('Serve 1 punto');
    expect(italian.skillBook.costs(2, false)).toBe('Servono 2 punti');
    const articles = { squidoodle: 'Lo', sparrocket: 'Lo', shrimpoo: 'Lo', swinferno: 'Lo', symphython: 'Il', sturgeneral: 'Lo', owlphabet: 'L’', acorntant: 'L’', dreadnoodle: 'Il', umbrellyfish: 'L’' } as const;
    for (const [id, article] of Object.entries(articles)) expect(italian.battle.who(id as keyof typeof articles, true), id).toMatch(new RegExp(`^${article}`));
  });
});

describe('the clues for the ending', () => {
  const clues: Record<Language, { call: RegExp; drawer: RegExp; odda: RegExp; letter: RegExp; quest: RegExp }> = {
    en: { call: /crooked.*smudge/, drawer: /second.*cat/, odda: /didn’t know we’d asked/, letter: /open it later/, quest: /seal: QUEST/ },
    it: { call: /storte.*macchia/, drawer: /secondo.*gatto/, odda: /Non sapevo che ne avessimo chiesto/, letter: /aprirai più tardi/, quest: /sigillo: IMPRESA/ },
  };

  it.each(Object.keys(LANGUAGES) as Language[])('are all there in "%s"', (language) => {
    setLanguage(language);
    const { call, drawer, odda, letter, quest } = clues[language];
    expect(read('guild', 'A').join(' ')).toMatch(call);
    expect(read('guild', 'R')).toHaveLength(2);
    expect(read('guild', 'D').join(' ')).toMatch(drawer);
    expect(talkTo('odda', newSession()).lines[0]).toMatch(odda);
    expect(t().story.intro.join(' ')).toMatch(letter);
    expect(read('guild', 'p').join(' ')).toMatch(quest);
  });
});

describe('the clues in chapter two', () => {
  const clues: Record<Language, { drawer: RegExp; doorstep: RegExp; hill: RegExp; oil: RegExp; hook: RegExp; flood: RegExp; upsideDown: RegExp; seals: RegExp }> = {
    en: { drawer: /second drawer/, doorstep: /wouldn’t, either/, hill: /up the hill, towards the dam/, oil: /Eleven/, hook: /shape of a cape/, flood: /over all of them/, upsideDown: /upside down/, seals: /two seals/ },
    it: { drawer: /secondo cassetto/, doorstep: /nemmeno io/, hill: /su per la collina, verso la diga/, oil: /Undici/, hook: /forma di un mantello/, flood: /superate tutte/, upsideDown: /sottosopra/, seals: /due sigilli/ },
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
    expect(read('jospers', 'S').join(' ')).toMatch(clue.oil);
    expect(read('jospers', 'C').join(' ')).toMatch(clue.hook);
    expect(read('road', 'q').join(' ')).toMatch(clue.flood);
    expect(talkTo('tobin', newSession()).lines.join(' ')).toMatch(clue.upsideDown);
    expect(talkTo('adela', after('beatTobin', 'metJosper')).lines.join(' ')).toMatch(clue.hill);
    expect(talkTo('josper', after('beatTobin', 'metJosper', 'orderRead')).lines.join(' ')).toMatch(clue.seals);
  });

  it('keep "please" for letters and ballots, so it stays worth something', () => {
    for (const [messages, word] of [[en, /please/i], [italian, /per favore/i]] as const) {
      const used = entries(messages).filter(([, text]) => typeof text === 'string' && word.test(text)).map(([path]) => path);
      // A ballot, five pleas nobody had read, the call on the wall, and the letter. That is all of them.
      for (const path of used) expect(path).toMatch(/^(story\.legendaryJoined\.2|later\.pleas\.\w+\.paper\.\d|later\.ending\.(call\.\d|lastWord))$/);
      expect(used).toHaveLength(7);
    }
  });

  it('leave nobody speechless: everybody has something to say after every step', () => {
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      for (let i = 0; i <= FLAGS.length; i++) {
        const session = after(...FLAGS.slice(0, i));
        for (const npc of NPC_IDS) {
          if (!whereIs(npc, session)) continue;
          const { lines, choice } = talkTo(npc, session);
          expect(lines.length + (choice ? 1 : 0), `${npc} after ${FLAGS[i - 1]}`).toBeGreaterThan(0);
        }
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

describe('what the buttons promise', () => {
  /** Every percentage in a skill's text, compared with what the rules really do. */
  const percent = (id: SkillId, rank: number): number | undefined => {
    const m = modifiersOf({ ranks: { [id]: rank }, equipped: [id] });
    switch (id) {
      case 'packedLunch': return m.rest;
      case 'deepPockets': return m.findRate;
      case 'nightSchool': return m.xpRate - 1;
      case 'goodExample': return m.benchShare;
      case 'luckyCape': return m.luckyBonus;
      case 'stiffUpperLip': return m.grit;
      case 'silverTongue': return m.offerRate - 1;
      case 'finePrint': return m.vowSaved;
      case 'softShoes': return 1 - m.encounterRate;
      case 'loudWhistle': return m.encounterRate - 1;
      case 'bottomless': return m.itemSaved;
      case 'midasGlove': return m.nailRate - 1;
      case 'smallTalk': return m.wrongOffer / NO_MODIFIERS.wrongOffer - 1;
      default: return undefined;
    }
  };

  it.each([['en', en], ['it', italian]] as const)('is what the rules do, in "%s"', (_, messages) => {
    let checked = 0;
    for (const id of SKILL_IDS) {
      for (let rank = 1; rank <= maxRank(id); rank++) {
        const text = messages.skills[id].detail(rank);
        expect(text, `${id} ${rank}`).toBeTruthy();
        const said = /(\d+)%/.exec(text);
        if (!said) continue;
        expect(Number(said[1]), `${id} ${rank}`).toBe(Math.round(percent(id, rank)! * 100));
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it.each([['en', en, ['twice', 'three times', 'four times']], ['it', italian, ['due volte', 'tre volte', 'quattro volte']]] as const)('stays true after the legend has joined, in "%s"', (_, messages, times) => {
    const { detail, told } = messages.skills.oldStories;
    times.forEach((said, i) => {
      expect(modifiersOf({ ranks: { oldStories: i + 1 }, equipped: ['oldStories'] }).legendaryRate).toBe(i + 2);
      expect(detail(i + 1)).toContain(said);
      expect(told!(i + 1)).toContain(said);
      expect(told!(i + 1)).not.toBe(detail(i + 1));
    });
  });

  it('knows when the hunt is over', () => {
    const session = newSession();
    expect(legendJoined(session)).toBe(false);
    meet(session, 'ballotross');
    expect(legendJoined(session)).toBe(true);
  });

  /** The same promise for what the smith makes. */
  const worth = (id: GearId, rank: number): number => {
    const m = wearing(NO_MODIFIERS, { [id]: rank });
    return { sword: (m.dealt - 1) * 100, shield: (1 - m.taken) * 100, helmet: (1 - m.foeLuck) * 100, boots: m.dodge * 100, satchel: m.bag }[id];
  };
  it.each([['en', en], ['it', italian]] as const)('says what the smith’s work does, in "%s"', (_, messages) => {
    for (const id of GEAR_IDS) for (let rank = 0; rank <= improvements(id); rank++) {
      const text = messages.gear[id].detail(rank);
      expect(text, `${id} ${rank}`).toBeTruthy();
      if (rank > 0) expect(Number(/\d+/.exec(text)![0]), `${id} ${rank}`).toBe(Math.round(worth(id, rank)));
    }
  });

  it.each([['en', en], ['it', italian]] as const)('has a name of its own for every move and item, in "%s"', (_, messages) => {
    const names = [...Object.values(messages.moves), ...Object.values(messages.items).map((item) => item.name)];
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
    // Two of these fit next to each other on a small phone.
    for (const name of names) expect(name.length, name).toBeLessThanOrEqual(26);
  });
});
