import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const HOME = 'https://valley.test/ferrow-valley/';
const OBOA = `${HOME}creatures/oboa-1.webp`, LYNX = `${HOME}creatures/lancelynx-1.webp`, GONE = `${HOME}creatures/oboa-0.webp`;

describe('the worker that keeps the game', () => {
  /** What the browser would do: a few boxes with names, and a line that can be cut. */
  let boxes: Map<string, Map<string, string>>;
  let asked: { url: string; cache: string | undefined }[];
  let online: boolean;
  let missing: Set<string>;
  let heard: Map<string, (event: unknown) => void>;
  let calls: string[];

  const box = (name: string) => {
    const kept = boxes.get(name) ?? new Map<string, string>();
    boxes.set(name, kept);
    const put = async (url: string, response: Response) => void kept.set(url, await response.text());
    return {
      put,
      keys: async () => [...kept.keys()].map((url) => ({ url })),
      match: async (url: string) => (kept.has(url) ? new Response(kept.get(url)) : undefined),
      delete: async ({ url }: { url: string }) => kept.delete(url),
      add: async (request: { url: string; cache?: string }) => {
        const response = await fetch(request as Request);
        if (!response.ok) throw new TypeError('Request failed');
        await put(request.url, response);
      },
    };
  };
  const wake = async (page: string, sheets: readonly string[]) => {
    heard = new Map();
    vi.stubGlobal('self', {
      registration: { scope: HOME }, clients: { claim: async () => void calls.push('claim') }, skipWaiting: async () => void calls.push('skipWaiting'),
      addEventListener: (type: string, listener: (event: unknown) => void) => heard.set(type, listener),
    });
    vi.stubGlobal('__PAGE__', page);
    vi.stubGlobal('__SHEETS__', sheets);
    vi.resetModules();
    await import('../src/worker.ts');
  };
  /** Sends it an event and waits for everything it said to wait for. Undefined if it kept out of it. */
  const send = async (type: string, event: object = {}): Promise<string | undefined> => {
    const waiting: unknown[] = [];
    let answer: Promise<Response> | undefined;
    heard.get(type)!({ ...event, waitUntil: (task: unknown) => waiting.push(task), respondWith: (response: Promise<Response>) => (answer = response) });
    const text = await (await answer)?.text();
    await Promise.all(waiting);
    return text;
  };
  const open = (url: string) => send('fetch', { request: { method: 'GET', mode: 'navigate', url } });
  const draw = (url: string, cache = 'force-cache') => send('fetch', { request: { method: 'GET', mode: 'cors', url, cache } });
  const settle = async () => { await send('install'); await send('activate'); };
  const kept = () => [...boxes].map(([name, contents]) => [name, ...contents.keys()]);

  beforeEach(async () => {
    boxes = new Map();
    asked = [];
    calls = [];
    online = true;
    missing = new Set();
    vi.stubGlobal('Request', class { constructor(url: string, init: object) { Object.assign(this, { url, ...init }); } });
    vi.stubGlobal('fetch', async (from: string | { url: string; cache?: string }, init?: { cache?: string }) => {
      const url = typeof from === 'string' ? from : from.url;
      asked.push({ url, cache: init?.cache ?? (typeof from === 'string' ? undefined : from.cache) });
      if (!online) throw new TypeError('Failed to fetch');
      return missing.has(url) ? new Response('', { status: 404 }) : new Response(`from the server: ${url}`);
    });
    vi.stubGlobal('caches', {
      open: async (name: string) => box(name), keys: async () => [...boxes.keys()], delete: async (name: string) => boxes.delete(name),
      match: async (url: string, { cacheName }: { cacheName: string }) => (boxes.has(cacheName) ? box(cacheName).match(url) : undefined),
    });
    await wake('one', ['creatures/oboa-1.webp', 'creatures/lancelynx-1.webp']);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('opens the game without internet, in whatever language the address asks for', async () => {
    await settle();
    expect(calls).toEqual(['skipWaiting', 'claim']);
    online = false;
    for (const way of ['', '?lang=it', 'index.html']) expect(await open(HOME + way), way).toContain('from the server');
  });

  it('never takes the page from a cache on the way, because it would keep it', async () => {
    await send('install');
    expect(asked).toEqual([{ url: `${HOME}?page=one`, cache: 'no-store' }]);
  });

  it('does not move in with half a page', async () => {
    missing.add(`${HOME}?page=one`);
    await expect(send('install')).rejects.toThrow('404');
    expect(calls).toEqual([]);
  });

  it('keeps out of everything that is not the game', async () => {
    await settle();
    asked = [];
    for (const url of [`${HOME}third-party-licenses.txt`, 'https://valley.test/', 'https://valley.test/another-game/']) expect(await open(url), url).toBeUndefined();
    expect(await draw(`${HOME}preview.png`)).toBeUndefined();
    expect(await send('fetch', { request: { method: 'POST', mode: 'navigate', url: HOME } })).toBeUndefined();
    expect(asked).toEqual([]);
  });

  it('remembers every creature it has seen, and asks again if one was broken', async () => {
    await settle();
    asked = [];
    await draw(OBOA);
    online = false;
    expect(await draw(OBOA)).toContain('oboa');
    expect(asked).toHaveLength(1);
    await expect(draw(LYNX)).rejects.toThrow();
    online = true;
    boxes.get('ferrow-valley.sheets')!.set(OBOA, 'half an owl');
    expect(await draw(OBOA)).toBe('half an owl');
    expect(await draw(OBOA, 'reload')).toContain('from the server');
    expect(await draw(OBOA)).toContain('from the server');
  });

  it('does not remember that somebody was missing', async () => {
    await settle();
    missing.add(OBOA);
    await draw(OBOA);
    missing.clear();
    expect(await draw(OBOA)).toContain('oboa');
  });

  it('packs everybody who is not here yet, and goes on from there after an interruption', async () => {
    await settle();
    missing.add(LYNX);
    await send('message', { data: 'pack' });
    expect([...boxes.get('ferrow-valley.sheets')!.keys()]).toEqual([OBOA]);
    missing.clear();
    asked = [];
    await Promise.all([send('message', { data: 'pack' }), send('message', { data: 'pack' })]);
    expect(asked.map(({ url }) => url)).toEqual([LYNX]);
    online = false;
    for (const url of [OBOA, LYNX]) expect(await draw(url), url).toBeDefined();
  });

  it('makes room for the next version, and leaves everybody else alone', async () => {
    boxes.set('another-game.page.one', new Map([['x', 'y']]));
    boxes.set('ferrow-valley.sheets', new Map([[GONE, 'an old drawing'], [LYNX, 'still the same']]));
    await settle();
    await wake('two', ['creatures/oboa-1.webp', 'creatures/lancelynx-1.webp']);
    await settle();
    expect(kept()).toEqual([['another-game.page.one', 'x'], ['ferrow-valley.sheets', LYNX], ['ferrow-valley.page.two', HOME]]);
  });
});

describe('moving in', () => {
  const settleIn = async (how: { standalone?: boolean; saveData?: boolean; refuses?: boolean }) => {
    const posted: string[] = [], later = new Map<string, () => void>(), persist = vi.fn(async () => true);
    vi.stubEnv('PROD', true);
    vi.stubGlobal('matchMedia', () => ({ matches: how.standalone ?? false }));
    vi.stubGlobal('addEventListener', (type: string, listener: () => void) => later.set(type, listener));
    vi.stubGlobal('navigator', {
      connection: { saveData: how.saveData ?? false }, storage: { persist },
      get serviceWorker() {
        if (how.refuses) throw new DOMException('The context is sandboxed', 'SecurityError');
        return { register: async () => {}, ready: Promise.resolve({ active: { postMessage: (text: string) => posted.push(text) } }) };
      },
    });
    vi.resetModules();
    await (await import('../src/install.ts')).settleIn();
    return { posted, persist, install: () => later.get('appinstalled')?.() };
  };
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('leaves a visitor in peace until they install it', async () => {
    const { posted, persist, install } = await settleIn({});
    expect([posted, persist.mock.calls]).toEqual([[], []]);
    install();
    expect(posted).toEqual(['pack']);
    expect(persist).toHaveBeenCalledOnce();
  });

  it('brings everybody along for whoever opens it from a home screen, unless they save data', async () => {
    expect((await settleIn({ standalone: true })).posted).toEqual(['pack']);
    const { posted, persist } = await settleIn({ standalone: true, saveData: true });
    expect(posted).toEqual([]);
    expect(persist).toHaveBeenCalledOnce();
  });

  it('is not a problem where it is not allowed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(settleIn({ refuses: true })).resolves.toBeDefined();
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe('what the phone is told', () => {
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));
  const manifest = JSON.parse(read('public/manifest.webmanifest').toString()) as Record<string, string> & Record<'icons' | 'screenshots', { src: string; sizes: string; purpose?: string }[]>;

  it('has every picture, in the size that it says', () => {
    for (const { src, sizes } of [...manifest.icons, ...manifest.screenshots]) {
      const header = read(`public/${src}`);
      expect(`${header.readUInt32BE(16)}x${header.readUInt32BE(20)}`, src).toBe(sizes);
    }
    expect(manifest.icons.filter(({ purpose }) => purpose !== 'maskable').map(({ sizes }) => sizes)).toEqual(['192x192', '512x512']);
    expect(manifest.icons.some(({ purpose }) => purpose === 'maskable')).toBe(true);
  });

  it('stays in its own folder, and has the colour of the page', () => {
    // No id: on GitHub Pages every game of the same person would get the same one.
    expect(manifest).toMatchObject({ start_url: './', scope: './', display: 'standalone' });
    expect(manifest).not.toHaveProperty('id');
    expect(read('index.html').toString()).toContain(`<meta name="theme-color" content="${manifest.theme_color}" />`);
  });
});
