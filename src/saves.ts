import { asText, migrate, newSession, type Session } from './state.ts';

/*
 * The game writes itself down after every step (see state.ts), and there is only one of that. These are the others: three that you fill yourself,
 * and one that fills itself whenever you go somewhere else in time, so that there is always a way back.
 */

export const SLOT_IDS = ['1', '2', '3'] as const;
/** `before`: where you were when you loaded something, pasted something, or started again. */
export type SlotId = (typeof SLOT_IDS)[number] | 'before';
const keyOf = (id: SlotId): string => `ferrow-valley.slot.${id}`;

export interface Saved {
  at: Date;
  session: Session;
}
/** A slot that can't be opened is still not an empty one. Whoever writes over it should know that. */
export type Slot = Saved | 'empty' | 'newer' | 'unreadable';
export const isSaved = (slot: Slot): slot is Saved => typeof slot === 'object';

/** A text that somebody has kept somewhere. It can come from an older version, from a newer one, or from the shopping list. */
export function fromText(text: string): Session | 'newer' | 'unreadable' {
  try {
    return understood(JSON.parse(text));
  } catch {
    return 'unreadable';
  }
}
function understood(saved: unknown): Session | 'newer' | 'unreadable' {
  const { version } = (saved ?? {}) as { version?: unknown };
  if (typeof version !== 'number') return 'unreadable';
  if (version > newSession().version) return 'newer';
  const session = migrate(saved);
  return session && isWhole(session) ? session : 'unreadable';
}
/** Half a text gets cut off when you copy it by hand, and then JSON notices. This is for whatever is left. */
const isWhole = ({ party, flags, map, cell, skills }: Session): boolean =>
  Array.isArray(party) && party.length > 0 && party.every((creature) => typeof creature?.species === 'string' && typeof creature.level === 'number')
  && typeof flags === 'object' && typeof map === 'string' && typeof cell?.x === 'number' && typeof cell.y === 'number' && typeof skills === 'object';

export function slotAt(id: SlotId): Slot {
  try {
    const text = localStorage.getItem(keyOf(id));
    if (text === null) return 'empty';
    const { at, session: saved } = JSON.parse(text) as { at: number; session: unknown };
    const session = understood(saved);
    return typeof session === 'string' ? session : { at: new Date(at), session };
  } catch {
    return 'unreadable';
  }
}

/** False if this browser wouldn't have it. Then somebody has to say so: a save that you only think you have is worse than none. */
export function keep(id: SlotId, session: Session, at = new Date()): boolean {
  try {
    localStorage.setItem(keyOf(id), `{"at":${at.getTime()},"session":${asText(session)}}`);
    return true;
  } catch {
    return false;
  }
}
/** Asked before anybody promises you anything. */
export function canKeep(): boolean {
  try {
    localStorage.setItem('ferrow-valley.test', '1');
    localStorage.removeItem('ferrow-valley.test');
    return true;
  } catch {
    return false;
  }
}
