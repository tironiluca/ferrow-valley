import { SPECIES } from '../data/creatures.ts';
import type { Messages } from './en.ts';

/* Le stanze vengono dal Popol Vuh, e anche il senso dell'umorismo: ai signori di laggiù piace scherzare, purché ci rimetta un eroe. */

const [owl, jaguar, light] = [SPECIES.owlmighty.name, SPECIES.balamocha.name, SPECIES.wickit.name];

export const pyramid: Messages['pyramid'] = {
  lords: {
    arrive: [
      '(Una sala lunga e fresca. Sei signori siedono su sei panche, e nessuno dice una parola.)',
      '(C’è un vecchio libro in cui due fratelli entrano in una stanza così e danno il buongiorno a tutti. Metà dei presenti era di legno. C’è chi ride ancora.)',
      '(L’Eroe si è preparato un buongiorno magnifico.)',
    ],
    stone: ['CINQUE DI NOI SONO DI LEGNO. DATE IL BUONGIORNO ALL’ALTRO.', '(Sotto, qualcuno tiene il punteggio. Signori: quattrocento. Eroi: una conchiglia. È così che qui si scrive niente.)'],
    each: [
      '(Un signore con il naso di giada. Un picchio gli ha lavorato la fronte. La sta prendendo molto bene.)',
      '(Un signore con un cappello magnifico. Sotto, qualcuno si è dimenticato le orecchie.)',
      '(Un signore con un mantello di piume e due occhi enormi. Su di lui non c’è polvere. Guarda dritto davanti a sé, con grande impegno.)',
      '(Un signore dall’aria severa. A contare gli anelli sul gomito, ha duecentosei anni.)',
      '(Un signore con un sorriso che fa tutto il giro. All’estremità sinistra è venuto ad abitare un ragno.)',
      '(Un signore a braccia conserte. Sulla schiena c’è scritto: ALTO.)',
    ],
    prompt: 'Gli altri cinque guardano da un’altra parte.',
    greet: { label: 'Buongiorno, mio signore!', detail: 'Con un inchino' },
    pass: { label: 'Passa oltre', detail: 'Di signori ce ne sono altri', lines: [] },
    wood: ['(Fai un inchino. È di legno.)', '(Da qualche parte, nella sala, qualcuno ride. Ti volti. Sei facce non ne sanno niente.)'],
    awake: ['(Fai un inchino. Continua a guardare dritto davanti a sé. Poi batte le palpebre.)', `(È un ${owl}. Ride fino a perdere due piume e tutta la dignità. In fondo alla sala si apre una porta che non aveva maniglia.)`],
    woodAgain: ['(Sempre di legno. Fai comunque un cenno col capo, per sicurezza.)'],
    awakeAgain: [`(L’${owl} ti strizza l’occhio. Gli altri cinque non se ne sono accorti. Strano sarebbe il contrario.)`],
    door: ['(Una porta senza maniglia. Sopra sono scolpiti sei signori. Uno è disegnato con parecchia più cura degli altri.)'],
  },
  counting: {
    arrive: ['(Qualcuno ha portato via il pavimento. Al suo posto ci sono delle lastre con sopra dei numeri, e traballano.)'],
    stones: [
      ['UN PUNTO È UNO. UNA BARRA È CINQUE. UNA CONCHIGLIA È NIENTE DI NIENTE, E NE ANDIAMO MOLTO FIERI.', 'COMINCIATE DA NIENTE. AGGIUNGETE UNO. CONTINUATE COSÌ.', '(È la storia dell’Eroe, in tre frasi.)'],
      ['QUASSÙ SI COMINCIA DA UNDICI. DOPO IL DICIANNOVE, LA GENTE FINISCE LE DITA DEI PIEDI.', '(Sotto c’è un disegno. Un punto, un piano più su: vuol dire una volta venti. E sotto una conchiglia, perché al pianterreno non è rimasto nessuno.)'],
    ],
    fell: ['(La lastra si inclina, con molto garbo, e scivoli fin dove eri all’inizio. Qualcuno ha messo dei cuscini.)', '(Accanto alle scale c’è una pietra che spiega come si conta qui. Ha l’aria di essere stata letta da molta gente con un cuscino in testa.)'],
    again: (from, to) => `(${to}, subito dopo ${from}? La lastra ha i suoi dubbi. I cuscini sono ancora caldi.)`,
    start: (to) => `(Nessuno comincia da ${to}. I cuscini sono ancora caldi.)`,
  },
  dark: {
    arrive: [
      '(È buio, e ci sono due fiumi. Li senti. Nel libro, ai fratelli danno una torcia per la notte, da restituire al mattino identica a prima.)',
      `(Loro la spensero, e chiesero ad alcune lucciole di sedersi in cima. Hai avuto la stessa idea, e hai portato qualcuno. Su di te e il ${light} non ha scritto un libro nessuno.)`,
    ],
    crossed: ['(Alle tue spalle qualcuno posa delle assi su tutti e due i fiumi. Difficile doveva essere entrare. Ci terrebbero che tu potessi anche uscire.)', '(Davanti a te c’è un cortile, con l’erba alta. L’erba fa le fusa.)'],
  },
  jaguars: {
    stone: ['CASA DEI GIAGUARI. NON DARE DA MANGIARE.', '(Il NON è stato graffiato via. Sono graffi profondi, quattro, uno accanto all’altro.)'],
    hello: [`(Un ${jaguar} è sdraiato di traverso sull’unico gradino. Non dorme da quando hanno costruito la piramide.)`, '(Guarda la tua borsa. Poi guarda te. È così che si guarda un menu.)'],
    dare: 'Non è in collera. Non ha fatto colazione.',
    beaten: ['(Si rovescia sulla schiena, con tutte e quattro le zampe in aria. Poi va a cercare la colazione altrove, e si prende il gradino con la vista.)'],
    later: ['(È sdraiato al sole. Tiene un occhio aperto, per salvare le apparenze.)'],
    feed: { label: 'Offrigli uno stufato', detail: 'Dose per un giaguaro', lines: ['(Mangia lo stufato, il cucchiaio e la metà migliore della ciotola. Poi si sposta di un eroe esatto.)'] },
    nothing: { label: 'Offrigli uno stufato', detail: 'Non ne hai', lines: ['(Gli mostri le mani vuote. Conta le dita. Se la prende comoda.)'] },
  },
  roof: {
    arrive: ['(Il tetto. La foresta è sotto di te, e dietro la foresta quasi tutta la valle.)', '(Da quassù ti hanno già fatto cenno di scendere una volta. Pare che non dia fastidio a nessuno, purché si salga dall’interno.)'],
    stone: ['QUATTRO SCALE DI NOVANTUNO GRADINI, PIÙ UNO SU CUI STARE. SE AVETE PERSO IL CONTO, PROBABILMENTE È PRIMAVERA.'],
  },
};
