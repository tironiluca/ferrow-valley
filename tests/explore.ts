import { after, freshBoard, stepOf, type Board, type Field } from '../src/core/field.ts';
import { createCreature } from '../src/core/formulas.ts';
import { DIRECTIONS, neighbour, type Cell, type Direction } from '../src/core/world.ts';
import type { SpeciesId } from '../src/core/types.ts';
import { exitAt, placeId, START, type Flags, type MapId } from '../src/data/map.ts';
import { bouldersOn, fieldOf, OBSTACLES, staysFilled, type Trail } from '../src/data/obstacles.ts';
import { NPC_IDS, standsOn, whereIs } from '../src/data/whereabouts.ts';
import { FLAGS, type Flag } from '../src/data/story.ts';
import { TAUGHT, WONDERS } from '../src/data/wonders.ts';
import type { Session } from '../src/state.ts';

/*
 * A player who never gets bored. The tests send it through the maps to find out whether you can get anywhere, and whether you can get
 * back. It uses the rules of the game and not a copy of them, so it can do exactly what you can do.
 */

export const key = ({ x, y }: Cell): string => `${x},${y}`;
export const cellOf = (place: string): Cell => { const [x, y] = place.split(',').map(Number); return { x: x!, y: y! }; };

/** What the pyramid is hiding. It has a test of its own, because hardly anybody gets in there by walking straight on. */
export const PYRAMID: readonly MapId[] = ['lords', 'counting', 'darkHouse', 'jaguars', 'roof'];
/** Rooms under the mountain that you don't get into by walking straight on either. */
export const GLASS: readonly MapId[] = ['firstGlass', 'secondGlass', 'pool'];
/** And two that you can only get through by falling over. */
export const ICE: readonly MapId[] = ['gorge', 'icefall'];

/** Everything south of the village. below.test.ts solves all of it, one room after the other. */
export const BELOW: readonly MapId[] = ['landing', 'asphodel', 'hill', 'hilltop', 'loom', 'lethe', 'farBank', 'stairs', 'lastStairs'];

/** Chapter seven, from the shelf to the field. */
export const SEVENTH: readonly Flag[] = FLAGS.slice(FLAGS.indexOf('repliesTaken'), FLAGS.indexOf('wayDownDone') + 1);

/** What has been built into the story since. Saves from before that have never heard of it. */
export const NEW_PLACES: readonly Flag[] = [...SEVENTH, 'echoSeen', 'firstGlassDone', 'secondGlassDone', 'pebbleThrown', 'beatNarcissus', 'millAsked', 'hiccupsGone', 'millDrained', 'beatCharybdis', 'gorgeSeen', 'gorgeCrossed', 'stepsFound',
  'befriendedStrawman', 'befriendedBarrel', 'befriendedEcho', 'befriendedSootkit', 'befriendedTollwether'];

/** Noa's boat, from the damp plea to the cake. */
export const NOAS: readonly Flag[] = ['knockHeard', 'metNoa', 'boatSeen', 'nailsSeen', 'boltSeen', 'boltOut', 'frontUp', 'noaReady', 'boatOut', 'shedBuilds', 'shedOpens', 'hildAsked'];

/** Things that happen if you go looking for them. The story doesn't wait for any of these. */
export const isAside = (flag: Flag): boolean => /^(heard|solved|joined|befriended|bested)[A-Z]/.test(flag) || ['wallPutDown', 'adelaKnows', 'lordsGreeted', 'darkCrossed', 'jaguarFed', 'roofSeen', 'pebbleThrown', 'hiccupsGone', 'stepsFound', 'hoovesDry'].includes(flag) || NOAS.includes(flag);

