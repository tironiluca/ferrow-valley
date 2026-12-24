/**
 * Every number a skill is allowed to change, in one record.
 * The formulas read this and never ask "does the player have skill X?". That question, repeated in
 * twenty places, is how skill systems become impossible to change.
 */
export interface Modifiers {
  /** Multiplies the chance of meeting something in tall grass. */
  encounterRate: number;
  /** Multiplies the chance that it is the legendary. */
  legendaryRate: number;
  /** Extra damage dice for your side. You keep the best one. */
  extraDice: number;
  /** Multiplies the chance that an offer is accepted. */
  offerRate: number;
  /** How well a wrong offer goes down, compared to 1.25 for the right one. */
  wrongOffer: number;
  /** Multiplies XP. */
  xpRate: number;
  /** Stamps in hand when a battle starts. */
  startingStamps: number;
}

export const NO_MODIFIERS: Readonly<Modifiers> = {
  encounterRate: 1,
  legendaryRate: 1,
  extraDice: 0,
  offerRate: 1,
  wrongOffer: 0.4,
  xpRate: 1,
  startingStamps: 1,
};
