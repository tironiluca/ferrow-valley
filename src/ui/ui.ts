import { MAX_LEVEL, statsOf, xpToNext } from '../core/formulas.ts';
import type { View } from '../core/projection.ts';
import type { Creature, ElementId, VowKind, SpeciesId } from '../core/types.ts';
import { VOWS, SPECIES } from '../data/creatures.ts';
import { t } from '../text/index.ts';
import { MAX_SPEND, MAX_GLORY, type Side } from '../core/battle.ts';

/*
 * Menus and text are plain DOM on top of the canvas: sharp text, CSS layout and focus handling for free.
 * Every method returns a Promise, so a scene can read top to bottom:
 *   await ui.say('Odda', lines); const choice = await ui.choose('What now?', options);
 */

export interface Option<T> {
  label: string;
  /** Write a function when the text depends on how much glory goes with it. */
  detail?: string | ((glory: number) => string);
  element?: ElementId;
  disabled?: boolean;
  /** Greyed out while glory is being spent. */
  noGlory?: boolean;
  /** Drawn as switched on. */
  active?: boolean;
  /** At the end of the line. For lists. */
  aside?: string;
  /** Filled and empty dots: how far you have come with something. */
  pips?: { now: number; max: number };
  icon?: Icon;
  /** The way out: a slim button over the whole width, and what Escape does. */
  back?: boolean;
  value: T;
}

/** Small drawings for the main battle menu, so you can find a button by its shape. Paths on a 16 by 16 grid. */
const ICONS = {
  attack: 'M2 1l8 8 1-1 1 1-1 2 3 3-1 1-3-3-2 1-1-1 1-1-6-7V1z',
  talk: 'M1 2h14v9H8l-4 4v-4H1z',
  items: 'M5 5V3l1-2h4l1 2v2h2l2 10H1L3 5zm2 0h2V3H7z',
  switch: 'M1 5h9V2l5 4-5 4V7H1zM15 11H6v3l-5-3 5-4v2h9z',
  run: 'M8 1h3v3H8zM4 5h6l2 3h3v2h-4L9 8l-1 2 3 2v4H9v-3l-4-2-2 3H0v-2h2l3-5H4l-2 2H0z',
} as const;
export type Icon = keyof typeof ICONS;

/** Glory in hand, and how many the player is putting on the next action. */
export interface Purse {
  held: number;
  spend: number;
}

/** Vows in hand, and the kind that goes with the next offer. */
export interface VowTray {
  held: Record<VowKind, number>;
  use: VowKind;
}

/** One entry in the Roll of Honour. */
export interface BookEntry {
  name: string;
  note: string;
  /** Called when the page comes into view. A hundred portraits at once would freeze a phone for a long time. */
  picture: () => HTMLCanvasElement;
  status: 'unknown' | 'seen' | 'met';
  /** Has no family, so it gets a row of its own. */
  alone?: boolean;
}

export interface MenuLook {
  purse?: Purse;
  vows?: VowTray;
  /** Which button to start on, counting only those you can press. */
  focus?: number;
  /** How many next to each other on a wide screen. A phone always gets two. */
  columns?: number;
  /** One line per option, over the whole width. */
  list?: boolean;
}

export interface HudHandlers {
  onLead(index: number): void;
  onToggleView(): void;
  onMenu(): void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function hpBar(creature: Creature): HTMLElement {
  const bar = el('div', 'bar');
  const fill = el('i');
  bar.append(fill);
  setBar(bar, creature.hp, statsOf(creature).hp);
  return bar;
}

function xpBar(creature: Creature): HTMLElement {
  const bar = el('div', 'bar xp');
  const fill = el('i');
  fill.style.width = creature.level >= MAX_LEVEL ? '100%' : `${Math.floor((creature.xp / xpToNext(creature.level)) * 100)}%`;
  bar.append(fill);
  return bar;
}

function setBar(bar: Element, hp: number, max: number): void {
  const fill = bar.firstElementChild as HTMLElement;
  const ratio = hp / max;
  fill.style.width = `${Math.ceil(ratio * 100)}%`;
  fill.className = ratio > 0.5 ? '' : ratio > 0.25 ? 'mid' : 'low';
}

export class Ui {
  private readonly root: HTMLElement;
  private readonly hud = el('div', 'hud');
  private readonly partyList = el('div', 'party');
  private readonly goal = el('div', 'goal');
  private readonly viewButton = el('button');
  private readonly menuButton = el('button');
  private readonly plates: Record<Side, HTMLElement> = { ally: el('div', 'plate ally'), wild: el('div', 'plate wild') };
  /** What the confirm keys do right now. Set only while some text is waiting for the player. */
  private advance: (() => void) | undefined;

