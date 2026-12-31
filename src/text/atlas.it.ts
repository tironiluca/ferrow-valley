import type { Messages } from './en.ts';

export const atlas: Messages['atlas'] = {
  title: 'La valle, fin dove la conosci. Il resto è carta.',
  here: 'Ora sei qui.',
  wakes: 'Se uno scontro va male, ti risvegli qui.',
  seasons: { summer: 'Estate', autumn: 'Autunno', winter: 'Inverno', spring: 'Primavera' },
  rooms: (names) => `Dietro le sue porte: ${names.join(', ')}.`,
  lamps: (lit, of) => `Lampioni accesi: ${lit} su ${of}.`,
  lives: 'Chi ci vive',
  unseen: (n) => (n === 1 ? 'E qualcuno che non hai ancora visto.' : `E altri ${n} che non hai ancora visto.`),
};
