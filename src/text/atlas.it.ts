import type { Messages } from './en.ts';

export const atlas: Messages['atlas'] = {
  title: 'La valle, fin dove la conosci. Il resto è carta.',
  here: 'Ora sei qui.',
  wakes: 'Se uno scontro va male, ti risvegli qui.',
  seasons: { summer: 'Estate', autumn: 'Autunno', winter: 'Inverno', spring: 'Primavera' },
  rooms: (names) => `Dietro le sue porte: ${names.join(', ')}.`,
  lamps: (lit, of) => `Lampioni accesi: ${lit} su ${of}.`,
  lives: 'Chi ci vive',
  walk: 'Vai lì a piedi',
  refusals: {
    start: 'Si parte solo da fuori, e non a metà di qualcosa.',
    way: 'Al momento non ci si arriva a piedi.',
    news: 'Qualcosa ti dice che stavolta è meglio andarci sulle tue gambe.',
    lamps: 'Lungo la strada c’è ancora qualche lampione spento.',
    glow: 'Tra un lampione e l’altro è buio. Ti serve qualcuno che faccia luce.',
  },
  unseen: (n) => (n === 1 ? 'E qualcuno che non hai ancora visto.' : `E altri ${n} che non hai ancora visto.`),
};
