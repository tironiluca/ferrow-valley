import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { change, fitting, run, SIZES, spare, type Fitted, type GearBoard, type Size } from '../src/core/gears.ts';
import { createCreature } from '../src/core/formulas.ts';
import { ELEMENTS, type SpeciesId } from '../src/core/types.ts';
import { arrivalsAt } from '../src/data/arrivals.ts';
import { rootOf, SPECIES } from '../src/data/creatures.ts';
import { examine } from '../src/data/finds.ts';
import { isWalkable, tilesOf } from '../src/data/map.ts';
import { ask, BOARDS, NOTHING_FITTED, nobodyAsked, whyNotAsk, type BoardId } from '../src/data/slipway.ts';
import { FLAGS, THANKS, type Flag } from '../src/data/story.ts';
import { talkTo } from '../src/data/talks.ts';
import { NPCS, whereIs, type NpcId } from '../src/data/whereabouts.ts';
import { migrate, newSession, type Session } from '../src/state.ts';
import { setLanguage, t } from '../src/text/index.ts';
import { NOAS } from './explore.ts';

const PEOPLE = Object.keys(NPCS) as NpcId[];
const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
const creature = (species: SpeciesId, hp = 10) => ({ species, hp });

function after(...flags: readonly Flag[]): Session {
  const session = newSession();
  for (const flag of flags) session.flags[flag] = true;
  return session;
}
const MILL: readonly Flag[] = FLAGS.slice(0, FLAGS.indexOf('millRunning') + 1);
const noa = (...flags: readonly Flag[]) => talkTo('noa', after(...MILL, ...flags));

beforeEach(() => setLanguage('en'));

describe('cogwheels', () => {
  const line = (...sizes: readonly Size[]): GearBoard => {
    // Driver on the left, a goal on the right, and holes in between, so that each wheel touches the next.
    let x = 0;
    const at = sizes.map((size, i) => (x += i ? size + sizes[i - 1]! : size));
    return { width: 30, height: 4, driver: { x: at[0]!, y: 2, size: sizes[0]!, turn: 1 }, goals: [{ x: at.at(-1)!, y: 2, size: sizes.at(-1)!, turn: 1 }], holes: at.slice(1, -1).map((px) => ({ x: px, y: 2 })), tray: { 1: 9, 2: 9 } };
  };
  const filled = (...sizes: readonly Size[]): Fitted => Object.fromEntries(sizes.map((size, hole) => [hole, size]));

  it('that touch turn in opposite directions', () => {
    const two = line(1, 2, 1);
    expect(run(two, filled(2)).turns).toEqual([1, 1, -1]);
    const three = line(1, 1, 2, 1);
    expect(run(three, filled(1, 2)).turns).toEqual([1, -1, -1, 1]);
  });
  it('that nobody touches stand still, and so does what they were meant to turn', () => {
    const board = line(1, 2, 1);
    expect(run(board, NOTHING_FITTED)).toMatchObject({ turns: [1, 0], jammed: false, solved: false });
  });
  it('all stop when one of them would have to turn both ways', () => {
    // Every other wheel in a ring turns the same way, so a ring with an odd number of them can't turn.
    const ring: Fitted = { 0: 2, 1: 2, 2: 1, 3: 1, 4: 1 };
    const { cogs, turns, jammed, solved } = run(BOARDS.winch, ring);
    expect({ jammed, solved }).toEqual({ jammed: true, solved: false });
    expect(turns).toEqual(cogs.map(() => 0));
  });
  it('are taken from the tray one at a time, and go back to it', () => {
    const board = BOARDS.wall;
    let fitted: Fitted = NOTHING_FITTED;
    const seen: (Size | undefined)[] = [];
    const sizes = fitting(board, fitted, 0);
    for (let i = 0; i <= sizes.length; i++) {
      fitted = change(board, fitted, 0);
      seen.push(fitted[0]);
      for (const size of SIZES) expect(spare(board, fitted, size)).toBe(board.tray[size] - (fitted[0] === size ? 1 : 0));
    }
    expect(seen).toEqual([...sizes, undefined]);
  });

  describe.each(Object.keys(BOARDS) as BoardId[])('the board for the %s', (id) => {
    const board: GearBoard = BOARDS[id];
    /** Everything you can put on it with the wheels in the tray, whatever order you do it in. */
    const everything = (): Fitted[] => {
      const seen = new Map<string, Fitted>([['', NOTHING_FITTED]]);
      const queue = [NOTHING_FITTED];
      for (let now = queue.pop(); now; now = queue.pop()) board.holes.forEach((_, hole) => {
        const next = change(board, now!, hole);
        const key = board.holes.map((__, i) => next[i] ?? '').join();
        if (!seen.has(key)) queue.push(seen.set(key, next).get(key)!);
      });
      return [...seen.values()];
    };

    it('has exactly one answer, and starts without it', () => {
      const all = everything().map((fitted) => ({ fitted, train: run(board, fitted) }));
      expect(all.filter(({ train }) => train.solved)).toHaveLength(1);
      expect(run(board, NOTHING_FITTED).solved).toBe(false);
      // And at least one shorter way that turns something the wrong way round, or it would only be a matter of filling the holes.
      expect(all.some(({ train }) => !train.jammed && board.goals.some((goal, i) => train.turns[i + 1] === -goal.turn))).toBe(true);
    });
    it('can always be undone, so nobody gets stuck', () => {
      for (const fitted of everything()) board.holes.forEach((_, hole) => {
        let now = fitted;
        for (let i = 0; i <= SIZES.length && now[hole]; i++) now = change(board, now, hole);
        expect(now[hole]).toBeUndefined();
      });
    });
    it('has holes that a thumb can tell apart, and room for the wheels', () => {
      board.holes.forEach((hole, i) => {
        for (const other of board.holes.slice(i + 1)) expect(Math.hypot(hole.x - other.x, hole.y - other.y)).toBeGreaterThanOrEqual(2);
      });
      for (const { x, y, size } of [board.driver, ...board.goals]) {
        expect(Math.min(x, y, board.width - x, board.height - y)).toBeGreaterThanOrEqual(size);
      }
    });
    it('has a name for everything that has to turn, in both languages', () => {
      for (const language of ['en', 'it'] as const) {
        setLanguage(language);
        expect(t().boat.cogs.goals[id]).toHaveLength(board.goals.length);
      }
    });
  });
});

