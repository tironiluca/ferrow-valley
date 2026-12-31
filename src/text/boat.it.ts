import type { SpeciesId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Messages } from './en.ts';

/*
 * La barca di Noa. Vale quello che c'è scritto in boat.en.ts: fa ridere tutto, tranne una cosa, e nessuno dice quale.
 * Il genere dell'Eroe non si sa, quindi niente participi che lo tradiscono.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;
/** "lo Smokestoat", but "il Sootkit": see it.ts. */
const vowel = (id: SpeciesId): boolean => /^[AEIOU]/.test(name(id));
const kind = (id: SpeciesId): 0 | 1 | 2 => (id === 'ballotross' ? 1 : /^S[^aeiouy]/.test(name(id)) ? 2 : 0);
const toThe = (id: SpeciesId): string => (vowel(id) ? `all’${name(id)}` : `${['al', 'alla', 'allo'][kind(id)]} ${name(id)}`);
const a = (id: SpeciesId): string => `${['un', 'una', 'uno'][kind(id)]} ${name(id)}`;

export const boat: Messages['boat'] = {
  newPlea: ['(C’è una supplica nuova in cima alla pila. Questa è umida.)'],
  plea: [
    '(Quella in cima è umida.) QUALCOSA BUSSA ALLA MIA RUOTA. HA COMINCIATO INSIEME AL MULINO.',
    'SECONDO ME VUOLE ENTRARE. Noa, oltre il ponte, dove ci sono le barche. (Il plurale è stato corretto: «dove c’è la barca».)',
  ],
  arrive: ['(Una rimessa, con un piede nel fiume. Dentro la ruota qualcosa fa: toc.)', '(Bussi anche tu. Ti sembra educato.)'],

  noa: {
    hello: [
      'Ti manda la Gilda! È solo per quel bussare. Va avanti da quando è ripartito il mulino.',
      'Alla barca là dentro non farci caso. Non è finita.',
    ],
    prompt: 'Sono nove anni che la costruisco. Ci siamo quasi.',
    door: { label: 'È più grande della porta', detail: 'Qualcuno deve pur dirlo', lines: ['Lo dicono tutti. Di solito con una certa soddisfazione.', '(Guarda la facciata della rimessa, e poi in fretta qualcos’altro.)'] },
    missing: { label: 'Che cosa manca ancora?', detail: 'Dopo nove anni', lines: ['Oh, questo e quello. Una barca non si può fare di corsa.'] },
    after: ['Da’ pure un’occhiata in giro. La ruota è dall’altra parte della rimessa. Attenzione alle dita.'],
    waiting: ['Di notte è più forte. O sono più sveglia io.', '(Toc.)'],
    bolt: ['Un perno? Nella ruota? Ci sarà caduto dentro.', '(Le fai notare che l’hanno infilato dall’interno, e legato con un fiocco.)', 'Eh, i perni fanno così.'],
    ask: 'Qualcuno dovrebbe entrare in acqua. Io non so nuotare. Sì, lo so. Una barca.',
    somebody: { label: 'Chiedi a qualcuno che è con te', detail: 'Può anche dire di no' },
    notNow: { label: 'Non adesso', detail: 'Bussa già da un po’', lines: ['Tanto non scappa. È un po’ il senso di un perno.'] },
    stillAsking: ['Bussa ancora. C’è qualcun altro a cui potresti chiedere?'],
    turning: ['Che silenzio. Mi ci ero abituata.', '(Nella rimessa gira un albero, tutto solo. Non è ancora collegato a niente.)'],
    light: ['C’è luce, qui dentro. Tutta questa polvere non l’avevo mai vista.', 'Però non è finita.'],
    between: '(Sta in piedi tra te e la barca.)',
    varnish: { label: 'Ha nove mani di vernice', detail: 'Hai visto i barattoli', lines: ['Le prime otto erano per l’umidità.'] },
    pegs: { label: 'Non c’è dentro nemmeno un chiodo', detail: 'Hai visto la cassetta', lines: ['Sono tutti pioli. Per una barca i chiodi non servono.', '(Oltre il fiume qualcuno martella. Lei ascolta finché non smette.)'] },
    allRight: { label: 'Va bene', detail: 'La barca è sua', lines: ['Grazie.', '(Non si sposta. Ma sta guardando l’acqua.)'] },
    question: ['Se è in acqua, è finita. E se è finita, devo andare a chiedere.'],
    sawNo: (id) => `(Dà un’occhiata ${toThe(id)}. Ha detto di no. Sta passando una bellissima giornata.)`,
    thinksOfNo: (id) => `(Sta pensando ${toThe(id)}. Ha detto di no, e non è crollato niente.)`,
    goOn: ['E va bene. Prima che le dia un’altra mano.'],
    ready: ['Il verricello è sullo stesso pannello. Io sto qui, e non guardo.', '(Sta guardando.)'],
  },

  asking: {
    prompt: 'A chi lo chiedi?',
    leave: 'A nessuno, per ora',
    said: 'Ha detto di no',
    tired: 'Dorme in piedi',
    cat: ['(Lancelynx ha detto di no prima della fine della domanda.)'],
    catDoesntCount: ['Quello è un gatto. Non vale.'],
    no: (id) => [`(${name(id)} guarda la ruota per un po’. Poi si siede, dandole le spalle.)`, '(È un no.)'],
    water: (id) => [`(${name(id)} guarda il fiume. Poi guarda te, come farebbe una candela.)`, '(È un no.)'],
    saidNo: '(Ha detto di no.)',
    fine: { label: 'Va bene', detail: '', lines: ['(Ti si appoggia alla gamba. Non se n’è andato da nessuna parte.)'] },
    push: { label: 'È solo un piccolo perno', detail: '', lines: ['(Ti guarda. Ha detto di no lo stesso.)', '(Dici che va bene anche così. Un po’ tardi, ma lo dici.)'] },
    noaSees: ['Ha detto di no.', 'E… tutto qui? Dice di no, e poi si resta lì, così?', '(Ha cominciato a mangiare un fiore.)'],
    again: ['Anche quello, allora.', '(Non sembra che dia fastidio a qualcuno.)'],
    nobodyLeft: ['(Con te non c’è nessun altro a cui chiedere. Alla Gilda c’è sempre qualcuno, e nell’erba anche.)'],
    ways: {
      dive: (id) => [`(${name(id)} è in acqua prima che tu abbia detto «perno».)`, '(Bolle. Un toc. Torna su col perno di traverso in bocca, come un bastone.)'],
      lift: (id) => [`(${name(id)} mette la schiena sotto la ruota, e si alza. Giusto di un dito.)`, '(Il perno non aspettava altro.)'],
      run: (id) => [`(${name(id)} si arrampica nella ruota, e si mette a correre.)`, '(Toc. Toc. Crac. Il perno ti passa accanto all’orecchio. Ci vuole un po’ per fargli capire che può smettere.)'],
      bite: (id) => [`(${name(id)} spezza il perno con un morso, e mastica.)`, '(Si sente che ha nove anni, e che l’hanno tenuto all’umido.)'],
      look: (id) => [`(${name(id)} guarda il perno a lungo. Poi gli dà un colpetto, uno solo, a sinistra.)`, '(Cade. A sinistra non ci aveva mai provato nessuno.)'],
    },
    free: ['(La ruota gira. Dentro la rimessa qualcosa comincia a ticchettare.)'],
    noaHears: ['Oh.', 'Be’. Non bussa più.'],
  },

  look: {
    wheel: ['(Il fiume spinge più che può. La ruota si sposta di un dito, e fa: toc.)', '(C’è un perno che la attraversa, sott’acqua. L’hanno infilato dalla rimessa, e legato con un fiocco.)'],
    wheelTurns: ['(Gira. Ha nove anni da recuperare.)'],
    front: ['(Tutta la facciata della rimessa è su cardini. Ci passerebbe qualcosa di molto grande.)', '(I cardini sono stati oliati questa settimana.)'],
    frontUp: ['(La facciata della rimessa è alzata. La rimessa ha l’aria un po’ sorpresa.)'],
    boat: ['(Una barca. Cerchi quello che manca. Trovi nove mani di vernice.)', '(Ha due sedili. Uno è consumato. L’altro ha ancora la sua fodera.)'],
    nails: ['(Una cassetta di chiodi. Sono quattrocentosessantotto, e non ne è stato usato nemmeno uno.)', '(Torni a guardare la barca. Sono tutti pioli di legno. Non c’è dentro un chiodo.)'],
    nailsAgain: ['(Una cassetta di chiodi. È più leggera di prima.)'],
    mugs: ['(Due tazze. Una ha un cerchio marrone sul fondo. L’altra ha ancora il prezzo.)'],
    tins: ['(Vernice. Otto barattoli vuoti, e uno con dentro ancora il pennello.)'],
    afloat: ['(Galleggia. Sembra sorpresa quanto tutti gli altri.)'],
    print: (id) => `(Qualcuno si è appoggiato all’ultima mano quando era ancora fresca. Dalla forma, ${a(id)}.)`,
    signBoats: ['BARCHE. CHIEDERE DENTRO.', '(E sotto, più in piccolo: O ANCHE SOLO GUARDARE.)'],
    signOpen: ['APERTO.', '(C’è scritto solo questo. Si vede dove ha cancellato gli orari.)'],
    timber: ['(Legno, per la prossima. Qualcuno ci ha già inciso un nome, e qualcun altro gli ha chiesto di non farlo.)'],
    keel: ['(La prossima barca. Per ora è un lungo pezzo di legno, con delle idee.)'],
    tableOut: ['(Un tavolo, e due sedie diverse. Qualcuno ha lasciato mezzo biscotto per qualcuno.)'],
    mugsOpen: ['(Undici tazze. Non ce ne sono due uguali, e nessuna ha più il prezzo.)'],
    lantern: ['(Una lanterna di carta. Si vede dal ponte.)'],
  },

  cogs: {
    title: { wall: 'La facciata della rimessa', winch: 'Il verricello' },
    still: ['(Ruote dentate, su un pannello pieno di fori. Dalla ruota là fuori arriva un albero, e fa: toc.)'],
    hers: ['(L’altra metà del pannello muove il verricello. La barca è sua. Bisognerebbe chiederlo a lei.)'],
    away: ['(Noa è salita alla diga, come tutti. Questo può aspettare che torni.)'],
    invitation: { wall: '(L’albero gira. Le altre ruote sono in un vassoio, e sul pannello c’è un’etichetta: FACCIATA.)', winch: '(La metà di sotto del pannello. Le etichette dicono VERRICELLO e RULLI.)' },
    instructions: 'Premi un foro per metterci una ruota. Due ruote che si toccano si fanno girare a vicenda, sempre in versi opposti. Tutto ciò che ha un’etichetta deve girare come dice la sua freccia.',
    tray: (small, large) => `Nel vassoio: ${small} piccol${small === 1 ? 'a' : 'e'}, ${large} grand${large === 1 ? 'e' : 'i'}`,
    river: 'Fiume',
    goals: { wall: ['Facciata'], winch: ['Verricello', 'Rulli'] },
    clockwise: 'in senso orario',
    counter: 'in senso antiorario',
    hole: (n) => `Foro ${n}`,
    empty: 'vuoto',
    small: 'ruota piccola',
    large: 'ruota grande',
    turns: (way) => `gira ${way}`,
    stands: 'ferma',
    wants: (way) => `deve girare ${way}`,
    right: (label) => `${label}: verso giusto.`,
    wrong: (label) => `${label}: verso sbagliato.`,
    waits: (label) => `${label}: non c’è niente che lo muova.`,
    jammed: 'È tutto bloccato: una ruota dovrebbe girare in tutti e due i versi.',
    undo: 'Annulla',
    reset: 'Svuota il pannello',
    confirm: 'Tira la leva',
    leaveBoard: 'Esci (le ruote tornano nel vassoio)',
    wallDone: ['(Fa presa. La facciata della rimessa si alza, e non fa rumore. L’hanno oliata ogni settimana per nove anni.)', '(La barca non aveva mai visto il fiume. È vicinissimo.)'],
    winchDone: [
      '(Il verricello cede, un palmo alla volta. La barca scivola fuori nella luce, giù per lo scivolo, e non affonda.)',
      '(Nessuno dice niente. È proprio una bella barca.)',
      '(Quando ti giri, Noa è già a metà del ponte. Cammina come si cammina prima di poterci ripensare.)',
    ],
    done: ['(Ruote dentate che girano. Le guarderesti per ore. Qualcuno ci ha messo davanti una sedia.)'],
  },

  asked: {
    noa: ['Le ho chiesto se ha voglia di uscire in barca con me.', 'Ha detto di no.', '(Aspetta che succeda qualcosa di terribile. Passa un’anatra.)'],
    hild: '(«Ho il mal di mare anche nella vasca», dice Hild. «Però giovedì sono libera. Potrei portare una torta.»)',
    prompt: 'E adesso ho una rimessa con dentro niente. Che cosa ci si fa, con una rimessa?',
    builds: { label: 'La prossima barca', detail: 'Per chi vuole passare di là', lines: ['Un’altra. Per qualcun altro.', '(Ti sta già prendendo le misure, per sapere quanto dev’essere lungo un remo.)'] },
    opens: { label: 'Lasciare aperta la facciata', detail: 'Per chi passa di qui', lines: ['Cioè… aperta? Così che possa entrare chiunque?', 'Ho due tazze. È un inizio.'] },
    after: (nails) => ['Tieni. Tutti questi non mi servono.', `(Ti conta in mano ${nails} chiodi, e un giuramento bordato d’oro. Hild fa finta di non contare anche lei.)`],
  },
  hild: {
    before: 'Noa? Un chiodo, ogni giovedì, da nove anni. Glielo dico sempre che a scatola costano meno.',
    askedOut: ['Mi ha chiesto di uscire in barca. A me. Ho il mal di mare anche nella vasca.', 'Così ho detto di no. E lei: «Ah, bene.» Mai vista una persona così contenta di un no.'],
    thursday: 'I chiodi sul banco. Ma non di giovedì: c’è la torta.',
  },

  later: {
    builds: ['Questa è per qualcuno a cui piacciono le barche. Me l’hanno già chiesta in due. A uno ho detto di sì.'],
    opens: ['Oggi sono entrate undici persone. Un tale voleva sapere a che cosa serve.', 'Ho detto che non lo so ancora. Si è fermato per il tè.'],
    autumn: 'Da quando è salito il fiume, mi chiedono tutti se lo sapevo. E se c’è posto per due di ogni cosa.',
    winter: 'Hild viene il giovedì. Si siede nella barca, purché sia legata. Con tutte e due le mani sul bordo.',
    spring: 'Stamattina è passato un Tickadee con un rametto. Secondo me era convinto che lo aspettassi.',
  },
  dam: ['Mi hanno chiesto tutti se lo sapevo. Non lo sapevo. A me piacciono le barche, e basta.'],

  notebook: {
    knocking: 'Qualcosa bussa a una ruota, oltre il ponte. Da quando le ruote ricevono visite?',
    asking: 'Noa ha passato il ponte di fretta. Deve vedere qualcuno.',
    done: 'Una barca è uscita dalla rimessa dopo nove anni. Qualcuno le ha detto di no, e ha portato una torta.',
  },
};
