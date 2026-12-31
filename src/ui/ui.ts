import type { Pad } from '../core/pad.ts';
import { PadView } from './pad.ts';
import { radar } from './radar.ts';
import { catFace, pagePortrait, stamp, type Face } from '../art/textures.ts';
import { LONGEST_NAME } from '../core/bands.ts';
import { gradeOf, type Grade } from '../core/gifts.ts';
import type { LooseEnd } from '../core/ends.ts';
import type { Progress } from '../core/progress.ts';
import { MAX_LEVEL, statsOf, xpToNext } from '../core/formulas.ts';
import type { View } from '../core/projection.ts';
import type { Status } from '../core/search.ts';
import type { Creature, ElementId, VowKind, SpeciesId } from '../core/types.ts';
import { VOWS, SPECIES } from '../data/creatures.ts';
import { t } from '../text/index.ts';
import { MAX_SPEND, MAX_GLORY, type Side } from '../core/battle.ts';
import { MENDED, WALL, type Night, type Trouble } from '../core/night.ts';
import type { Atlas, Line, Site, SiteId } from '../data/atlas.ts';
import type { Notebook } from '../data/notebook.ts';
import type { Way } from '../data/routes.ts';
import type { Paper } from '../data/talks.ts';
import { calm } from '../motion.ts';
import { NPCS } from '../data/whereabouts.ts';
import { el, tint } from './dom.ts';
import { drawPaper } from './papers.ts';
import { gearPanel } from './gears.ts';
import { workbench, type Bench } from './workbench.ts';
import { lanternPanel } from './lantern.ts';
import { comparePanel, type Comparison } from './compare.ts';
import type { Relay } from '../data/lanterns.ts';
import type { BoardId } from '../data/slipway.ts';
import type { Mirrors } from '../core/lantern.ts';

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
  /** How strong somebody is for their level, as a letter. */
  grade?: Grade;
  /** It's a legend, and everybody can see that. */
  crowned?: boolean;
  /** Has a ribbon on it, like a page you want to find again. Says what for. */
  ribbon?: string;
  /** At the end of the line. For lists. */
  aside?: string;
  /** Filled and empty dots: how far you have come with something. */
  pips?: { now: number; max: number };
  icon?: Icon;
  /** Drawn when it comes into view, next to the text. */
  picture?: () => HTMLCanvasElement;
  hp?: { now: number; max: number };
  /** A heading above this one. */
  section?: string;
  /** Over the whole width, for something that isn't one of the crowd. */
  slim?: boolean;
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
  team: 'M8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm12 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM8 8c4 0 5 3 5 6H3c0-3 1-6 5-6zM2 8l1 1-1 4H0V9zm12 0 2 1v4h-2l-1-4z',
  skills: 'M8 0l2 5 5 3-5 2-2 6-2-6-5-2 5-3z',
  wonders: 'M8 0l2 3-2 3-2-3zM2 6l12 8-1 2L1 8zM12 1l1 2-2 1-1-2zM15 5l1 2-2 1-1-2z',
  book: 'M1 1h5l2 2 2-2h5v12h-5l-2 2-2-2H1zm2 2v8h3l1 1V4L6 3zm6 1v8l1-1h3V3h-3z',
  progress: 'M1 13h3v3H1zM5 9h3v7H5zM9 5h3v11H9zM13 1h3v15h-3z',
  atlas: 'M0 2l5-2v14l-5 2zM6 0l4 2v14l-4-2zM11 2l5-2v14l-5 2z',
  motion: 'M0 3h7v2H0zM0 7h5v2H0zM0 11h7v2H0zM9 8a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0z',
  notebook: 'M3 0h11v16H3zM6 3v1h5V3zm0 3v1h5V6zm0 3v1h3V9zM0 3h4v1H0zm0 4h4v1H0zm0 4h4v1H0z',
  elements: 'M8 0l5 4-2 6-3 6-3-6-2-6zm0 2L5 5l3 2 3-2z',
  guide: 'M3 0h8l3 3v13H3zm2 2v12h7V4H9V2zm1 4h5v1H6zm0 3h5v1H6z',
  save: 'M1 1h12l2 2v12H1zm3 1v5h8V2h-2v4H8V2zm0 8v4h8v-4z',
  load: 'M1 3h5l2 2h7v10H1zm7 3-4 4h3v3h2v-3h3z',
  language: 'M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0zm-2 2L3 5h3zm4 0v3h3zM2 7v2h4V7zm8 0v2h4V7zM3 11l3 3v-3zm7 0v3l3-3zM7 2v12h2V2z',
  controls: 'M6 1h4v5h5v4h-5v5H6v-5H1V6h5z',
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
  /** What this kind is worth right now. */
  about: (kind: VowKind, glory: number) => string;
}

/** One heading on the page "How it works", and what belongs to it. */
export interface GuideSection {
  title: string;
  about?: string;
  rows: readonly { name: string; text: string; picture?: () => HTMLCanvasElement; grade?: Grade }[];
}

/** One entry in the Roll of Honour. */
export interface BookEntry {
  name: string;
  note: string;
  /** What it teaches, once you have seen it. */
  lesson?: string;
  /** Called when the page comes into view. A hundred portraits at once would freeze a phone for a long time. */
  picture: () => HTMLCanvasElement;
  status: 'unknown' | 'seen' | 'met';
  /** Has no family, so it gets a row of its own. */
  alone?: boolean;
  /** For a legend: what it is known as. You are allowed to know that it exists. */
  legend?: string;
}

/** The page about one creature. */
export interface Sheet {
  name: string;
  about: string;
  matchups: string;
  picture: HTMLCanvasElement;
  grade: Grade;
  /** For a legend: how much more it has than everybody else. */
  legend?: string;
  verdict: string;
  overall: string;
  /** What it is by now, next to what it was born as. */
  /** `then` leaves the level out of it. */
  strength: { value: number; label: string; then?: { value: number; label: string }; lines: readonly string[] };
  /** Where the round chart ends. The same for everybody of a kind, so that two of them can be told apart by their shape. */
  rim: number;
  /** From 0 to 1: as it was born, as it is, as far as it could go, and as usual for its kind. `gift` is in percent, above or below normal. */
  rows: readonly { name: string; value: string; gift: number; born: number; now: number; peak: number; normal: number; about: string }[];
  /** What each of them looks like in the charts. */
  keys: Record<'born' | 'leaps' | 'peak' | 'normal', string>;
  /** Makes room for a row's `about` as soon as you point at one. */
  note: string;
  /** They have only just joined, so the grade is news. */
  fresh?: boolean;
}

/** One stat after a new level. */
export interface Gain {
  name: string;
  value: string;
  plus: string;
  /** It got more than its share. */
  leap: boolean;
}

/** One line in the table of elements. */
export interface ChartRow {
  id: ElementId;
  beats: readonly ElementId[];
  fears: readonly ElementId[];
  why: string;
}

/** The team above a menu, as a row of faces. Tap one, swipe, or press its number. */
export interface Crew<T> {
  creatures: readonly Creature[];
  /** Who this menu is about. */
  at: number;
  /** What the menu answers if you go to somebody else. */
  value: (index: number) => T;
}

export interface MenuLook<T = unknown> {
  crew?: Crew<T>;
  /** Under the prompt: how somebody is doing, and how far it is to the next level. */
  vitals?: Creature;
  purse?: Purse;
  vows?: VowTray;
  /** The main navigation uses small icons rather than the battle menu's large action glyphs. */
  navigation?: boolean;
  /** Which button to start on, counting only those you can press. */
  focus?: number;
  /** How many next to each other on a wide screen. A phone always gets two. */
  columns?: number;
  /** One line per option, over the whole width. */
  list?: boolean;
  /** Only on a phone: a row for each, for options that have a lot to say. */
  rows?: boolean;
  /** Cards with a portrait on them. */
  roster?: boolean;
  /** Cards with a thing on them. On a phone, one per line. */
  shelf?: boolean;
  /** Cards, one per line, wherever you are. */
  single?: boolean;
}

