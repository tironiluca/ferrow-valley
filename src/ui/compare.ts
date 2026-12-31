import type { Grade } from '../core/gifts.ts';
import type { ElementId } from '../core/types.ts';
import { el, tint } from './dom.ts';

/** One of the two. The first is on the left. */
export interface Side {
  name: string;
  grade: Grade;
  crowned: boolean;
  picture: HTMLCanvasElement;
  element: { id: ElementId; name: string };
  moves: readonly { name: string; element: ElementId; about: string }[];
}
export interface Comparison {
  verdict: string;
  sides: readonly [Side, Side];
  /** `more`: whose is higher, for what can be higher. */
  rows: readonly { name: string; values: readonly [string, string]; more?: 0 | 1 }[];
  text: { element: string; moves: string; more: string; again: string; back: string };
}

/**
 * Two creatures side by side, in a table, because that is what it is: whoever listens to it hears which line and which of the two.
 * The higher number has a mark as well as a colour.
 */
export function comparePanel({ verdict, sides, rows, text }: Comparison, badge: (grade: Grade) => HTMLElement, done: (again: boolean) => void): { panel: HTMLElement; focus: HTMLElement } {
  const panel = el('div', 'panel menu versus');
  const table = el('table');
  // On a phone the stylesheet stacks every line, and a table that isn't drawn as one is no longer read out as one either. Unless it says so.
  const as = <T extends HTMLElement>(node: T, role: string): T => {
    node.setAttribute('role', role);
    return node;
  };
  as(table, 'table');
  const line = (name: string, cells: readonly (string | Node)[], kind = ''): HTMLTableRowElement => {
    const row = as(el('tr', kind), 'row');
    const head = as(el('th', '', name), 'rowheader');
    head.scope = 'row';
    row.append(head, ...cells.map((cell) => {
      const td = as(el('td'), 'cell');
      td.append(cell);
      return td;
    }));
    return row;
  };
  const head = as(el('tr', 'faces'), 'row');
  head.append(as(el('td'), 'cell'), ...sides.map(({ name, grade, crowned, picture }) => {
    const who = as(el('th', crowned ? 'crowned' : ''), 'columnheader');
    who.scope = 'col';
    const frame = el('span', 'frame');
    frame.append(picture, badge(grade));
    who.append(frame, el('b', '', name));
    return who;
  }));
  const top = as(el('thead'), 'rowgroup');
  top.append(head);
  const body = as(el('tbody'), 'rowgroup');
  body.append(
    ...rows.map(({ name, values, more }) => line(name, values.map((value, i) => {
      const said = el('span', more === i ? 'more' : '', value);
      if (more === i) said.append(el('span', 'unseen', ` (${text.more})`));
      return said;
    }))),
    line(text.element, sides.map(({ element }) => tint(el('span', 'gem', element.name), element.id))),
    line(text.moves, sides.map(({ moves }) => {
      const list = el('ul');
      list.append(...moves.map(({ name, element, about }) => {
        const move = el('li');
        move.append(tint(el('span', 'gem', name), element), el('small', '', about));
        return move;
      }));
      return list;
    }), 'moves'),
  );
  table.append(top, body);
  const choices = el('div', 'choices');
  choices.style.setProperty('--columns', '2');
  const again = el('button', '', text.again);
  const back = el('button', 'back', text.back);
  for (const [button, answer] of [[again, true], [back, false]] as const) {
    button.type = 'button';
    button.addEventListener('click', () => {
      panel.remove();
      done(answer);
    });
  }
  choices.append(again, back);
  panel.append(el('p', '', verdict), table, choices);
  return { panel, focus: back };
}
