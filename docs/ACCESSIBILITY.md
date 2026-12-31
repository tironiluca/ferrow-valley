# Accessibility

What was looked at for [#4](https://github.com/tironiluca/ferrow-valley/issues/4), what was wrong, and what keeps it from coming back.
It was measured in Chromium on every page of the menu, in Italian, on a desktop, on a phone and on a phone held sideways.
No screen reader was used for this, and nobody with low vision was asked. That is the next thing worth doing.

## Findings

| What | How it was | Now |
| --- | --- | --- |
| White on the red buttons ("Menu", "A") | Contrast 2.0 to 2.7 | At least 4.5 on the red itself. The cross and "A" are also less see-through, because the grass shines through them |
| The small print and "Back" on a button that is selected or lit up | 3.6 to 4.4 | At least 4.5: small print on gold, green and royal buttons gets the lighter ink, and the glow behind it is a little weaker |
| Names of the elements | Readable, but the sign next to them was always the same gem. Only the colour was different | Ten shapes, one each: flame, leaf, waves, wind, peak, shield, moon, book, flask, and a plain dot |
| Tiny print | 11 px on the smallest phones and in the key of the progress page | Nothing below 12 px |
| Making a vow in a fight | It spun through the air and shook the picture, even with reduced motion | It flies straight and nothing shakes. There is now one function for shaking and one for flashing, and both ask first |
| Water | The mill wheel and the waterfalls ran on, whatever you had asked for | They stand still with reduced motion |
| Asking for less movement | Only in the settings of your device | "Movement" in the menu, on this device and for this game. Until you touch it, the device decides |
| Tab key with a window open | Went on to the buttons underneath | Goes around inside the window |
| Screen readers | Only the profile was announced as a window | All of them are, with their title or their first sentence |
| Faces and buttons at the top of a phone | 38 px | They look the same, but the area that you can press is 43 by 50 |
| Rows of the progress page | 34 px | 42 px where there are thumbs |

## Already fine

- The channels under the mill have a colour **and** a number of strokes. The beads on the loom are numbered.
- What a wild creature wants is written out as a sentence. Whether a move is strong or weak is a word, and so is the blink of a rare one.
- Health is a length first and a colour second. In a fight and in the team it is a number as well.
- Every button can be reached with the arrow keys and shows a 3 px outline when it has the focus.
- Evolutions never flash more than three times a second, and with reduced motion they fade.
- Nothing is drawn as text on the canvas. All of the words are on the page, in both languages: a text that is missing in Italian
  doesn't compile. The page says which language it is in.

## Known, and not changed

- On a desktop the long names in the corner are cut off ("Lance..."). The label for screen readers has all of it, and so does the team page.
- The valley itself can't be played with a screen reader. Who stands where is only in the picture.
- There is no setting for bigger letters. The browser's zoom works.

## Checks

`tests/accessibility.test.ts` works out the contrast of every ink on every window from the stylesheet, and looks for print that is too small,
elements without a shape of their own, animations that don't stop, and code that shakes or flashes without asking.
It can't see the real page. If you change a colour or a layout, have a look at it on a phone as well.
