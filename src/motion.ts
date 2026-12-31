/*
 * How much moves. Your device usually knows, and then this does what the device says. But not everybody knows where that switch is, and some people
 * only want it for games, so there is one in the menu as well. It belongs to you and not to the saga, so it isn't in the save.
 */

const KEY = 'ferrow-valley.motion';
const QUERY = '(prefers-reduced-motion: reduce)';
let chosen: boolean | undefined;

/** True if only what has to move may move. Nothing in the game needs movement to be understood. */
export const calm = (): boolean => chosen ?? matchMedia(QUERY).matches;

/** For the stylesheet. */
const tell = (): void => void document.documentElement.classList.toggle('calm', calm());

export function loadMotion(): void {
  try {
    const saved = localStorage.getItem(KEY);
    chosen = saved === 'less' ? true : saved === 'all' ? false : undefined;
  } catch {
    // Then the device decides.
  }
  matchMedia(QUERY).addEventListener('change', tell);
  tell();
}

export function saveMotion(less: boolean): void {
  chosen = less;
  tell();
  try {
    localStorage.setItem(KEY, less ? 'less' : 'all');
  } catch {
    // Good until you close the page.
  }
}