export interface HudHandlers {
  onLead(index: number): void;
  onToggleView(): void;
  onMenu(): void;
  /** The button on the screen: whatever Space does. */
  onPress(): void;
  /** One step back, in a room where that counts for something. */
  onBack(): void;
}

/** A page can only show a canvas in one place. Two of a kind on the same page need two of them. */
function unshared(canvas: HTMLCanvasElement): HTMLCanvasElement {
  return canvas.isConnected ? copyOf(canvas) : canvas;
}
function copyOf(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const copy = el('canvas');
  [copy.width, copy.height] = [canvas.width, canvas.height];
  copy.getContext('2d')!.drawImage(canvas, 0, 0);
  return copy;
}

/**
 * Draws pictures one at a time, and only when they come into view. A hundred portraits at once would freeze a phone.
 * Whoever scrolls past quickly doesn't wait for the pages in between.
 */
function gallery(root: HTMLElement) {
  const drawings = new Map<Element, () => HTMLCanvasElement>();
  const waiting: Element[] = [];
  const drawNext = () => {
    const frame = waiting.shift();
    if (!frame || !root.isConnected) return;
    if (!frame.hasChildNodes()) frame.append(unshared(drawings.get(frame)!()));
    requestAnimationFrame(drawNext);
  };
  const watcher = new IntersectionObserver((seen) => {
    const idle = waiting.length === 0;
    for (const { target, isIntersecting } of seen) {
      if (isIntersecting && !target.hasChildNodes()) waiting.push(target);
      else if (waiting.includes(target)) waiting.splice(waiting.indexOf(target), 1);
    }
    if (idle) requestAnimationFrame(drawNext);
  }, { root, rootMargin: '200px' });
  return {
    frame(picture: () => HTMLCanvasElement): HTMLElement {
      const frame = el('span', 'frame');
      frame.setAttribute('aria-hidden', 'true');
      drawings.set(frame, picture);
      watcher.observe(frame);
      return frame;
    },
    close: () => watcher.disconnect(),
  };
}

/** A letter that says how strong somebody is for their level. Without a grade, you don't know yet. */
/** A crown, and what it means. It goes on every card that a legend has, so nobody ever has to wonder. */
const crest = (): HTMLElement => el('span', 'crest', t().legends.tag);
const isLegend = (species: SpeciesId): boolean => SPECIES[species].legendary ?? false;

/** A bookmark. The shape says it, and so does the label. */
function ribbon(label: string): HTMLElement {
  const mark = el('span', 'ribbon');
  mark.setAttribute('role', 'img');
  mark.setAttribute('aria-label', label);
  return mark;
}

function gradeBadge(grade?: Grade): HTMLElement {
  const badge = el('span', 'grade', grade ?? '?');
  badge.dataset.grade = grade ?? '?';
  badge.setAttribute('role', 'img');
  badge.setAttribute('aria-label', grade ? t().info.grade(grade) : t().info.unknown);
  return badge;
}

/** How somebody is doing, for a ring around their face. */
function ringed(button: HTMLElement, { hp, ...creature }: Creature): void {
  const left = hp / statsOf({ hp, ...creature }).hp;
  const tone = left > 0.5 ? '' : left > 0.25 ? 'mid' : left > 0 ? 'low' : 'out';
  if (tone) button.classList.add(tone);
  button.style.setProperty('--left', `${Math.ceil(left * 100)}%`);
}

function hpBar(now: number, max: number): HTMLElement {
  const bar = el('div', 'bar');
  bar.append(el('i'));
  setBar(bar, now, max);
  return bar;
}

function xpBar(creature: Creature): HTMLElement {
  const bar = el('div', 'bar xp');
  const fill = el('i');
  fill.style.width = creature.level >= MAX_LEVEL ? '100%' : `${Math.floor((creature.xp / xpToNext(creature.level)) * 100)}%`;
  bar.append(fill);
  return bar;
}

function vitalsOf(creature: Creature): HTMLElement {
  const { level, xp } = creature;
  const { hp } = statsOf(creature);
  const box = el('div', 'vitals');
  box.append(hpBar(creature.hp, hp), el('span', '', t().common.hp(creature.hp, hp)), xpBar(creature), el('span', '', level >= MAX_LEVEL ? t().team.fullyGrown : t().team.nextLevel(xpToNext(level) - xp, level + 1)));
  return box;
}

function setBar(bar: Element, hp: number, max: number): void {
  const fill = bar.firstElementChild as HTMLElement;
  const ratio = hp / max;
  fill.style.width = `${Math.ceil(ratio * 100)}%`;
  fill.className = ratio > 0.5 ? '' : ratio > 0.25 ? 'mid' : 'low';
}

/** This far is on purpose, and this steep is somebody who wanted to scroll. */
const SWIPE = 45;
const SVG = 'http://www.w3.org/2000/svg';
/** How far one press of an arrow key moves a page that you read. */
const TURN = 90;
const STEEP = 1.4;

/**
 * Left is the next one, right the one before, like turning a page. It counts anywhere on the screen, and `panel` comes along with your
 * finger, so that you can feel it before you let go. Whoever drags across a button hasn't pressed it.
 */
function onSwipe(panel: HTMLElement, signal: AbortSignal, turn: (way: 1 | -1) => void): void {
  let from: { x: number; y: number } | undefined;
  let dragged = false;
  const letGo = () => {
    from = undefined;
    panel.style.transform = '';
  };
  const across = (event: PointerEvent) => {
    const [dx, dy] = [event.clientX - from!.x, event.clientY - from!.y];
    return Math.abs(dx) > Math.abs(dy) * STEEP ? dx : 0;
  };
  document.addEventListener('pointerdown', (event) => {
    dragged = false;
    from = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined;
  }, { signal });
  document.addEventListener('pointermove', (event) => {
    if (!from) return;
    const dx = across(event);
    dragged ||= Math.abs(dx) > 12;
    if (dragged) panel.style.transform = `translateX(${dx * 0.4}px)`;
  }, { signal });
  document.addEventListener('pointerup', (event) => {
    if (!from) return;
    const dx = across(event);
    letGo();
    if (Math.abs(dx) >= SWIPE) turn(dx < 0 ? 1 : -1);
  }, { signal });
  document.addEventListener('pointercancel', letGo, { signal });
  document.addEventListener('click', (event) => {
    if (dragged) event.stopPropagation();
    dragged = false;
  }, { signal, capture: true });
}

/** Round the corner and back to where it came from. */
function turned(): SVGElement {
  const [svg, path] = ['svg', 'path'].map((tag) => document.createElementNS('http://www.w3.org/2000/svg', tag)) as [SVGElement, SVGElement];
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', 'M4 9.5H14.2A5 5 0 0 1 14.2 19.5H8M8.6 4.6L3.8 9.5L8.6 14.4');
  svg.append(path);
  return svg;
}

const noClick = (event: Event): void => event.preventDefault();

export class Ui {
  private readonly root: HTMLElement;
  private readonly hud = el('div', 'hud');
  private readonly partyList = el('div', 'party');
  private readonly goal = el('div', 'goal');
  private readonly viewButton = el('button');
  private readonly menuButton = el('button');
  private readonly plates: Record<Side, HTMLElement> = { ally: el('div', 'plate ally'), wild: el('div', 'plate wild') };
  /** The plate for the one night on the dam. */
  private readonly watch = el('div', 'plate watch');
  private readonly back = el('button', 'undo');
  private readonly thumbs = new PadView(() => this.onPress());
  private onPress = (): void => {};
  /** Whether you want a cross on the screen at all. */
  private wanted = false;
  private walking = true;
  /** Which way the next menu comes in: 1 from the right, -1 from the left. */
  private slides = 0;
  /** What the confirm keys do right now. Set only while some text is waiting for the player. */
  private advance: (() => void) | undefined;

