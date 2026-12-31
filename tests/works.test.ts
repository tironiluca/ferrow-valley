import { describe, expect, it } from 'vitest';
import { beamPuzzle, canCarry, hang, hookId, hooksOf, isLevel, pullOn, unhang } from '../src/core/works/beam.ts';
import { coveredBy, fillings, gapsOf, isShut, lay, turned, type Wall } from '../src/core/works/crack.ts';
import { cleared, gaveWay, isClear, isTooLate, minds, ROOM, roofPuzzle, shovel, type RoofJob } from '../src/core/works/crew.ts';
import { breaks, isWhole, layings, sidesOf, turnPiece } from '../src/core/works/page.ts';
import { answer, type Puzzle } from '../src/core/works/puzzle.ts';
import { asFound, dryHooves, isDry, postsOf, spillwayPuzzle, streams } from '../src/core/works/spillways.ts';
import { endOf, goesOn, isStuck, isVerse, versePuzzle } from '../src/core/works/verse.ts';
import { BENCH, isTight, placeOf, RIVER, turn, wheelPuzzle, wheelStart, type WheelJob } from '../src/core/works/wheel.ts';
import { CRACK, GATE, PAGE, ROOF, ROUNDS, roundsOf, SPILLWAYS, VERSE, VERSE_ONE, WHEEL, WORK_DONE, WORK_IDS } from '../src/data/works.ts';
import { hourOf } from '../src/ui/hours.ts';

/*
 * The odd jobs. One small program solves every board, and tries everything that could go wrong on the way: a board without an answer would be a
 * door without a handle, and somebody would be standing behind it in the snow.
 */

/** Everything you could do in a hundred steps, by somebody who isn't thinking. */
function wander<S, M>({ start, moves, play }: Puzzle<S, M>, seed: number): S[] {
  let at = seed;
  const random = () => (at = (at * 16807) % 2147483647) / 2147483647;
  const been = [start];
  for (let i = 0; i < 100; i++) {
    const open = moves(been.at(-1)!);
    if (open.length === 0) break;
    been.push(play(been.at(-1)!, open[Math.floor(random() * open.length)]!));
  }
  return been;
}

describe('every board', () => {
  const puzzles: readonly [name: string, board: () => Puzzle<never, never>][] = [
    ...WHEEL.map((job, i) => [`wheel ${i + 1}`, () => wheelPuzzle(job)] as const),
    ...GATE.map((job, i) => [`gate ${i + 1}`, () => beamPuzzle(job)] as const),
    ...VERSE.map((job, i) => [`verse ${i + 1}`, () => versePuzzle(job)] as const),
    ...ROOF.map((job, i) => [`roof ${i + 1}`, () => roofPuzzle(job)] as const),
    ...SPILLWAYS.map((job, i) => [`spillways ${i + 1}`, () => spillwayPuzzle(job)] as const),
    ...SPILLWAYS.map((job, i) => [`spillways ${i + 1}, hooves and all`, () => spillwayPuzzle(job, true)] as const),
  ] as never;

  it.each(puzzles)('%s has an answer, and isn’t finished when you get there', (_, board) => {
    const puzzle = board();
    expect(puzzle.solved(puzzle.start)).toBe(false);
    const found = answer(puzzle)!;
    expect(found.moves.length).toBeGreaterThanOrEqual(2);
    expect(puzzle.solved(found.moves.reduce((state, move) => puzzle.play(state, move), puzzle.start))).toBe(true);
  });

  it('gets a little harder every time', () => {
    for (const lengths of [
      WHEEL.map((job) => answer(wheelPuzzle(job))!.states),
      GATE.map((job) => answer(beamPuzzle(job))!.states),
      VERSE.map((job) => answer(versePuzzle(job))!.states),
      ROOF.map((job) => answer(roofPuzzle(job))!.states),
      SPILLWAYS.map((job) => answer(spillwayPuzzle(job))!.states),
    ]) expect(lengths.at(-1)).toBeGreaterThan(lengths[0]!);
  });

  it('has as many rounds as it says, and a flag at the end', () => {
    expect(WORK_IDS.map(roundsOf)).toEqual([3, 3, 2, 3, 1, 2, 2]);
    expect(new Set(Object.values(WORK_DONE)).size).toBe(WORK_IDS.length);
    expect(Object.keys(ROUNDS)).toEqual(WORK_IDS);
  });
});

