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

## Adaptive difficulty: travelling party readiness

Some places used the highest level of every creature you owned, even someone left at the Guild. Rivals used the highest
level of anyone travelling. Both now use the weighted average of the three highest travelling levels: 50% the strongest,
25% each of the next two. A solo creature counts for its own level; a pair uses the mean. Fainted status, party order,
and stored high-level creatures do not affect the calculation.

The native encounter rows remain the floor, and the story and map limit still cap adaptive growth. Wild creatures scale
roughly one to five levels below readiness. Ballotross keeps her native level and hunt odds, but her adaptive level now
also respects the existing cap. The first meadow remains unscaled. Rivals retain their base teams and minimum levels (including the existing growth rules);
they still catch up by 70% of the readiness difference beyond a four-level lead. All five fixed legendary beast levels,
awe, types, HP, and combat rules are unchanged.

Example, against the Cyclops (base level 50, same catch-up rule):

| Travelling party | Readiness | Previous opponent max | Revised max |
| --- | ---: | ---: | ---: |
| 80, 26, 24, 20, 20, 20 | 53 | 68 | 50 |
| 80, 80, 80, 80, 80, 80 | 80 | 68 | 68 |
| 50, 49, 48, 48, 47, 45 | 49 | 50 | 50 |

This makes an uneven team easier to recover while keeping the ordinary progression and the final Labour's level 96 floor.
The stronger member still has weight, and farming opponents far below it earns little XP. The readiness example and the XP
model can both be reproduced with `npm run progression`.

### Controlled combat sample

The progression script also runs 80 seeded matches per cell, with the revised XP rules on both sides to isolate the
adaptive difficulty change. The party is composed of ordinary grown-up species with deterministic training, except
for the one-beast sample. All start at full HP, without skills, items or recruitment. Cells show win rate / mean
number of turns, including losses.

| Party and opponent | Old scaling, careful | Revised, careful | Revised, careless |
| --- | ---: | ---: | ---: |
| Uneven team versus Cyclops | 0% / 19.3 | 44% / 20.7 | 0% / 24.9 |
| Balanced team versus Cyclops | 100% / 20.8 | 100% / 20.8 | 6% / 29.7 |
| Ordinary level 90–92 team versus Atlas | 93% / 23.2 | 93% / 23.2 | 0% / 27.5 |
| One level-95 beast and level 90–91 companions versus Atlas | 99% / 23.1 | 99% / 23.1 | 1% / 31.5 |

This is a small, deliberately controlled combat sample rather than a route simulation or a guarantee of playtest results.
The uneven party gains a recovery path, balanced parties see no change, and the final Labour still rewards careful play.
The rates do not compare the old and new XP systems inside fights.

## Still to validate
- One-time milestone/first-win progression rewards, if needed to reduce reliance on repeated encounters further.
- Playtest the story route, exploration and every Labour with ordinary and legendary parties.
- Evaluate careful vs careless play, recovery, puzzle hints and endgame tactical difficulty independently of raw XP.

Do not turn this into a universal flattening of the valley. Keep the early pace and the reasons to learn to play well.
