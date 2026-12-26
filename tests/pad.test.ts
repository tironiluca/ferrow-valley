import { afterEach, describe, expect, it } from 'vitest';
import { aimAt, CAREFUL_MS, HOLD_MS, Pad } from '../src/core/pad.ts';
import { PROJECTIONS } from '../src/core/projection.ts';
import { DELTA, DIRECTIONS } from '../src/core/world.ts';
import { LANGUAGES, setLanguage, t, type Language } from '../src/text/index.ts';

/** Some rooms count your steps. So a thumb has to be able to take exactly one. */

afterEach(() => setLanguage('en'));
const STEP_MS = 170;

/** Holds the thumb down for that long, and walks the way the scene does: it asks whenever the last step is done. */
function walk(pad: Pad, held: number, { from = 0, step = STEP_MS } = {}): string[] {
  const taken: string[] = [];
  let free = from;
  for (let now = from; now < from + held + 1000; now += 16) {
    if (now >= from + held) pad.lift();
    if (now < free) continue;
    const push = pad.next(now);
    if (!push || push === 'wait') continue;
    taken.push(push.way);
    free = now + step;
  }
  return taken;
}

describe('one tap', () => {
  it('is one step, however long a thumb takes to say so', () => {
    for (const held of [1, 10, 60, 120, 180, 220]) {
      const pad = new Pad();
      pad.press({ way: 'left' }, 0);
      expect(walk(pad, held), `${held} ms`).toEqual(['left']);
    }
  });

  it('may take its time in a room that counts', () => {
    const pad = new Pad();
    pad.press({ way: 'left' }, 0);
    expect(pad.next(0, CAREFUL_MS)).toEqual({ way: 'left', isTap: true });
    expect(pad.next(HOLD_MS + 100, CAREFUL_MS)).toBe('wait');
    expect(pad.next(CAREFUL_MS, CAREFUL_MS)).toEqual({ way: 'left', isTap: false });
  });

  it('is still one step if it is over before anybody looked', () => {
    const pad = new Pad();
    pad.press({ way: 'up' }, 0);
    pad.lift();
    expect(pad.next(500)).toEqual({ way: 'up', isTap: true });
    expect(pad.next(516)).toBeUndefined();
  });

  it('counts while the last step isn’t done yet, on a slow phone too, but there is an end to it', () => {
    const pad = new Pad();
    for (const way of ['up', 'up', 'right', 'down', 'down'] as const) {
      pad.press({ way }, 0);
      pad.lift();
    }
    expect(walk(pad, 0)).toEqual(['up', 'up', 'right']);
  });

  it('doesn’t turn into another one because the thumb rolled', () => {
    const pad = new Pad();
    pad.press({ way: 'left' }, 0);
    pad.roll({ way: 'down' });
    expect(walk(pad, 100)).toEqual(['left']);
  });

  it('is forgotten when somebody starts talking', () => {
    const pad = new Pad();
    pad.press({ way: 'left' }, 0);
    pad.lift();
    pad.forget();
    expect(pad.next(16)).toBeUndefined();
  });
});

describe('holding on', () => {
  it('walks, and hardly stops to think about it', () => {
    expect(HOLD_MS - STEP_MS).toBeLessThan(80);
    const pad = new Pad();
    pad.press({ way: 'right' }, 0);
    expect(walk(pad, 1000).length).toBeGreaterThanOrEqual(5);
  });

  it('is not a tap: a boulder may want to know', () => {
    const pad = new Pad();
    pad.press({ way: 'right' }, 0);
    expect(pad.next(0)).toEqual({ way: 'right', isTap: true });
    expect(pad.next(STEP_MS)).toBe('wait');
    expect(pad.next(HOLD_MS)).toEqual({ way: 'right', isTap: false });
  });

  it('goes wherever the thumb goes', () => {
    const pad = new Pad();
    pad.press({ way: 'right' }, 0);
    pad.next(0);
    pad.roll({ way: 'down' });
    expect(pad.next(HOLD_MS)).toEqual({ way: 'down', isTap: false });
  });
});

describe('where a thumb points', () => {
  it('is where the Hero goes, in both views', () => {
    for (const [view, shape] of [['topdown', 'cross'], ['iso', 'stick']] as const) {
      for (const way of DIRECTIONS) {
        const { x, y } = PROJECTIONS[view].toScreen(DELTA[way]);
        // Flat ground looks half as high from the corner. Both the arrow and the ground itself have to work.
        for (const [across, down] of [[Math.sign(x), Math.sign(y)], [x / 16, y / 16]] as const) {
          expect(aimAt(across * 0.3, down * 0.3, shape), `${view} ${way}`).toEqual({ way });
        }
      }
    }
  });

  it('is nowhere in the middle. A cross you slide across, a stick you let go', () => {
    expect(aimAt(0.02, -0.03, 'cross')).toBeUndefined();
    expect(aimAt(0.02, -0.03, 'cross', 'left')).toEqual({ way: 'left' });
    expect(aimAt(0.02, -0.03, 'stick', 'left')).toBeUndefined();
  });

  it('doesn’t change its mind on a diagonal', () => {
    expect(aimAt(0.3, 0.33, 'cross', 'right')?.way).toBe('right');
    expect(aimAt(0.33, 0.3, 'cross', 'down')?.way).toBe('down');
    expect(aimAt(0.1, 0.33, 'cross', 'right')?.way).toBe('down');
    expect(aimAt(-0.3, 0.02, 'cross', 'right')?.way).toBe('left');
    // On a stick, that is straight up and straight to the side.
    expect(aimAt(-0.03, -0.3, 'stick', 'up')?.way).toBe('up');
    expect(aimAt(0.03, -0.3, 'stick', 'left')?.way).toBe('left');
  });

  it('straight up on a stick is between two ways, and their steps add up to it', () => {
    for (const [across, down] of [[0, -0.3], [0, 0.3], [0.3, 0], [-0.3, 0], [0.04, -0.3]] as const) {
      const { way, or } = aimAt(across, down, 'stick')!;
      const [a, b] = [PROJECTIONS.iso.toScreen(DELTA[way]), PROJECTIONS.iso.toScreen(DELTA[or!])];
      expect(Math.sign(a.x + b.x)).toBe(Math.abs(across) < 0.1 ? 0 : Math.sign(across));
      expect(Math.sign(a.y + b.y)).toBe(Math.sign(down));
    }
    expect(aimAt(0, -0.3, 'cross')).toEqual({ way: 'up' });
  });

  it('only a hold can go straight. A tap is a step, and there is no half of one', () => {
    const pad = new Pad();
    const aim = aimAt(0, -0.3, 'stick')!;
    pad.press(aim, 0);
    expect(pad.next(0)).toEqual({ way: aim.way, isTap: true });
    expect(pad.next(HOLD_MS)).toEqual({ ...aim, isTap: false });
  });
});

it('nobody is told about keys they don’t have', () => {
  for (const language of Object.keys(LANGUAGES) as Language[]) {
    setLanguage(language);
    const { keys, pad } = t().story.controls;
    expect(keys).toMatch(/WASD/);
    expect(pad).not.toMatch(/WASD|Space|Spazio/);
    expect(pad).toMatch(/\bA\b/);
  }
});
