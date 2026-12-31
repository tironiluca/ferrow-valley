import { afterEach, describe, expect, it } from 'vitest';
import { isWork, WORK_DONE } from '../src/data/works.ts';
import { createCreature } from '../src/core/formulas.ts';
import { seasoned } from '../src/core/practice.ts';
import { rollGifts } from '../src/core/gifts.ts';
import { balanceOf, fitOf, isOver, nightfall, rested, takeTurn, TROUBLES, UNPREPARED, workOf, type Night, type Preparation } from '../src/core/night.ts';
import { progressOf } from '../src/core/progress.ts';
import { pick, seededRng } from '../src/core/rng.ts';
import { canSendHome, hasGap, PARTY_LIMIT, placesIn } from '../src/core/team.ts';
import { findPath, neighbour, type Cell, type Direction } from '../src/core/world.ts';
import type { Creature, SpeciesId } from '../src/core/types.ts';
import { ARRIVALS, arrivalsAt } from '../src/data/arrivals.ts';
import { CHALLENGER_IDS, won } from '../src/data/challengers.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { examine } from '../src/data/finds.ts';
import { editionOf, exitAt, isWalkable, lampId, lampsOf, MAPS, tileAt, tilesOf, wayTo, type MapId } from '../src/data/map.ts';
import { ADDRESSEES, DOERS, FLAGS, isAddressee, isOpen as isPromised, objective, PLEAS, PROMISED, PROMISES, unanswered, unsettled, type Addressee, type Flag } from '../src/data/story.ts';
import { concede, pleaTo, talkTo, type Outcome, type Reader, type Talk } from '../src/data/talks.ts';
import { nearestCell, NPC_IDS, whereIs, type NpcId } from '../src/data/whereabouts.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';
import { BELOW, isAside, onFoot, openedBy, PYRAMID, ICE } from './explore.ts';

/** Chapters four to six, and the ending. The beasts come after that, and are in legends.test.ts. */

afterEach(() => setLanguage('en'));

const EVERY_LANGUAGE = Object.keys(LANGUAGES) as Language[];
const EVERY_MAP = Object.keys(MAPS) as MapId[];
const MAIN_STORY = FLAGS.filter((flag) => !CHALLENGER_IDS.some((id) => won(id) === flag) && !isAside(flag));

/** Everything that has happened by then, if you never did anything that wasn't asked of you. */
const by = (flag: Flag, ...more: Flag[]): Session => {
  const session = newSession();
  for (const raised of [...MAIN_STORY.slice(0, MAIN_STORY.indexOf(flag) + 1), 'beatTobin', 'beatTollwether', ...more] as Flag[]) session.flags[raised] = true;
  session.flags.sootkitAsked = false;
  session.opened = openedBy(session.flags);
  session.party = (['thatchling', 'weirling', 'wickit'] as const).map((id) => createCreature(id, 20));
  if (!session.flags.catLeft) session.party.unshift(createCreature('lancelynx', 22));
  else if (!session.flags.letterOpened) session.away = createCreature('lancelynx', 22);
  return session;
};

const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];
/** Nobody in here falls over. How you get across the ice is a question for gorge.test.ts. */
const isOpen = (s: Session, map: MapId): ((cell: Cell) => boolean) => (ICE.includes(map) ? (cell) => isWalkable(map, cell, s.flags) || tileAt(map, cell, s.flags) === '-' : onFoot(s, map));

/** Plays the game without the pictures: walks where you can walk, and does what talks and arrivals lead to. */
class Walker {
  readonly s: Session;
  readonly seen: string[] = [];
  constructor(s: Session) { this.s = s; }

  private raise(flag?: Flag): void { if (flag) this.s.flags[flag] = true; }

  /** Everywhere you can get to from here, doors included. You step on a door, and you are through it. */
  reach(): Map<MapId, Set<string>> {
    const found = new Map<MapId, Set<string>>();
    const open = Object.fromEntries(EVERY_MAP.map((map) => [map, isOpen(this.s, map)])) as Record<MapId, (cell: Cell) => boolean>;
    const queue: { map: MapId; cell: Cell }[] = [{ map: this.s.map, cell: this.s.cell }];
    for (let next = queue.pop(); next; next = queue.pop()) {
      const { map, cell } = next;
      const known = found.get(map) ?? found.set(map, new Set()).get(map)!;
      if (known.has(`${cell.x},${cell.y}`)) continue;
      known.add(`${cell.x},${cell.y}`);
      for (const to of DIRECTIONS.map((dir) => neighbour(cell, dir))) {
        const exit = exitAt(map, to, this.s.flags);
        if (exit) queue.push({ map: exit.to, cell: exit.arrive });
        else if (open[map](to)) queue.push({ map, cell: to });
      }
    }
    return found;
  }
  canTouch(map: MapId, cell: Cell): boolean {
    const reach = this.reach().get(map);
    return DIRECTIONS.map((dir) => neighbour(cell, dir)).some(({ x, y }) => reach?.has(`${x},${y}`));
  }

