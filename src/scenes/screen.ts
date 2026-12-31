import type Phaser from 'phaser';
import { calm } from '../motion.ts';

export { calm };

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
    // Phaser only does this itself if the two sizes differ. Without it, a window on an ordinary screen kept the picture it had opened with.
    Object.assign(game.canvas.style, { width: `${innerWidth}px`, height: `${innerHeight}px` });
    game.scale.resize(Math.ceil(innerWidth * real), Math.ceil(innerHeight * real));
  };
  addEventListener('resize', fit);
  game.events.once('ready', fit);
}

/** The only way to shake the picture. Whoever has asked for less movement doesn't get any of it, and nobody has to remember that. */
export function shake(scene: Phaser.Scene, duration: number, strength: number): void {
  if (!calm()) scene.cameras.main.shake(duration, strength);
}
/** And the only way to light all of it up at once. */
export function flash(scene: Phaser.Scene, duration: number, ...colour: [red: number, green: number, blue: number]): void {
  if (!calm()) scene.cameras.main.flash(duration, ...colour);
}
