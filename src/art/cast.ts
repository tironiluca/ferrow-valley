import type { PersonNpc } from '../data/story.ts';

/** Who can stand on a map, and which way they can look. Mirrored, 'side' does for both sides. */
export type Facing = 'down' | 'up' | 'side';
export type PersonId = 'player' | PersonNpc;