  /** Door by door, the way the arrow tells you, and through everything that is waiting behind them. */
  go(to: MapId): void {
    for (let i = 0; this.s.map !== to; i++) {
      const exit = wayTo(this.s.map, to, this.s.flags);
      if (!exit || i > 12) throw new Error(`No way from ${this.s.map} to ${to}`);
      if (!findPath(this.s.cell, exit.at, isOpen(this.s, this.s.map))) throw new Error(`The way from ${this.s.map} to ${exit.to} is blocked`);
      const events = arrivalsAt(exit.to, this.s);
      Object.assign(this.s, { map: exit.to, cell: { ...exit.arrive } });
      for (const event of events) {
        this.seen.push(...(event.card?.().lines ?? []), ...(event.lines?.(exit.to) ?? []));
        this.raise(event.sets);
        if (event.then) this.perform(event.then);
      }
    }
  }

  private perform(then: Outcome, npc?: NpcId): void {
    const { s } = this;
    if (then === 'catLeaves') {
      s.away = s.party.find((c) => c.species === 'lancelynx') ?? null;
      s.party = s.party.filter((c) => c !== s.away);
      if (s.party.length === 0) s.party = [s.lodge.shift() ?? createCreature('thatchling', 11)];
      this.raise('catLeft');
    }
    if (then === 'plea') this.raise(PLEAS[npc as Addressee]);
    // How the boards are solved is a question for works.test.ts.
    if (then && isWork(then)) this.raise(WORK_DONE[then]);
    if (then === 'night') { this.raise('damMended'); Object.assign(s, { map: 'guild', cell: { x: 4, y: 5 } }); }
    if (then === 'catWakes') this.raise('catAsked');
    if (then === 'letter') this.raise('letterOpened');
    if (then === 'catJoins') { s.party = [...s.party, s.away!]; s.away = null; }
  }

  play(talk: Talk, choose: (options: readonly { label: string }[]) => number, npc?: NpcId): Outcome | undefined {
    this.seen.push(...talk.lines);
    const option = talk.choice?.options[choose(talk.choice.options)];
    this.seen.push(...(option?.lines ?? []));
    this.raise(option?.sets);
    this.raise(talk.sets);
    for (const then of [option?.then, talk.then]) if (then) this.perform(then, npc);
    return option?.then ?? talk.then;
  }

  /** Follow the line at the bottom of the screen, once. */
  follow(rng = seededRng(1)): void {
    const { npc, at } = objective(this.s);
    const spot = npc && whereIs(npc, this.s);
    const [map, cell] = spot ? [spot.map, nearestCell(spot, this.s.cell)] : [at!.map, at!.cell];
    this.go(map);
    if (!cell) return;
    expect(this.canTouch(map, cell), `${npc ?? 'something'} in ${map}`).toBe(true);
    const choose = (options: readonly unknown[]) => Math.floor(rng() * options.length);
    this.play(npc ? talkTo(npc, this.s) : examine(map, cell, this.s)!, choose, npc);
  }
}

