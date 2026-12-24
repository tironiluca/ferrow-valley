import type { SpeciesId, VowKind } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Messages } from './en.ts';

/*
 * Italiano. I nomi delle creature sono nomi propri e non si traducono; tutto il resto è adattato, non tradotto parola per parola.
 * Chi gioca non ha un genere: le frasi rivolte al giocatore evitano "sei stato/stata" e simili. "Eroe" è una carica, come "sindaco".
 * Un "vow" è un giuramento, mai un voto: in questa storia i voti sono quelli dell'urna.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;
/** Only one of them is a she. */
const isShe = (id: SpeciesId): boolean => id === 'ballotross';
/** "lo Smokestoat", but "il Sootkit": an s followed by a consonant changes the article. */
const needsLo = (id: SpeciesId): boolean => /^S[^aeiou]/.test(name(id));
const the = (id: SpeciesId): string => `${isShe(id) ? 'la' : needsLo(id) ? 'lo' : 'il'} ${name(id)}`;
const a = (id: SpeciesId): string => `${isShe(id) ? 'una' : needsLo(id) ? 'uno' : 'un'} ${name(id)}`;
const capital = (text: string): string => text[0]!.toUpperCase() + text.slice(1);
const points = (n: number, kind = ''): string => `${n} punt${n === 1 ? 'o' : 'i'}${kind}`;

const vows: Messages['vows'] = { plain: 'Giuramento semplice', solemn: 'Giuramento solenne', gold: 'Giuramento bordato d’oro' };
const manyVows = (n: number, kind: VowKind): string => {
  const words = { plain: ['semplice', 'semplici'], solemn: ['solenne', 'solenni'], gold: ['bordato d’oro', 'bordati d’oro'] } as const;
  return `${n} ${words[kind][n === 1 ? 0 : 1]}`;
};

const elements: Messages['elements'] = { ember: 'brace', moss: 'muschio', tide: 'marea', plain: 'neutro' };