describe('the wheel on Thursday', () => {
  const [first] = WHEEL as readonly [WheelJob];

  it('is a clock: the hammer is at nine, and the river is at six', () => {
    expect([BENCH, 3, 6, RIVER].map(hourOf)).toEqual([9, 12, 3, 6]);
    expect(new Set(Array.from({ length: 12 }, (_, place) => hourOf(place))).size).toBe(12);
  });

  it('never takes a loose paddle through the river, whatever you open', () => {
    for (const job of WHEEL) for (let seed = 1; seed < 30; seed++) for (const { turned: by, mended } of wander(wheelPuzzle(job), seed)) {
      for (const paddle of job.loose) if (!mended.includes(paddle)) expect(placeOf(paddle, by)).not.toBe(RIVER);
    }
  });

  it('refuses what would lose one, and lets it through once it is tight', () => {
    // At seven places from the hammer, two more gushes would have it in the water.
    const job: WheelJob = { loose: [7], gates: [3, -5, -7] };
    expect(turn(job, wheelStart, { kind: 'gate', gate: 0 })).toBeUndefined();
    const tight = turn(job, wheelStart, { kind: 'gate', gate: 2 })!;
    expect(tight.mended).toEqual([7]);
    expect(isTight(job, tight)).toBe(true);
    expect(turn(job, { ...tight, turned: 0 }, { kind: 'gate', gate: 0 })).toBeDefined();
  });

  it('lets somebody lean on it once', () => {
    const leaned = turn(first, wheelStart, { kind: 'lean', way: 1 })!;
    expect(leaned).toMatchObject({ turned: 1, leaned: true });
    expect(turn(first, leaned, { kind: 'lean', way: 1 })).toBeUndefined();
    expect(turn(first, leaned, { kind: 'lean', way: -1 })).toBeUndefined();
  });

  it('can always be saved: hardly anywhere is a place without a way on', () => {
    for (const job of WHEEL) expect(answer(wheelPuzzle(job))!.lost).toBeLessThan(0.05);
  });
});

describe('the prop for the gate', () => {
  it('counts how far out something hangs', () => {
    const job = GATE[0]!;
    // The hook furthest out, and the heaviest weight: 4 times 6.
    const hung = hang(job, {}, 3, hookId(0, 3))!;
    expect(pullOn(job, hung, 0)).toBe(24);
    expect(isLevel(job, hung)).toBe(false);
    expect(pullOn(job, unhang(hung, hookId(0, 3)), 0)).toBe(0);
  });

  it('has every weight in one place, and one weight on every hook', () => {
    const job = GATE[1]!;
    const [a, b] = hooksOf(job) as [string, string];
    const moved = hang(job, hang(job, {}, 2, a)!, 2, b)!;
    expect(moved).toEqual({ [b]: 2 });
    expect(hang(job, moved, 4, b)).toEqual({ [b]: 4 });
  });

  it('only trusts the thin rope with the light ones', () => {
    const job = GATE[2]!;
    expect(job.weights.map((_, weight) => canCarry(job, hookId(0, 3), weight))).toEqual([true, true, false, false, false, false]);
    expect(hang(job, {}, 5, hookId(0, 3))).toBeUndefined();
    expect(job.weights.every((_, weight) => canCarry(job, hookId(1, 0), weight))).toBe(true);
  });

  it('weighs more once it has snowed, and by the same on both sides', () => {
    const [before, after] = [GATE[1]!, GATE[2]!];
    expect(after.wings.map(({ load }, i) => load - before.wings[i]!.load)).toEqual([8, 8]);
  });
});

