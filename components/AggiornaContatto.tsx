"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMicrofono } from "@/lib/useMicrofono";
import { FIRME, MAX_NOTA, MAX_PASSO, MAX_RACCONTO, STATI, type Bozza, type Firma, type Scheda } from "@/lib/rete-tipi";

const CHIAVE_FIRMA = "rete-firma";
const CHIAVE_RACCONTO = "rete-racconto";

const campo =
  "w-full rounded-lg border border-venturo-border bg-venturo-deep px-4 py-3 text-base text-venturo-star placeholder:text-venturo-starDim focus:border-venturo-neon focus:outline-none [color-scheme:dark]";
const etichetta = "mb-2 block text-sm text-venturo-starDim";

const senzaAccenti = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const inItaliano = (iso: string) => iso.split("-").reverse().join("/");
const oggi = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());

export default function AggiornaContatto() {
  const [schede, setSchede] = useState<Scheda[] | null>(null);
  const [errore, setErrore] = useState("");
  const [salvata, setSalvata] = useState("");
  const [cerca, setCerca] = useState("");
  const [scelta, setScelta] = useState<Scheda | null>(null);
  const [firma, setFirma] = useState<Firma | null>(null);
  const [raccontoAttivo, setRaccontoAttivo] = useState(false);
  const [racconto, setRacconto] = useState("");
  const [leggo, setLeggo] = useState(false);
  const [erroreRacconto, setErroreRacconto] = useState("");
  // Un racconto può parlare di più persone: si controllano e si salvano una alla volta.
  const [bozze, setBozze] = useState<Bozza[]>([]);
  const bozza = bozze[0] as Bozza | undefined;

  function scriviRacconto(testo: string) {
    setRacconto(testo);
    // Il testo dettato non deve andare perso se la pagina si ricarica o l'accesso scade.
    sessionStorage.setItem(CHIAVE_RACCONTO, testo);
  }

  const microfono = useMicrofono((testo) => scriviRacconto(testo.slice(0, MAX_RACCONTO)));

  function mostraBozze(nuove: Bozza[]) {
    setBozze(nuove);
    setCerca("");
    const sicura = nuove[0]?.schede.length === 1 ? nuove[0].schede[0] : null;
    setScelta(schede?.find((s) => s.id === sicura) ?? null);
  }

  async function leggiRacconto(e: React.FormEvent) {
    e.preventDefault();
    microfono.chiudi();
    setLeggo(true);
    setErroreRacconto("");
    setSalvata("");
    try {
      const r = await fetch("/api/rete/racconto", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ racconto }),
      });
      if (r.status === 401) {
        window.location.href = "/login?da=/aggiorna";
        return;
      }
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) setErroreRacconto(corpo.error ?? "Non sono riuscito a leggere il racconto. Riprova, o compila a mano.");
      else if (corpo.bozze.length === 0) setErroreRacconto("Non ho capito di chi parli. Aggiungi il nome, o cerca la scheda qui sotto.");
      else mostraBozze(corpo.bozze);
    } catch {
      setErroreRacconto("Connessione interrotta. Il testo è ancora qui: riprova.");
    } finally {
      setLeggo(false);
    }
  }

  async function carica() {
    setErrore("");
    try {
      const r = await fetch("/api/rete", { cache: "no-store" });
      if (r.status === 401) {
        window.location.href = "/login?da=/aggiorna";
        return;
      }
      const corpo = await r.json();
      if (!r.ok) throw new Error(corpo.error);
      setSchede(corpo.schede);
      setRaccontoAttivo(corpo.racconto === true);
    } catch (e) {
      setErrore(e instanceof Error && !(e instanceof TypeError) && !(e instanceof SyntaxError) ? e.message : "Non riesco a leggere la Rete. Controlla la connessione.");
    }
  }

  useEffect(() => {
    const ricordata = localStorage.getItem(CHIAVE_FIRMA);
    setFirma(FIRME.find((f) => f === ricordata) ?? null);
    setRacconto(sessionStorage.getItem(CHIAVE_RACCONTO) ?? "");
    carica();
  }, []);

  const trovate = useMemo(() => {
    const parole = senzaAccenti(cerca).split(/\s+/).filter(Boolean);
    if (!schede || parole.length === 0) return [];
    return schede
      .filter((s) => {
        const testo = senzaAccenti(`${s.nome} ${s.azienda}`);
        return parole.every((p) => testo.includes(p));
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, "it"))
      .slice(0, 12);
  }, [schede, cerca]);

  const conferma = salvata && (
    <p role="status" className="mb-5 rounded-lg border border-venturo-neon px-4 py-3">
      Scheda di {salvata} aggiornata.
    </p>
  );

  if (scelta) {
    return (
      <>
        {conferma}
        <Modulo
          key={`${scelta.id}-${bozze.length}`}
          scheda={scelta}
          bozza={bozza}
          firma={firma}
          onFirma={(f) => {
            setFirma(f);
            localStorage.setItem(CHIAVE_FIRMA, f);
          }}
          onIndietro={() => setScelta(null)}
          onSalvata={() => {
            setSalvata(scelta.nome);
            if (bozza) scriviRacconto("");
            mostraBozze(bozze.slice(1));
            carica();
          }}
        />
      </>
    );
  }

  const possibili = bozza && !cerca.trim() ? schede?.filter((s) => bozza.schede.includes(s.id)) ?? [] : trovate;

  return (
    <div>
      {conferma}
      {bozza ? (
        <div className="mb-6">
          <button
            type="button"
            onClick={() => mostraBozze(bozze.slice(1))}
            className="mb-4 py-2 text-sm text-venturo-starDim underline underline-offset-4"
          >
            {bozze.length > 1 || !racconto ? "Salta questa persona" : "Torna al racconto"}
          </button>
          <h2 className="text-xl font-semibold">Chi è {bozza.persona}?</h2>
          <p className="mt-1 text-sm text-venturo-starDim">
            {bozza.schede.length > 0
              ? "Scegli qui sotto la scheda giusta, o cercane un'altra. Quello che hai raccontato resta."
              : "Non trovo la scheda. Cercala qui sotto: quello che hai raccontato resta."}
          </p>
        </div>
      ) : (
        raccontoAttivo && (
          <form onSubmit={leggiRacconto} className="mb-8 border-b border-venturo-border pb-8">
            <label htmlFor="racconto" className="mb-3 block text-lg">
              Racconta com&apos;è andata
            </label>
            <textarea
              id="racconto"
              rows={5}
              maxLength={MAX_RACCONTO}
              placeholder={`${microfono.disponibile ? "Tocca Parla" : "Tocca il microfono della tastiera"} e di' chi hai sentito, cosa vi siete detti e cosa farai.`}
              readOnly={microfono.ascolto}
              aria-describedby="racconto-nota"
              value={racconto}
              onChange={(e) => scriviRacconto(e.target.value)}
              className={campo}
            />
            {microfono.disponibile && (
              <button
                type="button"
                disabled={leggo}
                onClick={() => {
                  setErroreRacconto("");
                  if (microfono.ascolto) microfono.ferma();
                  else microfono.parla(racconto);
                }}
                className={`mt-3 flex w-full items-center justify-center gap-3 rounded-lg border px-4 py-4 font-semibold disabled:opacity-50 ${
                  microfono.ascolto ? "border-venturo-neon text-venturo-neon" : "border-venturo-border"
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className={`h-5 w-5 ${microfono.ascolto ? "motion-safe:animate-pulse" : ""}`}
                >
                  <rect x="9" y="2" width="6" height="12" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
                </svg>
                {microfono.ascolto ? "Ti ascolto, tocca per finire" : "Parla"}
              </button>
            )}
            <p role="status" className={microfono.avviso ? "mt-3 text-sm" : "sr-only"}>
              {microfono.avviso}
            </p>
            <p id="racconto-nota" className="mt-3 text-sm text-venturo-starDim">
              Claude legge il testo e l&apos;elenco dei contatti, poi compila la scheda. Prima di salvare la controlli tu.
              {microfono.disponibile && " Con Parla, la voce la trascrive il browser: Apple su Safari, Google su Chrome."}
            </p>
            {erroreRacconto && (
              <p role="alert" className="mt-4 rounded-lg border border-cluster-welfare px-4 py-3">
                {erroreRacconto}
              </p>
            )}
            <button
              disabled={leggo || !racconto.trim()}
              className="mt-4 w-full rounded-lg bg-venturo-neon px-4 py-4 font-semibold text-venturo-ink disabled:opacity-50"
            >
              {leggo ? "Leggo, qualche secondo…" : "Compila la scheda"}
            </button>
          </form>
        )
      )}
      <label htmlFor="cerca" className="mb-3 block text-lg">
        {bozza ? "Cerca tra tutti i contatti" : raccontoAttivo ? "Oppure cerca e compila a mano" : "Chi hai sentito?"}
      </label>
      <input
        id="cerca"
        type="search"
        autoComplete="off"
        autoCorrect="off"
        placeholder="Nome o azienda"
        value={cerca}
        onChange={(e) => {
          setCerca(e.target.value);
          setSalvata("");
        }}
        className={campo}
      />
      {errore ? (
        <div role="alert" className="mt-5">
          <p>{errore}</p>
          <button onClick={carica} className="mt-3 py-2 underline underline-offset-4">
            Riprova
          </button>
        </div>
      ) : !schede ? (
        <p className="mt-5 text-venturo-starDim">Carico i contatti…</p>
      ) : cerca.trim() && trovate.length === 0 ? (
        <p className="mt-5 text-venturo-starDim">
          Nessun contatto con questo nome. Le schede nuove si creano su Notion.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-venturo-border">
          {possibili.map((s) => (
            <li key={s.id}>
              <button onClick={() => setScelta(s)} className="w-full py-3 text-left">
                <span className="block">{s.nome}</span>
                {s.azienda && <span className="block text-sm text-venturo-starDim">{s.azienda}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface ModuloProps {
  scheda: Scheda;
  bozza?: Bozza;
  firma: Firma | null;
  onFirma: (f: Firma) => void;
  onIndietro: () => void;
  onSalvata: () => void;
}

function Modulo({ scheda, bozza, firma, onFirma, onIndietro, onSalvata }: ModuloProps) {
  const [nota, setNota] = useState(bozza?.nota ?? "");
  const [contatto, setContatto] = useState(bozza ? bozza.contatto ?? "" : oggi());
  const [stato, setStato] = useState(bozza?.stato ?? scheda.stato ?? "");
  const [passo, setPasso] = useState(bozza?.prossimoPasso ?? scheda.prossimoPasso);
  // La vecchia scadenza non vale per un prossimo passo nuovo.
  const [entro, setEntro] = useState(bozza?.entro ?? (bozza?.prossimoPasso ? "" : scheda.entro ?? ""));
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState("");
  const titolo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    titolo.current?.focus();
  }, []);

  const scritto =
    nota.trim() !== "" ||
    stato !== (scheda.stato ?? "") ||
    passo !== scheda.prossimoPasso ||
    entro !== (scheda.entro ?? "");

  async function salva(e: React.FormEvent) {
    e.preventDefault();
    if (!firma) return setErrore("Scegli chi sta scrivendo.");
    setInvio(true);
    setErrore("");
    try {
      const r = await fetch("/api/rete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: scheda.id,
          firma,
          ...(contatto && { contatto }),
          ...(nota.trim() && { nota }),
          ...(stato && stato !== scheda.stato && { stato }),
          ...(passo !== scheda.prossimoPasso && { prossimoPasso: passo }),
          ...(entro !== (scheda.entro ?? "") && { entro: entro || null }),
        }),
      });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErrore(corpo.error ?? "Non ho salvato. Riprova.");
        return;
      }
      onSalvata();
    } catch {
      setErrore("Connessione interrotta: non so se ho salvato. Riprova, la nota non si duplica.");
    } finally {
      setInvio(false);
    }
  }

  return (
    <form onSubmit={salva}>
      <button
        type="button"
        onClick={() => {
          if (!scritto || window.confirm("Esci senza salvare?")) onIndietro();
        }}
        className="mb-4 py-2 text-sm text-venturo-starDim underline underline-offset-4"
      >
        Cambia contatto
      </button>
      <h2 ref={titolo} tabIndex={-1} className="text-xl font-semibold outline-none">
        {scheda.nome}
      </h2>
      <p className="mb-6 mt-1 text-sm text-venturo-starDim">
        {[scheda.azienda, scheda.ultimoContatto && `ultimo contatto ${inItaliano(scheda.ultimoContatto)}`]
          .filter(Boolean)
          .join(", ")}
      </p>

      <div className="space-y-5">
        <div>
          <label htmlFor="nota" className={etichetta}>
            Com&apos;è andata?
          </label>
          <textarea
            id="nota"
            rows={5}
            maxLength={MAX_NOTA}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            className={campo}
          />
        </div>
        <div>
          <label htmlFor="contatto" className={etichetta}>
            Quando vi siete sentiti (vuoto se non vi siete sentiti)
          </label>
          <input
            id="contatto"
            type="date"
            max={oggi()}
            value={contatto}
            onChange={(e) => setContatto(e.target.value)}
            className={campo}
          />
        </div>
        <div>
          <label htmlFor="passo" className={etichetta}>
            Prossimo passo
          </label>
          <textarea
            id="passo"
            rows={2}
            maxLength={MAX_PASSO}
            value={passo}
            onChange={(e) => setPasso(e.target.value)}
            className={campo}
          />
          {bozza && scheda.prossimoPasso && passo !== scheda.prossimoPasso && <p className="mt-2 text-sm text-venturo-starDim">Ora su Notion: {scheda.prossimoPasso}</p>}
        </div>
        <div>
          <label htmlFor="entro" className={etichetta}>
            Entro quando
          </label>
          <input id="entro" type="date" value={entro} onChange={(e) => setEntro(e.target.value)} className={campo} />
          {bozza && scheda.entro && entro !== scheda.entro && <p className="mt-2 text-sm text-venturo-starDim">Ora su Notion: {inItaliano(scheda.entro)}</p>}
        </div>
        <div>
          <label htmlFor="stato" className={etichetta}>
            Stato
          </label>
          <select id="stato" value={stato} onChange={(e) => setStato(e.target.value)} className={campo}>
            {!scheda.stato && <option value="">Nessuno</option>}
            {STATI.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {bozza && scheda.stato && stato !== scheda.stato && <p className="mt-2 text-sm text-venturo-starDim">Ora su Notion: {scheda.stato}</p>}
        </div>
        <fieldset>
          <legend className={etichetta}>Chi scrive</legend>
          <div className="grid grid-cols-2 gap-3">
            {FIRME.map((f) => (
              <label
                key={f}
                className={`cursor-pointer rounded-lg border px-4 py-3 text-center focus-within:ring-2 focus-within:ring-venturo-neon ${
                  firma === f ? "border-venturo-neon text-venturo-neon" : "border-venturo-border"
                }`}
              >
                <input
                  type="radio"
                  name="firma"
                  className="sr-only"
                  checked={firma === f}
                  onChange={() => {
                    onFirma(f);
                    setErrore("");
                  }}
                />
                {f}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {errore && (
        <p role="alert" className="mt-5 rounded-lg border border-cluster-welfare px-4 py-3">
          {errore}
        </p>
      )}
      <button
        disabled={invio || (!scritto && !contatto)}
        className="mt-6 w-full rounded-lg bg-venturo-neon px-4 py-4 font-semibold text-venturo-ink disabled:opacity-50"
      >
        {invio ? "Salvo…" : "Salva su Notion"}
      </button>
    </form>
  );
}
