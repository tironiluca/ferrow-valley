# The ground of the valley (#30)

The valley already had a continuous ground painter and a regional weather system. The first audit used the production build
from #22, with the new wildlife signs visible. It found three things worth improving: the grassy verge where a path ends
looked like a hard cut-out, most green ground and water shared the same pigments, and the same mixture of trees and little
objects appeared at every altitude. Cave light, the rock faces, the waterfall's ledges, the grass sprite and the ice puzzle
already did their jobs well. This change keeps them.

## Painting the joins

The tile grid and the existing deterministic displacement of each material boundary are unchanged. From the resulting
pixel mask, the ground painter builds a narrow, broken band of pigment on either side of appropriate natural joins.
The band is up to eight art pixels wide, fades with distance, and picks the nearest edge where corners meet; it never
moves the boundary or blends over ice, stairs, bridges, walls or authored puzzle markings. It softens the transition
from short grass to taller grass or crops, the worn edge of a path, damp banks, rock edges and the deep woodland floor.
Shallow water is tinted to its landscape, under a broken line of bright foam. Reeds use the same local water
pigment between their stalks.

The first version of these colours was too pale: next to the original materials, grass and paths in the high places had
lost about 40% of their strength and water 15 to 40%, and without its bright line a lake looked as flat as a lawn. Every
region keeps the hue described below, but at about the strength of the original material, and foam is bright again where
water meets the bank. `tests/habitatGround.test.ts` measures both, so a new palette can't fade to grey by accident.

| Landscape | What distinguishes it |
| --- | --- |
| Valley meadow / river | Warm green meadow, worn sandy tracks, soft blue-green river shallows. |
| Commons / farmland | Olive and gold ground, smoother cultivated footpaths, softer crop edges, more birches and berry bushes. |
| Far woodland / lagoon | Cooler leafy greens and teal water, darker forest floor, more broadleaf crowns, stumps and mushrooms. |
| Upland road | Olive soil, stonier tracks and more firs. Existing darkness stays intact. |
| Echo cave | Slate-blue water, damp violet/grey floor near the lake, tiny mineral flecks at rock edges. The reflection rooms and mirror pool are untouched. |
| High Meadow / dam / gorge | More firs and stone details, olive autumn grass and cooler alpine water. Cold solid snow varies gently with the wind; ice art is unchanged. |
| Waterfall | Cool turquoise water and grassy banks. No additional scenery in the authored trials; the falls, mist pool and ledge painter remain intact. |

Fern fronds, little fallen branches, litter, shale flecks and frost are painted flat onto the blocked tree or rock tile
where there is a visible natural opening. Their four variants and placements are coordinate-hashed. Marks are clipped
to their source tile and natural material. They are not props, items, encounter cues or things to interact with.
The four existing little tree-edge models (berry bush, stones, stump and mushrooms) keep their original count and anchor;
only the mixture changes with habitat. A tree retains its type through the seasons. The same choice is used for trees
beyond the map in top-down view. All sprites, including winter forms, have the existing authorship and licence.

## Comparison captures

Actual browser screenshots from the same seeded saves, coordinates, language, viewport and reduced-motion setting.
Each comparison pairs the #22 production build on the left with this branch on the right, with both projections.
The woodland audit uses the Further lagoon and woodland fringe, and the winter audit uses the Gorge's ice puzzle.

- [Desktop: meadow, woodland, riverbank and farmland](images/biome-transitions-lowlands.webp)
- [Desktop: Echo Cave, High Meadow and Gorge](images/biome-transitions-heights.webp)
- [Mobile: riverbank and farmland](images/biome-transitions-mobile-lowlands.webp)
- [Mobile: High Meadow and Gorge](images/biome-transitions-mobile-heights.webp)

Desktop viewport: 960 × 660; emulated touch viewport: 390 × 844. Screenshots are reduced only to form comparison
plates, not retouched. No external artwork or generated assets were added; the original game's procedural art
and existing vegetation textures are used.

## Safety and cost

No change to the tile maps, paths, hitboxes, water depth mask, encounter tables, wildlife signs, puzzles, saves,
progression or weather animation. Flat details are part of the one ground texture, behind characters and markers;
the same ground cache (three planes), sprite density, weather and reduced-motion controls remain. The extra feather
scratch field is released after map painting. A bound on the existing noise displacement means uniform material
does not need to look at neighbours further away, making the new edge pass affordable without changing that mask.

The six new tests cover every authored map edition, projected parity, clipping, existing scenery counts and seasonal
tree identity, precise water eligibility, deterministic pigments, protected surfaces and unchanged sliding ice.

Warm map generation was measured by alternating the old and new painters in Node, after warming each, five times per
map and projection. These are the medians in milliseconds on the test machine (not a mobile device frame-rate claim).
The unstyled new painter also produced **identical pixels** to the old painter in all fourteen cases, confirming the
bounded-wobble optimization did not change the material mask.

| Scene | Top-down before → after | Isometric before → after |
| --- | ---: | ---: |
| Village | 268.2 → 225.2 | 268.1 → 244.5 |
| Commons | 203.9 → 185.6 | 213.8 → 183.3 |
| Further | 244.6 → 263.6 | 215.9 → 218.0 |
| Echo Cave | 90.3 → 80.7 | 99.9 → 100.5 |
| High Meadow | 310.5 → 308.5 | 283.7 → 270.6 |
| Gorge | 60.4 → 68.7 | 69.6 → 65.8 |
| Waterfall | 999.2 → 1050.7 | 535.5 → 426.3 |

The sum of these medians fell from 3,864 to 3,692 ms (about 4% faster overall); some individual maps take slightly longer
to paint, including the large top-down waterfall (+51.5 ms) and the Gorge (+8.3 ms). None gains any ongoing rendering
layer or animated particles. This is a startup/redraw microbenchmark under a shared test runtime; independent device
profiling is still useful.

For the browser audit, 22 matching scene/projection/viewport pairs (44 screenshots total) loaded in headless Chromium
without page errors. Controls, wildlife signs, creature silhouettes, paths, shorelines and the ice puzzle were inspected
in the comparison plates. Each of the following is a 45-frame animation-frame sample in a software-rendered browser
with reduced motion; median / p95 milliseconds, before → after:

| View | Riverbank | High Meadow |
| --- | ---: | ---: |
| Desktop isometric | 66.6 / 216.6 → 16.8 / 216.6 | 33.4 / 116.7 → 16.7 / 116.7 |
| Emulated mobile isometric | 16.7 / 33.4 → 16.7 / 16.8 | 16.7 / 49.9 → 16.7 / 50.0 |

The samples are noisy (software rendering in a shared runtime); no sustained slowdown was observed in the sampled
views. They do not establish an actual device's frame rate or replace a human full-story playtest. The full production
build and all 725 tests in 43 test files passed.
