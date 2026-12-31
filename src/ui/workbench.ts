import { t } from '../text/index.ts';
import { el } from './dom.ts';
import { svg } from './svg.ts';

/*
 * One board for all the odd jobs. A job says what it looks like, what can be pressed, and what comes of that, and the rest is always the same: take it
 * back, start again, done, and come back later. The picture is only a picture. Whatever you can press is an ordinary button on top of it or
 * below it, so arrows, Tab, Escape and thumbs work here as everywhere else, and everything the picture shows is written down underneath.
 */

/** What comes of pressing something. `quiet` is only a change of mind, and can't be taken back. Without a state nothing happens, and it says why not. */
export type Played<S> = { state: S; quiet?: boolean; says?: string } | { says: string };
interface Pressable<S> {
  label: string;
  press: () => Played<S>;
  /** Picked, or used. */
  on?: boolean;
  /** Not now. It can still be pressed, and then it tells you what is in the way. */
  off?: boolean;
}
/** Something in the picture, in the units of the picture. `x` and `y` are its middle. */
export interface Spot<S> extends Pressable<S> { x: number; y: number; w: number; h: number; round?: boolean }
/** Something below the picture. */
export interface Tool<S> extends Pressable<S> { detail?: string; picture?: SVGSVGElement; /** How many columns it takes. */ span?: number }

export interface View<S> {
  picture: readonly SVGElement[];
  spots?: readonly Spot<S>[];
  tools?: readonly Tool<S>[];
  /** How things stand. Everything that you could also see. */
  status: string;
  bad?: boolean;
  solved: boolean;
}
export interface Bench<S> {
  title: string;
  how: string;
  size: readonly [width: number, height: number];
  start: S;
  /** `before` is what it looked like a moment ago, for whatever moves. */
  view: (state: S, before?: S) => View<S>;
  done: string;
  /** How many tools there are in a row. */
  columns?: number;
  /** The picture on a tool says enough. Where there is no room, the second line is only read out. */
  terse?: boolean;
}

/** Keeps the same buttons where they are, so that whoever is on one of them stays there. */
class Row<S, P extends Pressable<S>> {
  readonly buttons: HTMLButtonElement[] = [];
  private wanted: readonly P[] = [];
  private readonly at: HTMLElement;
  private readonly className: string;
  private readonly press: (what: P) => void;

  constructor(at: HTMLElement, className: string, press: (what: P) => void) {
    this.at = at;
    this.className = className;
    this.press = press;
  }

  show(wanted: readonly P[], dress: (button: HTMLButtonElement, what: P) => void): void {
    this.wanted = wanted;
    while (this.buttons.length > wanted.length) this.buttons.pop()!.remove();
    while (this.buttons.length < wanted.length) {
      const [button, i] = [el('button', this.className), this.buttons.length];
      button.addEventListener('click', () => this.press(this.wanted[i]!));
      this.buttons.push(button);
      this.at.append(button);
    }
    wanted.forEach((what, i) => {
      const button = this.buttons[i]!;
      button.classList.toggle('active', !!what.on);
      button.classList.toggle('off', !!what.off);
      if (what.on === undefined) button.removeAttribute('aria-pressed');
      else button.setAttribute('aria-pressed', String(what.on));
      if (what.off) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
      dress(button, what);
    });
  }
}

/** Hands back what it looks like in the end, or nothing if you would rather come back later. */
export function workbench<S>(bench: Bench<S>, done: (end: S | undefined) => void): { panel: HTMLElement; focus: HTMLElement } {
  const text = t().works.bench;
  const [wide, high] = bench.size;
  const panel = el('div', 'panel menu workbench');
  const choices = el('div', 'choices bench-choices');
  const board = el('div', 'bench-board');
  board.style.setProperty('--shape', String(wide / high));
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', bench.title);
  const picture = svg('svg', { viewBox: `0 0 ${wide} ${high}`, 'aria-hidden': 'true' });
  board.append(picture);
  const tray = el('div', 'bench-tools');
  tray.style.setProperty('--tools', String(bench.columns ?? 3));
  tray.classList.toggle('terse', !!bench.terse);
  const status = el('p', 'bench-status');
  status.setAttribute('aria-live', 'polite');
  const [undo, reset] = [el('button', 'slim', text.undo), el('button', 'slim', text.reset)];
  const [confirm, close] = [el('button', 'slim bench-done', bench.done), el('button', 'back', text.leave)];

  let state = bench.start;
  const history: S[] = [];

  const press = (what: Pressable<S>) => {
    const played = what.press();
    if (!('state' in played)) return say(played.says, true);
    const before = state;
    if (!played.quiet) history.push(before);
    state = played.state;
    render(before);
    if (played.says) say(`${played.says} ${status.textContent}`);
  };
  const say = (words: string, bad = false) => {
    status.textContent = words;
    status.classList.toggle('bad', bad);
  };
  const spots = new Row<S, Spot<S>>(board, 'bench-spot', press);
  const tools = new Row<S, Tool<S>>(tray, 'bench-tool', press);
  const render = (before?: S) => {
    const view = bench.view(state, before);
    picture.replaceChildren(...view.picture);
    spots.show(view.spots ?? [], (button, { x, y, w, h, round, label }) => {
      button.setAttribute('aria-label', label);
      button.classList.toggle('round', !!round);
      Object.assign(button.style, { left: `${(x / wide) * 100}%`, top: `${(y / high) * 100}%`, width: `${(w / wide) * 100}%`, height: `${(h / high) * 100}%` });
    });
    tools.show(view.tools ?? [], (button, { label, detail, picture: small, span }) => {
      button.replaceChildren(...(small ? [small] : []), el('span', '', label), ...(detail ? [el('small', '', detail)] : []));
      button.style.gridColumn = span ? `span ${span}` : '';
    });
    tray.hidden = tools.buttons.length === 0;
    say(view.status, view.bad);
    confirm.disabled = !view.solved;
    undo.disabled = history.length === 0;
    reset.disabled = history.length === 0;
  };
  const first = () => (tools.buttons[0] ?? spots.buttons[0] ?? close);
  undo.addEventListener('click', () => {
    if (history.length === 0) return;
    const before = state;
    state = history.pop()!;
    render(before);
    if (undo.disabled) first().focus();
  });
  reset.addEventListener('click', () => {
    history.length = 0;
    state = bench.start;
    render();
    first().focus();
  });
  const finish = (end?: S) => { panel.remove(); done(end); };
  confirm.addEventListener('click', () => { if (bench.view(state).solved) finish(state); });
  close.addEventListener('click', () => finish());
  choices.append(el('p', 'bench-how', bench.how), board, tray, status, undo, reset, confirm, close);
  panel.append(el('h2', '', bench.title), choices);
  render();
  return { panel, focus: first() };
}
