import { PADDLES } from '../core/works/wheel.ts';

/** Twelve paddles, so everybody can already read it: the hammer is at nine, and the river is at six. */
export const hourOf = (place: number): number => ((place + PADDLES - 4) % PADDLES) + 1;
