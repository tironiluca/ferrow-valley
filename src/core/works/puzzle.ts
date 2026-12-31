/*
 * What all the odd jobs of this winter have in common. A puzzle is a start, a handful of moves and an end, and nothing else, so one small
 * program can solve all of them. If it can't find a way, neither can you, and then the test says so before anybody has to stand in the snow.
 */

export interface Puzzle<S, M> {
  readonly start: S;
  moves(state: S): readonly M[];
  play(state: S, move: M): S;
  solved(state: S): boolean;
  /** Two situations with the same name are the same situation. */
  name(state: S): string;
}

export interface Answer<S, M> {
  moves: readonly M[];
  end: S;
  /** How many answers there are that are just as short. */
  ways: number;
  states: number;
  /** How much of everything you could do leads nowhere, unless you take something back. */
  lost: number;
}

/** Tries everything, the shortest way first. Undefined if there isn't one. */
export function answer<S, M>({ start, moves, play, solved, name }: Puzzle<S, M>, limit = 300_000): Answer<S, M> | undefined {
  interface Node { state: S; from: number; move?: M; depth: number; ways: number }
  const nodes: Node[] = [{ state: start, from: -1, depth: 0, ways: 1 }];
  const known = new Map([[name(start), 0]]);
  const before: number[][] = [[]];
  const ends: number[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const { state, depth, ways } = nodes[i]!;
    if (solved(state)) {
      ends.push(i);
      continue;
    }
    if (nodes.length > limit) throw new Error(`More than ${limit} situations`);
    for (const move of moves(state)) {
      const next = play(state, move);
      const id = name(next);
      const at = known.get(id);
      if (at === undefined) {
        known.set(id, nodes.length);
        before.push([i]);
        nodes.push({ state: next, from: i, move, depth: depth + 1, ways });
      } else {
        before[at]!.push(i);
        if (nodes[at]!.depth === depth + 1) nodes[at]!.ways += ways;
      }
    }
  }
  if (ends.length === 0) return undefined;
  const good = new Set(ends);
  const queue = [...ends];
  for (let i = queue.pop(); i !== undefined; i = queue.pop()) for (const j of before[i]!) if (!good.has(j)) {
    good.add(j);
    queue.push(j);
  }
  const first = nodes[ends[0]!]!;
  const path: M[] = [];
  for (let node = first; node.move !== undefined; node = nodes[node.from]!) path.unshift(node.move);
  return {
    moves: path,
    end: first.state,
    ways: ends.map((i) => nodes[i]!).filter(({ depth }) => depth === first.depth).reduce((sum, { ways }) => sum + ways, 0),
    states: nodes.length,
    lost: 1 - good.size / nodes.length,
  };
}
