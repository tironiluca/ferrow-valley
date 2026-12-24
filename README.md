# Ferrow Valley (working title)

A small creature-recruiting RPG in the browser. Every creature in the valley walked off the job on the same night.
You are the new courier, and you can't force anyone to come with you. You have to make them an offer.

Chapter one is playable from start to finish, in top-down and isometric view.

```bash
npm install
npm run dev       # play at http://localhost:5173
npm test          # rules, map and balance
npm run balance   # simulate thousands of battles; try: npm run balance 5 6 steadyHand,earlyBird
npm run build     # one self-contained file: dist/index.html
```

| Action | Keys | Touch |
| --- | --- | --- |
| Walk | Arrows or WASD | Tap where you want to go |
| Talk, look | Space, Enter or E | Tap the person or thing, or yourself for what you stand on |
| Boost in battle | B | Boost button |
| Skills (once you have the handbook) | K | Skills button |
| Switch view | V | View button |

Tap a party member to put it in the lead.

## Where things are

| Folder | What it is | Knows about Phaser? |
| --- | --- | --- |
| `src/data` | Creatures, moves, skills, map, story. **Start here**: most of the game changes by editing these. | No |
| `src/core` | The rules: battles, formulas, encounters, grid | No |
| `src/scenes` | What you see: asks `core` what happened, then animates it | Yes |
| `src/ui` | Menus and text, as plain DOM | No |
| `src/art` | Placeholder pixel art, generated from code | Barely |

## Learning

- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md): what the game is, on one page
- [docs/STORY.md](docs/STORY.md): the full story, ending included (spoilers)
- [docs/lessons/01-from-rules-to-game.md](docs/lessons/01-from-rules-to-game.md): lesson 1, with exercises
