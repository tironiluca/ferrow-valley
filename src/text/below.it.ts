import type { Messages } from './en.ts';

export const below: Messages['below'] = {
  card: {
    title: 'Capitolo sette: La discesa',
    lines: ['Ogni poema epico ne ha una. L’Eroe scende negli inferi, e torna con qualcosa.', 'Tu hai salvato una valle intera, e nessuno si era accorto che la tua mancava.', 'Non vai a prendere niente. Porti soltanto qualcosa.'],
    button: 'Giù',
  },
  end: {
    title: 'Fine del capitolo sette',
    lines: ['Nel quale nessuno viene riportato indietro, e tutti ricevono una risposta.', 'Il sentiero a sud del villaggio è rimasto. La domenica c’è chi scende fino al fiume, e si siede un po’.', 'Non c’è solo gente. Qualcuno con tre teste è stato visto sdraiato al sole.'],
    button: 'A casa',
  },

  goals: {
    askJosper: 'A Josper è avanzato qualcosa. È alla Gilda',
    south: 'Adesso c’è un sentiero a sud del villaggio',
    askSharon: 'Un fiume, una barca. Chiedi alla traghettatrice',
    board: 'Giù. È gratis',
    answers: (left: number) => (left === 1 ? 'Cinque risposte senza nome. Ne resta una' : `Cinque risposte senza nome. Ne restano ${left}`),
    gate: 'Aspettano tutti e cinque al cancello. Anche il cane',
    climb: 'Su per le scale, e senza voltarsi',
    tellJosper: 'Josper ha appena messo su il tè. Per la nona volta',
    tellOxbough: 'Qualcuno che dorme sui Pascoli dovrebbe saperlo',
  },

  // ---------------------------------------------------------------- alla Gilda

  josper: {
    hello: [
      'Ho risposto a tutte. L’intero mucchio. Ci ho messo fino a primavera, e scrivo con un sacco di errori.',
      'Queste cinque mi sono avanzate. So che cosa dire. Non è quello.',
      'Le ho messe sullo scaffale quando avevo più o meno la tua età. Chi chiedeva non c’è più.',
    ],
    prompt: '(Cinque risposte, piegate in piccolo. Su nessuna c’è scritto per chi è.)',
    take: { label: 'Le porto io, laggiù', detail: 'Ogni poema epico ha una discesa', lines: ['È quello che dissi anch’io, una volta. Arrivai fino all’approdo.', 'C’è molto silenzio. Lo ascoltai per un po’. Poi tornai a casa, e non l’ho mai detto a nessuno.'] },
    quest: { label: 'È un’impresa?', detail: 'Ha tutta l’aria di esserlo', lines: ['Ho controllato. No. Non c’è un drago, non c’è un tesoro, e non farà rima.', 'È solo che qualcuno dovrebbe.'] },
    after: ['A sud del villaggio, dove il sentiero finisce. Se arrivi tu, andrà avanti un altro po’.', 'E quando risali non voltarti. Non so perché. Sta in tutti i libri.'],
    waiting: ['È andato avanti? Il sentiero?', 'Metto su il tè. Così non guardo sempre la porta.'],
    back: ['Eccoti. Ho appena messo su il tè.', '(Sulla scrivania ci sono nove tazze fredde.)', '(Gli racconti del tetto, della luce, della ruota e del muro. Annuisce ogni volta.)'],
    asks: '(Della quinta non chiede niente. Guarda lo scaffale.)',
    move: {
      label: '«Cavallo in f7.»',
      detail: 'Ci ha pensato per 31 anni',
      lines: ['(Prende una scacchiera dallo scaffale. È piena di polvere. È rimasta lì pronta per tutto il tempo.)', '(Muove il cavallo. Lo guarda molto a lungo.)', 'È scacco matto.', '(Ti ci vuole un momento per capire che sta ridendo.)', 'Trentun anni! Mi ha fatto credere per trentun anni che stavo vincendo!'],
    },
    rematch: ['Voglio la rivincita.', '(Rimette a posto tutti i pezzi, uno per uno, per due.)', 'Non c’è fretta.', 'Vai a dirlo a chi dorme nel campo. Vorrà saperlo.'],
    later: ['Mi è venuta in mente un’apertura. Ho tempo di farmene venire in mente un’altra.'],
  },

  // ---------------------------------------------------------------- sulla riva

  landing: {
    arrive: ['(Il sentiero va avanti esattamente quanto te.)', '(Poi c’è un fiume. Non fa nessun rumore. Josper dev’essere rimasto in piedi più o meno qui.)'],
    cat: '(Lancelynx si è fermato all’ultima casa. Non ha paura. Si siede dando le spalle al sentiero, come chi sa dove porta.)',
    sign: ['TRAGHETTO. TUTTI I GIORNI, CHE VI PIACCIA O NO.', 'ANDATA: GRATIS. RITORNO: CHIEDERE.', 'NIENTE GATTI.'],
    styx: '(Ci metti dentro un dito. È lo Stige. Adesso il dito è invulnerabile, e freddissimo.)',
    boat: '(Una barca. È fatta di chiodi, con un po’ di barca in mezzo. Non sarebbe educato salirci senza chiedere.)',
    sharon: {
      hello: [
        '(Ti schiarisci la voce, e chiedi se è Caronte.)',
        'Sharon. È un errore di ortografia. È un errore di ortografia da tremila anni, e ormai sta su tutti i vasi.',
        '(Sta piantando un chiodo nella barca. La barca è fatta soprattutto di chiodi.)',
        'Questa? È per la fine del mondo. C’è un corvo che continua a passare a chiedere. Io dico la settimana prossima, e lui se lo scrive.',
      ],
      prompt: 'Allora. Giù?',
      down: { label: 'Giù', detail: 'Come Ulisse, ma di giorno', lines: ['L’andata è gratis. È il ritorno che costa.', '(Chiedi quanto.)', 'Non ne ho idea. Non è mai tornato nessuno a chiederlo.'] },
      many: { label: 'Ci va molta gente?', detail: 'È solo per fare conversazione', lines: ['Tutti, prima o poi. Quest’anno nessun altro mi ha chiesto del ritorno.'] },
      after: ['Ancora una cosa: niente gatti. Hanno nove vite ciascuno, e per ognuna vogliono un posto al finestrino.', '(Ti guardi intorno, nel caso che un gatto l’abbia sentito. Non c’è nessuno. È così che lo capisci.)'],
      again: ['Occhio ai chiodi.'],
      back: ['Sei di ritorno.', '(Posa il martello. Gira il listino dei prezzi. Dietro non c’è scritto niente.)', 'Non è mai servito. Sali, scendi, come ti pare. Ma non dirlo agli eroi.'],
      later: ['Ci sono delle SCALE?', '(Continua a battere sullo stesso chiodo per un po’. È già dentro.)'],
    },
  },

  // ---------------------------------------------------------------- il prato

  asphodel: {
    arrive: [
      '(È un prato. È sera, e lo è già da un po’.)',
      '(Chi era un eroe va a sinistra, chi era malvagio va a destra. Questo è per tutti gli altri. È molto grande.)',
      '(La tua squadra è rimasta all’approdo. Nessuno ha detto niente. Quaggiù ognuno ha qualcuno.)',
    ],
    table: ['(Una scacchiera, e una partita a quattro mosse dalla fine. Una delle due sedie è vuota.)'],
  },
  founder: {
    hello: [
      '«Finché non la ripariamo», dissi. Andavo solo a prendere un martello.',
      'Fu un raffreddore. Un comunissimo raffreddore. Qui c’è gente che è stata trasformata in costellazione.',
      'Così tengo questo capo. Mi sembra giusto. Lui non sa che non c’è nessun muro, e io non ho avuto il coraggio di dirglielo.',
    ],
    after: ['Ha lasciato andare. Hai visto? Io ho ancora il mio capo. Come si fa a smettere?', '(Glielo prendi dalle mani. Non pesa niente.)', 'Lassù c’è ancora qualcuno di noi? Dille che non è mai stato il suo turno.'],
    later: ['Continuo a pensare di aver lasciato qualcosa da qualche parte.', 'È bello. Lo consiglio.'],
  },

  answers: {
    prompt: 'Una delle cinque potrebbe essere per chi hai davanti.',
    keep: { label: 'Rimettile via', detail: 'Nessuna sembra quella giusta', lines: ['(Nessuna delusione. Ha perso l’abitudine.)'] },
    says: {
      roofer: { label: '«Neanche una goccia, da allora.»', detail: 'E il disegno di un secchio. Vuoto', wrong: '(Guarda in su, per gentilezza. Non aveva chiesto di niente che stia lassù.)' },
      candle: { label: '«Sì. Ogni notte.»', detail: '«Finché non le è più servita.»', wrong: '(Ascolta fino in fondo. Gli fa piacere, per chiunque sia.)' },
      wheel: { label: '«Gira ancora.»', detail: '«Adesso la fa girare il tuo.»', wrong: '(Si guarda intorno per vedere che cosa gira. Non è niente che conosca.)' },
      player: { label: '«Tocca a te.»', detail: 'Tutto qui. Ci ha messo una settimana', wrong: '(Ti guarda. Tu guardi. Non si muove nessuno.)' },
      ox: { label: '«Si è sdraiato.»', detail: 'Sottolineato due volte', wrong: '(Si guarda i piedi, e poi guarda i tuoi. Non è sdraiato nessuno.)' },
    },
    goes: ['(Quando alzi gli occhi, è già andato avanti. Adesso ha un posto dove andare.)'],
    waits: ['(Sta al cancello con gli altri. Ha l’aria di chi si è ricordato perché era entrato in quella stanza.)'],
  },
  shades: {
    roofer: {
      acts: ['(Un Thatchling, così pallido che attraverso si vede la collina. Ha scelto il posto più alto che c’è.)', '(Continua a tendere una zampa, per sentire se piove. Quaggiù non piove mai.)'],
      right: ['(Gliela leggi: neanche una goccia, da allora.)', '(Aveva messo su un tetto in gran fretta, la sera prima di andarsene. Non ha mai saputo com’era finita.)', '(Il Thatchling gira la zampa. Poi la mette via, come una cosa che non servirà più.)'],
    },
    candle: {
      acts: ['(Un Wickit. La fiamma è spenta. Sta in punta di piedi, un po’ di lato, come si sta accanto al letto di qualcuno.)', '(Ascolta se qualcuno si è già addormentato.)'],
      right: ['(Gliela leggi: sì. Ogni notte, finché non le è più servita.)', '(Gli racconti che adesso Nell vende candele. Nella risposta non c’è, ma sembra importante.)', '(Per un momento è così fiero che quasi si accende.)'],
    },
    wheel: {
      acts: ['(Un Weirling, più vecchio di tutti quelli che hai mai visto. Cammina in cerchio, e si appoggia a qualcosa che non c’è.)', '(Ogni pochi passi si ferma, e ascolta.)'],
      right: ['(Gliela leggi: gira ancora. Adesso la fa girare il tuo.)', '(Il suo piccolo ormai ha i baffi grigi. Ogni pochi passi si ferma, e ascolta esattamente allo stesso modo. Glielo fai vedere.)', '(Smette di camminare. È la prima volta che vedi qualcuno sedersi, quaggiù.)'],
    },
    player: {
      acts: ['(Un Tickadee è seduto davanti a una scacchiera. Guarda oltre te, verso l’altra sedia.)', '(Non è impaziente. Aspetta soltanto da trentun anni.)'],
      right: ['(Gliela leggi: tocca a te.)', '(Ha avuto molto tempo per pensarci. Saltella attraverso la scacchiera, e spinge un pezzo su un’altra casella.)', '(Poi ti guarda, con aria innocentissima. Questa è meglio ricordarsela per Josper: cavallo in f7.)'],
    },
    ox: {
      acts: ['(Qualcosa di molto grande è appoggiato a un muro. Non c’è nessun muro.)', '(Quella schiena la conosci. L’hai vista per una notte intera. Ma quello dorme in un campo, e a questo la notizia non è mai arrivata.)'],
      right: [
        '(Gliela leggi: si è sdraiato.)',
        '(Ci vuole un po’. Chi è così grande sente lentamente.)',
        '(Poi smette di spingere. Per la prima volta in cento anni, smette di spingere. Non cade niente.)',
        '(I gioghi sono fatti per due. Erano sempre stati in due. E lassù nessuno ha mai chiesto dove fosse l’altro.)',
      ],
    },
  },

  gate: {
    counts: ['(Davanti al cancello è sdraiato un cane con tre teste. Ti conta. Ti contano tutte e tre, e vengono fuori tre numeri diversi.)'],
    missing: (left: number) => `(Poi guarda oltre te, verso il prato. Per uno o due non apre. ${left === 1 ? 'Manca ancora qualcuno' : `Ne mancano ancora ${left}`}.)`,
    all: ['(Ci sono tutti e cinque. Il cane li guarda. Poi guarda te, e te, e te.)', '(Il suo compito è non far uscire nessuno. È la prima volta che qualcuno vuole entrare.)'],
    heads: [
      {
        prompt: '(La testa a sinistra guarda la tua borsa, e deglutisce.)',
        right: ['(Le prometti la cena. Ogni giorno, alle sei. Si dimentica che cosa stava sorvegliando.)'],
      },
      {
        prompt: '(La testa a destra è di guardia da prima che esistessero le mattine. Le si chiude un occhio, e si riapre subito, molto imbarazzato.)',
        right: ['(Le prometti una notte libera. Si addormenta prima che tu abbia finito, e con lei si addormenta un terzo del cane.)'],
      },
      {
        prompt: '(Quella in mezzo non ha fame, e non ha sonno. Guarda le altre due.)',
        right: ['(Le prometti che tornerai, e non solo per il solito motivo. La coda è di tutte e tre. Batte contro il cancello come un gong.)'],
      },
    ],
    wrong: ['(Per una delle altre sarebbe stato giusto. Ne discutono, tutte e tre insieme. Poi ricominciano da capo.)'],
    opens: [
      '(Il cancello si apre. Nessuno gliel’aveva mai sentito fare. Cigola.)',
      '(Entrano, uno dopo l’altro. L’ultimo è troppo grande per il cancello. Nessuno glielo fa notare, e così ci passa.)',
      '(Proprio alla fine, qualcuno con un vecchio cappotto si volta, saluta con la mano, e corre per raggiungerli.)',
      '(Dietro, dall’altra parte, ci sono delle scale. Vanno solo in su. Sono per te.)',
    ],
    later: ['(Una testa dorme, e una pensa alla cena. Quella in mezzo scodinzola per tutte.)'],
  },

  // ---------------------------------------------------------------- la collina

  hill: {
    arrive: ['(Una collina, due massi, e due pozzanghere fra te e la cima. Sono più profonde di quanto arrivi la tua testa.)', '(Se cambi idea: la freccia rotonda ti riporta indietro di un passo, massi compresi. Sid una così non l’ha mai avuta.)'],
    back: 'Un passo indietro',
    second: ['(Non era la cima. Non lo è mai.)'],
    done: { hillClimbed: ['(La cima! Ci metti sopra un piede, per sicurezza.)', '(Da sotto qualcuno grida: «Ci sei quasi!»)'], topReached: ['(Allora è questa, la cima. Sopra di te non c’è più niente, a parte quello che qui hanno al posto del cielo.)'] },
    sid: {
      hello: ['Ci sono quasi!', '(Sid ci è quasi dall’età del bronzo.)', 'Rotola sempre giù. La gente crede che mi dispiaccia. Ma è una bella collina, e a scendere vado da solo.', 'Dai, prova. Quaggiù tutti sanno spingere. È più o meno l’unico sport che abbiamo.'],
      stayed: ['È rimasto su? Da solo?', '(Lo guarda a lungo.)', 'Bene. E adesso io che faccio?'],
      later: ['Ho dato un’occhiata in giro. Dietro c’è un’altra collina.', 'Meno male.'],
    },
  },

  // ---------------------------------------------------------------- il telaio

  loom: {
    arrive: ['(Un telaio alto come la sera. Ci sono tre tele cominciate, e nessuna è finita.)'],
    done: {
      firstWeave: ['(L’ultima perla. La tela si tende da sola, ed è un disegno: una casetta vicino a un fiume, e davanti qualcuno di molto rotondo.)'],
      secondWeave: ['(Questa è una strada, e qualcuno che ci cammina. Ha una pentola in testa.)'],
      loomWoven: ['(L’ultima è la più grande. È un campo. Dentro c’è sdraiato qualcosa, e sembra comodissimo.)', '(In basso, in un angolo, qualcuno ha già cominciato la prossima.)'],
    },
    clotilde: {
      hello: ['Io sono Clotilde. Filo. Quella è Laura, lei misura. E quella è Attie. Attie ti piacerà. All’inizio non piace a nessuno.', 'Un filo solo. Su ogni quadrato, ma una volta sola, e sulle perle nell’ordine giusto. Non è difficile. È solo una vita intera.', 'Se va storto, torna indietro lungo il filo, e si disfa. Non lo diciamo a tutti.'],
      later: ['A metà ondeggia un po’. Quelle belle ondeggiano tutte.'],
    },
    laura: {
      hello: ['A me basta guardare la gente, e so quanto.', '(Ti guarda. Sorride. È molto peggio.)', 'Oh, niente paura. È più lungo della ballata.'],
      later: ['L’ho misurata. È lunga esattamente quanto è lunga.'],
    },
    attie: {
      hello: ['(Ha in mano un paio di forbici grandi come un airone.)', 'Quando entro io si zittiscono tutti. E sono quella che fa i nodi.'],
      later: ['Non l’ho tagliato. Volevo solo tenerlo in mano un po’.'],
    },
  },

  // ---------------------------------------------------------------- il fiume che dimentica

  lethe: {
    arrive: ['(Il Lete. Chi ne beve dimentica tutto. Chi vuole solo attraversarlo dimentica da che parte stava andando.)', '(Dall’altra parte c’è qualcuno che ti somiglia. Quando tu vai in su, va a destra. Sembra molto sicuro.)'],
    second: ['(E qui il fiume ha dei buchi. Dalla tua parte no. Dovrai guardare dove mette i piedi qualcun altro.)'],
    done: { letheCrossed: ['(Vi fermate nello stesso momento. Il riflesso aggrotta la fronte, e quasi si ricorda.)'], riverCrossed: ['(Il riflesso si guarda le mani, e poi guarda le tue. Si è ricordato. Fa un inchino, e ti cede il passo.)'] },
  },

  // ---------------------------------------------------------------- le scale

  stairs: {
    arrive: ['(Scale. Ogni gradino c’è una volta sola. Appena lo lasci, non c’è più.)', '(Su alcuni ci sono delle candele. La porta in cima le vuole vedere tutte accese. E la regola la sai: non ci si volta.)'],
    second: ['(Altre scale. Dietro di te non è rimasto proprio niente.)', '(Eppure qualcuno sta salendo. Sono passi molto leggeri. Non ti volti.)'],
    door: (dark: number) => `(La porta non si apre. ${dark === 1 ? 'Una candela è ancora spenta' : `${dark} candele sono ancora spente`}.)`,
    stranded: ['(Da qui non si va da nessuna parte. Ti siedi sull’ultimo gradino che c’è, e chiudi gli occhi.)', '(Quando li riapri, sei in fondo, e i gradini sono tornati tutti. È quel tipo di scala.)'],
    strandedAgain: '(E di nuovo dal fondo. Le candele non se la prendono.)',
    done: { firstFlight: ['(Sono tutte accese. La porta si apre da sola, come fanno le porte nei poemi epici.)'], upAgain: ['(L’ultima candela. Davanti a te c’è il retro di uno scaffale. Lo conosci, quello scaffale. È quello vuoto.)', '(Dietro di te, i passi si sono fermati.)'] },
    prompt: 'Sei in cima. Adesso puoi guardare. Probabilmente.',
    look: { label: 'Voltati', detail: 'Orfeo avrebbe pagato per questo', lines: ['(Ti volti.)'] },
    wait: { label: 'Aspetta ancora un po’', detail: 'Meglio prudenti che Orfeo', lines: ['(Aspetti. Dietro di te qualcuno sbadiglia.)', '(Ti volti.)'] },
    cat: [
      '(È Lancelynx.)',
      '(Doveva essere sulla barca. Aveva un posto al finestrino. Ti è stato dietro per tutto il tempo, su gradini che non c’erano più, e non capisce che cosa ci sia di tanto speciale.)',
      '(Una volta scese fino a quell’approdo qualcun altro. Si voltò, e non c’era nessuno. Lancelynx non voleva che succedesse due volte.)',
      '(Ti passa davanti, si infila dietro lo scaffale, e fa finta di essere appena arrivato.)',
    ],
  },

  // ---------------------------------------------------------------- e di nuovo su

  oxbough: [
    '(Dorme. Ti siedi vicino al suo orecchio, e gli racconti che anche l’altro si è sdraiato.)',
    '(Non succede niente, per il tempo che ci mette un campo a pensare.)',
    '(Poi si sposta, senza svegliarsi. Adesso metà del campo è libera. È esattamente della misura giusta.)',
  ],
  oxboughLater: ['(Dorme, nella sua metà del campo. Nell’altra metà non ci cammina nessuno. Nessuno ha detto di non farlo.)'],
  adela: ['(Racconti ad Adela che cosa ha detto il primo Ferrow: non è mai stato il suo turno.)', '(Guarda il campo per un po’.)', 'Lo so. Solo che non me l’aveva mai detto nessuno.'],
};
