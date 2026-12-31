import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ELEMENT_COLOURS } from '../src/art/colour.ts';
import { ELEMENTS } from '../src/core/types.ts';
import { ELEMENT_SIGNS } from '../src/ui/signs.ts';

const css = readFileSync('src/ui/ui.css', 'utf8');
const sources = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.ts')).map((file) => ({ file: file.replaceAll('\\', '/'), code: readFileSync(join('src', file), 'utf8') }));

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Rgb;
const light = (colour: Rgb): number => {
  const [r, g, b] = colour.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** As in WCAG 2: 1 is invisible, 21 is black on white, and 4.5 is what small text needs. */
const contrast = (a: Rgb, b: Rgb): number => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
const variable = (name: string): Rgb => rgb(new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(css)![1]!);
const coloursIn = (text: string): Rgb[] => [...text.matchAll(/#[0-9a-f]{6}/g)].map(([hex]) => rgb(hex));
const WHITE = rgb('#ffffff');

describe('reading', () => {
  // The lightest part of a window is the hardest one to read on.
  const windows = [...coloursIn(/--window: ([^;]+);/.exec(css)![1]!), variable('solid')];

  it('knows black from white', () => {
    expect(contrast(rgb('#000000'), WHITE)).toBeCloseTo(21, 5);
    expect(windows).toHaveLength(4);
  });
  it('can be done on every window, in every colour that words come in', () => {
    for (const name of ['light', 'faint', 'gold', 'good', 'bad']) for (const window of windows) expect(contrast(variable(name), window), name).toBeGreaterThanOrEqual(4.5);
  });
  it('can be done with the names of the elements, on the pale rows of their table', () => {
    const pale = parseInt(/\.chart \.row \{[^}]*background: #ffffff([0-9a-f]{2})/.exec(css)![1]!, 16) / 255;
    const rows = windows.map((window) => window.map((v) => 255 * pale + v * (1 - pale)) as unknown as Rgb);
    const share = Number(/\.gem \{[^}]*color-mix\(in srgb, var\(--element\) (\d+)%, #fff\)/.exec(css)![1]) / 100;
    for (const id of ELEMENTS) {
      const words = rgb(ELEMENT_COLOURS[id]).map((v) => v * share + 255 * (1 - share)) as unknown as Rgb;
      for (const row of rows) expect(contrast(words, row), id).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('can be done on the button that you are about to press, and on the green ones', () => {
    // One colour with some of the window showing through, on the lightest part of it.
    const glows = [...css.matchAll(/linear-gradient\((#[0-9a-f]{6})([0-9a-f]{2}), #(?:ffcf5a26|3fae6a33)\)/g)];
    expect(glows).toHaveLength(5);
    for (const [, hex, alpha] of glows) {
      const share = parseInt(alpha!, 16) / 255;
      const behind = rgb(hex!).map((v, i) => v * share + windows[0]![i]! * (1 - share)) as unknown as Rgb;
      expect(contrast(variable('light'), behind)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('can be done on the red buttons', () => {
    for (const rule of [/\.tools \.hot \{([^}]+)\}/, /#ui \.press \{[^}]*background: ([^;]+);/]) {
      const reds = coloursIn(rule.exec(css)![1]!);
      expect(reds.length).toBeGreaterThan(1);
      for (const red of reds) expect(contrast(WHITE, red)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('never takes a magnifying glass', () => {
    const sizes = [...css.matchAll(/font-size: ([\d.]+)px/g)].map(([, size]) => Number(size));
    expect(sizes.length).toBeGreaterThan(5);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
  });
});

describe('the elements', () => {
  it('have a shape each, and not only a colour', () => {
    expect(Object.keys(ELEMENT_SIGNS).sort()).toEqual([...ELEMENTS].sort());
    expect(new Set(Object.values(ELEMENT_SIGNS)).size).toBe(ELEMENTS.length);
    for (const sign of Object.values(ELEMENT_SIGNS)) expect(sign).toMatch(/^M[-\d.\sMmLlHhVvCcSsQqTtAaZz]+z$/i);
  });
  it('show it wherever they show the colour', () => {
    expect(css).toMatch(/\.choices \.element::before, \.gem::before \{[^}]*clip-path: var\(--sign\)/);
    expect(sources.find(({ file }) => file === 'ui/dom.ts')!.code).toContain("setProperty('--sign'");
  });
});

describe('movement', () => {
  const only = (pattern: RegExp): string[] => sources.filter(({ code }) => pattern.test(code)).map(({ file }) => file);

  it('is asked about in one place only', () => {
    expect(only(/prefers-reduced-motion/)).toEqual(['motion.ts']);
    expect(css).not.toContain('prefers-reduced-motion');
  });
  it('has one way to shake the picture and one to light it up, and both of them ask first', () => {
    expect(only(/cameras\.main\.(shake|flash)\(/)).toEqual(['scenes/screen.ts']);
    const { code } = sources.find(({ file }) => file === 'scenes/screen.ts')!;
    for (const line of code.split('\n').filter((l) => /cameras\.main\.(shake|flash)\(/.test(l))) expect(line).toContain('if (!calm())');
  });
  it('is never left to the clock alone', () => {
    // Whatever goes by the time of the frame has to ask as well, or it goes on for ever.
    const { code } = sources.find(({ file }) => file === 'scenes/OverworldScene.ts')!;
    const update = code.slice(code.indexOf('override update(now'), code.indexOf('\n  }\n', code.indexOf('override update(now')));
    expect(update).toContain('const flow = calm() ? 0 : now;');
    expect(update).not.toMatch(/fall\(now\)|now \/ WHEEL_MS/);
  });
  it('stops for every animation in the stylesheet', () => {
    const still = /\.calm :is\((.+)\) \{ animation: none; \}/.exec(css)![1]!.split(', ');
    for (const [, selectors] of css.matchAll(/^([^@\n{}]+) \{[^}\n]*\banimation: (?!none)/gm)) {
      for (const selector of selectors!.split(', ')) expect(still.map((one) => one.replaceAll(' > ', ' ')), selector).toContain(selector.replaceAll(' > ', ' '));
    }
  });
});

describe('the switch for it', () => {
  let device = false;
  let changed: () => void = () => {};
  const kept = new Map<string, string>();
  const classes = new Set<string>();
  const load = async () => {
    vi.resetModules();
    const motion = await import('../src/motion.ts');
    motion.loadMotion();
    return motion;
  };
  beforeEach(() => {
    device = false;
    kept.clear();
    classes.clear();
    vi.stubGlobal('matchMedia', () => ({ get matches() { return device; }, addEventListener: (_: string, then: () => void) => { changed = then; } }));
    vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) });
    vi.stubGlobal('document', { documentElement: { classList: { toggle: (name: string, on: boolean) => void (on ? classes.add(name) : classes.delete(name)) } } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('does what the device says until somebody touches it', async () => {
    const { calm } = await load();
    expect([calm(), classes.has('calm')]).toEqual([false, false]);
    device = true;
    changed();
    expect([calm(), classes.has('calm')]).toEqual([true, true]);
  });
  it('wins over the device both ways, and is still there tomorrow', async () => {
    for (const less of [true, false]) {
      device = !less;
      (await load()).saveMotion(less);
      expect(classes.has('calm')).toBe(less);
      const tomorrow = await load();
      expect([tomorrow.calm(), classes.has('calm')]).toEqual([less, less]);
    }
  });
  it('works without anywhere to write it down', async () => {
    const no = () => { throw new Error('no storage'); };
    vi.stubGlobal('localStorage', { getItem: no, setItem: no });
    const { calm, saveMotion } = await load();
    expect(calm()).toBe(false);
    saveMotion(true);
    expect([calm(), classes.has('calm')]).toEqual([true, true]);
  });
});

describe('one key', () => {
  // A menu that opens while the browser is still busy with a key gets the focus, and then the same key presses its first answer.
  // That is how you could begin the last night by walking up to somebody and saying hello.
  it('says hello, and does not answer as well', () => {
    const world = sources.find(({ file }) => file === 'scenes/OverworldScene.ts')!.code;
    const handler = /for \(const key of \['SPACE', 'ENTER', 'E'\]\)[\s\S]*?\n {4}\}\);/.exec(world)?.[0] ?? '';
    expect(handler).toContain('event.preventDefault()');
    expect(handler.indexOf('event.preventDefault()')).toBeLessThan(handler.indexOf('this.interact('));
    // The buttons in the corner are pressed with the same keys, and they have to go on working.
    expect(handler).toContain('event.target instanceof HTMLButtonElement');
  });
});
