import type { ItemId } from '../core/types.ts';
import { t } from '../text/index.ts';
import type { BeastId } from './legends.ts';

/*
 * What a legend wants to know before it gets up for you. Winning against one is a matter of level. This is a matter of having been
 * somewhere and looked around: the answers are in the valley, and there is a book about nearly everybody on the shelf in the Guild.
 */

export interface Answer {
  label: string;
  detail?: string;
  lines: readonly string[];
  right?: boolean;
  /** Some answers aren't words. */
  costs?: ItemId;
}
export interface Question {
  prompt: string;
  options: readonly Answer[];
}

/** Which of the answers it is. Nobody has to know this by heart, except for the tests. */
const RIGHT_PLACES: Record<BeastId, readonly number[]> = { 
  fafnirvana: [2, 0, 1, 2, 0], itzamnesia: [1, 2, 0, 2, 0], krakendelabra: [1, 2, 0, 1, 2], cerberest: [2, 0, 1, 2, 1], ragnarook: [1, 2, 0, 2, 1],
};
/** The guest brings something. That was already in the myths, and nobody has ever read that far. */
const PRICES: Partial<Record<BeastId, readonly (ItemId | undefined)[]>> = { krakendelabra: [undefined, undefined, undefined, undefined, 'candle'] };

/** One after the other. A wrong answer costs nothing except the ones before it. */
export function riddleOf(id: BeastId, items: Readonly<Partial<Record<ItemId, number>>> = {}): readonly Question[] {
  return t().legends.beasts[id].questions.map(({ prompt, right, wrong, empty }, i) => {
    const costs = PRICES[id]?.[i];
    const options: Answer[] = [...wrong];
    options.splice(RIGHT_PLACES[id][i]!, 0, costs && !items[costs] ? empty! : { ...right, right: true, ...(costs && { costs }) });
    return { prompt, options };
  });
}