describe('the missing verse', () => {
  it('goes on where the last one stopped, and nowhere else', () => {
    for (const job of VERSE) {
      job.order.reduce<number[]>((sung, line) => {
        expect(job.lines[line]![0]).toBe(endOf(job, sung));
        expect(goesOn(job, sung, line)).toBe(true);
        return [...sung, line];
      }, []);
      expect(isVerse(job, job.order)).toBe(true);
      expect(goesOn(job, job.order, 0)).toBe(false);
    }
  });

  it('has one order, and says so when you are stuck', () => {
    for (const job of VERSE) {
      const found = answer(versePuzzle(job))!;
      expect(found.ways).toBe(1);
      expect(found.moves).toEqual(job.order);
      // Somewhere it is possible to go wrong, and then nothing is left but to take one back.
      expect(found.lost).toBeGreaterThan(0);
      const stuck = Array.from({ length: 40 }, (_, seed) => wander(versePuzzle(job), seed + 1).at(-1)!).find((sung) => isStuck(job, sung));
      expect(stuck).toBeDefined();
    }
  });

  it('is explained by verse one, which keeps to the rule', () => {
    VERSE_ONE.slice(1).forEach((line, i) => expect(line[0]).toBe(VERSE_ONE[i]!.at(-1)));
    expect(VERSE[0]!.from).toBe(VERSE_ONE.at(-1)!.at(-1));
  });
});

describe('the roof', () => {
  const crew: RoofJob['crew'] = [
    { species: 'gableback', habit: 'most', does: 2 }, { species: 'weirling', habit: 'least', does: 1 }, { species: 'thatchling', habit: 'free', does: 1 },
    { species: 'potmole', habit: 'you', does: 1 }, { species: 'doughmouse', habit: 'lonely', does: 1 },
  ];
  const job: RoofJob = { snow: [1, 4, 2, 3, 3], crew, falls: [4, undefined], holds: 5 };
  const start = { snow: job.snow, round: 0 };

  it('is swept by people with habits, and you can see all of them coming', () => {
    expect(minds(job, start, 2)).toEqual([1, 0, 3, 2, 0]);
    // It is you they are looking at. Go somewhere else, and so does somebody else.
    expect(minds(job, start, 4)).toEqual([1, 0, 2, 4, 0]);
    expect(cleared(job, start, 2)).toEqual([0, 2, 0, 2, 3]);
    expect(shovel(job, start, 2)).toEqual({ snow: [0, 2, 0, 2, 4], round: 1 });
  });

  it('never has more people on one part than there is room for', () => {
    for (const board of ROOF) for (let seed = 1; seed < 20; seed++) for (const state of wander(roofPuzzle(board), seed)) for (let you = 0; you < 5; you++) {
      const there = [you, ...minds(board, state, you)];
      state.snow.forEach((_, part) => expect(there.filter((at) => at === part).length).toBeLessThanOrEqual(ROOM));
      minds(board, state, you).forEach((part) => { if (part !== undefined) expect(state.snow[part]).toBeGreaterThan(0); });
    }
  });

  it('ends when it is clear, when it gives way, or when it gets dark', () => {
    expect(isClear({ snow: [0, 0], round: 1 })).toBe(true);
    expect(isTooLate(job, { snow: [0, 0, 0, 0, 0], round: 2 })).toBe(false);
    expect(isTooLate(job, { snow: [1, 0, 0, 0, 0], round: 2 })).toBe(true);
    expect(gaveWay(job, { snow: [6, 0, 0, 0, 0], round: 1 })).toBe(true);
    expect(roofPuzzle(job).moves({ snow: [6, 0, 0, 0, 0], round: 1 })).toEqual([]);
  });

  it('needs you to look: staying in one place is not enough', () => {
    for (const board of ROOF) for (let you = 0; you < 5; you++) {
      let state = roofPuzzle(board).start;
      while (!isClear(state) && !isTooLate(board, state)) state = shovel(board, state, you);
      expect(isClear(state)).toBe(false);
    }
  });
});

