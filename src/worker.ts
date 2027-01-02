/// <reference lib="webworker" />
/*
 * What stands between the game and the internet, so that the game still opens when there is none. It becomes dist/sw.js, and it is a program
 * of its own: it runs without a page, and it can't import anything from the game without putting a second copy of it in here.
 *
 * It keeps two things. The page, with everything in it, belongs to one version. The big sheets have their contents in their names, so they
 * stay from one version to the next for as long as somebody still uses them.
 */
declare const self: ServiceWorkerGlobalScope;
/** Both are filled in by vite.config.ts. That also makes this file a different one with every new page, and that is how a browser notices. */
declare const __PAGE__: string;
declare const __SHEETS__: readonly string[];

/** Where the game lives. Other things may live at the same address, one folder further, and they are none of our business. */
const HOME = self.registration.scope;
const PAGES = 'ferrow-valley.page.', PAGE = PAGES + __PAGE__, SHEETS = 'ferrow-valley.sheets';
const sheets: ReadonlySet<string> = new Set(__SHEETS__.map((path) => new URL(path, HOME).href));

/** Asked for under a name that nobody has used before. Otherwise somebody on the way could hand us the page from before, and we would keep it. */
async function keepPage(): Promise<void> {
  const response = await fetch(`${HOME}?page=${__PAGE__}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${response.status} for the page`);
  await (await caches.open(PAGE)).put(HOME, response);
}

async function tidy(): Promise<void> {
  const old = (await caches.keys()).filter((name) => name.startsWith(PAGES) && name !== PAGE);
  await Promise.all(old.map((name) => caches.delete(name)));
  const cache = await caches.open(SHEETS);
  await Promise.all((await cache.keys()).filter(({ url }) => !sheets.has(url)).map((sheet) => cache.delete(sheet)));
}

const page = async (request: Request): Promise<Response> =>
  (await caches.match(HOME, { cacheName: PAGE, ignoreVary: true })) ?? fetch(request);

async function sheet(event: FetchEvent): Promise<Response> {
  const { request } = event, cache = await caches.open(SHEETS);
  // The game says `reload` if what it got was broken. Then it must not get the same thing again. See art/illustrations.ts.
  const known = request.cache === 'reload' ? undefined : await cache.match(request.url, { ignoreVary: true });
  if (known) return known;
  const response = await fetch(request);
  // No room is not a reason to have no creature.
  if (response.ok) event.waitUntil(cache.put(request.url, response.clone()).catch(() => undefined));
  return response;
}

let packing: Promise<void> | undefined;
/** All the sheets that aren't here yet, one after the other. Whatever stops it, the next time it goes on from there. */
async function pack(): Promise<void> {
  const cache = await caches.open(SHEETS), here = new Set((await cache.keys()).map(({ url }) => url));
  for (const address of sheets) if (!here.has(address)) await cache.add(new Request(address, { cache: 'force-cache', priority: 'low' }));
}

// Nobody has to wait for the old one to leave: a page that is open has everything in it, and never asks for itself again.
self.addEventListener('install', (event) => event.waitUntil(keepPage().then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil(tidy().then(() => self.clients.claim())));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const { origin, pathname } = new URL(request.url), address = origin + pathname;
  if (request.mode === 'navigate' && (address === HOME || address === `${HOME}index.html`)) event.respondWith(page(request));
  else if (sheets.has(address)) event.respondWith(sheet(event));
});

self.addEventListener('message', (event) => {
  if (event.data === 'pack') event.waitUntil((packing ??= pack().catch(() => undefined).finally(() => (packing = undefined))));
});

// Without this, TypeScript takes it for a part of the page, where `self` is a window.
export {};
