# Progression and difficulty rebalance

Tracking [enhancement #6](https://github.com/tironiluca/ferrow-valley/issues/6).
This is an incremental balance pass, not a measured full playthrough. The story, optional Ten Labours, legendary
encounters, and puzzles should ask for different kinds of mastery. Level 100 remains the cap.

## Baseline and revised XP

The XP thresholds in `xpToNext` remain unchanged: 8 × level × 0.8 × sqrt(level), rounded. Existing save files
need no conversion, and the first evolution and early encounters retain exactly their previous XP. The initial measure
is the sum of XP thresholds divided by the reward for an ordinary, ungifted same-level opponent. It is an equivalent
number of wins for **one active creature**, not an estimate of actual game time or required encounters. It excludes
recruitment, skills, differing enemy levels, training consequences, or first-time challenger rewards.

From opponent level 21 onwards, the ordinary XP reward is multiplied by sqrt(opponent level / 20). Thus a fair fight
at higher levels is worth more, and the equivalent cost plateaus around 3.6 wins per level rather than increasing to 8.
A low-level fight never gains this bonus; the existing attention reduction for weak enemies still applies.

Generated with `npm run progression`:

| Target interval | Before (equivalent wins) | Revised |
| --- | ---: | ---: |
| 5 to 20 (story proxy) | 40.9 | 40.9 |
| 15 to 20 (Oracle to Sphinx) | 16.5 | 16.5 |
| 20 to 26 | 22.7 | 21.5 |
| 26 to 32 | 25.6 | 21.5 |
| 32 to 42 | 48.3 | 35.8 |
| 42 to 50 | 43.2 | 28.6 |
| 50 to 61 | 65.2 | 39.4 |
| 61 to 72 | 71.5 | 39.4 |
| 72 to 84 | 84.5 | 42.9 |
| 84 to 96 | 90.8 | 42.9 |
| **20 to 96** | **451.8** | **271.9** |

The initial estimate is a 40% reduction between levels 20 and 96. This leaves real battles, team composition, training
and glory decisions relevant. The four chapters after the High Meadow still deliberately ask for things other than
combat levels. No additional fights are required by the story or the puzzle rules.

## Uneven parties

A bench member normally earns half the XP of an equally levelled active creature. Against an opponent of level 20
or above, a companion more than three levels behind earns an additional 3.5 percentage points of share per extra
level of difference, up to 25 points. This stacks with the existing Good Example skill but never exceeds the active
share. Attention, XP skills, and the rule that a knocked-out companion earns no XP still apply. The actual engine
and balance simulator now share one XP calculation.

A seeded, training-only experiment: starting levels 40, 35, 30, 25, 20, 20; 25 guaranteed wins against a level 40
opponent, the same lead in front throughout, no skills or evolution:

| Formula | Final party levels | Spread |
| --- | --- | ---: |
| Before | 44, 38, 34, 31, 28, 28 | 16 |
| Revised | 45, 39, 37, 35, 33, 33 | 12 |

This demonstrates faster catch-up under controlled conditions; it does not measure victory probabilities or recovery
from a lost fight. Training remains tied to participating in battles, not bench XP.

## Still to validate

- Active-party-aware encounter and challenger scaling, with story gates intact.
- One-time milestone/first-win progression rewards, if needed to reduce reliance on repeated encounters further.
- Playtest the story route, exploration and every Labour with ordinary and legendary parties.
- Evaluate careful vs careless play, recovery, puzzle hints and endgame tactical difficulty independently of raw XP.

Do not turn this into a universal flattening of the valley. Keep the early pace and the reasons to learn to play well.
