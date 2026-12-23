# Rete Venturo

Mappa stellare dei contatti che alimentano la rete di Venturo. Una web app Next.js che legge il database Notion "🪐 Rete Venturo" e visualizza i contatti come costellazioni raggruppate per cluster, con la posizione di ogni stella derivata da uno score di importanza relazionale.

La mappa è read-only: ogni stella espone un pannello con i dati della scheda Notion e un pulsante "Apri in Notion" per le modifiche.

## Cosa codifica la mappa

| Dimensione visiva | Proprietà Notion |
|---|---|
| Settore angolare | Cluster |
| Distanza dal centro | Score (più alto = più vicino a Venturo) |
| Dimensione della stella | Ruolo Strategico |
| Colore + alone giallo | Sa cosa fa Venturo |
| Bordo arancione | Data Next Action in ritardo |
| Bordo giallo tratteggiato | Data Next Action oggi |

Lo score di importanza è calcolato come:

```
score = peso(Ruolo Strategico) × peso(Temperatura) × peso(Sa cosa fa Venturo) × fattore(recenza)
```

Pesi correnti (in `lib/scoring.ts`):

| Proprietà | Valori |
|---|---|
| Ruolo Strategico | Cliente Potenziale 4 · Partner 3 · Referral 2 · Stakeholder 1 |
| Temperatura | Calda 2 · Tiepida 1 |
| Sa cosa fa Venturo | Chiaramente 1.5 · Vagamente 1 |
| Recenza Ultimo Contatto | < 30g: 1.2 · 30-90g: 1.0 · > 90g: 0.7 · vuoto: 0.8 |

Modificare i pesi significa modificare il file `lib/scoring.ts`. Il punteggio viene normalizzato 0-100.

## Setup locale

### 1. Notion: creare o riusare l'integration

Vai su https://www.notion.so/profile/integrations.

Se non hai già un'integration Venturo, creane una nuova. Copia il token (inizia con `secret_` o `ntn_`).

**Importante**: nella pagina del database "🪐 Rete Venturo" su Notion, clicca i tre puntini in alto a destra, poi "Connessioni" e aggiungi l'integration Venturo. Senza questo passaggio, l'app non vedrà nessun dato.

### 2. Variabili d'ambiente

Copia `.env.example` in `.env.local` e compila:

```bash
cp .env.example .env.local
```

```
NOTION_TOKEN=secret_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
NOTION_DATABASE_ID=32bb7da5ae7a804baa0de572fffcb03a
```

Utente e password della pagina di accesso (obbligatori in produzione):

```
BASIC_AUTH_USER=venturo
BASIC_AUTH_PASSWORD=una-password-non-banale
```

### 3. Installa e avvia

```bash
npm install
npm run dev
```

Apri http://localhost:3000.

## Convenzione sul campo Ultimo Contatto

`Ultimo Contatto` è un campo testuale in Notion. Per far funzionare il fattore di recenza, scrivi le date in uno di questi formati:

- `2026-04-12`
- `12/04/2026`
- `12-04-2026`

Se il campo è vuoto o in formato non riconosciuto, il fattore di recenza diventa 0.8 (penalità lieve).

In alternativa, puoi convertirlo a tipo Date in Notion e modificare `lib/notion.ts` (riga di `ultimoContatto`) usando `readDate` al posto di `readRichText`.

## Deploy su Vercel

1. Crea un repository GitHub privato e fai push del progetto.
2. Su Vercel, importa il repo.
3. In **Settings → Environment Variables** aggiungi `NOTION_TOKEN`, `NOTION_DATABASE_ID`, `BASIC_AUTH_USER` e `BASIC_AUTH_PASSWORD`.
4. Deploy.

Il rebuild automatico parte a ogni push. La cache lato server dura `NOTION_CACHE_TTL` secondi (default 300). Per forzare un refresh dal browser, usa il pulsante `↻ refresh` in alto a destra.

## Sicurezza