describe('the way through chapters four to six', () => {
  /** What the goal leaves to you, because nobody tells you what to do any more. */
  const onYourOwn = (walker: Walker): boolean => {
    const { s } = walker;
    if (s.flags.millAsked && !s.flags.millDrained) {
      // How you get to the drain is a question for mill.test.ts.
      walker.go('mill');
      s.flags.millDrained = true;
    } else if (s.flags.millDrained && !s.flags.cellarOpen) {
      walker.go('guild');
      walker.play(examine('guild', { x: 4, y: 4 }, s)!, () => 0);
      s.flags.cellarOpen = true;
    } else if (s.flags.cellarOpen && !s.flags.josperTold) {
      walker.go('cellar');
      walker.play(talkTo('josper', s), () => 0, 'josper');
    } else if (s.flags.josperTold && !s.flags.catLeft) walker.go('guild');
    else if (s.flags.catLeft && !s.flags.pleasTaken) {
      walker.go('cellar');
      walker.play(talkTo('josper', s), () => 0, 'josper');
    } else return false;
    return true;
  };

  it('leads from the last bell to the last letter, whatever you answer', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const rng = seededRng(seed);
      const session = by('laboursSeen');
      Object.assign(session, { map: 'highMeadow', cell: { x: 12, y: 11 } });
      const walker = new Walker(session);
      const goals = new Set<string>();
      for (let steps = 0; !session.flags.letterOpened; steps++) {
        expect(steps, `stuck at "${objective(session).text}"`).toBeLessThan(120);
        goals.add(objective(session).text);
        if (!onYourOwn(walker)) walker.follow(rng);
      }
      expect(goals.size).toBeGreaterThan(14);
      expect(session.away?.species).toBe('lancelynx');
      // And then there is one more thing on the shelf. See below.test.ts.
      expect(objective(session).npc).toBe('josper');
      for (const flag of MAIN_STORY.slice(MAIN_STORY.indexOf('homeAgain'), MAIN_STORY.indexOf('letterOpened') + 1)) if (flag !== 'snowSeen') expect(session.flags[flag], flag).toBe(true);
    }
  });

  it('works even if Lancelynx was the only one you ever had', () => {
    const session = by('josperTold');
    session.party = session.party.slice(0, 1);
    Object.assign(session, { map: 'cellar', cell: { x: 5, y: 8 } });
    new Walker(session).go('guild');
    expect(session.party.map((c) => c.species)).toEqual(['thatchling']);
    expect(session.away?.species).toBe('lancelynx');
  });

  it('never shuts you in or out: you can always get to everybody who is somewhere', () => {
    for (const flag of MAIN_STORY.slice(MAIN_STORY.indexOf('highSeen'))) {
      const session = by(flag);
      Object.assign(session, { map: 'guild', cell: { x: 4, y: 5 } });
      const walker = new Walker(session);
      const reach = walker.reach();
      // Nobody asks anybody for a lift in here, so the first time across the High Meadow is missing.
      const dry = EVERY_MAP.filter((map) => !PYRAMID.includes(map) && map !== 'dam' && map !== 'cellar' && !ICE.includes(map) && !BELOW.includes(map) && (map !== 'mill' || session.flags.millAsked) && (map !== 'waterfall' || session.flags.laboursSeen));
      for (const map of dry) expect(reach.has(map), `${map} after ${flag}`).toBe(true);
      expect(reach.has('cellar'), flag).toBe(session.flags.cellarOpen);
      expect(reach.has('dam'), flag).toBe(session.flags.adelaAnswered);
      for (const id of NPC_IDS) {
        const npc = whereIs(id, session);
        // How you get to whoever is in front of the drain is a question for mill.test.ts.
        if (!npc || !reach.has(npc.map) || BELOW.includes(npc.map) || (npc.map === 'mill' && !session.flags.millDrained)) continue;
        const cells = Array.from({ length: npc.size?.[0] ?? 1 }, (_, dx) => ({ x: npc.cell.x + dx, y: npc.cell.y + (npc.size?.[1] ?? 1) - 1 }));
        const touched = cells.some((cell) => DIRECTIONS.some((dir) => { const { x, y } = neighbour(cell, dir); return reach.get(npc.map)!.has(`${x},${y}`); }));
        // The keepers stand in each other's way on purpose, until you win.
        const isAcross = npc.map === 'highMeadow' && npc.cell.x > 20 && !session.flags.laboursSeen;
        if (npc.map !== 'waterfall' && !isAcross) expect(touched, `${id} in ${npc.map} after ${flag}`).toBe(true);
      }
    }
  });

  it('puts nobody on top of anybody else, and nobody into a wall', () => {
    for (const flag of MAIN_STORY) {
      const session = by(flag);
      const taken = new Set<string>();
      for (const id of NPC_IDS) {
        const npc = whereIs(id, session);
        if (!npc) continue;
        const [wide, deep] = npc.size ?? [1, 1];
        for (let dy = 0; dy < deep; dy++) for (let dx = 0; dx < wide; dx++) {
          const cell = { x: npc.cell.x + dx, y: npc.cell.y + dy };
          const where = `${npc.map}:${cell.x},${cell.y}`;
          expect(taken.has(where), `${id} at ${where} after ${flag}`).toBe(false);
          taken.add(where);
          // One of them sits on your desk. It has always done that.
          if (id !== 'lancelynx' || npc.map !== 'guild') expect(isWalkable(npc.map, cell, session.flags), `${id} at ${where} after ${flag}`).toBe(true);
          expect(MAPS[npc.map].exits.some(({ at, arrive }) => (at.x === cell.x && at.y === cell.y) || (arrive.x === cell.x && arrive.y === cell.y && npc.map === 'waterfall')), `${id} in a doorway`).toBe(false);
        }
      }
    }
  });

  it('never lets you arrive inside of somebody, or of something', () => {
    for (const flag of MAIN_STORY) {
      const session = by(flag);
      for (const map of EVERY_MAP) {
        for (const { to, arrive, rest, needs } of MAPS[map].exits) {
          // Nobody has ever been on the roof without a word with the jaguar.
          if ((needs && !session.flags[needs]) || (map === 'roof' && !session.flags.roofSeen) || (map === 'stairs' && !session.flags.threeHeads)) continue;
          expect(isOpen(session, to)(arrive), `${map} to ${to} after ${flag}`).toBe(true);
          if (rest) expect(isWalkable(rest.map, rest.cell, session.flags), `rest in ${rest.map} after ${flag}`).toBe(true);
        }
      }
    }
  });

  it('shows the arrow only as long as somebody is telling you where to go', () => {
    expect(objective(by('snowSeen'))).toEqual({ text: t().later.goals.nobodyTells });
    expect(objective(by('sealed')).npc).toBe('odda');
    // Whoever wants to know the way gets to know the next door, wherever they are.
    for (const from of EVERY_MAP) expect(from === 'dam' || !!wayTo(from, 'dam', by('adelaAnswered').flags), from).toBe(true);
    expect(wayTo('guild', 'cellar', by('millDrained').flags)).toBeUndefined();
    expect(wayTo('village', 'cellar', by('cellarOpen').flags)?.to).toBe('guild');
  });
});

