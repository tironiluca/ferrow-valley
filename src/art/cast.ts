import type { SpeciesId } from '../core/types.ts';
import type { PersonNpc } from '../data/story.ts';

/** Who can stand on a map, and which way they can look. Mirrored, 'side' does for both sides. */
export type Facing = 'down' | 'up' | 'side';
export type PersonId = 'player' | PersonNpc;
/** Creatures you can see standing on a map. */
export type MapCreature = Extract<SpeciesId, 'thatchling' | 'wickit' | 'weirling' | 'sootkit'>;
