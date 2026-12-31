import { gaveWay, isClear, isTooLate, minds, shovel, type RoofJob, type RoofState } from '../../core/works/crew.ts';
import { t } from '../../text/index.ts';
import { SPECIES } from '../../data/creatures.ts';
import { svg, words } from '../svg.ts';
import type { Bench, Spot, Tool } from '../workbench.ts';
import { portrait } from './portrait.ts';

interface Standing extends RoofState { you: number }

const [PART, TALL, FLAKE] = [3, 10, 0.62] as const;

export function roofBench(job: RoofJob, round: number): Bench<Standing> {
  const text = t().works.roof;
  const view: Bench<Standing>['view'] = (state) => {
    const { snow, you } = state;
    const [clear, late] = [isClear(state), isTooLate(job, state)];
    const over = clear || late;
    const plans = over ? [] : minds(job, state, you);
    const names = (part: number) => [...(part === you && !over ? [text.you] : []), ...job.crew.filter((_, i) => plans[i] === part).map(({ species }) => SPECIES[species].name)];
    const falls = over ? undefined : job.falls[state.round];
    const width = snow.length * PART;
    const picture: SVGElement[] = [svg('path', { class: 'roof', d: `M0 ${TALL - 1.4}H${width}V${TALL}H0Z` })];
    snow.forEach((deep, part) => {
      const [left, base] = [part * PART, TALL - 1.4];
      picture.push(svg('path', { class: 'roof-edge', d: `M${left} ${base}V${TALL}` }));
      for (let i = 0; i < deep; i++) picture.push(svg('rect', { class: 'snow', x: left + 0.18, y: base - (i + 1) * FLAKE + 0.05, width: PART - 0.36, height: FLAKE - 0.07, rx: 0.22 }));
      picture.push(words(String(deep), left + PART / 2, TALL - 0.7, 0.95));
      if (over) return;
      const there = [...(part === you ? [undefined] : []), ...job.crew.filter((_, i) => plans[i] === part).map(({ species }) => species)];
      const y = base - deep * FLAKE;
      there.forEach((who, i) => {
        const x = left + PART * (there.length > 1 ? [0.27, 0.74][i]! : 0.5);
        picture.push(who ? portrait(who, x, y + 0.1, 1.95) : svg('g', { transform: `translate(${x} ${y})` }, svg('path', { class: 'shovel', d: 'M0-2V-.7M-.35-2H.35' }), svg('path', { class: 'blade', d: 'M-.42-.75H.42V-.25Q0 .2-.42-.25Z' })));
      });
      if (falls === part) picture.push(svg('path', { class: 'flake', d: 'M0-.42V.42M-.36-.21L.36.21M-.36.21L.36-.21', transform: `translate(${left + PART / 2 - 0.55} .75)` }), words('+1', left + PART / 2 + 0.4, 0.75, 0.8));
    });
    // Whoever can't find room stands next to it, and that is written below as well.
    const waiting = job.crew.filter((_, i) => !over && plans[i] === undefined).map(({ species }) => species);
    const spots: Spot<Standing>[] = snow.map((deep, part) => ({
      x: (part + 0.5) * PART, y: TALL / 2, w: PART - 0.1, h: TALL - 0.1,
      label: text.part(part + 1, deep, names(part).length > 0 ? text.who(names(part)) : text.nobody),
      on: part === you && !over,
      off: over,
      press: () => (over ? { says: late ? why() : text.clear } : { state: { ...state, you: part }, quiet: true }),
    }));
    const cracked = snow.findIndex((deep) => deep > job.holds);
    const why = () => (gaveWay(job, state) ? text.cracks(cracked + 1) : text.dark);
    const tools: Tool<Standing>[] = [{
      label: text.shovel, detail: text.shovelDetail, off: over,
      press: () => (over ? { says: late ? why() : text.clear } : { state: { ...shovel(job, state, you), you } }),
    }];
    const status = clear ? text.clear : late ? why() : [text.round(state.round + 1, job.falls.length), falls === undefined ? text.stops : text.falls(falls + 1), text.holds(job.holds), ...waiting.map(text.waits)].join(' ');
    return { picture, spots, tools, status, bad: late, solved: clear };
  };
  return { title: text.title, how: text.how[round]!, size: [job.snow.length * PART, TALL], start: { snow: job.snow, round: 0, you: Math.floor(job.snow.length / 2) }, view, done: text.done, columns: 1 };
}
