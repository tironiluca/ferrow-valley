# Visual polish

The aim is an interactive illustrated fantasy storybook, not a different game. Keep the mock-epic voice, the hand-built
procedural art, both projections, the English and Italian text, and the rules of play. A visual cue should help a decision,
not add another thing to learn.

## 1. The Guild interface

- A dark ink-blue panel with a restrained brass edge belongs to the valley better than a wall of bright blue boxes.
- The twelve main menu entries have small purpose-specific pictograms alongside their existing translated labels.
  Battle-action glyphs keep their existing larger treatment, so the two kinds of decision are distinct.
- Desktop party cards now use the same creature portraits already cached for mobile. Health and experience remain visible;
  the leader has a gold outline and an accessible current-state marker. Compact screens retain their health rings.
- The art remains procedural; there are no new downloadable assets or changes to save data or game rules.

Implementation: `src/ui/ui.ts`, `src/ui/ui.css`, `src/scenes/Menus.ts`.

## 2. Illustrated registers and readable profiles

The Roll of Honour uses warm illustrated pages for ordinary creatures; unknown and seen entries remain silhouettes,
and legends retain their distinctive gold treatment. Portrait generation is still deferred until a page is near the viewport.

Creature profiles now keep the portrait, identity, grade, elemental matchups and strength in view, with the radar chart,
training information and all eight detailed stats in an explicitly labelled disclosure. Nothing is removed from the profile.
The disclosure works with a keyboard and updates the crew's layout when opened. Both languages have matching labels.

Implementation: `src/ui/ui.ts`, `src/ui/ui.css`, `src/text/en.ts`, `src/text/it.ts`.

## 3. Room framing

The Guild and Josper's house now use a fixed, closer camera whenever the viewport has room for it. The entire room,
including the exit, fits above the controls; large maps still follow the player, and puzzle rooms retain their existing zoom
ceiling. Camera fitting is extracted into a pure helper so different viewport sizes can be verified without Phaser.

Implementation: `src/scenes/roomFraming.ts`, `src/scenes/OverworldScene.ts`, with desktop and mobile cases in
`tests/framing.test.ts`.

## 4. Living battle portraits

The two creatures breathe gently while the player is choosing an action. Small ones are a little livelier than grown
creatures, and legends are slower. The feet stay planted, the two sides have different rhythms, and the original scale
is restored before an attack or other action. Resizing the scene updates the remembered layout. There are no additional
sprite sheets or texture allocations per frame.

Hits now recoil outward in the direction of the blow, with a small compression proportional to the strength of the hit.
With reduced motion, idle animation, flashes and recoil are skipped; the existing HP and written feedback remain.
These changes do not affect attacks, damage, odds or the turn order.

Implementation: `src/scenes/battlePresentation.ts`, `src/scenes/BattleScene.ts`, with pose tests in `tests/presentation.test.ts`.

## 5. Living inhabitants

People breathe softly, young creatures stretch a little faster than their grown forms, and giants keep their slow rhythm.
A deterministic delay based on the tile desynchronises neighbours without changing the saved game or the encounter RNG.
The shared actor helper sets up the tween once and is cleaned up with the sprite when the world redraws.
All four actor types now respect reduced-motion preferences when the map is drawn; previously people, ordinary creatures
and Oxbough still breathed. The fixed feet, shadows and map positions are unchanged.

Implementation: `src/scenes/Actors.ts`, `src/scenes/actorPresentation.ts`, `src/scenes/OverworldScene.ts`,
with tests in `tests/presentation.test.ts`.

## 6. Regional weather

The same procedural textures now move differently according to the scenery: a gentle meadow breeze, golden chaff,
slow jungle leaves, warm town light, windy heights, rising waterfall mist, falling winter flakes and sparse night glints.
All regions share a bounded pool of five clouds and twenty particles; unused objects remain hidden. Clouds and light
keep their regional tint even with reduced motion, while decorative particles disappear. The settings follow the story's
region and season as the map is built; indoor rooms remain clear and night never gains sunlight.

Implementation: `src/scenes/atmosphere.ts`, `src/scenes/Ambience.ts`, `src/scenes/Backdrop.ts`, with tests in
`tests/atmosphere.test.ts`.

### Day, night, sun, clouds, rain and fog

On top of the region there is a sky that changes. A day in the valley lasts 24 minutes, one minute an hour, with about
nine hours of night. The weather changes every five hours, and takes half an hour to do it: mostly sun, sometimes
clouds, rain or fog, never the same grey thing twice in a row, and fog mainly in the morning. Where it is winter, rain
falls as snow. All of it is worked out from the clock on the wall, so there is nothing to save.

**It is only something to look at.** Encounters, light radius and paths don't know that it exists. These places are left out:

| Where | What it looks like | Why |
| --- | --- | --- |
| Indoors, caves, below, the Unlit Road | as before | On the road the darkness is a rule, and nothing else may look like it |
| Before the mill runs | a fair morning | It is the first page of the book |
| The rest of chapter one | weather, but no night | It all happens on one morning |
| Tallow | weather, but no night | It is gloomy there all day long |
| The dam, until it is mended | a fair day | The council meets by day, and the night after that has a light of its own |
| Wherever a legend is waiting | a fair day | It wants to be seen, and its lines mention the sun |

**Night multiplies, it doesn't cover.** `Daylight` is a small picture of the light, stretched over the view and multiplied
with it: one colour for the sky, brighter around lamps, lanterns, kettles, the forge, front doors and whoever carries a light. A lamp takes
the night away, so the grass under it is as green as at noon. A dark sheet with glows on top would turn everything
grey first and yellow afterwards. Even the darkest night lets nearly half of the light through.

A fight keeps the weather it started in, behind the creatures. Legends bring their own sky. With reduced motion there are no
drops, flakes, rings or fireflies, and fog stands still; the light stays, because it says what time it is.

Implementation: `src/core/air.ts` (clock and weather), `src/data/climate.ts` (which place has which sky),
`src/scenes/Daylight.ts`, `src/scenes/Ambience.ts`, `src/scenes/Backdrop.ts`, with tests in `tests/air.test.ts`.

## 7. Opening the book

A new game begins with a title cover in the Guild's ink and brass, a portrait of Lancelynx and the original call for
a hero. It has a clear action in both languages and keeps every line of the existing introduction. It is a static,
keyboard-accessible dialog that works on narrow and short screens. Returning players with a completed introduction go
straight to their saved world: no title screen standing between them and the valley.

Implementation: `src/ui/ui.ts`, `src/ui/ui.css`, `src/scenes/OverworldScene.ts`, and the two language files.

## 8. Camera responsibilities

The camera, fitting, HUD clearance, map bounds, and forest outside the map are now owned by `WorldCamera` rather than
`OverworldScene`. Its geometry is pure and tested for top-down and isometric projections, stepped ground, wide screens,
and different pixel densities. The overworld decides when a world is rebuilt, passes a read-only view of its session,
and lets the camera follow or frame it as before. Bounds from the previous view are replaced before attaching
the new follow target, so switching projections does not briefly point at the old coordinate space. No map data, input handling, story flags or save format are changed.

Implementation: `src/scenes/WorldCamera.ts`, `src/scenes/roomFraming.ts`, `src/scenes/worldPresentation.ts`,
with tests in `tests/framing.test.ts`.

## 9. Walking instead of hopping

Ordinary walking and pushing use alternating contact and passing poses while the body stays at ground height.
Lancelynx and the reflection also walk without a separate vertical bounce. Riding and sliding remain grounded;
only a deliberate gap-crossing wonder has a short flight arc (omitted with reduced motion). The tile duration,
pathfinding, puzzle actions, step chaining and saves are unchanged. Tested in `tests/presentation.test.ts`.

## 10. Storybook people and the companion

The full cast retains its original costumes, ages, jobs, props and expressions, with longer legs, smaller heads, visible
necks, tapered sleeves and trousers, and coloured outlines rather than thick toy-like seams. A warmer, single matte
shadow and reduced gloss in the eyes connect the drawings to the landscape. Lancelynx has a longer, more feline
body and a smaller head, with the familiar red scarf, stripes, tail, sitting and washing poses. The shared paper grows
upward without moving its foot anchor. Dialogue portraits use the same geometry and paint as the map.
Procedural source: `src/art/folk.ts`, `src/art/brush.ts`. No external or copied assets.

