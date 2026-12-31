import { describe, expect, it } from 'vitest';
import { coveredRows, frameRoom, outdoorFrame, projectedRoom, worldZoom } from '../src/scenes/roomFraming.ts';
import { PROJECTIONS, stepped } from '../src/core/projection.ts';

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

describe('overworld camera geometry', () => {
  it('projects every corner and leaves room above the ground', () => {
    expect(projectedRoom(10, 8, PROJECTIONS.topdown)).toEqual({ left: -8, top: -24, width: 160, height: 144 });
    expect(projectedRoom(10, 8, PROJECTIONS.iso)).toEqual({ left: -128, top: -24, width: 288, height: 160 });
    expect(projectedRoom(10, 8, stepped(Array(8).fill(true))).height).toBe(288);
  });
  it('lets the map fill a wide viewport and preserves the HUD margins', () => {
    const frame = outdoorFrame(10, 8, 320, 320, [2, 4]);
    expect(frame.width).toBe(320);
    expect(frame.height).toBe(320);
    expect(frame.left + frame.width / 2).toBe(72);
    expect(frame.above).toBeGreaterThan(0);
    expect(frame.below).toBeGreaterThan(frame.above);
    expect(frame.beside).toBeGreaterThan(0);
    expect(outdoorFrame(10, 8, 100, 100, [0, 0])).toMatchObject({ beside: 0, above: 0, below: 0 });
  });
  it('uses the same art-pixel zoom and scales HUD coverage by screen density', () => {
    expect(worldZoom(390, 844, 1, 4)).toBe(4);
    expect(worldZoom(1440, 900, 2, 4)).toBe(8);
    expect(coveredRows(65, 180, 4, 1)).toEqual([2, 3]);
    expect(coveredRows(65, 180, 8, 2)).toEqual([2, 3]);
  });
});