const moves: Messages['moves'] = {
  nudge: { name: 'Spintarella' },
  burningZeal: { name: 'Sacro Ardore' },
  wickFlick: { name: 'Colpo di Stoppino' },
  strawWhip: { name: 'Frusta di Paglia' },
  sluice: { name: 'Getto di Chiusa' },
  castVote: { name: 'Ai Voti' },
  pothole: { name: 'Buca Stradale' },
  brushOff: { name: 'Colpo di Spazzola' },
  cinders: { name: 'Cenere Calda' },
  grandFinale: { name: 'Gran Finale' },
  roofSlam: { name: 'Tetto in Testa' },
  lighthouse: { name: 'Faro' },
  millrace: { name: 'Acqua al Mulino' },
  roadworks: { name: 'Lavori in Corso' },
  cleanSweep: { name: 'Piazza Pulita' },
  heroicPose: { name: 'Posa Eroica', note: '+3 punti gloria' },
  patchUp: { name: 'Rattoppo', note: 'cura' },
  longShot: { name: 'Tiro Azzardato', note: 'sbaglia spesso' },
  floodgate: { name: 'Cateratta', note: 'rovina il suo prossimo tiro' },
  recount: { name: 'Riconteggio', note: 'tira due volte, tiene il migliore' },
  landslide: { name: 'Valanga di Voti', note: 'sbaglia spesso' },
  digIn: { name: 'Trincea', note: 'attutisce il prossimo colpo' },
  upTheFlue: { name: 'Su per la Canna', note: 'va sempre per primo' },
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
  vows,
  moves,
  offers,

  skills: {
    softShoes: { name: 'Passo Felpato', detail: 'Metà degli incontri' },
    loudWhistle: { name: 'Fischio Forte', detail: 'Il doppio degli incontri' },
    steadyHand: { name: 'Mano Ferma', detail: 'Tira i danni due volte, tiene il migliore' },
    silverTongue: { name: 'Parlantina', detail: 'Giuramenti più convincenti del 30%' },
    smallTalk: { name: 'Due Chiacchiere', detail: 'Un giuramento sbagliato funziona a metà' },
    earlyBird: { name: 'Mattiniero', detail: 'Inizi con 1 punto gloria in più' },
    nightSchool: { name: 'Scuola Serale', detail: '50% di ESP in più' },
    oldStories: { name: 'Vecchie Storie', detail: 'Leggendaria tre volte più probabile' },
  },

  jobs: {
    lancelynx: 'Scudiero. L’unica creatura della valle che si presenta ancora al lavoro.',
    thatchling: 'Conciatetti. Ripara la paglia e ci dorme sotto.',
    gableback: 'Rifugio. Col brutto tempo, le creature piccole fanno la fila fuori.',
    wickit: 'Lampionaio. Fa tutto il villaggio in quattro minuti.',
    lampyre: 'Guardiano di notte. Alla sua luce si legge anche dall’altra riva.',
    weirling: 'Garzone del mulino. Fa girare la ruota e tiene a bada il fiume.',
    weirwolf: 'Custode del fiume. Con la luna piena fa girare la ruota da solo.',
    potmole: 'Cantoniere. Riempie le buche. Ne scava un po’ più di quante ne riempia.',
    tarmole: 'Squadra stradale. Spiana le cose sedendocisi sopra.',
    sootkit: 'Spazzacamino. Sale grigio e scende nero.',
    smokestoat: 'Mastro spazzacamino. Quando è di buon umore, tutti i camini di Tallow tirano meglio.',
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
    vows: (held) => `Giuramenti: ${manyVows(held.plain, 'plain')}, ${manyVows(held.solemn, 'solemn')}, ${manyVows(held.gold, 'gold')}.`,
    team: 'Squadra',
    teamDetail: (toTrain) => (toTrain > 0 ? `${points(toTrain)} da usare (T)` : 'Allena e scambia (T)'),
    skills: 'Abilità',
    skillsDetail: (toSpend) => (toSpend > 0 ? `${points(toSpend)} da usare (K)` : 'Cambiare è gratis (K)'),
    noHandbook: 'Ti serve il Manuale',
    book: 'Albo d’onore',
    bookDetail: (met, all) => `${met} su ${all} nell’albo`,
    language: 'Lingua',
    restart: 'Nuova partita',
    restartDetail: 'La leggenda ricomincia',
  },

  restart: { prompt: 'Ricominciare dal primo giorno? Il salvataggio verrà cancellato.', no: 'Continua a giocare', yes: 'Ricomincia' },

  book: {
    title: (met, all, seen) => `Albo d’onore. Conosci ${met} creature su ${all}, ne hai viste ${seen}.`,
    unknown: '???',
    onlySeen: 'Solo di vista',
  },

  team: {
    title: (count, limit) => `Posti occupati in squadra: ${count} su ${limit}.`,
    atHome: 'Alla Gilda',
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
    sendHomeDetail: 'Aspetta alla Gilda',
    squireStays: 'Ti guarda. No',
    nobodyElse: 'Nessun altro sta in piedi',
    change: 'Lascia che cambi',
    changeDetail: 'Aspettava solo te',
    lead: 'Metti in testa',
    leadDetail: 'Apre la battaglia',
    sentHome: (id) => `La squadra è al completo, quindi ${the(id)} va avanti verso la Gilda. Puoi fare cambio nel menu Squadra.`,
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
    who: (id, wild) => (wild ? capital(the(id)) : name(id)),
    appears: (id) => `${capital(a(id))} ${isShe(id) ? 'selvatica' : 'selvatico'} viene a vedere di che pasta sei.`,
    legendary: [
      'L’erba ammutolisce. Qualcosa di molto grande e molto bianco ti guarda dall’alto.',
      'È la Ballotross. Ha con sé un’urna elettorale, e le fa la guardia.',
    ],
    boostLesson: [
      'Ogni turno guadagni 1 punto gloria. Premi Potenzia per usarne fino a 3 su una sola azione.',
      'Le mosse potenziate colpiscono più forte e sbagliano meno. I giuramenti potenziati convincono di più.',
    ],
    boost: (spend) => (spend > 0 ? `Potenzia ×${spend}` : 'Potenzia (B)'),
    boostLabel: (spend, held) => `Potenzia. Punti gloria usati: ${spend} su ${held}`,
    savingLesson: [
      'Quassù anche loro mettono da parte la gloria. La vedi sulla loro scheda.',
      'Quando arriva a 3, il prossimo colpo è di quelli grossi. Manda qualcuno che lo regga, attutiscilo, oppure finisci prima tu.',
    ],
    savedUp: 'Ha messo da parte 3 punti gloria. Il prossimo colpo sarà di quelli grossi.',
    savedLabel: (held) => `Gloria messa da parte: ${held}`,
    strongHere: 'efficace qui',
    weakHere: 'debole qui',

    offer: 'Fai un giuramento',
    mood: { listening: 'Ti ascolta', curious: 'Si incuriosisce', unmoved: 'Non fa una piega' },
    known: (id) => `Lavori già con ${a(id)}`,
    noVows: 'Giuramenti finiti. Scrivine altri alla scrivania',
    underContract: 'È sotto contratto',
    contractTells: ['Guarda Tobin prima di ogni mossa.', 'Fa quello che dice il contratto. Non una cosa di più.'],
    stepsForward: (id) => `Tobin fa un cenno. ${capital(the(id))} fa un passo avanti.`,
    backInLine: (who) => `${who} torna in fila.`,
    whatToVow: 'Che cosa giuri?',
    vowButton: (kind, left, canChange) => `${vows[kind]}: ${left}${canChange ? ' (V)' : ''}`,

    switch: 'Cambia',
    switchDetail: 'Costa un turno',
    sendWho: 'Chi mandi?',
    whoNext: 'A chi tocca?',
    fit: (element, hp) => `${elements[element]}, ${hp} PS`,
    needsKettle: 'Gli serve il bollitore',
    leave: 'Vai via',
    leaveDetail: 'Senza rancore',

    uses: (who, move, glory) => `${who} usa ${moves[move].name}${'!'.repeat(glory) || '.'}`,
    misses: 'Mancato.',
    strong: 'Questa sì che ha funzionato.',
    weak: 'Quasi nessun effetto.',
    heals: (who) => `${who} sta già meglio.`,
    gainsGlory: (n) => `Nessuno l’aveva chiesto. È stato magnifico. Altri ${n} punti gloria.`,
    digsIn: (who) => `${who} si trincera. Il prossimo colpo farà il solletico.`,
    jinxed: (who) => `${who} gronda acqua. Il suo prossimo colpo andrà male.`,
    wildFaints: (who) => `${who} ne ha abbastanza e se ne va.`,
    allyFaints: (who) => `${who} ha bisogno di riposo.`,
    switchIn: (id) => `${name(id)}, tocca a te.`,
    vow: (offer, kind) => `Giuri: ${offers[offer].label.toLowerCase()}. ${vows[kind]}, mano sul cuore.`,
    accepts: (who) => `${who} lo arrotola e lo mette via. Ora fa parte della squadra!`,
    notYet: 'Ti restituisce il giuramento. L’idea piace, ma ti serve ancora un po’ di rispetto.',
    wrongOffer: 'Ti restituisce il giuramento. Non è quello che cerca.',
    finds: (kind) => `Lascia qualcosa nell’erba: un ${vows[kind].toLowerCase()}.`,
    levelUp: (id, level) => `${name(id)} sale al livello ${level}!`,
    learns: (id, move) => `${name(id)} impara ${moves[move].name}!`,
    fled: 'Te ne vai con un gran colpo di mantello. Si impiglia in un cespuglio.',
    lost: 'Nessuno è rimasto in piedi. La ballata salterà questa parte.',
  },

  world: {
    kettle: ['Metti su il bollitore. Vi sedete tutti per un po’.', 'Tutta la squadra si sente meglio.'],
    wakeUp: ['Ti svegli accanto al bollitore. Qualcuno ti ha messo addosso una coperta.', 'La squadra ha riposato. Forse conviene provare in un altro modo.'],
    wakeUpAtStove: ['Ti svegli accanto a una stufa, sotto una coperta che sa di olio per lampade.', 'La squadra ha riposato. Forse conviene provare in un altro modo.'],
    lampOut: ['Un lampione. Nessuno lo accende dalla notte in cui se ne sono andate.'],
    lampBurning: ['Fa una bella luce. Le falene sono già tornate.'],
    lampLit: (id) => `(${name(id)} si arrampica, starnutisce, e il lampione è acceso.)`,
    lampSafe: '(Alla luce nessuno ti salta addosso. Preferiscono vedere chi arriva.)',
    lampFound: (kind) => `(Al buio qualcuno ha perso qualcosa: un ${vows[kind].toLowerCase()}.)`,
    tooDark: ['(Non ti vedi nemmeno gli stivali. Nemmeno il tuo scudiero si muove.)', '(Ti serve qualcuno che faccia luce.)'],
    glowsAtHome: '(Conosci qualcuno che fa luce. È alla Gilda. Puoi fare cambio nel menu Squadra.)',
    catWaits: ['(Lancelynx si siede sulla soglia. Non ha intenzione di entrare.)'],
    enoughVows: 'Hai già abbastanza giuramenti con te.',
    writeVows: (n) => `Ti siedi e giuri finché non finisce l’inchiostro. Ora hai ${n} giuramenti semplici.`,
  },

  story: {
    intro: [
      'Cantami, o Musa, del possente Eroe di Ferrow Valley!',
      '(La Musa oggi non c’è.)',
      'Primo mattino. La Gilda degli Eroi, filiale di valle, sa di polvere, lucido per ottoni e gatto.',
      'L’annuncio diceva «inizio immediato». Ora sai perché: nove giorni fa, tutte le creature di Ferrow Valley hanno smesso di lavorare.',
      'Stessa notte, stessa ora, nessun biglietto. Il mulino si è fermato. I lampioni si sono spenti. Le suppliche per un eroe si sono accumulate.',
      'Una sola creatura viene ancora al lavoro: Lancelynx, il gatto della Gilda. È il tuo scudiero. Non ha dato spiegazioni.',
      'Nella tua borsa c’è una lettera che non è per la valle. È per te. Conosci la calligrafia. La aprirai più tardi.',
      '(Frecce o WASD per camminare, Spazio per guardare o parlare. Oppure tocca il punto in cui vuoi andare.)',
    ],

    examine: {
      advert: [
        'L’annuncio a cui hai risposto. CERCASI EROE. INIZIO IMMEDIATO. Gradita spada propria.',
        'È fatto con i timbri di gomma, una lettera alla volta, tutte un po’ storte. In un angolo c’è una macchia.',
        '(Tu una spada non ce l’hai. Nessuno te l’ha chiesto.)',
        '(Lancelynx sta guardando da un’altra parte. Con molto impegno.)',
      ],
      rug: ['Un brutto tappeto. È l’unica cosa qui dentro senza polvere.', '(Lancelynx ha fatto il giro largo.)'],
      desk: ['La scrivania dell’Eroe. Tre cassetti.', 'Il secondo è aperto. Dentro c’è una conca a forma di gatto.'],
      shelves: ['Ballate, una per ogni eroe che la filiale abbia mai avuto. Qualcuno le ha lasciate in perfetto ordine.', 'L’ultima si ferma a metà.'],
      pleas: [
        'Nove giorni di suppliche per un eroe. Quasi tutte parlano di grondaie. Su ognuna c’è un timbro: IMPRESA.',
        '(Una parla di un gatto bloccato su un albero. Lancelynx ci tiene a dire che non era bloccato.)',
      ],
      sign: [
        'TALLOW, 2 ORE. Sotto, con il gesso: PORTATE UNA LUCE. Ancora sotto, a impronte di zampa, qualcosa di molto più lungo.',
        '(Lancelynx lo legge, e sbuffa. Non ti dice cosa c’è scritto.)',
      ],
      floodStone: ['Una pietra delle piene. Accanto a ogni tacca c’è un anno. La più alta è vecchia quanto la diga.', 'L’acqua le ha superate tutte.'],
      townDoor: ['Non risponde nessuno. Si muove una tenda.'],
      hall: ['Il municipio. Un avviso sulla porta dice: GLI AVVISI VANNO APPROVATI PRIMA DI ESSERE APPESI A QUESTA PORTA.', 'Non è stato approvato.'],
      oil: ['Olio per lampade. Undici bottiglie.', 'Nella stanza c’è una sola lampada.'],
      hook: ['Un gancio sul muro. Non c’è appeso niente.', 'Sotto, la carta da parati è di un altro colore. Ha la forma di un mantello.'],
      table: ['Due tazze di tè. Una è per te.', 'Era già versata prima che bussassi.'],
    },

    odda: {
      breakfast: ['Lo senti? È il rumore della colazione.', 'Porta a Bram la sua pagnotta. È su al cancello nord, ad avere fame addosso alla gente.'],
      millTurns: [
        'È un Weirling, quello? Ed è venuto con le sue zampe?',
        'Solo di mattina, dice. Mi pare giusto. Avrei detto di sì anche nove giorni fa, se qualcuno me l’avesse chiesto.',
        'Ecco. Gira. Fra un’ora c’è il pane. Porta la prima pagnotta a Bram, al cancello.',
        'Un’altra cosa. Hanno lasciato questo sulla mia soglia, la notte che se ne sono andate. Sono tutte impronte di zampe. Non so leggerlo.',
        '(Lancelynx lo legge. Resta immobile.)',
        '(Non sono scappate. Hanno votato.)',
        'Bene. Prendi anche questo. Un giuramento bordato d’oro, mai usato. Per una persona importante, diceva mia madre. Io non ne ho mai incontrate.',
        '(Hai ottenuto un giuramento bordato d’oro.)',
      ],
      hello: [
        'Nuovo eroe, eh? Strano. Non sapevo che ne avessimo chiesto uno.',
        'Draghi non ne abbiamo. Abbiamo una ruota che non gira. Niente ruota, niente farina, niente pane.',
        'Il carro per il sud parte a mezzogiorno. Nessuno ti darebbe torto. L’ultimo eroe non ha nemmeno salutato.',
      ],
      cart: 'Il carro aspetta vicino al ponte.',
      stay: { label: 'Resta', detail: 'In fondo era un inizio immediato', lines: ['Testa dura. Bene. Alla ruota piacciono le teste dure.'] },
      leave: {
        label: 'Prendi il carro',
        detail: 'Non è un problema tuo',
        lines: [
          '(Arrivi fino alla curva. Lancelynx è seduto lì. Ha trascinato il tuo mantello per tutta la strada, e lo posa a terra.)',
          '(Non blocca la strada. Aspetta solo di vedere cosa fai.)',
          '(Ti rimetti il mantello. C’è attaccata una foglia.)',
          'Già di ritorno? Non chiedo niente. Ecco. Forse è proprio questo che non va in noi.',
        ],
      },
      alreadyWeirling: ['E quello dietro di te è un Weirling. Dammi un minuto. Devo sedermi. Poi torna a parlarmi.'],
      findWeirling: ['Era un Weirling a far girare la mia ruota. Li trovi nel canneto, oltre il ponte.'],
      advice: [
        'Non puoi prenderne uno e basta. Misurati con lui finché non ti rispetta, poi fagli un giuramento. Per iscritto.',
        'E guarda cosa fa. Mostrano sempre quello che vogliono. Siamo noi che abbiamo smesso di guardare.',
        'Tieni. Il manuale dell’ultimo eroe. L’ha lasciato sul mio bancone e non riusciva a guardarmi.',
        '(Hai ottenuto il Manuale dell’Eroe. Ora puoi imparare le abilità: apri il menu, o premi K.)',
      ],
    },

    pim: {
      metHer: ['Le hai PARLATO? Cosa c’era scritto? Cosa c’era nella scatola?', '...Ah. Ma non è un segreto. È solo buona educazione.'],
      rumour: [
        'Ho visto un uccello. Enorme. Bianco. Aveva una scatola con una fessura sopra.',
        'Esce solo nell’erba alta, e non spesso. Fischiare aiuta. Anche conoscere le vecchie storie.',
        'Mamma dice che me lo sono inventato. Io invento solo nelle ballate.',
      ],
      thatchling: ['Hai un Thatchling! Vale una strofa intera.', 'I Weirling non li sopportano. Il muschio se li beve.'],
      song: [
        'Sto scrivendo la tua ballata. Non hai ancora fatto niente, quindi parla soprattutto degli elementi.',
        'La brace brucia il muschio! Il muschio beve la marea! La marea spegne la brace!',
        'Il tuo scudiero è di brace. Quindi non portarlo da solo al canneto. Questa è la seconda strofa.',
        'I Thatchling sono di muschio. Dormono nell’erba alta, proprio qui.',
      ],
    },

    bram: {
      open: ['Il miglior pane degli ultimi nove giorni.', 'La strada è tua. Se scopri per cosa hanno votato, torna a dirmelo.'],
      bread: [
        'Alto là! Chi va... è pane? È pane caldo?',
        'Lo sai che oltre quel cancello smette di essere un problema nostro e comincia a essere tuo?',
        'Va bene. Io non ti ho mai visto. Il cancello era aperto quando sono arrivato.',
      ],
      tookCart: ['Non eri sul carro di mezzogiorno?'],
      closed: [
        'Alto là! Strada chiusa. Non c’è una creatura che alzi il cancello, e io a stomaco vuoto non lo faccio.',
        'Portami del pane e vediamo quanto mi sento forte.',
      ],
    },

    nell: {
      hello: [
        'Un eroe? Che gentili. Io avevo ordinato olio per lampade.',
        'Vendo candele. Uno penserebbe che sia il mio grande momento. Le ho finite il secondo giorno.',
        'Solo il vecchio signor Quill ha ancora olio. Undici bottiglie al mese, per una lampada. Io non faccio domande.',
        'In piazza ci sono tre lampioni, se qualcuno di tua conoscenza è dell’umore giusto.',
      ],
      thanks: [
        'Tutti e tre! Guarda lì. La gente sta in strada solo per stare in strada.',
        'Questo è in vetrina da anni. È troppo bello per venderlo. Dallo a qualcuno di difficile.',
        '(Hai ottenuto un giuramento bordato d’oro.)',
      ],
      later: ['Oggi è entrato un cliente. Non ha comprato niente. Voleva solo dire buonasera.'],
    },

    josper: {
      hello: [
        'Entra, presto. Stai facendo entrare il buio.',
        'Quill. Josper Quill. Siediti accanto alla stufa.',
        'Tu sei il nuovo eroe. Il mantello ti è rimasto nella porta. Fanno sempre così.',
        'Il tetto della Gilda perde ancora? Perdeva sempre sulle ballate.',
        'E il gatto? Dorme ancora nel secondo cassetto?',
      ],
      drawer: 'Non gli hai mai parlato di un cassetto.',
      itDoes: { label: 'Sì, ancora', detail: 'Sembra aver bisogno di un sì', lines: ['(Annuisce per un po’ alla sua tazza.)', 'Bene. È quello caldo.'] },
      howDoYouKnow: {
        label: 'E tu come lo sai?',
        detail: 'Vi conoscete da un minuto',
        lines: ['(Ti versa altro tè. La tua tazza era piena.)', 'Oh, be’. Ogni gilda ha un gatto. Ogni gatto ha un cassetto.'],
      },
      goodbye: [
        'Immagino che non sia voluto entrare. No. Non entrerei nemmeno io.',
        'Tu cerchi il giovane Rook, giù in piazza. Ne ha già rimesse al lavoro nove. Tutte con la firma.',
        'Se resti senza carta, prendi la mia. Un giuramento vuole carta buona. E torna quando hai freddo.',
      ],
      later: ['Ancora freddo? Siediti. Alla stufa piace la compagnia.', '(Guarda oltre te, verso la finestra. Non c’è nessuno. C’è una coda.)'],
      order: ['Così l’ha dato a te da portare. E l’ha pure timbrato.', 'In quella scatola ci sono due timbri. Quello è il timbro IMPRESA.', '(Non ti dice cosa c’è scritto sull’altro.)'],
    },

    tobin: {
      hello: [
        'Ah, il nuovo eroe. Tobin Rook, Cavaliere Archivista di seconda classe. Puoi deporre le armi. È risolto.',
        'Nove creature, nove contratti. Hanno firmato. Guarda. Impronta di zampa, in basso a destra.',
        '(Noti che il contratto è sottosopra.)',
        'Quel Thatchling è al livello undici ed è ancora piccolo. Di solito crescono. Ho compilato un modulo.',
      ],
      again: ['Di nuovo qui. Ho tenuto il modulo aperto.'],
      demonstration: 'Un duello, dunque? È solo una formalità. Fanno esattamente quello che gli si dice.',
      show: { label: 'Fammi vedere', detail: 'Quattro delle sue, una dopo l’altra', lines: ['Thatchling, Weirling, Wickit, Sootkit. In quest’ordine. È nel contratto.'] },
      notNow: { label: 'Non ora', detail: 'Prima un po’ di riposo', lines: ['L’ufficio chiude alle cinque. Io no.'] },
      beaten: [
        'Hanno fatto tutto quello che ho detto. Tutto!',
        '(Uno non è tornato in fila. Il Sootkit tira fuori il suo contratto e lo strappa con cura a metà.)',
        '(Ti guarda, e aspetta.)',
        'Può farlo? Non c’è un modulo per questo.',
      ],
      later: ['Ne ho girato uno dall’altra parte. Adesso ha più senso. È questo che mi preoccupa.'],
    },

    contracts: {
      thatchling: ['(Il Thatchling guarda dritto davanti a sé. Ha un numero appuntato addosso: 4.)'],
      weirling: ['(Il Weirling sta in una pozzanghera, e solo nella pozzanghera. Sarà nel contratto.)'],
      wickit: ['(Il Wickit potrebbe accendere tutti i lampioni della piazza. Nessuno gliel’ha detto.)'],
      sootkit: ['(Il Sootkit guarda Tobin prima di guardare te. Il suo numero è il 9.)'],
      waiting: ['(Il Sootkit ha in mano le due metà del suo contratto. Non se ne va. Ma non viene nemmeno.)'],
      itIsWaiting: 'Ti guarda, e aspetta.',
      wait: { label: 'Non dire niente', detail: 'Prima pensaci', lines: ['(Aspetti. Aspetta. È più bravo di te.)'] },
      welcome: {
        label: 'Ecco un nuovo collega!',
        detail: 'È ovvio che cosa vuole',
        lines: [
          '(Abbassa le orecchie. L’ha già sentito, con un’altra voce.)',
          '(Posa a terra le due metà, una accanto all’altra, e se ne va su per la collina.)',
        ],
      },
      free: {
        label: 'Ora puoi andare a casa',
        detail: 'Nessuno dovrebbe possederti',
        lines: ['(Guarda la strada. Guarda te, un po’ più a lungo.)', '(Poi fa quello che gli si dice. Ci è abituato.)'],
      },
      ask: {
        label: 'Tu che cosa vorresti?',
        detail: 'E poi stai in silenzio',
        lines: [
          '(Per un bel po’ nessuno dice niente. Si apre una persiana, per vedere cos’è questo silenzio.)',
          '(Il Sootkit ci pensa. Poi ti dà una metà del contratto, e tiene l’altra.)',
        ],
      },
    },

    registrar: {
      busy: ['L’ufficio è chiuso al pubblico. Il mio impiegato è in piazza. Ha una cartellina.', '(Lo dice alla collina, non a te.)'],
      goAndGetWarm: ['Hai le labbra blu, eroe. Quill ha una stufa. La casa con la luce. La legge può aspettare dieci minuti.'],
      order: [
        'Hai battuto Rook. Vorrà metterlo per iscritto.',
        'Allora ascolta. EDITTO: dalla prima neve, ogni creatura di Ferrow Valley torna al suo posto. Firmato, A. Ferrow.',
        '(Continua a guardare su per la collina, verso la diga.)',
        'Deve arrivare prima della neve. L’eroe sei tu. Quindi è un’impresa.',
        '(Ha un timbro apposta. Lo usa.)',
      ],
      holdsItOut: 'Ti porge l’editto.',
      take: { label: 'Prendilo', detail: 'C’è scritto IMPRESA', lines: ['Bene. Allora in questa valle qualcuno fa ancora il suo lavoro.'] },
      cantRead: {
        label: 'Non sanno leggerla',
        detail: 'Lei lo sa?',
        lines: ['(Per un momento guarda te, e non la collina.)', 'No. Immagino che nessuno gli abbia mai detto che cosa ci fosse scritto.'],
      },
      goodbye: ['(Metti l’editto nella borsa, accanto alla lettera che non è per la valle.)', 'Il cancello è aperto. Non metterci troppo.', '(Sembra quasi una domanda.)'],
      later: ['Stamattina il fiume era al secondo gradino.', '(Non sta parlando con te.)'],
    },

    goals: {
      lookAround: 'Primo giorno di leggenda. Dai un’occhiata in giro',
      findOdda: 'Trova Odda al mulino, vicino al fiume',
      recruit: 'Recluta un Weirling nel canneto, oltre il ponte',
      bringWeirling: 'Porta il Weirling da Odda, al mulino',
      bringBread: 'Porta il pane a Bram, al cancello nord',
      goNorth: 'Prendi la strada del nord',
      rumour: 'Voci: un uccello bianco con un’urna, nell’erba alta',
      findLight: 'Troppo buio. Trova qualcuno che faccia luce: un Wickit, nell’erba alta',
      bringLight: 'Troppo buio. Porta con te qualcuno che faccia luce (menu Squadra)',
      followRoad: 'Segui la strada fino a Tallow, e accendi i lampioni lungo la via',
      getWarm: 'Tallow è buia e fredda. Sotto una porta c’è luce',
      meetTobin: 'Incontra Tobin Rook in piazza',
      seeRegistrar: 'Vai dall’Intendente, su al cancello',
      uphill: 'Porta l’editto su per la collina',
      complete: 'Capitolo due completato. Il prato ti aspetta.',
    },

    lancelynxRefuses: [
      '(Lancelynx comincia a brillare. Per un attimo proietta l’ombra di qualcosa di molto più grande di un gatto.)',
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
        'Nel quale non compare alcun drago, l’Eroe consegna una pagnotta e una ruota torna a girare.',
        'La strada sale fuori dalla valle. Potresti ancora tornare a casa. Lancelynx ha già cominciato a salire.',
        'Per qualunque cosa abbiano votato, le creature aspettano che qualcuno chieda.',
      ],
      button: 'Continua a camminare',
    },
    chapterTwo: {
      title: 'Capitolo due: La strada spenta',
      lines: ['Nel quale l’Eroe sale verso la luce, e di luce non ce n’è.', 'Inizio autunno. Tallow è a due ore di salita, se riesci a vederti i piedi.', 'Non ti vedi i piedi.'],
      button: 'Avanti',
    },
    tallow: ['Tallow. Un’intera città costruita per fare luce, e tutte le finestre sono buie.', '(Tranne una, sulla destra.)'],
    chapterTwoEnd: {
      title: 'Fine del capitolo due',
      lines: [
        'Nel quale l’Eroe vince un duello, e nessuno si sente meglio.',
        'Sopra Tallow la strada diventa un prato, e il fango è pieno di impronte. Zampe, artigli, zoccoli. A centinaia.',
        'Vanno tutte verso l’alto. Nessuna torna indietro.',
        'Nella borsa hai due fogli. Uno loro non sanno leggerlo. L’altro non vuoi leggerlo tu.',
      ],
      button: 'Torna a Tallow',
    },
  },
};
