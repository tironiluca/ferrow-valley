import { afterEach, describe, expect, it } from 'vitest';
import { createCreature, evolve, MAX_LEVEL } from '../src/core/formulas.ts';
import { leapsAt, practise } from '../src/core/practice.ts';
import { evenGifts, GRADES } from '../src/core/gifts.ts';
import { CHAPTERS, progressOf, WORTH } from '../src/core/progress.ts';
import { seededRng } from '../src/core/rng.ts';
import { simulateTeams, type Player } from '../src/core/simulate.ts';
import { canLeave, isBelow, PARTY_LIMIT, teamOf } from '../src/core/team.ts';
import { findPath } from '../src/core/world.ts';
import type { Creature, Gifts, SpeciesId } from '../src/core/types.ts';
import { challenger, CHALLENGER_IDS, KEEPERS, won, type ChallengerId } from '../src/data/challengers.ts';
import { BEAST_IDS, joined } from '../src/data/legends.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { examine } from '../src/data/finds.ts';
import { lampId, landingOf, lampsOf, LEGENDARY, ledgeAt, MAPS, type Flags, type MapId } from '../src/data/map.ts';
import { maxRank, SKILL_IDS, SLOTS } from '../src/data/skills.ts';
import { GEAR_IDS, improvements } from '../src/data/smithy.ts';
import { FLAGS, objective, type Flag } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { NPC_IDS, NPCS, whereIs, type NpcId } from '../src/data/whereabouts.ts';
import { migrate, newSession } from '../src/state.ts';
import { en } from '../src/text/en.ts';
import { it as italian } from '../src/text/it.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { isAside, onFoot } from './explore.ts';

/** Chapter three, the Waterfall, and everything that came with them. */

afterEach(() => setLanguage('en'));

const after = (...raised: Flag[]) => {
  const session = newSession();
  for (const flag of raised) session.flags[flag] = true;
  return session;
};
const everyFlagBefore = (flag: Flag) => FLAGS.slice(0, FLAGS.indexOf(flag));
const isHere = (id: NpcId, state: { flags: Flags }) => !!whereIs(id, state);
const top = (id: ChallengerId) => Math.max(...challenger(id).team.map(({ level }) => level));

describe('challengers', () => {
  /** Six ordinary friends, each as far grown as their level allows. */
  const partyAt = (level: number): Creature[] =>
    (['lancelynx', 'thatchling', 'weirling', 'wickit', 'potmole', 'clockatoo'] as const).map((start, i) => {
      const at = level - (i > 0 ? 1 : 0);
      let creature = createCreature(start, at);
      for (let next = SPECIES[creature.species].evolution; next?.into && next.level <= at; next = SPECIES[creature.species].evolution) creature = evolve(creature, next.into);
      return practise(creature, leapsAt(at) - Math.min(4, leapsAt(at)), seededRng(i + 5)).creature;
    });
  const rate = (id: ChallengerId, party: readonly Creature[], player: Player) => simulateTeams(party, teamOf(id), { foe: challenger(id).foe }, 40, player).winRate;

  for (const id of [...KEEPERS, 'tollwether'] as const) {
    it(`${id} can be beaten four levels early by thinking, and not by pressing buttons`, () => {
      const [careful, careless] = (['careful', 'careless'] as const).map((player) => rate(id, partyAt(top(id) - 4), player));
      expect(careful).toBeGreaterThan(0.55);
      expect(careless).toBeLessThan(0.85);
      expect(careful! - careless!).toBeGreaterThan(0.1);
    });
  }

  it('are fair on the same level, all the way up', () => {
    for (const id of [...KEEPERS.slice(0, 5), 'tollwether', 'corvin', 'weirwolf'] as const) expect(rate(id, partyAt(top(id)), 'careful'), id).toBeGreaterThan(0.85);
  });

  it('get stronger on the way down, and end just below the top', () => {
    const levels = KEEPERS.map(top);
    levels.slice(1).forEach((level, i) => expect(level).toBeGreaterThan(levels[i]! + 3));
    expect(levels.at(-1)).toBeGreaterThan(MAX_LEVEL - 6);
    expect(levels.at(-1)).toBeLessThan(MAX_LEVEL);
  });

  it('bring nobody who is too young for what they look like', () => {
    const born = new Map(Object.values(SPECIES).flatMap(({ evolution }) => (evolution?.into ? [[evolution.into, evolution.level] as const] : [])));
    for (const id of CHALLENGER_IDS) {
      const { team } = challenger(id);
      expect(team.length, id).toBeLessThanOrEqual(PARTY_LIMIT);
      for (const { species, level } of team) expect(level, `${species} of ${id}`).toBeGreaterThanOrEqual(born.get(species) ?? 1);
    }
  });

  it('bring the same team every time, and tell you how big it is before you say yes', () => {
    expect(teamOf('atlas')).toEqual(teamOf('atlas'));
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      for (const id of CHALLENGER_IDS.filter((one) => one !== 'tobin' && one !== 'narcissus')) {
        const fight = talkTo(id, after(...everyFlagBefore('beatWilmot'), 'metTollwether')).choice!.options.find((option) => option.then === 'duel');
        expect(fight?.detail, id).toContain(String(top(id)));
      }
    }
  });
});