## 11. Creature paint and organic silhouettes

All 107 species and the giant Oxbough use the same matte portrait renderer. Warm restrained highlights, less contrast
in curved shadows, and a softer coloured contour reduce the moulded-plastic look. Overlapping organic parts with a
similar pigment meet in a shallow crease; metal, wood, roofs and woven garments keep their deliberate seams.
Ordinary eyes have one quiet glint, not an aura. Creatures that genuinely emit light keep their magical glow and
the grade-dependent aura remains governed by the existing rules. The painterly surface does not change hitboxes,
species data or saves. The portrait renderer still tests every species, mirrored silhouettes and unique eyes.

Lancelynx and Peatchick receive hand-authored silhouette revisions: a longer feline body, draped cape and restrained
expression for the squire, and coherent leaf plumage for the bird in its cracked pot. Both keep their original
identities and props. Idle breathing is more subtle in the world and battles to avoid rubber-like squash.
Implementation: `src/art/sculpt.ts`, `src/art/battlers.ts`, `src/art/battlers/ember.ts`, `src/art/battlers/moss.ts`,
`src/scenes/actorPresentation.ts`, `src/scenes/battlePresentation.ts`; tests in `tests/portraits.test.ts` and
`tests/presentation.test.ts`.

## 12. Living creature sprites

The portrait now has five passing/extreme poses and an independently painted closed-eye pose. Tails and capes
sway behind animals, wings flex at the outside edges, leafy crests bend with a slower rhythm, aquatic creatures
undulate, and heavy armoured bodies move more deliberately. Ordinary animal eyes close for a moment every few
seconds, staggered by species and actor; magical eyes and eyes with light trails stay lit. A small foot-anchored
breath accompanies the local movement. There is no vertical jump, no extra particles and no new combat rule.

The local horizontal deformation reuses the finished matte painting with alpha-aware interpolation, fixes the bottom
portion of the drawing and preserves the canvas and pivot. Atlases are generated only for the current map’s stationary creatures
or the two active battle portraits, then reused. Battle actions restore the neutral portrait before their existing
animations; swapping a creature frees its previous atlas. Map redraws and battle shutdown release the relevant
atlases. Reduced motion uses the neutral sprite and does not create animated textures. Menus and evolution retain
their original static portraits. These are family-level idle poses rather than hand-drawn attack or walking cycles
for every species.

Implementation: `src/art/creatureMotion.ts`, `src/art/sculpt.ts`, `src/art/textures.ts`, `src/scenes/Actors.ts`,
`src/scenes/BattleScene.ts`, `src/scenes/OverworldScene.ts`; tests in `tests/creatureMotion.test.ts`.

## 13. Earlier individual creature drawings (historical comparison)

![Six actual creature renders before and after the storybook art pass](images/creature-before-after.png)

The comparison uses the original creature renderer at branch commit `3da3da92e5c6` and the connected-anatomy pass at
`f58a66b81c96`. Each pair uses the same scale and neutral pose; it is a historical record of actual in-game artwork, not concept art. Lancelynx has since been replaced by the illustration below.

Sootkit has a cleaner feline profile, continuous back and tail, tapered paws, quieter whiskers, and a worn cloth hat.
Weirling has a longer, connected otter torso, a more natural snout, curved water and a broad wet tail. Thatchling wears
an asymmetrical straw brim and an overlapping leaf mantle with drawn leaf veins instead of a single zigzag shape.
The chimney, candle, fishing pole, straw hat, glowing eyes and staff remain recognizable; the species and their
mechanics are unchanged. These original drawings retain the matte painterly rendering and grounded pose animation.

Implementation: `src/art/battlers/plain.ts`, `src/art/battlers/tide.ts`, `src/art/battlers/moss.ts`.

## 14. Grounded battle reactions

A successful vow now earns a small bow; healing gets a relaxed breath. Neither reaction lifts the creature from
the ground or relies on a repeated celebratory hop. Reduced motion leaves the sprite still. Existing attack playback,
effects, verdicts and healing rules stay intact.

## 15. Earlier connected anatomy and articulated action poses

This procedural pass remains the fallback if illustrated artwork cannot be decoded; the active Lancelynx uses the full-frame illustrations in §18.

Shoulders, hips and necks now blend through a wider shared pigment wash. Organic coverage is tracked separately
from metal, wood, roof and cloth coverage, so same-material overlaps lose their artificial dark seam without
erasing deliberate edges on constructed accessories. Lancelynx's shoulder and thigh start deeper inside its torso,
its tail grows from the hip, and an actual forepaw grips the shield rim. Weirling's forelimbs and tail join its back
through broader roots. This pass improves material joins across the bestiary; it does not hand-redraw every species.

Lancelynx has a named-part rig: cape, tail, legs, torso, arm, head, scarf and shield move together through distinct
anticipation, strike, raised-shield defence, recoil and alternating step poses. The shield cross and its grasp remain
rigid. The neutral picture and action frames share one fixed canvas and ground origin. Other species use family
poses for leaning, wing/fins, foliage and heavy body movement, including alternating lower-body steps where
appropriate. The rendered pose cache is lazy, prepared before a travel tween, and released when a combatant
is switched or the stage/map is cleared. Reduced motion keeps the neutral pose.

Close-range attacks now take grounded approach and return steps rather than sliding the stationary portrait across
the arena. Ranged attacks stay near their spot. A brace tucks into a guard pose; hit and miss reactions use recoil poses.
Dam helpers step to the wall and alternate work/brace poses instead of rocking the entire sprite. Battle rules, hit
probabilities, field positions and save formats are unchanged; presentation timing is a little longer on close attacks.

Implementation: `src/art/creatureActions.ts`, `src/art/sculpt.ts`, `src/art/textures.ts`, `src/art/battlers/ember.ts`,
`src/art/battlers/tide.ts`, `src/scenes/Actors.ts`, `src/scenes/BattleScene.ts`, `src/scenes/NightOnTheDam.ts`.
Tests in `tests/creatureActions.test.ts` check a connected silhouette on every Lancelynx pose, fixed canvas, grounded
family actions, and alternating step phases.

## 16. Keep the illustrated bestiary current

All 107 transparent WebP portraits are rendered at the same detail as the in-game Roll of Honour, using the
current creature drawings, pigment renderer and any approved illustrated atlas. Run `npm run bestiary:art` after changing creature artwork
(requires ImageMagick with WebP support). The portrait manifest records the renderer fingerprint and every
image checksum; the bestiary test catches a stale source fingerprint or a missing/changed portrait.
Run `npm run bestiary` separately for changes to stats or descriptions.
For a new transparent 3 × 3 illustrated sheet, run `npm run bestiary:register -- <sheet.png> <species-id>`
to register nine drawings on the fixed 308px canvas. Registration searches for transparent gutters, rejects
empty or clipped poses and leaves existing atlases untouched. If a wide tool crosses a column, the fallback
can repack exactly nine independently connected alpha silhouettes, but refuses touching or ambiguous drawings.
Harevest’s scythe sheet was registered this way without clipping its blade. Inspect the result visually, set the eye region
and register the species, then run `npm run bestiary:blink -- <species-id>` so that only its eyes close (§39),
before regenerating the bestiary. Run `npm run bestiary:check` to validate all
final encoded atlas files against the registry, safe margins, nonempty drawings and the exact common
ground/waterline. It accepts an optional list of species IDs after `--` for focused checks; visual review
and a live-renderer check remain necessary to assess anatomy and animation.

## 17. Current gameplay screenshots

The eight screenshots in `docs/images/` (offer, road, labours, progress, meadow, winter, legend and beast)
and `public/preview.png` were recaptured during the Lancelynx pilot with illustrative save/battle states.
The vow screen has since been refreshed in the three-creature batch; older map and story captures may retain the pilot team icons.
They show the actual current map, seasonal terrain, creature renders, battle panels and level-scaling
information. The screenshot save-state levels and percentages are examples, not promised milestones.
The same image paths are preserved so existing README links still work. These are gameplay captures,
not concept images.

