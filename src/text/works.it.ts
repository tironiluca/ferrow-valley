import { SPECIES } from '../data/creatures.ts';
import type { SpeciesId } from '../core/types.ts';
import type { Messages } from './en.ts';

/*
 * I lavori. Una supplica l'hai letta ad alta voce, e quella era la parte facile. Vale quello che c'è scritto in works.en.ts.
 * Il genere dell'Eroe non si sa, quindi niente participi che lo tradiscono. E nessuno dice "per favore": quello è già stato detto.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;

export const works: Messages['works'] = {
  bench: {
    undo: 'Un passo indietro',
    reset: 'Da capo',
    leave: 'Torno più tardi',
    left: ['(Resta tutto com’è finché non torni. Non se la prende nessuno.)'],
  },

  goals: {
    wheel: 'È giovedì: tieni fermo il fiume per il vecchio Weirling',
    gate: 'Costruisci qualcosa che di notte regga il cancello',
    verse: 'Aiuta Pim a trovare la strofa che manca',
    roof: 'Va’ a vedere la neve sul tetto di Tobin',
  },

  wheel: {
    offer: {
      prompt: 'È giovedì. Accanto alla ruota c’è qualcuno con una cassetta degli attrezzi.',
      go: {
        label: 'Tieni fermo il fiume',
        detail: 'Quando, lo dice lui',
        lines: (id) => [`(Chiedi chi ha voglia di bagnarsi. ${name(id)} guarda il fiume, poi la ruota, poi te. Poi ti passa davanti.)`],
      },
      no: { label: 'Oggi no', detail: 'Ce n’è uno ogni settimana', lines: ['Aspetta. Ad aspettare è bravo. È questo che mi preoccupa.'] },
    },
    weirling: ['(Il vecchio Weirling è seduto sulla cassetta degli attrezzi. Indica la ruota, poi le chiuse, poi te.)'],
    title: 'Giovedì',
    how: [
      'Ogni chiusa gira un po’ la ruota. La pala con la croce di gesso deve fermarsi alle nove, dov’è il martello, senza passare dal fiume, alle sei. Qualcuno può anche appoggiarsi alla ruota, ma una volta sola.',
      'Tre pale allentate. Ognuna deve fermarsi una volta alle nove. Finché è allentata, nessuna deve passare dal fiume, alle sei.',
      'Prima due pale allentate. Poi l’asse: tutte e due le frecce devono indicare le nove nello stesso momento. La pietra al centro gira più in fretta della ruota.',
    ],
    before: [
      ['(Il vecchio Weirling disegna una croce di gesso su una pala. Batte un colpo sulla ruota. Vuol dire: fermi.)'],
      ['(Cammina lungo la ruota, batte, e ascolta. Altre due croci.)', 'Di quelle due potevo dirglielo io. Sono anni che gli urlo contro.'],
      ['(Tira fuori una cosa piccola e rotonda, avvolta in un panno. È un cuscinetto. Deve averlo fatto lui, tanto tempo fa.)'],
    ],
    after: [
      ['(Due colpi. Appoggia l’orecchio al legno, poi ti guarda, e annuisce.)'],
      ['(Odda è uscita a reggere la lampada. Non sta urlando contro niente.)'],
      ['(Infila il cuscinetto. Un colpo. Poi fa un passo indietro e si pulisce le zampe, più a lungo del necessario.)'],
    ],
    gate: (n) => `Chiusa ${n}`,
    turns: (paddles, clockwise) => `${paddles} ${clockwise ? 'in senso orario ↻' : 'indietro ↺'}`,
    lean: (id) => `${name(id)} ci si appoggia`,
    loose: (hours) => (hours.length === 1 ? `Allentata: quella ${at(hours[0]!)}.` : `Allentate: ${hours.slice(0, -1).map(at).join(', ')} e ${at(hours.at(-1)!)}.`),
    noneLoose: 'Di allentato non c’è più niente.',
    axle: (wheel, stone) => `Freccia sulla ruota: ${at(wheel)}. Freccia sulla pietra: ${stone === 0 ? 'alle nove' : `ancora ${stone}, in senso orario`}.`,
    fits: 'Entra. Un colpo.',
    river: '(Un colpo, e in fretta. Una pala allentata passerebbe dal fiume, e dal fiume non uscirebbe più.)',
    breath: (id) => `(${name(id)} sta ancora riprendendo fiato.)`,
    done: 'Batti due colpi',
    end: [
      '(L’ultima chiusa la tira su lui. La ruota gira, e ascoltate tutti.)',
      '(Niente.)',
      'Credevo che un mulino facesse quel rumore lì.',
      '(Il vecchio Weirling le porge il martello, dalla parte del manico.)',
      'Quello è il mio martello.',
      '(Non lo prende.)',
      'Vuoi tenerlo?',
      '(Sì, vuole.)',
    ],
    later: ['Gli ho chiesto che cosa vuole in cambio. Vuole le domeniche. E allora adesso ha le domeniche.', 'Mi sveglio alle cinque, da quanto è silenzioso. Non mi lamento. Te lo racconto.'],
  },

  gate: {
    offer: {
      prompt: 'Vado in giro a dire che adesso resta aperto. E solo ora ho guardato chi lo tiene su.',
      go: {
        label: 'Costruisci un sostegno',
        detail: 'Per la notte, così può andare a casa',
        lines: (id) => ['(Chiedi al Portcupine se gli dispiace. Guarda il cancello, lassù. Poi scuote la testa, con molta cautela, perché non scivoli niente.)', `(${name(id)} è già in cerca di una corda.)`],
      },
      no: { label: 'Adesso no', detail: 'Sono già otto anni', lines: ['Allora facciamo a turno. Io resisto quattro minuti. Li ho contati.'] },
    },
    lifter: ['(Il Portcupine è uscito da dietro il muro. Una zampa è ancora sul cancello. Pare che non se ne accorga.)'],
    title: 'Un sostegno per la notte',
    how: [
      'Mezzo cancello tira da una parte della trave. Appendi dei pesi dall’altra. Più un peso è lontano, più tira: un 3 al gancio 4 tira 12.',
      'Adesso tutte e due le metà, ognuna coi suoi ganci, e un mucchio di pesi solo. Un peso può stare in un posto solo.',
      'Di nuovo, ma con la neve sopra. Le due metà pesano di più, e la corda sottile del gancio 4 non regge più di un 2.',
    ],
    before: [
      ['Hild ci presta i suoi pesi. Voleva sapere a che servono. Ho detto: per il cancello. Ha detto: era ora.', '(Metti una trave di traverso sul muro, vicino ai cardini. È solo una trave. Non si stanca.)'],
      ['(Il Portcupine toglie una zampa. La guarda come se fosse di qualcun altro.)', 'E questa è una metà. L’altra è quella col cardine grosso.'],
      ['Stanotte nevica. D’inverno i cancelli fanno così. Diventano più pesanti, e nessuno te lo dice.', '(Per sicurezza ci butta sopra un po’ di neve. Sa benissimo dove va a finire.)'],
    ],
    after: [
      ['(Scricchiola, e resta dov’è.)'],
      ['(Le due metà stanno sospese, e non le tocca nessuno. Bram ci passa sotto, torna indietro, e ci ripassa.)'],
      ['(Nevica. La trave non fa commenti.)'],
    ],
    half: (wing) => ['Metà sinistra', 'Metà destra'][wing]!,
    pulls: (half, gate, yours) => `${half}: il cancello tira ${gate}, tu tiri ${yours}${gate === yours ? '. In piano' : ''}.`,
    weight: (n) => `Peso da ${n}`,
    lies: 'A terra',
    hangs: (half, hook) => `${half}, ${hook}`,
    held: 'In mano',
    hook: (half, hook, weight) => `${half}, gancio ${hook}: ${weight ? `peso da ${weight}` : 'vuoto'}`,
    empty: '(A quel gancio non c’è appeso niente. Prima prendi un peso.)',
    thin: '(La corda fa un verso piccolo e acuto. Togli subito il peso.)',
    holds: 'Tiene.',
    done: 'Lascia andare',
    end: [
      '(Il Portcupine toglie una zampa. Poi l’altra. Resta lì, e non sa che cosa farne.)',
      'Adesso puoi andare a casa. Se ti va. Sta su da solo.',
      '(Va a casa. Fa il giro lungo, e guarda ogni cosa.)',
      'Otto anni. E dov’è, casa sua, non lo so nemmeno. Non gliel’ho mai chiesto.',
    ],
    look: ['Una trave, con due pesi da una parte. Dall’altra c’è appeso il cancello.', '(Nel palo è incisa un’impronta di zampa. Lì accanto Bram ha inciso BUONGIORNO, casomai volesse dire quello.)'],
    later: ['Non è più obbligato a venire. Gliel’ho detto. Stamattina alle sei era qui.', 'Ci siamo detti buongiorno. Poi ci siamo appoggiati al muro per un po’. È un buon muro.'],
  },

  verse: {
    offer: {
      prompt: 'Me l’ha scritta tutta, là fuori, nella neve. Solo che non capisco che cosa viene dopo che cosa.',
      go: {
        label: 'Leggi la neve',
        detail: 'Sta tutto nelle impronte',
        lines: (id) => [`(Chiedi al Thatchling se puoi. Si fa da parte, all’indietro, mettendo i piedi nelle sue impronte. ${name(id)} fa tutto il giro, per non rovinare niente.)`],
      },
      no: { label: 'Più tardi', detail: 'Con questo freddo si conserva', lines: ['Va bene. Intanto canticchiamo. Di prima strofa ne abbiamo tanta.'] },
    },
    singer: ['(Il Thatchling è sul bordo di un campo di impronte. Guarda le impronte, poi te, poi di nuovo le impronte.)'],
    title: 'La terza strofa',
    how: [
      'Qualcuno ha camminato la melodia: su dove sale, giù dove scende. Nella prima strofa ogni pista comincia all’altezza a cui finisce quella prima. Rimetti insieme la seconda allo stesso modo.',
      'La terza strofa, e la regola è sempre quella. Accanto a ogni pista c’è un disegno. Si parte da 3, e l’ultima deve finire a 4.',
    ],
    before: [
      ['(La prima strofa è ancora intera. Ci cammini accanto canticchiando, e la melodia sale proprio dove salgono le zampe.)', 'E quella è la seconda! Solo che sono andato a guardarla da vicino. Con gli stivali.'],
      ['(Il Thatchling ti ha tenuto d’occhio. Ora corre via, e cammina sei piste nuove, una dopo l’altra, un po’ dappertutto. Alla fine ha il fiatone.)', 'Questa non è mia. Io questa non l’ho mai scritta.'],
    ],
    after: [
      ['È lei! È il pezzo con la marea! Se la ricorda fino all’ultima nota.', '(Il Thatchling la canta, per controllare. È un po’ calante. Anche l’originale lo è.)'],
      ['(Una ruota. Una cassetta con una fessura. Una lampada, una collina, un tavolo con sotto tante gambe. E qualcuno di piccolo, con un elmo troppo grande.)', '(Dopo l’ultima pista la neve è stata spianata. Ce ne starebbe ancora una.)'],
    ],
    start: (height) => `Parti da ${height}.`,
    now: (height) => `L’ultima è finita a ${height}.`,
    track: (n) => `Pista ${n}`,
    walks: (from, to) => `${from} → ${to}`,
    drawn: { wheel: 'Una ruota', lamp: 'Una lampada', box: 'Una cassetta', hill: 'Una collina', table: 'Un tavolo', helmet: 'Un elmo' },
    used: (n) => `(La pista ${n} c’è già. Si cammina una volta sola.)`,
    jumps: (from, now) => `(Quella comincia da ${from}, e tu sei a ${now}. Così non canta nessuno. Pim ci prova.)`,
    stuck: 'Da qui non continua niente, e ci sono piste avanzate. Fai un passo indietro.',
    whole: 'Continua fino in fondo.',
    example: 'Prima strofa',
    done: 'Canticchiala',
    end: [
      '(Cerchi l’ultima pista. Il Thatchling scuote la testa, e disegna un riquadro intorno allo spazio vuoto. Agli angoli ci tiene molto.)',
      'Ha lasciato fuori la fine. Perché ha lasciato fuori la fine?',
      '(Il Thatchling guarda te. Poi ti guarda anche Pim.)',
      'Ah. Non c’è ancora stata.',
    ],
    hums: ['(Il Thatchling ha smesso di canticchiare. Guarda l’Oxbough, e muove le labbra. Sta contando le sillabe.)'],
    later: ['Dentro c’è una ruota, c’è una lampada, e qualcuno con una pentola in testa. E poi c’è un riquadro.', 'Io la fine la scrivo sempre per prima. Ecco perché le mie non ci stanno mai.'],
  },

  roof: {
    offer: {
      prompt: 'C’è neve sul tetto. Ce n’è parecchia, di neve, sul tetto. Che cosa gli dico?',
      go: {
        label: 'Niente',
        detail: 'Tu ti siedi, e io vado su',
        lines: (id) => ['Niente?', '(Si siede sulla sedia, e ci si aggrappa con tutte e due le mani.)', 'Per quanto tempo?', `(Chiedi chi viene. Due di loro sono sulla scala prima che tu abbia finito. ${name(id)} la tiene ferma.)`],
      },
      no: { label: 'Oggi no', detail: 'È solo neve', lines: ['Bene. Allora continuo a pensarci.', '(Ha in mano una lista. Ci sono sopra undici ordini. Non ne ha detto nemmeno uno.)'] },
    },
    title: 'Nessuno dice via',
    how: [
      'Scegli dove spali tu. Poi vedi dove andrebbero gli altri. Il Gableback va dove c’è più neve, e ne toglie 2. Il Weirling va dove ce n’è di meno, e ne toglie 1. Come te.',
      'Altri due, e tutti e due ne tolgono 1. Il Thatchling va nel primo punto dove non c’è nessuno. Il Potmole va dove sei tu. In ogni punto c’è posto per due, e conti anche tu.',
      'È salito anche il Doughmouse. Va dove c’è qualcuno da solo, e ne toglie 1. Il resto è come prima. Solo che ce n’è di più.',
    ],
    before: [
      ['(Il Gableback e il Weirling sono già lassù. Guardano te, poi si guardano fra loro. Nessuno dice niente.)'],
      ['(Ne salgono altri due, dalla scala. Non li ha chiamati nessuno.)'],
      ['(Adesso nevica più forte. Il Doughmouse sale per ultimo. Si è portato una pala piccolissima.)'],
    ],
    after: [
      ['(Di sotto, qualcuno conta fino a dieci. E poi di nuovo fino a dieci.)'],
      ['Io non ho detto niente!', '(Lo grida su per la scala. Sembra sorpreso.)'],
      ['(Il tetto è sgombro, e fuma un po’. Restate tutti lassù per un momento. Da qui si vede l’intera Tallow.)'],
    ],
    part: (n, snow, there) => `Punto ${n}: neve ${snow}. ${there}`,
    you: 'Tu',
    who: (names) => names.join(', '),
    nobody: 'Nessuno',
    waits: (id) => `${name(id)} aspetta`,
    round: (now, all) => `Turno ${now} di ${all}.`,
    falls: (part) => `Dopo ne cade ancora 1 sul punto ${part}.`,
    stops: 'Dopo è buio.',
    holds: (most) => `Nessun punto regge più di ${most}.`,
    shovel: 'Spala',
    shovelDetail: 'E guarda che cosa fanno gli altri',
    clear: 'Tutto sgombro.',
    cracks: (part) => `(Il punto ${part} scricchiola. È troppo. Scendono tutti dal tetto, e nessuno se la prende. Fai un passo indietro, o ricomincia.)`,
    dark: '(È buio, e lassù c’è ancora neve. Qualcuno ha fatto il tè. Fai un passo indietro, o ricomincia.)',
    over: '(Al buio non spala nessuno.)',
    done: 'Scendi',
    end: [
      '(Tobin è ancora seduto sulla sedia. È piuttosto pallido.)',
      'Non ho detto niente. Per tutto il tempo.',
      'Si guardano. Lo sapevi? Si guardano, e poi vanno e basta.',
      'Vorrei chiedergli come fanno. Non so da che parte si comincia.',
      '(Il Gableback gli posa accanto qualcosa. È una sedia. È un po’ storta, ed è nuova.)',
    ],
    later: ['Adesso le sedie sono sei. Quante, non gliel’ha detto nessuno. Le hanno contate.', 'La lista ce l’ho ancora. Sul retro ci disegno.'],
  },

  path: {
    sign: ['UNA LASTRA PER TE. UNA PER ME. UNA PER SEDERSI. POI DI NUOVO TU.', '(Sotto, tre figure: una mano, uno zoccolo e una tazza. Una freccia torna dalla tazza alla mano.)'],
    signDone: ['UNA LASTRA PER TE. UNA PER ME. UNA PER SEDERSI. POI DI NUOVO TU.', '(Le lastre non si muovono più. Volevano solo che qualcuno lo facesse per bene, una volta.)'],
    signs: { hand: 'una mano', hoof: 'uno zoccolo', cup: 'una tazza' },
    fell: ['(La lastra si inclina. Lo fa con molta educazione, e aspetta che tu ci abbia messo tutti e due i piedi.)', '(Il fiume ti posa dove hai cominciato. Un bagno, e nient’altro.)'],
    start: (sign) => `(Hai cominciato con ${sign}. Con quella lì comincia qualcun altro.)`,
    again: (last, next) => `(Prima ${last}, e poi ${next}. Non fa così.)`,
    stone: [
      '(Una pietra con sopra un sei. Davanti c’è un asse di legno, grosso come un braccio, e sull’asse non c’è niente.)',
      '(Sotto l’asse, all’asciutto, c’è mezzo foglio. Qualcuno ci ha messo sopra un sasso, e più tardi è tornato a raddrizzarlo.)',
      '(È pieno di linee, e finiscono tutte allo strappo. In mezzo c’è un grande segno rotondo. Ci stava appoggiato qualcosa.)',
    ],
    stoneLater: ['(Una pietra con sopra un sei, e un asse con sopra niente. Il sentiero finisce qui. Una volta, qui era la metà.)'],
    looseWheel: ['(Guardi dietro il mozzo. Il segno rotondo c’è anche da questa parte, e in mezzo c’è l’altra metà del foglio.)'],
    goAndLook: ['(Il Tollwether si indica gli occhi. Poi indica il fondo del prato, dove comincia il vecchio sentiero.)', '(Lancelynx legge ad alta voce: prima vai a vedere.)', '(Aggiunge che non è un ordine. Quassù non se ne danno.)'],
    looking: ['(Il Tollwether guarda oltre le tue spalle, verso il vecchio sentiero. Ad aspettare è bravo. Il prato serve a quello.)'],
    waits: 'Ti guarda, per vedere se ci vai.',
    go: { label: 'Vado a vedere', detail: 'È solo un sentiero' },
    half: ['(Gli mostri il tuo mezzo foglio. Lo gira, e guarda lo strappo più a lungo di tutto il resto.)', '(Te lo ridà. Lancelynx dice che dice: questa è metà.)'],
    showIt: [
      '(Gli porgi la pagina. Non la prende. La legge lì dov’è, fino in fondo.)',
      '(Poi posa il suo zoccolo accanto a quello sul foglio. È parecchio più piccolo.)',
      '(Piega la pagina e se la infila nella lana, al caldo. Gli chiedi di che cosa è una pagina.)',
      '(Lancelynx dice che non l’ha detto.)',
    ],
    goals: {
      look: 'Vai a vedere che cosa c’è in fondo al vecchio sentiero, a ovest dell’Alto Prato',
      half: 'Mezzo foglio, con un segno rotondo. Che cosa ci stava appoggiato?',
      show: 'Mostra la pagina al vecchio montone',
    },
  },

  page: {
    title: 'Dodici pezzi',
    how: ['Ogni pezzo è al suo posto, ma quasi tutti sono girati male. Premine uno per girarlo. Le linee devono continuare da un pezzo all’altro, e dal bordo non esce niente.'],
    before: [['(Metti le due metà una accanto all’altra. Ci è passato un topo. Ha fatto con calma, e con molto ordine.)']],
    after: [
      [
        '(PAGINA UNO DI UNDICI. PER RIPARARE LA. E poi c’è un buco, con intorno segni di denti molto piccoli.)',
        '(PRIMA DITELO A TUTTI. POI UNA PAGINA A CIASCUNO DEI DIECI. POI TORNATE SU, E METTETELE INSIEME.)',
        '(Sotto, nell’inchiostro, ci sono due impronte, una accanto all’altra. Una è di una mano. L’altra è di uno zoccolo, e sulla pagina ci sta appena.)',
      ],
    ],
    piece: (n, [top, right, bottom, left]) => `Pezzo ${n}: linee in alto ${top}, a destra ${right}, in basso ${bottom}, a sinistra ${left}`,
    breaks: (n) => (n === 1 ? 'C’è un punto in cui le linee non continuano.' : `Ci sono ${n} punti in cui le linee non continuano.`),
    whole: 'Le linee continuano tutte.',
    done: 'Leggi',
    end: ['(La pieghi. Qualcuno dovrebbe vederla. Qualcuno con una lavagna.)'],
  },

  pages: {
    tollwether: ['(Il Tollwether fa la guardia a undici fogli di carta, perché il vento non se ne porti via nemmeno uno.)'],
    waits: ['(L’Oxbough guarda oltre la propria spalla. Anche gli altri. Il Tollwether sta tirando fuori qualcosa dalla lana.)'],
    unfold: [
      '(Il Tollwether apre la pagina uno, e la posa sulla neve. Batte con lo zoccolo sull’ultima riga. METTETELE INSIEME.)',
      '(I dieci delle scale si guardano. Poi cominciano a frugarsi nelle tasche.)',
      '(Undici pagine, una accanto all’altra. L’ultima volta che sono state così, l’inchiostro era ancora fresco.)',
      '(Non sono dieci fatiche. Non lo sono mai state. È un muro solo.)',
    ],
    goals: {
      pages: 'Il Tollwether ha tirato fuori qualcosa dalla lana',
      spillways: 'Pagina due: prima bisogna mandare l’acqua da un’altra parte',
      crack: 'Pagina sette: chiudi la crepa prima che faccia buio',
    },
  },

  spillways: {
    offer: {
      prompt: 'Pagina due. Prima che qualcuno possa stare laggiù, l’acqua deve andare da un’altra parte.',
      go: { label: 'Gira le tavole', detail: 'Pagina due di undici' },
      no: { label: 'Non ancora', detail: 'Ancora un respiro' },
    },
    title: 'Pagina due: l’acqua',
    how: [
      'L’acqua entra dall’alto. A ogni palo c’è una tavola che la manda a sinistra o a destra: premila per girarla. I posti dove starà la gente devono restare asciutti. Nessun canale porta più di quanto c’è scritto.',
      'Di nuovo, dove il muro è più largo. Uno dei posti laggiù è quello dell’Oxbough. All’asciutto non c’è mai stato, quindi non si lamenterà. La gente deve stare all’asciutto. Gli zoccoli, volendo, anche.',
    ],
    before: [
      ['«Una notte, se vengono tutti.» L’ha scritto lui. È qui, in cima.', '(Adela Ferrow tiene la pagina due per i bordi, come se scottasse.)', 'E poi non l’ha chiesto a nessuno.'],
      ['(Vi spostate dove il muro è più largo. C’è qualcuno in mezzo. È in mezzo da cent’anni.)', 'Quell’acqua l’ho misurata tutte le mattine. Chi ci stava dentro, non l’ho scritto mai.'],
    ],
    after: [
      ['(Le tavole gemono, e girano. Per la prima volta in cent’anni, davanti al muro c’è terra.)'],
      ['(La gente scende, uno dopo l’altro, e posa le lanterne sulle pietre.)'],
    ],
    dry: ['(L’Oxbough guarda in basso. Alza uno zoccolo, il sinistro di dietro, e lo riposa sulla terra asciutta. Lo lascia lì.)'],
    wet: ['(L’Oxbough è ancora nell’acqua. Non ne fa parola.)'],
    post: (n, right) => `Tavola ${n}: manda l’acqua a ${right ? 'destra' : 'sinistra'}`,
    below: 'In basso, da sinistra a destra:',
    channel: (water, most) => `canale ${water} su ${most}${water > most ? ', troppa' : ''}`,
    crew: (water) => (water === 0 ? 'gente, all’asciutto' : `gente, ${water} di troppo`),
    hooves: (water) => (water === 0 ? 'zoccoli, all’asciutto' : 'zoccoli, ancora a mollo'),
    done: 'Lascia così',
    end: ['(Senza l’acqua c’è più silenzio. Adesso si sente il muro. Sembra qualcuno che respira.)'],
  },

  crack: {
    offer: {
      prompt: 'La pagina sette è il disegno di un ramo. Ho sempre pensato che fosse un ramo.',
      go: { label: 'Chiudi la crepa', detail: 'Pagina sette di undici' },
      no: { label: 'Non ancora', detail: 'Ancora un respiro' },
    },
    title: 'Pagina sette: la crepa',
    how: [
      'Le pietre cadute dalla collina ci entrano, se le giri. Premi una pietra per prenderla, e premila di nuovo per girarla. L’angolo con il punto va dove premi nella crepa.',
      'Questa è più profonda. In alto c’è un vuoto già occupato: quello lascialo stare.',
    ],
    before: [
      ['(Qualcuno tiene la pagina accanto al muro. Non è un ramo.)'],
      ['(Questa va da parte a parte. Adela Ferrow ci infila la mano, per vedere quanto è profonda. La tira fuori senza il guanto.)', 'Lascialo lì. È la prima cosa che ci abbia mai messo io.'],
    ],
    after: [
      ['(Il Gableback bussa sull’ultima pietra, e ascolta. Poi passa alla crepa dopo. Non dice niente, e nessuno deve chiedere che cosa vuol dire.)'],
      ['(L’ultima pietra entra. Per il tempo di un respiro, sulla collina c’è silenzio.)'],
    ],
    stone: (n) => `Pietra ${n}`,
    pile: 'Sul mucchio',
    held: 'Premi ancora per girarla',
    laid: 'Nel muro',
    gap: (row, column, stone) => `Riga ${row}, colonna ${column}: ${stone ? `pietra ${stone}` : 'un vuoto'}`,
    empty: '(Hai le mani vuote. Prima prendi una pietra.)',
    wont: '(Lì non entra. Girala, o prova un altro vuoto.)',
    inTheWall: (n) => `(La pietra ${n} è già nel muro. Premila lì per toglierla.)`,
    left: (n) => (n === 0 ? 'Nessun vuoto.' : n === 1 ? 'Resta 1 vuoto.' : `Restano ${n} vuoti.`),
    glove: 'Uno è occupato. C’è dentro un guanto.',
    done: 'Fai un passo indietro',
    end: ['(Non è riparato. Però adesso si può riparare.)', 'Le altre pagine dicono solo che cosa fare con le mani. Ci vorrà tutta la notte.', '(Il sole è molto basso. Qualcuno ha cominciato ad accendere le lanterne.)'],
  },
};

function at(hour: number): string {
  return hour === 1 ? 'all’una' : `alle ${hour}`;
}
