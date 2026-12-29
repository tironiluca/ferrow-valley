import { describe, expect, it } from 'vitest';
import { placeBlink, steadyBlink } from '../scripts/steady-blink.ts';

const SIZE = 120;
const EYES = { x: 60, y: 50, width: 40, height: 14 };
const inside = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

/** A round head with a nose, a cheek and two eyes, drawn somewhere else or a little bigger. With soft edges, like anything painted. */
function head({ dx = 0, dy = 0, scale = 1, closed = false } = {}) {
  const cell = new Uint8ClampedArray(SIZE * SIZE * 4), fine = 4;
  for (let py = 0; py < SIZE; py++) for (let px = 0; px < SIZE; px++) {
    const sum = [0, 0, 0];
    let hits = 0;
    for (let i = 0; i < fine * fine; i++) {
      const sx = px + (i % fine + 0.5) / fine - 0.5, sy = py + (Math.floor(i / fine) + 0.5) / fine - 0.5;
      const x = EYES.x + (sx - EYES.x - dx) / scale, y = EYES.y + (sy - EYES.y - dy) / scale;
      if (!inside(x, y, 60, 60, 44, 48)) continue;
      const eye = inside(x, y, 48, 50, 7, 6) || inside(x, y, 72, 50, 7, 6);
      const colour = eye ? (closed ? [150, 90, 40] : [250, 250, 250]) : inside(x, y, 58, 70, 6, 5) ? [20, 20, 20] : inside(x, y, 85, 66, 7, 7) ? [220, 60, 60] : [200, 130 + y / 2, 60];
      colour.forEach((value, k) => { sum[k]! += value; });
      hits++;
    }
    if (hits) cell.set([...sum.map((value) => value / hits), 255 * hits / fine ** 2], (py * SIZE + px) * 4);
  }
  return cell;
}
const at = (cell: Uint8ClampedArray, x: number, y: number) => [...cell.subarray((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4)];

describe('a blink closes the eyes and nothing else', () => {
  it('finds the eyes to within a pixel on a drawing that is somewhere else and a little bigger or smaller', () => {
    for (const drawn of [{ dx: 7, dy: -5, scale: 1.06 }, { dx: -4, dy: 9, scale: 0.94 }, { dx: 12, dy: 3, scale: 1.1 }]) {
      const { dx, dy, scale, turn } = placeBlink(head(), head({ ...drawn, closed: true }), EYES, SIZE);
      for (const u of [-EYES.width / 2, EYES.width / 2]) for (const v of [-EYES.height / 2, EYES.height / 2]) {
        const x = (u * Math.cos(turn) - v * Math.sin(turn)) * scale + dx, y = (u * Math.sin(turn) + v * Math.cos(turn)) * scale + dy;
        expect(Math.hypot(x - u * drawn.scale - drawn.dx, y - v * drawn.scale - drawn.dy)).toBeLessThan(1);
      }
    }
  });

  it('keeps the outline and everything away from the eyes, pixel for pixel', () => {
    const rest = head(), steady = steadyBlink(rest, head({ dx: 7, dy: -5, scale: 1.06, closed: true }), EYES, SIZE);
    for (let i = 3; i < rest.length; i += 4) if (steady[i] !== rest[i]) throw new Error(`The outline moved at ${i}`);
    for (const [x, y] of [[60, 15], [85, 68], [58, 76], [60, 104]] as const) expect(at(steady, x, y)).toEqual(at(rest, x, y));
    for (const x of [48, 72]) {
      expect(at(rest, x, 50)[2]).toBe(250);
      expect(at(steady, x, 50)[2]).toBeLessThan(80);
    }
  });
});
