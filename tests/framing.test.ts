import { describe, expect, it } from 'vitest';
import { frameRoom } from '../src/scenes/roomFraming.ts';

const room = { width: 160, height: 128 };

describe('room framing', () => {
  it('keeps the existing puzzle zoom ceiling', () => {
    const fit = frameRoom({ viewport: { width: 1360, height: 936 }, room, zoom: 4, covers: { top: 60, bottom: 40, corners: 40 } });
    expect(fit.zoom).toBe(4);
    expect(fit.offset).toBe(-2.5);
  });

  it('brings small houses closer on desktop without cutting off the room', () => {
    const fit = frameRoom({ viewport: { width: 1360, height: 936 }, room, zoom: 4, covers: { top: 70, bottom: 50, corners: 50 }, margin: 14, closer: true });
    expect(fit.zoom).toBe(6);
    expect(room.height * fit.zoom).toBeLessThan(936 - 70 - 50);
    expect(room.width * fit.zoom).toBeLessThan(1360);
  });

  it.each([{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 320, height: 640 }])('fits a house above the touchscreen controls at $width × $height', (viewport) => {
    const covers = { top: 65, bottom: 0, corners: 180 };
    const fit = frameRoom({ viewport, room, zoom: 3, covers, margin: 14, closer: true });
    expect(fit.zoom).toBeGreaterThan(0);
    expect(room.width * fit.zoom).toBeLessThanOrEqual(viewport.width - 28);
    expect(room.height * fit.zoom).toBeLessThanOrEqual(viewport.height - covers.top - covers.corners - 28);
    expect(fit.offset).toBeCloseTo((covers.corners - covers.top) / (2 * fit.zoom));
  });
});