## 18. Individually illustrated creatures: Lancelynx pilot

![Original, rejected smooth procedural version, and approved illustrated Lancelynx at the same in-game size](images/lancelynx-illustration-comparison.png)

The soft procedural pass lost the character's distinct face, strong silhouette and texture. The new approved
direction is richer, individually illustrated creature artwork with coherent anatomy, expressive eyes, distinctive
poses, and readable accessories. Lancelynx established the first pilot; the next three illustrated creatures are documented below.

![Nine full-body battle and walking illustrations, extracted directly from the in-game atlas](images/lancelynx-action-poses.png)

The local transparent WebP atlas contains nine full-body 308 × 308 frames: neutral, anticipation, strike, shield
guard, recoil, two walking contacts, passing and a blink. All frames register at the same 288px planted-foot line,
and each depicts an attached body and a held shield rather than moving independent cut-out limbs. During an
ordinary walk, contact and passing frames alternate; each has a planted paw. The neutral art remains still apart
from the blink; reduced motion uses neutral only. The portrait, team icons, field creature textures, aura mask and
battle close-up use the same illustration. The separate little overworld companion continues its existing walking
animation and is not redesigned in this pilot.

The [walking loop](images/lancelynx-walk.gif) and [combat pose preview](images/lancelynx-combat.gif) show the actual atlas cells at slower review timing. All eight gameplay screenshots and the main preview have been recaptured on this build, including the illustrated Lancelynx in the vow screen and team icons.

The atlas is generated artwork approved as the visual direction and prepared for the game's fixed canvases. It is
bundled in the self-contained HTML and decoded before the UI starts. If decoding fails, the original procedural
drawing remains a complete fallback. The bestiary export uses its neutral frame and includes the atlas in the
freshness fingerprint. Combat, species data, levels, save format and encounter rules are unchanged.

Implementation: `src/art/illustrated/lancelynx.webp`, `src/art/illustrationFrames.ts`, `src/art/illustrations.ts`,
`src/art/textures.ts`, `src/scenes/Actors.ts` and `src/scenes/BattleScene.ts`.
Tests in `tests/illustratedCreatures.test.ts` validate atlas dimensions, alpha channel, frame layout and gait order.

## 19. Thatchling, Peatchick and Weirling: individual illustrations

![Original and current in-game neutral portraits for Thatchling, Peatchick and Weirling](images/illustrated-creatures-comparison.webp)

Each creature was redrawn faithfully from its original design with Lancelynx as the quality benchmark, not an anatomy template.
Thatchling retains its oversized straw roof, shadowed yellow eyes, mossy leaf mantle and gripped shovel.
Peatchick stays an exuberant plant-chick with an oversized orange beak, expressive eyes, connected leaf wings and cracked terracotta pot.
Weirling retains its wiry aquatic body, sly expression, curved tail, held fishing reed and water base.

![All nine registered in-game atlas frames for each new creature, left to right](images/illustrated-creatures-poses.webp)

Each atlas uses the same nine 308 × 308 full-body frames and 288px ground/waterline as Lancelynx, with distinct
anticipation, attack, guard, recoil, left/right contacts, passing and neutral blink. Walking alternates the
two foot contacts and the passing frame; Weirling alternates swimming strokes on its waterline. No vertical hop,
independent limb transforms or idle warp are used. [Slow walking/swimming preview](images/illustrated-creatures-walk.gif).
Atlas cells were registered from two original illustrated pose sheets per creature, retaining the neutral from the
movement sheet to minimise blink changes. The remaining 103 species, small overworld companion and people artwork
were unchanged in that batch.

The shared registry in `src/art/illustrationFrames.ts` defines supported creatures, sizes and eye regions.
`src/art/illustrations.ts` originally decoded the four atlases in parallel; any failed image falls back independently
to its procedural artwork. The same art is used for battle, map encounters, team and bestiary portraits, eye close-ups
and aura masks, with the original reduced-motion behavior. All 107 bestiary portraits were regenerated from the current assets.
Combat, progression and saves are unchanged.

![Actual battle with the illustrated Peatchick and Weirling, including current party icons](images/illustrated-creatures-battle.webp)

The vow screenshot (`images/offer.png`) and the new Peatchick/Weirling battle screenshot are captures of the current
game scene with review parties and sample levels. A small font-stack fix adds Open Sans and Arial as fallbacks:
the browser check found a failed regular-weight font decode in its offline environment, which had left ordinary
menu text blank. The normal Atkinson font remains first choice.

Verification: `npm test` (481 passing tests), `npm run build`, an offline opening screen and actual battle browser checks.
All 36 decoded atlas cells had a visible silhouette and stayed inside the canvas, with the last opaque row at 287
(the 288px baseline). Three new combatants used their walking/swimming contact, passing and strike frames at a fixed
canvas size and origin; reduced motion stayed on the neutral texture.

## 20. Complete the first three evolution families

![The approved roots, original evolutions and new neutral atlas cells](images/evolution-families-comparison.webp)

Gableback and Mansaurd retain their living cottages, straw roofs, moss-green bodies and distinguishing horn
or neck shapes. Compostrich retains the long pink neck, compost-mound body and leaf wings; Mulchiraptor retains
the green reptilian outline, leaf spines and held gardening fork. Weirwolf retains the wooden waterwheel and
wolf anatomy, while Fenriver becomes the river itself, with jagged blue spines and a continuous low waterline.
Their evolution families now share material, expression and visual language without becoming identical.

![All nine registered in-game atlas cells for the six new evolutions](images/evolution-families-poses.webp)

