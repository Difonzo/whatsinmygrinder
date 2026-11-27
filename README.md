# whatsinmygrinder

Un diario personale per tenere traccia dei caffè assaggiati: classifiche, statistiche, filtri e schede dettagliate. I dati sono file JSON versionati nel repository; non servono database o account.

> Le schermate qui sotto sono anteprime illustrative con **dati inventati**. Non mostrano l’archivio personale.

## Schermate

### Classifica

![Anteprima della classifica con dati fittizi](docs/screenshots/classifica.svg)

### Archivio

![Anteprima dell’archivio e dei filtri con dati fittizi](docs/screenshots/archivio.svg)

## Avvio locale

Requisiti: Node.js 20 o superiore.

```bash
npm ci
npm run dev
```

Apri l’indirizzo mostrato da Vite (di norma `http://localhost:5173`).

## Funzionalità

- **Classifica:** statistiche essenziali, caffè con il voto più alto e assaggi recenti.
- **Archivio:** ricerca, filtri combinabili e ordinamento.
- **Scheda caffè:** dettagli, note, estrazioni e link al negozio; si può condividere tramite URL.
- **Temi:** palette scura calda e tema chiaro.
- **Editor locale:** disponibile solo in `npm run dev`; consente di modificare o aggiungere schede JSON e importare dettagli da un URL Kofio.

## Dati

I record sono conservati in `data/coffees/*.json`. Il nome del file è lo slug del caffè e i JSON sono l’unica fonte dei dati. L’Editor locale salva direttamente in questa cartella; controlla le modifiche con Git prima di committarle.

Il prezzo è conservato nei dati e modificabile nell’Editor, ma non viene mostrato nell’interfaccia pubblica.

## Build

```bash
npm run build
```

Gli asset statici pronti per la distribuzione vengono generati in `dist/`. Il repository include un workflow GitHub Actions per pubblicare `dist/` su GitHub Pages a ogni push su `main`. Per abilitarlo, seleziona **GitHub Actions** in **Settings → Pages → Build and deployment → Source**.

## Stack

Vite · Svelte 5 · TypeScript
