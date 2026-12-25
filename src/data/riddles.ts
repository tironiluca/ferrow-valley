import { t } from '../text/index.ts';
import type { BeastId } from './legends.ts';

/*
 * What a legend wants to know before it gets up for you. Winning against one is a matter of level. This is a matter of having been
 * somewhere and looked around, so the answers are lying about in the valley, and never in the same box as the question.
 */

export interface Answer {
  label: string;
  lines: readonly string[];
  right?: boolean;
}
export interface Question {
  prompt: string;
  options: readonly Answer[];
}

/** Which of the answers it is. Nobody has to know this by heart, except for the tests. */
const RIGHT_PLACES: Partial<Record<BeastId, readonly number[]>> = { itzamnesia: [1, 2, 0] };

/** One after the other. A wrong answer costs nothing except the ones before it. */
export function riddleOf(id: BeastId): readonly Question[] | undefined {
  const places = RIGHT_PLACES[id];
  const { questions } = t().legends.beasts[id];
  if (!places || !questions) return undefined;
  return questions.map(({ prompt, right, wrong }, i) => {
    const options: Answer[] = [...wrong];
    options.splice(places[i]!, 0, { ...right, right: true });
    return { prompt, options };
  });
}
