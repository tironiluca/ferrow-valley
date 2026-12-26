/** A small, foot-anchored change of proportions for somebody standing still on the map. */
export interface Breath {
  stretch: number;
  duration: number;
}

export type ActorKind = 'person' | 'creature' | 'oxbough' | 'legend';

/** Presentation only: nothing about a creature's strength or its place on the board changes. */
export function worldBreath(kind: ActorKind, reducedMotion: boolean, age = 0): Breath | undefined {
  if (reducedMotion) return undefined;
  switch (kind) {
    case 'person': return { stretch: 0.977, duration: 950 };
    case 'oxbough': return { stretch: 0.985, duration: 2800 };
    case 'legend': return { stretch: 0.975, duration: 1900 };
    case 'creature': {
      const stage = Math.max(0, Math.min(2, age));
      return { stretch: 1.035 - stage * 0.006, duration: 750 + stage * 200 };
    }
  }
}