describe('places that change', () => {
  it('keep their size, their doors and everything you have lit', () => {
    for (const map of EVERY_MAP) {
      const { tiles, later = [] } = MAPS[map];
      for (const { since, tiles: changed } of later) {
        expect(changed.map((row) => row.length), `${map} since ${since}`).toEqual(tiles.map((row) => row.length));
        for (const kind of ['*', 'k'] as const) {
          const where = (rows: readonly string[]) => rows.flatMap((row, y) => [...row].flatMap((tile, x) => (tile === kind ? [`${x},${y}`] : [])));
          expect(where(changed), `${kind} in ${map} since ${since}`).toEqual(where(tiles));
        }
      }
      expect(lampsOf(map).every(({ x, y }) => tiles[y]![x] === '*')).toBe(true);
    }
  });

  it('change in the order in which things happen', () => {
    for (const map of EVERY_MAP) {
      const when = (MAPS[map].later ?? []).map(({ since }) => FLAGS.indexOf(since));
      expect(when, map).toEqual([...when].sort((a, b) => a - b));
    }
    expect(editionOf('guild', newSession().flags)).toBe(0);
    expect(tilesOf('guild', by('cellarOpen').flags)).not.toEqual(tilesOf('guild', newSession().flags));
  });

  it('keep the cellar shut until you have looked under the rug', () => {
    const door = MAPS.guild.exits.find(({ to }) => to === 'cellar')!;
    expect(exitAt('guild', door.at, by('millDrained').flags)).toBeUndefined();
    expect(exitAt('guild', door.at, by('cellarOpen').flags)).toBeDefined();
    // Nobody rolls the rug back over it.
    for (const flag of MAIN_STORY.slice(MAIN_STORY.indexOf('cellarOpen'))) expect(tileAt('guild', door.at, by(flag).flags), flag).toBe('Q');
  });

  it('have something to say about everything you can look at, in every season', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      for (const flag of ['homeAgain', 'cellarOpen', 'catLeft', 'snowSeen', 'sealed', 'damSeen', 'damMended', 'letterOpened'] as const) {
        const session = by(flag);
        for (const map of ['guild', 'cellar', 'village', 'dam'] as const) {
          tilesOf(map, session.flags).forEach((row, y) => [...row].forEach((_, x) => {
            const talk = examine(map, { x, y }, session);
            if (talk) expect(talk.lines.length + (talk.choice ? 1 : 0), `${tileAt(map, { x, y }, session.flags)} in ${map} after ${flag}`).toBeGreaterThan(0);
          }));
        }
      }
    }
  });
});

