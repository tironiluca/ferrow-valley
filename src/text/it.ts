import type { LetterKind, SpeciesId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Messages } from './en.ts';

/*
 * Italiano. I nomi delle creature sono nomi propri e non si traducono; tutto il resto è adattato, non tradotto parola per parola.
 * Chi gioca non ha un genere: le frasi rivolte al giocatore evitano "sei stato/stata" e simili.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;
/** Only one of them is a she. */
const isShe = (id: SpeciesId): boolean => id === 'ballotross';
const the = (id: SpeciesId): string => `${isShe(id) ? 'la' : 'il'} ${name(id)}`;
const a = (id: SpeciesId): string => `${isShe(id) ? 'una' : 'un'} ${name(id)}`;
const points = (n: number, kind = ''): string => `${n} punt${n === 1 ? 'o' : 'i'}${kind}`;

const letters: Messages['letters'] = { plain: 'Lettera semplice', express: 'Lettera prioritaria', gold: 'Lettera bordata d’oro' };
const manyLetters = (n: number, kind: LetterKind): string => {
  const words = { plain: ['semplice', 'semplici'], express: ['prioritaria', 'prioritarie'], gold: ['bordata d’oro', 'bordate d’oro'] } as const;
  return `${n} ${words[kind][n === 1 ? 0 : 1]}`;
};

const elements: Messages['elements'] = { ember: 'brace', moss: 'muschio', tide: 'marea', plain: 'neutro' };

const moves: Messages['moves'] = {
  nudge: { name: 'Spintarella' },
  hotStamp: { name: 'Timbro Rovente' },
  wickFlick: { name: 'Colpo di Stoppino' },
  strawWhip: { name: 'Frusta di Paglia' },
  sluice: { name: 'Getto di Chiusa' },
  castVote: { name: 'Ai Voti' },
  specialDelivery: { name: 'Posta Celere' },
  roofSlam: { name: 'Tetto in Testa' },
  lighthouse: { name: 'Faro' },
  millrace: { name: 'Acqua al Mulino' },
  sortPost: { name: 'Smista la Posta', note: '+3 francobolli' },
  patchUp: { name: 'Rattoppo', note: 'cura' },
  longShot: { name: 'Tiro Azzardato', note: 'sbaglia spesso' },
  floodgate: { name: 'Cateratta', note: 'rovina il suo prossimo tiro' },
  recount: { name: 'Riconteggio', note: 'tira due volte, tiene il migliore' },
  landslide: { name: 'Valanga di Voti', note: 'sbaglia spesso' },
};

const offers: Messages['offers'] = {
  meal: {
    label: 'Un pasto caldo',
    detail: 'Tutti i giorni, puntuale',
    tells: ['Continua a guardare il tuo pranzo.', 'Ha la pancia che brontola. Fa finta che sia un tuono.'],
  },
  rest: {
    label: 'Vero riposo',
    detail: 'Domeniche e sere libere',
    tells: ['Sbadiglia mentre ti guarda male.', 'Si appoggia a un albero e spera che tu non te ne accorga.'],
  },
  company: {
    label: 'Buona compagnia',
    detail: 'Nessuno lavora da solo',
    tells: ['Si guarda sempre alle spalle, come se cercasse qualcuno.', 'Si avvicina un po’ ogni volta che parli.'],
  },
};

