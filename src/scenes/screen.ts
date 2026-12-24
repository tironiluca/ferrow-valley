import type Phaser from 'phaser';

/**
 * A phone has two or three real pixels for each one that a web page counts in. The game draws in real ones, or everything would look
 * soft. More than two cost a lot of battery, and nobody sees them.
 */
export const density = (): number => Math.max(1, Math.min(2, devicePixelRatio || 1));

/** The size in the pixels of a web page, which is also what the menus and ui.css count in. */
export function pageSize(scene: Phaser.Scene): { width: number; height: number; density: number } {
  const real = 1 / scene.scale.zoom;
  return { width: scene.scale.width / real, height: scene.scale.height / real, density: real };
}

/** From here on, a scene can use the pixels of a web page and still be drawn with real ones. */
export function usePageSize(scene: Phaser.Scene): void {
  scene.cameras.main.setOrigin(0).setZoom(pageSize(scene).density);
}

/** Fits the canvas to the window, now and whenever the window changes. */
export function fillWindow(game: Phaser.Game): void {
  const fit = () => {
    const real = density();
    game.scale.setZoom(1 / real);
    game.scale.resize(Math.ceil(innerWidth * real), Math.ceil(innerHeight * real));
  };
  addEventListener('resize', fit);
  game.events.once('ready', fit);
}

export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