Each uses nine full-body cells, including grounded quadruped or biped steps, and swimming strokes for Fenriver.
[Walking and swimming loop](images/evolution-families-walk.gif). The registration utility finds the actual
transparent gutters and fixes a consistent baseline. It refuses overlapping sheets and clips no solid pixels;
wide attack/guard drawings are fitted within the frame. The registry now drives both Vite asset discovery
and the generated [bestiary progress table](BESTIARY.md#illustration-progress-by-evolution-family), and atlas
decoding is batched to limit concurrent work at startup. Ten of 107 species are individually illustrated;
97 still use their original procedural sprites. All bestiary images were regenerated. The main branch, story,
balance and save formats are unchanged.

![Mansaurd and Weirwolf in the live battle renderer](images/evolution-families-battle.webp)

Verification: all 490 tests passed and the single-file build succeeded. Browser checks decoded all 90
atlas cells and confirmed nonempty silhouettes, no clipping and the same final opaque row (287).
Three live battles exercised ready, strike, guard, recoil and four movement contacts for all six new
evolutions. A fourth battle verified the static neutral fallback with reduced motion enabled, and
the offline game opened successfully.

## 21. Lamplighters and timekeepers

![The original and updated six species, with the same family motifs](images/lamplight-timekeepers-comparison.webp)

Wickit keeps its candle, gold-ringed eye, antennae and cricket legs. Lampyre's amber striped abdomen and
creamy eyespot wings glow with lamplight, while Beamoth retains the lighthouse stripes, central forehead
lantern and full wing pattern. Tickadee has blue feathers and a little belly clock; Clockatoo keeps its
golden crest and pocket-watch pendant, losing only the stationary perch so it can walk. Grandfeather
retains its gold-edged dark wings, snowy owl face and wooden pendulum-clock torso, with coherent talons
under the body. The clocks, eyespots and lanterns move with their bodies rather than as independent parts.

![Nine registered poses for all six species](images/lamplight-timekeepers-poses.webp)

[Movement preview](images/lamplight-timekeepers-walk.gif): the cricket and birds take grounded steps, Lampyre
moves its wings whilst suspended, and the heavier Beamoth walks on its feet. The reusable
`npm run bestiary:preview -- <previous-git-ref> <output-prefix> <species-id>...` command exports a before/after
sheet, the pose sheets and a looping contact/passing animation from the exact game atlases.
Sixteen of 107 species now have individual illustrations; 91 retain their procedural sprites.

![Grandfeather and Beamoth in the current battle renderer](images/lamplight-timekeepers-battle.webp)

Verification: all 496 tests passed and the single-file build succeeded. Browser checks decoded all 144
atlas cells and confirmed nonempty silhouettes, no clipping and the common baseline (last opaque row
287). Live battles exercised combat and locomotion poses for all six new creatures, including the
reduced-motion neutral fallback. The offline opening screen loaded successfully. All 107 bestiary
portraits and their manifest were regenerated.

## 22. Keep the illustrated catalogue lightweight

(How the artwork is delivered has changed since: see §40.) The artwork still ships inside the single offline HTML. At startup only the full-size neutral and
stamp-size closed-eye drawings are retained for each species. Full nine-cell sheets are decoded
when a creature enters battle or walks to the dam, including party switches and reserve foes.
A least-recently-used cache retains at most six complete sheets; on modern browsers the evicted
bitmap is explicitly closed. If an action decode fails, the neutral illustration remains in place
rather than warping it with the original procedural anatomy.

At 107 illustrated species this bounds the loader's retained raw RGBA pixel data to about 71 MB
with six action atlases, instead of about 365 MB for 107 always-decoded full atlases.
This is a calculated image-buffer budget, not the browser's total memory use; it excludes
temporary decodes, compressed assets and the separate Phaser texture cache.

Verification with the 16 illustrated species: 498 tests passed, including full 107-entry cache
eviction tests, and the offline HTML built and opened. The browser decoded all 144 poses on
demand and retained only six full sheets after visiting every illustrated species, with all
neutral portraits still present. A real party switch reloaded an evicted action sheet at full
resolution. Full animation and reduced-motion behavior were checked in battle.

## 23. Harvest, seafarer and locksmith families

![The Turnibble and Canoodle evolution families before and after the illustrated overhaul](images/harvest-seafarers-comparison.webp)

Turnibble keeps the oversized turnip, pink eyes and long rabbit ears; Harevest wears the harvest hat
and purple tunic, carrying the original scythe and straw stem. Jackalantern retains the carved
pumpkin face, antlers, drooping ears and leafy cloak, now with natural clawed hands and grounded
feet. Canoodle is still an affectionate poodle ferry with an oar; Barkentine keeps the captain's
hat, pipe, eyepatch, wooden hull and sail; Dreadnoodle wears the red bow and admiral's visor, with
a slate hull and smokestacks. The marine family moves along an attached waterline, using oar or
forepaw strokes and shifts in the hull instead of airborne jumps.

![All nine combat and locomotion poses for the harvest and seafarer families](images/harvest-seafarers-poses.webp)

[Harvest walk and seafarer rowing/gliding preview](images/harvest-seafarers-walk.gif).

![The Hedgelock, Portcupine and Drawbristle family before and after](images/locksmiths-comparison.webp)

Hedgelock's brass lock and key quills, Portcupine's portcullis and lanterns, and Drawbristle's
drawbridge, stone battlements and teeth remain the unmistakable family motifs. Spear quills
emerge from their backs, while the forelegs and hindlegs grow naturally from the furry bodies.
Heavier quadrupedal steps and guarded crouches keep the creatures grounded.

![Registered locksmith family poses](images/locksmiths-poses.webp)

[Locksmith family walking loop](images/locksmiths-walk.gif).

![Jackalantern and Barkentine in a live battle](images/harvest-seafarers-battle.webp)

![Drawbristle and Portcupine in the same live battle renderer](images/locksmiths-battle.webp)

Twenty-five of 107 species now have nine new painted poses; 82 retain their procedural sprites.
All 508 tests passed on the full rerun (`npm test -- --maxWorkers=2`); the first concurrent
browser/test run had one long simulation time out at the 20-second test limit. The offline
build opened successfully. Browser checks decoded all 225 atlas cells on demand,
confirming nonempty, unclipped alpha silhouettes with the last opaque row at 287 and a
maximum of six resident full action atlases. Battle checks exercised ready, strike, guard,
recoil, both contacts, passing and neutral textures for every new species. Reduced motion
held the neutral pose. All 107 bestiary portraits and their manifest were regenerated.

## 24. Weaver, baker and scarecrow families

![The weaver and baker families before and after the illustrated overhaul](images/weavers-bakers-comparison.webp)

Bobbinsect keeps its teal thread spool, large mint eyes, and needle, now held by jointed spider
legs. Arachknit's raspberry yarn and knitting needles are grasped by the forelegs; Tarantuloom's
wooden loom and diamond-patterned cloth sit securely on its substantial body. The legs use
alternating contact and passing poses, without the body jumping. Doughmouse retains its cross-scored
bun cap, rolling pin, apron and pink tail. Bruinoche is still a stern baker, with a scar and a
brioche topknot, kneading with anatomically connected bear arms. Ursourdough's massive scored
loaf back and glowing oven mouth remain unmistakable, with heavy quadrupedal steps.

![The weaver and baker families' nine registered poses](images/weavers-bakers-poses.webp)

[Weaver and baker locomotion preview](images/weavers-bakers-walk.gif).

![The scarecrow family before and after](images/scarecrows-comparison.webp)

Scaredycrow keeps the worried eyes, straw hat and patched blue robe; the original single scarecrow
peg becomes two straw-bound feet so it can visibly walk. Scarecrew remains three crows in a
battered coat and red-banded hat, with the smaller birds peering through the front. Scarecrowd
retains a flock of eyes among its feather cloak and crows perched on the hat and shoulders;
the flock and articulated wings move with the main body, rather than as detached sprite parts.

![The scarecrow family's nine registered poses](images/scarecrows-poses.webp)

[Scarecrow family's grounded walking preview](images/scarecrows-walk.gif).

![Tarantuloom and Ursourdough in the live battle renderer](images/weavers-bakers-battle.webp)

![Scarecrowd and Scarecrew in the live battle renderer](images/scarecrows-battle.webp)

Thirty-four of 107 species now have nine illustrated poses; 73 retain their procedural sprites.
The encoded WebP quality gate (`npm run bestiary:check`) verifies the complete atlas registry,
dimensions, safe alpha margins, minimum opaque coverage, and the exact ground/waterline for
every frame. Browser checks decoded all 306 frames with the last opaque row at 287,
retaining six action atlases at most; all new species were checked in battle and reduced
motion held the neutral pose. All 107 current bestiary portraits and the manifest were
regenerated. The offline build opened successfully.

## 25. Candle-makers, grill cooks, fireworks, chefs and medics

![Before and after: all fifteen species in the five evolution families](images/crafts-and-medics-comparison.webp)

- Beeswhacks, Bumblaze and Waxcalibur retain the candle, boxer gloves and crowned sword;
  connected legs, articulated wings and distinct expressions preserve the bee family's identity.
- Paprigka's chili cap, Hamburner's fiery crest and cleaver, and Swinferno's tusks and volcanic
  back remain recognizable, with weight-bearing pig and boar anatomy.
- Sparrocket's strapped rocket, Crackaw's firecracker belt and Peacrackatoa's luminous tail
  retain the fireworks theme. Their distinct wings, talons and fan are connected to the body.
- Stewt's cauldron shuffles on sturdy pot feet; Axoladle carries its ladle and Gourmander
  retains its monstrous grin and cutlery. Their gills are organically attached, not separate pieces.
- Apothecarp, Barracurer and Sturgeneral keep their goggles, headlamp, medical and military
  accessories respectively, with fins and tails articulated for swimming rather than walking.

![The fifteen complete nine-pose sprite atlases](images/crafts-and-medics-poses.webp)

[Movement loop: grounded steps, wing strokes and swimming strokes](images/crafts-and-medics-walk.gif).

![The fish physicians in the live battle renderer](images/crafts-and-medics-battle.webp)

![The candle-makers in the live battle renderer](images/crafts-and-medics-battle-alt.webp)

49 of 107 species now have nine illustrated poses; 58 retain their procedural sprites.
The encoded quality gate passed all 441 cells. Browser checks decoded the 135 new cells
on demand with exact ground/waterline registration, and exercised every new creature's
combat and movement poses (including reduced-motion neutral). The seven targeted test files
passed all 72 tests, 107 current portraits and the manifest were regenerated, and the offline
game built and opened successfully. The milestone full regression also passed all 535 tests
across 32 files (`npm test -- --maxWorkers=2`).

## 26. Salon crustaceans

![The three salon crustaceans before and after the illustrated overhaul](images/salon-crustaceans-comparison.webp)

Shrimpoo keeps its coral segmented body, long antennae, large pink eyes and shampoo foam with bubbles;
its tail and swimmerets flex during the three swimming frames. Lobstyler retains the violet pompadour,
black-and-gold salon waistcoat, scissors and comb, with connected claws and alternating lobster legs.
Crabarossa keeps the pirate hat with its crossed scissors, orange beard, eyepatch and large claws.
All three have expressive combat and blink frames, and their tools remain attached during the action.

![The nine registered poses for each member of the family](images/salon-crustaceans-poses.webp)

[Swimming and walking loop](images/salon-crustaceans-walk.gif).

![Lobstyler and Crabarossa in the live battle renderer](images/salon-crustaceans-battle.webp)

![Shrimpoo and Lobstyler in a second live battle](images/salon-crustaceans-battle-alt.webp)

52 of 107 species now have individually illustrated nine-frame atlases; 55 retain their procedural sprites.
The three new atlases passed the encoded quality gate (27 frames, common ground/waterline at row 287).
The browser decoded all 27 new cells, exercised seven distinct battle/locomotion textures for each species,
checked stamps and neutral restoration, and confirmed the reduced-motion neutral fallback. All 52 neutral
portraits loaded, and the action cache held three sheets within its six-sheet limit. The current bestiary
was regenerated; only the three changed species had new portrait checksums. The targeted checks and design
regression passed 160 tests across eight files. The self-contained HTML built successfully and opened
from disk without uncaught errors or HTTP requests.

The first Shrimpoo source had a translucent background that passed the solid-alpha registration test but
showed a rectangle on dark terrain. It was rejected and corrected before registration. The encoded quality
gate now also rejects excessive diffuse alpha (while allowing ordinary soft edges and existing magical glows).
All 51 other registered atlases passed this gate; the new Shrimpoo atlas passed it as well.

## 27. The carpenter amphibians

![Tadstool, Croakabinet and Toadthrone before and after the illustrated overhaul](images/carpenter-amphibians-comparison.webp)

Tadstool retains the golden bar-pupilled eyes, cream belly, green tail and wooden carpenter's stool;
the four stool legs alternate contact as the tadpole holds the seat. Croakabinet keeps its wooden
four-drawer chest, brass knobs, mysterious eye in the open drawer and forehead finial, with naturally
connected frog limbs that brace and step. Toadthrone retains the gold crown with its red jewel,
three golden throne finials, cream belly and imposing green limbs; throne and body move together
through grounded steps and combat poses. All three have individually painted anticipation, strike,
guard, recoil, locomotion and blink frames.

![The three registered nine-pose atlases](images/carpenter-amphibians-poses.webp)

[Grounded walking preview](images/carpenter-amphibians-walk.gif).

![Croakabinet and Toadthrone in the live battle renderer](images/carpenter-amphibians-battle.webp)

![Tadstool and Croakabinet in a second live battle](images/carpenter-amphibians-battle-alt.webp)

55 of 107 species now have individually illustrated nine-frame atlases; 52 retain their procedural sprites.
All three initial sheets passed the encoded alpha quality check and were visually reviewed against dark
terrain. After registration, the batch command checked the 27 new encoded frames, regenerated the bestiary,
synchronized counts and exported the actual atlas previews once for the whole family. Only the three new
portrait checksums changed. All 79 focused tests across seven files passed. The browser decoded all
27 new cells at the shared baseline, checked stamps, exercised the seven distinct action/locomotion
textures and restored neutral with reduced motion. All 55 neutral portraits loaded; three full
action sheets were retained within the six-sheet limit. The single-file build succeeded and opened
from disk without uncaught errors or HTTP requests.

## 28. Human hero — chosen visual direction

![Chosen hand-inked storybook redesign of the human hero: front, right-facing side and rear](images/hero-restyle-reference.webp)

The first [nine-pose concept](images/hero-restyle-draft.webp) felt too glossy and generic. The selected
revision deliberately uses simpler matte blocks of pigment, more individual shapes, warmer ink lines,
freckles and a naturally shaped human gaze with defined lids and blue irises. It retains the oversized
silver helmet and red plume, brown hair, blue tunic, red cape, belt, dark trousers and brown boots.
The three neutral views establish the visual identity for later walking and dialogue artwork.

This is the chosen design reference, **not game textures yet**. When the human sprite pass resumes,
register the direction-specific frames to `SHEET` and the existing planted-foot anchor, mirror the side
view for the opposite direction, add distinct left/right walking contacts, front/side blink and speaking
expressions and a matched dialogue portrait, and check map readability in both projections. Keep the
procedural character as a fallback and reuse the hero's design for the reflection. The playable hero and
creature illustration count are unchanged by this reference update.

## 29. The storm jellyfish

![Drizzelly, Umbrellyfish and Tempestacle before and after the illustrated overhaul](images/storm-jellyfish-comparison.webp)

Drizzelly retains its lavender bell, three raincloud puffs, worried eyes and falling droplets.
Umbrellyfish keeps its alternating purple canopy panels, gold cap and tips, sly eyes and central
hook handle. Tempestacle retains the dark thundercloud crown, single icy blue eye, white lightning
marks and three bright yellow lightning tendrils. Their drawn contacts are alternating swimming
strokes rather than walking feet; the canopy or bell and its attached appendages move together.
All three have individually illustrated anticipation, strike, guard, recoil, locomotion and blink
frames, with the shared registration baseline for battle.

![The three registered nine-pose jellyfish atlases](images/storm-jellyfish-poses.webp)

[Swimming animation preview](images/storm-jellyfish-walk.gif).

![Umbrellyfish and Tempestacle in the live battle renderer](images/storm-jellyfish-battle.webp)

![Drizzelly and Umbrellyfish in a second live battle](images/storm-jellyfish-battle-alt.webp)

58 of 107 species now have individually illustrated nine-frame atlases; 49 retain their procedural sprites.
The three source sheets were registered and visually reviewed on dark terrain. All 27 new encoded
frames passed the batch quality checks; the bestiary regenerated all 107 portraits with exactly three
changed portrait checksums. All 82 focused tests across seven files passed. Live browser checks decoded
all 27 new cells at the shared baseline, checked stamps, exercised seven distinct action/locomotion
textures in both battle roles and confirmed reduced-motion neutral restoration. All 58 neutral portraits
loaded, with three full action sheets retained within the six-sheet limit. The offline HTML build
succeeded and opened from disk without uncaught errors or HTTP requests.


## 30. The mechanical hounds

![Tinkerrier, Ironmongrel and Cerburnace before and after the illustrated overhaul](images/mechanical-hounds-comparison.webp)

Tinkerrier keeps its scruffy brown coat, yellow eyes, brass-framed orange goggles and steel spanner
held firmly in its mouth. Ironmongrel retains its charcoal iron body, amber furnace eyes, red-orange
collar and gold tag, glowing orange seams, steel fangs and articulated hammer-tail. Cerburnace
keeps three distinct heads, its central forehead seam, narrow furnace eyes, flame behind the right
head and the glowing grated chest furnace. Their four legs brace and alternate through grounded
walking contacts while the tools, metalwork and expressive faces remain coherent. All three have
individually illustrated anticipation, strike, guard, recoil, locomotion and blink frames.

![The three registered nine-pose hound atlases](images/mechanical-hounds-poses.webp)

[Grounded walking preview](images/mechanical-hounds-walk.gif).

![Ironmongrel and Cerburnace in the live battle renderer](images/mechanical-hounds-battle.webp)

![Tinkerrier and Ironmongrel in a second live battle](images/mechanical-hounds-battle-alt.webp)

61 of 107 species now have individually illustrated nine-frame atlases; 46 retain their procedural sprites.
All 27 new encoded frames passed registration and alpha quality checks and were visually reviewed
against dark terrain. The batch regenerated all 107 portraits with exactly three changed portrait
checksums, synchronized the guide counts, and produced the review previews. All 85 focused tests
across seven files passed. Live browser checks decoded all 27 new cells at the shared baseline,
verified stamps, exercised seven distinct action/locomotion textures in both battle roles and
confirmed reduced-motion neutral restoration. All 61 neutral portraits loaded; three full action
sheets remained cached within the six-sheet limit. The single-file build opened offline without
uncaught errors or HTTP requests.


## 31. The volcanic goats

![Kindlekid, Cabrazier and Ibexplosion before and after the illustrated overhaul](images/volcanic-goats-comparison.webp)

Kindlekid keeps its cream coat, horizontal-pupilled yellow eyes, two matchstick horns (one lit),
red strap and wooden kindling bundle. Cabrazier retains its shaggy grey-purple coat, stern ember
eyes, pale goatee and bronze brazier bowl carried between dark curved horns. Ibexplosion keeps
its angular brown face, golden forehead fissure, white beard and two curled horns made of
rounded dark volcanic stones interspersed with incandescent lava nodes. Kindlekid and Ibexplosion
retain their original stone platforms, with hoof contacts and weight shifts on them; Cabrazier
walks with alternating cloven-hoof contacts, keeping its brazier attached between the horns.
All three have individually illustrated anticipation, strike, guard, recoil, locomotion and blink frames.

![The three registered nine-pose goat atlases](images/volcanic-goats-poses.webp)

[Hoof-contact animation preview](images/volcanic-goats-walk.gif).

![Cabrazier and Ibexplosion in the live battle renderer](images/volcanic-goats-battle.webp)

![Kindlekid and Cabrazier in a second live battle](images/volcanic-goats-battle-alt.webp)

64 of 107 species now have individually illustrated nine-frame atlases; 43 retain their procedural sprites.
All 27 new encoded frames passed registration and alpha quality checks and were visually reviewed
against dark terrain. The batch regenerated all 107 portraits with exactly three changed portrait
checksums, synchronized the guide counts, and produced the review previews. All 88 focused tests
across seven files passed. Live browser checks decoded all 27 new cells at the shared baseline,
verified stamps, exercised seven distinct action/locomotion textures in both battle roles and
confirmed reduced-motion neutral restoration. All 64 neutral portraits loaded; three full action
sheets remained cached within the six-sheet limit. The single-file build opened offline without
uncaught errors or HTTP requests.


## 32. The road moles

![Potmole, Tarmole and Moletorway before and after the illustrated overhaul](images/road-moles-comparison.webp)

Potmole retains the miner helmet and headlamp, round luminous goggles, pink snout, lilac belly,
ivory digging claws and surrounding dirt mound. Its locomotion uses alternating digging strokes
above the original mound. Tarmole retains the charcoal coat, stern ember eyes, three striped
road cones, orange fissure and silver road-compaction roller with its connected gold handle.
Its visible digging paw uses three consistently drawn claws instead of the original four.
Moletorway retains the helmet, golden lamp, wide pink muzzle, spiked steel shoulders and heavy
foreclaws; its belly road and attached diagonal back ramp keep their yellow lane markings
through every pose. The two larger moles use weighted contacts against the shared baseline,
with the roller braced against the ground. All three have individually illustrated anticipation,
strike, guard, recoil, locomotion and blink frames.

![The three registered nine-pose mole atlases](images/road-moles-poses.webp)

[Digging and walking animation preview](images/road-moles-walk.gif).

![Tarmole and Moletorway in the live battle renderer](images/road-moles-battle.webp)

![Potmole and Tarmole in a second live battle](images/road-moles-battle-alt.webp)

67 of 107 species now have individually illustrated nine-frame atlases; 40 retain their procedural sprites.
All 27 new encoded frames passed registration and alpha quality checks and were visually reviewed
against dark terrain. The batch regenerated all 107 portraits with exactly three changed portrait
checksums, synchronized the guide counts, and produced the review previews. All 91 focused tests
across seven files passed. Live browser checks decoded all 27 new cells at the shared baseline,
verified stamps, exercised seven distinct action/locomotion textures in both battle roles and
confirmed reduced-motion neutral restoration. All 67 neutral portraits loaded; three full action
sheets remained cached within the six-sheet limit. The single-file build opened offline without
uncaught errors or HTTP requests.


## 33. Art quality reset — Lancelynx standard

The complete review of 76 illustrated creatures and their 684 poses found that 43 could be
retained, 13 needed retouching, and 20 needed repainting. All technical atlas checks had passed,
but visible background rectangles on Beeswhacks and Waxcalibur and the flattening of the later
illustrations showed why geometry checks alone are not an art approval.

The reference is the original Lancelynx illustration: selective painterly detail, sculpted depth,
directional colored light, material-specific texture, organic anatomy, natural expressive eyes,
and readable silhouettes. Use Lancelynx as a separate style reference, the original sprite only as
an identity reference, and approve a new neutral character design before drawing the nine poses.
The corrected neutral design—not the old flat sheet—anchors each new atlas. Keep the 43 stronger
illustrations and the selected human hero design unchanged.

![Previously rejected drafts next to their corrected registered neutral portraits](images/art-quality-first-pass-drafts.webp)

This first pass corrects 11 of the 33 flagged creatures. Beeswhacks and Waxcalibur retain their
existing designs and pose order, with the background mattes removed. Dingbat, Belfright and
Cathedracula now have dimensional leathery wings, antique brass and sculpted cathedral stone.
Fawneral, Cariburial and Moosoleum have natural facial expressions, modeled fur, fabric, stone
and their original mourning props. Fawneral holds the flowers with a raised forelimb;
Cariburial has a separately corrected closed-eye frame. Quetzel, Quetzalcoat and Quetzalcoatlas
retain their original markings, layered feather crests, embroidery and serpentine coils, now
with directional light and material depth. The last nine were redrawn from rejected drafts and
are integrated for the first time, rather than counting a draft as complete.

![Before and after the first correction batch](images/art-quality-bells-memorials-quetzals-comparison.webp)

![The eleven registered nine-pose sprite atlases](images/art-quality-bells-memorials-quetzals-poses.webp)

[Movement preview](images/art-quality-bells-memorials-quetzals-walk.gif).

![Belfright and Cathedracula in battle](images/art-quality-bells-memorials-quetzals-battle-bells.webp)

![Cariburial and Moosoleum in battle](images/art-quality-bells-memorials-quetzals-battle-memorials.webp)

![Quetzalcoat and Quetzalcoatlas in battle](images/art-quality-bells-memorials-quetzals-battle-quetzals.webp)

![Dingbat and Fawneral in battle](images/art-quality-bells-memorials-quetzals-battle-first-stages.webp)

![Quetzel in battle](images/art-quality-bells-memorials-quetzals-battle-quetzel.webp)

![Cleaned Beeswhacks and Waxcalibur in battle](images/art-quality-bells-memorials-quetzals-battle-winged.webp)

76 of 107 species now have individually illustrated nine-frame atlases; 31 remain procedural.
All 99 corrected encoded frames passed geometry and alpha checks, and all 11 sheets were reviewed
against dark terrain. The complete export changed exactly 11 of the 107 portrait checksums.
All 100 focused tests across seven files passed. Live browser checks decoded all 99 changed
cells, verified stamps, exercised seven distinct action textures in both battle roles and
confirmed reduced-motion neutral restoration. All 76 neutral portraits loaded; two action atlases
were retained within the six-sheet limit. The built single-file HTML opened offline without
uncaught errors or HTTP requests.

**Remaining quality correction queue (22):**

- Repaint Drizzelly, Umbrellyfish, Tinkerrier, Ironmongrel, Cerburnace, Kindlekid, Cabrazier,
  Ibexplosion, Potmole, Tarmole and Moletorway; retouch Tempestacle within its family.
- Retouch Paprigka, Peacrackatoa, Axoladle, Sturgeneral, Shrimpoo, Lobstyler, Crabarossa,
  Tadstool, Croakabinet and Toadthrone, retaining the existing identities and articulated poses.

## 34. Quality corrections: hounds, fire goats, construction moles and storm jellyfish

The second correction batch repaints eleven flagged creatures and retouches Tempestacle.
Tinkerrier's fur and wrench, Ironmongrel's metal plating and hammer, and Cerburnace's
three heads and furnace are modeled as real forms. Kindlekid retains its matchsticks,
Cabrazier its brazier, and Ibexplosion its arc of heated horn segments. Cabrazier's
neutral pose uses its original freestanding silhouette rather than adding a permanent base.
Potmole, Tarmole and Moletorway now have fur, distinct construction materials and weight.
Drizzelly, Umbrellyfish and Tempestacle have dimensional cloud or jelly bodies, consistent
tendril articulation and distinct expressions. The first Umbrellyfish sheet was rejected
because of a background matte; the revised transparent atlas passed review.

![Before and after the second correction batch](images/art-quality-hounds-goats-moles-jellies-comparison.webp)

![Registered nine-pose sprite atlases](images/art-quality-hounds-goats-moles-jellies-poses.webp)

[Movement preview](images/art-quality-hounds-goats-moles-jellies-walk.gif).

![Hounds in battle](images/art-quality-hounds-goats-moles-jellies-battle-hounds.webp)

![Cerburnace and Kindlekid in battle](images/art-quality-hounds-goats-moles-jellies-battle-hounds-goats.webp)

![Cabrazier and Ibexplosion in battle](images/art-quality-hounds-goats-moles-jellies-battle-goats.webp)

![Construction moles in battle](images/art-quality-hounds-goats-moles-jellies-battle-moles.webp)

![Moletorway and Drizzelly in battle](images/art-quality-hounds-goats-moles-jellies-battle-moles-jellies.webp)

![Storm jellyfish in battle](images/art-quality-hounds-goats-moles-jellies-battle-jellies.webp)

All 108 registered frames passed encoded checks, and all 12 sheets were inspected over
dark terrain. Exactly the twelve selected portrait checksums changed. The 100 focused
tests passed, and the built single-file game loaded offline without HTTP requests.
The live browser decoded all 108 changed cells, verified stamps, exercised both battle roles
and reduced motion, and retained two action sheets within the six-sheet memory limit.
76 of 107 species remain individually illustrated.

**23 of 33 flagged creatures corrected.** The ten remaining retouches are Paprigka,
Peacrackatoa, Axoladle, Sturgeneral, Shrimpoo, Lobstyler, Crabarossa, Tadstool, Croakabinet
and Toadthrone.

## 35. Quality corrections: final ten retouches and audit closure

The final batch preserves the existing designs while repainting their surfaces and facial
expression. Paprigka has short directional bristles and a modeled pepper; Peacrackatoa
has layered feathers and controlled luminous tail eyes. Axoladle retains its cheerful
closed-eye expression, coat and ladle; Sturgeneral retains its hat, whiskers, medals
and saber. Shrimpoo, Lobstyler and Crabarossa have articulated shell segments, modeled
soap, hair and work tools. The frog family's wood grain, brass fittings, rounded skin
and expressions are differentiated while the furniture silhouettes stay recognizable.
Shrimpoo's first retouch was rejected for a translucent matte and regenerated with
clean transparency.

![Before and after the final retouches](images/art-quality-retouches-comparison.webp)

![Registered nine-pose sprite atlases](images/art-quality-retouches-poses.webp)

[Movement preview](images/art-quality-retouches-walk.gif).

![Paprigka and Peacrackatoa in battle](images/art-quality-retouches-battle-paprigka-peacrackatoa.webp)

![Axoladle and Sturgeneral in battle](images/art-quality-retouches-battle-axoladle-sturgeneral.webp)

![Shrimpoo and Lobstyler in battle](images/art-quality-retouches-battle-shrimpoo-lobstyler.webp)

![Crabarossa and Tadstool in battle](images/art-quality-retouches-battle-crabarossa-tadstool.webp)

![Croakabinet and Toadthrone in battle](images/art-quality-retouches-battle-croakabinet-toadthrone.webp)

The final 90 frames passed encoded checks, dark-background visual review, browser
decoding, both battle roles, stamp checks and reduced motion. All 100 focused tests
passed, and the final offline single-file build loaded without HTTP requests.
The full encoded registry check passed all 684 frames across 76 species.

The three correction batches complete the **33 flagged creatures** (20 repaints and
13 retouches), with 297 corrected nine-pose cells. The manifest comparison confirms
exactly 33 changed bestiary portraits and 74 unchanged portraits: the 43 approved
illustrated creatures and the 31 procedural species. The hero, terrain, mechanics
and other artwork are unchanged. The bestiary remains at 76 illustrated of 107
species; continue with the 31 remaining procedural species only after confirming the
revised art direction.

## 36. Final bestiary completion: first twelve of the remaining 31

The final illustration phase uses the original procedural portrait as the identity reference
and Lancelynx as the strict quality benchmark. Each creature receives nine distinct poses
rather than a procedural re-render. Acorntant and Squirrency have tactile fur, tailored
fabric, and their original acorns and coins; Jaguarnache required a second repaint to
achieve dimensional feline anatomy, fur, ceramic and copper. Crockodile retains its
painted vessel and scaled reptilian silhouette. Sootkit retains its chimney, hat and flame.
Recordadder, Dripphin and Narwrench preserve their instrument and plumbing props.
Manuskraken and Owlmighty retain the original books, layered tentacles or feathers and
distinct eyes. Ragnarook and Ballotross retain their original guardian motifs.

![Before and after the first twelve final creatures](images/final-bestiary-batch-1-comparison.webp)

![Registered poses](images/final-bestiary-batch-1-poses.webp)

[Movement preview](images/final-bestiary-batch-1-walk.gif).

![Acorntant And Recordadder in battle](images/final-bestiary-batch1-battle-acorntant-recordadder.webp)

![Crockodile And Squirrency in battle](images/final-bestiary-batch1-battle-crockodile-squirrency.webp)

![Dripphin And Ballotross in battle](images/final-bestiary-batch1-battle-dripphin-ballotross.webp)

![Jaguarnache And Sootkit in battle](images/final-bestiary-batch1-battle-jaguarnache-sootkit.webp)

![Manuskraken And Owlmighty in battle](images/final-bestiary-batch1-battle-manuskraken-owlmighty.webp)

![Narwrench And Ragnarook in battle](images/final-bestiary-batch1-battle-narwrench-ragnarook.webp)

88 of 107 species now have individually illustrated, registered nine-pose atlases.
All 108 new encoded and decoded cells passed validation, as did stamp and both battle-role
checks, reduced motion and the six-sheet action cache limit. The export changed exactly
12 portrait checksums. All 112 focused tests passed, and the production single-file game
loaded offline with no HTTP requests. All 563 full regression tests for the preceding
76-species correction milestone also passed. The remaining 19 species will be integrated
only after passing the same visual and technical gates.

## 37. Final bestiary completion: eleven further creatures

The second completion batch includes Balamocha, Tollwether, Kilnosaur, Cerberest,
Claygator, Leviatap, Calamarchive, Ocelatte, Oboa, Squidoodle and Stoatosphere.
Ocelatte, Squidoodle and Kilnosaur each underwent a second repaint to replace
flat facial treatment with modeled anatomy and tactile material depth. The coffee,
ceramic, construction, archival and musical props remain recognizable, as do
Cerberest's three heads and serpent tail and the two legendary creatures' original motifs.
The revised neutral poses and all distinct action drawings were inspected over dark terrain
before atlas registration and integration.

![Before and after the second completion batch](images/final-bestiary-batch-2-comparison.webp)

![Registered poses](images/final-bestiary-batch-2-poses.webp)

[Movement preview](images/final-bestiary-batch-2-walk.gif).

![Balamocha And Tollwether in battle](images/final-bestiary-batch2-battle-balamocha-tollwether.webp)

![Calamarchive And Ocelatte in battle](images/final-bestiary-batch2-battle-calamarchive-ocelatte.webp)

![Claygator And Leviatap in battle](images/final-bestiary-batch2-battle-claygator-leviatap.webp)

![Kilnosaur And Cerberest in battle](images/final-bestiary-batch2-battle-kilnosaur-cerberest.webp)

![Oboa And Squidoodle in battle](images/final-bestiary-batch2-battle-oboa-squidoodle.webp)

![Stoatosphere And Lancelynx in battle](images/final-bestiary-batch2-battle-stoatosphere-lancelynx.webp)

99 of 107 species now have individually illustrated atlases.
All 99 new encoded and decoded cells passed validation, both battle roles and stamps
were exercised, reduced motion was verified and action atlases remained within the
six-sheet limit. Exactly 11 portrait checksums changed. All 123 focused tests passed,
the production build succeeded and the game opened offline without HTTP requests.
The final eight species will complete the bestiary.

## 38. Bestiary complete: final eight creatures and 107/107 illustration milestone

Owlmanac, Itzamnesia, Treasurrel, Krakendelabra, Owlphabet, Symphython, Fafnirvana
and Smokestoat complete the remaining illustration queue. The original owl scholar
props, squirrel regalia, elaborate pipe organ and crowned or candle-lit legendary
silhouettes are retained with hand-painted material depth and expressive eyes.
Smokestoat's first sheet was rejected for ambiguous separation of its brush and
neighboring pose; the revised artwork has complete silhouettes and clean gutters.
All eight registered sheets were reviewed against Lancelynx and dark terrain.

![Before and after the final eight creatures](images/final-bestiary-batch-3-comparison.webp)

![Registered poses](images/final-bestiary-batch-3-poses.webp)

[Movement preview](images/final-bestiary-batch-3-walk.gif).

![Fafnirvana And Smokestoat in battle](images/final-bestiary-batch3-battle-fafnirvana-smokestoat.webp)

![Owlmanac And Itzamnesia in battle](images/final-bestiary-batch3-battle-owlmanac-itzamnesia.webp)

![Owlphabet And Symphython in battle](images/final-bestiary-batch3-battle-owlphabet-symphython.webp)

![Treasurrel And Krakendelabra in battle](images/final-bestiary-batch3-battle-treasurrel-krakendelabra.webp)

**107 of 107 species now have their own nine-pose sprite atlases.**
The final three completion batches added 31 monsters and 279 individually drawn
and registered cells, without replacing the 76 approved portraits. The full manifest
comparison confirmed precisely 31 changed portraits and 76 unchanged. All 963
encoded cells across the entire registry passed alpha and geometry checks.
The final eight passed 72 new decoded cell checks, live battle and stamp checks,
reduced motion, and the six-sheet action cache limit. All 107 neutral portraits
loaded with two retained action sheets. The final focused suite passed 131 tests.
The complete registry revealed a TypeScript inference edge case in the generated
bestiary tracker; the remaining-species filter retains an explicit boolean return
type so the tracker continues to support future unillustrated additions. The
production build now passes, and the 40.94 MB single-file HTML opened offline
with no uncaught errors or HTTP requests. All five bestiary tests also passed
after the type fix. The complete regression suite passed all 594 tests across
32 test files.

The original Lancelynx, approved hero, terrain, and mechanics were preserved.
All creature families and legendary creatures are represented in the illustrated
Roll of Honour, bestiary and battle rendering. The procedural art fallback is
retained for future species; no current species relies on it.

## 39. Steady blinks and three turned heads

The ninth cell of every sheet was a drawing of its own, a little larger or further to one side than the neutral
one. Shown for an eighth of a second, it made the whole creature twitch: the two outlines had a median of 88%
in common, and Oboa's only 65%. `npm run bestiary:blink` finds where the face of the blink drawing belongs on
the neutral drawing, compares only what is around the eyes, and brings over the eyelids. The outline is now
the neutral one, pixel for pixel, for all 107 species. `npm run bestiary:check` rejects a sheet with less than
99% in common.

The right steps of Recordadder, Ragnarook and Fafnirvana looked the other way, so their heads turned around
in the middle of a walk. Those three cells are mirrored. The right steps of Itzamnesia, Calamarchive, Owlmighty
and Stoatosphere have the same problem and still need a new drawing: mirroring would swap the props in their hands,
or move the moon to the other side.

Belfright's eye region was on its mouth, for the blink and for the close-up in battle. It is on the eyes now.

The bestiary fingerprint rounds the coordinates of the drawings to a millionth. Node 22 and Node 24 disagree about
the last digit of a sine, so a manifest made with one never passed the test on the other.

Every sheet was encoded once more, at the quality of `npm run bestiary:register`. The other cells differ from before by
compression only (at least 37 dB), and all portraits were exported again.

## 40. Legends tower again, and drawings arrive when they are needed

**Legends.** Every sheet has cells of 308 pixels, so on them a dragon is as tall as a mouse. The procedural legends
had been drawn 1.8 to 2.7 times as tall as everybody else. `LEGENDS` in `illustrationFrames.ts` has those proportions
again, one number per legend, and `framingOf()` turns it into the size of the finished picture. The battle, the map,
the close-up of the eyes and the Roll of Honour all follow from that.

Their six sheets now have cells of 616 pixels, because the old ones would have been a blur at that size. They were enlarged
from the approved sheets with Real-ESRGAN (`realesrgan-x4plus` for the paint, `realesr-animevideov3` for the outline), and
not drawn again: the tones are corrected back to the original, the feet stay on the ground line, and the blink only
has new pixels at the eyelids. If the original artwork is still around at a higher resolution, it is better than this.
`npm run bestiary:register` makes cells of 616 pixels for a legend.

**Loading.** `npm run build` no longer puts the sheets into the page. The page has everybody as a stamp (`src/art/stamps.webp`,
one sheet, written by `npm run bestiary:art`), and that is enough for every menu and every map. A big sheet is only
fetched for whoever is about to fight, evolve or work on the dam:

- While you walk, your team and whoever lives on this map are downloaded in the background, and not decoded.
  Not if the browser has been asked to save data.
- A battle starts to load when the exclamation mark appears, and waits for at most five seconds. After that it begins with
  enlarged stamps. When a sheet arrives later, the pictures on stage are painted again from it, in the middle of the fight.
- If a sheet doesn't arrive, that creature stands still in its stamp, and the next fight asks for it again.
- The info page opens at once, and gets sharper when the sheet is there.
- On a map, a creature begins to blink when its closed eyes have arrived.

`npm run build:offline` writes the page as it was before: one file with everything in it, for a double-click. Browsers don't let a
page from a disk read the files next to it, so there the normal build only has the stamps.

## 41. Ground that belongs to a place

The existing ground painter now gives each natural region its own pigments and softens only appropriate material
joins. Small hashed accents stay on blocked tree and rock tiles, using the existing models and the same sprite count.
Firs are more common in the heights and woodland margins favor stumps and mushrooms. No changes to the encounter
map, puzzles, weather or save rules. See [the terrain audit, comparison plates and test results](BIOME_POLISH.md).

## Future illustration maintenance

For larger batches, the preview exporter supports up to 18 species in a single comparison,
pose sheet and movement loop. After manually registering the sheets, adding their eye regions to the registry
and reviewing their appearance on light and dark terrain, run the single batch command:

`npm run bestiary:batch -- <previous-git-ref> <output-prefix> <species-id>...`

It checks the selected encoded atlases and the entire registry, rebuilds the bestiary and its manifest,
synchronizes the guide counts, creates the comparison/pose/movement previews, runs the focused art and documentation
tests with two workers, and builds the game. It stops on the first failure without writing to Git.
Review the actual battle and stamps before committing; keep full regression runs for milestones. `npm run bestiary` now also synchronizes the illustration count in
both README files and the design guide. Use the encoded atlas check and targeted art, cache
and documentation tests for each batch; reserve the full regression suite for major milestones
and the completed bestiary.

The approved pattern is to illustrate one family concept at a time: use each original sprite as the identity reference
and Lancelynx as a separate illustration-quality reference; accept the corrected neutral artwork against Lancelynx before
using it as the anchor for the combat and movement sheets. Reject any regression into flat icon shapes, texture-only
cutouts or visible background mattes even when automated tests pass. Draw matching
movement, recoil and blink poses. Register the nine cells to a shared ground line, check the held props and joints
in every pose, preview the actual atlas in battle and at stamp size, then refresh the bestiary manifest and the
affected screenshots before committing the next group. Preserve distinctive expression, silhouette and identifying
props rather than changing the whole bestiary at once.
