import { describe, expect, it, afterEach } from 'vitest';
import { callBand, isTogether, keepBand, MOST_BANDS, planFor, type Band } from '../src/core/bands.ts';
import { createCreature, evolve } from '../src/core/formulas.ts';
import { ROLES, rolesOf } from '../src/core/roles.ts';
import { fitting } from '../src/core/search.ts';
import { canSendHome, PARTY_LIMIT, placesIn } from '../src/core/team.ts';
import type { Creature, SpeciesId } from '../src/core/types.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { SKILL_IDS, SLOTS } from '../src/data/skills.ts';
import { fromText } from '../src/saves.ts';
import { asText, migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';

const make = (...ids: SpeciesId[]): Creature[] => ids.map((id, i) => createCreature(id, 10 + i, 'company'));
const names = (creatures: readonly Creature[]) => creatures.map(({ species }) => species);
const everybody = ({ party, lodge, away }: Session): Creature[] => [...party, ...lodge, ...(away ? [away] : [])];
/** Who somebody is, whatever has been pinned on them. */
const known = (session: Session): string[] => everybody(session).map(({ badge: _, ...creature }) => JSON.stringify(creature)).sort();

function valley(party: SpeciesId[] = ['wickit', 'potmole', 'weirling'], lodge: SpeciesId[] = ['canoodle', 'tickadee', 'wickit']): Session {
  const session = newSession();
  const [cat] = session.party;
  return { ...session, party: [cat!, ...make(...party)], lodge: make(...lodge) };
}
const swap = (session: Session, i: number, j: number): void => {
  const [out, back] = [session.party[i]!, session.lodge[j]!];
  session.party = session.party.map((c) => (c === out ? back : c));
  session.lodge = session.lodge.map((c) => (c === back ? out : c));
};

afterEach(() => setLanguage('en'));

describe('a party you have written down', () => {
  it('comes back together, in the same order, whoever is with you in the meantime', () => {
    const session = valley();
    keepBand(session, 'Mill');
    const [before, all] = [names(session.party), known(session)];
    swap(session, 1, 0);
    swap(session, 3, 1);
    session.party.reverse();
    expect(isTogether(session.bands[0]!, session)).toBe(false);
    expect(callBand(session, session.bands[0]!)).toBe(true);
    expect(names(session.party)).toEqual(before);
    expect(known(session)).toEqual(all);
    expect(isTogether(session.bands[0]!, session)).toBe(true);
  });

  it('means this one, and not somebody else of its kind', () => {
    const session = valley(['wickit'], ['wickit', 'wickit']);
    keepBand(session, 'The first');
    const mine = session.party[1]!.badge;
    swap(session, 1, 1);
    callBand(session, session.bands[0]!);
    expect(session.party[1]!.badge).toBe(mine);
    expect(session.party.length + session.lodge.length).toBe(4);
  });

  it('knows somebody again after it has grown up and learned something', () => {
    const session = valley();
    keepBand(session, 'Mill');
    session.party = session.party.map((c) => (c.species === 'weirling' ? evolve({ ...c, level: 40 }, SPECIES.weirling.evolution!.into!) : c));
    swap(session, 3, 0);
    expect(planFor(session.bands[0]!, session).missing).toEqual([]);
    callBand(session, session.bands[0]!);
    expect(names(session.party)[3]).toBe(SPECIES.weirling.evolution!.into);
  });

  it('says who has left for good, and never takes somebody new for them', () => {
    const session = valley();
    keepBand(session, 'Mill');
    const [gone] = session.party.splice(2, 1);
    session.lodge.push(...make('potmole'));
    // Everybody who gets a badge from now on gets one that nobody has ever had.
    session.party.push(session.lodge.pop()!);
    keepBand(session, 'Later');
    expect(session.party.map(({ badge }) => badge)).not.toContain(gone!.badge);
    const plan = planFor(session.bands[0]!, session);
    expect(plan.missing).toEqual([{ species: 'potmole', why: 'left' }]);
    expect(names(plan.party)).toEqual(['lancelynx', 'wickit', 'weirling']);
  });

  it('stays where it is if nobody in it is left, or if none of them can stand', () => {
    const session = valley();
    session.flags.catLeft = session.flags.catAsked = true;
    session.party = session.party.slice(1);
    keepBand(session, 'Mill');
    session.lodge.push(...session.party.map((c) => ({ ...c, hp: 0 })));
    session.party = [session.lodge.shift()!];
    const before = structuredClone(session);
    expect(planFor(session.bands[0]!, session).problem).toBe('tired');
    expect(callBand(session, session.bands[0]!)).toBe(false);
    expect(session).toEqual(before);
    session.lodge = [];
    expect(planFor(session.bands[0]!, session).problem).toBe('gone');
    expect(callBand(session, session.bands[0]!)).toBe(false);
    expect(names(session.party)).toEqual(['canoodle']);
  });

  it('heals nobody and pays for nothing', () => {
    const session = valley();
    session.party[1]!.hp = 1;
    keepBand(session, 'Mill');
    swap(session, 1, 0);
    const rest = ({ vows, items, nails, skills, flags }: Session) => structuredClone({ vows, items, nails, points: skills.points, ranks: skills.ranks, flags });
    const before = rest(session);
    callBand(session, session.bands[0]!);
    expect(session.party[1]!.hp).toBe(1);
    expect(rest(session)).toEqual(before);
  });
});

describe('Lancelynx and the bands', () => {
  it('comes along whether it was asked or not, and takes a place', () => {
    const session = valley(['wickit', 'potmole', 'weirling', 'canoodle', 'tickadee'], ['tickadee']);
    const [cat] = session.party;
    session.party = session.party.slice(1).concat(session.lodge.splice(0));
    keepBand(session, 'Six without the squire');
    expect(session.party).toHaveLength(PARTY_LIMIT);
    session.lodge = [session.party.pop()!];
    session.party.push(cat!);
    const plan = planFor(session.bands[0]!, session);
    expect(plan.insisting).toEqual([cat]);
    expect(plan.party).toHaveLength(PARTY_LIMIT);
    expect(plan.party).toContain(cat);
    expect(plan.missing).toEqual([{ species: 'tickadee', why: 'noPlace' }]);
  });

  it('leaves its place empty while it is gone, and nobody can call it back', () => {
    const session = valley(['wickit', 'potmole', 'weirling', 'canoodle', 'tickadee'], ['wickit']);
    keepBand(session, 'All of us');
    // The same as in SetPieces.catLeaves().
    session.away = session.party.shift()!;
    session.flags.catLeft = true;
    const plan = planFor(session.bands[0]!, session);
    expect(plan.missing).toEqual([{ species: 'lancelynx', why: 'away' }]);
    expect(plan.party).toHaveLength(placesIn(session.flags));
    callBand(session, session.bands[0]!);
    expect(session.away?.species).toBe('lancelynx');
    expect(names(session.party)).not.toContain('lancelynx');
    // Six others don't fit either: one place is taken by nobody.
    session.party.push(session.lodge.pop()!);
    keepBand(session, 'Six of us');
    expect(planFor(session.bands[1]!, session).party).toHaveLength(PARTY_LIMIT - 1);
  });

  it('goes to its drawer and not to the Guild, once it has one', () => {
    const session = valley();
    session.flags.catLeft = session.flags.catAsked = true;
    const cat = session.party.shift()!;
    keepBand(session, 'Mill');
    session.party.push(cat);
    const plan = planFor(session.bands[0]!, session);
    expect([plan.toDrawer, plan.away, plan.insisting]).toEqual([true, cat, []]);
    expect(names(plan.lodge)).not.toContain('lancelynx');
  });
});

describe('the skills of a party', () => {
  const [first, second, third] = SKILL_IDS;
  it('come back as well, but only the ones you have learned', () => {
    const session = valley();
    session.skills = { ...session.skills, ranks: { [first!]: 1, [second!]: 1 }, equipped: [first!] };
    keepBand(session, 'Mill');
    session.skills = { ...session.skills, equipped: [second!] };
    session.bands[0]!.skills.push(third!, first!);
    callBand(session, session.bands[0]!);
    expect(session.skills.equipped).toEqual([first]);
    expect(session.skills.equipped.length).toBeLessThanOrEqual(SLOTS);
  });

  it('stay as they are for a party from before you had any', () => {
    const session = valley();
    keepBand(session, 'Early');
    session.skills = { ...session.skills, ranks: { [first!]: 1 }, equipped: [first!] };
    expect(isTogether(session.bands[0]!, session)).toBe(true);
    callBand(session, session.bands[0]!);
    expect(session.skills.equipped).toEqual([first]);
  });
});

describe('the list of parties', () => {
  it('has an end, and writing one down again changes only that one', () => {
    const session = valley();
    for (let i = 0; i < MOST_BANDS + 2; i++) keepBand(session, `Party ${i}`);
    expect(session.bands.map(({ name }) => name)).toEqual(Array.from({ length: MOST_BANDS }, (_, i) => `Party ${i}`));
    const others = structuredClone(session.bands.filter((_, i) => i !== 2));
    swap(session, 1, 0);
    keepBand(session, 'Party 2', 2);
    expect(session.bands[2]!.members[1]!.species).toBe('canoodle');
    expect(session.bands.filter((_, i) => i !== 2)).toEqual(others);
  });

  it('comes along in a text, and an older save has none and loses nobody', () => {
    const session = valley();
    keepBand(session, 'Mill');
    expect(fromText(asText(session))).toEqual(session);
    const { bands: _, ...before } = valley();
    const now = migrate(structuredClone({ ...before, version: 22 }))!;
    expect(now).toEqual({ ...before, version: newSession().version, bands: [] });
  });
});

/** Whatever happens in between: nobody is there twice, nobody is lost, and the rules of the Guild hold. */
it('never breaks a rule, however stale the list is', () => {
  let seed = 7;
  const roll = (n: number): number => (seed = (seed * 48271) % 2147483647) % n;
  const ids = Object.keys(SPECIES).filter((id) => id !== 'lancelynx') as SpeciesId[];
  for (let round = 0; round < 300; round++) {
    const session = valley(ids.slice(roll(60), 107).slice(0, 1 + roll(5)), Array.from({ length: roll(8) }, () => ids[roll(ids.length)]!));
    for (let step = 0; step < 14; step++) {
      const what = roll(8);
      if (what === 0) keepBand(session, `${step}`, roll(2) ? undefined : roll(session.bands.length + 1));
      else if (what === 1 && session.lodge.length > 0) session.lodge.splice(roll(session.lodge.length), 1);
      else if (what === 2) session.lodge.push(...make(ids[roll(ids.length)]!));
      else if (what === 3 && session.lodge.length > 0) {
        const at = roll(session.party.length);
        if (session.party[at]!.species !== 'lancelynx') swap(session, at, roll(session.lodge.length));
      } else if (what === 4) session.party = session.party.map((c, i) => ({ ...c, hp: i > 0 && roll(2) ? 0 : c.hp }));
      else if (what === 5 && session.party.length > 1 && !session.flags.catLeft) {
        const cat = session.party.find(({ species }) => species === 'lancelynx')!;
        Object.assign(session, { party: session.party.filter((c) => c !== cat), away: cat });
        session.flags.catLeft = true;
        session.party = session.party.slice(0, placesIn(session.flags));
      } else if (what === 6) session.flags.catAsked = session.flags.catLeft;
      else if (session.bands.length > 0) {
        const band: Band = session.bands[roll(session.bands.length)]!;
        const [all, cat] = [known(session), session.party.find(({ species }) => species === 'lancelynx')];
        const called = callBand(session, band);
        expect(known(session)).toEqual(all);
        if (!called) continue;
        expect(session.party.length).toBeGreaterThan(0);
        expect(session.party.length).toBeLessThanOrEqual(placesIn(session.flags));
        expect(session.party.some(({ hp }) => hp > 0)).toBe(true);
        if (cat && !session.flags.catAsked) expect(session.party).toContain(cat);
        expect(session.lodge.some(({ species }) => species === 'lancelynx')).toBe(false);
      }
    }
  }
});

it('uses the same rule for Lancelynx as sending somebody home', () => {
  const [cat, other] = [newSession().party[0]!, ...make('wickit')];
  const { flags } = newSession();
  expect(canSendHome(cat, [cat, other!], flags)).toBe(false);
  expect(canSendHome(cat, [cat, other!], { ...flags, catAsked: true })).toBe(true);
  expect(canSendHome(other!, [cat, other!], flags)).toBe(true);
});

describe('what somebody is good at', () => {
  const ALL = Object.keys(SPECIES) as SpeciesId[];
  it('is something for everybody, and never everything', () => {
    for (const id of ALL) {
      expect(rolesOf(id).length, id).toBeGreaterThan(0);
      expect(rolesOf(id).length, id).toBeLessThan(ROLES.length - 1);
    }
    for (const role of ROLES) expect(ALL.filter((id) => rolesOf(id).includes(role)).length, role).toBeGreaterThan(10);
  });

  it('fits what they are known for', () => {
    expect(rolesOf('portcupine')[0]).toBe('holds');
    expect(rolesOf('grandfeather')[0]).toBe('quick');
    expect(rolesOf('cerburnace')[0]).toBe('hits');
    expect(rolesOf('treasurrel')[0]).toBe('lucky');
    expect(rolesOf('dreadnoodle')[0]).toBe('speaks');
  });

  it('can be looked for at the Guild', () => {
    const lodge = make('portcupine', 'grandfeather', 'dreadnoodle');
    expect(names(fitting(lodge, { role: 'speaks' }))).toEqual(['dreadnoodle']);
    expect(fitting(lodge, { role: 'speaks', element: SPECIES.portcupine.element })).toEqual([]);
  });
});

it('compares in whole sentences, in every language', () => {
  for (const language of Object.keys(LANGUAGES) as Language[]) {
    setLanguage(language);
    const { verdict, sides } = t().guild.compare;
    const said = [verdict('Wickit', 'Wickit'), verdict('Wickit', 'Potmole'), verdict(undefined, 'Potmole'), verdict('Wickit', undefined), verdict(undefined, undefined), verdict(...sides)];
    expect(new Set(said).size).toBe(said.length);
    for (const line of said) {
      expect(line, language).not.toMatch(/undefined/);
      expect(line.match(/[.?!](?= |$)/g)!.length, line).toBeLessThanOrEqual(2);
    }
    expect(new Set(ROLES.map((role) => t().search.role(role))).size).toBe(ROLES.length);
    expect(t().search.looking({ role: 'holds' })).toContain(t().guild.roles.holds);
  }
});
