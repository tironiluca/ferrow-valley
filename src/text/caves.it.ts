import type { Messages } from './en.ts';

/* Eco ripete solo la fine: ogni risposta deve già stare in fondo a una frase che funzioni anche senza di lei. Non tradurre: riscrivi. */

export const caves: Messages['caves'] = {
  echo: {
    arrive: [
      '(La strada entra nella montagna. Dici «C’è qualcuno?», perché è così che ci si presenta a una montagna.)',
      '(«C’è qualcuno?», dice la montagna. Dal tono, ne sa quanto te.)',
      '(A destra si vede la luce del giorno, dietro un mucchio di sassi che una volta era il soffitto. Qualcuno deve aver detto qualcosa a voce più alta.)',
    ],
    prompt: 'L’Eroe si schiarisce la voce. La grotta anche.',
    calls: [
      {
        label: 'Qui sotto abita qualcuno?',
        detail: 'Con educazione',
        lines: ['… abita qualcuno?', '(C’è una vecchia storia su una ninfa che poteva dire soltanto la fine di quello che dicevano gli altri. È triste. Lei non ha mai potuto raccontarla.)'],
      },
      { label: 'Mica si può stare in due posti insieme!', detail: 'Con convinzione', lines: ['… stare in due posti insieme!', '(Sembra un ordine.)'] },
      { label: 'Nessuno mi batte, tranne me!', detail: 'Per vantarti', lines: ['… tranne me!', '(Ridi. Poco dopo ride anche la grotta. Ci ha pensato su.)'] },
    ],
    quiet: { label: 'Non dire niente', detail: 'Per una volta', lines: ['(Anche la grotta non dice niente. È la prima volta che siete d’accordo.)'] },
  },
  glass: {
    first: [
      '(Acqua, in piedi, da una parete all’altra. Dietro c’è l’Eroe, con un elmo di una taglia di troppo.)',
      '(Alzi la mano sinistra. Di là si alza la destra. Fai un passo. Anche il riflesso fa un passo, senza guardare dove porta.)',
      '(Per terra, dalla tua parte, c’è un segno rotondo. Di là ce n’è un altro. Anche l’uscita è di là.)',
    ],
    second: [
      '(Altra acqua, e di nuovo il riflesso. Stavolta siete capovolti: quando tu sali, lui scende.)',
      '(Di là il pavimento ha dei buchi. Il riflesso non se n’è accorto. Uno dei due dovrebbe proprio guardare dove mettete i piedi.)',
    ],
    fell: ['(Il riflesso mette il piede in un buco, a testa alta, e ti guarda negli occhi fino in fondo.)', '(Hai sempre detto che ti seguiresti ovunque. Un attimo dopo siete tutti e due al punto di partenza.)'],
    fellAgain: '(Il riflesso ha trovato un buco. L’idea era tua.)',
    tired: ['(Il riflesso esce dal buco, si siede sul suo segno, incrocia le braccia e scuote la testa.)', '(Tu la tua non l’hai scossa.)'],
    met: {
      firstGlass: ['(Siete tutti e due dove dovete essere. Per un momento nessuno saprebbe dire chi dei due è il riflesso.)', '(Poi l’acqua si ricorda di essere acqua, e ti corre sulle scarpe. Dall’altra parte c’è una porta, e nessun altro.)'],
      secondGlass: ['(Tutti e due, nello stesso momento. Fai un inchino. Anche il riflesso. Ci vuole un po’ prima che uno dei due riesca a smettere.)', '(Poi l’acqua viene giù e ti lascia da solo con i buchi. Girarci intorno è più facile, quando sono i tuoi.)'],
    },
  },
  pool: {
    hello: ['(Davanti all’ultima porta c’è qualcuno. Quell’elmo lo conosci.)', '(Dici buonasera. Il riflesso muove le labbra insieme a te, e non ha niente da dire a sua discolpa.)'],
    dare: 'Dietro ha tutta la tua squadra. Hanno la stessa faccia sorpresa dei tuoi.',
    beaten: ['(Il riflesso fa il saluto, con la mano sbagliata, e si siede vicino all’acqua a pensarci su.)', '(Hai vinto contro qualcuno che conosceva tutti i tuoi trucchi. Non pensavi di averne così tanti.)'],
    later: ['(Il riflesso è seduto accanto alla pozza e guarda chi c’è dentro. A quanto pare ci sei tu.)'],
    pebble: {
      label: 'Butta un sassolino nella pozza',
      detail: 'È solo acqua',
      lines: ['(Plop. Al riflesso vengono i cerchi, poi le onde, poi il muso lungo. Quando l’acqua torna liscia è seduto da un’altra parte, e un po’ se l’è presa.)'],
    },
  },
};
