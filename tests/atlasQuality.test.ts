import { describe, expect, it } from 'vitest';
import { blinkOverlap, validateAtlasAlpha } from '../scripts/check-atlases.ts';
import { ILLUSTRATED_SIZE, ILLUSTRATED_FOOT, ILLUSTRATED_FRAMES, frameCell } from '../src/art/illustrationFrames.ts';

const span = ILLUSTRATED_SIZE * 3;
/** The same sheet with every pixel twice as wide and twice as high. */
const doubled = (alpha: Uint8Array) => Uint8Array.from({ length: 4 * alpha.length }, (_, i) => alpha[Math.floor(i / (4 * span)) * span + Math.floor((i % (2 * span)) / 2)]!);
function fixture() {
  const alpha = new Uint8Array(span * span);
  for (const pose of ILLUSTRATED_FRAMES) {
    const { x, y } = frameCell(pose);
    for (let row = y + ILLUSTRATED_FOOT - 50; row < y + ILLUSTRATED_FOOT; row++) {
      alpha.fill(255, row * span + x + 120, row * span + x + 180);
    }
  }
  return alpha;
}
describe('encoded atlas quality gate', () => {
  it('checks all nine frames on the same baseline', () => {
    const quality = validateAtlasAlpha(fixture());
    expect(quality.map(cell => cell.pose)).toEqual(ILLUSTRATED_FRAMES);
    expect(quality.every(cell => cell.bounds.y + cell.bounds.height === ILLUSTRATED_FOOT && cell.opaque === 3000)).toBe(true);
  });
  it('rejects diffuse translucent backgrounds while allowing a soft edge', () => {
    const clean = fixture();
    clean[(ILLUSTRATED_FOOT - 51) * span + 150] = 100;
    expect(() => validateAtlasAlpha(clean)).not.toThrow();
    const haze = fixture();
    for (let y = 10; y < 200; y++) haze.fill(60, y * span + 10, y * span + 200);
    expect(() => validateAtlasAlpha(haze)).toThrow('translucent background');
  });
  it('rejects clipping and an off-baseline pose', () => {
    const alpha = fixture();
    alpha[200 * span] = 255;
    expect(() => validateAtlasAlpha(alpha)).toThrow('clipped');
    const off = fixture();
    off[ILLUSTRATED_FOOT * span + 150] = 255;
    expect(() => validateAtlasAlpha(off)).toThrow('ground/waterline');
  });
  it('measures the big sheet of a legend with the same ruler', () => {
    const big = doubled(fixture());
    expect(blinkOverlap(big, 2 * ILLUSTRATED_SIZE)).toBe(1);
    expect(validateAtlasAlpha(big, 2 * ILLUSTRATED_SIZE)[0]!.bounds).toEqual({ x: 240, y: 2 * (ILLUSTRATED_FOOT - 50), width: 120, height: 100 });
    expect(() => validateAtlasAlpha(big)).toThrow('Expected 924');
    // Its cell is wider than its picture, so more has to stay empty at the sides.
    expect(() => validateAtlasAlpha(big, 2 * ILLUSTRATED_SIZE, 121)).toThrow('safe cell margins');
  });
  it('rejects a blink that moves the body', () => {
    const alpha = fixture(), { x, y } = frameCell('blink');
    expect(blinkOverlap(alpha)).toBe(1);
    // The same drawing, three pixels to the right.
    for (let row = y + ILLUSTRATED_FOOT - 50; row < y + ILLUSTRATED_FOOT; row++) {
      alpha.fill(0, row * span + x + 120, row * span + x + 123);
      alpha.fill(255, row * span + x + 180, row * span + x + 183);
    }
    expect(blinkOverlap(alpha)).toBeCloseTo(57 / 63, 5);
    expect(() => validateAtlasAlpha(alpha)).toThrow('the body moves with the eyes');
  });
});