describe('things that happen because you went somewhere', () => {
  it('happen once, if there is something to remember them by', () => {
    for (const { to, when, sets } of ARRIVALS) {
      if (!sets) continue;
      const session = by('letterOpened');
      session.flags[sets] = true;
      expect(when(session), `${sets} in ${to.join()}`).toBe(false);
    }
  });

  it('never tell you two chapters at once', () => {
    for (const flag of MAIN_STORY) for (const map of EVERY_MAP) expect(arrivalsAt(map, by(flag)).filter(({ card }) => card).length, `${map} after ${flag}`).toBeLessThan(2);
  });
});

/** A line can be right in chapter one and wrong in chapter four, without anybody having touched it. */
describe.each(EVERY_LANGUAGE)('what people say stops when it stops being true, in "%s"', (language) => {
  const before = (flag: Flag, ...more: Flag[]) => by(MAIN_STORY[MAIN_STORY.indexOf(flag) - 1]!, ...more);
  const said = (npc: NpcId, s: Session) => [...talkTo(npc, s).lines, ...(talkTo(npc, s).after ?? [])].join(' ');
  const found = (map: MapId, tile: string, s: Session): string => {
    const y = tilesOf(map, s.flags).findIndex((row) => row.includes(tile));
    return examine(map, { x: tilesOf(map, s.flags)[y]!.indexOf(tile), y }, s)!.lines.join(' ');
  };

  it('about errands you have already run', () => {
    setLanguage(language);
    const { odda, josper, pacts } = t().story;
    expect(said('odda', by('millRunning'))).toBe(odda.breakfast.join(' '));
    expect(said('odda', by('gateOpen'))).toBe(odda.later.join(' '));
    // You can meet Tobin first. Nobody sends you to somebody you have just come from.
    const early = by('inTallow');
    expect(said('josper', early)).toContain(josper.goodbye[1]);
    early.flags.metTobin = true;
    expect(said('josper', early)).not.toContain(josper.goodbye[1]);
    expect(said('josper', early)).toContain(josper.knowsRook);
    const lit = by('metTobin');
    expect(said('boundWickit', lit)).toBe(pacts.wickit.join(' '));
    lit.lamps = lampsOf('tallow').map((cell) => lampId('tallow', cell));
    expect(said('boundWickit', lit)).toBe(pacts.wickitLit.join(' '));
  });

  it('about things that are somewhere else by now', () => {
    setLanguage(language);
    const { examine: first, labours } = t().story;
    const { autumn, winter, springtime } = t().later;
    // One lamp, eleven bottles, and an old man who has taken all of it down the stairs with him.
    expect(found('jospers', 'S', before('homeAgain'))).toBe(first.oil.join(' '));
    expect(found('jospers', 'S', by('homeAgain'))).toBe(autumn.noOil.join(' '));
    expect(found('guild', 'R', by('cellarOpen'))).toBe(autumn.rugMoved.join(' '));
    expect(found('waterfall', 'N', by('laboursSeen'))).toBe(first.labours.hut.join(' '));
    expect(found('waterfall', 'N', by('laboursSeen', 'beatAtlas'))).toBe(first.labours.hutAired.join(' '));
    for (const [map, tile, line] of [['tallow', 'N', winter.townDoor], ['highMeadow', 'Z', winter.smallDoor]] as const) {
      expect(found(map, tile, before('adelaAnswered'))).not.toBe(line.join(' '));
      expect(found(map, tile, by('damSeen'))).toBe(line.join(' '));
      expect(found(map, tile, by('damMended'))).not.toBe(line.join(' '));
    }
    expect(found('road', 'q', by('damMended'))).toBe(springtime.floodStone.join(' '));
    expect(found('waterfall', 'i', by('damMended'))).toBe(springtime.laboursSign.join(' '));
    expect(labours.keepers.atlas.hello.join(' ')).toMatch({ en: /as wide as a table/, it: /larga come un tavolo/ }[language]);
    expect(t().later.pleas.adela.brings.join(' ')).toMatch({ en: /as wide as a table/, it: /larga come un tavolo/ }[language]);
  });

  it('about who you are, once you have spent a night on the same wall', () => {
    setLanguage(language);
    const { chosenOnes, duel } = t().story;
    for (const id of ['wilmot', 'ottoline', 'corvin'] as const) {
      const spring = by('letterOpened');
      expect(said(id, by('metTobin'))).toBe(chosenOnes[id].hello.join(' '));
      expect(said(id, spring)).toBe(t().later.springtime[id].join(' '));
      expect(talkTo(id, spring).choice?.prompt).toBe(duel.late);
      expect(talkTo(id, spring).choice?.options[0]?.then).toBe('duel');
      spring.flags[won(id)] = true;
      expect(talkTo(id, spring).choice?.prompt).toBe(duel.again.prompt);
    }
    expect(concede('corvin', by('metTobin'))).toHaveLength(chosenOnes.corvin.beaten.length);
    expect(concede('corvin', by('letterOpened'))).toEqual(chosenOnes.corvin.beaten.slice(0, 1));
  });
});

