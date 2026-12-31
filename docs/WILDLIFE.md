# Wildlife beyond the grass (#22)

Ferrow Valley's streets, cottages, shops and main story routes are not hunting grounds. The wild parts of its maps now have
small, fixed signs: a pair of tracks, ripples in or near the water, or the mouth of a burrow. The signs belong to ordinary
solid ground off the route. Walk beside one and press Space/A (or interact from the sign), or tap it from nearby.
Choosing **Investigate** starts one encounter; choosing **Leave in peace** simply returns to the world. After the mill runs, three common species may invite a [peaceful encounter](PEACEFUL_ENCOUNTERS.md) instead of sparring.
The signs have distinct silhouettes and are static in both camera views, including reduced motion.

## Every map, audited

| Map(s) | Habitat and encounter method | Limits |
| --- | --- | --- |
| `village` | Existing tall grass and reeds; tracks on the northern meadow edge and upstream bank ripples | Buildings, roads, bridge and square safe; bank sign opens after the mill runs, so Weirling recruitment before the mill still follows its original route. |
| `guild` | None | Home, desk and quest scenes. |
| `mill`, `cellar` | None | Indoor authored puzzles and story spaces; existing NPC encounters only. |
| `commons` | Existing grass, wheat and reeds; woodland-edge tracks, pond-edge ripples and field-edge burrow | Ordinary land and paths remain free of ambushes. |
| `further` | Existing thickets, maize and lagoon; woodland tracks, lagoon-edge ripples and crop-edge burrow | Temple, trail and NPCs retain their original roles. |
| `road` | Existing camp grass and darkness; rocky burrow and riverside ripples off the path when lit | A lit road is still safe. No sign is offered on a dark tile that already has random encounters. |
| `tallow`, `jospers` | None | Entire city and inn safe, including streets, entrances and buildings. |
| `echoCave` | Existing lakeside reeds; dry cave burrows | New signs only once High Meadow has been reached. |
| `firstGlass`, `secondGlass` | None | Reflection puzzles, both active and solved. |
| `pool` | Ripples at the mirror pool shore | Only after High Meadow is reached, when the Narcissus route is complete. |
| `highMeadow` | Tracks on the far-bank slope and ripples by its reeds | Only after the Labours are seen and the bridge is open. The settlement, volunteers and grass remain free of random encounters. |
| `waterfall` | Ripples on five cleared ledges | Each sign appears only after that ledge's keeper is beaten. Unfinished puzzles, bridges, stairs and actual rapids stay untouched. |
| `gorge`, `icefall` | Tracks on solid snow | Only after the dam is mended; never on sliding ice or during the route to the dam. |
| `dam` | Riverbank ripples and meadow/slope tracks | Spring only, after the climax; the council and night at the dam are untouched. |
| `lords`, `counting`, `roof` | None | Preserved authored pyramid rooms and roof. |
| `darkHouse` | Existing dark encounters after crossing | No new sign or change to the puzzle. |
| `jaguars` | Existing courtyard grass | No new encounter type inside the pyramid. |
| `landing`, `asphodel`, `hill`, `hilltop`, `loom`, `lethe`, `farBank`, `stairs`, `lastStairs` | None | Chapter seven stays fight-free. |

The marker coordinates are data, not new tiles, obstacles, doors or mandatory events. They are additionally filtered against
the live board, NPCs, treasures, map editions and lighting. Aquatic signs are investigated from the bank: starting a battle
while being carried across water or sliding on ice would interrupt a wonder/puzzle.

## Pacing and progression

- Original ambient tables, their encounter chance (16% before modifiers), four-step grace period, lamp safety and native levels remain unchanged.
- Sign searches require ten steps since the last battle (instead of the usual four-step grace plus a random roll), are guaranteed only after the player opts in, and respect the Cap of Hades. The step counter and flags are already in saves; there is no migration or new resource.
- Wildlife signs use the existing weighted pools, common/uncommon/rare distributions, foe styles, gifts, vows, native/adaptive progression caps and battle flow. New early signs use existing regional species and comparable native levels.
- Signs do not further the Ballotross hunt or change its miss counter; the existing ambient encounters remain the route. The existing rare-species bonus still applies once she has joined.
- Roll of Honour hints and the generated bestiary use the same habitat tables as the game; atlas and illustration preloading include all potential species in the current story edition, including the ones revealed by lighting lamps.
- Optional searches create zero extra encounters when ignored, even when walking over the markers. The theoretical default wait between ambient encounters on eligible ground is 4 + 1/0.16 = 10.25 steps, close to the sign's ten-step minimum. Real routes normally take longer. The simulation tests exercise readiness and rarity; a longer human playtest is still useful for tuning.

No new creature designs or assets were required. This is the encounter foundation for #30 (biome visuals) and [#24 (peaceful encounters)](PEACEFUL_ENCOUNTERS.md).
