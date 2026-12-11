# Lunch Break

Mini app per Amazfit Balance 3. Imposti la durata della pausa e una sequenza di sveglie. Per esempio, una pausa da 60 minuti con tappe da 30, 10 e 10 minuti avvisa dopo 30, 40 e 50 minuti, poi alla fine dell’ora.

**Versione 0.6.2.** Ogni avviso richiede **OK, visto**. Il countdown continua durante l’attesa. L’app conserva le durate sul dispositivo.

## Installare sul Balance 3

Apri un terminale nella cartella del repository, dove si trova `app.json`. Con Node.js 20 e npm disponibili, esegui:

```powershell
npx.cmd --yes --package=@zeppos/zeus-cli@1.10.2 zeus preview -t "Amazfit Balance 3"
```

Su macOS e Linux usa `npx` al posto di `npx.cmd`. Se Zeus chiede di accedere, completa il login. Scansiona il QR dalla **modalità sviluppatore** dell’app Zepp.

Per l’anteprima su rete locale, aggiungi `--local` al comando e tieni il terminale aperto durante l’installazione. In questa modalità il telefono deve raggiungere il PC sulla rete.

## Scorciatoie sul polso

- **Scheda rapida.** Dal quadrante scorri verso l’alto, raggiungi il fondo delle schede, premi **Modifica** e aggiungi **Lunch Break** se compare tra le schede disponibili. Tocca la scheda per aprire l’app. Durante la pausa mostra il conto alla rovescia.
- **Tasto fisico.** Vai in **Impostazioni → Preferenze → Tasti di scelta rapida**, scegli un gesto come la pressione lunga di **SEL** e seleziona **Lunch Break** se il firmware la propone tra le app assegnabili. Il tasto apre l’app, dove trovi **Avvia**.

I nomi dei menu possono variare con la lingua del firmware. La disponibilità delle scorciatoie di un’app installata in anteprima va verificata sul Balance 3.

## Uso e prima prova

L’app parte con 60 minuti totali e tappe da 30, 10 e 10 minuti. Gli avvisi scattano a 30, 40 e 50 minuti. A 60 minuti arriva **Time’s up!**. Se una tappa scade nello stesso istante della pausa, ricevi un solo avviso finale.

La prima riga, più grande, mostra il **Totale** della pausa. Le righe più piccole indicano quanti minuti passano dall’avvio prima che ciascuna sveglia suoni. Nell’editor regoli la durata della singola tappa e vedi aggiornarsi il momento in cui suonerà.

Tocca **Totale** per cambiare la durata oppure tocca una sveglia per modificarla o eliminarla. Con **+ Sveglia** aggiungi una durata in coda. Puoi regolare i minuti con la corona, scorrendo sul display o usando i pulsanti −1 / +1 e −10 / +10. La lista scorre se ci sono più di tre sveglie.

Dopo **Avvia**, le sveglie partono in sequenza dall’alto verso il basso. Ogni durata parte alla scadenza della precedente. **Interrompi** termina la sessione e annulla gli avvisi rimanenti.

Al primo **Avvia**, autorizza il servizio in background se Zepp OS te lo chiede. Il servizio richiede una vibrazione sostenuta da tre secondi e la rinnova prima della scadenza, fino a **OK, visto**, anche al finale. La resa al polso dipende da come il firmware rinnova il comando al motore. Dal quadrante, tocca **Apri avviso** nella notifica oppure apri Lunch Break dalla scorciatoia. Il timer continua durante l’attesa. Se scatta una nuova sveglia mentre stai già confermando, compare l’avviso più recente.

Se il servizio in background non è disponibile, la schermata di conferma indica **Solo richiami brevi** e restano attivi gli avvisi brevi con i richiami periodici. **Totale → Test vibrazione** riproduce un campione della stessa modalità, della durata di tre secondi se supportata.

Per provare il nuovo comportamento, imposta 2 minuti totali con una sveglia da 1 minuto. Avvia la pausa, torna al quadrante e lascia spegnere lo schermo. Lascia vibrare per qualche secondo, premi **OK, visto** e controlla che si fermi subito. Ripeti la conferma al finale.

## Ricompilare

```sh
npx --yes --package=@zeppos/zeus-cli@1.10.2 zeus build -t "Amazfit Balance 3"
```

La build per il dispositivo viene scritta in `dist/`.
