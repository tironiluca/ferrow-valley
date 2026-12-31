import type { Want } from '../core/types.ts';
import { t } from '../text/index.ts';
import { SHADES, shadeOf, told, type Shade } from './shades.ts';
import type { Flag, StoryState } from './story.ts';
import type { Choice, Talk } from './talks.ts';
import type { NpcId } from './whereabouts.ts';

/*
 * When things are said in chapter seven, up here and down there. The words are in src/text/below.
 */

/** Those who still don't know. */
export const waiting = ({ flags }: Pick<StoryState, 'flags'>): Shade[] => SHADES.filter((id) => !flags[told(id)]);
/** How many of the five have had their answer. */
export const shadesTold = (s: Pick<StoryState, 'flags'>): number => SHADES.length - waiting(s).length;

/** The dog wants one from each of us, and one for each of it. From left to right, and nobody minds if you have to guess. */
export const HEADS: readonly Want[] = ['meal', 'rest', 'company'];

function toShade(id: Shade, s: StoryState): Talk {
  const { answers, shades } = t().below;
  if (s.flags[told(id)]) return { lines: answers.waits };
  const { acts, right } = shades[id];
  const reading = (one: Shade): Choice => {
    const { label, detail, wrong } = answers.says[one];
    return one === id ? { label, detail, lines: right, sets: told(id), after: answers.goes } : { label, detail, lines: [wrong], then: 'more' };
  };
  return { lines: acts, choice: { prompt: answers.prompt, options: [...waiting(s).map(reading), { ...answers.keep }] }, onlyOnce: true };
}

function josper({ flags }: StoryState): Talk | undefined {
  const says = t().below.josper;
  if (!flags.letterOpened) return undefined;
  if (!flags.repliesTaken) {
    return { lines: says.hello, choice: { prompt: says.prompt, options: [{ ...says.quest, then: 'more' }, { ...says.take, sets: 'repliesTaken', after: says.after }] }, onlyOnce: true };
  }
  if (!flags.upAgain) return { lines: says.waiting };
  if (flags.yourMove) return { lines: says.later };
  return { lines: says.back, choice: { prompt: says.asks, options: [says.move] }, after: says.rematch, sets: 'yourMove' };
}

function sharon({ flags }: StoryState): Talk {
  const { hello, prompt, down, many, after, again, back, later } = t().below.landing.sharon;
  if (flags.upAgain) return { lines: later };
  if (flags.belowSeen) return { lines: back };
  if (flags.mayBoard) return { lines: again };
  return { lines: hello, choice: { prompt, options: [{ ...many, then: 'more' }, { ...down, sets: 'mayBoard', after }] }, onlyOnce: true };
}

function gatekeeper(s: StoryState): Talk {
  const { counts, missing, all, later } = t().below.gate;
  if (s.flags.threeHeads) return { lines: later };
  const left = waiting(s).length;
  return left > 0 ? { lines: [...counts, missing(left)] } : { lines: all, then: 'heads', onlyOnce: true };
}

/** Undefined for everybody who has nothing new to say, and that is most of the valley. */
export function onTheWayDown(npc: NpcId, s: StoryState): Talk | undefined {
  const { flags } = s;
  const { hill, loom, founder, oxbough, oxboughLater, adela, end } = t().below;
  const shade = shadeOf(npc);
  if (shade) return toShade(shade, s);
  switch (npc) {
    case 'josper': return josper(s);
    case 'sharon': return sharon(s);
    case 'gatekeeper': return gatekeeper(s);
    case 'founder': return flags.wallPutDown ? { lines: founder.later } : flags.toldOx ? { lines: founder.after, sets: 'wallPutDown' } : { lines: founder.hello };
    case 'sid': return { lines: flags.topReached ? hill.sid.later : flags.hillClimbed ? hill.sid.stayed : hill.sid.hello };
    case 'clotilde':
    case 'laura':
    case 'attie': return { lines: flags.loomWoven ? loom[npc].later : loom[npc].hello };
    // You can walk past him, and once the gate is open he is gone. Then there is nothing to pass on.
    case 'adela': return flags.upAgain && flags.wallPutDown && !flags.adelaKnows ? { lines: adela, sets: 'adelaKnows' } : undefined;
    case 'oxbough': return flags.wayDownDone ? { lines: oxboughLater } : flags.yourMove ? { lines: oxbough, card: end, sets: 'wayDownDone' } : undefined;
    default: return undefined;
  }
}

/** What there is to say about it, for everything down there that you can manage to do. */
export function featOf(flag: Flag): Talk | undefined {
  const { hill, loom, lethe, stairs } = t().below;
  switch (flag) {
    case 'hillClimbed':
    case 'topReached': return { lines: hill.done[flag] };
    case 'firstWeave':
    case 'secondWeave':
    case 'loomWoven': return { lines: loom.done[flag] };
    case 'letheCrossed':
    case 'riverCrossed': return { lines: lethe.done[flag] };
    case 'firstFlight': return { lines: stairs.done.firstFlight };
    // The one rule that everybody knows. It is over up here, and that has to be tried out.
    case 'upAgain': return { lines: stairs.done.upAgain, choice: { prompt: stairs.prompt, options: [stairs.look, stairs.wait].map((option) => ({ ...option, sets: 'lookedBack' as const })) }, after: stairs.cat };
    default: return undefined;
  }
}
