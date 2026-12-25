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
