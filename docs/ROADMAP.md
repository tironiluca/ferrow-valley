# Roadmap

What gets built, in which order, and why. It covers every issue that was open on 31 December 2026.
The issues stay the place for details and acceptance criteria. This page only says what comes next and what is waiting for whom.

Three rules decide the order:

1. **Small and certain before large and uncertain.** Bugs first, then lines of text, then tools for the player, then new places to play.
2. **Nothing that several others build on comes late.** Save format, menus and the overworld scene are touched by nearly everything.
3. **No new hours before somebody has played the old ones.** #2, #3, #6 and #8 all say that they come from reading the source and not from watching players.

Each phase is a branch of its own, on top of the one before, because several of them change the same texts and the save format. Merge them in this order.

| Phase | Issues | Branch | Status |
| --- | --- | --- | --- |
| 0. Broken continuity | #10, #12 | `fix/sootkit-and-founder-continuity` (PR #23) | Ready to merge |
| 1. Lines that explain too little | #9, #11, #14 | `story/continuity-lines` | Done |
| 2. Finding somebody at the Guild | #25, first half | `feature/guild-favourites-and-filters` | Done |
| | #25, second half | `feature/guild-compare-and-parties` | Done |
| 3. Knowing where you were | #27 | `feature/heros-notebook` | Done |
| | #29, the map | `feature/valley-atlas` | Done |
| | #29, the way back | `feature/return-routes` | Done |
| 4. Looking at it properly | #21 | `feature/tall-grass` | Done |
| | #4 | `feature/accessibility` | Done, see [the findings](ACCESSIBILITY.md) |
| 5. Room to build | #5 | `refactor/overworld-encounters-and-routing` | Done (PR #40) |
| 6. More creatures in more places | #22 | `enhance/biome-wildlife` | Done (PR #41) |
| | #30 | `enhance/biome-transitions` | Done (PR #42) |
| | #24 | `feature/peaceful-encounters` | Done (PR #43), see [peaceful encounters](PEACEFUL_ENCOUNTERS.md) |
| 7. One of each, to try out | #15 | `feature/last-lantern` | Optional pilot ready for review, see [The Last Lantern](LAST_LANTERN.md) |
| | #26 | `feature/guild-commission` | Optional pilot ready for review, see [the first commission](GUILD_COMMISSION.md) |
| | #28 | `feature/tactical-challenges` | Optional pilot ready for review, see [duels with a rule](TACTICAL_CHALLENGES.md). Built before the playtest that rule 3 asks for: it is three fights that nobody has to find, and it can be taken out again |
| 8. The long expansion | #13, #16 to #20, #8 | `feature/story-expansion` | Ready to be played, see [the odd jobs](STORY_EXPANSION.md). In the smaller versions from [the table below](#what-was-decided). How long it takes is for players to say |
| A living valley | no issue, asked for directly | `feature/weather-and-daylight` | Done, see [the notes](VISUAL_POLISH.md#day-night-sun-clouds-rain-and-fog) |
| Playing on a train | no issue, asked for directly | `claude/sleepy-edison-5pghzi` | Done: the game can be installed and opens without internet |
| Alongside | #2, #3, #6 | | Needs players |
| Not scheduled | #1 | | Needs a decision |

## Why this order

**#25 before #27 and #29.** All three add to the menu, and #25 is the one that protects players from losing somebody by accident. Its first half is favourites and searching. Comparing two of them, parties you have written down, and searching by what somebody is good at are the second. A written-down party (`src/core/bands.ts`) only says who, and is checked again every time you call it: it follows the same rules as swapping them one by one, so it can't be used to get around any.

**#27 before #29.** The notebook can be worked out from what a save already knows. The atlas has to remember where you have been, and the notebook then has somewhere to point.

**The map of #29 before the way back.** Looking at a map can't break anything. Travelling on it can: most of the story happens when you walk through a door (`src/data/arrivals.ts`), and a shortcut that skips one of those doors skips a chapter. It gets a branch of its own, with a test that tries every shortcut after every flag. So the atlas doesn't jump: it walks the whole way by the rules of the game (`src/data/routes.ts`) and only leaves out the part where you watch.

**#21 before #22 and #30.** Tall grass is how the game says "somebody lives here". If creatures are to live elsewhere as well, that sign has to be right first.

**#5 before #22, #15 and #26.** `src/scenes/OverworldScene.ts` has 1,768 lines, and each of those three would add to it. Take out one responsibility at a time, with no change in behaviour, and only where the next feature needs the room.

**#26 before anybody has played the rest.** Rule 3 says to wait, and this one didn't. So it is one commission and not five, nothing in the story leads to it or waits for it, and whether there should be a second one is a question for whoever plays the first.

**#22 before #24.** A peaceful meeting needs a place to happen in, and #24 says itself that it builds on the wider habitats.

## What needs a decision

**Sound (#1).** `docs/GAME_DESIGN.md` lists it under "left out on purpose". Either that changes, or the issue can be closed.

## What was decided

**The long expansion (#8, #13, #16 to #20)** is built, and not quite as the issues describe it. As they were written, several of them worked against scenes that were already in the game:

| Issue | What it ran into | What it is now |
| --- | --- | --- |
| #13, the wheel | The plea says "*I* can fix it, if you say when". If the Hero fixes it, nobody has listened | You hold the water still on Thursday, and the Weirling does the repair |
| #16, the plans | The Ten Labours *are* the plan to mend the dam. Another set of plans would make them pointless | You find the first page of that plan, west of the High Meadow |
| #17, the repair | Fifty minutes between the Oxbough's "no" and the night would come right in the middle of the climax | Two of the eleven pages, which are the climax. The other nine are the night. What you did before decides how it starts |
| #18, the pact | At the dam Tobin asks the Gableback what it can do, for the first time. A training match before that takes the moment away | He learns to say nothing. He still hasn't asked anybody anything |
| #19, the verse | The third verse begins as the credits start | Six lines and an empty one. It gets sung at the end, as before |
| #20, the gate | In spring the Portcupine lifts the gate because Bram says good morning. A counterweight would put it out of work | A prop for the nights, so that it can go home |

`docs/STORY.md` calls the pleas "the smallest quests in the history of heroism", and an hour of puzzles would say the opposite. So these are short, and #8's two to three hours are probably not reached. Whether that is too little is a question for whoever plays it.

## What needs players

#2, #3 and the rest of #6 ask what people find confusing, slow or too hard, and only people can say. The least that would help: three who have never seen the game, for the first fifteen minutes (#2), and one who plays to the end of chapter six (#3, #6). Write down where they stop, what they try, and what they miss.

Part of #6 is done already: see [progression](PROGRESSION.md). Its figure of 452 wins from level 20 to 96 is about 272 now.
