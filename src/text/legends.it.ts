import type { SpeciesId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Messages } from './en.ts';

/*
 * Le leggende. Arrivano a storia finita, quindi la voce epica può tornare a farsi sentire, e la battuta torna a cadere sull'Eroe.
 * "Leggenda" va bene per tutte e sei: "leggendario" vorrebbe sapere se è un lui o una lei.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;

export const legends: Messages['legends'] = {
  tag: 'Leggenda',
  titles: {
    ballotross: 'Colei che ha contato i voti',
    fafnirvana: 'Il drago che ha lasciato andare',
    itzamnesia: 'Tutto scritto, tranne il perché',
    krakendelabra: 'La luce là in fondo',
    cerberest: 'Il cane con un giorno libero',
    ragnarook: 'La fine del mondo',
  },
  total: (mine, others) => `${mine} in totale. Senza corona, nessuno supera ${others}.`,
  counting: (percent, by) => `Sta ancora contando: finora il ${percent}% dei voti. Al livello ${by} ci sono tutti.`,
  goal: (id) => `${name(id)} ti aspetta. Senza fretta`,

  listen: { prompt: 'Non è d’intralcio a nessuno. Vuole sapere una cosa.', label: 'Guarda da vicino', detail: 'Puoi sempre dire che passavi di qui', lines: [] },
  hint: '(Sullo scaffale della Gilda c’è un libro su quasi tutti. Il possente Eroe non si è mai visto nei paraggi.)',

  shelf: { prompt: 'Lì accanto c’è un libro bello grosso: «Chi mi aspetta, e perché?»', close: { label: 'Chiudi il libro', detail: 'Un Eroe non legge', lines: [] } },

  prompt: 'Ti ha visto. Aspetta di vedere che cosa fai.',
  yes: { label: 'Fatti avanti', detail: (level) => `Livello ${level}, e vale per parecchi`, lines: [] },
  no: { label: 'Non oggi', detail: 'Ha aspettato ben più di così', lines: ['(Fai un passo indietro, eroicamente.)'] },

  awe: (more) => `(Una leggenda, dalla tua parte. Quaggiù nessuno si trattiene più: l’altra squadra è migliore del ${more}% in tutto.)`,

  beasts: {
    fafnirvana: {
      heard: [
        '(Alla fine un drago c’è. È sull’Alto Prato, lassù tra le due case, e brilla.)',
        '(Nella ballata lo hai già sconfitto. La ballata è stata finita stamattina.)',
      ],
      hello: [
        '(Un drago d’oro siede su un fior di loto. Ha fatto la guardia a un tesoro per mille anni, e poi lo ha regalato. Gli è rimasta una moneta.)',
        '(Guarda la tua borsa. Poi guarda te, con grande compassione.)',
      ],
      page: ['(«Draghi: istruzioni per l’uso.» Qualcuno ha cancellato tutto, tranne la prima pagina.)', '(Rimane questo: «Non vuole quello che hai. Vuole vedere se sai posarlo.»)'],
      questions: [
        {
          prompt: '(Mette l’ultima moneta per terra, tra voi due.) Quanto vale?',
          right: { label: 'Quello che daresti per averla', lines: ['(Apre un occhio. Non tanto.)'] },
          wrong: [{ label: 'Due chiodi e mezzo', lines: ['(Guarda la moneta con compassione. Una volta la vedeva così anche lui.)'] }, { label: 'Una fortuna, nelle mani giuste', lines: ['(Ti guarda le mani per un bel po’.)'] }],
        },
        {
          prompt: '(Soffia fuori una nuvoletta. Dentro c’è una montagna d’oro, con qualcuno seduto in cima. Sei tu.) Come si sta, lassù?',
          right: { label: 'C’è silenzio', lines: ['(Annuisce. Mille anni così. La vista era magnifica, e non c’era nessuno a cui farla vedere.)'] },
          wrong: [{ label: 'Comodi', lines: ['(Lo pensava anche lui. Ha ancora sulla pancia lo stampo di una corona.)'] }, { label: 'Finalmente un po’ di rispetto', lines: ['(Nella nuvola, saluti con la mano. Non risponde nessuno. È una nuvola molto piccola.)'] }],
        },
        {
          prompt: '(Apre un artiglio e te lo porge. È vuoto.) Che cosa c’è dentro?',
          right: { label: 'Posto', lines: ['(Lo richiude, con molta attenzione, per non perderlo.)'] },
          wrong: [{ label: 'Niente', lines: ['(L’hanno detto anche i nani. È stato un lungo pomeriggio.)'] }, { label: 'È nell’altra manica', lines: ['(Gira anche l’altro artiglio. Non c’è niente nemmeno lì. Sembra andarne fiero.)'] }],
        },
        {
          prompt: '(Ha regalato un tesoro intero, un pezzo a chiunque incontrasse.) Quanti sono tornati a ringraziare?',
          right: { label: 'Li stavi contando?', lines: ['(Cerca il numero. Non ce l’ha più. A quanto pare ha regalato anche quello.)'] },
          wrong: [{ label: 'Nessuno. La gente è fatta così', lines: ['(Annuisce. Poi si accorge che sta annuendo da un bel po’, e smette.)'] }, { label: 'Tutti quanti, senz’altro', lines: ['(Ti guarda come se tu venissi da un posto molto bello.)'] }],
        },
        {
          prompt: '(Guarda la tua borsa. Non dice niente. Gli riesce benissimo.)',
          right: { label: 'Posa la borsa', detail: 'Con tutto quello che c’è dentro', lines: ['(La posi per terra. È più difficile delle Fatiche.)', '(Il drago te la spinge indietro con un artiglio. I tuoi chiodi non li ha mai voluti. Voleva vedere se ne eri capace.)'] },
          wrong: [{ label: 'Tienila stretta', detail: 'Non si sa mai', lines: ['(Tieni stretta la borsa. La borsa tiene stretto te.)'] }, { label: 'Offrigliene metà', detail: 'La metà più piccola', lines: ['(Guarda la metà che ti stai tenendo.)'] }],
        },
      ],
      wrong: ['(Richiude gli occhi. Non c’è fretta. È proprio questo il punto.)'],
      solved: ['(Respira. Mille anni fa, quello sarebbe stato un villaggio.)', '(Puoi provarci. Non gli importa come va a finire. È per questo che batterlo è così difficile.)'],
      arrives: ['Il loto resta dov’è. Tutto il resto fa un passo indietro.', 'Fafnirvana apre gli occhi. Non è in collera. In qualche modo è peggio.'],
      joined: ['(Guarda a lungo l’ultima moneta. Poi te la mette in mano.)', '(Adesso sembra più leggero. Tu no. La moneta pesa quanto te.)'],
      stays: ['(Fafnirvana si risiede sul loto. Ha già perso altre volte. Ha lasciato andare anche quelle.)'],
    },
    itzamnesia: {
      heard: [
        '(Poco più in là, il sole ha girato l’angolo della piramide. Un serpente fatto d’ombra sta scendendo le scale, tutti e novantuno i gradini.)',
        '(Dove la testa tocca terra c’è una porta. D’inverno non c’era. Qualcuno ha messo fuori uno zerbino.)',
      ],
      hello: [
        '(Un’iguana lunga quanto il tetto siede in mezzo alle proprie pagine. Ha inventato la scrittura, e poi si è scritta tutto: la pioggia, il mais, i giorni, e chi deve un tacchino a chi.)',
        '(Alza gli occhi dall’ultima pagina. Si è dimenticata a che cosa serviva.)',
      ],
      page: ['(«Contare per principianti.» È di pietra, e regge lo scaffale.)', '(All’ultima pagina: «Tutto il resto è scritto sui muri.» Non dice su quali.)'],
      questions: [
        {
          prompt: '(Disegna sei signori su sei panche, e ti guarda.) Quanti erano in casa?',
          right: { label: 'Uno', lines: ['(Mette un punto solo. Ha l’aria di conoscerlo da qualche parte.)'] },
          wrong: [{ label: 'Tutti e sei, gentilissimi', lines: ['(Fai un piccolo inchino, a memoria.)'] }, { label: 'Nessuno', lines: ['(Disegna una conchiglia, e accanto un gufo dall’aria offesa.)'] }],
        },
        {
          prompt: '(Disegna tre barre, con sopra quattro punti. Poi lascia uno spazio.) Che cosa viene dopo?',
          right: { label: 'Un punto, e sotto una conchiglia', lines: ['(Li disegna uno sopra l’altra. Alla conchiglia vuole molto bene. Si vede.)'] },
          wrong: [{ label: 'Un altro punto', lines: ['(Disegna un quinto punto. Non ci sta. Non ci è mai stato.)'] }, { label: 'Quattro barre', lines: ['(Disegna una quarta barra, e deve sdraiarsi un momento.)'] }],
        },
        {
          prompt: '(Disegna una stanza, e poi la dipinge tutta di nero. Adesso non trova più la penna.) Che cosa c’era lì dentro?',
          right: { label: 'Due fiumi. Si sentivano', lines: ['(Piega la testa e ascolta la pagina. Poi disegna due righe ondulate.)'] },
          wrong: [{ label: 'Boh. Era buio', lines: ['(Scrive: boh. Ne ha uno scaffale pieno.)'] }, { label: 'Niente', lines: ['(Ti guarda gli stivali. Sono ancora bagnati.)'] }],
        },
        {
          prompt: '(Disegna un giaguaro sdraiato su un gradino, e davanti un eroe. In mezzo lascia lo spazio per una parola.) Che cosa voleva il giaguaro?',
          right: { label: 'La cena', lines: ['(Disegna un cucchiaio. Tutti i libri dicono che voleva un eroe. Tutti i libri li hanno scritti gli eroi.)'] },
          wrong: [{ label: 'Me', lines: ['(Ti misura con la penna. Basteresti a malapena come antipasto.)'] }, { label: 'Fare la guardia al tesoro', lines: ['(Disegna un tesoro. Il giaguaro continua a guardare la borsa dell’eroe.)'] }],
        },
        {
          prompt: '(Disegna una piramide con quattro scale, novantuno gradini l’una, e il tetto su cui state seduti.) Quanto fa in tutto?',
          right: { label: 'Trecentosessantacinque', lines: ['(Lo scrive. La penna si ferma.)'] },
          wrong: [{ label: 'Trecentosessantaquattro', lines: ['(Guarda il tetto. Guarda te. A quanto pare state seduti sul niente.)'] }, { label: 'Io ho preso le scale interne', lines: ['(Annuisce a lungo. Avrebbe fatto lo stesso.)'] }],
        },
      ],
      wrong: ['(Scrive quello che hai detto, con molta cura, e lo guarda. Poi volta pagina, e ha già dimenticato di averti chiesto qualcosa.)'],
      solved: [
        '(Torna alla prima pagina. Poi guarda la foresta, dove tutto ha cominciato a crescere.)',
        '(È un anno. Ecco a che cosa serviva tutto quanto: perché qualcuno sapesse sempre quando torna la primavera. Aspettava soltanto che qualcuno glielo chiedesse.)',
      ],
      arrives: ['Tutte le pagine si alzano insieme. Parlano tutte di oggi, dalla prima all’ultima.', 'Itzamnesia si ricorda di te. Non vi siete mai visti. Ecco quanto è brava.'],
      joined: ['(Scrive il tuo nome sull’ultima pagina, per non dimenticarti. Poi si scrive dove ha messo la pagina.)', '(Viene con te. Va a controllare due volte, ed è vero tutte e due.)'],
      stays: ['(Itzamnesia prende nota di com’è andata. Poi si siede al sole, finché non se ne dimentica.)'],
    },
    krakendelabra: {
      heard: [
        '(Poco più in là ci sono delle luci nella laguna. Sono sette, accanto all’isola, e stanno molto in basso.)',
        '(Qualcuno ha lasciato un invito sulla riva. È per l’Eroe. Dice «più uno», con un punto interrogativo.)',
      ],
      hello: [
        '(L’acqua si fa blu dal basso. Prima arrivano le candele, una dopo l’altra. Poi arriva tutto quello che le regge.)',
        '(Un tentacolo ti scosta la sedia. Nessuno accettava un invito da novecento anni, e tu hai i piedi nella zuppa.)',
      ],
      page: ['(«Le buone maniere degli abissi.» È ancora un po’ umido.)', '(«Loda la zuppa. Accetta quello che ti passano. Aspetta chi ti ospita, e chiedigli di lui, e non parlare solo di te.»)', '(«E porta una candela: ne manca sempre una, e nessuno ne parla mai.»)'],
      questions: [
        {
          prompt: '(Ti riempie il piatto. È zuppa. Nel resto della zuppa ci stai in piedi.) Com’è?',
          right: { label: 'Squisita, grazie', lines: ['(Sette fiammelle si alzano un pochino.)'] },
          wrong: [{ label: 'Bagnata', lines: ['(Prende nota. È l’unica lamentela in novecento anni. Del resto non c’erano mai stati ospiti.)'] }, { label: 'C’è dentro un tentacolo', lines: ['(Lo tira fuori. Era proprio quello che stava cercando.)'] }],
        },
        {
          prompt: '(Un tentacolo ti passa il sale. Avete tutti e due i piedi nel mare.)',
          right: { label: 'Prendilo, e ringrazia', lines: ['(Ne prendi un pizzico piccolissimo. Nessuno ha mai salato il mare con tanta dignità.)'] },
          wrong: [{ label: '«Mi sembra che basti così»', lines: ['(Assaggia la laguna. Arrossisce, fino alle candele.)'] }, { label: 'Versalo tutto', lines: ['(Lo versi tutto. Un pesce ti guarda da sotto in su.)'] }],
        },
        {
          prompt: '(Accanto al piatto ci sono undici forchette. L’ultima è dall’altra parte dell’isola.) Da quale cominci?',
          right: { label: 'Dopo di lei', lines: ['(Prende la quarta da sinistra. Tu anche. Non ha mai avuto una serata così bella.)'] },
          wrong: [{ label: 'Dalla più esterna', lines: ['(Esatto. Torni con la forchetta verso sera. La zuppa è fredda.)'] }, { label: 'Faccio con le mani', lines: ['(Ti guarda le dieci dita, poi si guarda i tentacoli, uno per uno. Non saprebbe da dove cominciare.)'] }],
        },
        {
          prompt: '(Poi nessuno dice niente. È quel momento che c’è a ogni cena. Un tentacolo sposta un po’ i piatti.)',
          right: { label: 'Chiedigli com’è andata la giornata', lines: ['(Ci deve pensare. Non l’aveva mai voluto sapere nessuno. Tranquilla, nel complesso. Martedì è passata una nave, ma non si è fermata.)'] },
          wrong: [{ label: 'Raccontagli le tue imprese', detail: 'Ci sono anche i versi', lines: ['(Arrivi alla seconda strofa. A quel punto sette fiammelle si sono fatte piccole piccole.)'] }, { label: 'Di’ che si è fatto tardi', lines: ['(Guarda in su attraverso l’acqua. Il sole è proprio a picco.)'] }],
        },
        {
          prompt: '(Un tentacolo regge un candeliere vuoto, e cerca di farlo dietro la schiena.)',
          right: { label: 'Mettici una candela', detail: 'Una Candela di Estia', lines: ['(È accesa. Il tentacolo non sa più dove guardare.)'] },
          empty: { label: 'Mettici una candela', detail: 'Non ne hai', lines: ['(Ti frughi in tutte le tasche, per educazione. Dice che non fa niente. Non è vero.)'] },
          wrong: [{ label: 'Non dire niente', detail: 'È buona educazione', lines: ['(Tu non dici niente. Nemmeno lui. Il candeliere lo dice per tutti e due.)'] }, { label: 'Di’ che così è più intimo', detail: 'Il pensiero è gentile', lines: ['(Ti ringrazia. Se lo ripete da novecento anni.)'] }],
        },
      ],
      wrong: ['(Sparecchia, e apparecchia di nuovo dall’inizio. Ha avuto novecento anni per fare pratica.)'],
      solved: ['(Otto candele. Non aveva mai visto la tavola tutta intera.)', '(Poi cerca il secondo, e guarda te. Ve ne accorgete nello stesso momento.)'],
      arrives: ['La laguna si alza. No. Era qualcuno che si alzava in piedi.', 'Krakendelabra accende l’ultima candela. Si può cominciare.'],
      joined: ['(Spegne le candele, una per una. L’ultima la dà a te, per la strada del ritorno.)', '(Poi viene con te lo stesso. Nessuno era mai rimasto fino al dolce.)'],
      stays: ['(Krakendelabra torna giù nella laguna, candele per ultime. La tavola resta apparecchiata.)'],
    },
    cerberest: {
      heard: [
        '(A sud del villaggio, sulla riva, qualcuno di molto grande è sdraiato al sole. Le teste al sole sono tre.)',
        '(Ha un giorno libero. È il primo in tremila anni, e non è sicuro di farlo nel modo giusto.)',
      ],
      hello: [
        '(Vi conoscete già. Alza una testa, per educazione, e le altre due continuano a dormire.)',
        '(Di laggiù non vuole uscire nessuno. Non ha mai voluto uscire nessuno. Ci sta pensando da stamattina.)',
      ],
      page: ['(«Tenere un cane.» Le parti migliori sono state masticate.)', '(«È un cane solo. Conta pure le teste, ma quello che fai per una fallo per tutte e tre. E il nome sul collare non è uno scherzo.»)'],
      questions: [
        {
          prompt: '(Tre teste ti guardano, tutte insieme.) Chi comanda?',
          right: { label: 'Quella che è sveglia', lines: ['(Si guardano fra loro. Hanno sempre fatto così. Non se n’era mai accorto nessuno.)'] },
          wrong: [{ label: 'Quella in mezzo', lines: ['(Quella in mezzo è tutta contenta. Le altre due guardano quella in mezzo.)'] }, { label: 'Tutte e tre', lines: ['(Ci hanno provato. Ci sono voluti quattrocento anni, e si trattava di decidere da che parte girare intorno a un albero.)'] }],
        },
        {
          prompt: '(Sul collare c’è una targhetta. Il signore degli inferi, davanti a cui tremano i re, aveva un cane, e gli ha dato un nome. Sulla targhetta c’è scritto MACCHIA.)',
          right: { label: '«È un bel nome.»', lines: ['(Raddrizza un pochino il collo, tutti e tre i colli. Lui ci aveva pensato per una settimana intera.)'] },
          wrong: [{ label: 'Ridi', detail: 'Ridono tutti', lines: ['(Due teste ridono con te. La terza guarda la targhetta. Smetti di ridere.)'] }, { label: 'Cerca la macchia', detail: 'Da qualche parte dev’esserci', lines: ['(Cerchi. Si gira per aiutarti. Poi continua a girarsi, per un bel pezzo.)'] }],
        },
        {
          prompt: '(Ti posa un bastone davanti ai piedi. Poi ne posa un altro. Poi la terza testa posa il terzo.)',
          right: { label: 'Lanciali tutti e tre', detail: 'In tre direzioni', lines: ['(Parte in tre direzioni e finisce lungo disteso sulla pancia. Non ha mai avuto una giornata così bella.)'] },
          wrong: [{ label: 'Lancia il più grosso', detail: 'È il più giusto', lines: ['(Te lo riporta. Lo tiene una testa. Le altre due non ti parlano.)'] }, { label: 'Di’ che non hai tempo', detail: 'La ballata aspetta', lines: ['(Riprende tutti e tre i bastoni e li riporta dov’erano. Ci è abituato.)'] }],
        },
        {
          prompt: '(Disegna un cancello nella sabbia, e ci si sdraia davanti.) A che cosa faceva la guardia, per tutto quel tempo?',
          right: { label: 'A chi stava aspettando', lines: ['(Perché nessuno dovesse farlo da solo. Non l’aveva mai vista così. Adesso la vede così.)'] },
          wrong: [{ label: 'All’uscita', lines: ['(È quello che avevano detto anche a lui. Tremila anni, e nessuno ha mai provato la maniglia.)'] }, { label: 'A un osso enorme', lines: ['(Ti guardano tutte e tre, di scatto. Dove?)'] }],
        },
        {
          prompt: '(Il sole va dietro una nuvola. Si alza, guarda giù per il fiume, e poi guarda te.) E oggi al cancello chi ci sta?',
          right: { label: 'Nessuno. Hai il giorno libero', lines: ['(Ci pensa. Poi si sdraia di nuovo, pianissimo, prima davanti e poi dietro, come quando si entra in una vasca calda.)'] },
          wrong: [{ label: 'Meglio andare a vedere', lines: ['(Va a vedere. Torna. Niente. Ci tiene a dirti che non c’era niente.)'] }, { label: 'Io', lines: ['(Guarda la tua spada, e poi il tuo elmo. È molto gentile, su questo punto.)'] }],
        },
      ],
      wrong: ['(Sbadiglia, una testa dopo l’altra. Poi ricomincia da sinistra.)'],
      solved: ['(Scodinzola. Dall’altra parte del fiume qualcuno fa cadere un martello.)', '(Puoi provarci. Vorrebbe giocare, e non ha mai osato nessuno. Lo dicono tutti i libri, come se fosse una bella cosa.)'],
      arrives: ['Qualcuno si sta alzando. Ci vuole un po’, perché ce n’è parecchio, e due teste stavano dormendo.', 'Cerberest non ha mai inseguito nessuno che gli venisse incontro. Sono contente tutte e tre.'],
      joined: ['(Gli togli il collare. Si gratta tre colli allo stesso tempo, e ha bisogno di una mano.)', '(Poi ti rimette il collare in mano, e si siede accanto a te. Non era per il cancello. Vuole solo stare in un posto dove qualcuno torna a casa.)'],
      stays: ['(Cerberest ti riporta la spada. Due teste non si mettono d’accordo su chi la porta.)'],
    },
    ragnarook: {
      heard: [
        '(È mezzogiorno, e sopra la diga si sta facendo buio. C’è un sole nero sopra il muro, e sotto qualcosa con un castello in testa.)',
        '(La ballata dice che alla fine del mondo l’Eroe ci sarà. Non dice a fare che cosa.)',
      ],
      hello: [
        '(Un corvo alto come il muro, proprio dove stava l’Oxbough. È la fine del mondo. È venuta per la notte in cui la diga doveva crollare.)',
        '(Lei era puntuale. Il mondo no. Adesso si ritrova con un’apocalisse intera e nessuno a cui darla. Guarda te.)',
      ],
      page: ['(«La fine del mondo: orario ufficiale.» Prima, tre inverni di fila. Poi una nave fatta di chiodi, che non è mai stata pronta in tempo.)', '(Le ultime due pagine sono incollate. Le stacchi, e c’è una riga sola: «E poi torna tutto verde.»)'],
      questions: [
        {
          prompt: '(Srotola un orario lungo quanto il muro, e mette un artiglio sulla prima riga.) Quanti inverni avete avuto?',
          right: { label: 'Uno, ed è finito', lines: ['(Cancella qualcosa. Se la prende comoda.)'] },
          wrong: [{ label: 'Tre di fila', lines: ['(Guarda il prato. C’è una farfalla. Guarda te.)'] }, { label: 'Non li ho contati', lines: ['(Lui sì. Conta dall’inizio dei tempi.)'] }],
        },
        {
          prompt: '(Seconda riga: una nave fatta di chiodi. Ti mostra a che punto è. È un’ancora, e nemmeno grande.) Che cosa ci vuole?',
          right: { label: 'Altro tempo', lines: ['(Ci pensa. Ne ha parecchio. Non gli era mai venuto in mente che si potesse usare.)'] },
          wrong: [{ label: 'I miei chiodi', lines: ['(Martella per un po’. Adesso le ancore sono due. Ti restituisce quello che avanza, cioè tutto.)'] }, { label: 'Qualcuno al comando', lines: ['(Ti squadra dalla testa ai piedi. Poi scrive il tuo nome accanto a MOZZO.)'] }],
        },
        {
          prompt: '(Terza riga: il muro crolla. Accanto c’è un grosso punto esclamativo. Guarda il muro. Il muro è ancora lì.) Che cosa è andato storto?',
          right: { label: 'Qualcuno ha chiesto', lines: ['(Lo cerca. In questo orario non c’è. Non c’è in nessun orario.)'] },
          wrong: [{ label: 'L’ho tenuto su io', lines: ['(C’era anche lui. Ha visto chi portava i secchi, e ha visto chi stava in mezzo.)'] }, { label: 'È solo rimandato', lines: ['(Se lo scrive subito. Poi vede com’è stato riparato bene il muro, e lo cancella di nuovo.)'] }],
        },
        {
          prompt: '(Dall’orario cade un bigliettino: «Prima della fine del mondo, salutare tutti.» Guarda giù, verso la valle, e non sembra sapere da dove cominciare.)',
          right: { label: 'Comincia con un buongiorno', lines: ['(Fa un inchino alla valle, per provare. Il castello gli scivola su un occhio. Laggiù qualcuno risponde agitando uno strofinaccio.)'] },
          wrong: [{ label: 'Comincia da me', lines: ['(Ti dice addio, con grande solennità. Poi restate lì tutti e due. È un po’ imbarazzante.)'] }, { label: 'Lascia stare. Chi se ne accorge?', lines: ['(Guarda se qualcuno se ne accorgerebbe. Poi continua a guardare, più a lungo del necessario.)'] }],
        },
        {
          prompt: '(L’ultima riga dice FINE. Gira il foglio. Dietro non c’è niente.) Che cosa viene dopo?',
          right: { label: 'La primavera', lines: ['(Si guarda intorno. Il prato, il muro, i panni che qualcuno ha steso nonostante tutto.)'] },
          wrong: [{ label: 'Niente', lines: ['(Annuisce. L’ha sempre pensato anche lui. Ci resta male lo stesso.)'] }, { label: 'I titoli di coda', lines: ['(Non sa che cosa siano. La musica, però, l’ha sentita.)'] }],
        },
      ],
      wrong: ['(Arrotola l’orario e ricomincia da capo, cioè dall’inizio dei tempi.)'],
      solved: ['(Piega l’orario, piccolo piccolo.)', '(Quello gli piacerebbe vederlo. Però è venuto a finire il mondo, e tu a impedirglielo, e nessuno dei due vuole essere il primo a dirlo.)'],
      arrives: ['Il sole si spegne. In tutta la valle la gente alza gli occhi dal piatto.', 'Ragnarook prova questa scena dall’inizio dei tempi. Tu la provi da colazione.'],
      joined: ['(Il sole si riaccende. Ragnarook lo guarda per un po’. Non aveva mai visto che cosa succede dopo.)', '(La fine del mondo è rinviata. Viene con te, così lo saprai prima di tutti.)'],
      stays: ['(Ragnarook ripiega le ali, e poi il cielo. Questa non era la fine del mondo. Se ne sarebbe accorto.)'],
    },
  },

  guide: {
    title: 'Chi è una leggenda',
    about: (count) => `Sono ${count}. Impossibile non notarle: una corona e una cornice d’oro su ogni scheda, e un nome che riempie lo schermo.`,
    power: { name: 'Quanto è forte', text: (least, most, others) => `Le cinque bestie hanno da ${least} a ${most} in totale. Il migliore di tutti gli altri ne ha ${others}.` },
    growing: { name: 'Crescere', text: 'Non cambia forma. Più di così non si può. La Ballotross, all’inizio, sta ancora contando i voti: al livello 40 ci sono tutti.' },
    where: { name: 'Dove', text: 'Non si nasconde. In primavera aspetta chi ha abbastanza allori. L’Albo d’onore dice dove.' },
    awe: { name: 'Nelle Fatiche', text: (more) => `Se ne porti una, la squadra del custode è migliore del ${more}% in tutto. Se ne porti due, il doppio.` },
    losing: { name: 'Se dice di no', text: 'Resta dov’è, chiunque vinca. Torna con giuramenti migliori.' },
  },
};
