import type { Way } from '../core/types.ts';
import type { challenges as english } from './challenges.en.ts';

const ways: Record<Way, string> = { body: 'Attacco', spirit: 'Spirito' };
const to: Record<Way, string> = { body: 'all’Attacco', spirit: 'allo Spirito' };
const other: Record<Way, Way> = { body: 'spirit', spirit: 'body' };
const turns = (n: number): string => `${n} turn${n === 1 ? 'o' : 'i'}`;
const numbers = ['nessuno', 'uno', 'due', 'tre'];

export const challenges: typeof english = {
  detail: (level) => `Tre contro tre, fino al livello ${level}`,
  keepers: {
    sphinx: {
      offer: 'A proposito, ne ho scritto uno nuovo. È in tre parti, e finora alla seconda non ci è arrivato nessuno.',
      label: 'Sentiamo quello nuovo',
      rule: [
        'Che cosa sono adesso? L’enigma è tutto qui. Ognuno dei miei fa finta di essere un altro elemento, e hai due turni per rispondere.',
        'Colpiscilo con quello che lo batte, e ti mostra dove fa male. Se non lo sa nessuno, si serve da solo, e di gloria ne prende parecchia.',
        '(Finché la risposta non è giusta, di un colpo passa solo la metà.)',
      ],
      beaten: ['Tre risposte giuste. Dovrò scriverne di più difficili.', 'Oppure chiedere qualcosa che non so nemmeno io. Non ci ho mai provato.'],
    },
    labyrinth: {
      offer: 'Ne ho disegnato uno più piccolo. Ha due porte, e una è sempre chiusa.',
      label: 'Fammi vedere quello piccolo',
      rule: [
        'Chiuso all’Attacco, o chiuso allo Spirito. Dopo tre turni si scambiano, e non bussano.',
        'Un colpo sulla porta chiusa è sprecato, e a loro porta gloria. Ma se spingi abbastanza forte, si gira tutto.',
        '(Ogni punto gloria in un colpo è una spinta. Anche un elemento che non sopportano. Ne servono due.)',
      ],
      beaten: ['Hai trovato la strada. Di solito mi chiedono l’uscita.', '(Adesso sul vaso c’è un eroe. Sta correndo contro una porta, e la somiglianza è notevole.)'],
    },
    cyclops: {
      offer: 'Qui ne ho tre che lo fanno come si deve. Con la rincorsa.',
      label: 'Allora con la rincorsa',
      rule: [
        'Colpiscono, arretrano, e poi arrivano. In mezzo c’è un turno, e io lo userei.',
        'Dagli una spinta, e inciampano. La prima volta ne servono due, e dopo tre.',
        '(Ogni punto gloria in un colpo è una spinta. Anche un elemento che non sopportano.)',
      ],
      beaten: ['Tutti e tre, a faccia in giù. Per vederlo ho aperto l’altro occhio.', '(Il Ciclope guarda il muro con tutti e due gli occhi, piuttosto a lungo.)', 'Ecco. Lo richiudo.'],
    },
  },

  pick: {
    prompt: (left) => (left > 0 ? `Chi viene? ${left === 3 ? 'Scegline tre. Chi scegli per primo comincia.' : `Ancora ${numbers[left] ?? left}.`}` : 'Tutto pronto? Gli altri stanno a guardare.'),
    about: (fit, by) => `${fit}, ${ways[by]}`,
    place: (n) => ['Comincia', 'Per secondo', 'Per terzo'][n - 1]!,
    go: 'Si parte',
    goDetail: (left) => (left > 0 ? `Ancora ${left}` : 'Per cambiare idea, scegli di nuovo qualcuno'),
  },

  card: {
    charge: (ready, needs) => (ready ? `Tra poco: carica\nUna spinta da ${needs} lo ferma` : 'Tra poco: colpisce e arretra'),
    guard: (closed, left) => `Chiuso ${to[closed]}\nSi gira tra ${turns(left)}`,
    riddle: (shows, left) => (shows ? `Dice di essere: ${shows}\n${turns(left)} per rispondere` : 'Tra poco: un enigma'),
  },

  just: (what) => `Poco fa: ${what}`,
  next: (what) => `Tra poco: ${what}`,
  now: (what) => `Adesso: ${what}`,
  was: {
    backsUp: 'è arretrato.',
    charges: 'ti è venuto addosso con tutto quello che aveva.',
    stumbles: 'è inciampato, e ha perso la gloria.',
    bounces: 'quello era il lato chiuso. Ci ha guadagnato della gloria.',
    turns: 'si è girato.',
    asks: 'ha cambiato idea su che cos’è.',
    solved: 'era la risposta giusta. Ha mostrato dove fa male.',
    unsolved: 'non lo sapeva nessuno. Ora ha 3 punti gloria, e il prossimo colpo sarà di quelli grossi.',
  },
  used: (move) => `ha usato ${move}.`,
  comes: {
    charge: (ready, needs) =>
      ready ? `carica, dopo il tuo turno. Una spinta da ${needs} lo ferma: conta ogni punto gloria, e anche un elemento che non sopporta.` : 'colpisce una volta, e poi arretra.',
    guard: (closed, left, needs) => `resta chiuso ${to[closed]} per ${turns(left)}, e poi si gira. Con una spinta da ${needs} si gira subito.`,
    riddle: (shows, left) => (shows ? `dice di essere: ${shows}. Hai ${turns(left)} per colpirlo con quello che lo batte.` : 'si inventa un enigma.'),
  },

  tags: { charge: 'lo ferma', guard: 'lo fa girare', riddle: 'è la risposta', shut: 'dal lato chiuso', half: 'ne passa solo metà' },

  says: {
    backsUp: (who) => `${who} arretra e abbassa la testa. Sta per arrivare, a meno che qualcosa non lo fermi.`,
    charges: (who) => `${who} arriva di corsa.`,
    stumbles: (who) => `${who} inciampa nei propri piedi. Addio gloria.`,
    bounces: (who) => `Quello era il lato chiuso. ${who} ci guadagna 1 punto gloria.`,
    turns: (who, closed, pushed) => `${pushed ? 'Bastava spingere. ' : ''}${who} si gira. Adesso è chiuso ${to[closed]}, e aperto ${to[other[closed]]}.`,
    asks: (who, element) => `${who} adesso dice di essere: ${element}. Che cosa lo batte?`,
    solved: (who) => `Giusto! ${who} smette di fingere. Il prossimo colpo che riceve sarà fortunato.`,
    unsolved: (who) => `Tempo scaduto. ${who} è molto fiero di sé, e adesso ha 3 punti gloria.`,
  },
  maybe: (element) => `${element}?`,

  guide: {
    title: 'Duelli con una regola',
    about: 'Sulla Cascata tre custodi hanno un secondo duello per te, una volta preso il loro alloro. Tre contro tre, forti quanto te, e solo se ne hai voglia.',
    push: { name: 'La spinta', text: (most) => `Quanto spinge un colpo: uno per ogni punto gloria che ci metti, e uno in più se è un elemento che l’altro non sopporta. Mai più di ${most + 1}, quindi.` },
    charge: { name: 'La rincorsa', text: (first, later) => `Un colpo, qualche passo indietro, e poi una carica con 3 punti gloria. In mezzo hai sempre un turno. Una spinta da ${first} lo fa inciampare, e più avanti ne serve una da ${later}. Aiuta anche una Trincea, o mandare avanti qualcuno a cui non fa effetto.` },
    guard: { name: 'Le due porte', text: (percent, needs, every) => `Dal lato chiuso passa solo il ${percent}% di un colpo, e a loro porta gloria. Si girano ogni ${every} turni, o quando spingi con ${needs}. Chi trova il punto debole trova la porta aperta.` },
    riddle: { name: 'Che cosa sono adesso?', text: (every) => `Fa finta di essere un altro elemento per ${every} turni. La risposta giusta è quello che lo batte. Finché è in piedi qualcuno che potrebbe saperne una, chiede solo quelle.` },
  },
};
