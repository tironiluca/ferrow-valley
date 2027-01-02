import { createHash } from 'node:crypto';
import { build, defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Everything goes into the page except for the big sheets, which are only fetched for whoever is about to fight. */
const sheetsOutside: Plugin = {
  name: 'sheets-outside',
  enforce: 'post',
  config: ({ build = {} }) => {
    build.assetsInlineLimit = (file) => !file.includes('/illustrated/');
    build.rolldownOptions = { output: { assetFileNames: ({ names }) => (names.some((name) => name.endsWith('.webp')) ? 'creatures/[name]-[hash][extname]' : '[name]-[hash][extname]') } };
  },
};

/** src/worker.ts has to know what the page looks like and what the sheets are called, so it is built last, and on its own. */
const worker: Plugin = {
  name: 'worker',
  apply: 'build',
  async writeBundle({ dir }, bundle) {
    const page = bundle['index.html'];
    if (page?.type !== 'asset') throw new Error('There is no page to keep');
    await build({
      configFile: false,
      publicDir: false,
      logLevel: 'warn',
      define: {
        __PAGE__: JSON.stringify(createHash('sha256').update(page.source).digest('hex').slice(0, 12)),
        __SHEETS__: JSON.stringify(Object.keys(bundle).filter((file) => file.startsWith('creatures/'))),
      },
      build: { outDir: dir, emptyOutDir: false, lib: { entry: 'src/worker.ts', formats: ['iife'], name: 'worker', fileName: () => 'sw.js' } },
    });
  },
};

/** A file that is opened by double-click can't be installed, and the browser complains if it says that it can. */
const notAnApp: Plugin = {
  name: 'not-an-app',
  transformIndexHtml: (html) => html.replace(/^.*rel="manifest".*\n/m, ''),
};

/*
 * `npm run build` is for a server: dist/index.html, a folder with a sheet for every creature, and sw.js, which keeps both for when there is no internet.
 * `npm run build:offline` puts those into the page as well: one big dist-offline/index.html that can be opened by double-click.
 */
export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  return {
    base: './',
    plugins: [viteSingleFile(), ...(offline ? [notAnApp] : [sheetsOutside, worker])],
    build: { outDir: offline ? 'dist-offline' : 'dist', chunkSizeWarningLimit: 4000 },
  };
});
