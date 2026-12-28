import { describe, expect, it } from 'vitest';
import { validateAtlasAlpha } from '../scripts/check-atlases.ts';
import { ILLUSTRATED_SIZE, ILLUSTRATED_FOOT, ILLUSTRATED_FRAMES, frameCell } from '../src/art/illustrationFrames.ts';

const span = ILLUSTRATED_SIZE * 3;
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
  it('rejects clipping and an off-baseline pose', () => {
    const alpha = fixture();
    alpha[200 * span] = 255;
    expect(() => validateAtlasAlpha(alpha)).toThrow('clipped');
    const off = fixture();
    off[ILLUSTRATED_FOOT * span + 150] = 255;
    expect(() => validateAtlasAlpha(off)).toThrow('ground/waterline');
  });
});