/** Locks that have to be open by now, because you are already behind them. */
export const openedBy = (flags: Flags): string[] => [...(flags.furtherSeen ? ['commons:2,8'] : []), ...(flags.inTallow ? ['road:13,12', 'road:15,13'] : [])];
export const EVERY_LOCK = [...OBSTACLES.filter(({ kind }) => kind === 'thorns').map(({ map, cell }) => placeId(map, cell)), 'road:13,12', 'road:15,13'];
/** One for each wonder, and nobody who has doubts. */
export const HANDY: readonly SpeciesId[] = ['wickit', 'potmole', 'dripphin', 'tickadee'];
export function teach(session: Session): Session {
  for (const id of TAUGHT) session.flags[WONDERS[id].flag!] = true;
  session.party = HANDY.map((id) => createCreature(id, 20));
  return session;
}

/** The map with everybody on it. Asks where they are only once. */
export function crowded(s: Pick<Session, 'flags'> & Partial<Session>, map: MapId): Field {
  const here = NPC_IDS.map((id) => whereIs(id, s)).filter((npc) => npc?.map === map);
  const trail: Trail = { map, flags: s.flags, party: s.party ?? [], opened: s.opened ?? openedBy(s.flags), board: s.board ?? freshBoard() };
  return fieldOf(trail, (cell) => !here.some((npc) => standsOn(npc!, map, cell)));
}
/** On your own two feet, without asking anybody for anything. */
export function onFoot(s: Pick<Session, 'flags'> & Partial<Session>, map: MapId): (cell: Cell) => boolean {
  const field = crowded(s, map);
  return (cell) => field.ground(cell) === 'land' && !field.thing(cell) && field.isFree(cell);
}

/** Everywhere you can get to, through every door. Boulders stay where they are: moving them is what solve() is for. */
export function flood(s: Session, start: { map: MapId; cell: Cell } = START): Map<MapId, Set<string>> {
  const found = new Map<MapId, Set<string>>();
  const fields = new Map<MapId, Field>();
  const queue = [{ map: start.map as MapId, cell: start.cell as Cell }];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const { map, cell } = next;
    const known = found.get(map) ?? found.set(map, new Set()).get(map)!;
    if (known.has(key(cell))) continue;
    known.add(key(cell));
    // On ice, how you got somewhere matters. So this one gets worked out properly, and then we go on from everywhere at once.
    if (ICE.includes(map) && known.size === 1) for (const place of rummage({ map, flags: s.flags, party: s.party, opened: [], board: freshBoard() }, cell)) queue.push({ map, cell: cellOf(place) });
    const field = fields.get(map) ?? fields.set(map, crowded(s, map)).get(map)!;
    for (const direction of DIRECTIONS) {
      const exit = exitAt(map, neighbour(cell, direction), s.flags);
      const step = stepOf(field, cell, direction);
      if (exit) queue.push({ map: exit.to, cell: exit.arrive });
      else if ((step.kind === 'walk' || step.kind === 'leap' || step.kind === 'ride') && !step.falls) queue.push({ map, cell: step.to });
    }
  }
  return found;
}

/** One room, with everything in it that can be moved. Says where you could stand if you had the whole afternoon. */
export function rummage(trail: Trail, from: Cell, limit = 100_000): Set<string> {
  const cells = new Set<string>();
  const seen = new Set<string>();
  const queue = [{ cell: from, board: trail.board }];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const { cell, board } = next;
    const name = [key(cell), board.double ? key(board.double) : '', board.full ?? '', ...bouldersOn({ ...trail, board }).map(({ cell: at }) => key(at)).sort(), '|', ...[...board.filled].sort(), '|', ...[...board.sunk].sort()].join(' ');
    if (seen.has(name)) continue;
    if (seen.size > limit) break;
    seen.add(name);
    cells.add(key(cell));
    const now = { ...trail, board };
    const field = fieldOf(now);
    for (const direction of DIRECTIONS) {
      const step = stepOf(field, cell, direction);
      if (step.kind === 'blocked' || step.kind === 'cut' || ('falls' in step && step.falls)) continue;
      if ('double' in step && step.double?.falls) continue;
      const moved = step.kind === 'push' ? step.to : step.kind === 'shove' ? step.at : undefined;
      const home = moved && bouldersOn(now).find(({ cell: at }) => key(at) === key(moved))!.home;
      queue.push({ cell: 'to' in step ? step.to : cell, board: after(board, field, cell, step, home) });
    }
  }
  return cells;
}

