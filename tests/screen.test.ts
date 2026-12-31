import type Phaser from 'phaser';
import { afterEach, expect, it, vi } from 'vitest';
import { fillWindow } from '../src/scenes/screen.ts';

afterEach(() => vi.unstubAllGlobals());

it.each([1, 2])('fills the window again after it has changed, with %d real pixels to one', (real) => {
  const listeners: (() => void)[] = [];
  const size = (width: number, height: number): void => {
    vi.stubGlobal('innerWidth', width);
    vi.stubGlobal('innerHeight', height);
  };
  vi.stubGlobal('devicePixelRatio', real);
  vi.stubGlobal('addEventListener', (_: string, listener: () => void) => listeners.push(listener));
  const style = { width: '', height: '' };
  const resize = vi.fn();
  size(860, 600);
  fillWindow({ canvas: { style }, scale: { setZoom: vi.fn(), resize }, events: { once: (_: string, ready: () => void) => ready() } } as unknown as Phaser.Game);
  expect(style).toEqual({ width: '860px', height: '600px' });
  size(1200, 500);
  for (const listener of listeners) listener();
  expect(resize).toHaveBeenLastCalledWith(1200 * real, 500 * real);
  expect(style).toEqual({ width: '1200px', height: '500px' });
});
