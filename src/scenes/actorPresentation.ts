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
    case 'person': return { stretch: 0.992, duration: 950 };
    case 'oxbough': return { stretch: 0.994, duration: 2800 };
    case 'legend': return { stretch: 0.991, duration: 1900 };
    case 'creature': {
      const stage = Math.max(0, Math.min(2, age));
      return { stretch: 1.014 - stage * 0.003, duration: 750 + stage * 200 };
    }
  }
}

/** A tile is one step, from the previous contact through a passing pose to the next contact. */
export type Stride = -1 | 0 | 1;
export type TravelKind = 'walk' | 'push' | 'ride' | 'leap' | 'slide';

export function footfall(next: -1 | 1, progress: number): Stride {
  return progress < 0.25 ? (next === 1 ? -1 : 1) : progress < 0.65 ? 0 : next;
}

/** Only an actual gap-crossing wonder lifts the entire actor off the ground. */
export function travelLift(kind: TravelKind, progress: number, reducedMotion: boolean): number {
  if (kind !== 'leap' || reducedMotion || progress <= 0 || progress >= 1) return 0;
  return 15 * Math.sin(Math.PI * progress);
}
