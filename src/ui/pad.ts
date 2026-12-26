import { aimAt, Pad, type Shape } from '../core/pad.ts';
import { DIRECTIONS } from '../core/world.ts';
import { el } from './dom.ts';

const SVG = 'http://www.w3.org/2000/svg';
/** A plus sign with round ends, a hundred units wide, and an arrow on the arm that points up. */
const CROSS = 'M43 2H57Q67 2 67 12V33H88Q98 33 98 43V57Q98 67 88 67H67V88Q67 98 57 98H43Q33 98 33 88V67H12Q2 67 2 57V43Q2 33 12 33H33V12Q33 2 43 2Z';
const ARROW = 'M50 10L59 24H41Z';
/** How far the stick leans, in the same units. Further than that, only the thumb goes on. */
const LEAN = 25;
const TURN = { up: 0, right: 90, down: 180, left: 270 } as const;

function shape(tag: 'svg' | 'path' | 'circle', attributes: Record<string, string>): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

/** See core/pad.ts for what a thumb means. The left one walks, the right one talks. Everybody who ever held a grey brick with four batteries in it knows the rest. */
export class PadView {
  readonly pad = new Pad();
  readonly cross = el('div', 'pad');
  readonly button = el('button', 'press', 'A');
  private finger: number | undefined;
  private readonly stick = shape('circle', { cx: '50', cy: '50', r: '23', class: 'stick' });
  private readonly arrows = DIRECTIONS.map((way) => shape('path', { d: ARROW, class: `arrow ${way}` }));
  private form: Shape = 'cross';

  constructor(onPress: () => void) {
    const art = shape('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' });
    art.append(shape('path', { d: CROSS, class: 'cross' }), shape('circle', { cx: '50', cy: '50', r: '48', class: 'dish' }), ...this.arrows, this.stick);
    this.take('cross');
    this.cross.append(art);
    // The keyboard has its own arrows.
    this.button.tabIndex = -1;

    this.cross.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.finger = event.pointerId;
      // From here on it belongs to the cross, even if it slides off. Thumbs do.
      this.cross.setPointerCapture(event.pointerId);
      this.point(event);
    });
    this.cross.addEventListener('pointermove', (event) => {
      if (event.pointerId !== this.finger) return;
      this.point(event);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      this.cross.addEventListener(end, (event) => event.pointerId === this.finger && this.lift());
    }
    window.addEventListener('blur', () => this.lift());

    // Down, and not up as everywhere else: with the other thumb on the cross, a phone doesn't count this as a click at all.
    this.button.addEventListener('pointerdown', onPress);
    for (const part of [this.cross, this.button]) {
      // And no second opinion from a click that comes later, when there may be something else under the finger.
      part.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
      part.addEventListener('contextmenu', (event) => event.preventDefault());
    }
  }

  take(form: Shape): void {
    this.form = form;
    this.cross.classList.toggle('round', form === 'stick');
    // Up is up and to the right there.
    for (const [i, way] of DIRECTIONS.entries()) this.arrows[i]!.setAttribute('transform', `rotate(${TURN[way] + (form === 'stick' ? 45 : 0)} 50 50)`);
  }

  set hidden(hidden: boolean) {
    this.cross.hidden = this.button.hidden = hidden;
    if (hidden) this.lift();
  }
  get hidden(): boolean {
    return !!this.cross.hidden;
  }

  private lift(): void {
    this.finger = undefined;
    this.pad.lift();
    this.show();
  }
  private point({ clientX, clientY }: PointerEvent): void {
    const { left, top, width, height } = this.cross.getBoundingClientRect();
    const [across, down] = [(clientX - left) / width - 0.5, (clientY - top) / height - 0.5];
    const aim = aimAt(across, down, this.form, this.pad.way);
    if (!aim) this.pad.lift();
    // Down in the middle, and then off to one side: that is where it starts.
    else if (this.pad.way) this.pad.roll(aim);
    else this.pad.press(aim, performance.now());
    this.show(across, down);
  }
  private show(across = 0, down = 0): void {
    this.cross.dataset.way = this.pad.way ?? '';
    const far = Math.min(1, LEAN / 100 / (Math.hypot(across, down) || 1));
    this.stick.setAttribute('cx', String(50 + across * far * 100));
    this.stick.setAttribute('cy', String(50 + down * far * 100));
  }
}