  constructor(root: HTMLElement) {
    this.root = root;
    const tools = el('div', 'tools');
    this.viewButton.dataset.action = 'view';
    this.menuButton.dataset.action = 'menu';
    tools.append(this.menuButton, this.viewButton);
    this.hud.append(this.partyList, tools);
    this.goal.setAttribute('role', 'status');
    this.hideBattle();
    root.append(this.hud, this.goal, this.plates.wild, this.plates.ally);
    // Capture phase: a key used by a menu must not reach the game underneath.
    window.addEventListener('keydown', (event) => this.onKey(event), { capture: true });
  }

  bindHud(handlers: HudHandlers): void {
    this.hud.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest('button');
      if (!button) return;
      button.blur();
      if (button.dataset.action === 'view') handlers.onToggleView();
      else if (button.dataset.action === 'menu') handlers.onMenu();
      else handlers.onLead(Number(button.dataset.index));
    });
  }

  renderHud(party: readonly Creature[], goal: string, view: View, toSpend: number): void {
    const text = t().hud;
    this.partyList.replaceChildren(
      ...party.map((creature, index) => {
        const button = el('button', 'member');
        button.dataset.index = String(index);
        button.title = index === 0 ? text.leads : text.makeLead;
        const line = el('span', 'line');
        line.append(el('span', 'name', SPECIES[creature.species].name), ' ', el('span', '', t().common.level(creature.level)));
        button.append(line, hpBar(creature), xpBar(creature));
        return button;
      }),
    );
    this.goal.textContent = goal;
    this.viewButton.textContent = text.view[view];
    this.menuButton.textContent = text.menu(toSpend);
    this.menuButton.className = toSpend > 0 ? 'hot' : '';
  }

  showHud(visible: boolean): void {
    this.hud.hidden = !visible;
    this.goal.hidden = !visible;
  }

  /** Dialogue: one line at a time, typed out. The first press finishes the line, the next one moves on. */
  async say(speaker: string, lines: readonly string[]): Promise<void> {
    const catcher = el('div', 'catcher');
    const panel = el('div', 'panel');
    const text = el('p');
    const who = el('div', 'who', speaker);
    panel.append(who, text, el('div', 'next', '▼'));
    text.setAttribute('aria-live', 'polite');
    catcher.append(panel);
    this.goal.hidden = true;
    this.root.append(catcher);
    for (const line of lines) {
      // Brackets are the narrator, so nobody's name belongs on the box.
      who.hidden = !speaker || line.startsWith('(');
      await this.type(text, line, catcher);
    }
    catcher.remove();
    this.goal.hidden = this.hud.hidden;
  }

  private type(target: HTMLElement, line: string, catcher: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      let shown = 0;
      const timer = setInterval(() => {
        shown += 1;
        target.textContent = line.slice(0, shown);
        if (shown >= line.length) clearInterval(timer);
      }, 18);
      this.waitFor(catcher, () => {
        clearInterval(timer);
        if (shown < line.length) {
          shown = line.length;
          target.textContent = line;
          return false;
        }
        resolve();
        return true;
      });
    });
  }

  /** Battle text: moves on by itself, or straight away if you press something. */
  async announce(message: string): Promise<void> {
    const catcher = el('div', 'catcher');
    const panel = el('div', 'panel');
    const text = el('p', '', message);
    text.setAttribute('aria-live', 'polite');
    panel.append(text);
    catcher.append(panel);
    this.root.append(catcher);
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        this.advance = undefined;
        resolve();
      }, 650 + message.length * 22);
      this.waitFor(catcher, () => {
        clearTimeout(timer);
        resolve();
        return true;
      });
    });
    catcher.remove();
  }

  /** A menu. With a `purse`, it also shows the glory, and leaves the chosen amount in `purse.spend`. */
  choose<T>(prompt: string, options: readonly Option<T>[], { purse, vows, focus = 0, columns = 3, list = false }: MenuLook = {}): Promise<T> {
    return new Promise((resolve) => {
      const panel = el('div', 'panel menu');
      const grid = el('div', list ? 'choices list' : 'choices');
      grid.style.setProperty('--columns', String(columns));
      grid.style.setProperty('--all', String(options.length > 5 ? 4 : options.length));
      panel.append(el('p', '', prompt), grid);
      for (const option of options) {
        const button = el('button', option.element ?? '');
        if (option.aside) button.append(el('span', 'aside', option.aside));
        button.append(option.label);
        button.classList.toggle('active', option.active ?? false);
        button.classList.toggle('back', option.back ?? false);
        if (option.icon) {
          button.classList.add('big');
          button.style.setProperty('--icon', `path('${ICONS[option.icon]}')`);
        }
        if (option.pips) {
          const pips = el('span', 'pips');
          pips.append(...Array.from({ length: option.pips.max }, (_, i) => el('i', i < option.pips!.now ? '' : 'empty')));
          button.append(pips);
        }
        if (option.noGlory) button.dataset.noGlory = '';
        const { detail } = option;
        if (detail) button.append(el('small', '', typeof detail === 'string' ? detail : detail(0)));
        button.disabled = option.disabled ?? false;
        button.addEventListener('click', () => {
          panel.remove();
          resolve(option.value);
        });
        grid.append(button);
      }
      if (purse) panel.insertBefore(this.gloryRow(purse, grid, options), grid);
      if (vows) panel.querySelector('.glory')?.append(this.vowButton(vows));
      this.root.append(panel);
      this.root.style.setProperty('--menu', `${panel.offsetHeight}px`);
      const enabled = grid.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      (enabled[focus] ?? enabled[0])?.focus();
    });
  }

  /** Tap the button (or press B) to put 0, 1, 2 or 3 glory on whatever you pick next. */
  private gloryRow(purse: Purse, grid: HTMLElement, options: readonly Option<unknown>[]): HTMLElement {
    const row = el('div', 'glory');
    const button = el('button', 'boost');
    const slots = Array.from({ length: MAX_GLORY }, () => el('i'));
    const render = () => {
      slots.forEach((slot, i) => {
        slot.className = i >= purse.held ? 'empty' : i >= purse.held - purse.spend ? 'spent' : '';
      });
      button.textContent = t().battle.boost(purse.spend);
      button.setAttribute('aria-label', t().battle.boostLabel(purse.spend, purse.held));
      for (const option of grid.querySelectorAll<HTMLButtonElement>('[data-no-glory]')) option.disabled = purse.spend > 0;
      options.forEach(({ detail }, i) => {
        if (typeof detail === 'function') grid.children[i]!.querySelector('small')!.textContent = detail(purse.spend);
      });
    };
    button.disabled = purse.held === 0;
    button.addEventListener('click', () => {
      purse.spend = (purse.spend + 1) % (Math.min(MAX_SPEND, purse.held) + 1);
      render();
    });
    render();
    row.append(button, ...slots);
    return row;
  }

  /** Tap (or press V) to change which kind of vow goes with the offer. */
  private vowButton(tray: VowTray): HTMLElement {
    const button = el('button', 'vow');
    const kinds = (Object.keys(VOWS) as VowKind[]).filter((kind) => tray.held[kind] > 0);
    const render = () => {
      button.textContent = t().battle.vowButton(tray.use, tray.held[tray.use], kinds.length > 1);
      button.dataset.kind = tray.use;
    };
    button.addEventListener('click', () => {
      tray.use = kinds[(kinds.indexOf(tray.use) + 1) % kinds.length] ?? tray.use;
      render();
    });
    render();
    return button;
  }

  /** The Roll of Honour: everybody there is to meet. A shape without a name is an invitation. */
  book(title: string, entries: readonly BookEntry[]): Promise<void> {
    return new Promise((resolve) => {
      const panel = el('div', 'panel menu book');
      const pages = el('div', 'pages');
      const drawings = new Map<Element, () => void>();
      const waiting: Element[] = [];
      const drawNext = () => {
        const frame = waiting.shift();
        if (!frame || !panel.isConnected) return;
        drawings.get(frame)!();
        requestAnimationFrame(drawNext);
      };
      // Whoever scrolls past quickly doesn't wait for the pages in between.
      const watcher = new IntersectionObserver((seen) => {
        const idle = waiting.length === 0;
        for (const { target, isIntersecting } of seen) {
          if (isIntersecting && !target.hasChildNodes()) waiting.push(target);
          else if (waiting.includes(target)) waiting.splice(waiting.indexOf(target), 1);
        }
        if (idle) requestAnimationFrame(drawNext);
      }, { root: panel, rootMargin: '200px' });
      const text = t().book;
      for (const { name, note, picture, status, alone } of entries) {
        const page = el('div', `page ${status}${alone ? ' alone' : ''}`);
        const frame = el('div', 'frame');
        frame.setAttribute('aria-hidden', 'true');
        page.append(frame, el('b', '', status === 'unknown' ? text.unknown : name), el('small', '', note));
        pages.append(page);
        drawings.set(frame, () => frame.childElementCount === 0 && frame.append(picture()));
        watcher.observe(frame);
      }
      const close = el('button', 'back', t().common.close);
      const row = el('div', 'choices');
      row.append(close);
      close.addEventListener('click', () => {
        watcher.disconnect();
        panel.remove();
        resolve();
      });
      panel.append(el('p', '', title), pages, row);
      this.root.append(panel);
      close.focus({ preventScroll: true });
    });
  }

  card(title: string, lines: readonly string[], action: string): Promise<void> {
    return new Promise((resolve) => {
      const panel = el('div', 'panel card');
      const button = el('button', '', action);
      panel.append(el('h1', '', title), ...lines.map((line) => el('p', '', line)), button);
      button.addEventListener('click', () => {
        panel.remove();
        resolve();
      });
      this.root.append(panel);
      button.focus({ preventScroll: true });
    });
  }

  showPlate(side: Side, creature: Creature): void {
    const { name } = SPECIES[creature.species];
    const plate = this.plates[side];
    plate.replaceChildren(el('b', '', name), el('span', '', t().common.level(creature.level)), hpBar(creature), el('small'));
    if (side === 'ally') plate.append(xpBar(creature));
    plate.dataset.max = String(statsOf(creature).hp);
    plate.dataset.species = creature.species;
    plate.hidden = false;
    this.setHp(side, creature.hp);
  }

  setHp(side: Side, hp: number): void {
    const plate = this.plates[side];
    const max = Number(plate.dataset.max);
    setBar(plate.querySelector('.bar')!, hp, max);
    // Only your own side gets a number. How the other one is doing, you have to see: that is what sizing somebody up means.
    const element = t().elements[SPECIES[plate.dataset.species as SpeciesId].element];
    plate.querySelector('small')!.textContent = side === 'wild' ? element : `${element}, ${t().common.hp(hp, max)}`;
  }

  /** Your own glory, on your own card, so that both sides show theirs in the same place. */
  showGlory(held: number): void {
    this.stars('ally', held, MAX_GLORY, t().battle.gloryLabel(held));
  }

  /** What the other side has saved up. Always in plain sight: a surprise you could have seen coming is a fair one. */
  showFoeGlory(held: number): void {
    this.stars('wild', held, MAX_SPEND, t().battle.savedLabel(held)).classList.toggle('full', held >= MAX_SPEND);
  }

  private stars(side: Side, held: number, max: number, label: string): HTMLElement {
    const plate = this.plates[side];
    plate.querySelector('.saved')?.remove();
    const row = el('div', 'saved');
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', label);
    row.append(...Array.from({ length: max }, (_, i) => el('i', i < held ? '' : 'empty')));
    plate.append(row);
    return row;
  }

  /** What you can tell about the other side by looking at it. */
  showHint(text: string): void {
    const plate = this.plates.wild;
    const hint = plate.querySelector('.hint') ?? el('small', 'hint');
    hint.textContent = text;
    plate.querySelector('small:not(.hint)')!.after(hint);
  }

  hideBattle(): void {
    this.plates.ally.hidden = true;
    this.plates.wild.hidden = true;
  }

  private waitFor(target: HTMLElement, onPress: () => boolean): void {
    const press = () => {
      if (!onPress()) return;
      target.removeEventListener('pointerdown', press);
      if (this.advance === press) this.advance = undefined;
    };
    target.addEventListener('pointerdown', press);
    this.advance = press;
  }

  private onKey(event: KeyboardEvent): void {
    const confirm = event.key === 'Enter' || event.key === ' ' || event.key.toLowerCase() === 'e';
    const menu = this.root.querySelector('.menu, .card');
    if (!menu && !this.advance) return;

    if (confirm) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (this.advance) this.advance();
      else (menu!.contains(document.activeElement) ? (document.activeElement as HTMLElement) : menu!.querySelector('button'))?.click();
      return;
    }
    const shortcut = { b: '.boost:not(:disabled)', v: '.vow', escape: '.back', backspace: '.back' }[event.key.toLowerCase()];
    if (shortcut) return menu?.querySelector<HTMLButtonElement>(shortcut)?.click();

    const grid = menu?.querySelector('.choices');
    const columns = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1;
    const step = { ArrowRight: 1, ArrowDown: columns, ArrowLeft: -1, ArrowUp: -columns }[event.key];
    if (!menu || step === undefined) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const buttons = [...(grid ?? menu).querySelectorAll('button')].filter((b) => !b.disabled);
    const now = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[Math.max(0, Math.min(buttons.length - 1, now + step))]?.focus();
  }
}
