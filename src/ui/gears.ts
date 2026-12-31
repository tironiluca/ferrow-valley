import { change, run, spare, type Cog, type Fitted, type Size, type Turn } from '../core/gears.ts';
import { BOARDS, NOTHING_FITTED, type BoardId } from '../data/slipway.ts';
import { t } from '../text/index.ts';
import { el } from './dom.ts';

const SVG = 'http://www.w3.org/2000/svg';
const svg = <K extends keyof SVGElementTagNameMap>(name: K, attributes: Readonly<Record<string, string | number>>): SVGElementTagNameMap[K] => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
};

const TAU = Math.PI * 2;
/** Eight teeth for every hole between the middle and the edge, so that any two of them fit together. */
const teethOf = (size: Size): number => size * 8;
const [DEPTH, TOP, FOOT] = [0.16, 0.17, 0.3] as const;

/** In holes, like everything in the picture. On the smallest board that is still 17 pixels. */
const LETTERS = 0.74;
/** Room for the teeth of a wheel that stands right at the edge. */
const EDGE = 0.4;

/** The outline of a cogwheel around 0, 0. The first tooth points to the right. */
function outline(size: Size): string {
  const teeth = teethOf(size);
  const step = TAU / teeth;
  const at = (r: number, angle: number) => `${(r * Math.cos(angle)).toFixed(3)} ${(r * Math.sin(angle)).toFixed(3)}`;
  const points = Array.from({ length: teeth }, (_, i) => [at(size - DEPTH, (i - FOOT) * step), at(size + DEPTH, (i - TOP) * step), at(size + DEPTH, (i + TOP) * step), at(size - DEPTH, (i + FOOT) * step)]).flat();
  return `M${points.join('L')}Z`;
}

/** Turns every wheel so far that its teeth are where its neighbour has gaps. Whoever isn't touching anybody stays as it is. */
function phases(cogs: readonly Cog[]): number[] {
  const angles: (number | undefined)[] = cogs.map(() => undefined);
  for (let start = 0; start < cogs.length; start++) {
    if (angles[start] !== undefined) continue;
    angles[start] = 0;
    const queue = [start];
    for (let i = queue.shift(); i !== undefined; i = queue.shift()) cogs.forEach((cog, k) => {
      const from = cogs[i]!;
      const [dx, dy] = [cog.x - from.x, cog.y - from.y];
      if (angles[k] !== undefined || dx ** 2 + dy ** 2 !== (cog.size + from.size) ** 2) return;
      const [towards, pitch] = [Math.atan2(dy, dx), TAU / teethOf(from.size)];
      // How far the nearest tooth is from the point where they touch, measured along the edge.
      const past = angles[i]! - towards;
      const slip = (past - Math.round(past / pitch) * pitch) * from.size;
      angles[k] = towards + Math.PI - (slip + (pitch * from.size) / 2) / cog.size;
      queue.push(k);
    });
  }
  return angles.map((angle) => angle ?? 0);
}

/** An arrow that goes most of the way round. You can read it when nothing is moving. */
function arrow(turn: Turn, r: number, kind: string): SVGPathElement {
  const [from, to] = [(-150 / 360) * TAU, (60 / 360) * TAU];
  const at = (radius: number, angle: number) => `${(radius * Math.cos(angle) * turn).toFixed(3)} ${(radius * Math.sin(angle)).toFixed(3)}`;
  const head = 0.34;
  return svg('path', { class: `cog-arrow ${kind}`, d: `M${at(r, from)}A${r} ${r} 0 1 ${turn > 0 ? 1 : 0} ${at(r, to)}M${at(r - head, to - 0.12)}L${at(r, to + 0.22)}L${at(r + head, to - 0.12)}` });
}

