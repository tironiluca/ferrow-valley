import type { SpeciesId } from '../core/types.ts';
import { SPECIES } from '../data/creatures.ts';
import type { Messages } from './en.ts';

/*
 * Le leggende. Arrivano a storia finita, quindi la voce epica può tornare a farsi sentire, e la battuta torna a cadere sull'Eroe.
 * "Leggenda" va bene per tutte e quattro: "leggendario" vorrebbe sapere se è un lui o una lei.
 */

const name = (id: SpeciesId): string => SPECIES[id].name;

export const legends: Messages['legends'] = {
  tag: 'Leggenda',
  titles: {
    ballotross: 'Colei che ha contato i voti',
    fafnirvana: 'Il drago che ha lasciato andare',
    krakendelabra: 'La luce là in fondo',
    ragnarook: 'La fine del mondo',
  },
  total: (mine, others) => `${mine} in totale. Senza corona, nessuno supera ${others}.`,
  counting: (percent, by) => `Sta ancora contando: finora il ${percent}% dei voti. Al livello ${by} ci sono tutti.`,
  goal: (id) => `${name(id)} ti aspetta. Senza fretta`,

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
    power: { name: 'Quanto è forte', text: (least, most, others) => `Le tre bestie hanno da ${least} a ${most} in totale. Il migliore di tutti gli altri ne ha ${others}.` },
    growing: { name: 'Crescere', text: 'Non cambia forma. Più di così non si può. La Ballotross, all’inizio, sta ancora contando i voti: al livello 40 ci sono tutti.' },
    where: { name: 'Dove', text: 'Non si nasconde. In primavera aspetta chi ha abbastanza allori. L’Albo d’onore dice dove.' },
    awe: { name: 'Nelle Fatiche', text: (more) => `Se ne porti una, la squadra del custode è migliore del ${more}% in tutto. Se ne porti due, il doppio.` },
    losing: { name: 'Se dice di no', text: 'Resta dov’è, chiunque vinca. Torna con giuramenti migliori.' },
  },
};
