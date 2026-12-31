import type Phaser from 'phaser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cellSizeOf, ILLUSTRATED_SPECIES, STAMPS } from '../src/art/illustrationFrames.ts';
import { ACTION_ATLAS_LIMIT } from '../src/art/illustrationCache.ts';
import type { SpeciesId } from '../src/core/types.ts';

/** Everything a browser would do: it remembers what it was asked for, and how. */
let asked: { who: string; cache: RequestCache | undefined; priority: string | undefined }[];
/** What goes wrong for whom. */
let trouble: Map<string, 'missing' | 'never' | 'offline'>;
const nameOf = (url: string) => /([a-z]+)[^/]*\.webp/.exec(url)![1]!;
const sheets = () => asked.map(({ who }) => who);
/** Which way round everything was painted, and nothing else. */
const canvas = () => {
  let way = 1;
  const painted: number[] = [];
  const ctx = {
    translate() {}, clearRect() {}, scale: (x: number) => { way *= x; }, setTransform: () => { way = 1; }, drawImage: () => { painted.push(way); },
    getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }),
  };
  return { width: 0, height: 0, painted, getContext: () => ctx };
};
const load = async () => {
  vi.resetModules();
  return import('../src/art/illustrations.ts');
};

beforeEach(() => {
  asked = [];
  trouble = new Map();
  vi.stubGlobal('fetch', async (url: string, { cache, priority }: RequestInit = {}) => {
    // Not everywhere, but claude.ai does this, and then there was nobody left but the procedural creatures.
    if (url.startsWith('data:')) throw new TypeError('Refused to connect');
    const who = nameOf(url), wrong = trouble.get(who);
    asked.push({ who, cache, priority });
    if (wrong === 'never') return new Promise(() => {});
    if (wrong === 'offline') throw new TypeError('Failed to fetch');
    return { ok: !wrong, status: wrong ? 404 : 200, blob: async () => ({ who }) };
  });
  vi.stubGlobal('createImageBitmap', async (blob: Blob | { who: string }) =>
    blob instanceof Blob ? { width: STAMPS.width, height: STAMPS.height, close() {} } : { width: 3 * cellSizeOf(blob.who as SpeciesId), height: 3 * cellSizeOf(blob.who as SpeciesId), close() {} });
  vi.stubGlobal('HTMLImageElement', class {});
  vi.stubGlobal('document', { createElement: canvas });
  vi.stubGlobal('navigator', {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the big drawings', () => {
  it('opens the game with a stamp of everybody, and without a single big sheet', async () => {
    const art = await load();
    await art.prepareIllustrations();
    expect(asked).toEqual([]);
    for (const id of ILLUSTRATED_SPECIES) {
      expect(art.hasIllustration(id), id).toBe(true);
      expect(art.isSharp(id), id).toBe(false);
      expect(art.illustrationCanvas(id, 'rest', false, 4), id).toBeDefined();
    }
    expect(art.illustrationCanvas('lancelynx', 'strike', false, 4)).toBeUndefined();
  });

  it('fetches whoever is about to fight, once, and nobody else', async () => {
    const art = await load();
    await Promise.all([art.prepareIllustrationActions(['lancelynx', 'ragnarook']), art.loadIllustration('ragnarook')]);
    expect(sheets().sort()).toEqual(['lancelynx', 'ragnarook']);
    expect(art.isSharp('ragnarook')).toBe(true);
    expect(art.illustrationCanvas('ragnarook', 'strike', false, 4)).toBeDefined();
    await art.prepareIllustrationActions(['lancelynx', 'ragnarook']);
    expect(sheets()).toHaveLength(2);
  });

  it('keeps the stamp if a sheet does not arrive, and asks the server and not the cache the next time', async () => {
    const art = await load();
    for (const wrong of ['missing', 'offline'] as const) {
      trouble.set('oboa', wrong);
      await art.prepareIllustrationActions(['oboa']);
      expect(art.isSharp('oboa')).toBe(false);
      expect(art.illustrationCanvas('oboa', 'rest', false, 4)).toBeDefined();
    }
    trouble.clear();
    await art.prepareIllustrationActions(['oboa']);
    expect(art.isSharp('oboa')).toBe(true);
    expect(asked.filter(({ who }) => who === 'oboa').slice(1).map(({ cache }) => cache)).toEqual(['reload', 'reload']);
  });

  it('never lets a fight wait for ever', async () => {
    const art = await load();
    await art.prepareIllustrations();
    vi.useFakeTimers();
    trouble.set('oboa', 'never');
    let begun = false;
    void art.prepareIllustrationActions(['oboa', 'lancelynx']).then(() => (begun = true));
    await vi.advanceTimersByTimeAsync(4000);
    expect(begun).toBe(false);
    await vi.advanceTimersByTimeAsync(2000);
    expect(begun).toBe(true);
    expect(art.isSharp('lancelynx')).toBe(true);
  });

  it('paints whoever is already on stage once more when the sheet arrives', async () => {
    const art = await load(), { battler } = await import('../src/art/textures.ts');
    const hung = new Map<string, { done: string[]; painted: number[] }>();
    const textures = {
      exists: (key: string) => hung.has(key),
      get: (key: string) => hung.get(key),
      addCanvas: (key: string, { painted, getContext }: ReturnType<typeof canvas>) => {
        const done: string[] = [];
        const texture = { done, painted, getContext, refresh: () => (done.push('refresh'), texture), setFilter: () => (done.push('smooth'), texture) };
        hung.set(key, texture);
        return texture;
      },
    };
    const stage = (id: SpeciesId) => hung.get(battler({ textures } as unknown as Phaser.Scene, id, true))!;
    trouble.set('oboa', 'missing');
    await art.prepareIllustrationActions(['oboa', 'lancelynx']);
    trouble.clear();
    const late = stage('oboa'), punctual = stage('lancelynx');
    expect(late.done).toEqual(['smooth']);
    await vi.waitFor(() => expect(late.done).toEqual(['smooth', 'refresh', 'smooth']));
    // Mirrored the first time. The second time it is a copy of a picture that already looks the right way.
    expect(late.painted).toEqual([-1, 1]);
    expect(stage('oboa')).toBe(late);
    expect(punctual.done).toEqual(['smooth']);
  });

  it('downloads whoever could come next in the background, unless the player saves data', async () => {
    let art = await load();
    art.warmIllustrations(['lancelynx', 'oboa', 'lancelynx']);
    art.warmIllustrations(['oboa']);
    await vi.waitFor(() => expect(sheets()).toEqual(['lancelynx', 'oboa']));
    expect(asked.every(({ priority }) => priority === 'low')).toBe(true);
    expect(art.illustrationMemoryStats().actionAtlases).toBe(0);
    asked = [];
    vi.stubGlobal('navigator', { connection: { saveData: true } });
    art = await load();
    art.warmIllustrations(['lancelynx']);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(asked).toEqual([]);
  });

  it('closes the eyes of a crowd on the map without pushing out the two that fight', async () => {
    const art = await load(), crowd = ILLUSTRATED_SPECIES.slice(10, 20);
    await art.prepareIllustrationActions(['lancelynx', 'ragnarook']);
    expect(crowd.map(art.hasBlink)).toEqual(crowd.map(() => false));
    await vi.waitFor(() => expect(crowd.every(art.hasBlink)).toBe(true));
    expect(art.isSharp('lancelynx') && art.isSharp('ragnarook')).toBe(true);
    expect(art.illustrationMemoryStats()).toMatchObject({ stamps: ILLUSTRATED_SPECIES.length, blinks: 10, actionAtlases: 2, actionLimit: ACTION_ATLAS_LIMIT });
    expect(art.illustrationCanvas(crowd[0]!, 'blink', false, 2)).toBeDefined();
    expect(sheets()).toHaveLength(12);
  });
});
