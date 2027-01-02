/*
 * The game as a visitor, and the game as a resident. Anybody who opens it can open it again without internet: src/worker.ts keeps the page,
 * and every creature they have met. Whoever puts it on their home screen gets all the creatures at once, because that is somebody who
 * means to play it on a train.
 */

/** Whether somebody has asked their browser to save data. Then they get what they need, and not what they might need. */
export const sparing = (): boolean => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** Opened from a home screen or a dock, and not from a page with an address. The second one is how an iPhone says it. */
const resident = (): boolean => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** Never fails. Without all this, it is the game that it has always been. */
export async function settleIn(): Promise<void> {
  // While you are drawing, yesterday's page is the last thing you want. And the one big file is already where it has to be.
  if (!import.meta.env.PROD || import.meta.env.MODE === 'offline') return;
  try {
    // Some pages that show other pages don't even let them ask whether this exists.
    await navigator.serviceWorker.register('sw.js');
    const { active } = await navigator.serviceWorker.ready;
    const moveIn = () => {
      // A browser that runs out of room throws out the visitors first. The saves are in there as well.
      void navigator.storage?.persist?.().catch(() => undefined);
      if (!sparing()) active?.postMessage('pack');
    };
    if (resident()) moveIn();
    else addEventListener('appinstalled', moveIn, { once: true });
  } catch (error) {
    console.warn('The game will need the internet the next time as well.', error);
  }
}
