import { endOf, goesOn, isStuck, isVerse, type Line, type Sung, type VerseJob } from '../../core/works/verse.ts';
import { VERSE_ONE, type Drawing } from '../../data/works.ts';
import { t } from '../../text/index.ts';
import { svg, words } from '../svg.ts';
import type { Bench, Tool } from '../workbench.ts';

const [WIDE, HEIGHTS, STEP] = [24, 5, 0.95] as const;
const ROW = (HEIGHTS - 1) * STEP + 2.6;
/** You count from one, and so does everybody who has ever sung in a choir. */
const rung = (height: number): number => height + 1;

const DRAWN: Record<Drawing, string> = {
  wheel: 'M0-.8A.8.8 0 1 0 .01-.8M0-.8V.8M-.8 0H.8M-.57-.57L.57.57M-.57.57L.57-.57',
  lamp: 'M-.45.7H.45M-.35.7V-.2H.35V.7M-.35-.2L0-.65L.35-.2M0 .45V.1',
  box: 'M-.75-.35H.75V.7H-.75ZM-.3-.05H.3',
  hill: 'M-.9.6Q-.4-.7.05.1Q.3-.4.9.6Z',
  table: 'M-.9-.2H.9M-.75-.2V.7M-.38-.2V.7M0-.2V.7M.38-.2V.7M.75-.2V.7',
  helmet: 'M-.75.35A.75.75 0 0 1 .75.35ZM-.2.35V.75M.2.35V.75M0-.4V-.75',
};
const drawing = (what: Drawing, x: number, y: number, scale = 1) => svg('path', { class: 'drawn', d: DRAWN[what], transform: `translate(${x} ${y}) scale(${scale})` });

/** Tracks, from `x` to the right. The first paw and the last one are the big ones: that is where one line meets the next. */
function tracks(line: Line, x: number, width: number, bottom: number, kind = 'track'): SVGElement[] {
  const at = line.map((height, i): [number, number] => [x + (i / (line.length - 1)) * width, bottom - height * STEP]);
  return [
    svg('path', { class: `${kind}-line`, d: `M${at.map((point) => point.map((n) => n.toFixed(2)).join(' ')).join('L')}` }),
    ...at.map(([px, py], i) => svg('circle', { class: kind, cx: px, cy: py, r: i === 0 || i === at.length - 1 ? 0.3 : 0.18 })),
  ];
}
const rails = (bottom: number) => Array.from({ length: HEIGHTS }, (_, height) => [
  svg('path', { class: 'rail', d: `M1.6 ${bottom - height * STEP}H${WIDE - 0.6}` }), words(String(rung(height)), 0.8, bottom - height * STEP, 0.8),
]).flat();

export function verseBench(job: VerseJob & { drawings?: readonly Drawing[] }, round: number): Bench<Sung> {
  const text = t().works.verse;
  const example = round === 0;
  const row = (lines: readonly Line[], places: number, bottom: number, kind?: string) => {
    const width = (WIDE - 3) / places;
    return lines.flatMap((line, i) => tracks(line, 2 + i * width, width, bottom, kind));
  };
  const view: Bench<Sung>['view'] = (sung) => {
    const [solved, now] = [isVerse(job, sung), endOf(job, sung)];
    const bottom = (example ? ROW : 0) + 1.6 + (HEIGHTS - 1) * STEP;
    const places = job.lines.length + (example ? 0 : 1);
    const width = (WIDE - 3) / places;
    const x = 2 + sung.length * width;
    const picture = [
      ...(example ? [...rails(bottom - ROW), ...row(VERSE_ONE, VERSE_ONE.length, bottom - ROW, 'old-track'), words(text.example, WIDE / 2, 0.62, 0.8)] : []),
      ...rails(bottom),
      ...row(sung.map((line) => job.lines[line]!), places, bottom),
      ...(job.drawings ? sung.map((line, i) => drawing(job.drawings![line]!, 2 + (i + 0.5) * width, bottom - (HEIGHTS - 1) * STEP - 0.85, 0.8)) : []),
      // Where you are. After the end of verse three there is a place that nobody has walked on.
      ...(solved ? [] : [svg('circle', { class: 'here', cx: x, cy: bottom - now * STEP, r: 0.5 })]),
      ...(!example ? [svg('rect', { class: 'swept', x: 2 + job.lines.length * width + 0.5, y: bottom - (HEIGHTS - 1) * STEP - 0.35, width: width - 0.9, height: (HEIGHTS - 1) * STEP + 0.7, rx: 0.3 })] : []),
    ];
    const tools: Tool<Sung>[] = job.lines.map((line, i) => {
      const [from, to] = [line[0]!, line.at(-1)!];
      const what = job.drawings?.[i];
      const small = svg('svg', { viewBox: `-.5 -.6 ${what ? 8.4 : 6} ${(HEIGHTS - 1) * STEP + 1.2}`, 'aria-hidden': 'true' },
        ...Array.from({ length: HEIGHTS }, (_, height) => svg('path', { class: 'rail', d: `M-.3 ${height * STEP}H5.3` })), ...tracks(line, 0, 5, (HEIGHTS - 1) * STEP), ...(what ? [drawing(what, 6.8, ((HEIGHTS - 1) * STEP) / 2, 1.1)] : []));
      return {
        label: what ? text.drawn[what] : text.track(i + 1),
        detail: text.walks(rung(from), rung(to)),
        picture: small,
        off: sung.includes(i),
        press: () => (goesOn(job, sung, i) ? { state: [...sung, i] } : { says: sung.includes(i) ? text.used(i + 1) : text.jumps(rung(from), rung(now)) }),
      };
    });
    const stuck = isStuck(job, sung);
    return { picture, tools, status: solved ? text.whole : `${sung.length === 0 ? text.start(rung(now)) : text.now(rung(now))}${stuck ? ` ${text.stuck}` : ''}`, bad: stuck, solved };
  };
  return { title: text.title, how: text.how[round]!, size: [WIDE, ROW * (example ? 2 : 1)], start: [], view, done: text.done, columns: example ? 2 : 3 };
}
