import type { Direction } from './world.ts';

/*
 * Something for a thumb. A thumb is not a key: it is wide, it rolls, and it is never quite where it thinks it is.
 * So a tap is one step, always, and walking on is something you have to mean.
 *
 * From above there is a cross. In the isometric view all four ways are diagonals, and a cross that stands on its corner is a riddle of its own.
 * There it is a stick. It still knows only four ways, because the valley does.
 */
export type Shape = 'cross' | 'stick';

/** A step takes 170. Anybody who is still pressing by now wants more than one. */
export const HOLD_MS = 230;
/** In a room that counts your steps, people press slowly, and with their tongue between their teeth. */
export const CAREFUL_MS = 400;
/** Less than this far from the middle, a thumb isn't pointing anywhere. As a part of the whole thing. A stick has a place in the middle to be at rest. */
const MIDDLE: Record<Shape, number> = { cross: 0.09, stick: 0.13 };
/** How much further it has to lean before it counts as another direction. Without this, every diagonal is a coin toss. */
const STUBBORN = 1.35;
/** This close to straight up on a stick is straight up, although nothing in the valley goes there. About fourteen degrees. */
const STRAIGHT = 0.25;
/** How many taps ahead it remembers. More, and you'd be steering somebody who isn't there any more. Fewer, and a slow phone loses count. */
const AHEAD = 3;

/** `or`: straight up on the screen is between two ways, and this is the other one. */
export interface Aim { way: Direction; or?: Direction }

/** Where a thumb points, that far from the middle. `now`: where it pointed until this moment. */
export function aimAt(across: number, down: number, shape: Shape, now?: Direction): Aim | undefined {
  // You slide across the middle of a cross on your way to the other side. You let a stick go back there because you want to stop.
  if (Math.hypot(across, down) < MIDDLE[shape]) return now && shape === 'cross' ? { way: now } : undefined;
  // For the stick, up is up and to the right, as in the valley.
  const [x, y] = shape === 'stick' ? [across + down, down - across] : [across, down];
  const flat: Direction = x > 0 ? 'right' : 'left';
  const steep: Direction = y > 0 ? 'down' : 'up';
  const isFlat = now === 'left' || now === 'right' ? Math.abs(x) * STUBBORN > Math.abs(y)
    : now ? Math.abs(x) > Math.abs(y) * STUBBORN
    : Math.abs(x) > Math.abs(y);
  const [way, other] = isFlat ? [flat, steep] : [steep, flat];
  const [least, most] = [Math.abs(across), Math.abs(down)].sort((a, b) => a - b) as [number, number];
  return shape === 'stick' && least < most * STRAIGHT ? { way, or: other } : { way };
}

/** `isTap`: one step, on purpose. `wait`: it is still down, but nobody knows yet if that means anything. */
export type Push = (Aim & { isTap: boolean }) | 'wait' | undefined;

export class Pad {
  private held: Aim | undefined;
  private since = 0;
  /** Taps that haven't been walked yet. */
  private owed: Direction[] = [];

  press(aim: Aim, now: number): void {
    this.held = aim;
    this.owed = [...this.owed, aim.way].slice(0, AHEAD);
    this.since = now;
  }
  /** The same thumb, somewhere else. That turns a walk around. It never adds a step to a tap. */
  roll(aim: Aim): void {
    if (this.held) this.held = aim;
  }
  lift(): void {
    this.held = undefined;
  }
  /** Somebody has started talking. Whatever you were about to do was about something else. */
  forget(): void {
    this.owed = [];
  }

  get way(): Direction | undefined {
    return this.held?.way;
  }

  /** Asked by whoever is ready for the next step. */
  next(now: number, hold = HOLD_MS): Push {
    const tap = this.owed.shift();
    if (tap) return { way: tap, isTap: true };
    if (!this.held) return undefined;
    return now - this.since < hold ? 'wait' : { ...this.held, isTap: false };
  }
}
