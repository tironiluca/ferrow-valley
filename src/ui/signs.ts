import type { ElementId } from '../core/types.ts';

/** A shape for every element, sixteen by sixteen, because ten colours are too many for anybody and most of them for some. The name is never far away either. */
export const ELEMENT_SIGNS: Record<ElementId, string> = {
  plain: 'M8 2a6 6 0 1 0 0 12a6 6 0 1 0 0-12z',
  ember: 'M8 0c1 3 5 5.500 5 10a5 5.500 0 0 1-10 0c0-2 .8-3.500 2-4.500c0 1.500.5 2.500 1.500 3c0-3 .5-6 1.500-8.500z',
  moss: 'M15 1C6 1 1 5 1 10c0 1.500.4 2.800 1.200 3.800L.5 15.300l1 .7 1.900-1.500C4.400 15 5.600 15 7 15c5.500 0 8-6 8-14z',
  tide: 'M0 5c2-3 4-3 5.300-1.500S9 5 10.700 3.500 14 2 16 4v3.500c-2-2-4-1.500-5.300 0S6.700 8.500 5.300 7 2 5.500 0 8.500zM0 11c2-3 4-3 5.300-1.500S9 11 10.700 9.500 14 8 16 10v3.500c-2-2-4-1.500-5.300 0S6.700 14.500 5.300 13 2 11.500 0 14.500z',
  gale: 'M0 2.500h11v2.600H0zM4 6.700h12v2.600H4zM1 10.900h9v2.600H1z',
  stone: 'M0 14L6 2l3.200 6L11 5l5 9z',
  iron: 'M2 1h12v7c0 4-3 6-6 8c-3-2-6-4-6-8z',
  dusk: 'M10.500.8a7.600 7.600 0 1 0 5 10.700A7 7 0 0 1 10.500.8z',
  lore: 'M0 3c3-1 6-1 7.300 1v10C6 12.300 3 12 0 13zM16 3c-3-1-6-1-7.300 1v10C10 12.300 13 12 16 13z',
  brew: 'M5 0h6v2h-1v4l5 8.300c.4.900-.2 1.700-1 1.700H2c-.8 0-1.400-.8-1-1.700L6 6V2H5z',
};
