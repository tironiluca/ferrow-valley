import { coveredBy, gapsOf, isShut, lay, stoneAt, turned, type CrackJob, type Shape, type Wall } from '../../core/works/crack.ts';
import type { Cell } from '../../core/world.ts';
import { t } from '../../text/index.ts';
import { svg, words } from '../svg.ts';
import type { Bench, Played, Spot, Tool } from '../workbench.ts';

interface Hands { wall: Wall; held?: number; /** How often each stone has been turned. */ turns: readonly number[] }

/** One stone. It has edges only where it ends, so you can see that it is one. */
function stoneOf(cells: Shape, kind = 'rock'): SVGElement[] {
  const has = ({ x, y }: Cell) => cells.some((cell) => cell.x === x && cell.y === y);
  const edges = cells.flatMap(({ x, y }) => [
    ...(has({ x, y: y - 1 }) ? [] : [`M${x} ${y}h1`]), ...(has({ x, y: y + 1 }) ? [] : [`M${x} ${y + 1}h1`]),
    ...(has({ x: x - 1, y }) ? [] : [`M${x} ${y}v1`]), ...(has({ x: x + 1, y }) ? [] : [`M${x + 1} ${y}v1`]),
  ]);
  return [svg('path', { class: kind, d: cells.map(({ x, y }) => `M${x - 0.01} ${y - 0.01}h1.02v1.02h-1.02Z`).join('') }), svg('path', { class: `${kind}-edge`, d: edges.join('') })];
}

export function crackBench(job: CrackJob, round: number): Bench<Hands> {
  const text = t().works.crack;
  const [wide, high] = [job.rows[0]!.length, job.rows.length];
  const gaps = gapsOf(job);
  const glove = job.rows.flatMap((row, y) => [...row].flatMap((letter, x) => (letter === 'o' ? [{ x, y }] : [])));
  const view: Bench<Hands>['view'] = ({ wall, held, turns }) => {
    const picture: SVGElement[] = [svg('rect', { class: 'dam-wall', width: wide, height: high })];
    for (let y = 0; y < high; y++) picture.push(svg('path', { class: 'mortar', d: `M0 ${y}H${wide}${Array.from({ length: wide }, (_, x) => `M${x + (y % 2 ? 0.5 : 0)} ${y}v1`).join('')}` }));
    picture.push(...stoneOf([...gaps, ...glove], 'gap'));
    for (const { x, y } of gaps) picture.push(svg('rect', { class: 'gap-cell', x: x + 0.08, y: y + 0.08, width: 0.84, height: 0.84, rx: 0.1 }));
    for (const { x, y } of glove) picture.push(svg('path', { class: 'glove', transform: `translate(${x + 0.5} ${y + 0.5})`, d: 'M-.24.4V.05L-.38-.12-.27-.2-.17-.08V-.36H-.05V-.12H0V-.41H.11V-.12H.15V-.34H.27V.4Z' }));
    for (const laid of wall) {
      const cells = coveredBy(job, laid);
      picture.push(...stoneOf(cells), words(String(laid.stone + 1), cells[0]!.x + 0.5, cells[0]!.y + 0.5, 0.5));
    }
    const spots = gaps.map((gap): Spot<Hands> => {
      const there = stoneAt(job, wall, gap);
      return {
        x: gap.x + 0.5, y: gap.y + 0.5, w: 0.96, h: 0.96,
        label: text.gap(gap.y + 1, gap.x + 1, there && there.stone + 1),
        press: (): Played<Hands> => {
          if (held !== undefined) {
            const next = lay(job, wall, held, turns[held]!, gap);
            return next ? { state: { wall: next, turns } } : { says: text.wont };
          }
          return there ? { state: { wall: wall.filter((one) => one !== there), held: there.stone, turns } } : { says: text.empty };
        },
      };
    });
    const tools = job.stones.map((shape, stone): Tool<Hands> => {
      const cells = turned(shape, turns[stone]!);
      const [w, h] = [Math.max(...cells.map(({ x }) => x)) + 1, Math.max(...cells.map(({ y }) => y)) + 1];
      const small = svg('svg', { viewBox: `${(w - 4) / 2} ${(h - 4) / 2} 4 4`, 'aria-hidden': 'true' }, ...stoneOf(cells), svg('circle', { class: 'corner', cx: cells[0]!.x + 0.5, cy: cells[0]!.y + 0.5, r: 0.24 }));
      const used = wall.some((laid) => laid.stone === stone);
      return {
        label: text.stone(stone + 1),
        detail: held === stone ? text.held : used ? text.laid : text.pile,
        picture: small,
        on: held === stone,
        off: used,
        press: () => {
          if (used) return { says: text.inTheWall(stone + 1) };
          return { state: { wall, held: stone, turns: held === stone ? turns.map((by, i) => (i === stone ? (by + 1) % 4 : by)) : turns }, quiet: true };
        },
      };
    });
    const solved = isShut(job, wall);
    const open = gaps.length - wall.flatMap((laid) => coveredBy(job, laid)).length;
    return { picture, spots, tools, status: [text.left(open), ...(glove.length > 0 ? [text.glove] : [])].join(' '), solved };
  };
  return { title: text.title, how: text.how[round]!, size: [wide, high], start: { wall: [], turns: job.stones.map(() => 0) }, view, done: text.done, columns: job.stones.length > 4 ? 3 : 2, terse: true };
}
