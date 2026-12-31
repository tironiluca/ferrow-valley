import { traceLantern, type Mirrors } from '../core/lantern.ts';
import type { Light } from '../core/light.ts';
import { directionTo, same, type Cell } from '../core/world.ts';
import type { Session } from '../state.ts';

export interface Relay {
  id: 'bend' | 'bridge' | 'wood' | 'last';
  source: Cell;
  /** A flush brass beacon on the existing path, not an obstacle or a new ordinary lamp post. */
  beacon: Cell;
  radius: number;
  rows: readonly string[];
}
export const RELAYS: readonly Relay[] = [
  { id: 'bend', source: { x: 14, y: 17 }, beacon: { x: 16, y: 13 }, radius: 3.2,
    rows: ['....', '.#\\O', '....', '>.\\#'] },
  { id: 'bridge', source: { x: 10, y: 11 }, beacon: { x: 5, y: 11 }, radius: 2.8,
    rows: ['..#...', '.#..#.', '.\\..\\.', '...\\.O', './.\\.#', '>...\\#'] },
  { id: 'wood', source: { x: 4, y: 7 }, beacon: { x: 8, y: 6 }, radius: 2.5,
    rows: ['>./#\\.', '.\\..O#', '.\\P...', 'O....#', '/.\\#..', '......'] },
  { id: 'last', source: { x: 11, y: 4 }, beacon: { x: 13, y: 1 }, radius: 2.8,
    rows: ['..\\./.', '\\.P.\\O', '......', '/.O.P/', '..#/.O', '>...\\#'] },
];

const roadLamp = ({ x, y }: Cell): string => `road:${x},${y}`;
export const relayAt = (map: string, cell: Cell): Relay | undefined => map === 'road' ? RELAYS.find(({ source }) => same(source, cell)) : undefined;
export const relayLit = (relay: Relay, lamps: readonly string[]): boolean =>
  lamps.includes(roadLamp(relay.source)) && lamps.includes(roadLamp(relay.beacon));
export const relayCount = (lamps: readonly string[]): number => RELAYS.filter((relay) => relayLit(relay, lamps)).length;
export const relayLights = (lamps: readonly string[]): Light[] =>
  RELAYS.filter((relay) => relayLit(relay, lamps)).map(({ beacon: cell, radius }) => ({ cell, radius }));
export const relayReady = (relay: Relay, lamps: readonly string[]): boolean => lamps.includes(roadLamp(relay.source));

type State = Pick<Session, 'map' | 'cell' | 'lamps' | 'vows'>;
export type RelayResult = 'restored' | 'complete' | 'unavailable';

/** Existing lamps stay separate. A lamp powers its local board, and only a solved board can light its beacon.
 * Completion lives in the same saved list as other lights; an interrupted board may always start anew. */
export function restoreRelay(s: State, id: Relay['id'], mirrors: Mirrors): RelayResult {
  const relay = RELAYS.find((one) => one.id === id);
  if (!relay || s.map !== 'road' || (!same(s.cell, relay.source) && !directionTo(s.cell, relay.source)) ||
      !relayReady(relay, s.lamps) || relayLit(relay, s.lamps) || !traceLantern(relay.rows, mirrors).solved) return 'unavailable';
  s.lamps.push(roadLamp(relay.beacon));
  if (relayCount(s.lamps) === RELAYS.length) {
    s.vows.solemn++;
    return 'complete';
  }
  return 'restored';
}
