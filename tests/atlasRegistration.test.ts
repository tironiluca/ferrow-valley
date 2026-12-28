import { describe, expect, it } from 'vitest';
import { alphaBounds, findGutter, sheetCells } from '../scripts/register-atlas.ts';

describe('artist sheet registration', () => {
  it('finds genuinely empty nearby gutters rather than clipping a broad pose', () => {
    const row = Array.from({ length: 60 }, (_, i) => i >= 21 && i <= 27 ? 0 : 1);
    expect(findGutter(row, 20, 12)).toBe(23);
    expect(() => findGutter(Array(60).fill(1), 20, 12)).toThrow('No clear alpha gutter');
  });
  it('recognises nine cells and the actual alpha bounds independently of padding', () => {
    const width = 90, height = 90, alpha = new Uint8Array(width * height);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      for (let y = r * 30 + 6; y < r * 30 + 22; y++) for (let x = c * 30 + 5; x < c * 30 + 25; x++) alpha[y * width + x] = 255;
    }
    const cells = sheetCells(alpha, width, height);
    expect(cells).toHaveLength(9);
    expect(cells[4]).toEqual({ x: 30, y: 30, width: 30, height: 30 });
    expect(alphaBounds(alpha, width, cells[4]!)).toEqual({ x: 35, y: 36, width: 20, height: 16 });
    expect(() => alphaBounds(new Uint8Array(width * height), width, cells[4]!)).toThrow('Empty pose');
  });
});
