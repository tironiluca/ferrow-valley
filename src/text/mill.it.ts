import type { Messages } from './en.ts';

/* L'ultimo posto divertente prima della cantina. La corrente d'aria alla fine sa di olio per lampade: da lì in poi non si scherza più. */

export const mill: Messages['mill'] = {
  gurgle: ['(Qui ogni supplica è un’impresa, come sempre.)', '(Sotto il tappeto, qualcosa gorgoglia.)'],
  gurglingRug: ['(Un brutto tappeto. Gorgoglia.)', '(Lancelynx ha fatto il giro largo, e un po’ più in fretta del solito.)'],
  padlock: ['(Un lucchetto, per ordine del Tempio. È dalla parte di dentro: chi ha chiuso la porta deve essere uscito dalla finestra.)'],
  odda: {
    key: ['Mica me l’hanno chiesto, se c’era una seconda chiave. Gliel’avrei detto. Non chiede mai nessuno.', 'Sotto il mulino ci sono tre canali e un fiume solo. Può stare in uno alla volta, qualunque cosa ti racconti.', 'Lo scarico è proprio in fondo. Se ci arrivi, l’acqua la mandi via. Attenzione alle leve. Hanno più anni di me, e lo sanno.'],
    waiting: ['Ancora tutto bagnato? Lo scarico è proprio in fondo. Il fiume può stare in un posto solo alla volta. È l’unica cosa che non gli è mai riuscita.'],
    dry: ['Hai tolto il tappo. Sono trent’anni che ci passo davanti, e non ho mai saputo dove finisse.', 'È passata sotto la piazza, e poi ha fatto «clonc» sotto la tua Gilda. Io un’occhiata ce la darei.'],
  },
  arrive: [
    '(Sotto il mulino c’è buio, e c’è rumore. I canali sono tre. Il fiume passa di corsa nel primo, come se fosse in ritardo.)',
    '(Ogni canale ha il suo numero, e ogni leva anche. A qualcuno piaceva l’ordine. Poi qualcun altro ha fatto entrare il fiume.)',
  ],
  catWaits: '(Lancelynx guarda l’acqua, poi lo scarico, poi niente in particolare. Aspetta sulla porta.)',
  tally: [
    '(Tacche nel muro, una per ogni anno, all’altezza a cui è arrivata l’acqua. Qualcuno le ha incise con un artiglio.)',
    '(Ognuna è un po’ più in alto dell’altra. Vicino alle ultime dieci c’è l’impronta di una zampa, ed è sottolineata. Quella di quest’anno starebbe sopra la porta.)',
  ],
  narwrench: {
    hello: [
      '(Davanti allo scarico c’è un Narwrench. Ha il singhiozzo. A ogni singhiozzo, tutta l’acqua del mulino cambia idea.)',
      '(C’è una vecchia storia su una che inghiottiva il mare tre volte al giorno e poi lo restituiva. Nessuno le ha mai chiesto come si sentisse nel frattempo.)',
    ],
    dare: 'Una distrazione gli farebbe un gran bene.',
    trumpet: {
      label: 'Suonagli una trombetta nell’orecchio',
      detail: 'Una ce l’hai',
      lines: ['(Suoni l’unica nota che sai. Non è una bella nota. Il Narwrench salta in aria, e atterra da un’altra parte.)', '(Silenzio. Niente singhiozzo. Trattiene il fiato ancora un po’, per sicurezza.)'],
    },
    boo: { label: 'Digli «Bu!»', detail: 'Con una trombetta verrebbe meglio', lines: ['(«Bu!», dici. Ti guarda con educazione, e singhiozza.)'] },
    beaten: ['(Si siede accanto allo scarico, senza fiato. Poi ascolta. Niente. Ascolta ancora un po’. Ancora niente.)', '(Vorrebbe stringerti la mano. Ha solo una pinna e una chiave inglese. Scegli la pinna.)'],
    later: ['(Il Narwrench è seduto accanto allo scarico, e respira con molta attenzione.)'],
  },
  drained: ['(Tiri. Per un momento non succede niente. Poi tutta l’acqua del mulino si ricorda che ha un impegno altrove.)', '(Se ne va giù per lo scarico, sotto il muro, sotto la piazza, lontano.)'],
  clonk: ['(Da qualche parte, dall’altro lato del villaggio, qualcosa di legno fa «clonc».)', '(Dallo scarico sale una corrente d’aria. Sa di olio per lampade.)'],
};