  constructor(root: HTMLElement) {
    this.root = root;
    const tools = el('div', 'tools');
    this.viewButton.dataset.action = 'view';
    this.menuButton.dataset.action = 'menu';
    tools.append(this.menuButton, this.viewButton);
    this.hud.append(this.partyList, this.goal, tools);
    this.goal.setAttribute('role', 'status');
    this.hideBattle();
    this.back.append(turned());
    this.back.tabIndex = -1;
    this.back.hidden = true;
    root.append(this.hud, this.thumbs.cross, this.thumbs.button, this.back, this.plates.wild, this.plates.ally, this.watch);
    this.watch.hidden = true;
    // Capture phase: a key used by a menu must not reach the game underneath.
    window.addEventListener('keydown', (event) => this.onKey(event), { capture: true });
  }

  bindHud(handlers: HudHandlers): void {
    this.onPress = () => handlers.onPress();
    this.back.addEventListener('click', () => {
      this.back.blur();
      handlers.onBack();
    });
    this.hud.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest('button');
      if (!button) return;
      button.blur();
      if (button.dataset.action === 'view') handlers.onToggleView();
      else if (button.dataset.action === 'menu') handlers.onMenu();
      else handlers.onLead(Number(button.dataset.index));
    });
  }

  /** The faces in the corner. This is drawn again after every step, and the faces hardly ever change. */
  private readonly faces = new Map<number, { species: SpeciesId; frame: HTMLElement }>();
  private faceOf(index: number, species: SpeciesId): HTMLElement {
    const known = this.faces.get(index);
    if (known?.species === species) return known.frame;
    const frame = el('span', 'frame');
    frame.setAttribute('aria-hidden', 'true');
    frame.append(copyOf(stamp(species)));
    this.faces.set(index, { species, frame });
    return frame;
  }

  /** Two sizes of the same button: a big screen has room for all of it, and a phone gets what is left after the valley. */
  private worded(button: HTMLElement, long: string, short: Node): void {
    button.setAttribute('aria-label', long);
    button.replaceChildren(el('span', 'long', long), short);
  }

  /** `gap`: somebody is missing, and this is what it says on their place. */
  renderHud(party: readonly Creature[], goal: string, view: View, toSpend: number, gap?: string): void {
    const text = t().hud;
    this.partyList.replaceChildren(
      ...party.map((creature, index) => {
        const button = el('button', `member${isLegend(creature.species) ? ' crowned' : ''}`);
        button.dataset.index = String(index);
        button.title = index === 0 ? text.leads : text.makeLead;
        if (index === 0) button.setAttribute('aria-current', 'true');
        const line = el('span', 'line');
        button.setAttribute('aria-label', t().common.creature(creature.species, creature.level));
        line.append(el('span', 'name', SPECIES[creature.species].name), ' ', el('span', 'level', String(creature.level)));
        ringed(button, creature);
        button.append(this.faceOf(index, creature.species), line, hpBar(creature.hp, statsOf(creature).hp), xpBar(creature));
        return button;
      }),
      ...(gap ? [this.missing(gap)] : []),
    );
    this.goal.textContent = goal;
    this.worded(this.viewButton, text.view[view], el('i', `short ground ${view}`));
    this.thumbs.take(view === 'iso' ? 'stick' : 'cross');
    this.thumbs.button.setAttribute('aria-label', text.press);
    const short = el('span', 'short', text.menu(0));
    if (toSpend > 0) short.append(el('b', '', String(toSpend)));
    this.worded(this.menuButton, text.menu(toSpend), short);
    this.menuButton.className = toSpend > 0 ? 'hot' : '';
  }

  private missing(gap: string): HTMLElement {
    const place = el('span', 'member gone');
    place.title = gap;
    place.append(el('span', 'long', gap));
    return place;
  }

  /** `walking`: there are places without a word on the screen where you still have to get from here to there. */
  showHud(visible: boolean, walking = visible): void {
    this.hud.hidden = !visible;
    this.goal.hidden = !visible;
    this.walking = walking;
    this.thumbs.hidden = !(this.wanted && walking);
  }

  /** Whether there is a step that you could take back. */
  offerBack(can: boolean): void {
    this.back.hidden = !can;
    this.back.setAttribute('aria-label', t().below.hill.back);
    this.back.title = `${t().below.hill.back} (Z)`;
  }

  /** What the thumb on the cross is up to. */
  get pad(): Pad {
    return this.thumbs.pad;
  }
  get hasPad(): boolean {
    return this.wanted;
  }
  usePad(wanted: boolean): void {
    this.wanted = wanted;
    this.showHud(!this.hud.hidden, this.walking);
  }

  private covered = { top: 0, bottom: 0, corners: 0 };
  /**
   * How much of the page is behind buttons, top and bottom. The map has to know: you can't tap what you can't see.
   * `corners`: with what the thumbs need. You can see through that, so nothing gets smaller for it. But whoever stands at the edge of the map shouldn't be under it.
   */
  covers(): { top: number; bottom: number; corners: number } {
    const above = (part: HTMLElement) => innerHeight - part.getBoundingClientRect().top;
    const cross = this.thumbs.hidden ? 0 : above(this.thumbs.cross);
    if (this.hud.hidden) return { top: 0, bottom: 0, corners: cross };
    // On a phone the goal is part of the row at the top. Elsewhere it steps aside whenever somebody talks, and the map shouldn't jump each time.
    const goal = this.goal.getBoundingClientRect();
    const bottom = !goal.height ? this.covered.bottom : goal.top < innerHeight / 2 ? 0 : above(this.goal);
    this.covered = { top: this.hud.getBoundingClientRect().bottom, bottom, corners: Math.max(bottom, cross) };
    return this.covered;
  }

  /** Dialogue: one line at a time, typed out. The first press finishes the line, the next one moves on. */
  /** True while somebody is in the middle of a sentence. */
  speaking = false;

  async say(speaker: string, lines: readonly string[], face?: Face): Promise<void> {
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
      const told = line.startsWith('(');
      who.hidden = !speaker || told;
      // When the cat has an opinion, you get to see who is having it. Creatures don't speak, so they stay in the picture.
      const shown = line.startsWith('(Lancelynx') ? catFace() : told && face?.talking ? undefined : face;
      panel.querySelector('.bust')?.remove();
      panel.classList.toggle('faced', !!shown);
      const stop = shown && this.showFace(panel, shown, () => this.speaking);
      this.speaking = !told;
      await this.type(text, line, catcher);
      this.speaking = false;
      stop?.();
    }
    catcher.remove();
    this.goal.hidden = this.hud.hidden;
  }

  /** Three pictures on top of each other, and a clock that decides which one you see. */
  private showFace(panel: HTMLElement, { quiet, talking, blink }: Face, speaking: () => boolean): () => void {
    const frame = el('div', 'bust');
    const canvas = el('canvas');
    [canvas.width, canvas.height] = [quiet.width, quiet.height];
    const ctx = canvas.getContext('2d')!;
    const show = (picture: HTMLCanvasElement) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(picture, 0, 0);
    };
    show(quiet);
    frame.append(canvas);
    panel.prepend(frame);
    if (calm()) return () => {};
    let tick = 0;
    const timer = setInterval(() => {
      tick += 1;
      show((speaking() && tick % 2 && talking) || (tick % 32 === 0 && blink) || quiet);
    }, 110);
    return () => clearInterval(timer);
  }

  private type(target: HTMLElement, line: string, catcher: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      let shown = 0;
      const timer = setInterval(() => {
        shown += 1;
        target.textContent = line.slice(0, shown);
        if (shown < line.length) return;
        clearInterval(timer);
        this.speaking = false;
      }, 18);
      this.waitFor(catcher, () => {
        clearInterval(timer);
        if (shown < line.length) {
          shown = line.length;
          target.textContent = line;
          this.speaking = false;
          return false;
        }
        resolve();
        return true;
      });
    });
  }

  /** Nobody gets a card until they have been introduced. */
  hush(on: boolean): void {
    this.root.classList.toggle('hushed', on);
  }

  /** A name that fills the screen, for the few who have one that does. Press anything to get on with it. */
  async herald(name: string, title: string): Promise<void> {
    const catcher = el('div', 'catcher herald');
    const words = el('div', 'words');
    words.setAttribute('role', 'status');
    // Long names get smaller letters, so that every one of them gets the whole width.
    words.style.setProperty('--letters', String(name.length));
    words.append(crest(), el('h1', '', name), el('p', '', title));
    catcher.append(words);
    this.root.append(catcher);
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        this.advance = undefined;
        resolve();
      }, 3000);
      this.waitFor(catcher, () => {
        clearTimeout(timer);
        resolve();
        return true;
      });
    });
    catcher.remove();
  }

  /** Battle text: moves on by itself, or straight away if you press something. */
  /** One line that goes away by itself. With `gains`, it is a new level, and stays long enough to read what that was good for. */
  async announce(message: string, gains?: readonly Gain[]): Promise<void> {
    const catcher = el('div', 'catcher');
    const panel = el('div', 'panel');
    const text = el('p', '', message);
    text.setAttribute('aria-live', 'polite');
    panel.append(text);
    if (gains) {
      const table = el('div', 'gains');
      for (const { name, value, plus, leap } of gains) {
        const line = el('div', leap ? 'leap' : '');
        line.append(el('span', '', name), el('b', '', value), el('small', '', plus));
        table.append(line);
      }
      panel.append(table);
    }
    catcher.append(panel);
    this.root.append(catcher);
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        this.advance = undefined;
        resolve();
      }, 650 + message.length * 22 + (gains ? 1500 : 0));
      this.waitFor(catcher, () => {
        clearTimeout(timer);
        resolve();
        return true;
      });
    });
    catcher.remove();
  }

  /** A menu. With a `purse`, it also shows the glory, and leaves the chosen amount in `purse.spend`. */
  choose<T>(prompt: string, options: readonly Option<T>[], { crew, vitals, purse, vows, focus = 0, columns = 3, navigation = false, list = false, rows = false, shelf = false, roster = shelf, single = false }: MenuLook<T> = {}): Promise<T> {
    return new Promise((resolve) => {
      const panel = el('div', `panel menu${roster ? ' wide' : ''}`);
      const grid = el('div', `choices${navigation ? ' navigation' : ''}${list ? ' list' : shelf ? ' roster shelf' : roster ? ` roster${single ? ' single' : ''}` : rows ? ' rows' : ''}`);
      const pictures = gallery(panel);
      grid.style.setProperty('--columns', String(columns));
      grid.style.setProperty('--all', String(options.length > 5 ? 4 : options.length));
      panel.append(el('p', '', prompt), ...(vitals ? [vitalsOf(vitals)] : []), grid);
      let dismiss = () => {};
      const answer = (value: T) => {
        dismiss();
        pictures.close();
        panel.remove();
        resolve(value);
      };
      for (const option of options) {
        if (option.section) grid.append(el('h2', '', option.section));
        const button = el('button');
        if (option.element) tint(button, option.element);
        if (option.picture) button.append(pictures.frame(option.picture));
        if (option.grade) button.append(gradeBadge(option.grade));
        if (option.ribbon) button.append(ribbon(option.ribbon));
        if (option.aside) button.append(el('span', 'aside', option.aside));
        button.append(roster ? el('b', '', option.label) : option.label);
        if (option.crowned) button.append(crest());
        button.classList.toggle('crowned', option.crowned ?? false);
        button.classList.toggle('active', option.active ?? false);
        button.classList.toggle('back', option.back ?? false);
        button.classList.toggle('slim', option.slim ?? false);
        if (option.icon) {
          button.classList.add(navigation ? 'nav-icon' : 'big');
          button.style.setProperty('--icon', `path('${ICONS[option.icon]}')`);
        }
        if (option.pips) {
          const pips = el('span', 'pips');
          pips.append(...Array.from({ length: option.pips.max }, (_, i) => el('i', i < option.pips!.now ? '' : 'empty')));
          button.append(pips);
        }
        if (option.noGlory) button.dataset.noGlory = '';
        const { detail } = option;
        if (option.hp) button.append(hpBar(option.hp.now, option.hp.max));
        if (detail) button.append(el('small', '', typeof detail === 'string' ? detail : detail(0)));
        button.disabled = option.disabled ?? false;
        button.addEventListener('click', () => answer(option.value));
        grid.append(button);
      }
      if (purse) {
        const about = el('p', 'worth');
        const tell = () => {
          about.textContent = vows ? vows.about(vows.use, purse.spend) : '';
        };
        const row = this.gloryRow(purse, grid, options, tell);
        panel.insertBefore(row, grid);
        if (vows) {
          row.append(this.vowButton(vows, tell));
          panel.insertBefore(about, grid);
        }
      }
      this.open(panel);
      if (crew) dismiss = this.lineUp(crew, panel, answer);
      this.root.style.setProperty('--menu', `${panel.offsetHeight}px`);
      const enabled = grid.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      (enabled[focus] ?? enabled[0])?.focus();
    });
  }

  /** Turn the physical mirrors; the board reports and shows the beam after each turn. */
  lanternBoard(relay: Relay): Promise<Mirrors | undefined> {
    return new Promise((resolve) => {
      const { panel, focus } = lanternPanel(relay, resolve);
      this.open(panel);
      this.root.style.setProperty('--menu', `${panel.offsetHeight}px`);
      focus.focus({ preventScroll: true });
    });
  }

  /** Put loose cogwheels on a board until everything turns the right way round. True if it does. */
  gearBoard(id: BoardId): Promise<boolean> {
    return new Promise((resolve) => {
      const { panel, focus } = gearPanel(id, resolve);
      this.open(panel);
      this.root.style.setProperty('--menu', `${panel.offsetHeight}px`);
      focus.focus({ preventScroll: true });
    });
  }

  /** One round of an odd job. Hands back how you left it, or nothing if you want to come back later. */
  workbench<S>(bench: Bench<S>): Promise<S | undefined> {
    return new Promise((resolve) => {
      const { panel, focus } = workbench(bench, resolve);
      this.open(panel);
      this.root.style.setProperty('--menu', `${panel.offsetHeight}px`);
      focus.focus({ preventScroll: true });
    });
  }

  /** Two creatures next to each other. True if you want to see it next to somebody else. */
  compare(comparison: Comparison): Promise<boolean> {
    return new Promise((resolve) => {
      const { panel, focus } = comparePanel(comparison, gradeBadge, resolve);
      this.open(panel);
      this.root.style.setProperty('--menu', `${panel.offsetHeight}px`);
      focus.focus({ preventScroll: true });
    });
  }

  /** Everybody in a row above `panel`. Returns what has to happen when the menu closes. */
  private lineUp<T>({ creatures, at, value }: Crew<T>, panel: HTMLElement, answer: (value: T) => void): () => void {
    if (this.slides) {
      panel.classList.add('slid');
      panel.style.setProperty('--from', `${this.slides * 60}px`);
      this.slides = 0;
    }
    if (creatures.length < 2) return () => {};
    const row = el('div', 'crew');
    const pictures = gallery(row);
    const goTo = (index: number, way = Math.sign(index - at)) => {
      if (index === at || !creatures[index]) return;
      this.slides = way;
      answer(value(index));
    };
    creatures.forEach((creature, index) => {
      const button = el('button');
      ringed(button, creature);
      button.classList.toggle('crowned', isLegend(creature.species));
      button.type = 'button';
      button.setAttribute('aria-label', `${t().common.creature(creature.species, creature.level)}, ${t().common.hp(creature.hp, statsOf(creature).hp)}`);
      if (index === at) button.setAttribute('aria-current', 'true');
      button.append(pictures.frame(() => stamp(creature.species)));
      button.addEventListener('click', () => goTo(index));
      row.append(button);
    });
    this.root.insertBefore(row, panel);
    const now = row.children[at] as HTMLElement;
    row.scrollLeft = now.offsetLeft - (row.clientWidth - now.offsetWidth) / 2;
    const listening = new AbortController();
    const { signal } = listening;
    window.addEventListener('keydown', ({ key }) => goTo(Number(key) - 1), { signal });
    onSwipe(panel, signal, (way) => goTo((at + way + creatures.length) % creatures.length, way));
    return () => {
      listening.abort();
      pictures.close();
      row.remove();
    };
  }

  /** Tap the button (or press B) to put 0, 1, 2 or 3 glory on whatever you pick next. */
  private gloryRow(purse: Purse, grid: HTMLElement, options: readonly Option<unknown>[], changed: () => void): HTMLElement {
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
        if (typeof detail === 'function') grid.querySelectorAll('button')[i]!.querySelector('small')!.textContent = detail(purse.spend);
      });
      changed();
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
  private vowButton(tray: VowTray, changed: () => void): HTMLElement {
    const button = el('button', 'vow');
    const kinds = (Object.keys(VOWS) as VowKind[]).filter((kind) => tray.held[kind] > 0);
    const render = () => {
      button.textContent = t().battle.vowButton(tray.use, tray.held[tray.use], kinds.length > 1);
      button.dataset.kind = tray.use;
      changed();
    };
    button.addEventListener('click', () => {
      tray.use = kinds[(kinds.indexOf(tray.use) + 1) % kinds.length] ?? tray.use;
      render();
    });
    render();
    return button;
  }

  /**
   * The Roll of Honour: everybody there is to meet. A shape without a name is an invitation. `tool` is a button next to the way out, and
   * resolves to true. `again`: you come from there, so that is where you still are.
   */
  book(title: string, entries: readonly BookEntry[], tool: { label: string; detail: string; active: boolean; again: boolean }): Promise<boolean> {
    return new Promise((resolve) => {
      const panel = el('div', 'panel menu book');
      const pages = el('div', 'pages');
      const pictures = gallery(panel);
      const text = t().book;
      for (const { name, note, lesson, picture, status, alone, legend } of entries) {
        const page = el('div', `page ${status}${alone ? ' alone' : ''}${legend ? ' crowned' : ''}`);
        page.append(pictures.frame(picture), ...(legend ? [crest()] : []), el('b', '', status === 'unknown' ? text.unknown : name), ...(legend ? [el('i', '', legend)] : []), el('small', '', note), ...(lesson ? [el('small', 'lesson', lesson)] : []));
        pages.append(page);
      }
      if (entries.length === 0) pages.append(el('p', 'nobody', text.nobody));
      const close = el('button', 'back', t().common.close);
      const find = el('button', tool.active ? 'active' : '', tool.label);
      find.append(el('small', '', tool.detail));
      const row = el('div', 'choices');
      row.append(find, close);
      const answer = (looking: boolean) => {
        pictures.close();
        panel.remove();
        resolve(looking);
      };
      find.addEventListener('click', () => answer(true));
      close.addEventListener('click', () => answer(false));
      panel.append(el('p', '', title), pages, row);
      this.open(panel);
      (tool.again ? find : close).focus({ preventScroll: true });
    });
  }

  /** Whoever can't see that there is a new window in front of everything gets told, and what it is about. */
  private open(panel: HTMLElement): void {
    if (panel.matches('.menu, .card') && !panel.hasAttribute('role')) {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      const about = panel.querySelector('h1, h2, p')?.textContent;
      if (about) panel.setAttribute('aria-label', about);
    }
    this.root.append(panel);
  }

  /** Where you have been, on one sheet. Everything on it can be picked, with a finger or with the arrows. Says where you want to go, if you do. */
  atlas({ sites, roads, river, frame }: Atlas, picture: (site: SiteId) => HTMLCanvasElement, ways: ReadonlyMap<SiteId, Way>): Promise<SiteId | undefined> {
    return new Promise((resolve) => {
      const text = t().atlas;
      const panel = el('div', 'panel menu wide atlas');
      const about = el('div', 'about');
      about.setAttribute('aria-live', 'polite');
      const close = el('button', 'back', t().common.back);
      // Always in the same place, or you would have to go past other places to get to it.
      const walk = el('button', 'walk', text.walk);
      walk.hidden = true;
      const choices = el('div', 'choices');
      choices.append(walk, close);
      let picked: SiteId | undefined;
      const leave = (to?: SiteId) => {
        panel.remove();
        resolve(to);
      };
      close.addEventListener('click', () => leave());
      walk.addEventListener('click', () => leave(picked));

      const paper = el('div', 'vellum');
      paper.style.setProperty('--shape', String(frame.width / frame.height));
      const lines = document.createElementNS(SVG, 'svg');
      lines.setAttribute('viewBox', `${frame.x} ${frame.y} ${frame.width} ${frame.height}`);
      lines.setAttribute('aria-hidden', 'true');
      const draw = (kind: string, { from, to }: Line) => {
        const path = document.createElementNS(SVG, 'path');
        // Nobody has ever built a straight road here. Up and down first, then across.
        const [middle, sideways] = [(from.y + to.y) / 2, Math.abs(to.x - from.x) > Math.abs(to.y - from.y) * 2];
        path.setAttribute('class', kind);
        path.setAttribute('d', sideways ? `M${from.x} ${from.y}Q${(from.x + to.x) / 2} ${Math.max(from.y, to.y) + 3} ${to.x} ${to.y}` : `M${from.x} ${from.y}C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${to.y}`);
        lines.append(path);
      };
      for (const line of river) draw('river', line);
      for (const line of roads) draw('road', line);
      paper.append(lines);

      const buttons = new Map<SiteId, HTMLButtonElement>();
      const pick = (site: Site) => {
        for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === site.id));
        picked = site.id;
        const way = ways.get(site.id);
        walk.hidden = !way?.open;
        const facts = [
          site.here && text.here, site.wakes && text.wakes, site.rooms.length > 0 && text.rooms(site.rooms.map((map) => t().places[map])),
          site.lamps && text.lamps(site.lamps.lit, site.lamps.of), way?.open === false && text.refusals[way.why],
        ].filter((line) => typeof line === 'string');
        about.replaceChildren(el('h2', '', t().places[site.id]), ...(site.season ? [el('small', '', text.seasons[site.season])] : []), ...facts.map((line) => el('p', '', line)));
        if (site.folk.length + site.unseen === 0) return;
        const folk = el('ul');
        for (const { species, met } of site.folk) {
          const one = el('li', met ? 'met' : 'seen');
          one.append(copyOf(stamp(species)), el('span', '', SPECIES[species].name));
          if (!met) one.append(el('small', '', t().book.onlySeen));
          folk.append(one);
        }
        about.append(el('h3', '', text.lives), folk);
        if (site.unseen > 0) about.append(el('p', '', text.unseen(site.unseen)));
      };
      for (const site of sites) {
        const button = el('button', site.here ? 'site here' : 'site');
        const share = (part: number, whole: number) => `${(part / whole) * 100}%`;
        Object.assign(button.style, {
          left: share(site.x - frame.x, frame.width), top: share(site.y - frame.y, frame.height), width: share(site.width, frame.width), height: share(site.height, frame.height),
        });
        button.append(picture(site.id), el('span', '', t().places[site.id]));
        button.addEventListener('focus', () => pick(site));
        button.addEventListener('click', () => {
          button.focus();
          pick(site);
          about.scrollIntoView({ block: 'nearest' });
          // Pressing the same key again sets off.
          if (!walk.hidden) walk.focus({ preventScroll: true });
        });
        buttons.set(site.id, button);
        paper.append(button);
      }
      panel.append(el('p', 'title', text.title), paper, about, choices);
      this.open(panel);
      buttons.get(sites.find(({ here }) => here)!.id)!.focus({ preventScroll: true });
    });
  }

  /** Where you were. The newest is at the top, because that is what you have forgotten. */
  notebook({ now, open, chapters }: Notebook): Promise<void> {
    return new Promise((resolve) => {
      const text = t().notebook;
      const panel = el('div', 'panel menu notebook');
      const lines = (all: readonly string[]) => {
        const list = el('ul');
        list.append(...all.map((line) => el('li', '', line)));
        return list;
      };
      const close = el('button', 'back', t().common.back);
      const choices = el('div', 'choices');
      choices.append(close);
      close.addEventListener('click', () => {
        panel.remove();
        resolve();
      });
      panel.append(
        el('p', '', text.title), el('h2', '', text.now), el('p', 'now', now),
        ...(open.length ? [el('h2', '', text.stillOpen), lines(open)] : [el('p', 'nothing', text.nothing)]),
        ...chapters.flatMap((chapter) => [el('h2', '', chapter.title), lines(chapter.lines)]),
        choices,
      );
      this.open(panel);
      close.focus({ preventScroll: true });
    });
  }

  /** How it works, on one page. Nobody has to read it, so it is in the menu and not in the way. */
  guide(title: string, sections: readonly GuideSection[]): Promise<void> {
    return new Promise((resolve) => {
      const panel = el('div', 'panel menu wide');
      const page = el('div', 'guide');
      const pictures = gallery(panel);
      for (const { title: heading, about, rows } of sections) {
        page.append(el('h2', '', heading), ...(about ? [el('p', '', about)] : []));
        const list = el('dl');
        for (const { name, text, picture, grade } of rows) {
          const row = el('div', picture || grade ? 'pictured' : '');
          if (picture) row.append(pictures.frame(picture));
          if (grade) row.append(gradeBadge(grade));
          row.append(el('dt', '', name), el('dd', '', text));
          list.append(row);
        }
        page.append(list);
      }
      const close = el('button', 'back', t().common.back);
      const choices = el('div', 'choices');
      choices.append(close);
      close.addEventListener('click', () => {
        pictures.close();
        panel.remove();
        resolve();
      });
      panel.append(el('p', '', title), page, choices);
      this.open(panel);
      close.focus({ preventScroll: true });
    });
  }

  /** Who beats whom. Three columns of coloured names say it faster than a wheel full of arrows. */
  chart(title: string, rows: readonly ChartRow[]): Promise<void> {
    return new Promise((resolve) => {
      const text = t().chart;
      const panel = el('div', 'panel menu wide');
      const table = el('div', 'chart');
      const gem = (id: ElementId) => tint(el('span', 'gem', t().elements[id]), id);
      const list = (label: string, ids: readonly ElementId[]) => {
        const cell = el('div', 'against');
        cell.append(el('small', '', label), ...(ids.length > 0 ? ids.map(gem) : [el('span', '', text.nobody)]));
        return cell;
      };
      for (const { id, beats, fears, why } of rows) {
        const row = el('div', 'row');
        row.append(gem(id), list(text.beats, beats), list(text.loses, fears), el('small', 'why', why));
        table.append(row);
      }
      const close = el('button', 'back', t().common.back);
      const choices = el('div', 'choices');
      choices.append(close);
      close.addEventListener('click', () => {
        panel.remove();
        resolve();
      });
      panel.append(el('p', '', title), table, choices);
      this.open(panel);
      close.focus({ preventScroll: true });
    });
  }

  /**
   * Two waterfalls. The first is the one in the game: ten steps, each further down than the last. The second is the chart that is named
   * after them: every bar starts where the one above it stopped, so the end of the last one is how far you are.
   */
  progress({ steps, ledges, percent }: Progress, ends: readonly LooseEnd[], laboursSeen: boolean, wild: number): Promise<void> {
    return new Promise((resolve) => {
      const text = t().progress;
      const panel = el('div', 'panel menu wide progress');
      const close = el('button', 'back', t().common.back);
      const choices = el('div', 'choices');
      choices.append(close);
      close.addEventListener('click', () => {
        panel.remove();
        resolve();
      });

      const stairs = el('ol', 'ledges');
      ledges.forEach(({ keeper, state, level }, i) => {
        const ledge = el('li', state);
        const trial = t().story.labours.trials[keeper];
        ledge.style.setProperty('--down', String(i));
        const about = el('small');
        about.append(el('span', '', `${text.states[state]}, `), t().common.level(level));
        ledge.append(el('b', '', trial.charAt(0).toUpperCase() + trial.slice(1)), about);
        stairs.append(ledge);
      });

      const picked = el('p', 'picked', text.how);
      const chart = el('div', 'waterfall');
      const row = (name: string, from: number, points: number, worth: number, about: string) => {
        const line = el('button', worth === 100 ? 'step total' : 'step');
        line.type = 'button';
        const track = el('i', 'track');
        const bar = (kind: string, start: number, wide: number) => {
          const piece = el('i', kind);
          piece.style.left = `${start}%`;
          piece.style.width = `${wide}%`;
          return piece;
        };
        // What is left goes where it would go. You can see the next bar waiting for it.
        if (worth > points) track.append(bar('left', from + points, worth - points));
        if (points > 0) track.append(bar('got', from, points));
        track.append(bar('end', from + points, 0));
        line.append(el('span', '', name), track, el('b', '', worth === 100 ? `${points}%` : `+${points}`));
        line.setAttribute('aria-label', about);
        const tell = () => {
          picked.textContent = about;
        };
        for (const event of ['pointerenter', 'focus', 'click']) line.addEventListener(event, tell);
        chart.append(line);
      };
      for (const { id, from, points, worth, done, of } of steps) row(text.steps[id], from, points, worth, text.points(text.steps[id], text.counts[id](done, of), points, worth));
      row(text.total, 0, percent, 100, text.title(percent));
      const scale = el('div', 'scale');
      for (const at of [0, 25, 50, 75, 100]) {
        const mark = el('small', '', String(at));
        mark.style.left = `${at}%`;
        scale.append(mark);
      }
      const legend = el('div', 'legend');
      legend.append(el('i', 'got'), el('small', '', text.earned), el('i', 'left'), el('small', '', text.left));
      chart.append(scale);

      const left = t().ends;
      const list = el('ul', 'ends');
      for (const { id, done, of, left: open } of ends) {
        const where = open.length ? `${open.map(left.left).join(', ')}.${open.some(({ buried }) => buried) ? ` ${left.buried}` : ''}` : left.done[id];
        const row = el('li', open.length ? '' : 'done');
        row.append(el('b', '', left.names[id]), el('span', '', left.count(done, of)), el('small', '', where.charAt(0).toUpperCase() + where.slice(1)));
        list.append(row);
      }
      panel.append(el('p', '', `${text.title(percent)}\n${text.wild(wild)}`));
      if (ends.length) panel.append(el('h2', '', left.title), el('p', 'picked', left.note), list);
      panel.append(el('h2', '', text.chart), legend, chart, picked);
      panel.append(...(laboursSeen ? [el('h2', '', text.ledges), stairs] : [el('p', 'picked', text.unknown)]), choices);
      this.open(panel);
      close.focus({ preventScroll: true });
    });
  }

  /** One creature: its portrait, its grade, and every stat next to what is usual for its kind. */
  sheet<T = never>({ name, about, matchups, picture, grade, verdict, overall, strength, rim, rows, keys, note, legend, fresh = false }: Sheet, crew?: Crew<T>): Promise<T | undefined> {
    return new Promise((resolve) => {
      const panel = el('div', `panel menu sheet${fresh ? ' fresh' : ''}${legend ? ' crowned' : ''}`);
      const frame = el('div', 'frame');
      frame.dataset.grade = grade;
      frame.append(picture, gradeBadge(grade));
      const words = el('div', 'words');
      words.append(...(legend ? [crest()] : []), el('b', '', name), ...(legend ? [el('p', 'power', legend)] : []), el('p', '', about), el('p', 'matchups', matchups));
      const judged = el('div', 'verdict');
      judged.append(el('p', '', verdict), el('p', 'overall', overall));
      const { chart, light } = radar(rows.map(({ name, now, peak }) => ({ name, now: now / rim, peak: peak / rim })), `${strength.label} ${strength.value}. ${rows.map((row) => `${row.name} ${row.value}`).join(', ')}`);
      const might = el('div', 'might');
      const total = el('p', 'total');
      for (const each of [strength, strength.then]) if (each) total.append(el('small', '', each.label), el('b', '', String(each.value)));
      const key = el('div', 'legend');
      for (const [kind, meaning] of Object.entries(keys)) key.append(el('i', kind), el('small', '', meaning));
      const said = el('div', 'training');
      said.append(...strength.lines.map((line) => el('p', 'line', line)));
      might.append(chart, said, key);
      const table = el('div', 'stats');
      const more = el('small', 'note', note);
      rows.forEach((row, index) => {
        const line = el('button', 'stat');
        line.type = 'button';
        line.setAttribute('aria-label', `${row.name} ${row.value}. ${row.about}`);
        const tell = () => {
          more.textContent = row.about;
          light(index);
        };
        for (const event of ['pointerenter', 'focus', 'click']) line.addEventListener(event, tell);
        const bar = el('div', 'bar');
        const piece = (kind: string, from: number, to: number) => {
          const part = el('i', kind);
          part.style.left = `${Math.min(100, from * 100)}%`;
          part.style.width = `${Math.max(0, Math.min(1, to) - from) * 100}%`;
          return part;
        };
        const usual = el('u');
        usual.style.left = `${row.normal * 100}%`;
        bar.append(piece('peak', row.now, row.peak), piece('born', 0, row.born), piece('leaps', row.born, row.now), usual);
        const gift = el('span', row.gift > 0 ? 'more' : row.gift < 0 ? 'less' : '', `${row.gift > 0 ? '+' : row.gift < 0 ? '−' : '±'}${Math.abs(row.gift)}%`);
        line.append(el('span', '', row.name), bar, el('b', '', row.value), gift);
        table.append(line);
      });
      const close = el('button', 'back', fresh ? t().common.done : t().common.back);
      const choices = el('div', 'choices');
      choices.append(close);
      const summary = el('div', 'profile-summary');
      const detailButton = el('button', 'profile-toggle', t().info.showDetails);
      detailButton.type = 'button';
      detailButton.setAttribute('aria-expanded', 'false');
      detailButton.setAttribute('aria-controls', 'profile-details');
      summary.append(total, detailButton);
      const details = el('div', 'profile-details');
      details.id = 'profile-details';
      details.hidden = true;
      details.append(might, table, more);
      const toggle = () => {
        details.hidden = !details.hidden;
        detailButton.setAttribute('aria-expanded', String(!details.hidden));
        detailButton.textContent = details.hidden ? t().info.showDetails : t().info.hideDetails;
        this.root.style.setProperty('--menu', `${panel.offsetHeight}px`);
      };
      detailButton.addEventListener('click', toggle);
      let dismiss = () => {};
      const answer = (value: T | undefined) => {
        dismiss();
        panel.remove();
        resolve(value);
      };
      close.addEventListener('click', () => answer(undefined));
      panel.append(frame, words, judged, summary, details, choices);
      this.open(panel);
      if (crew) dismiss = this.lineUp(crew, panel, answer);
      this.root.style.setProperty('--menu', `${panel.offsetHeight}px`);
      close.focus({ preventScroll: true });
    });
  }

  /** A new story opens like the cover of an illustrated book. Returning saves go straight to the valley. */
  opening(): Promise<void> {
    const { call, subtitle, begin } = t().story.opening;
    const mark = el('div', 'opening-mark');
    mark.setAttribute('aria-hidden', 'true');
    mark.append(pagePortrait('lancelynx'));
    const words = el('div', 'opening-words');
    const heading = el('h1', '', 'Ferrow Valley');
    heading.id = 'opening-title';
    words.append(heading, el('p', 'opening-subtitle', subtitle), el('p', 'opening-call', call));
    return this.sheetOf('panel card opening', [mark, words], begin, heading.id);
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
      this.open(panel);
      button.focus({ preventScroll: true });
    });
  }

  /** A text that you have to copy yourself. It is already selected, so that is one press. */
  handOver(title: string, line: string, text: string, action: string): Promise<void> {
    const field = el('textarea', 'copy');
    field.value = text;
    field.readOnly = true;
    field.setAttribute('aria-label', title);
    const closed = this.sheetOf('panel card', [el('h1', '', title), el('p', '', line), field], action);
    field.focus({ preventScroll: true });
    field.select();
    return closed;
  }

  /** The other way round: a text that you bring along. Undefined if you would rather not. */
  takeIn(title: string, line: string, action: string, back: string): Promise<string | undefined> {
    return new Promise((resolve) => {
      const panel = el('div', 'panel card');
      const field = el('textarea', 'copy');
      field.spellcheck = false;
      field.setAttribute('aria-label', title);
      const [yes, no] = [el('button', '', action), el('button', 'back', back)];
      const close = (answer: string | undefined) => {
        panel.remove();
        resolve(answer);
      };
      yes.addEventListener('click', () => close(field.value));
      no.addEventListener('click', () => close(undefined));
      const foot = el('div', 'foot');
      foot.append(no, yes);
      panel.append(el('h1', '', title), el('p', '', line), field, foot);
      this.open(panel);
      field.focus({ preventScroll: true });
    });
  }

  /** One word, typed. Undefined if you would rather not. */
  ask(title: string, line: string, value: string, action: string, back: string, enterKeyHint: 'search' | 'done' = 'search'): Promise<string | undefined> {
    return new Promise((resolve) => {
      const panel = el('form', 'panel card');
      const field = el('input', 'copy word');
      Object.assign(field, { type: 'text', value, autocomplete: 'off', spellcheck: false, maxLength: LONGEST_NAME, enterKeyHint });
      field.setAttribute('aria-label', title);
      const [yes, no] = [el('button', '', action), el('button', 'back', back)];
      no.type = 'button';
      const close = (answer: string | undefined) => {
        panel.remove();
        resolve(answer);
      };
      panel.addEventListener('submit', (event) => {
        event.preventDefault();
        close(field.value.trim());
      });
      no.addEventListener('click', () => close(undefined));
      const foot = el('div', 'foot');
      foot.append(no, yes);
      panel.append(el('h1', '', title), el('p', '', line), field, foot);
      this.open(panel);
      field.focus({ preventScroll: true });
      field.select();
    });
  }

  /** Something to hold, and to look at for as long as you like. */
  paper(paper: Paper): Promise<void> {
    return this.sheetOf(`panel card paper ${paper.mark}`, drawPaper(paper), paper.button);
  }

  /** Everybody. In a game about asking, the credits are a list of answers. */
  credits(met: readonly SpeciesId[]): Promise<void> {
    const text = t().later.credits;
    const names = (all: readonly string[]) => el('p', 'names', all.join('\u00a0· '));
    const people = Object.values(NPCS).flatMap(({ name }) => (name ? [name] : []));
    return this.sheetOf('panel card paper credits', [
      el('h1', '', text.title), el('p', 'subtitle', text.subtitle),
      el('h2', '', text.verseTitle), ...text.verse.map((line) => el('p', 'verse', line)),
      el('h2', '', text.people), names(people),
      el('h2', '', text.yes), names(met.filter((id) => id !== 'lancelynx').map((id) => SPECIES[id].name)),
      el('h2', '', text.no), el('p', '', text.oxbough),
      el('h2', '', text.chosen), el('p', '', text.cat),
      el('p', 'you', text.you),
    ], text.button);
  }

  private sheetOf(className: string, content: readonly Element[], action: string, labelledBy?: string): Promise<void> {
    return new Promise((resolve) => {
      const panel = el('div', className);
      if (labelledBy) {
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-labelledby', labelledBy);
      }
      const button = el('button', '', action);
      const foot = el('div', 'foot');
      foot.append(button);
      panel.append(...content, foot);
      button.addEventListener('click', () => {
        panel.remove();
        resolve();
      });
      this.open(panel);
      button.focus({ preventScroll: true });
    });
  }

  /** How the wall is doing. Both troubles are always in sight: knowing what comes next is the whole game. */
  showNight(night: Night | undefined): void {
    this.watch.hidden = !night;
    if (!night) return;
    const text = t().later.night;
    const meter = (label: string, now: number, max: number, className: string) => {
      const row = el('div', `meter ${className}`);
      const bar = hpBar(now, max);
      row.append(el('span', '', label), bar, el('b', '', String(now)));
      return row;
    };
    const trouble = (label: string, id: Trouble) => {
      const row = el('div', 'trouble');
      row.append(el('small', '', label), tint(el('b', 'gem', text.troubles[id].name), id));
      return row;
    };
    const head = el('div', 'head');
    const stars = el('span', 'saved');
    for (let i = 0; i < MAX_GLORY; i++) stars.append(el('i', i < night.glory ? '' : 'empty'));
    head.append(el('b', '', text.hour(night.hour)), stars);
    const coming = el('div', 'coming');
    coming.append(trouble(text.now, night.now), trouble(text.next, night.next));
    this.watch.replaceChildren(head, meter(text.wall, night.wall, WALL, 'wall'), meter(text.mended, night.mended, MENDED, 'mended'), coming);
    // The list of everybody can be long, and it isn't allowed to cover up what they are needed for.
    this.root.style.setProperty('--watch', `${this.watch.offsetHeight + 14}px`);
  }

  showPlate(side: Side, creature: Creature, collection?: Status): void {
    const { name } = SPECIES[creature.species];
    const plate = this.plates[side];
    const head = el('div', 'head');
    head.append(el('b', '', name), el('span', '', t().common.level(creature.level)));
    const legend = isLegend(creature.species);
    plate.classList.toggle('crowned', legend);
    plate.replaceChildren(head, hpBar(creature.hp, statsOf(creature).hp), el('small'), ...(legend ? [crest()] : []));
    if (side === 'ally') plate.append(xpBar(creature));
    else if (collection) plate.append(el('span', `collection-status ${collection}`, t().battle.collection[collection]));
    // Whoever is still standing in the grass keeps it to themselves. How brightly they burn is all you get.
    plate.append(gradeBadge(side === 'ally' ? gradeOf(creature) : undefined));
    plate.dataset.max = String(statsOf(creature).hp);
    plate.dataset.species = creature.species;
    delete plate.dataset.says;
    plate.hidden = false;
    this.setHp(side, creature.hp);
  }

  setHp(side: Side, hp: number): void {
    const plate = this.plates[side];
    const max = Number(plate.dataset.max);
    setBar(plate.querySelector('.bar')!, hp, max);
    // Only your own side gets a number. How the other one is doing, you have to see: that is what sizing somebody up means.
    const element = plate.dataset.says ?? t().elements[SPECIES[plate.dataset.species as SpeciesId].element];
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
    (plate.querySelector('.collection-status') ?? plate.querySelector('small:not(.hint)')!).after(hint);
  }

  /** What the other side is up to, in the few fights that are about that. `says`: what it wants you to think it is. */
  showThreat(text: string | undefined, sign = '', says?: string): void {
    const plate = this.plates.wild;
    plate.querySelector('.threat')?.remove();
    if (says) plate.dataset.says = says;
    else delete plate.dataset.says;
    plate.querySelector('small:not(.hint)')!.textContent = says ?? t().elements[SPECIES[plate.dataset.species as SpeciesId].element];
    if (!text) return;
    const row = el('p', 'threat', text);
    row.style.setProperty('--sign', `path('${sign}')`);
    // Right under the health bar. On a small screen the menu covers the rest of the card, and this is what you'd miss.
    plate.querySelector('small')!.after(row);
  }

  hideBattle(): void {
    this.plates.ally.hidden = true;
    this.plates.wild.hidden = true;
  }

  /** On a narrow screen both cards hang at the top, next to each other. This is where they end, and where the fight may begin. */
  get cardsEnd(): number {
    return Math.max(...Object.values(this.plates).map((plate) => plate.offsetTop + plate.offsetHeight));
  }

  private waitFor(target: HTMLElement, onPress: () => boolean): void {
    const press = () => {
      if (!onPress()) return;
      target.removeEventListener('pointerdown', press);
      if (this.advance === press) this.advance = undefined;
    };
    target.addEventListener('pointerdown', press);
    // A phone sends a click after every tap, for pages that have never heard of fingers. By then there is somebody else under it, or a meadow.
    target.addEventListener('touchstart', noClick, { passive: false });
    this.advance = press;
  }

  private onKey(event: KeyboardEvent): void {
    const confirm = event.key === 'Enter' || event.key === ' ' || event.key.toLowerCase() === 'e';
    const menu = this.root.querySelector('.menu, .card');
    if (!menu && !this.advance) return;
    // Around and around, and never out to the buttons underneath. They are still there, but they aren't what you are looking at.
    if (event.key === 'Tab' && menu) {
      const all = [...this.root.querySelectorAll<HTMLElement>(':is(.crew, .menu, .card) :is(button, input, textarea)')].filter((one) => !one.matches(':disabled') && one.getClientRects().length > 0);
      event.preventDefault();
      event.stopImmediatePropagation();
      const at = all.indexOf(document.activeElement as HTMLElement);
      return all[(at < 0 ? 0 : at + (event.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
    }
    // Whoever is writing gets every key, including the ones that walk.
    if ((event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) && !event.target.readOnly) {
      event.stopImmediatePropagation();
      if (event.key === 'Escape') menu?.querySelector<HTMLButtonElement>('.back')?.click();
      return;
    }

    if (confirm) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (this.advance) this.advance();
      else (document.activeElement?.closest('.menu, .card, .crew') ? (document.activeElement as HTMLElement) : menu!.querySelector('button'))?.click();
      return;
    }
    const shortcut = { b: '.boost:not(:disabled)', v: '.vow', escape: '.back', backspace: '.back' }[event.key.toLowerCase()];
    if (shortcut) return menu?.querySelector<HTMLButtonElement>(shortcut)?.click();

    const way = { ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowUp: [0, -1] }[event.key];
    if (!menu || !way) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const [dx, dy] = way as [number, number];
    const buttons = [...(menu.matches('.sheet, .atlas') ? menu : (menu.querySelector('.choices') ?? menu)).querySelectorAll('button')]
      .filter((b) => !b.disabled && b.getClientRects().length > 0);
    // A page to read has hardly any buttons on it. There the arrows turn the page, until it has been turned as far as it goes.
    const ahead = dy > 0 ? menu.scrollHeight - menu.clientHeight - menu.scrollTop : menu.scrollTop;
    if (dy && buttons.length < 3 && ahead > 1) return menu.scrollBy({ top: dy * TURN });
    const now = document.activeElement as HTMLButtonElement;
    if (!buttons.includes(now)) return buttons[0]?.focus();
    // Rows are not all equally long, so this goes by what you see and not by counting. Off the end of a row, on to the next.
    const from = now.getBoundingClientRect();
    const near = buttons.flatMap((button) => {
      const to = button.getBoundingClientRect();
      const [across, down] = [to.x + to.width / 2 - from.x - from.width / 2, to.y - from.y];
      const [ahead, aside] = dx ? [across * dx, Math.abs(down)] : [down * dy, Math.abs(across)];
      return button !== now && ahead > 4 && (dx ? aside < from.height / 2 : true) ? [{ button, cost: ahead * (dy ? 4 : 1) + aside }] : [];
    }).sort((a, b) => a.cost - b.cost)[0];
    (near?.button ?? buttons[buttons.indexOf(now) + dx + dy])?.focus();
  }
}
