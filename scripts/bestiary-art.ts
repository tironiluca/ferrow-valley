import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BATTLERS } from '../src/art/battlers.ts';
import { render } from '../src/art/sculpt.ts';
import { frameCell, illustrationPath, ILLUSTRATED_SIZE } from '../src/art/illustrationFrames.ts';
import type { SpeciesId } from '../src/core/types.ts';
import { SPECIES } from '../src/data/creatures.ts';

const directory = new URL('../docs/images/bestiary/', import.meta.url);
const ids = Object.keys(SPECIES) as SpeciesId[];
// The same resolution as stamp() in src/art/textures.ts, with lossless WebP.
const DETAIL = 2;

export const digest = (data: Uint8Array): string => createHash('sha256').update(data).digest('hex');

/** Sines and cosines differ in the last digit from one version of Node to the next, and nobody can see a millionth of a pixel. */
export const steadyJson = (value: unknown): string =>
  JSON.stringify(value, (_, v: unknown) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));

/** Fingerprint the portrait renderer and its actual species drawings, not unrelated balance changes. */
export function portraitSource() {
  const sources = ['src/art/sculpt.ts', 'src/art/colour.ts', 'src/art/battlers.ts', ...readdirSync(new URL('../src/art/battlers/', import.meta.url)).filter(p => p.endsWith('.ts')).sort().map(p => 'src/art/battlers/' + p)];
  const hash = createHash('sha256');
  for (const source of sources) hash.update(source).update(readFileSync(new URL('../' + source, import.meta.url)));
  hash.update(readFileSync(new URL('../src/art/illustrationFrames.ts', import.meta.url)));
  for (const id of ids) {
    const path = illustrationPath(id);
    if (path) hash.update(readFileSync(new URL('../' + path, import.meta.url)));
  }
  // Stage and legendary status affect the expression rendered by BATTLERS.
  for (const id of ids) hash.update(steadyJson([id, BATTLERS[id]]));
  return hash.digest('hex');
}

export function exportBestiaryArt() {
  mkdirSync(directory, { recursive: true });
  const portraits: Record<string, string> = {};
  // Keep the encoder outside the game/browser bundle and its dependencies.
  const encoder = spawnSync('magick', ['-version']).status === 0 ? 'magick' : 'convert';
  for (const id of ids) {
    const target = new URL(id + '.webp', directory);
    const path = illustrationPath(id);
    const size = Math.round(ILLUSTRATED_SIZE * DETAIL / 4);
    const { x, y, size: full } = frameCell('rest');
    const result = path
      ? spawnSync(encoder, [fileURLToPath(new URL('../' + path, import.meta.url)), '-crop', `${full}x${full}+${x}+${y}`, '+repage', '-resize', `${size}x${size}`, '-define', 'webp:lossless=true', fileURLToPath(target)])
      : (() => {
        const { size, pixels } = render(BATTLERS[id], false, DETAIL);
        return spawnSync(encoder, ['-size', size + 'x' + size, '-depth', '8', 'rgba:-', '-define', 'webp:lossless=true', fileURLToPath(target)], { input: Buffer.from(pixels) });
      })();
    if (result.status !== 0) throw new Error('ImageMagick with WebP support is required: ' + (result.error ?? result.stderr.toString()));
    portraits[id] = digest(readFileSync(target));
  }
  writeFileSync(new URL('manifest.json', directory), JSON.stringify({ source: portraitSource(), detail: DETAIL, portraits }, null, 2) + '\n');
  console.log(`Rendered ${ids.length} current bestiary portraits.`);
}

if (import.meta.main ?? process.argv[1]?.endsWith('bestiary-art.ts')) exportBestiaryArt();