describe('page one of eleven', () => {
  it('goes together in exactly one way, and not in the way that you found it', () => {
    for (const job of PAGE) {
      expect(job.pieces.length % job.width).toBe(0);
      expect(job.found.length).toBe(job.pieces.length);
      expect(layings(job)).toHaveLength(1);
      expect(isWhole(job, job.pieces.map(() => 0))).toBe(true);
      expect(isWhole(job, job.found)).toBe(false);
      // Nobody gets a piece for nothing.
      expect(job.found.every((by, i) => by > 0 || new Set(job.pieces[i]).size === 1)).toBe(true);
    }
  });

  it('turns a piece round in four', () => {
    const [job] = PAGE as readonly [(typeof PAGE)[number]];
    let turns: readonly number[] = job.found;
    for (let i = 0; i < 4; i++) turns = turnPiece(turns, 3);
    expect(turns).toEqual(job.found);
    expect(sidesOf({ width: 1, pieces: [[1, 2, 0, 0]], found: [0] }, [1], 0)).toEqual([0, 1, 2, 0]);
    expect(breaks(job, job.pieces.map(() => 0))).toEqual([]);
  });
});

describe('the spillways', () => {
  it('never loses a drop, and never finds one', () => {
    for (const job of SPILLWAYS) {
      const all = job.inlets.reduce((sum, water) => sum + water, 0);
      for (let seed = 1; seed < 30; seed++) for (const boards of wander(spillwayPuzzle(job), seed)) for (const row of streams(job, boards)) expect(row.reduce((sum, water) => sum + water, 0)).toBe(all);
    }
  });

  it('comes out where nobody is standing', () => {
    for (const job of SPILLWAYS) {
      expect(job.outlets.length).toBe(job.inlets.length);
      expect(job.rows.every((row) => row.length === job.inlets.length && !'x'.includes(row[0]!) && !'x'.includes(row.at(-1)!))).toBe(true);
      const { end } = answer(spillwayPuzzle(job))!;
      streams(job, end).at(-1)!.forEach((water, x) => { if (job.outlets[x]!.kind === 'crew') expect(water).toBe(0); });
      expect(isDry(job, asFound(job))).toBe(false);
      expect(postsOf(job).length).toBeGreaterThan(4);
    }
  });

  it('can be good enough without being kind, and then it says so', () => {
    const [first, second] = SPILLWAYS as readonly [(typeof SPILLWAYS)[number], (typeof SPILLWAYS)[number]];
    expect(dryHooves(first, asFound(first))).toBeUndefined();
    const puzzle = spillwayPuzzle(second);
    const all = Array.from({ length: 2 ** postsOf(second).length }, (_, k) => Object.fromEntries(postsOf(second).map((post, i) => [post, !!((k >> i) & 1)])));
    const good = all.filter((boards) => puzzle.solved(boards));
    expect(good.filter((boards) => dryHooves(second, boards)).length).toBe(1);
    expect(good.length).toBeGreaterThan(2);
  });
});

describe('the crack', () => {
  it('is exactly as big as all the stones together, and they fit in one way', () => {
    for (const job of CRACK) {
      expect(job.stones.flat().length).toBe(gapsOf(job).length);
      const [wall, ...others] = fillings(job) as [Wall, ...Wall[]];
      expect(others).toEqual([]);
      expect(isShut(job, wall)).toBe(true);
      expect(new Set(wall.flatMap((laid) => coveredBy(job, laid)).map(({ x, y }) => `${x},${y}`)).size).toBe(gapsOf(job).length);
    }
  });

  it('leaves room at the top for a glove', () => {
    expect(CRACK.at(-1)!.rows[0]).toContain('o');
    expect(CRACK.slice(0, -1).every(({ rows }) => !rows.join('').includes('o'))).toBe(true);
  });

  it('turns a stone round in four, and doesn’t lay one on another', () => {
    const [job] = CRACK as readonly [(typeof CRACK)[number]];
    for (const stone of job.stones) expect(turned(stone, 4)).toEqual(turned(stone, 0));
    const [laid] = fillings(job)[0]!;
    const [on] = coveredBy(job, laid!);
    const wall = lay(job, [], laid!.stone, laid!.turns, on!)!;
    expect(wall).toHaveLength(1);
    const other = job.stones.findIndex((_, stone) => stone !== laid!.stone);
    for (let turns = 0; turns < 4; turns++) expect(lay(job, wall, other, turns, on!)).toBeUndefined();
    // Picking the same one up again and putting it down somewhere else doesn't make a second one.
    expect(lay(job, wall, laid!.stone, laid!.turns, on!)).toHaveLength(1);
  });
});