describe('the High Meadow and the Waterfall', () => {
  /** Without any help. The river on the High Meadow has a bridge again as soon as you have been to the other side. */
  const at = (map: MapId, flags: readonly Flag[] = []) => onFoot(after(...flags), map);
  const arrive = (from: MapId, to: MapId) => MAPS[from].exits.find((exit) => exit.to === to)!.arrive;

  it('let you walk up to everybody, and home again', () => {
    const square = arrive('echoCave', 'highMeadow');
    for (const id of NPC_IDS) {
      if (NPCS[id].map === 'highMeadow') expect(findPath(square, NPCS[id].cell, at('highMeadow', ['sootkitLeft', 'laboursSeen'])), id).toBeDefined();
    }
    // The last gate waits for the last answer.
    for (const exit of MAPS.highMeadow.exits) expect(!!findPath(square, exit.at, at('highMeadow', ['sootkitLeft', 'laboursSeen'])), exit.to).toBe(exit.to !== 'gorge');
    expect(findPath(square, MAPS.highMeadow.exits.find((exit) => exit.to === 'gorge')!.at, at('highMeadow', everyFlagBefore('gorgeSeen')))).toBeDefined();
    for (const lamp of lampsOf('highMeadow')) expect(findPath(square, lamp, at('highMeadow', ['laboursSeen']))).toBeDefined();
  });

  it('put a keeper on every staircase, who only moves for a laurel', () => {
    const start = arrive('highMeadow', 'waterfall');
    KEEPERS.forEach((id, i) => {
      const before = KEEPERS.slice(0, i).map(won);
      // You can get as far as their ledge, to nobody after that, and always back out. What is on the ledge is in wonders.test.ts.
      expect(ledgeAt(NPCS[id].cell), id).toBe(i);
      expect(findPath(start, landingOf(i), at('waterfall', before)), id).toBeDefined();
      expect(findPath(start, NPCS[id].cell, at('waterfall', before)), id).toBeUndefined();
      const next = KEEPERS[i + 1];
      if (next) expect(findPath(start, NPCS[next].cell, at('waterfall', before)), next).toBeUndefined();
      expect(findPath(landingOf(i), MAPS.waterfall.exits[0]!.at, at('waterfall', before)), `${id} and back`).toBeDefined();
    });
    const all = KEEPERS.map(won);
    for (const id of KEEPERS) expect(findPath(start, whereIs(id, after(...all))!.cell, at('waterfall', all)), id).toBeDefined();
  });

  it('wait until the story is over, and then show you the way from the first laurel to the last', () => {
    const session = after(...everyFlagBefore('highSeen'));
    expect(objective(session).npc).toBeUndefined();
    session.flags.highSeen = true;
    expect(objective(session).npc).toBe('tollwether');
    session.flags.beatTollwether = true;
    expect(objective(session)).toMatchObject({ at: { map: 'guild' } });
    for (const flag of everyFlagBefore(won(CHALLENGER_IDS[0]!))) session.flags[flag] = true;
    for (const id of KEEPERS) {
      expect(objective(session).npc).toBe(id);
      session.flags[won(id)] = true;
    }
    // After that there is only what stories are about.
    for (const id of BEAST_IDS) session.flags[joined(id)] = true;
    expect(objective(session).npc).toBeUndefined();
  });

  it('let you read them the prophecy. Nobody reminds you, and you can only do it once', () => {
    const talk = (...flags: Flag[]) => talkTo('tollwether', after('highSeen', 'metTollwether', ...flags)).choice?.options ?? [];
    expect(talk().filter((option) => option.sets === 'prophecyTold')).toHaveLength(1);
    expect(talk('prophecyTold').filter((option) => option.sets === 'prophecyTold')).toHaveLength(0);
    // It doesn't matter when. Before the old path, or after it, or in the middle.
    const path = ['pathShown', 'halfFound', 'pageFound', 'pageShown'] as const;
    for (const n of [1, 2, 4]) expect(talk(...path.slice(0, n)).filter((option) => option.sets === 'prophecyTold'), path[n - 1]).toHaveLength(1);
    expect(talk(...path, 'prophecyTold').filter((option) => option.sets === 'prophecyTold')).toHaveLength(0);
    for (const flag of FLAGS.slice(FLAGS.indexOf('highSeen') + 1)) expect(objective(after(...everyFlagBefore(flag))).text, flag).not.toMatch(/prophecy/i);
  });

  it('show you where the Sootkit went, if you were the one who sent it away', () => {
    expect(isHere('sootkitHome', after())).toBe(false);
    expect(isHere('sootkitHome', after('sootkitAsked'))).toBe(false);
    expect(isHere('sootkitHome', after('sootkitLeft'))).toBe(true);
  });

  it('hints at who minded the sluices, long before anybody says why it matters', () => {
    const sluice = { en: /sluice/i, it: /paratoi/i };
    for (const language of Object.keys(LANGUAGES) as Language[]) {
      setLanguage(language);
      const lines = (map: MapId, tile: string, ...flags: Flag[]) => {
        const y = MAPS[map].tiles.findIndex((row) => row.includes(tile));
        return examine(map, { x: MAPS[map].tiles[y]!.indexOf(tile), y }, after(...flags))!.lines.join(' ');
      };
      // Neither of them needs a laurel, and neither of them gives away who is standing at the top.
      for (const clue of [lines('road', 'q', 'roadSeen'), lines('highMeadow', 'w', 'highSeen')]) {
        expect(clue).toMatch(sluice[language]);
        expect(clue).not.toMatch(/oxbough|hoof|zoccolo/i);
      }
      const { adela } = t().later.pleas;
      expect(adela.after.filter((line) => sluice[language].test(line))).toHaveLength(1);
      // She hasn't told anybody yet when she sends you up the hill.
      expect(JSON.stringify(t().story.adela)).not.toMatch(sluice[language]);
      // In spring the stone has a line about something else, because this one is no longer true.
      expect(lines('road', 'q', 'damMended')).not.toMatch(sluice[language]);
    }
  });

  it('hide the clues in both languages', () => {
    const clues = [
      [en, ['Only until we mend it', 'hoofprint', 'NO CAT REQUIRED', 'we asked first']],
      [italian, ['Finché non la ripariamo', 'impronta di uno zoccolo', 'GATTO NON RICHIESTO', 'abbiamo chiesto prima noi']],
    ] as const;
    for (const [messages, lines] of clues) {
      const all = JSON.stringify(messages.story);
      for (const line of lines) expect(all).toContain(line);
    }
  });
});

