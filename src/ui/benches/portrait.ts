import { stamp } from '../../art/textures.ts';
import type { SpeciesId } from '../../core/types.ts';
import { svg } from '../svg.ts';

const urls = new Map<SpeciesId, string>();
/** Somebody, in a picture made of lines. `x` and `y` are where they stand. */
export function portrait(species: SpeciesId, x: number, y: number, size: number, kind = ''): SVGImageElement {
  let url = urls.get(species);
  if (!url) urls.set(species, (url = stamp(species).toDataURL()));
  return svg('image', { class: kind, href: url, x: x - size / 2, y: y - size, width: size, height: size, preserveAspectRatio: 'xMidYMax meet' });
}
