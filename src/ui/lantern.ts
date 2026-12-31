import { cellsOf, defaultMirrors, isMirror, lensKey, MIRROR_GLYPH, traceLantern, turnMirror, type Mirrors } from '../core/lantern.ts';
import type { Direction } from '../core/world.ts';
import type { Relay } from '../data/lanterns.ts';
import { t } from '../text/index.ts';
import { el } from './dom.ts';

const arrows: Readonly<Record<string, { glyph: string; direction: Direction }>> = {
  '>': { glyph: '→', direction: 'right' }, '<': { glyph: '←', direction: 'left' },
  '^': { glyph: '↑', direction: 'up' }, v: { glyph: '↓', direction: 'down' },
};

/** All optics are in core/lantern.ts. This board renders the same edges the solver traverses.
 * Mirrors are ordinary buttons; the standard UI focus and Escape handling also work here. */
export function lanternPanel(relay: Relay, done: (mirrors?: Mirrors) => void): { panel: HTMLElement; focus: HTMLElement } {
  const text = t().lantern;
  const panel = el('div', 'panel menu lantern-panel');
  const title = el('h2', '', `${text.title} — ${text.names[relay.id]}`);
  const instructions = el('p', 'lantern-instructions', text.instructions);
  const choices = el('div', 'choices lantern-choices');
  const board = el('div', 'lantern-board');
  board.style.setProperty('--board-size', String(relay.rows[0]!.length));
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', text.names[relay.id]);
  const status = el('p', 'lantern-status');
  status.setAttribute('aria-live', 'polite');
  const undo = el('button', '', text.undo);
  const reset = el('button', '', text.reset);
  const confirm = el('button', 'slim lantern-confirm', text.confirm);
  const close = el('button', 'back', text.leaveBoard);
  const initial = defaultMirrors(relay.rows);
  let mirrors = initial;
  const history: Mirrors[] = [];
  const tiles = cellsOf(relay.rows).map(({ tile, cell }) => {
    const key = lensKey(cell);
    const node = isMirror(tile) ? el('button', 'lantern-cell mirror') : el('div', 'lantern-cell');
    if (node instanceof HTMLButtonElement) {
      node.type = 'button';
      node.addEventListener('click', () => {
        history.push(mirrors);
        mirrors = turnMirror(mirrors, key);
        render();
      });
    } else node.setAttribute('role', 'img');
    board.append(node);
    return { cell, key, tile, node };
  });
  const render = () => {
    const beam = traceLantern(relay.rows, mirrors);
    for (const { tile, cell, key, node } of tiles) {
      const edges = beam.edges.get(key);
      const arrow = arrows[tile];
      const mirror = mirrors[key];
      const lit = beam.lit.has(key);
      let symbol = '', label = text.empty;
      if (mirror) {
        symbol = MIRROR_GLYPH[mirror];
        label = `${text.turn}: ${text.mirror}, ${mirror === '/' ? text.slash : text.backslash}`;
      } else if (arrow) {
        symbol = arrow.glyph;
        label = `${text.source}: ${text.directions[arrow.direction]}`;
      } else if (tile === 'O') {
        symbol = lit ? '●' : '◎';
        label = `${text.lens}, ${lit ? text.lit : text.dark}`;
      } else if (tile === '#') { symbol = '▧'; label = text.stone; }
      else if (tile === 'P') { symbol = '◇'; label = text.prism; }
      node.className = ['lantern-cell', mirror ? 'mirror' : arrow ? 'source' : tile === 'O' ? 'lens' : tile === '#' ? 'stone' : tile === 'P' ? 'prism' : 'empty', lit ? 'lit' : '', edges ? 'beam' : ''].filter(Boolean).join(' ');
      node.replaceChildren(...[...(edges ?? [])].map((dir) => {
        const ray = el('span', `lantern-ray ${dir}`);
        ray.setAttribute('aria-hidden', 'true');
        return ray;
      }), el('span', 'lantern-symbol', symbol));
      node.setAttribute('aria-label', `${cell.y + 1}, ${cell.x + 1}: ${label}${edges ? `. ${text.ray}` : ''}`);
      node.title = label;
    }
    status.textContent = `${text.beam(beam.lit.size, beam.lenses)}. ${beam.solved ? text.ready : beam.lost ? text.lost : ''}`;
    confirm.disabled = !beam.solved;
    undo.disabled = history.length === 0;
    reset.disabled = Object.keys(initial).every((key) => mirrors[key] === initial[key]);
  };
  undo.addEventListener('click', () => {
    const previous = history.pop();
    if (previous) { mirrors = previous; render(); }
    if (undo.disabled) (tiles.find(({ tile }) => isMirror(tile))?.node ?? close).focus();
  });
  reset.addEventListener('click', () => {
    history.push(mirrors);
    mirrors = initial;
    render();
    (tiles.find(({ tile }) => isMirror(tile))?.node ?? close).focus();
  });
  const finish = (result?: Mirrors) => { panel.remove(); done(result); };
  confirm.addEventListener('click', () => { if (traceLantern(relay.rows, mirrors).solved) finish(mirrors); });
  close.addEventListener('click', () => finish());
  choices.append(board, status, undo, reset, confirm, close);
  panel.append(title, instructions, choices);
  render();
  return { panel, focus: tiles.find(({ tile }) => isMirror(tile))?.node ?? close };
}
