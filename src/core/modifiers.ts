/**
 * Every number a skill is allowed to change, in one record.
 * The formulas read this and never ask "does the player have skill X?". That question, repeated in
 * twenty places, is how skill systems become impossible to change.
 */
export interface Modifiers {
  /** Multiplies the chance of meeting something in tall grass. */
  encounterRate: number;
  /** Multiplies the chance that it is the legendary. Once she has joined you, the chance of whoever is rarest there. */
  legendaryRate: number;
  /** Extra damage dice for your side, and you keep the best one. 0.25 means: about every fourth time. */
  extraDice: number;
  /** Added to your chance of a lucky hit. */
  luckyBonus: number;
  /** The chance that somebody on your side stays up with 1 HP instead of falling. */
  grit: number;
  /** Multiplies the chance that an offer is accepted. */
  offerRate: number;
  /** How well a wrong offer goes down, compared to 1.25 for the right one. */
  wrongOffer: number;
  /** The chance that a vow which was turned down can be used again. */
  vowSaved: number;
  /** Multiplies XP. */
  xpRate: number;
  /** What everybody who isn't fighting gets of that XP. */
  benchShare: number;
  /** The share of its HP that everybody standing gets back after a battle. */
  rest: number;
  /** The chance to find something for your satchel after a win. */
  findRate: number;
  /** Glory in hand when a battle starts. */
  startingGlory: number;
  /** Multiplies the damage your side does. */
  dealt: number;
  /** Multiplies the damage your side takes. */
  taken: number;
  /** Multiplies the other side's chance of a lucky hit. */
  foeLuck: number;
  /** Added to the chance that the other side misses. */
  dodge: number;
  /** How many of each thing fit in the satchel. */
  bag: number;
  /** Added to the worst that somebody wild can have been born with. See rollGifts(). */
  talent: number;
  /** How many lessons a win is worth, for whoever stood in front. */
  lessons: number;
  /** The chance that something you used in a fight is still there afterwards. */
  itemSaved: number;
  /** Multiplies the nails from a fight. */
  nailRate: number;
}

export const NO_MODIFIERS: Readonly<Modifiers> = {
  encounterRate: 1,
  legendaryRate: 1,
  extraDice: 0,
  luckyBonus: 0,
  grit: 0,
  offerRate: 1,
  wrongOffer: 0.4,
  vowSaved: 0,
  xpRate: 1,
  benchShare: 0.5,
  rest: 0,
  findRate: 0.25,
  startingGlory: 1,
  dealt: 1,
  taken: 1,
  foeLuck: 1,
  dodge: 0,
  // Things you are saving "for later" stay in the bag forever, so the bag is small.
  bag: 9,
  talent: 0,
  lessons: 1,
  itemSaved: 0,
  nailRate: 1,
};
