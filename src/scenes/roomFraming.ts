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
