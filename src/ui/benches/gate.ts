import { hang, hookId, isLevel, pullOn, unhang, type BeamJob, type Hung } from '../../core/works/beam.ts';
import { calm } from '../../motion.ts';
import { t } from '../../text/index.ts';
import { svg, words } from '../svg.ts';
import type { Bench, Played, Spot, Tool } from '../workbench.ts';

interface Hands { hung: Hung; held?: number }

const [WIDE, TALL, PIVOT, REACH, FIRST] = [12.4, 5.4, 4.6, 1.65, 0.9] as const;
/** Heavier on the left is less than 0. As far as it goes is not very far: the hooks have to stay where you can reach them. */
const tilt = (load: number, pull: number): number => Math.max(-5, Math.min(5, (pull - load) * 0.8));
const hookX = (at: number): number => PIVOT + FIRST + at * REACH - 0.6;

export function gateBench(job: BeamJob, round: number): Bench<Hands> {
  const text = t().works.gate;
  const view: Bench<Hands>['view'] = ({ hung, held }, before) => {
    const picture: SVGElement[] = [];
    const spots: Spot<Hands>[] = [];
    job.wings.forEach(({ load, hooks }, wing) => {
      const top = wing * TALL;
      const [pull, was] = [pullOn(job, hung, wing), pullOn(job, before?.hung ?? hung, wing)];
      const [to, from] = [tilt(load, pull), tilt(load, was)];
      const half = job.wings.length > 1 ? text.half(wing) : text.half(0);
      const beam = svg('g', { transform: `rotate(${to})` }, svg('rect', { class: 'beam', x: -PIVOT + 0.5, y: -0.17, width: WIDE - 0.7, height: 0.34, rx: 0.12 }));
      if (from !== to && !calm()) beam.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], { duration: 420, easing: 'cubic-bezier(.3, 1.5, .6, 1)' });
      // Half a gate, and what is lying on it.
      beam.append(svg('path', { class: 'rope', d: 'M-3 0V.9' }), svg('rect', { class: 'half-gate', x: -4.1, y: 0.9, width: 2.2, height: 2.3, rx: 0.1 }));
      for (const bar of [-3.55, -3, -2.45]) beam.append(svg('path', { class: 'gate-bar', d: `M${bar} .95V3.15` }));
      if (load > SNOWED) beam.append(svg('path', { class: 'snow', d: 'M-4.25 1q.1-.5.7-.45t.6-.1q.5-.2.8.05t.5.1q.4.1.3.4Z' }));
      hooks.forEach(({ at, most }, hook) => {
        const x = hookX(at) - PIVOT;
        const weight = hung[hookId(wing, hook)];
        beam.append(svg('path', { class: most ? 'rope thin' : 'rope', d: `M${x} 0V1` }), words(String(at), x, -0.62, 0.62));
        if (weight === undefined) beam.append(svg('path', { class: 'hook', d: `M${x} 1q-.3.55.05.6t.3-.35` }));
        else {
          const n = job.weights[weight]!;
          const r = 0.42 + n * 0.055;
          beam.append(svg('path', { class: 'weight', d: `M${x - r * 0.7} 1.15H${x + r * 0.7}L${x + r} ${1.2 + 2 * r}H${x - r}Z` }), words(String(n), x, 1.15 + r * 1.05, 0.72));
        }
        spots.push({
          x: hookX(at),
          y: top + 2.7,
          w: REACH - 0.15,
          h: 4,
          label: text.hook(half, at, weight === undefined ? undefined : job.weights[weight]),
          press: (): Played<Hands> => {
            const id = hookId(wing, hook);
            if (held === undefined) return weight === undefined ? { says: text.empty } : { state: { hung: unhang(hung, id) } };
            const next = hang(job, hung, held, id);
            return next ? { state: { hung: next } } : { says: text.thin };
          },
        });
      });
      picture.push(svg('g', { transform: `translate(${PIVOT} ${top + 1.45})` }, svg('path', { class: 'pillar', d: `M-.5 3.6L-.16 0H.16L.5 3.6Z` }), beam, svg('circle', { class: 'pin', r: 0.2 })),
        words(String(load), PIVOT - 3, top + 4.05, 0.85), ...(to === 0 ? [svg('path', { class: 'tick', d: `M${PIVOT - 3.3} ${top + 0.62}l.25.3l.45-.6` })] : []));
    });
    const tools: Tool<Hands>[] = job.weights.map((n, weight) => {
      const on = Object.entries(hung).find(([, other]) => other === weight)?.[0];
      const [wing, hook] = on?.split('.').map(Number) ?? [];
      return {
        label: text.weight(n),
        detail: held === weight ? text.held : on === undefined ? text.lies : text.hangs(text.half(wing!), job.wings[wing!]!.hooks[hook!]!.at),
        on: held === weight,
        press: () => ({ state: { hung, ...(held !== weight && { held: weight }) }, quiet: true }),
      };
    });
    const solved = isLevel(job, hung);
    const status = [...job.wings.map(({ load }, wing) => text.pulls(text.half(wing), load, pullOn(job, hung, wing))), ...(solved ? [text.holds] : [])].join(' ');
    return { picture, spots, tools, status, solved };
  };
  return { title: text.title, how: text.how[round]!, size: [WIDE, TALL * job.wings.length], start: { hung: {} }, view, done: text.done, columns: job.weights.length > 4 ? 3 : 2 };
}
/** A gate on its own doesn't weigh more than this. */
const SNOWED = 25;
