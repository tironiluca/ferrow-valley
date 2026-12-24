import { en, type Messages } from './en.ts';
import { it } from './it.ts';

/*
 * To add a language: copy it.ts, translate it, and list it here. The compiler tells you what is missing.
 * Always call t() at the moment you need a text. A text kept in a constant would not follow a change of language.
 */
const MESSAGES = { en, it } satisfies Record<string, Messages>;

export type Language = keyof typeof MESSAGES;
/** Each one in its own language: that is how you find yours when you can't read the rest of the menu. */
export const LANGUAGES: Record<Language, string> = { en: 'English', it: 'Italiano' };

let current: Language = 'en';

export const t = (): Messages => MESSAGES[current];
export const language = (): Language => current;
export function setLanguage(next: Language): void {
  current = next;
}

/** The first language we have from a wish list such as ["fr-CH", "it-CH", "en"]. */
export function bestLanguage(wanted: readonly (string | null | undefined)[]): Language {
  const known = Object.keys(LANGUAGES) as Language[];
  for (const wish of wanted) {
    const match = known.find((id) => wish?.toLowerCase().split('-')[0] === id);
    if (match) return match;
  }
  return 'en';
}