describe('asking somebody to get into the water', () => {
  it('is answered with no by whoever is first, and with yes by the next one', () => {
    for (const first of SPECIES_IDS) for (const second of ['dripphin', 'potmole', 'wickit'] as const) {
      if (first === 'lancelynx' || rootOf(first) === rootOf(second)) continue;
      const shed = nobodyAsked();
      expect(ask(shed, creature(first)).kind, first).toBe('no');
      expect(shed).toEqual({ no: [rootOf(first)], yes: null });
      expect(ask(shed, creature(second)).kind).toBe(SPECIES[second].element === 'ember' ? 'no' : 'yes');
    }
  });
  it('never gets a yes from somebody who is on fire', () => {
    const shed = nobodyAsked();
    for (const species of SPECIES_IDS.filter((id) => SPECIES[id].element === 'ember' && id !== 'lancelynx')) expect(ask(shed, creature(species))).toEqual({ kind: 'no', because: 'water' });
    expect(shed.yes).toBeNull();
  });
  it('doesn’t count with the cat', () => {
    const shed = nobodyAsked();
    expect(ask(shed, creature('lancelynx'))).toEqual({ kind: 'cat' });
    expect(shed).toEqual(nobodyAsked());
    expect(whyNotAsk(creature('lancelynx'), shed)).toBeUndefined();
  });
  it('happens once, and growing up doesn’t change the answer', () => {
    for (const species of SPECIES_IDS.filter((id) => id !== 'lancelynx')) {
      const shed = nobodyAsked();
      ask(shed, creature(species));
      for (const relative of SPECIES_IDS.filter((id) => rootOf(id) === rootOf(species))) expect(whyNotAsk(creature(relative), shed), relative).toBe('said');
    }
  });
  it('waits for whoever is asleep on their feet', () => {
    expect(whyNotAsk(creature('potmole', 0), nobodyAsked())).toBe('tired');
    expect(whyNotAsk(creature('potmole', 1), nobodyAsked())).toBeUndefined();
  });
  it('has a way for every element, in both languages', () => {
    for (const element of ELEMENTS.filter((one) => one !== 'ember')) {
      const species = SPECIES_IDS.find((id) => SPECIES[id].element === element && id !== 'lancelynx')!;
      const answer = ask({ no: ['wickit'], yes: null }, creature(species));
      expect(answer.kind, element).toBe('yes');
      for (const language of ['en', 'it'] as const) {
        setLanguage(language);
        if (answer.kind === 'yes') expect(t().boat.asking.ways[answer.way](species).join(' ')).toContain(SPECIES[species].name);
      }
    }
  });
});

