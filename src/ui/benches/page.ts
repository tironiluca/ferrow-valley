import { breaks, isWhole, sidesOf, turnPiece, type PageJob, type Turns } from '../../core/works/page.ts';
import { calm } from '../../motion.ts';
import { t } from '../../text/index.ts';
import { svg } from '../svg.ts';
import type { Bench } from '../workbench.ts';

const SIZE = 3;
/** One line goes down the middle. Two of them keep their distance. */
const LANES = [[], [0], [-0.36, 0.36]] as const;

/** A piece of paper, with whatever crosses its edges. All of it meets in the middle. */
function scrap(sides: readonly number[]): SVGElement[] {
  const half = SIZE / 2;
  return [
    svg('path', { class: 'paper', d: `M${-half + 0.06} ${-half + 0.12}l.9-.05.8.08 1.18-.07.05 1.1-.08.9.06.86-1 .05-.9-.07-1 .06-.05-1.05.07-.9Z` }),
    ...sides.flatMap((lines, side) => LANES[lines]!.map((off) => svg('path', { class: 'ink', d: `M${off} ${-half + 0.1}V${off === 0 ? 0 : -0.1}`, transform: `rotate(${side * 90})` }))),
    svg('circle', { class: 'blot', r: sides.includes(2) ? 0.5 : 0.24 }),
  ];
}

export function pageBench(job: PageJob, round: number): Bench<Turns> {
  const text = t().works.page;
  const { width, pieces } = job;
  const middle = (i: number): readonly [number, number] => [((i % width) + 0.5) * SIZE, (Math.floor(i / width) + 0.5) * SIZE];
  const view: Bench<Turns>['view'] = (turns, before) => {
    const loose = breaks(job, turns);
    const picture = pieces.map((sides, i) => {
      const [x, y] = middle(i);
      const by = (turns[i]! % 4) * 90;
      const piece = svg('g', { transform: `rotate(${by})` }, ...scrap(sides));
      if (before && before[i] !== turns[i] && !calm()) piece.animate([{ transform: `rotate(${by - 90}deg)` }, { transform: `rotate(${by}deg)` }], { duration: 160, easing: 'ease-out' });
      return svg('g', { transform: `translate(${x} ${y})` }, piece);
    });
    const spots = pieces.map((_, i) => {
      const [x, y] = middle(i);
      return { x, y, w: SIZE - 0.1, h: SIZE - 0.1, label: text.piece(i + 1, sidesOf(job, turns, i)), press: () => ({ state: turnPiece(turns, i) }) };
    });
    const solved = isWhole(job, turns);
    // Every place where two pieces meet has been counted from both sides.
    const places = new Set(loose.map(([i, side]) => {
      const [x, y] = middle(i);
      return `${x + [0, SIZE / 2, 0, -SIZE / 2][side]!},${y + [-SIZE / 2, 0, SIZE / 2, 0][side]!}`;
    }));
    return { picture, spots, status: solved ? text.whole : text.breaks(places.size), solved };
  };
  return { title: text.title, how: text.how[round]!, size: [width * SIZE, (pieces.length / width) * SIZE], start: job.found, view, done: text.done };
}
