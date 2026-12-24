import { statsOf } from '../core/formulas.ts';
import type { Creature, ElementId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import { MAX_SPEND, MAX_STAMPS, type Side } from '../core/battle.ts';

/*
 * Menus and text are plain DOM on top of the canvas: sharp text, CSS layout and focus handling for free.
 * Every method returns a Promise, so a scene can read top to bottom:
 *   await ui.say('Odda', lines); const choice = await ui.choose('What now?', options);
 */

export interface Option<T> {
  label: string;
  detail?: string;
  element?: ElementId;
  disabled?: boolean;
  /** Greyed out while stamps are being spent. */
  noStamps?: boolean;
  /** Drawn as switched on. */
  active?: boolean;
  value: T;
}

/** Stamps in hand, and how many the player is putting on the next action. */
export interface Purse {
  held: number;
  spend: number;
}

export interface HudHandlers {
  onLead(index: number): void;
  onToggleView(): void;
  onRestart(): void;
  onSkills(): void;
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
  private readonly skillsButton = el('button');
  private readonly plates: Record<Side, HTMLElement> = { ally: el('div', 'plate ally'), wild: el('div', 'plate wild') };
  /** What the confirm keys do right now. Set only while some text is waiting for the player. */
  private advance: (() => void) | undefined;

  constructor(root: HTMLElement) {
    this.root = root;
    const tools = el('div', 'tools');
    const restart = el('button', '', 'New game');
    restart.dataset.action = 'restart';
    this.viewButton.dataset.action = 'view';
    this.skillsButton.dataset.action = 'skills';
    tools.append(this.skillsButton, this.viewButton, restart);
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
      else if (button.dataset.action === 'skills') handlers.onSkills();
      else if (button.dataset.action === 'restart') handlers.onRestart();
      else handlers.onLead(Number(button.dataset.index));
    });
  }

  renderHud(party: readonly Creature[], goal: string, viewLabel: string, skillPoints: number | undefined): void {
    this.partyList.replaceChildren(
      ...party.map((creature, index) => {
        const button = el('button', 'member', SPECIES[creature.species].name);
        button.dataset.index = String(index);
        button.title = index === 0 ? 'Leads the party' : 'Tap to put in the lead';
        button.append(el('span', '', `Lv ${creature.level}`), hpBar(creature));
        return button;
      }),
    );
    this.goal.textContent = goal;
    this.viewButton.textContent = `View: ${viewLabel}`;
    this.skillsButton.hidden = skillPoints === undefined;
    skillPoints ??= 0;
    this.skillsButton.textContent = skillPoints > 0 ? `Skills (${skillPoints} to spend)` : 'Skills';
    this.skillsButton.className = skillPoints > 0 ? 'hot' : '';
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

  /** A menu. With a `purse`, it also shows the stamps, and leaves the chosen amount in `purse.spend`. */
  choose<T>(prompt: string, options: readonly Option<T>[], { purse, focus = 0 }: { purse?: Purse; focus?: number } = {}): Promise<T> {
    return new Promise((resolve) => {
      const panel = el('div', 'panel menu');
      const grid = el('div', 'choices');
      panel.append(el('p', '', prompt), grid);
      for (const option of options) {
        const button = el('button', option.element ?? '', option.label);
        button.classList.toggle('active', option.active ?? false);
        if (option.noStamps) button.dataset.noStamps = '';
        if (option.detail) button.append(el('small', '', option.detail));
        button.disabled = option.disabled ?? false;
        button.addEventListener('click', () => {
          panel.remove();
          resolve(option.value);
        });
        grid.append(button);
      }
      if (purse) panel.insertBefore(this.stampRow(purse, grid), grid);
      this.root.append(panel);
      const enabled = grid.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      (enabled[focus] ?? enabled[0])?.focus();
    });
  }

  /** Tap the button (or press B) to put 0, 1, 2 or 3 stamps on whatever you pick next. */
  private stampRow(purse: Purse, grid: HTMLElement): HTMLElement {
    const row = el('div', 'stamps');
    const button = el('button', 'boost');
    const slots = Array.from({ length: MAX_STAMPS }, () => el('i'));
    const render = () => {
      slots.forEach((slot, i) => {
        slot.className = i >= purse.held ? 'empty' : i >= purse.held - purse.spend ? 'spent' : '';
      });
      button.textContent = purse.spend > 0 ? `Boost ×${purse.spend}` : 'Boost (B)';
      button.setAttribute('aria-label', `Boost. Using ${purse.spend} of ${purse.held} stamps`);
      for (const option of grid.querySelectorAll<HTMLButtonElement>('[data-no-stamps]')) option.disabled = purse.spend > 0;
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
    const { name, element } = SPECIES[creature.species];
    const plate = this.plates[side];
    plate.replaceChildren(el('b', '', name), el('span', '', `Lv ${creature.level}`), hpBar(creature), el('small'));
    plate.dataset.max = String(statsOf(creature).hp);
    plate.dataset.element = element;
    plate.hidden = false;
    this.setHp(side, creature.hp);
  }

  setHp(side: Side, hp: number): void {
    const plate = this.plates[side];
    const max = Number(plate.dataset.max);
    setBar(plate.querySelector('.bar')!, hp, max);
    plate.querySelector('small')!.textContent = `${plate.dataset.element}, ${hp}/${max} HP`;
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
    if (event.key.toLowerCase() === 'b') return menu?.querySelector<HTMLButtonElement>('.boost:not(:disabled)')?.click();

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
