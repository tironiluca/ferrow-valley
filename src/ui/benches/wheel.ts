import { BENCH, isTight, notchAt, PADDLES, placeOf, stoneAt, turn, wheelStart, type WheelJob, type WheelMove, type WheelState } from '../../core/works/wheel.ts';
import type { SpeciesId } from '../../core/types.ts';
import { calm } from '../../motion.ts';
import { t } from '../../text/index.ts';
import { hourOf } from '../hours.ts';
import { svg, words } from '../svg.ts';
import type { Bench, Tool } from '../workbench.ts';

const [MIDDLE, RIM, HUB] = [6, 3.5, 1.45] as const;
const SIDE = 2 * MIDDLE;
const degrees = (place: number, all = PADDLES): number => 180 + (place * 360) / all;
const point = (place: number, r: number): [number, number] => {
  const angle = (degrees(place) * Math.PI) / 180;
  return [MIDDLE + r * Math.cos(angle), MIDDLE + r * Math.sin(angle)];
};
/** Everything that turns turns in here, and it takes its time, unless you would rather it didn't. */
function turning(from: number, to: number, ...children: SVGElement[]): SVGGElement {
  const group = svg('g', { transform: `rotate(${to})` }, ...children);
  if (from !== to && !calm()) group.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], { duration: 160 + 90 * Math.abs(to - from) / 30, easing: 'ease-in-out' });
  return group;
}
const pointer = (r: number, kind: string) => svg('path', { class: kind, d: `M${-r} 0L${-r + 0.62} -0.36L${-r + 0.62} 0.36Z` });

export function wheelBench(job: WheelJob, round: number, helper: SpeciesId): Bench<WheelState> {
  const text = t().works.wheel;
  const view: Bench<WheelState>['view'] = (state, before = state) => {
    const loose = job.loose.filter((paddle) => !state.mended.includes(paddle));
    const [from, to] = [before.turned, state.turned].map((turned) => (turned * 360) / PADDLES) as [number, number];
    const paddles = Array.from({ length: PADDLES }, (_, paddle) => {
      const [isLoose, mended] = [loose.includes(paddle), state.mended.includes(paddle)];
      // The loose ones hang at an angle. You would see that without the chalk.
      const body = svg('g', { transform: isLoose ? `rotate(16 ${-RIM} 0)` : '' }, svg('rect', { class: `paddle${isLoose ? ' loose' : mended ? ' mended' : ''}`, x: -RIM - 0.55, y: -0.3, width: 1.5, height: 0.6, rx: 0.08 }));
      if (isLoose) body.append(svg('path', { class: 'chalk', d: `M${-RIM - 0.05} -0.2L${-RIM + 0.45} 0.2M${-RIM - 0.05} 0.2L${-RIM + 0.45} -0.2` }));
      return svg('g', { transform: `rotate(${(paddle * 360) / PADDLES})` }, svg('path', { class: 'spoke', d: `M${-HUB} 0H${-RIM + 0.6}` }), body);
    });
    const wheel = turning(from, to, svg('circle', { class: 'rim', r: RIM - 0.62 }), ...paddles, ...(job.axle ? [svg('g', { transform: `rotate(${(job.axle.wheel * 360) / PADDLES})` }, pointer(RIM - 0.85, 'arrow-wheel'))] : []));
    const inside = svg('circle', { class: 'hub', r: HUB });
    const { axle } = job;
    const stone = axle && turning(...([before.turned, state.turned].map((turned) => ((axle.stone + turned) * 360) / axle.notches) as [number, number]),
      svg('circle', { class: 'stone', r: HUB - 0.12 }), ...Array.from({ length: axle.notches }, (_, i) => svg('path', { class: 'stone-mark', d: `M${-HUB + 0.12} 0H${-HUB + 0.4}`, transform: `rotate(${(i * 360) / axle.notches})` })), pointer(HUB - 0.2, 'arrow-stone'));
    const hours = Array.from({ length: PADDLES }, (_, place) => words(String(hourOf(place)), ...point(place, RIM + 1.45), place === BENCH ? 0.95 : 0.7, `bench-label hour${place === BENCH ? ' hammer' : ''}`));
    const picture = [
      svg('path', { class: 'river', d: `M0 ${SIDE - 2.6}q1 -.5 2 0t2 0 2 0 2 0 2 0 2 0V${SIDE}H0Z` }),
      svg('g', { transform: `translate(${MIDDLE} ${MIDDLE})` }, wheel, inside, ...(stone ? [stone] : [])),
      // The hammer, on the left, ready when you are.
      svg('path', { class: 'hammer-handle', d: 'M.15 7.35L1.2 6.95' }), svg('rect', { class: 'hammer-head', x: 1, y: 6.45, width: 0.5, height: 1, rx: 0.1, transform: 'rotate(-20 1.25 6.95)' }),
      ...hours,
    ];
    const moves: { move: WheelMove; label: string; detail: string; span: number }[] = [
      ...job.gates.map((by, gate) => ({ move: { kind: 'gate', gate } as const, label: text.gate(gate + 1), detail: text.turns(Math.abs(by), by > 0), span: 6 / job.gates.length })),
      ...([1, -1] as const).map((way) => ({ move: { kind: 'lean', way } as const, label: text.lean(helper), detail: text.turns(1, way > 0), span: 3 })),
    ];
    const tools: Tool<WheelState>[] = moves.map(({ move, label, detail, span }) => {
      const next = turn(job, state, move);
      const spent = move.kind === 'lean' && state.leaned;
      return { label, detail, span, off: spent, press: () => (next ? { state: next } : { says: spent ? text.breath(helper) : text.river }) };
    });
    const solved = isTight(job, state);
    const clock = loose.map((paddle) => hourOf(placeOf(paddle, state.turned))).sort((a, b) => a - b);
    const toGo = axle ? (axle.notches - stoneAt(job, state.turned)!) % axle.notches : 0;
    const status = [loose.length > 0 ? text.loose(clock) : text.noneLoose, ...(axle ? [text.axle(hourOf(notchAt(job, state.turned)!), toGo)] : []), ...(solved ? [text.fits] : [])].join(' ');
    return { picture, tools, status, solved };
  };
  // Two rows, whatever is on the bench: the gates, and then whoever is leaning on it.
  return { title: text.title, how: text.how[round]!, size: [SIDE, SIDE], start: wheelStart, view, done: text.done, columns: 6 };
}
