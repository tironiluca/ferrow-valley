# Ferrow Valley

*[Read this in English](README.md)*

Un piccolo gioco di ruolo per il browser, con una storia originale: qui le creature non si catturano, si convincono.

**[Gioca qui](https://tironiluca.github.io/ferrow-valley/?lang=it)**. Non c'è niente da installare e funziona anche sul telefono.

![Il villaggio: un ufficio postale, un mulino, un fiume e l'erba alta](public/preview.png)

Tutte le creature di Ferrow Valley hanno smesso di lavorare nella stessa notte. Il mulino è fermo, i lampioni sono spenti,
e il nuovo corriere sei tu. Non puoi costringere nessuno a tornare. Devi capire che cosa vogliono, e chiederlo.

- **Chiedi, non catturare.** Osserva come si comporta una creatura, scegli l'offerta giusta e decidi quale lettera usare.
- **Una fortuna che si può governare.** Metti da parte i francobolli per potenziare una mossa o un'offerta, e scegli le abilità
  che cambiano le probabilità.
- **Fai crescere la squadra.** Livelli, allenamento, evoluzioni e un uccello leggendario con un'urna elettorale.
- **Porta una luce.** La strada di montagna è buia pesta. Viaggia con qualcuno che fa luce, e accendi i lampioni lungo la via.
- **Due viste.** Dall'alto o isometrica, quando vuoi.

Il gioco è in lavorazione: i primi due capitoli di sei si possono giocare dall'inizio alla fine.

## Comandi

| Azione | Tasti | Tocco |
| --- | --- | --- |
| Camminare | Frecce o WASD | Tocca il punto in cui vuoi andare |
| Parlare, guardare | Spazio, Invio o E | Tocca la persona o la cosa, oppure te per quello su cui stai |
| Potenziare in battaglia | B | Pulsante Potenzia |
| Cambiare lettera | L | Pulsante della lettera, mentre fai un'offerta |
| Menu | M | Pulsante Menu |
| Squadra, abilità | T, K | Nel menu |
| Cambiare vista | V | Pulsante Vista |

Tocca un membro della squadra per metterlo in testa. Il gioco si salva da solo, nel tuo browser. Niente account e niente
tracciamento. La lingua si cambia dal menu.

## Provalo sul tuo computer

Serve Node 22.18 o successivo.

```bash
npm install
npm run dev       # gioca su http://localhost:5173
npm test          # regole, mappa, storia, traduzioni e bilanciamento
npm run build     # un solo file: dist/index.html
```

## Licenza

- **Codice:** [MIT](LICENSE). Usalo per qualsiasi cosa, mantenendo la nota di copyright.
- **Storia, testi, grafica e documentazione:** [CC BY-NC-SA 4.0](LICENSE-CONTENT.md). Puoi condividerli e adattarli citando
  l'autore e con la stessa licenza, ma non a scopo commerciale.

La struttura del codice, le lezioni di game design e i crediti sono nel [README in inglese](README.md).
