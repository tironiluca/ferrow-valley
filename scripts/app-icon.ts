import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cellSizeOf, frameCell, illustrationPath } from '../src/art/illustrationFrames.ts';

/*
 * The picture on a home screen: Lancelynx from close up, because a whole creature is a smudge at that size. Run this again if the
 * drawing changes. A maskable icon is cut into a circle, a drop or a square by the phone, and only the middle 80% is safe from that.
 */
const WHO = 'lancelynx';
/** Where the face is in the drawing, and where it goes in the icon. Everything else runs over the edge, so there is never a cut to be seen. */
const FACE = { x: 0.43, y: 0.33 }, SPOT = { x: 0.48, y: 0.47 };

/** `zoom`: how much wider than the icon the whole drawing would be. */
const ICONS = [
  { file: 'icon-192.png', size: 192, zoom: 1.5, round: 0.2 },
  { file: 'icon-512.png', size: 512, zoom: 1.5, round: 0.2 },
  { file: 'icon-maskable-512.png', size: 512, zoom: 1.22, round: 0 },
  // iOS rounds the corners itself, and paints black where there is nothing.
  { file: 'apple-touch-icon.png', size: 180, zoom: 1.45, round: 0 },
] as const;

function exportIcons(): void {
  const encoder = spawnSync('magick', ['-version']).status === 0 ? 'magick' : 'convert';
  const target = new URL('../public/icons/', import.meta.url);
  mkdirSync(target, { recursive: true });
  const cell = frameCell('rest', cellSizeOf(WHO));
  for (const { file, size, zoom, round } of ICONS) {
    const drawn = Math.round(size * zoom), corner = Math.round(size * round);
    const offset = [SPOT.x - FACE.x * zoom, SPOT.y - FACE.y * zoom].map((share) => (share < 0 ? '' : '+') + Math.round(share * size)).join('');
    const { status, error, stderr } = spawnSync(encoder, [
      // The valley, with the light where the face is.
      '-size', `${size}x${size}`, 'radial-gradient:#5f9a72-#1f4636',
      '(', fileURLToPath(new URL(`../${illustrationPath(WHO)}`, import.meta.url)), '-crop', `${cell.size}x${cell.size}+${cell.x}+${cell.y}`, '+repage', '-filter', 'Lanczos', '-resize', `${drawn}x${drawn}`, ')',
      '-geometry', offset, '-composite',
      ...(corner ? ['-alpha', 'set', '(', '-size', `${size}x${size}`, 'xc:none', '-fill', 'white', '-draw', `roundrectangle 0,0 ${size - 1},${size - 1} ${corner},${corner}`, ')', '-geometry', '+0+0', '-compose', 'DstIn', '-composite'] : ['-alpha', 'off']),
      '-strip', '-colors', '256', `PNG8:${fileURLToPath(new URL(file, target))}`,
    ]);
    if (status !== 0) throw new Error(`ImageMagick with WebP support is required: ${error ?? stderr.toString()}`);
  }
  console.log(`Drew ${ICONS.length} icons.`);
}

if (import.meta.main ?? process.argv[1]?.endsWith('app-icon.ts')) exportIcons();
