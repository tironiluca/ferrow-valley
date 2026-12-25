import type { PersonNpc } from '../data/whereabouts.ts';

/** Who can stand on a map, and which way they can look. Mirrored, 'side' does for both sides. */
export type Facing = 'down' | 'up' | 'side';
export type PersonId = 'player' | Exclude<PersonNpc, 'narcissus'>;
/** One of them hasn't got a face of their own. It is wearing yours. */
export const looksLike = (who: PersonNpc): PersonId => (who === 'narcissus' ? 'player' : who);
