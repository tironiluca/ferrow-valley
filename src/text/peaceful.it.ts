import type { peaceful as English } from './peaceful.en.ts';

export const peaceful: typeof English = {
  invitation: (name) => `${name} ti osserva senza mettersi in guardia. Forse ha voglia di conoscerti.`,
  intent: 'Che cosa fai?',
  observe: 'Avvicinati in pace',
  spar: 'Invita a un duello',
  leave: 'Lascia spazio',
  refused: 'Si ritira. Lo lasci andare. Per un po’ non ci saranno nuove tracce.',
  ready: 'Ti resta vicino, ma un amico non si può prendere. Quale promessa vorrebbe da te?',
  paper: 'Scrivere la promessa? Anche quella giusta può essere rifiutata. Quella sbagliata sarà sempre rifiutata. Hai un solo tentativo.',
  cost: (used, held, chance) => `Usi ${used} · Hai ${held} · ${chance}% se giusta`,
  noPaper: 'Non hai abbastanza carta per un giuramento. Puoi andare senza fare promesse.',
  joined: (name) => `${name} legge la tua promessa, poi viene al tuo fianco di sua spontanea volontà.`,
  designs: {
    thatchling: {
      steps: [{ clue: 'Una raffica solleva il bordo del tetto di Thatchling. Accanto al nido c’è un fascio di paglia asciutta. Cerca di tenere fermo il bordo.',
        actions: ['Offri una canna bagnata', 'Infila la paglia asciutta sotto il bordo', 'Togli il tetto'] }],
      tells: { meal: 'Becchetta speranzoso un guscio di seme vuoto.', rest: 'Si accoccola sotto il tetto riparato e fatica a tenere gli occhi aperti.', company: 'Fa spazio nel riparo per due e ti guarda.' },
    },
    canoodle: {
      steps: [
        { clue: 'Canoodle si ritira nell’acqua bassa ogni volta che ti avvicini. Si ferma sulla riva e si volta a guardarti.',
          actions: ['Siediti tranquillo sulla riva', 'Entra in acqua e raggiungilo', 'Chiamalo forte e agita le braccia'] },
        { clue: 'Dopo un po’ nuota verso di te. Annusa l’aria, ma resta a poca distanza.',
          actions: ['Afferra la sua zampa', 'Schizza acqua per attirarlo', 'Tendi la mano aperta e lascia che si avvicini'] },
      ],
      tells: { meal: 'Annusa il tuo pranzo e si lecca il muso.', rest: 'Dopo la nuotata appoggia la testa sulle zampe.', company: 'Si protende verso di te, poi guarda la riva deserta.' },
    },
    peatchick: {
      steps: [{ clue: 'Peatchick cura una piantina. La terra è umida, eppure la pianta soffre sotto il sole cocente. Cerca di ripararla con una grande foglia, ma non riesce a tenerla ferma.',
        actions: ['Versa altra acqua sulle radici', 'Strappa la piantina appassita', 'Sorreggi la foglia per fare ombra'] }],
      tells: { meal: 'Cerca un seme nell’orto e non ne trova.', rest: 'Ripiega le foglie e fa un piccolo sbadiglio stanco.', company: 'Ti indica un secondo posto nell’orto dove lavorare.' },
    },
  },
};
