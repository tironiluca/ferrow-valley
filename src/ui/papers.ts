import { hash } from '../art/colour.ts';
import type { Paper } from '../data/talks.ts';
import { el } from './dom.ts';

/*
 * Things you hold in your hand. The game is full of menus, and none of them is on paper, so that you notice when something is.
 */

const PAW = 'M12 13c-4 0-7 3-7 6 0 2 2 3 4 3 1 0 2-1 3-1s2 1 3 1c2 0 4-1 4-3 0-3-3-6-7-6zM4 9a2.2 3 0 1 0 .1 0zM9 4.5a2.3 3.2 0 1 0 .1 0zM15 4.5a2.3 3.2 0 1 0 .1 0zM20 9a2.2 3 0 1 0 .1 0z';
const HOOF = 'M44 8C22 10 10 34 12 62c1 18 9 30 20 30 9 0 13-10 14-24 1-20 2-42-2-60zM56 8c22 2 34 26 32 54-1 18-9 30-20 30-9 0-13-10-14-24-1-20-2-42 2-60z';

function drawing(path: string, size: number, className: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  shape.setAttribute('d', path);
  svg.append(shape);
  return svg;
}

/** Rows of paw prints. If you look closely, the last word is always the same one: three prints, close together, and a fourth. */
function writing(rows: number): HTMLElement {
  const text = el('div', 'prints');
  for (let y = 0; y < rows; y++) {
    const line = el('div');
    const last = y === rows - 1;
    const prints = last ? 4 : 6 + Math.floor(hash(y, rows, 201) * 4);
    for (let x = 0; x < prints; x++) {
      const paw = drawing(PAW, 24, 'paw');
      paw.style.rotate = `${last ? [-14, 6, -8, 20][x]! : (hash(x, y + rows, 202) - 0.5) * 70}deg`;
      paw.style.marginLeft = `${last ? (x === 3 ? 14 : 0) : hash(x, y, 203) > 0.72 ? 16 : 2}px`;
      line.append(paw);
    }
    text.append(line);
  }
  return text;
}

/** One stamp per letter, by somebody without thumbs. */
function stamped(line: string): HTMLElement {
  const row = el('p', 'stamped');
  row.setAttribute('aria-label', line);
  // A word in one piece, or a narrow phone would put the last letter of DESTINY in a line of its own.
  let i = 0;
  line.split(' ').forEach((word, k) => {
    const letters = el('span', 'word');
    letters.setAttribute('aria-hidden', 'true');
    for (const letter of word) {
      const one = el('span', '', letter);
      one.style.rotate = `${(hash(i, line.length, 204) - 0.5) * 11}deg`;
      one.style.translate = `0 ${(hash(i, line.length, 205) - 0.5) * 5}px`;
      letters.append(one);
      i++;
    }
    row.append(...(k > 0 ? [' ', letters] : [letters]));
  });
  return row;
}

/** What is on the front shows through from behind, and only the last word is large enough to read. */
function fromBehind(lastWord: string): HTMLElement {
  const back = el('div', 'behind');
  for (let y = 0; y < 9; y++) {
    const line = el('i');
    line.style.width = `${62 + hash(y, 3, 206) * 34}%`;
    back.append(line);
  }
  back.append(el('p', 'please', lastWord));
  return back;
}

export function drawPaper({ mark, lines, seals }: Paper): Element[] {
  if (mark === 'hoof') return [drawing(HOOF, 100, 'hoof')];
  if (mark === 'letter') return [fromBehind(lines.at(-1)!)];
  // Whoever made this one was in a hurry with the last word, or afraid of it.
  if (mark === 'call') return [...lines.map(stamped), drawing(PAW, 24, 'paw corner')];
  const read = lines.map((line, i) => el('p', i === lines.length - 1 ? 'please' : '', line));
  const stamps = el('div', 'seals');
  if (seals) stamps.append(el('b', 'under', seals.under), el('b', 'over', seals.over));
  return [stamps, writing(lines.length + 1), ...read];
}