export interface Solution {
  /** One letter per step: capitals push, "!" is a leap, "#" cuts, "~" rides, "*" is a lever. */
  path: string;
  moves: readonly Direction[];
  /** The puzzle as you leave it. */
  board: Board;
  opened: readonly string[];
  states: number;
  /** How much of everything you could do leads nowhere. */
  lost: number;
}

/** Tries everything. `within` keeps it from wandering off. Where there is a reflection, it is part of the question. */
export function solve(trail: Trail, from: Cell, isGoal: (cell: Cell, trail: Trail) => boolean, within: (cell: Cell) => boolean = () => true, limit = 40_000): Solution | undefined {
  interface Node { cell: Cell; board: Board; opened: readonly string[]; path: string; moves: readonly Direction[] }
  const nameOf = ({ cell, board, opened }: Node) =>
    [key(cell), Object.entries(board.moved).map(([home, at]) => `${home}>${key(at)}`).sort(), [...board.filled].sort(), [...board.sunk].sort(), opened.length, board.double ? key(board.double) : '', board.full ?? ''].join('|');
  const nodes: Node[] = [{ cell: from, board: trail.board, opened: trail.opened, path: '', moves: [] }];
  const seen = new Map([[nameOf(nodes[0]!), 0]]);
  const before: number[][] = [[]];
  const goals: number[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!;
    if (isGoal(node.cell, { ...trail, board: node.board, opened: node.opened })) {
      goals.push(i);
      continue;
    }
    if (nodes.length > limit) throw new Error(`More than ${limit} states`);
    const now = { ...trail, board: node.board, opened: node.opened };
    const field = fieldOf(now, within);
    for (const direction of DIRECTIONS) {
      const step = stepOf(field, node.cell, direction);
      if (step.kind === 'blocked' || ('falls' in step && step.falls) || ('double' in step && step.double?.falls)) continue;
      const letter = direction[0]!;
      const moves = [...node.moves, direction];
      let next: Node;
      if (step.kind === 'cut') next = { ...node, opened: [...node.opened, placeId(trail.map, step.at)], path: `${node.path}#`, moves };
      else {
        const boulder = step.kind === 'push' ? step.to : step.kind === 'shove' ? step.at : undefined;
        const home = boulder && bouldersOn(now).find(({ cell }) => key(cell) === key(boulder))!.home;
        const forGood = step.kind === 'push' && step.splash && staysFilled(trail.map, step.lands);
        next = {
          cell: 'to' in step ? step.to : node.cell,
          board: after(node.board, field, node.cell, step, home),
          opened: forGood ? [...node.opened, placeId(trail.map, step.lands), `${trail.map}:${home}`] : node.opened,
          moves,
          path: node.path + { push: letter.toUpperCase(), shove: letter.toUpperCase(), leap: `${letter}!`, ride: '~', walk: letter, slide: letter, pull: `${letter}*` }[step.kind],
        };
      }
      const name = nameOf(next);
      const known = seen.get(name);
      if (known !== undefined) before[known]!.push(i);
      else {
        seen.set(name, nodes.length);
        before.push([i]);
        nodes.push(next);
      }
    }
  }
  if (goals.length === 0) return undefined;
  const good = new Set(goals);
  const queue = [...goals];
  for (let i = queue.pop(); i !== undefined; i = queue.pop()) for (const j of before[i]!) if (!good.has(j)) {
    good.add(j);
    queue.push(j);
  }
  const { path, moves, board, opened } = nodes[goals[0]!]!;
  return { path, moves, board, opened, states: nodes.length, lost: 1 - good.size / nodes.length };
}