describe('the Sootkit nobody asked', () => {
  const LANGUAGE_IDS = Object.keys(LANGUAGES) as Language[];
  /** The story up to here, with Tobin beaten and nothing said to the Sootkit, except for `answer`. */
  const upTo = (last: Flag, ...answer: Flag[]) => {
    const settled: Flag[] = ['sootkitAsked', 'sootkitLeft'];
    return after(...everyFlagBefore(last).filter((flag) => !isAside(flag) && !settled.includes(flag)), last, 'beatTobin', ...answer);
  };
  const placesOf = (state: { flags: Flags }) => (['sootkit', 'sootkitHome'] as const).flatMap((id) => whereIs(id, state)?.map ?? []);

  it('waits in the square until the others have their pacts back, and then goes up the hill by itself', () => {
    // Not a word to it, or "Say nothing yet". The game can't tell them apart, and shouldn't.
    const [wait] = talkTo('sootkit', upTo('chapterTwoDone')).choice!.options;
    expect([wait!.sets, wait!.then]).toEqual([undefined, undefined]);
    for (const last of ['inTallow', 'chapterTwoDone', 'highSeen', 'catLeft', 'pimAnswered'] as const) expect(placesOf(upTo(last)), last).toEqual(['tallow']);
    expect(placesOf(upTo('tobinAnswered'))).toEqual(['highMeadow']);
    // Everybody is there that night. Nobody was ordered to come, and this one least of all.
    expect(placesOf(upTo('adelaAnswered'))).toEqual(['dam']);
    for (const last of ['damMended', 'letterOpened', 'wayDownDone'] as const) expect(placesOf(upTo(last)), last).toEqual(['highMeadow']);
  });

  it('is never in two places, and never in none unless it is with you', () => {
    for (const last of FLAGS.slice(FLAGS.indexOf('sootkitLeft') + 1, FLAGS.indexOf('wayDownDone') + 1)) {
      expect(placesOf(upTo(last)), `${last}, nothing said`).toHaveLength(1);
      expect(placesOf(upTo(last, 'sootkitLeft')), `${last}, sent away`).toHaveLength(1);
      expect(placesOf(upTo(last, 'sootkitAsked')), `${last}, asked`).toHaveLength(0);
    }
  });

  it('can be walked up to, and still only wants to be asked', () => {
    const square = MAPS.echoCave.exits.find((exit) => exit.to === 'highMeadow')!.arrive;
    for (const last of ['tobinAnswered', 'letterOpened'] as const) {
      expect(findPath(square, NPCS.sootkitHome.cell, onFoot(upTo(last), 'highMeadow')), last).toBeDefined();
      for (const language of LANGUAGE_IDS) {
        setLanguage(language);
        const state = upTo(last);
        const { pacts, upHere } = t().story;
        const talk = talkTo('sootkitHome', state);
        expect(talk.lines).toEqual(upHere.sootkitAlone);
        // It isn't recruited behind your back, and it doesn't count your visits: that is for whoever has something to make up for.
        expect([talk.sets, talk.then, talk.visit]).toEqual([undefined, undefined, undefined]);
        expect(talk.choice!.options.map(({ label, sets, then }) => [label, sets, then])).toEqual([[pacts.wait.label, undefined, undefined], [pacts.ask.label, 'sootkitAsked', 'sootkitJoins']]);
        state.flags.sootkitAsked = true;
        expect(placesOf(state)).toEqual([]);
      }
    }
  });

  it('is not the one you sent away, which takes nine visits', () => {
    for (const language of LANGUAGE_IDS) {
      setLanguage(language);
      const talk = talkTo('sootkitHome', upTo('tobinAnswered', 'sootkitLeft'));
      expect(talk.lines).toEqual(t().story.upHere.sootkit);
      expect(talk.choice).toBeUndefined();
      expect(talk.visit).toEqual({ friend: 'sootkit', joins: false });
      expect(t().story.upHere.sootkitAlone).not.toEqual(t().story.upHere.sootkit);
      expect(talkTo('sootkitHome', upTo('adelaAnswered')).lines).toEqual(t().later.dam.crowd.sootkitHome);
    }
  });

  it('has moved in old saves, too, whatever you had told it', () => {
    /** Before chapter seven, and before anybody counted visits. */
    const saved = (...answer: Flag[]) => {
      const { visits: _visits, surprises: _surprises, flags, ...old } = upTo('letterOpened', ...answer);
      return JSON.parse(JSON.stringify({ ...old, version: 19, flags: Object.fromEntries(Object.entries(flags).filter(([flag]) => !/^befriended/.test(flag))) }));
    };
    expect(placesOf(migrate(saved())!)).toEqual(['highMeadow']);
    expect(talkTo('sootkitHome', migrate(saved())!).choice!.options).toHaveLength(2);
    expect(talkTo('sootkitHome', migrate(saved('sootkitLeft'))!).visit).toBeDefined();
    expect(placesOf(migrate(saved('sootkitAsked'))!)).toEqual([]);
  });
});

