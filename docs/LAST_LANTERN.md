# The Last Lantern (#15)

Chapter 2 has an optional, handcrafted restoration sequence. At each of the four existing lamps on the Unlit Road, light the lamp as usual with a willing glowing companion. An already lit lamp works for any travelling party, even if nobody now glows. Examine the post and choose **Align the reflectors**. Each board represents its local network of old lenses and mirrors; solve it to light a brass beacon in one of the gaps in the road.

| Lamp | Board | Real consequence |
| --- | --- | --- |
| South bend (14,17) | Two movable mirrors; learn to reflect a straight beam around a corner. | Beacon at (16,13) illuminates the south bridge approach. |
| Bridge approach (10,11) | A winding six-mirror board; follow the beam rather than changing the whole board at random. | Beacon at (5,11) fills the woodland-side dark gap. |
| Woodland bend (4,7) | A fixed prism sends two beams to two lenses, with a decoy mirror. | Beacon at (8,6) illuminates the turn back east. |
| Tallow approach (11,4) | Two prisms, three lenses and eight mirrors (one shared by two beams); align both branches. | Beacon at (13,1) lights the final approach to town. |

Rotate a mirror by clicking/tapping or using arrow keys/Tab and Enter/Space. Beam paths, mirror orientation, prism, source arrow, stones and dark/lit lenses use shapes as well as colour; the live lens count and cell labels explain the state without sound. Undo reverses a turn or a reset. Reset restores the authored board. Leave discards uncommitted mirror positions, never the light from earlier boards. Confirm becomes available only when every lens receives light. Source and ray direction are deterministic, stones stop a ray, a prism sends light straight and clockwise, and repeated ray states are bounded.

## Story, save and balance

- The original four lamp posts, glowing companion, lamp rewards, bridge puzzle, door to Tallow, and Josper/Tobin story beats are unchanged. The boards can be tackled independently when you reach each post, or skipped entirely. No additional rare creature, battle, cost, timer or story flag is required.
- The beacons add real local light, including the same visibility and wild-encounter rule the lamps already use. Wilderness away from the restored path remains dark. The restored network gives a fully lit walk between the village and Tallow **after** the bridge is mended, even without a glowing companion. It does not repair the bridge or unlock any story door.
- A completed beacon is remembered in the existing save's list of lit sources, with its own real map coordinate. Unsolved positions are deliberately temporary and can always be reset. Old v21/v22 saves, including saves already beyond Tallow, retain the original lamps and can complete the new boards later. The ordinary lamp progress percentage and atlas count still count the original posts, not the new beacons.
- The Hero's Notebook records the optional network after learning about lamps; Nell notices when the whole network shines. Restoring all four grants one solemn vow, once. No combat rewards or levelling bonus.
- The intended route adds four distinct puzzles and exploration decisions, but the issue's 20-minute timing target is not measured. This is intentionally a small optional pilot rather than a new mandatory gate. Human playtesting should establish duration, clarity and whether a future mandatory version would improve Chapter 2.

## In-game verification

[Desktop keyboard, English, first relay solved](images/last-lantern/desktop-solved.png) · [Mobile touch, Italian, final three-lens relay solved](images/last-lantern/mobile-solved-it.png)

These are screenshots of the implemented game, not concept mockups.
