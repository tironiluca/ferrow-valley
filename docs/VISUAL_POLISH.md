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

## Next visual passes

Creature presentation and readable profiles, room framing, animation and combat feedback. Implement and verify each
pass separately; retain existing accessibility and reduced-motion behaviour.