describe('progress', () => {
  it('is worth a hundred points, chapter by chapter, and starts near nothing', () => {
    expect(Object.values(WORTH).reduce((a, b) => a + b, 0)).toBe(100);
    expect(progressOf(newSession()).percent).toBeLessThan(3);
    for (const chapter of CHAPTERS) for (const flag of chapter) expect(FLAGS).toContain(flag);
  });

  it('can really reach a hundred, and every bar starts where the last one stopped', () => {
    const session = after(...FLAGS);
    const everybody = Object.keys(SPECIES) as SpeciesId[];
    Object.assign(session, {
      met: everybody,
      seen: everybody,
      party: everybody.slice(0, PARTY_LIMIT).map((id) => createCreature(id, MAX_LEVEL)),
      lamps: (Object.keys(MAPS) as MapId[]).flatMap((map) => lampsOf(map).map((cell) => lampId(map, cell))),
      gear: Object.fromEntries(GEAR_IDS.map((id) => [id, improvements(id)])),
      skills: { points: 0, equipped: [], wins: 0, ranks: Object.fromEntries(SKILL_IDS.slice(0, SLOTS).map((id) => [id, maxRank(id)])) },
    });
    const { steps, ledges, percent } = progressOf(session);
    expect(percent).toBe(100);
    steps.forEach((step, i) => expect(step.from, step.id).toBe(steps.slice(0, i).reduce((sum, { points }) => sum + points, 0)));
    expect(ledges.every(({ state }) => state === 'won')).toBe(true);
  });

  it('never goes backwards while you play', () => {
    let last = 0;
    for (let i = 0; i <= FLAGS.length; i++) {
      const { percent } = progressOf(after(...FLAGS.slice(0, i)));
      expect(percent).toBeGreaterThanOrEqual(last);
      last = percent;
    }
  });
});

