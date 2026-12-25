import type { Messages } from './en.ts';

/* L'ultima salita. Può far ridere finché qualcuno scivola. Davanti al bollitore si smette. */

export const gorge: Messages['gorge'] = {
  first: [
    '(Di qui scende il fiume, quando scende. Oggi sta fermo, fino in cima.)',
    '(Nel ghiaccio c’è un solco lungo e dritto. Ha l’aria di sapere il fatto suo, e finisce contro una roccia. Qualcuno davanti a te ha capito come funziona.)',
  ],
  second: [
    '(Altro ghiaccio, e due massi che nessuno è mai riuscito a posare.)',
    '(Quaggiù sulla sporgenza qualcuno ha lasciato un bollitore sul fuoco. Prima di te ci sono passati in tanti, e tutti l’hanno riempito di nuovo.)',
  ],
  stone: [
    '(Una pietra molto vecchia. In principio, dice, c’erano solo il ghiaccio e una mucca. Leccò il ghiaccio finché ne uscirono delle persone.)',
    '(Sotto, in una scrittura più recente: «A lei, qualcuno l’ha chiesto?»)',
  ],
  note: ['«Per chi viene dopo. Gli piace essere riempito di nuovo.»', '(Non è firmato. Sotto ci sono quarantuno impronte di zampa, due di zoccolo, e il disegno di una tazza, molto piccola.)'],
  prompt: 'Dietro: «A destra ci sono i gradini. Sono per le ginocchia.»',
  steps: { label: 'Cerca i gradini', detail: 'Nessuno tiene il conto', lines: ['(Erano lì da sempre, dietro la neve. Qualcuno li ha tagliati uno per uno, un po’ più bassi del normale.)'] },
  ice: { label: 'Sul ghiaccio', detail: 'Hai una reputazione da perdere', lines: ['(Rimetti il biglietto dov’era.)'] },
  noteAgain: ['«Per chi viene dopo.»', '(Riempi il bollitore.)'],
  wayRound: '(Adesso c’è un sentiero, di lato. Dopo una notte in cui tutti sono andati su e giù, è il minimo.)',
};
