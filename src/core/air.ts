import { seededRng } from './rng.ts';

/*
 * What the sky is up to. An hour in the valley is a minute at your desk, and the weather changes its mind every few of them. All of it is worked
 * out from the clock on your wall: nothing to remember, nothing to save, and two people who look up at the same time see the same cloud.
 *
 * It is only ever something to look at. Who you meet, what you can cross and how far you can see is up to the map and to the story.
 */

/** Everything runs from 0, none of it, to 1. */
export interface Air {
  /** 0 to 24. */
  hour: number;
  dark: number;
  /** The colour that the light has early and late in the day. */
  warm: number;
  cloud: number;
  /** Rain. Where it is winter, snow. */
  wet: number;
  fog: number;
}
export type Spell = 'sun' | 'clouds' | 'rain' | 'fog';

export const HOUR_MS = 60_000;
/** Not a part of 24, so that no day looks like the one before. */
export const SPELL_HOURS = 5;
/** Nothing starts all at once. */
const TURNS_IN = 0.5;

const LOOKS: Record<Spell, Pick<Air, 'cloud' | 'wet' | 'fog'>> = {
  sun: { cloud: 0, wet: 0, fog: 0 },
  clouds: { cloud: 0.7, wet: 0, fog: 0 },
  rain: { cloud: 1, wet: 1, fog: 0.15 },
  fog: { cloud: 0.45, wet: 0, fog: 1 },
};

/** From 0 to 1 on the way from `from` to `to`, without a jolt at either end. */
const ease = (from: number, to: number, at: number): number => {
  const share = Math.max(0, Math.min(1, (at - from) / (to - from)));
  return share * share * (3 - 2 * share);
};

export const hourAt = (time: number): number => (time / HOUR_MS) % 24;

/** The nights are short. Nobody has bought a game to look at the dark. */
export function lightAt(hour: number): Pick<Air, 'dark' | 'warm'> {
  return {
    dark: Math.max(1 - ease(4.5, 6.5, hour), ease(19.5, 21.5, hour)),
    warm: Math.max(ease(4.6, 5.8, hour) * (1 - ease(6.4, 7.8, hour)), ease(18, 19.6, hour) * (1 - ease(20.2, 21.5, hour))),
  };
}

function drawn(index: number): Spell {
  const luck = seededRng(index * 7919 + 311)();
  const middle = ((index + 0.5) * SPELL_HOURS) % 24;
  // Fog comes up at night, and the sun is the one who has to get rid of it.
  const fog = middle < 9 ? 0.34 : 0.05;
  if (luck < fog) return 'fog';
  const rest = (luck - fog) / (1 - fog);
  return rest < 0.27 ? 'rain' : rest < 0.52 ? 'clouds' : 'sun';
}
/** It never does the same grey thing twice in a row. */
export function spellAt(index: number): Spell {
  const spell = drawn(index);
  return spell !== 'sun' && drawn(index - 1) === spell ? 'sun' : spell;
}

export function airAt(time: number): Air {
  const hour = hourAt(time);
  const at = time / HOUR_MS / SPELL_HOURS;
  const index = Math.floor(at);
  const [now, next] = [LOOKS[spellAt(index)], LOOKS[spellAt(index + 1)]];
  const turned = ease(SPELL_HOURS - TURNS_IN, SPELL_HOURS, (at - index) * SPELL_HOURS);
  const mix = (key: 'cloud' | 'wet' | 'fog'): number => now[key] + (next[key] - now[key]) * turned;
  return { hour, ...lightAt(hour), cloud: mix('cloud'), wet: mix('wet'), fog: mix('fog') };
}

/** Ten in the morning, and not a cloud. */
export const FAIR: Air = { hour: 10, dark: 0, warm: 0, cloud: 0, wet: 0, fog: 0 };

/** Part of the way from one to the other. */
export const toward = (from: Air, to: Air, share: number): Air => ({
  hour: to.hour,
  dark: from.dark + (to.dark - from.dark) * share,
  warm: from.warm + (to.warm - from.warm) * share,
  cloud: from.cloud + (to.cloud - from.cloud) * share,
  wet: from.wet + (to.wet - from.wet) * share,
  fog: from.fog + (to.fog - from.fog) * share,
});