describe('without Lancelynx', () => {
  it('nobody mentions that it is standing next to you', () => {
    for (const flag of MAIN_STORY.slice(MAIN_STORY.indexOf('catLeft'), MAIN_STORY.indexOf('oxboughAsked'))) {
      const session = by(flag);
      for (const id of NPC_IDS) {
        if (!whereIs(id, session)) continue;
        const { lines, choice, after = [] } = talkTo(id, session);
        for (const line of [...lines, ...after, ...(choice?.options.flatMap((option) => option.lines) ?? [])]) expect(line, `${id} after ${flag}`).not.toContain('Lancelynx');
      }
      for (const map of EVERY_MAP) {
        tilesOf(map, session.flags).forEach((row, y) => [...row].forEach((_, x) => {
          for (const line of examine(map, { x, y }, session)?.lines ?? []) expect(line, `${map} after ${flag}`).not.toContain('Lancelynx');
        }));
        for (const event of arrivalsAt(map, session)) for (const line of event.lines?.(map) ?? []) expect(line).not.toContain('Lancelynx');
      }
      for (const id of CHALLENGER_IDS) expect(concede(id, session).join(' '), id).not.toContain('Lancelynx');
    }
  });

  it('its place stays empty, and it keeps everything it knows', () => {
    const [before, gone, asked] = (['josperTold', 'catLeft', 'letterOpened'] as const).map((flag) => by(flag).flags);
    expect([before, gone, asked].map((flags) => hasGap(flags!))).toEqual([false, true, false]);
    expect([before, gone, asked].map((flags) => placesIn(flags!))).toEqual([PARTY_LIMIT, PARTY_LIMIT - 1, PARTY_LIMIT]);
    const [here, away] = [by('josperTold'), by('catLeft')];
    expect(away.away).not.toBeNull();
    const levels = (s: Session) => progressOf(s).steps.find(({ id }) => id === 'levels')!.done;
    expect(levels(away)).toBe(levels(here));
  });

  it('it may stay in the drawer afterwards, but nobody else may leave you alone', () => {
    const [cat, friend] = [createCreature('lancelynx', 20), createCreature('wickit', 20)];
    expect(canSendHome(cat, [cat, friend], by('josperTold').flags)).toBe(false);
    expect(canSendHome(cat, [cat, friend], by('letterOpened').flags)).toBe(true);
    expect(canSendHome(cat, [cat], by('letterOpened').flags)).toBe(false);
  });
});

describe('the pleas', () => {
  const readers = ADDRESSEES.filter((id): id is Reader => id !== 'adela');

  it('have one right reading each, and never always in the same place', () => {
    for (const language of EVERY_LANGUAGE) {
      setLanguage(language);
      for (const npc of readers) {
        const { readings, right, paper, acts } = pleaTo(npc);
        expect(readings, npc).toHaveLength(3);
        expect(acts.length, npc).toBeGreaterThan(0);
        // The wrong ones get an answer as well, and the right one is on the paper.
        readings.forEach(({ lines }, i) => expect(!!lines, `${npc} ${i}`).toBe(i !== right));
        expect(paper.lines.at(-1)).toBe({ en: 'Please.', it: 'Per favore.' }[language]);
      }
    }
    expect(new Set(readers.map((npc) => pleaTo(npc).right)).size).toBe(3);
  });

  it('can be answered in any order, as long as hers is the last one', () => {
    const orders = (left: readonly Reader[]): Reader[][] => (left.length === 0 ? [[]] : left.flatMap((npc) => orders(left.filter((other) => other !== npc)).map((rest) => [npc, ...rest])));
    for (const order of orders(readers)) {
      const session = by('sealed');
      for (const npc of order) {
        expect(talkTo('adela', session).sets).toBeUndefined();
        expect(talkTo(npc, session).then).toBe('plea');
        session.flags[PLEAS[npc]] = true;
        expect(talkTo(npc, session).then).toBeUndefined();
        // Some do it at once, and some read all of them first.
        if (order.indexOf(npc) % 2 === 0) session.flags[WORK_DONE[PROMISES[npc]]] = true;
      }
      expect(unanswered(session)).toEqual(['adela']);
      for (const npc of PROMISED.filter((one) => isPromised(one, session))) {
        // Read out loud isn't the same as done, and she can tell.
        expect(talkTo('adela', session).sets).toBeUndefined();
        const offer = talkTo(npc, session).choice!.options;
        expect(offer.map(({ then }) => then)).toEqual([PROMISES[npc], undefined]);
        expect(talkTo(DOERS[npc], session).choice?.options[0]!.then).toBe(PROMISES[npc]);
        session.flags[WORK_DONE[PROMISES[npc]]] = true;
        expect(talkTo(npc, session).choice).toBeUndefined();
      }
      expect(unsettled(session)).toEqual(['adela']);
      expect(talkTo('adela', session).sets).toBe('adelaAnswered');
    }
  });

  it('wait for the right seal', () => {
    for (const npc of ADDRESSEES) expect(talkTo(npc, by('pleasTaken')).then, npc).not.toBe('plea');
    expect(NPC_IDS.filter(isAddressee)).toHaveLength(ADDRESSEES.length);
  });
});

