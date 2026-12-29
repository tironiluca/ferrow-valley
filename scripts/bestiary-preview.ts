import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import type { SpeciesId } from '../src/core/types.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { cellSizeOf, frameCell, illustrationPath, type IllustrationPose } from '../src/art/illustrationFrames.ts';

const PAGE = '#f2ecdc', INK = '#473b35';
function command(name: string, args: string[]): Buffer {
  const result = spawnSync(name, args, { maxBuffer: 32 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`${name}: ${result.error ?? result.stderr.toString()}`);
  return result.stdout;
}
const magick = (args: string[]) => command('magick', args);
const title = (id: SpeciesId) => SPECIES[id].name;

/** Review actual registered game cells, never regenerate the artist's drawing for a documentation image. */
export function previewBatch(base: string, prefix: string, ids: readonly SpeciesId[]): void {
  if (!/^[a-z0-9-]+$/.test(prefix) || !ids.length || ids.length > 18 || new Set(ids).size !== ids.length) {
    throw new Error('Provide a lowercase output prefix and 1–18 distinct illustrated species.');
  }
  for (const id of ids) {
    if (!illustrationPath(id) || !existsSync(illustrationPath(id)!)) throw new Error(`Missing illustrated atlas: ${id}`);
  }
  const temp = mkdtempSync(resolve('.bestiary-preview-'));
  const output = resolve('docs/images', prefix);
  const columns = Math.min(ids.length > 12 ? 5 : ids.length > 6 ? 4 : 3, ids.length);
  const tile = `${columns}x`;
  const label = (text: string, width: number, height: number, size = 17): string[] =>
    ['-size', `${width}x${height}`, '-background', PAGE, '-fill', INK, '-font', 'DejaVu-Sans', '-pointsize', String(size), '-gravity', 'center', `label:${text}`];
  const crop = (id: SpeciesId, pose: IllustrationPose, px: number, target: string) => {
    const { x, y, size } = frameCell(pose, cellSizeOf(id));
    magick([illustrationPath(id)!, '-crop', `${size}x${size}+${x}+${y}`, '+repage', '-resize', `${px}x${px}`, '-background', PAGE, '-alpha', 'remove', '-alpha', 'off', target]);
    return target;
  };
  try {
    const comparisons: string[] = [], poses: string[] = [];
    for (const id of ids) {
      const old = join(temp, `${id}-old.webp`), before = join(temp, `${id}-before.png`);
      const after = crop(id, 'rest', 144, join(temp, `${id}-rest.png`));
      writeFileSync(old, command('git', ['show', `${base}:docs/images/bestiary/${id}.webp`]));
      magick([old, '-resize', '144x144', '-gravity', 'center', '-background', PAGE, '-extent', '144x144', '-alpha', 'remove', '-alpha', 'off', before]);
      const compare = join(temp, `${id}-compare.png`);
      magick(['(', ...label(title(id), 288, 30, 18), ')', '(', before, after, '+append', ')', '(', '(', ...label('Before', 144, 24), ')', '(', ...label('After', 144, 24), ')', '+append', ')', '-append', compare]);
      comparisons.push(compare);
      const sheet = join(temp, `${id}-poses.png`), panel = join(temp, `${id}-pose-panel.png`);
      magick([illustrationPath(id)!, '-resize', '336x336', '-background', PAGE, '-alpha', 'remove', '-alpha', 'off', sheet]);
      magick(['(', ...label(title(id), 336, 30, 18), ')', sheet, '-append', panel]);
      poses.push(panel);
    }
    const contact = (panels: string[], file: string) => magick(['montage', ...panels, '+set', 'label', '-tile', tile, '-geometry', '+7+7', '-background', PAGE, '-quality', '90', file]);
    contact(comparisons, `${output}-comparison.webp`);
    contact(poses, `${output}-poses.webp`);
    const sequence: IllustrationPose[] = ['rest', 'step-left', 'passing', 'step-right', 'passing'];
    const frames = sequence.map((pose, i) => {
      const panels = ids.map(id => {
        const cell = crop(id, pose, 144, join(temp, `${id}-walk-${i}.png`));
        const panel = join(temp, `${id}-walk-panel-${i}.png`);
        magick(['(', ...label(title(id), 144, 24, 13), ')', cell, '-append', panel]);
        return panel;
      });
      const path = join(temp, `walk-${i}.png`);
      contact(panels, path);
      return path;
    });
    magick(['-delay', '25', frames[0]!, '-delay', '15', ...frames.slice(1), '-loop', '0', '-layers', 'Optimize', `${output}-walk.gif`]);
  } finally { rmSync(temp, { recursive: true, force: true }); }
}

if (import.meta.main ?? process.argv[1]?.endsWith('bestiary-preview.ts')) {
  const [, , base, prefix, ...ids] = process.argv;
  if (!base || !prefix || ids.some(id => !Object.hasOwn(SPECIES, id))) throw new Error('Usage: npm run bestiary:preview -- <previous-git-ref> <output-prefix> <species-id>...');
  previewBatch(base, prefix, ids as SpeciesId[]);
}