describe('the damp plea', () => {
  const pile = (session: Session) => {
    const rows = tilesOf('guild', session.flags);
    const y = rows.findIndex((row) => row.includes('p'));
    return examine('guild', { x: rows[y]!.indexOf('p'), y }, session);
  };

  it('is on the pile as soon as the mill is running, and until you have been there', () => {
    expect(pile(after(...FLAGS.slice(0, FLAGS.indexOf('millRunning'))))?.lines.join()).not.toContain('KNOCKING');
    expect(pile(after(...MILL))).toMatchObject({ sets: 'knockHeard' });
    expect(pile(after(...MILL))?.lines.join()).toContain('KNOCKING');
    expect(pile(after(...MILL, 'knockHeard', 'metNoa'))?.lines.join()).not.toContain('KNOCKING');
  });
  it('gets mentioned once when you come in', () => {
    const told = (session: Session) => arrivalsAt('guild', session).some(({ sets }) => sets === 'knockHeard');
    expect(told(after(...MILL))).toBe(true);
    expect(told(after(...MILL, 'knockHeard'))).toBe(false);
    // In the months when every plea says QUEST, the pile has something more important to say.
    expect(told(after(...FLAGS.slice(0, FLAGS.indexOf('homeAgain') + 1), 'beatTollwether'))).toBe(false);
  });
});

describe('Noa', () => {
  it('lives over the bridge, and the path is there once the mill is running', () => {
    expect(tilesOf('village', after().flags)[12]!.endsWith('rT')).toBe(true);
    expect(tilesOf('village', after(...MILL).flags)[12]!.endsWith('::')).toBe(true);
    expect(whereIs('noa', after(...MILL))?.map).toBe('slipway');
  });
  it('can only be told what you have seen', () => {
    const options = (...flags: readonly Flag[]) => noa('metNoa', 'boltSeen', 'boltOut', 'frontUp', ...flags).choice!.options;
    expect(options()).toHaveLength(1);
    expect(options('boatSeen').map(({ sets }) => sets)).toEqual(['noaReady', undefined]);
    expect(options('boatSeen', 'nailsSeen').map(({ sets }) => sets)).toEqual(['noaReady', 'noaReady', undefined]);
  });
  it('remembers who said no, whether it is still with you or not', () => {
    const session = after(...MILL, 'metNoa', 'boltSeen', 'boltOut', 'frontUp', 'boatSeen');
    session.shed = { no: ['potmole'], yes: 'dripphin' };
    const says = () => talkTo('noa', session).choice!.options[0]!.after!.join(' ');
    expect(says()).toContain('nothing fell down');
    session.party = [createCreature('potmole', 12)];
    expect(says()).toContain('It’s having a lovely day');
  });
  it('goes to ask as soon as the boat is in the water, and comes back when she has asked', () => {
    const all = [...MILL, ...NOAS.slice(0, NOAS.indexOf('boatOut') + 1)];
    expect(whereIs('noa', after(...all))?.map).toBe('village');
    expect(whereIs('noa', after(...all, 'shedOpens', 'hildAsked'))?.map).toBe('slipway');
  });
  it('stands where you can get to her, whatever the time of year and whatever she is waiting for', () => {
    const story = FLAGS.slice(MILL.length, FLAGS.indexOf('letterOpened') + 1);
    const steps = ['knockHeard', 'metNoa', 'boltOut', 'frontUp', 'noaReady', 'boatOut', 'hildAsked'] as const;
    for (let i = 0; i <= story.length; i++) for (const step of steps) for (const shed of ['shedBuilds', 'shedOpens'] as const) {
      const noas = NOAS.slice(0, NOAS.indexOf(step) + 1).filter((flag) => (step === 'hildAsked' ? flag !== (shed === 'shedOpens' ? 'shedBuilds' : 'shedOpens') : !flag.startsWith('shed')));
      const { flags, ...session } = after(...MILL, ...story.slice(0, i), ...noas);
      const spot = whereIs('noa', { ...session, flags })!;
      const about = `${step}, ${story[i - 1]}, ${spot.map}`;
      const open = (x: number, y: number) => isWalkable(spot.map, { x, y }, flags);
      const { x, y } = spot.cell;
      expect(open(x, y), about).toBe(true);
      expect([open(x - 1, y), open(x + 1, y), open(x, y - 1), open(x, y + 1)].filter(Boolean).length, about).toBeGreaterThanOrEqual(2);
      const same = PEOPLE.filter((npc) => npc !== 'noa' && whereIs(npc, { ...session, flags })?.map === spot.map).map((npc) => whereIs(npc, { ...session, flags })!.cell);
      expect(same, about).not.toContainEqual(spot.cell);
    }
  });
  it('is talked about at the forge, without making a visit to the shop any longer for ever', () => {
    const hild = (...flags: readonly Flag[]) => talkTo('smith', after(...MILL, 'metSmith', ...flags));
    const usual = hild().lines.length;
    expect(hild('metNoa').lines).toHaveLength(usual + 1);
    expect(hild('metNoa', 'boatOut').lines.length).toBeGreaterThan(usual);
    expect(hild('metNoa', 'boatOut', 'shedOpens', 'hildAsked').lines).toHaveLength(usual);
    expect(hild('metNoa', 'boatOut', 'shedOpens', 'hildAsked')).toMatchObject({ then: 'shop' });
  });
  it('gives you nails and a vow, once, and says how many', () => {
    const talk = noa('metNoa', 'boltSeen', 'boltOut', 'frontUp', 'noaReady', 'boatOut');
    expect(talk).toMatchObject({ sets: 'hildAsked' });
    expect(talk.choice!.options.map(({ sets }) => sets)).toEqual(['shedBuilds', 'shedOpens']);
    expect(talk.after!.join(' ')).toContain(String(THANKS.hildAsked!.nails));
    // Closed in the middle of it: the choice has been made, and the nails are still coming.
    const later = noa('metNoa', 'boltSeen', 'boltOut', 'frontUp', 'noaReady', 'boatOut', 'shedOpens');
    expect(later).toMatchObject({ sets: 'hildAsked' });
    expect(later.choice).toBeUndefined();
  });
  it('goes up to the dam with everybody else, and the winch waits for her', () => {
    const board = (...flags: readonly Flag[]) => {
      const session = after(...MILL, 'boltOut', ...flags);
      const y = tilesOf('boatshed', session.flags).findIndex((row) => row.includes('#'));
      return examine('boatshed', { x: tilesOf('boatshed', session.flags)[y]!.indexOf('#'), y }, session);
    };
    expect(board()?.then).toBe('cogs');
    expect(board('frontUp')?.then).toBeUndefined();
    expect(board('frontUp', 'noaReady')?.then).toBe('cogs');
    expect(board('adelaAnswered')?.then).toBeUndefined();
    expect(board('adelaAnswered', 'damMended')?.then).toBe('cogs');
    expect(whereIs('noa', after(...FLAGS.slice(0, FLAGS.indexOf('damMended'))))?.map).toBe('dam');
  });
});

