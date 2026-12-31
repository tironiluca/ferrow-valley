import type { Absence } from '../core/bands.ts';
import type { Role } from '../core/roles.ts';

/** Two at a time, and all at once: comparing somebody, and the parties you have written down. */
export const guild = {
  roles: { hits: 'hitting hard', holds: 'holding out', quick: 'going first', lucky: 'being lucky', speaks: 'talking' } satisfies Record<Role, string> as Record<Role, string>,

  compare: {
    button: 'Compare',
    detail: 'Next to somebody else',
    alone: 'There is nobody else yet',
    who: (name: string) => `Who do you want to put next to ${name}?`,
    kin: 'From the same family',
    party: 'With you',
    lodge: 'At the Guild',
    /** Two of a kind have the same name. Then it is about where they are standing. */
    sides: ['the one on the left', 'the one on the right'] as [string, string],
    /** Undefined: there is nothing between them. */
    verdict: (today: string | undefined, later: string | undefined): string => {
      if (!today && !later) return 'Equally strong, today and at level 100. It comes down to who laughs at your jokes.';
      if (!today) return `Equally strong today. At level 100, it’s ${later}.`;
      if (!later) return `Stronger today: ${today}. At level 100 there is nothing between them.`;
      return today === later ? `Stronger today, and still stronger at level 100: ${today}.` : `Stronger today: ${today}. Stronger at level 100: ${later}.`;
    },
    rows: { level: 'Level', health: 'HP', strength: 'Strength today', promise: 'At level 100', element: 'Element', roles: 'Good at', moves: 'Moves it has ready' },
    more: 'higher',
    again: 'Somebody else',
  },

  bands: {
    button: 'Your parties',
    detail: (n: number): string => (n === 0 ? 'Write down who goes well together' : `Call back the same friends: ${n} written down`),
    title: 'Which party do you want to call together?',
    none: 'Write down who is with you now, and you can call the same friends back whenever you like.',
    keep: 'Write this party down',
    keepDetail: 'Who is with you, and the skills in use',
    full: (n: number) => `There are ${n} already. Cross one out first`,
    name: 'What is this party called?',
    nameAbout: 'Nobody else gets to see it. They will find out anyway.',
    write: 'Write it down',
    suggestion: (leader: string) => `${leader} & Co.`,
    together: 'with you now',
    /** The page of one party: what happens when you call it. */
    coming: (name: string, who: readonly string[]) => `${name}: ${who.length > 0 ? who.join('; ') : 'nobody'}.`,
    skills: (names: readonly string[]) => `Skills: ${names.join(', ')}.`,
    missing: (why: Absence, names: readonly string[]): string =>
      ({ left: `No longer with the Guild: ${names.join(', ')}.`, away: `Has to be asked in person: ${names.join(', ')}.`, noPlace: `No place left for ${names.join(', ')}.` })[why],
    insists: (name: string) => `${name} comes along as well. It hasn’t asked.`,
    toDrawer: 'Lancelynx goes back to its drawer. Whether it comes out again is up to Lancelynx.',
    call: 'Call them',
    callDetail: 'Everybody else waits at the Guild',
    gone: 'None of them is here any more',
    tired: 'None of them can stand right now',
    rewrite: 'Write it down again',
    rewriteDetail: 'Same name, with whoever is with you now',
    rename: 'Give it another name',
    forget: 'Cross it out',
    forgetDetail: 'Nobody has to leave for that',
  },
};
