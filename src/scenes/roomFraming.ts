import { TILE, type Projection } from '../core/projection.ts';

/** Camera fitting uses real viewport pixels and world units, without needing Phaser or game state. */
export interface RoomFrame {
  viewport: { width: number; height: number };
  room: { width: number; height: number };
  zoom: number;
  covers: { top: number; bottom: number; corners: number };
  /** A little space around a house, in real pixels. Puzzle rooms retain their existing framing. */
  margin?: number;
  /** A small house can fill more of the screen than an outdoor map. */
  closer?: boolean;
}

/** Fit all of the room; allocate any remaining space to the thumbs before centering. */
export function frameRoom({ viewport, room, zoom, covers, margin = 0, closer = false }: RoomFrame): { zoom: number; offset: number } {
  const { top, bottom, corners } = covers;
  const maxZoom = zoom * (closer ? 1.5 : 1);
  // In houses, leave the bottom controls clear rather than allowing them to obscure an exit.
  const reserved = closer ? Math.max(bottom, corners) : bottom;
  const fit = Math.min(maxZoom, Math.max(1, viewport.width - 2 * margin) / room.width,
    Math.max(1, viewport.height - top - reserved - 2 * margin) / room.height);
  const spare = Math.max(0, viewport.height - top - bottom - room.height * fit);
  const low = bottom + Math.min(spare, Math.max(0, corners - bottom));
  return { zoom: fit, offset: (low - top) / (2 * fit) };
}

/** The familiar outdoor zoom, in whole or half art pixels. */
export function worldZoom(width: number, height: number, density: number, art: number): number {
  const near = Math.min(width / 270, height / 250) / art;
  return Math.max(1, Math.round(near * density * 2) / 2) * art;
}

/** All projections use the same outer tile corners, with an extra tile above for the rocks. */
export function projectedRoom(columns: number, rows: number, projection: Projection): { left: number; top: number; width: number; height: number } {
  const [right, bottom] = [columns - 0.5, rows - 0.5];
  const corners = [[-0.5, -0.5], [right, -0.5], [-0.5, bottom], [right, bottom]].map(([x, y]) => projection.toScreen({ x: x!, y: y! }));
  const [xs, ys] = [corners.map(({ x }) => x), corners.map(({ y }) => y)];
  return { left: Math.min(...xs), top: Math.min(...ys) - TILE, width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) + TILE };
}

/** Extra forest rows let the first and last walkable tiles slide out from under the HUD. */
export function coveredRows(top: number, corners: number, zoom: number, density: number): [number, number] {
  return [top, corners].map((covered) => Math.ceil((covered * density) / zoom / TILE)) as [number, number];
}

/** Camera bounds and the extent of the decorative forest, for a rectangular outdoor map. */
export function outdoorFrame(columns: number, rows: number, displayWidth: number, displayHeight: number, [over, under]: readonly [number, number]) {
  const [width, height] = [Math.max(columns * TILE, displayWidth), Math.max((over + rows + under) * TILE, displayHeight)];
  const [left, top] = [((columns - 1) * TILE - width) / 2, ((rows + under - over - 1) * TILE - height) / 2];
  const past = (gap: number) => (gap > 0 ? Math.ceil(gap / TILE) + 1 : 0);
  return { left, top, width, height, beside: past(-TILE / 2 - left), above: past(-TILE / 2 - top), below: past(top + height - (rows - 0.5) * TILE) };
}