- `.env.local` è in `.gitignore`. Non committarlo mai.
- Se sospetti che il token Notion sia stato esposto (commit accidentale, condivisione in chat), vai immediatamente su https://www.notion.so/profile/integrations, rigenera il token e aggiorna `.env.local` e le env vars di Vercel.
- L'integration ha accesso solo ai database che le hai esplicitamente condiviso. Mantieni il principio del minimo privilegio: l'integration di questa app dovrebbe avere accesso solo a "Rete Venturo", non a tutto il workspace.
- L'accesso passa da `/login`: utente e password condivisi, sessione di 90 giorni in un cookie firmato. Cambiare la password chiude tutte le sessioni. Per dare accesso a persone esterne valutare account individuali.

## Aggiornare un contatto

`/aggiorna` è una pagina pensata per il telefono: si cerca un contatto, si scrive (o si detta) una nota e si salva su Notion. Aggiorna Ultimo Contatto, Stato Lavorazione, Next Action, Data Next Action e aggiunge una riga datata e firmata a Note Relazione. Tocca solo i campi modificati e non crea schede.

- Con `ANTHROPIC_API_KEY` compare "Racconta com'è andata": si detta un racconto libero e Claude riconosce la persona e riempie il modulo, da controllare prima di salvare. A Claude vanno il racconto e l'elenco di nomi, aziende e stati. Senza chiave il campo non compare e la compilazione a mano funziona come sempre.
- Il pulsante "Parla" usa il riconoscimento vocale del browser: nessuna chiave in più, l'audio va al servizio del browser (Apple su Safari, Google su Chrome) e mai al nostro server. Non compare dove il browser non lo supporta, per esempio Firefox o la pagina aperta come icona dalla Home dell'iPhone: lì resta il microfono della tastiera.
- L'integrazione Notion deve avere il permesso di aggiornare i contenuti, non solo di leggerli.
- In produzione l'app resta chiusa finché `BASIC_AUTH_USER` e `BASIC_AUTH_PASSWORD` non sono compilate.

## Struttura del progetto

```
venturo-rete/
├── app/
│   ├── layout.tsx              Layout root con fonts e bg scuro
│   ├── page.tsx                Pagina principale
│   ├── globals.css             Brand system Venturo
│   └── api/contacts/route.ts   GET /api/contacts (Notion + scoring)
├── components/
│   ├── ConstellationView.tsx   Orchestrator client-side
│   ├── Star.tsx                Singola stella SVG
│   ├── ContactPanel.tsx        Sidepanel del contatto
│   ├── FilterBar.tsx           Owner, stale, hot, refresh
│   └── Legend.tsx              Decodifica visiva
├── lib/
│   ├── types.ts                Tipi TS condivisi
│   ├── notion.ts               Client Notion + cache + mapping
│   ├── scoring.ts              Formula di importanza
│   └── geometry.ts             Posizionamento stelle nei settori
├── middleware.ts               Controllo della sessione
├── tailwind.config.ts          Palette Venturo
└── README.md
```

## Limiti noti e backlog

**Limiti V1**

- Read-only. Edit avviene in Notion.
- Cluster singolo per contatto (limite dello schema Notion attuale).
- Nessun grafo di connessioni tra persone (non c'è proprietà di relazione nel database).
- Posizionamento stelle deterministico ma non ottimizzato: in cluster molto popolati possono sovrapporsi.

**Idee per V2**

- Trasformare `Cluster` in multi-select in Notion. L'app può gestirla mostrando la persona nel settore di "peso" maggiore e indicando i settori secondari con piccoli archi.
- Aggiungere proprietà `Connesso a` (relazione interna al database) per disegnare le linee tra stelle. La mappa diventa un grafo.
- Vista alternativa "calendario": le stelle vengono distribuite lungo una timeline orizzontale in base alla `Data Next Action`.
- Quick-log "Ho parlato con X oggi" che aggiorna `Ultimo Contatto` via API Notion (questo richiede passare da read-only a read-write).
- Export PDF della mappa per i meeting con Massimo.

## Modifica della formula

Aprire `lib/scoring.ts`, modificare le tre tabelle `ROLE_WEIGHT`, `TEMP_WEIGHT`, `AWARENESS_WEIGHT`, e/o la funzione `recencyFactor`. Il valore `SCORE_MAX` è il prodotto dei pesi massimi; aggiornalo coerentemente per mantenere lo score normalizzato 0-100.

## Comando manuale: refresh forzato

```
GET /api/contacts?refresh=1
```

Bypassa la cache lato server. Utile per debug o per script di sincronizzazione.
