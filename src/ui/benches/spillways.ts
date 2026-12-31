import { asFound, isDry, limitOf, postsOf, streams, type Boards, type Outlet, type SpillwayJob } from '../../core/works/spillways.ts';
import { t } from '../../text/index.ts';
import { svg, words } from '../svg.ts';
import type { Bench } from '../workbench.ts';

const [WIDE, TALL, TOP, BELOW] = [2.6, 2.3, 1.5, 2.9] as const;
const across = (x: number): number => (x + 0.5) * WIDE;

const person = (x: number, y: number) => svg('g', { class: 'somebody', transform: `translate(${x} ${y})` }, svg('circle', { r: 0.26, cy: -0.85 }), svg('path', { d: 'M-.34.35L-.26-.5H.26L.34.35Z' }));
const hoof = (x: number, y: number) => svg('path', { class: 'hoof', transform: `translate(${x} ${y})`, d: 'M-.1.5C-.9.55-1 .1-.8-.35L-.55-.95-.1-.9ZM.1.5C.9.55 1 .1.8-.35L.55-.95.1-.9Z' });
const waves = (x: number, y: number) => svg('path', { class: 'wave', d: `M${x - 1.05} ${y}q.26-.3.52 0t.52 0 .52 0 .52 0` });

export function spillwayBench(job: SpillwayJob, round: number): Bench<Boards> {
  const text = t().works.spillways;
  const posts = postsOf(job);
  const [columns, rows] = [job.inlets.length, job.rows.length];
  const floor = TOP + rows * TALL;
  const stands: Record<Outlet['kind'], (x: number) => SVGElement[]> = {
    channel: (x) => [svg('path', { class: 'channel', d: `M${x - 1} ${floor + 0.25}V${floor + 1.5}H${x + 1}V${floor + 0.25}` })],
    crew: (x) => [person(x - 0.42, floor + 1.2), person(x + 0.42, floor + 1.2)],
    hooves: (x) => [hoof(x, floor + 1)],
  };
  const view: Bench<Boards>['view'] = (boards) => {
    const levels = streams(job, boards);
    const picture: SVGElement[] = [svg('path', { class: 'dam-wall', d: `M0 0H${columns * WIDE}V${floor}H0Z` })];
    levels.slice(0, -1).forEach((level, y) => level.forEach((water, x) => {
      if (water === 0) return;
      const to = job.rows[y]![x] === 'x' ? x + (boards[`${x},${y}`] ? 1 : -1) : x;
      const top = y === 0 ? 0 : TOP + y * TALL;
      const [from, turn, end] = [across(x), TOP + (y + 0.5) * TALL, TOP + (y + 1) * TALL];
      picture.push(svg('path', { class: 'stream', 'stroke-width': 0.22 + water * 0.13, d: to === x ? `M${from} ${top}V${end}` : `M${from} ${top}V${turn - 0.2}Q${from} ${turn + 0.25} ${(from + across(to)) / 2} ${turn + 0.35}T${across(to)} ${end}` }));
    }));
    levels.slice(0, -1).forEach((level, y) => level.forEach((water, x) => { if (water > 0) picture.push(words(String(water), across(x), y === 0 ? 0.72 : TOP + y * TALL + 0.12, 0.74)); }));
    posts.forEach((post) => {
      const [x, y] = post.split(',').map(Number) as [number, number];
      const lean = boards[post] ? 1 : -1;
      picture.push(svg('g', { transform: `translate(${across(x)} ${TOP + (y + 0.5) * TALL}) scale(${lean} 1)` },
        svg('path', { class: 'board', d: 'M-.72-.5L.62.42' }), svg('path', { class: 'board-end', d: 'M.98.67L.36.6L.72.1Z' }), svg('circle', { class: 'pin', r: 0.17 })));
    });
    const arrives = levels.at(-1)!;
    job.outlets.forEach((outlet, i) => {
      const [x, water, most] = [across(i), arrives[i]!, limitOf(outlet)];
      picture.push(...stands[outlet.kind](x), ...(water > 0 && outlet.kind !== 'channel' ? [waves(x, floor + 1.35), waves(x, floor + 1.05)] : []));
      if (outlet.kind === 'channel') picture.push(...(water > 0 ? [svg('rect', { class: water > most ? 'flood' : 'pool', x: x - 0.94, y: floor + 1.44 - Math.min(1.5, (water / most) * 0.95), width: 1.88, height: Math.min(1.5, (water / most) * 0.95) })] : []), words(`${water}/${most}`, x, floor + 2.2, 0.84));
      else picture.push(words(water === 0 ? '✓' : `+${water}`, x, floor + 2.2, 0.84));
    });
    const spots = posts.map((post, i) => {
      const [x, y] = post.split(',').map(Number) as [number, number];
      return { x: across(x), y: TOP + (y + 0.5) * TALL, w: WIDE - 0.3, h: TALL - 0.4, label: text.post(i + 1, boards[post]!), press: () => ({ state: { ...boards, [post]: !boards[post] } }) };
    });
    const says = job.outlets.map((outlet, i) => (outlet.kind === 'channel' ? text.channel(arrives[i]!, outlet.most) : text[outlet.kind](arrives[i]!)));
    return { picture, spots, status: `${text.below} ${says.join('; ')}.`, solved: isDry(job, boards) };
  };
  return { title: text.title, how: text.how[round]!, size: [columns * WIDE, floor + BELOW], start: asFound(job), view, done: text.done };
}