export const it: Messages = {
  elements,
  letters,
  moves,
  offers,

  skills: {
    softShoes: { name: 'Passo Felpato', detail: 'Metà degli incontri' },
    loudWhistle: { name: 'Fischio Forte', detail: 'Il doppio degli incontri' },
    steadyHand: { name: 'Mano Ferma', detail: 'Tira i danni due volte, tiene il migliore' },
    silverTongue: { name: 'Parlantina', detail: 'Offerte più convincenti del 30%' },
    smallTalk: { name: 'Due Chiacchiere', detail: 'Un’offerta sbagliata funziona a metà' },
    earlyBird: { name: 'Mattiniero', detail: 'Inizi con 1 francobollo in più' },
    nightSchool: { name: 'Scuola Serale', detail: '50% di ESP in più' },
    oldStories: { name: 'Vecchie Storie', detail: 'Leggendaria tre volte più probabile' },
  },

  jobs: {
    parcelot: 'Corriere. L’unica creatura della valle che si presenta ancora al lavoro.',
    thatchling: 'Conciatetti. Ripara la paglia e ci dorme sotto.',
    gableback: 'Rifugio. Col brutto tempo, le creature piccole fanno la fila fuori.',
    wickit: 'Lampionaio. Fa tutto il villaggio in quattro minuti.',
    lampyre: 'Guardiano di notte. Alla sua luce si legge anche dall’altra riva.',
    weirling: 'Garzone del mulino. Fa girare la ruota e tiene a bada il fiume.',
    weirwolf: 'Custode del fiume. Con la luna piena fa girare la ruota da solo.',
    ballotross: 'Presidente di seggio. Ha contato i voti, e non dice niente.',
  },

  common: {
    level: (n) => `Lv ${n}`,
    creature: (id, level) => `${name(id)}, Lv ${level}`,
    hp: (hp, max) => `${hp}/${max} PS`,
    back: 'Indietro',
    done: 'Fatto',
    close: 'Chiudi',
  },

  hud: {
    leads: 'Guida la squadra',
    makeLead: 'Tocca per metterlo in testa',
    view: { topdown: 'Vista: dall’alto', iso: 'Vista: isometrica' },
    menu: (toSpend) => (toSpend > 0 ? `Menu (${toSpend} da usare)` : 'Menu'),
  },

  menu: {
    letters: (held) => `Lettere: ${manyLetters(held.plain, 'plain')}, ${manyLetters(held.express, 'express')}, ${manyLetters(held.gold, 'gold')}.`,
    team: 'Squadra',
    teamDetail: (toTrain) => (toTrain > 0 ? `${points(toTrain)} da usare (T)` : 'Allena e scambia (T)'),
    skills: 'Abilità',
    skillsDetail: (toSpend) => (toSpend > 0 ? `${points(toSpend)} da usare (K)` : 'Cambiare è gratis (K)'),
    noHandbook: 'Ti serve un manuale',
    book: 'Rubrica',
    bookDetail: (met, all) => `${met} su ${all} in rubrica`,
    language: 'Lingua',
    restart: 'Nuova partita',
    restartDetail: 'Riparti dal primo giorno',
  },

  restart: { prompt: 'Ricominciare dal primo giorno? Il salvataggio verrà cancellato.', no: 'Continua a giocare', yes: 'Ricomincia' },

  book: {
    title: (met, all, seen) => `Rubrica. Conosci ${met} creature su ${all}, ne hai viste ${seen}.`,
    unknown: '???',
    onlySeen: 'Solo di vista',
  },

  team: {
    title: (count, limit) => `Posti occupati in squadra: ${count} su ${limit}.`,
    atHome: 'All’ufficio postale',
    toTrain: (n) => `${points(n)} da usare`,
    member: (id, level, toTrain) => `${name(id)}, livello ${level}. ${points(toTrain, ' allenamento')}.`,
    nextLevel: (xp) => `Prossimo livello tra ${xp} ESP.`,
    fullyGrown: 'Ha finito di crescere.',
    stirs: (level) => `Qualcosa si muove al livello ${level}.`,
    train: { attack: 'Allena attacco', defence: 'Allena difesa', speed: 'Allena velocità' },
    trainDetail: (now) => `Ora ${now.toFixed(1).replace('.', ',')}, +4%`,
    bring: 'Porta con te',
    bringDetail: 'Entra in squadra',
    full: 'La squadra è al completo',
    sendHome: 'Manda a casa',
    sendHomeDetail: 'Aspetta all’ufficio postale',
    parcelotStays: 'Ti guarda. No',
    nobodyElse: 'Nessun altro sta in piedi',
    change: 'Lascia che cambi',
    changeDetail: 'Aspettava solo te',
    lead: 'Metti in testa',
    leadDetail: 'Apre la battaglia',
    sentHome: (id) => `La squadra è al completo, quindi ${the(id)} va avanti verso l’ufficio postale. Puoi fare cambio nel menu Squadra.`,
  },

  skillBook: {
    title: (free, used, slots) => `${points(free, ' abilità')}. Posti occupati: ${used} su ${slots}. Cambiare è gratis.`,
    status: (status, cost) =>
      ({
        locked: `${cost === 1 ? 'Serve' : 'Servono'} ${points(cost)}`,
        affordable: `Impara per ${points(cost)}`,
        learned: 'Imparata',
        equipped: 'In uso',
      })[status],
  },

  evolution: {
    ask: (id) => `${name(id)} si è messo sull’attenti. Vuole mostrarti qualcosa.`,
    yes: 'Avanti, allora',
    yesDetail: (id) => `${name(id)} cambierà`,
    no: 'Non ancora',
    noDetail: 'Può aspettare. Lo trovi nel menu Squadra',
    changing: (id) => `${name(id)} sta cambiando...`,
    changed: (from, into) => `${name(from)} ora è ${a(into)}!`,
  },

  battle: {
    who: (id, wild) => (wild ? `${isShe(id) ? 'La' : 'Il'} ${name(id)}` : name(id)),
    appears: (id) => `${isShe(id) ? 'Una' : 'Un'} ${name(id)} ${isShe(id) ? 'selvatica' : 'selvatico'} viene a vedere di che pasta sei.`,
    legendary: [
      'L’erba ammutolisce. Qualcosa di molto grande e molto bianco ti guarda dall’alto.',
      'È la Ballotross. Ha con sé un’urna elettorale, e le fa la guardia.',
    ],
    boostLesson: [
      'Ogni turno guadagni un francobollo. Premi Potenzia per usarne fino a tre su una sola azione.',
      'Le mosse potenziate colpiscono più forte e sbagliano meno. Le offerte potenziate convincono di più.',
    ],
    boost: (spend) => (spend > 0 ? `Potenzia ×${spend}` : 'Potenzia (B)'),
    boostLabel: (spend, held) => `Potenzia. Francobolli usati: ${spend} su ${held}`,
    strongHere: 'efficace qui',
    weakHere: 'debole qui',

    offer: 'Fai un’offerta',
    mood: { listening: 'Ti ascolta', curious: 'Si incuriosisce', unmoved: 'Non fa una piega' },
    known: (id) => `Lavori già con ${a(id)}`,
    noLetters: 'Niente lettere. Scrivine altre alla scrivania',
    whatToWrite: 'Cosa scrivi?',
    letterButton: (kind, left, canChange) => `${letters[kind]}: ${left}${canChange ? ' (L)' : ''}`,

    switch: 'Cambia',
    switchDetail: 'Costa un turno',
    sendWho: 'Chi mandi?',
    whoNext: 'A chi tocca?',
    fit: (element, hp) => `${elements[element]}, ${hp} PS`,
    needsKettle: 'Gli serve il bollitore',
    leave: 'Vai via',
    leaveDetail: 'Senza rancore',

    uses: (who, move, stamps) => `${who} usa ${moves[move].name}${'!'.repeat(stamps) || '.'}`,
    misses: 'Mancato.',
    strong: 'Questa sì che ha funzionato.',
    weak: 'Quasi nessun effetto.',
    heals: (who) => `${who} sta già meglio.`,
    gainsStamps: (n) => `Tutto in ordine. Altri ${n} francobolli.`,
    jinxed: (who) => `${who} gronda acqua. Il suo prossimo colpo andrà male.`,
    wildFaints: (who) => `${who} ne ha abbastanza e se ne va.`,
    allyFaints: (who) => `${who} ha bisogno di riposo.`,
    switchIn: (id) => `${name(id)}, tocca a te.`,
    writes: (offer, kind) => `Scrivi: ${offers[offer].label.toLowerCase()}. ${letters[kind]}, consegnata con cura.`,
    accepts: (who) => `${who} la piega e la mette via. Ora fa parte della squadra!`,
    notYet: 'Rispedita al mittente. L’idea piace, ma ti serve ancora un po’ di rispetto.',
    wrongOffer: 'Rispedita al mittente. Non è quello che cerca.',
    finds: (kind) => `Lascia qualcosa nell’erba: una ${letters[kind].toLowerCase()}.`,
    levelUp: (id, level) => `${name(id)} sale al livello ${level}!`,
    learns: (id, move) => `${name(id)} impara ${moves[move].name}!`,
    fled: 'Saluti con il berretto e te ne vai.',
    lost: 'Nessuno è rimasto in piedi. Ti siedi un momento nell’erba.',
  },

  world: {
    kettle: ['Metti su il bollitore. Vi sedete tutti per un po’.', 'Tutta la squadra si sente meglio.'],
    wakeUp: ['Ti svegli accanto al bollitore. Qualcuno ti ha messo addosso una coperta.', 'La squadra ha riposato. Forse conviene provare in un altro modo.'],
    enoughLetters: 'Hai già abbastanza lettere con te.',
    writeLetters: (n) => `Ti siedi e scrivi finché non finisce l’inchiostro. Ora hai ${n} lettere semplici.`,
  },

  story: {
    intro: [
      'Primo mattino. L’ufficio postale sa di polvere, colla e gatto.',
      'L’annuncio diceva «inizio immediato». Ora sai perché: nove giorni fa, tutte le creature di Ferrow Valley hanno smesso di lavorare.',
      'Stessa notte, stessa ora, nessun biglietto. Il mulino si è fermato. I lampioni si sono spenti. La posta si è accumulata.',
      'Una sola creatura viene ancora al lavoro: Parcelot, il gatto dell’ufficio postale. Non ha dato spiegazioni.',
      'Nella tua borsa c’è una lettera che non è per la valle. È per te. Conosci la calligrafia. La aprirai più tardi.',
      '(Frecce o WASD per camminare, Spazio per guardare o parlare. Oppure tocca il punto in cui vuoi andare.)',
    ],

    examine: {
      advert: [
        'L’annuncio a cui hai risposto. CERCASI CORRIERE. INIZIO IMMEDIATO.',
        'È fatto con i timbri di gomma, una lettera alla volta, tutte un po’ storte. In un angolo c’è una macchia.',
        '(Parcelot sta guardando da un’altra parte. Con molto impegno.)',
      ],
      rug: ['Un brutto tappeto. È l’unica cosa qui dentro senza polvere.', '(Parcelot ha fatto il giro largo.)'],
      desk: ['La scrivania del corriere. Tre cassetti.', 'Il secondo è aperto. Dentro c’è una conca a forma di gatto.'],
      shelves: ['Una casella per ogni casa della valle. Tutte vuote. Qualcuno le ha lasciate in perfetto ordine.'],
      post: ['Nove giorni di posta, per gente che abita così vicino da potersi parlare dalla finestra.'],
    },

    odda: {
      breakfast: ['Lo senti? È il rumore della colazione.', 'Porta a Bram la sua pagnotta. È su al cancello nord, ad avere fame addosso alla gente.'],
      millTurns: [
        'È un Weirling, quello? Ed è venuto con le sue zampe?',
        'Solo di mattina, dice. Mi pare giusto. Avrei detto di sì anche nove giorni fa, se qualcuno me l’avesse chiesto.',
        'Ecco. Gira. Fra un’ora c’è il pane. Porta la prima pagnotta a Bram, al cancello.',
        'Un’altra cosa. Hanno lasciato questo sulla mia soglia, la notte che se ne sono andate. Sono tutte impronte di zampe. Non so leggerlo.',
        '(Parcelot lo legge. Resta immobile.)',
        '(Non sono scappate. Hanno votato.)',
        'Bene. Prendi anche questa. Una lettera bordata d’oro. Per una persona importante, diceva mia madre. Io non ne ho mai incontrate.',
        '(Hai ottenuto una lettera bordata d’oro.)',
      ],
      hello: [
        'Nuovo corriere, eh? Strano. Non sapevo che ne avessimo chiesto uno.',
        'Non c’è niente da consegnare. Niente ruota, niente farina. Niente farina, niente pane.',
        'Il carro per il sud parte a mezzogiorno. Nessuno ti darebbe torto. L’ultimo corriere non ha nemmeno salutato.',
      ],
      cart: 'Il carro aspetta vicino al ponte.',
      stay: { label: 'Resta', detail: 'In fondo era un inizio immediato', lines: ['Testa dura. Bene. Alla ruota piacciono le teste dure.'] },
      leave: {
        label: 'Prendi il carro',
        detail: 'Non è un problema tuo',
        lines: [
          '(Arrivi fino alla curva. Parcelot è seduto lì. Ha portato il tuo berretto per tutta la strada, e lo posa a terra.)',
          '(Non blocca la strada. Aspetta solo di vedere cosa fai.)',
          '(Ti rimetti il berretto.)',
          'Già di ritorno? Non chiedo niente. Ecco. Forse è proprio questo che non va in noi.',
        ],
      },
      alreadyWeirling: ['E quello dietro di te è un Weirling. Dammi un minuto. Devo sedermi. Poi torna a parlarmi.'],
      findWeirling: ['Era un Weirling a far girare la mia ruota. Li trovi nel canneto, oltre il ponte.'],
      advice: [
        'Non puoi prenderne uno e basta. Misurati con lui finché non ti rispetta, poi dagli una lettera con un’offerta.',
        'E guarda cosa fa. Mostrano sempre quello che vogliono. Siamo noi che abbiamo smesso di guardare.',
        'Tieni. Il manuale dell’ultimo corriere. L’ha lasciato sul mio bancone e non riusciva a guardarmi.',
        '(Hai ottenuto il manuale del corriere. Ora puoi imparare le abilità: apri il menu, o premi K.)',
      ],
    },

    pim: {
      metHer: ['Le hai PARLATO? Cosa c’era scritto? Cosa c’era nella scatola?', '...Ah. Ma non è un segreto. È solo buona educazione.'],
      rumour: [
        'Ho visto un uccello. Enorme. Bianco. Aveva una scatola con una fessura sopra.',
        'Esce solo nell’erba alta, e non spesso. Fischiare aiuta. Anche conoscere le vecchie storie.',
        'Mamma dice che me lo sono inventato. NON me lo sono inventato.',
      ],
      thatchling: ['Hai un Thatchling! I Weirling non li sopportano. Il muschio se li beve.'],
      song: [
        'Ho inventato una canzone. La brace brucia il muschio! Il muschio beve la marea! La marea spegne la brace!',
        'Il tuo gatto è di brace. Quindi non portarlo da solo al canneto. Questa è la seconda strofa.',
        'I Thatchling sono di muschio. Dormono nell’erba alta, proprio qui.',
      ],
    },

    bram: {
      open: ['Il miglior pane degli ultimi nove giorni.', 'La strada è tua. Se scopri per cosa hanno votato, torna a dirmelo.'],
      bread: [
        'È pane? È pane caldo?',
        'Lo sai che oltre quel cancello smette di essere un problema nostro e comincia a essere tuo?',
        'Va bene. Io non ti ho mai visto. Il cancello era aperto quando sono arrivato.',
      ],
      tookCart: ['Non eri sul carro di mezzogiorno?'],
      closed: [
        'Strada chiusa. Non c’è una creatura che alzi il cancello, e io a stomaco vuoto non lo faccio.',
        'Portami del pane e vediamo quanto mi sento forte.',
      ],
    },

    goals: {
      lookAround: 'Il tuo primo giorno. Dai un’occhiata in giro',
      findOdda: 'Trova Odda al mulino, vicino al fiume',
      recruit: 'Recluta un Weirling nel canneto, oltre il ponte',
      bringWeirling: 'Porta il Weirling da Odda, al mulino',
      bringBread: 'Porta il pane a Bram, al cancello nord',
      goNorth: 'Prendi la strada del nord',
      rumour: 'Voci: un uccello bianco con un’urna, nell’erba alta',
      complete: 'Capitolo uno completato. La strada del nord ti aspetta.',
    },

    parcelotRefuses: [
      '(Parcelot comincia a brillare. Per un attimo proietta l’ombra di qualcosa di molto più grande di un gatto.)',
      '(Poi si scrolla, si siede, ed è di nuovo un gatto.)',
      '(Qualunque cosa stia aspettando, non è un livello.)',
    ],

    legendaryJoined: [
      'Posa l’urna davanti a te e solleva il coperchio.',
      'Su ogni scheda c’è la stessa parola, in ogni calligrafia possibile, di zampa e di artiglio.',
      '«Per favore.»',
      'Il voto era tutto qui. Non più paga, non meno lavoro. Volevano che qualcuno glielo chiedesse.',
    ],

    chapterEnd: {
      title: 'Fine del capitolo uno',
      lines: [
        'La strada sale fuori dalla valle. Dietro di te, il mulino gira.',
        'Potresti ancora tornare a casa. Parcelot ha già cominciato a salire.',
        'Per qualunque cosa abbiano votato, le creature aspettano che qualcuno chieda.',
      ],
      button: 'Torna nella valle',
    },
  },
};