describe('the night on the dam', () => {
  const crewOf = (list: readonly (readonly [SpeciesId, number])[], seed: number): Creature[] => {
    const rng = seededRng(seed);
    return list.map(([species, level]) => seasoned(createCreature(species, level, 'rest', rollGifts(rng)), rng));
  };
  type Player = 'careful' | 'careless';
  const hold = (crew: readonly Creature[], player: Player, seed: number, ready = UNPREPARED): Night => {
    const rng = seededRng(seed);
    let night = nightfall(rng, ready);
    while (!isOver(night)) {
      if (night.hour > 40) throw new Error('This night never ends');
      const free = rested(night, crew);
      const value = (i: number) => workOf(crew[i]!, crew, night.now, 0) - 0.5 * workOf(crew[i]!, crew, night.next, 0);
      const who = player === 'careless' ? pick(free, rng) : [...free].sort((a, b) => value(b) - value(a))[0]!;
      let spend = player === 'careless' ? Math.floor(rng() * (Math.min(3, night.glory) + 1)) : 0;
      while (player === 'careful' && spend < Math.min(3, night.glory) && balanceOf(night, crew, who, spend) < 14) spend++;
      night = takeTurn(night, crew, who, spend, rng).night;
    }
    return night;
  };
  const SIX = [['weirwolf', 20], ['gableback', 19], ['lampyre', 18], ['clockatoo', 18], ['tarmole', 17], ['quetzel', 15]] as const;
  const MANY = [...SIX, ...(['thatchling', 'wickit', 'peatchick', 'hedgelock', 'bobbinsect', 'doughmouse', 'stewt', 'potmole', 'dingbat', 'fawneral', 'owlphabet', 'weirling'] as const).map((id) => [id, 8] as const)];
  const clean = (list: readonly (readonly [SpeciesId, number])[], player: Player, ready = UNPREPARED): number => {
    const nights = Array.from({ length: 80 }, (_, i) => hold(crewOf(list, i + 1), player, i * 7 + 3, ready));
    return nights.filter(({ leans }) => leans === 0).length / nights.length;
  };

  it('ends, whoever is there: with one friend, with six, and with everybody', () => {
    for (const list of [[['thatchling', 5]], [['thatchling', 11]], SIX, MANY, [['fenriver', 100]]] as (readonly (readonly [SpeciesId, number])[])[]) {
      for (const player of ['careful', 'careless'] as const) {
        for (let seed = 0; seed < 25; seed++) {
          const { hour } = hold(crewOf(list, seed + 1), player, seed);
          expect(hour - 1).toBeGreaterThan(4);
          expect(hour - 1).toBeLessThan(18);
        }
      }
    }
  });

  it('goes well if you think ahead, and gets somebody up if you don’t', () => {
    expect(clean(SIX, 'careful')).toBeGreaterThan(0.9);
    expect(clean(SIX, 'careless')).toBeLessThan(0.75);
    expect(clean(SIX, 'careless')).toBeGreaterThan(0.2);
  });

  it('is not about levels: a hundred is no better than twenty', () => {
    const strong = SIX.map(([id]) => [id, 100] as const);
    expect(Math.abs(clean(strong, 'careless') - clean(SIX, 'careless'))).toBeLessThan(0.3);
    expect(clean(strong, 'careful')).toBeGreaterThan(0.9);
  });

  it('is easier for whoever has stopped for people on the way, and never over before it has begun', () => {
    const all: Preparation = { mended: 10, lit: true, nailed: true, dry: true };
    const each: Preparation[] = [{ ...UNPREPARED, mended: 10 }, { ...UNPREPARED, lit: true }, { ...UNPREPARED, nailed: true }, { ...UNPREPARED, dry: true }];
    // Every bit of it helps somebody who isn't thinking ahead, or at least does no harm, and even all of it doesn't do the thinking for you.
    for (const ready of each) expect(clean(SIX, 'careless', ready), JSON.stringify(ready)).toBeGreaterThanOrEqual(clean(SIX, 'careless') - 0.05);
    expect(clean(SIX, 'careless', all)).toBeGreaterThan(clean(SIX, 'careless'));
    expect(clean(SIX, 'careless', all)).toBeLessThan(0.95);
    expect(clean(SIX, 'careful', all)).toBeGreaterThan(0.9);
    for (const list of [[['thatchling', 5]], SIX, MANY] as (readonly (readonly [SpeciesId, number])[])[]) for (const ready of [...each, all]) for (let seed = 0; seed < 12; seed++) {
      const { hour } = hold(crewOf(list, seed + 1), 'careful', seed, ready);
      expect(hour - 1).toBeGreaterThan(3);
      expect(hour - 1).toBeLessThan(18);
    }
  });

  it('has light enough for everybody, if the street with the lamps has come', () => {
    const shy = (Object.keys(SPECIES) as SpeciesId[]).map((id) => createCreature(id, 20)).filter((c) => fitOf(c, 'dusk') === 'bad');
    expect(shy.length).toBeGreaterThan(3);
    for (const creature of shy) for (const trouble of TROUBLES) {
      expect(fitOf(creature, trouble, { ...UNPREPARED, lit: true })).toBe(trouble === 'dusk' ? 'usual' : fitOf(creature, trouble));
    }
  });

  it('puts the wall up straighter if somebody can lean in with dry feet', () => {
    for (const dry of [false, true]) {
      const crew = crewOf([['thatchling', 5]], 1);
      const night: Night = { ...nightfall(seededRng(1), { ...UNPREPARED, dry }), hour: 12, wall: 1 };
      const { leaned, night: then } = takeTurn(night, crew, 0, 0, seededRng(2));
      expect(leaned).toBe(true);
      expect(then.wall).toBe(dry ? 65 : 50);
    }
  });

  it('gives everybody one turn before anybody gets two', () => {
    const crew = crewOf(SIX, 4);
    const rng = seededRng(4);
    let night = nightfall(rng);
    const went: number[] = [];
    for (let i = 0; i < crew.length; i++) {
      const who = rested(night, crew)[0]!;
      went.push(who);
      const turn = takeTurn(night, crew, who, 0, rng);
      expect(turn.allRested).toBe(i === crew.length - 1);
      expect(Math.min(turn.lost, turn.gained)).toBe(0);
      if (!turn.allRested) expect(() => takeTurn(turn.night, crew, who, 0, rng)).toThrow();
      expect(turn.night.now).toBe(night.next);
      expect(turn.night.next).not.toBe(turn.night.now);
      night = turn.night;
    }
    expect(new Set(went).size).toBe(crew.length);
    expect(rested(night, crew)).toHaveLength(crew.length);
  });

  it('has somebody for every kind of trouble', () => {
    for (const trouble of TROUBLES) {
      const good = (Object.keys(SPECIES) as SpeciesId[]).filter((id) => balanceOf({ ...nightfall(seededRng(1)), now: trouble }, [createCreature(id, 20)], 0, 3) > 0);
      expect(good.length, trouble).toBeGreaterThan(10);
    }
  });
});

describe('an old save', () => {
  it('from version 8 goes on where it was, with the new chapters ahead', () => {
    const { away, ...rest } = by('laboursSeen');
    const flags = Object.fromEntries(Object.entries(rest.flags).filter(([flag]) => FLAGS.indexOf(flag as Flag) < FLAGS.indexOf('homeAgain') || flag.startsWith('beat')));
    const old = JSON.parse(JSON.stringify({ ...rest, version: 8, flags, map: 'waterfall', cell: { x: 5, y: 2 } }));
    const now = migrate(old)!;
    expect(away).toBeNull();
    expect(now).toMatchObject({ version: 26, away: null, map: 'waterfall' });
    expect(Object.keys(now.flags).sort()).toEqual([...FLAGS].sort());
    expect(now.flags.beatTollwether).toBe(true);
    expect(now.flags.homeAgain).toBe(false);
    expect(objective(now)).toMatchObject({ at: { map: 'guild' } });
    const walker = new Walker(now);
    walker.go('guild');
    expect(now.flags.homeAgain).toBe(true);
  });
});