/** All the rules are in core/gears.ts. This shows them, and every hole is an ordinary button, so arrows, Tab, Escape and thumbs work as everywhere else. */
export function gearPanel(id: BoardId, done: (solved: boolean) => void): { panel: HTMLElement; focus: HTMLElement } {
  const text = t().boat.cogs;
  const board = BOARDS[id];
  const goals = text.goals[id];
  const way = (turn: Turn) => (turn > 0 ? text.clockwise : text.counter);
  const panel = el('div', 'panel menu gear-panel');
  const choices = el('div', 'choices gear-choices');
  const plate = el('div', 'gear-board');
  const [wide, high] = [board.width + 2 * EDGE, board.height + 2 * EDGE];
  plate.style.aspectRatio = `${wide} / ${high}`;
  plate.setAttribute('role', 'group');
  plate.setAttribute('aria-label', text.title[id]);
  const picture = svg('svg', { viewBox: `${-EDGE} ${-EDGE} ${wide} ${high}`, 'aria-hidden': 'true' });
  plate.append(picture);
  const tray = el('p', 'gear-tray');
  const status = el('p', 'gear-status');
  status.setAttribute('aria-live', 'polite');
  const [undo, reset] = [el('button', '', text.undo), el('button', '', text.reset)];
  const [confirm, close] = [el('button', 'slim gear-confirm', text.confirm), el('button', 'back', text.leaveBoard)];

  let fitted: Fitted = NOTHING_FITTED;
  const history: Fitted[] = [];
  const set = (next: Fitted) => {
    history.push(fitted);
    fitted = next;
    render();
  };
  const holes = board.holes.map(({ x, y }, hole) => {
    const button = el('button', 'gear-hole');
    button.style.left = `${((x + EDGE) / wide) * 100}%`;
    button.style.top = `${((y + EDGE) / high) * 100}%`;
    button.style.width = `${(1.9 / wide) * 100}%`;
    button.addEventListener('click', () => set(change(board, fitted, hole)));
    plate.append(button);
    return button;
  });

  const render = () => {
    const { cogs, turns, jammed, solved } = run(board, fitted);
    const angles = phases(cogs);
    picture.replaceChildren(
      ...board.holes.map(({ x, y }) => svg('circle', { class: 'cog-hole', cx: x, cy: y, r: 0.24 })),
      ...cogs.map((cog, i) => {
        const [turn, goal] = [turns[i]!, board.goals[i - 1]];
        const place = svg('g', { transform: `translate(${cog.x} ${cog.y})` });
        const spin = svg('g', { class: `cog ${i === 0 ? 'cog-river' : goal ? 'cog-goal' : 'cog-loose'}${jammed ? ' cog-jammed' : ''}${goal && turn ? (turn === goal.turn ? ' cog-right' : ' cog-wrong') : ''}` });
        const wheel = svg('g', { class: turn ? `spins ${turn > 0 ? 'clockwise' : 'counter'}` : '' });
        // The bigger one has more teeth, so it takes longer to go round.
        wheel.style.animationDuration = `${cog.size * 5}s`;
        const body = svg('g', { transform: `rotate(${((angles[i]! * 360) / TAU).toFixed(3)})` });
        body.append(svg('path', { class: 'cog-body', d: outline(cog.size) }), ...(cog.size > 1 ? [0, 1, 2, 3, 4].map((k) => svg('circle', { class: 'cog-gap', cx: Math.cos((k / 5) * TAU) * 1.12, cy: Math.sin((k / 5) * TAU) * 1.12, r: 0.34 })) : []));
        wheel.append(body);
        spin.append(wheel, svg('circle', { class: 'cog-axle', r: 0.2 }));
        // On a goal: which way it has to go. On everything else: which way it goes.
        if (goal) spin.append(arrow(goal.turn, 1.2, 'wanted'));
        else if (turn) spin.append(arrow(turn, cog.size > 1 ? 1.2 : 0.52, 'goes'));
        place.append(spin);
        return place;
      }),
      ...[{ ...board.driver, label: text.river }, ...board.goals.map((goal, i) => ({ ...goal, label: goals[i]! }))].map(({ x, y, label }) => {
        const words = svg('text', { class: 'cog-label', 'font-size': LETTERS, x, y: y + 0.24 });
        words.textContent = label;
        return words;
      }),
    );
    holes.forEach((button, hole) => {
      const i = cogs.findIndex((cog) => cog.hole === hole);
      const turn = i < 0 ? 0 : turns[i]!;
      const what = i < 0 ? text.empty : `${cogs[i]!.size > 1 ? text.large : text.small}, ${turn ? text.turns(way(turn)) : text.stands}`;
      button.setAttribute('aria-label', `${text.hole(hole + 1)}: ${what}`);
      button.classList.toggle('full', i >= 0);
    });
    tray.textContent = text.tray(spare(board, fitted, 1), spare(board, fitted, 2));
    status.textContent = jammed ? text.jammed : board.goals.map(({ turn }, i) => {
      const now = turns[i + 1]!;
      return now === 0 ? `${text.waits(goals[i]!)} (${text.wants(way(turn))})` : now === turn ? text.right(goals[i]!) : text.wrong(goals[i]!);
    }).join(' ');
    status.classList.toggle('jammed', jammed);
    confirm.disabled = !solved;
    undo.disabled = history.length === 0;
    reset.disabled = Object.keys(fitted).length === 0;
  };
  undo.addEventListener('click', () => {
    const before = history.pop();
    if (before) { fitted = before; render(); }
    if (undo.disabled) holes[0]!.focus();
  });
  reset.addEventListener('click', () => {
    set(NOTHING_FITTED);
    holes[0]!.focus();
  });
  const finish = (solved: boolean) => { panel.remove(); done(solved); };
  confirm.addEventListener('click', () => { if (run(board, fitted).solved) finish(true); });
  close.addEventListener('click', () => finish(false));
  choices.append(el('p', 'gear-instructions', text.instructions), plate, tray, status, undo, reset, confirm, close);
  panel.append(el('h2', '', text.title[id]), choices);
  render();
  return { panel, focus: holes[0]! };
}