describe('the grade you want', () => {
  const born = (species: SpeciesId, gift: number) =>
    createCreature(species, 9, 'rest', Object.fromEntries(Object.keys(evenGifts()).map((stat) => [stat, gift])) as Gifts);

  it('lets everybody in until you say otherwise', () => {
    expect(newSession().wanted).toBe('F');
    expect(isBelow(born('wickit', 80), 'F')).toBe(false);
  });

  it('is about everybody below it, and nobody else', () => {
    const [low, usual, high] = [born('wickit', 90), born('wickit', 100), born('wickit', 115)];
    expect([low, usual, high].map((c) => isBelow(c!, 'C'))).toEqual([true, false, false]);
    expect([low, usual, high].map((c) => isBelow(c!, 'S+'))).toEqual([true, true, false]);
  });

  it('never asks about somebody who cannot leave', () => {
    for (const species of ['lancelynx', LEGENDARY.species] as const) {
      expect(canLeave(born(species, 80))).toBe(false);
      for (const grade of GRADES) expect(isBelow(born(species, 80), grade), `${species}, ${grade}`).toBe(false);
    }
  });
});

describe('saves from version 7', () => {
  const old = () => {
    const { wanted: _wanted, flags, ...now } = newSession();
    const later = ['highSeen', 'metTollwether', 'prophecyTold', 'laboursSeen', ...CHALLENGER_IDS.filter((id) => id !== 'tobin').map(won)];
    return {
      ...now,
      version: 7,
      flags: Object.fromEntries(Object.entries(flags).filter(([flag]) => !later.includes(flag))),
      party: [{ ...createCreature('lancelynx', 14), points: 5, training: { ...createCreature('lancelynx', 14).training, speed: 8 } }],
      lodge: [{ ...createCreature('wickit', 6), points: 0 }],
    };
  };

  it('keep what you had handed out, and roll for the rest, the same way every time', () => {
    const next = migrate(old())!;
    expect(Object.keys(next).sort()).toEqual(Object.keys(newSession()).sort());
    expect(Object.keys(next.flags).sort()).toEqual(Object.keys(newSession().flags).sort());
    const { training } = next.party[0]!;
    expect(training.speed).toBeGreaterThanOrEqual(8);
    expect(Object.values(training).reduce((a, b) => a + b, 0)).toBe(13);
    expect(JSON.stringify(next.party)).not.toContain('points');
    expect(migrate(old())).toEqual(next);
    expect(t().team.wanted(next.wanted)).toContain('F');
  });
});
