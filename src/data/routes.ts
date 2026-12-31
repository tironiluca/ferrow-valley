import { freshBoard, isUntouched, stepOf, type Field } from '../core/field.ts';
import { glowOf } from '../core/team.ts';
import { DIRECTIONS, neighbour, type Cell } from '../core/world.ts';
import type { Session } from '../state.ts';
import { arrivalsAt } from './arrivals.ts';
import type { SiteId } from './atlas.ts';
import { exitAt, isPitchDark, lampId, lampsOf, MAPS, placeId, type Exit, type MapId } from './map.ts';
import { fieldOf } from './obstacles.ts';
import { NPC_IDS, standsOn, whereIs } from './whereabouts.ts';

/*
 * Going back somewhere with a finger on the atlas. It isn't magic: this walks the whole way, square by square and door by door, and the picture only
 * skips to the end of it. So it can't get past a gate, a boulder, a bramble or a person that you couldn't get past yourself. It doesn't swim, jump
 * or slide either. And if anything new would happen on the way, you have to be there for it.
 */

/** Where people live, or where somebody has left a kettle on. */
export const HUBS = ['village', 'further', 'tallow', 'highMeadow'] as const satisfies readonly SiteId[];

/**
 * `start`: not from in here, or not now. `way`: you couldn't walk there today. `news`: you could, but something is going to happen.
 * `lamps`: there are some on the way that you haven't lit. `glow`: between the lamps it is dark, and nobody who is with you shines.
 */
export type Refusal = 'start' | 'way' | 'news' | 'lamps' | 'glow';
/** All of the doors on the way, in order. What is behind the last one is where you are going. */
export type Way = { open: true; doors: readonly Exit[] } | { open: false; why: Refusal };

/** Outside, above the ground, and with nothing half finished. */
const canSetOff = ({ map, board }: Session): boolean => {
  const { indoor, below, whole } = MAPS[map];
  return !indoor && !below && !whole && isUntouched(board);
};

/** The shortest way to every map that you can walk to and have been to. `dark`: also over squares where you can't see your own boots. */
function walkFrom(s: Session, dark: boolean): Map<MapId, readonly Exit[]> {
  const found = new Map<MapId, readonly Exit[]>();
  const fields = new Map<MapId, Field>();
  const fieldAt = (map: MapId): Field => {
    const here = NPC_IDS.map((id) => whereIs(id, s)).filter((npc) => npc?.map === map);
    return fieldOf({ map, flags: s.flags, party: s.party, opened: s.opened, board: freshBoard() }, (cell) => !here.some((npc) => standsOn(npc!, map, cell)));
  };
  const seen = new Set<string>();
  const queue: { map: MapId; cell: Cell; doors: readonly Exit[] }[] = [{ map: s.map, cell: s.cell, doors: [] }];
  for (const { map, cell, doors } of queue) {
    const name = placeId(map, cell);
    if (seen.has(name)) continue;
    seen.add(name);
    if (!found.has(map)) found.set(map, doors);
    const field = fields.get(map) ?? fields.set(map, fieldAt(map)).get(map)!;
    for (const direction of DIRECTIONS) {
      const exit = exitAt(map, neighbour(cell, direction), s.flags);
      if (exit) {
        // Never by way of downstairs, or of anywhere that you haven't been.
        if (s.visited.includes(exit.to) && !MAPS[exit.to].below) queue.push({ map: exit.to, cell: exit.arrive, doors: [...doors, exit] });
        continue;
      }
      const step = stepOf(field, cell, direction);
      if (step.kind === 'walk' && !step.falls && field.ground(step.to) === 'land' && (dark || !isPitchDark(map, step.to, s.lamps))) queue.push({ map, cell: step.to, doors });
    }
  }
  return found;
}

/** Would anything happen on this walk that only happens once? The beginning of a chapter does, wherever it is. */
function hasNews(s: Session, doors: readonly Exit[]): boolean {
  const last = arrivalsAt(doors.at(-1)!.to, s);
  // Whatever people say about a beast, they also say where you are going.
  return last.some(({ farewell, card, then }) => farewell || card || then) || doors.slice(0, -1).some(({ to }) => arrivalsAt(to, s).some((event) => !last.includes(event)));
}

/** Every lamp on the way, on the maps where they matter. */
const unlitOn = (s: Session, maps: readonly MapId[]): boolean =>
  maps.some((map) => (MAPS[map].darkness ?? 0) > 0.8 && lampsOf(map).some((lamp) => !s.lamps.includes(lampId(map, lamp))));

/** For every hub that you have been to, except for the one where you are. */
export function waysBack(s: Session): ReadonlyMap<SiteId, Way> {
  const hubs = HUBS.filter((hub) => hub !== s.map && s.visited.includes(hub));
  const ways = canSetOff(s) ? walkFrom(s, true) : undefined;
  const lit = ways && glowOf(s.party) === 0 ? walkFrom(s, false) : ways;
  return new Map(hubs.map((hub): [SiteId, Way] => {
    const doors = ways?.get(hub);
    const why: Refusal | undefined = !ways ? 'start' : !doors ? 'way' : hasNews(s, doors) ? 'news' : unlitOn(s, [s.map, ...doors.map(({ to }) => to)]) ? 'lamps' : !lit!.has(hub) ? 'glow' : undefined;
    return [hub, why ? { open: false, why } : { open: true, doors: lit!.get(hub)! }];
  }));
}

/** All of the doors as if they were one. If you lose after this, you wake up where you would have if you had gone through each of them. */
export function asOneDoor(doors: readonly Exit[]): Pick<Exit, 'to' | 'arrive' | 'facing' | 'rest'> {
  const { to, arrive, facing } = doors.at(-1)!;
  const rest = doors.findLast((door) => door.rest)?.rest;
  return { to, arrive, facing, ...(rest && { rest }) };
}
