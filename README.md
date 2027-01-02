# Ferrow Valley

**The creatures have walked off the job. The valley needs a hero. Ask, don't capture.**

Ferrow Valley is a free, storybook creature-recruiting RPG with an original mock-epic adventure,
tactical turn-based battles and environmental puzzles. All seven chapters are playable.

**[Play in English](https://tironiluca.github.io/ferrow-valley/?lang=en) · [Gioca in italiano](https://tironiluca.github.io/ferrow-valley/?lang=it) · [README in italiano](README.it.md)**

107 illustrated creatures · 10 elements · 200 moves · 7 chapters · 4 seasons

Desktop and mobile browsers · Keyboard and touch · No account · Installable, and works offline

[![Test and deploy](https://github.com/tironiluca/ferrow-valley/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/tironiluca/ferrow-valley/actions/workflows/pages.yml)

[Features](#features) · [Screenshots](#screenshots) · [Controls](#controls) · [Run locally](#run-it-yourself) · [Design lessons](#learn-from-it) · [Concept artwork](#concept-artwork)

![The village: the Heroes' Guild, a mill, a river, and long grass](public/preview.png)

> HERO WANTED. IMMEDIATE DESTINY. Own sword preferred.

Every creature in Ferrow Valley walked off the job on the same night. The mill has stopped, the lamps are out, and you are
the new Hero of a valley that did not know it had ordered one. There is no dragon. Your squire is a cat. You can't force anyone
to come back: you have to work out what they want, and ask.

The tone is mock-epic: a grand heroic saga, full of oracles, pacts and prophecies, that keeps tripping over its own cape.

## Screenshots

Gameplay captures from the illustrated edition, using staged example save states. The last row shows late-game creatures.

| | |
| --- | --- |
| ![Making a vow to a wild creature](docs/images/offer.png) | ![The mountain road at night, lit by lamps](docs/images/road.png) |
| ![Ten ledges down a waterfall, with a keeper on each](docs/images/labours.png) | ![The progress page: a waterfall chart and ten labours](docs/images/progress.png) |
| ![A mountain village in autumn, built by the creatures themselves](docs/images/meadow.png) | ![The first village again, under the first snow](docs/images/winter.png) |
| ![A black shape in front of a black sun, and a name in gold: Ragnarook, the end of the world](docs/images/legend.png) | ![Krakendelabra, a kraken with a candle on every arm, facing a creature on a dark shore](docs/images/beast.png) |

## Features

- **Ask, don't capture.** Watch how a creature behaves, vow it the right thing, and choose how solemnly.
- **Luck you can manage.** Save up glory to boost a move or a vow, and equip skills that change the odds.
- **Grow a team.** A hundred and seven creatures in ten elements, families of three, levels up to 100, and two hundred moves.
- **Face a legend.** A dragon that has let go of its hoard, a kraken that has laid the table, the end of the world, which was on time, an iguana that has forgotten why it invented writing, and a dog with a day off. Five beasts far above everybody else, and a bird
  with a ballot box. They wear a crown, so you can't say that nobody warned you.
- **No two alike.** Everybody is born with gifts of their own, graded from F to S+. You only find out once they have joined you, and they grow in their own way.
- **Explore a living valley.** Follow tracks, investigate burrows and search ripples in meadows, woods, field edges, caves, slopes and riversides. These encounters are optional; streets and story puzzles remain safe.
- **Bring a light.** The mountain road is pitch dark. Travel with somebody who glows, and light the lamps on the way.
- **Look behind things.** Eighteen kinds of items, from a flask of tea to a second-hand thunderbolt, and eighty-four places in the valley where somebody has left one. Your cat
  can smell the buried ones.
- **Ask for a wonder.** Thorns, boulders, rivers and gaps are in your way, and none of them is a problem for the right creature. Learn how to ask from four old stones, then try the
  ten puzzles on the way down the waterfall. You can always start one over.
- **Go into the pyramid.** It has been standing there the whole time. In spring it opens, and behind every door there is another idea: six lords, a floor that counts, a house without light.
- **Meet yourself.** The way to the High Meadow goes through a mountain in which everything comes back to you: first your voice, then somebody in your helmet who does whatever you do, the wrong way round.
- **Move a river.** Under the mill there are three channels and one river, so there is always water in exactly one of them. Every lever helps you, and is in your way.
- **Fall over with dignity.** The last way up is over the ice. You don't choose where you go, only in which direction, and what stops you is up to you.
- **Go down, and come back up.** Every epic has a trip to the underworld. This one has a ferrywoman, a man with a boulder who is nearly there, and four kinds of puzzles that are longer than everything upstairs. There is a button that takes back a step.
- **Twenty-three challengers.** Other chosen ones, creatures with something to prove, and the keepers of the Ten Labours, from the Oracle to the
  Burden of Atlas. They think before they move. Three of them have a second duel, with a rule of its own.
- **Secrets.** There are some. That is all this file has to say about it.
- **See how far you are.** A waterfall chart of your whole legend, and ten ledges to tick off.
- **A story with an ending.** Seven chapters, four seasons, and a last battle without an enemy.
- **Two views.** Switch between top-down and isometric whenever you like.

All seven chapters are playable, from the first letter to the last. It is also a learning project, so the
design decisions are written down as [lessons](#learn-from-it).

## Controls

| Action | Keys | Touch |
| --- | --- | --- |
| Walk | Arrows or WASD | The cross on the screen (a stick in the isometric view): tap for one step, hold to walk. Or tap where you want to go |
| Leap, push, cut, ride | Walk into it | Tap it |
| Talk, look | Space, Enter or E | A, or tap the person or thing, or yourself for what you stand on |
| Boost in battle | B | Boost button |
| Change the kind of vow | V | Vow button, while making a vow |
| Menu | M | Menu button |
| Team, skills | T, K | In the menu |
| How it works | H | In the menu |
| The next one in your team | 1 to 6 | Swipe left or right, or tap a face |
| Switch view | V, outside battle | View button |

## Visual polish and accessibility

The party HUD shows portraits, health and experience on larger screens, and compact health-ring portraits on phones.
The active leader has a gold outline. The main menu uses familiar symbols beside the written options.
Small houses are framed as complete rooms, with a closer view when the screen allows.
Battle creatures breathe, blink and flex tails, wings or foliage while you choose; they react to the direction of a hit. Reduced-motion preferences suppress decorative motion, and "Movement" in the menu does the same for this game only. Healing and successful vows use grounded breaths and bows, not jumps.
In the world, people, young creatures and giants have different idle rhythms; stationary creatures share the planted pose animations from battle.
Walking uses alternating footfalls with a steady body height; only a deliberate gap-crossing wonder lifts the hero.
The cast has more natural storybook proportions, tapered cloth and limbs, matte shadows and quieter eyes; Lancelynx has a more feline silhouette.
Creature portraits use warm, matte paint, coloured ink and subdued ordinary eye glints; magical lights and constructed armour remain distinct. <!-- bestiary-progress -->**107/107 species**<!-- /bestiary-progress --> have nine individually illustrated, registered frames: neutral, anticipation, attack, guard, recoil, two locomotion contacts, passing and blink. The distinctive eyes, silhouettes and held props are preserved; legs walk rather than hop, aquatic spirits follow their waterline, and flying moths use wing strokes. [First evolution families](docs/images/evolution-families-comparison.webp), [Lamplighter and Timekeeper families](docs/images/lamplight-timekeepers-comparison.webp), [Harvest and Seafarer families](docs/images/harvest-seafarers-comparison.webp), [Locksmith family](docs/images/locksmiths-comparison.webp), [Weaver and Baker families](docs/images/weavers-bakers-comparison.webp), [Scarecrow family](docs/images/scarecrows-comparison.webp), [combat poses](docs/images/weavers-bakers-poses.webp), [movement loop](docs/images/scarecrows-walk.gif), and [completion tracker](docs/BESTIARY.md#illustration-progress-by-evolution-family). See the [complete comparison and animation log](docs/VISUAL_POLISH.md).
The scenery has its own light and weather, from meadow petals to waterfall mist and drifting winter flakes.
Every element has a shape as well as a colour. What has been checked, and what hasn't, is in [the accessibility notes](docs/ACCESSIBILITY.md).
A new game opens with an illustrated title cover; an existing save takes you directly back to the valley.
Creature profiles show the essentials first, with detailed training charts available on demand; the Roll of Honour is an illustrated register.

### Concept artwork

The dedicated [`docs/issue-concept-art` branch](https://github.com/tironiluca/ferrow-valley/tree/docs/issue-concept-art) keeps concept illustrations for proposed enhancements separate from the playable game on `main`. Browse the [artwork gallery](https://github.com/tironiluca/ferrow-valley/tree/docs/issue-concept-art/docs/images/concepts) or the [GitHub issues](https://github.com/tironiluca/ferrow-valley/issues), where each relevant proposal includes its illustration. These AI-generated, gouache-and-watercolor-style studies are visual development references, not final game assets or gameplay screenshots.

## Saves and party selection

Tap a party member to put it in the lead. The game saves by itself, in your browser. There are no accounts and no tracking.
"Save" in the menu has three slots that only change when you say so, and "Load" takes you back. Where you were before you loaded is kept as well.
You can also copy a save as text, and paste it into another browser.

## Install it, or play without internet

Once you have opened the game, it opens without internet as well, with every creature whose big drawing it has already needed. Anybody else
is a little blurred until you are back online.

If you install it, it gets an icon and a window of its own, and it fetches all the drawings in the background: about 28 MB, unless your browser
is set to save data.

- **Chrome and Edge:** the install button in the address bar, or "Install app" in the menu of the browser.
- **iPhone and iPad:** Share, then "Add to Home Screen". The installed game keeps its own saves and can't see the ones in Safari, so
  copy yours as text first, and paste it there.

A new version is fetched while you play the old one, and is there the next time you open the game.

## Run it yourself

You need Node 22.18 or newer.

```bash
npm ci
npm run dev       # play at http://localhost:5173
npm test          # rules, map, story and balance
npm run progression # compare the late XP curve and uneven-party catch-up
npm run balance   # simulate thousands of battles; try: npm run balance 5 6 steadyHand,earlyBird
npm run challenges # the three duels with a rule: who wins if they read the card, and who if they don't
npm run bestiary  # write docs/BESTIARY.md again, after you have changed a creature
npm run bestiary:art # regenerate all creature portraits and stamps (ImageMagick with WebP support)
npm run icons     # draw the app icons again (ImageMagick with WebP support)
npm run build     # for a server: dist/index.html, dist/creatures with a drawing for everybody who can fight, and dist/sw.js for playing offline
npm run build:offline # one self-contained file that opens by double-click: dist-offline/index.html
```

Built with TypeScript, [Phaser](https://phaser.io) and Vite. Every push runs the tests, and every push to `main` puts the
game on GitHub Pages ([workflow](.github/workflows/pages.yml)).

| Folder | What it is | Knows about Phaser? |
| --- | --- | --- |
| `src/data` | Creatures, moves, skills, map, story. **Start here**: most of the game changes by editing these. | No |
| `src/text` | Everything the player reads, one file per language | No |
| `src/core` | The rules: battles, formulas, encounters, grid | No |
| `src/scenes` | What you see: asks `core` what happened, then animates it | Yes |
| `src/ui` | Menus and text, as plain DOM | No |
| `src/art` | Procedural scenery, illustrated creature atlases, portraits, skies and effects | Barely |

Adaptive encounters and rivals now scale to the strongest three travelling creatures, not the Guild collection; native and story limits remain.

`src/worker.ts` is the service worker, a program of its own that keeps the page and the drawings. `src/install.ts` is the game's side of it. Neither runs in `npm run dev`: to try them, use `npm run build` and `npm run preview`.

Overworld camera and room geometry live in `src/scenes/WorldCamera.ts` and `roomFraming.ts`, independently of the movement and story controller. Projection changes replace the old camera bounds before following the player.

### Add a language

Copy `src/text/it.ts`, translate it, and list it in `src/text/index.ts`. English defines which texts exist, so if one is
missing the project doesn't compile. Texts that need grammar are small functions, because languages disagree about
articles and plurals. The game picks the language of your browser, and you can change it in the menu.

## Learn from it

- [Lesson 1: from rules to a game](docs/lessons/01-from-rules-to-game.md): loops, decisions, luck, balance
- [Lesson 2: catching and growing](docs/lessons/02-catching-and-growing.md): bets, levels, evolution
- [Lesson 3: light and warnings](docs/lessons/03-light-and-warnings.md): teaching without text, fair difficulty, rules that tell a story (some chapter two spoilers)
- [Lesson 4: changing the costume](docs/lessons/04-changing-the-costume.md): what a theme is for, and who the joke is on (spoilers for chapter four)
- [Lesson 5: more, and better](docs/lessons/05-more-and-better.md): points, grades, ten elements, and attacks in three beats
- [Lesson 6: rivals, stairs and faces](docs/lessons/06-rivals-and-stairs.md): opponents who think, honest progress bars, and eyebrows (some chapter three spoilers)
- [Lesson 7: endings, and rules that break](docs/lessons/07-endings.md): taking something away, silence, a battle without an enemy (**spoilers**, ending included)
- [Lesson 8: things worth finding](docs/lessons/08-things-worth-finding.md): items that are answers, corners that are questions, and a wheel that was wrong from every side
- [Lesson 9: slower, and over the wall](docs/lessons/09-slower-and-over-the-wall.md): runaway numbers, keys with a face, and a player who never gets bored
- [Lesson 10: legends](docs/lessons/10-legends.md): how strong is strong, what that does to everybody else, and one sign for everything (gives away three of the beasts)
- [Lesson 11: rooms that teach](docs/lessons/11-rooms-that-teach.md): one idea per room, floors that count, and keys on the right side of the door (gives away the pyramid)
- [Lesson 12: three new rules](docs/lessons/12-three-new-rules.md): how to fill a thin chapter, rooms made by a program, and a second answer for whoever is stuck (gives away the cave, the mill and the gorge)
- [Lesson 13: things nobody has to find](docs/lessons/13-secrets.md): why you should never give the same answer twice, and what a secret is allowed to be worth (gives away one of them)
- [Lesson 14: the way down](docs/lessons/14-the-way-down.md): how to make a story longer without making it slower, punishments as level design, and a button that takes things back (gives away chapter seven)
- [Bestiary](docs/BESTIARY.md): every creature with its base stats and total, and who it grows into (**spoilers**)
- [Visual polish notes](docs/VISUAL_POLISH.md): interface, artwork and presentation decisions as they are implemented
- [Roadmap](docs/ROADMAP.md): what comes next, in which order, and what is waiting for a decision
- [Progression rebalance](docs/PROGRESSION.md): XP curve, measurements and remaining balance questions
- [Game design on one page](docs/GAME_DESIGN.md) (gives away one secret, and the ending further down)
- [The full story](docs/STORY.md) (**spoilers**, ending included)

These documents are in English only.

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/tironiluca/ferrow-valley/issues/new).
For a bug, include the browser, device, game language and steps to reproduce it.

## Licence

- **Code:** [MIT](LICENSE). Use it for anything, and keep the copyright notice.
- **Story, texts, art and documentation:** [CC BY-NC-SA 4.0](LICENSE-CONTENT.md). Share and adapt them with credit and under the
  same licence, but not commercially.

## Credits

The boost and equippable skills are inspired by *Octopath Traveler*, and the genre by classic monster-taming games. The world,
characters, art and text are original. A few creatures and one place owe something to the Maya world, with respect: the jaguar, step pyramids, maize and
cacao. The feathered serpent has a Nahuatl name here, Quetzalcoatl. The Maya call it Kukulkan. The font is [Atkinson Hyperlegible Next](https://fontsource.org/fonts/atkinson-hyperlegible-next), made by the Braille Institute for easy reading. Licences for the
font and for Phaser are in [third-party-licenses.txt](public/third-party-licenses.txt).