describe('what stays', () => {
  const place = (map: 'slipway' | 'boatshed', ...flags: readonly Flag[]) => tilesOf(map, after(...MILL, ...flags).flags).join('\n');

  it('is one of two sheds, and you can see from outside which one', () => {
    const [builds, opens] = [place('slipway', 'boatOut', 'shedBuilds'), place('slipway', 'boatOut', 'shedOpens')];
    expect(new Set([place('slipway'), place('slipway', 'boatOut'), builds, opens]).size).toBe(4);
    expect(place('boatshed', 'boatOut', 'shedBuilds')).not.toBe(place('boatshed', 'boatOut', 'shedOpens'));
  });
  it('has a boat in it, and then on the water, and never both', () => {
    expect([place('slipway').includes('<'), place('boatshed').includes('<')]).toEqual([false, true]);
    expect([place('slipway', 'boatOut').includes('<'), place('boatshed', 'boatOut').includes('<')]).toEqual([true, false]);
  });
  it('is not something the story waits for', () => {
    expect(FLAGS.indexOf(NOAS[0]!)).toBeGreaterThan(FLAGS.indexOf('damMended'));
  });
});

describe('a save from before the shed', () => {
  it('has asked nobody, wherever it is in the story', () => {
    for (const flag of [FLAGS[0]!, 'millRunning', 'damMended'] as const) {
      const session = after(...FLAGS.slice(0, FLAGS.indexOf(flag) + 1).filter((one) => !NOAS.includes(one)));
      const { shed: _, ...old } = JSON.parse(JSON.stringify(session)) as Session;
      const flags = Object.fromEntries(Object.entries(old.flags).filter(([one]) => !NOAS.includes(one as Flag)));
      expect(migrate({ ...old, version: 23, flags })).toEqual(session);
    }
  });
});

describe('the cogwheel board', () => {
  it('is one drawing with buttons in it, so keyboards and thumbs both get there', () => {
    const code = readFileSync(new URL('../src/ui/gears.ts', import.meta.url), 'utf8');
    expect(code).toMatch(/el\('button', 'gear-hole'\)/);
    expect(code).toMatch(/aria-live/);
  });
});
