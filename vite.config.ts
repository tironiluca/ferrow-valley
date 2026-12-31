import { defineConfig, type Plugin } from 'vite';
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

/*
 * `npm run build` is for a server: dist/index.html, and a folder with a sheet for every creature.
 * `npm run build:offline` puts those into the page as well: one big dist-offline/index.html that can be opened by double-click.
 */
export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  return {
    base: './',
    plugins: [viteSingleFile(), !offline && sheetsOutside],
    build: { outDir: offline ? 'dist-offline' : 'dist', chunkSizeWarningLimit: 4000 },
  };
});
