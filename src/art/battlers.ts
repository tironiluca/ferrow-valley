import { EMBER } from './battlers/ember.ts';
import { MOSS } from './battlers/moss.ts';
import { PLAIN } from './battlers/plain.ts';
import { TIDE } from './battlers/tide.ts';
import type { SpeciesId } from '../core/types.ts';
import type { Sculpture } from './sculpt.ts';

/** The compiler notices if anybody is missing. */
export const BATTLERS: Record<SpeciesId, Sculpture> = { ...EMBER, ...MOSS, ...TIDE, ...PLAIN };
