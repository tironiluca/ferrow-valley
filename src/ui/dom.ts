import { ELEMENT_COLOURS } from '../art/colour.ts';
import type { ElementId } from '../core/types.ts';
import { ELEMENT_SIGNS } from './signs.ts';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

/** Gives something the colour and the shape of its element. What that looks like is up to the stylesheet. */
export function tint<T extends HTMLElement>(node: T, element: ElementId): T {
  node.classList.add('element');
  node.style.setProperty('--element', ELEMENT_COLOURS[element]);
  node.style.setProperty('--sign', `path('${ELEMENT_SIGNS[element]}')`);
  return node;
}
