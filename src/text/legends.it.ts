import type { SpeciesId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Messages } from './en.ts';

/*
 * Le leggende. Arrivano a storia finita, quindi la voce epica può tornare a farsi sentire, e la battuta torna a cadere sull'Eroe.
 * "Leggenda" va bene per tutte e cinque: "leggendario" vorrebbe sapere se è un lui o una lei.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;

export const legends: Messages['legends'] = {
  tag: 'Leggenda',
  titles: {
    ballotross: 'Colei che ha contato i voti',
    fafnirvana: 'Il drago che ha lasciato andare',
    itzamnesia: 'Tutto scritto, tranne il perché',
    krakendelabra: 'La luce là in fondo',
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
          prompt: '(Apre un artiglio e te lo porge. È vuoto.) Che cosa c’è dentro?',
          right: { label: 'Posto', lines: ['(Lo richiude, con molta attenzione, per non perderlo.)'] },
          wrong: [{ label: 'Niente', lines: ['(L’hanno detto anche i nani. È stato un lungo pomeriggio.)'] }, { label: 'È nell’altra manica', lines: ['(Gira anche l’altro artiglio. Non c’è niente nemmeno lì. Sembra andarne fiero.)'] }],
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
      page: ['(«Le buone maniere degli abissi.» È ancora un po’ umido.)', '(«Loda la zuppa. Aspetta chi ti ospita. E porta una candela: ne manca sempre una, e nessuno ne parla mai.»)'],
      questions: [
        {
          prompt: '(Ti riempie il piatto. È zuppa. Nel resto della zuppa ci stai in piedi.) Com’è?',
          right: { label: 'Squisita, grazie', lines: ['(Sette fiammelle si alzano un pochino.)'] },
          wrong: [{ label: 'Bagnata', lines: ['(Prende nota. È l’unica lamentela in novecento anni. Del resto non c’erano mai stati ospiti.)'] }, { label: 'C’è dentro un tentacolo', lines: ['(Lo tira fuori. Era proprio quello che stava cercando.)'] }],
        },
        {
          prompt: '(Accanto al piatto ci sono undici forchette. L’ultima è dall’altra parte dell’isola.) Da quale cominci?',
          right: { label: 'Dopo di lei', lines: ['(Prende la quarta da sinistra. Tu anche. Non ha mai avuto una serata così bella.)'] },
          wrong: [{ label: 'Dalla più esterna', lines: ['(Esatto. Torni con la forchetta verso sera. La zuppa è fredda.)'] }, { label: 'Faccio con le mani', lines: ['(Ti guarda le dieci dita, poi si guarda i tentacoli, uno per uno. Non saprebbe da dove cominciare.)'] }],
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
    power: { name: 'Quanto è forte', text: (least, most, others) => `Le quattro bestie hanno da ${least} a ${most} in totale. Il migliore di tutti gli altri ne ha ${others}.` },
    growing: { name: 'Crescere', text: 'Non cambia forma. Più di così non si può. La Ballotross, all’inizio, sta ancora contando i voti: al livello 40 ci sono tutti.' },
    where: { name: 'Dove', text: 'Non si nasconde. In primavera aspetta chi ha abbastanza allori. L’Albo d’onore dice dove.' },
    awe: { name: 'Nelle Fatiche', text: (more) => `Se ne porti una, la squadra del custode è migliore del ${more}% in tutto. Se ne porti due, il doppio.` },
    losing: { name: 'Se dice di no', text: 'Resta dov’è, chiunque vinca. Torna con giuramenti migliori.' },
  },
};
