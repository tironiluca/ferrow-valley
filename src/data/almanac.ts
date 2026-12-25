import type { Prize } from './challengers.ts';

/*
 * A few days in the real year on which something is lying around in the Guild. The game doesn't know what day it is for you, only what day it is on your clock,
 * and it asks that once, at the door.
 */

type Day = readonly [month: number, day: number];
interface Holiday {
  from: Day;
  to: Day;
  gift: Partial<Prize>;
}
export const HOLIDAYS = {
  /** She comes on the night before Epiphany, on a broom, and brings sweets. Or coal, and she knows why. */
  befana: { from: [1, 6], to: [1, 6], gift: { nails: 50, items: { biscuit: 1 } } },
  leap: { from: [2, 29], to: [2, 29], gift: { items: { candle: 1 } } },
  /** In Italy, on the first of April, you get a paper fish on your back. */
  fish: { from: [4, 1], to: [4, 1], gift: { items: { trumpet: 1 } } },
  lanterns: { from: [10, 31], to: [10, 31], gift: { items: { stew: 2 } } },
  yule: { from: [12, 24], to: [12, 26], gift: { items: { candle: 1, stew: 1 } } },
} as const satisfies Record<string, Holiday>;
export type HolidayId = keyof typeof HOLIDAYS;
export const HOLIDAY_IDS = Object.keys(HOLIDAYS) as HolidayId[];

const at = ([month, day]: Day): number => month * 100 + day;
export function holidayOn(date: Date): HolidayId | undefined {
  const today = at([date.getMonth() + 1, date.getDate()]);
  return HOLIDAY_IDS.find((id) => at(HOLIDAYS[id].from) <= today && today <= at(HOLIDAYS[id].to));
}
/** Once a year, and next year again. */
export const onceA = (id: HolidayId, date: Date): string => `${id}-${date.getFullYear()}`;
