import type { Preparation } from '../core/night.ts';
import { laurels, type StoryState } from './story.ts';

/*
 * What is up there with you when the sun goes down. None of it has to be, and the wall holds without it. But whoever stopped for somebody on the
 * way will find out that they have come.
 */

/** Page by page: whoever has had a visitor knows by now which way up theirs goes. */
export const readyFor = (s: Pick<StoryState, 'flags'>): Preparation => ({
  mended: laurels(s),
  lit: s.flags.lampsThanked,
  nailed: s.flags.boatOut,
  dry: s.flags.hoovesDry,
});
