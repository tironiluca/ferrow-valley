import type { guild as English } from './guild.en.ts';

export const guild: typeof English = {
  roles: { hits: 'picchiare forte', holds: 'resistere', quick: 'muoversi in fretta', lucky: 'avere fortuna', speaks: 'parlare' },

  compare: {
    button: 'Confronta',
    detail: 'Accanto a qualcun altro',
    alone: 'Per ora non c’è nessun altro',
    who: (name) => `Chi vuoi mettere accanto a ${name}?`,
    kin: 'Della stessa famiglia',
    party: 'Con te',
    lodge: 'Alla Gilda',
    sides: ['chi sta a sinistra', 'chi sta a destra'],
    verdict: (today, later) => {
      if (!today && !later) return 'Stessa forza, oggi e al livello 100. Decide chi ride alle tue battute.';
      if (!today) return `Oggi hanno la stessa forza. Al livello 100 vince ${later}.`;
      if (!later) return `Oggi ha più forza ${today}. Al livello 100 sono pari.`;
      return today === later ? `Ha più forza oggi, e ne avrà di più anche al livello 100: ${today}.` : `Oggi ha più forza ${today}. Al livello 100 ne avrà di più ${later}.`;
    },
    rows: { level: 'Livello', health: 'PS', strength: 'Forza di oggi', promise: 'Al livello 100', element: 'Elemento', roles: 'Il suo forte', moves: 'Mosse pronte' },
    more: 'di più',
    again: 'Qualcun altro',
  },

  bands: {
    button: 'Le tue squadre',
    detail: (n) => (n === 0 ? 'Annota chi sta bene insieme' : `Richiama gli stessi amici. Annotate: ${n}`),
    title: 'Quale squadra vuoi richiamare?',
    none: 'Annota chi è con te adesso, e potrai richiamare gli stessi amici quando vuoi.',
    keep: 'Annota questa squadra',
    keepDetail: 'Chi è con te, e le abilità in uso',
    full: (n) => `Ce ne sono già ${n}. Prima cancellane una`,
    name: 'Come si chiama questa squadra?',
    nameAbout: 'Non lo vede nessun altro. Lo scopriranno lo stesso.',
    write: 'Annota',
    suggestion: (leader) => `${leader} & soci`,
    together: 'con te adesso',
    coming: (name, who) => `${name}: ${who.length > 0 ? who.join('; ') : 'nessuno'}.`,
    skills: (names) => `Abilità: ${names.join(', ')}.`,
    missing: (why, names) => ({ left: `Non fa più parte della Gilda: ${names.join(', ')}.`, away: `Bisogna chiederglielo di persona: ${names.join(', ')}.`, noPlace: `Non c’è più posto per ${names.join(', ')}.` })[why],
    insists: (name) => `Viene anche ${name}. Non ha chiesto il permesso.`,
    toDrawer: 'Lancelynx torna nel suo cassetto. Se uscirne di nuovo, lo decide Lancelynx.',
    call: 'Richiamali',
    callDetail: 'Gli altri aspettano alla Gilda',
    gone: 'Non è rimasto nessuno di loro',
    tired: 'In questo momento nessuno di loro sta in piedi',
    rewrite: 'Annotala di nuovo',
    rewriteDetail: 'Stesso nome, con chi è con te adesso',
    rename: 'Cambia nome',
    forget: 'Cancellala',
    forgetDetail: 'Per questo non se ne va nessuno',
  },
};
