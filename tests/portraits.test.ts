import { describe, expect, it } from 'vitest';
import { BATTLERS } from '../src/art/battlers.ts';
import { ball, DETAIL, eyesOf, PAD, render } from '../src/art/sculpt.ts';
import type { SpeciesId } from '../src/core/types.ts';
import { SPECIES } from '../src/data/creatures.ts';
import { BEAST_IDS } from '../src/data/legends.ts';
import { LEGENDARY } from '../src/data/map.ts';

/* The pictures are arithmetic, so they can be tested like arithmetic. Whether they are any good, only you can say. */

const ALL = Object.keys(SPECIES) as SpeciesId[];

describe('portraits', () => {
  const pictures = new Map(ALL.map((id) => [id, render(BATTLERS[id])]));

  it('exist for everybody, and stay inside the frame', () => {
    for (const [id, { size, body }] of pictures) {
      const edge = [...body].some((filled, at) => filled && (at < size * 4 || at % size < 4 || at % size >= size - 4));
      expect(edge, id).toBe(false);
      expect(body.reduce((sum, filled) => sum + filled, 0), id).toBeGreaterThan(6000);
    }
  });

  it('can turn around without changing shape', () => {
    for (const id of ['lancelynx', 'peatchick', 'quetzalcoatlas', LEGENDARY.species, ...BEAST_IDS] as const) {
      const { size, body } = pictures.get(id)!;
      const other = render(BATTLERS[id], true).body;
      const different = body.filter((filled, at) => filled !== other[Math.floor(at / size) * size + size - 1 - (at % size)]).length;
      expect(different, id).toBe(0);
    }
  });

  it('look at you with somebody’s eyes, and never with somebody else’s', () => {
    const looks = ALL.map((id) => JSON.stringify([BATTLERS[id].face, BATTLERS[id].parts.flatMap((part) => ('glare' in part ? [part.glare] : []))]));
    expect(new Set(looks).size).toBe(ALL.length);
    for (const id of ALL) {
      const { x, y } = eyesOf(BATTLERS[id]);
      const { size } = pictures.get(id)!;
      expect(x > 0 && x < size && y > 0 && y < size, id).toBe(true);
    }
  });
});

describe('matte storybook materials', () => {
  it('joins overlapping organic parts without erasing the seams of made objects', () => {
    const back = ball('#ad8c62', 24, 32, 17);
    const front = ball('#ad8c62', 40, 32, 17);
    const organic = render({ aura: '#ad8c62', parts: [back, front] });
    const metal = render({ aura: '#ad8c62', parts: [back, { ...front, tex: 'metal' }] });
    const at = ((32 + PAD) * DETAIL * organic.size + (23 + PAD) * DETAIL) * 4;
    const brightness = (picture: typeof organic) => picture.pixels[at]! + picture.pixels[at + 1]! + picture.pixels[at + 2]!;
    expect(brightness(organic)).toBeGreaterThan(brightness(metal) + 35);
    expect(organic.body).toEqual(metal.body);
  });

  it('keeps true luminous eyes distinct from ordinary animal eyes', () => {
    const glance = { x: 32, y: 29, w: 4, h: 3, tilt: 0, colour: '#88aa66', lid: 0.1, pupil: 'dot' as const, round: true, gaze: 0 };
    const body = ball('#9da369', 32, 35, 18);
    const normal = render({ aura: '#88aa66', parts: [body, { glare: glance }] });
    const magical = render({ aura: '#88aa66', parts: [body, { glare: { ...glance, pupil: 'none' } }] });
    expect(normal.body).toEqual(magical.body);
    expect(normal.pixels).not.toEqual(magical.pixels);
  });
});
