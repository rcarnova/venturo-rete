/**
 * La proposta mostrata in chat è anche lo stato del bot: alla conferma si rileggono i campi
 * dal testo del messaggio, quindi si scrive esattamente ciò che la persona ha visto e non
 * serve un database. Ogni campo occupa una sola riga.
 */
import { STATI, type Modifiche, type Scheda, type Stato } from "./rete";

const ETICHETTE = {
  contatto: "Ultimo contatto: ",
  stato: "Stato: ",
  passo: "Prossimo passo: ",
  entro: "Entro: ",
  nota: "Nota: ",
} as const;

const DA_DEFINIRE = "da definire";

export const DOMANDA = "Aggiorno la scheda?";
export const DOMANDA_SCELTA = "Quale scheda aggiorno?";

const unaRiga = (s: string | null, max: number) => {
  const pulito = (s ?? "").replace(/\s+/g, " ").trim();
  return pulito.length > max ? `${pulito.slice(0, max - 1)}…` : pulito || null;
};

export function dataValida(s: string | null): string | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().startsWith(s) ? s : null;
}

const inItaliano = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
const inIso = (it: string) => dataValida(it.split("/").reverse().join("-"));

export const nomeScheda = (s: Scheda) => (s.azienda ? `${s.nome} (${s.azienda})` : s.nome);

export function pulisci(
  a: {
    data_contatto: string | null;
    stato: Stato | null;
    prossimo_passo: string | null;
    data_prossimo_passo: string | null;
    nota: string | null;
  },
  oggi: string
): Modifiche {
  const contatto = dataValida(a.data_contatto);
  const passo = unaRiga(a.prossimo_passo, 300);
  const entro = dataValida(a.data_prossimo_passo);
  return {
    ultimoContatto: contatto && contatto <= oggi ? contatto : null,
    stato: a.stato,
    prossimoPasso: passo,
    // Un passo nuovo senza data non deve ereditare la scadenza di quello vecchio.
    entro: entro ?? (passo ? null : undefined),
    nota: unaRiga(a.nota, 1500),
  };
}

/** Restituisce null se non c'è niente da cambiare. */
export function scriviProposta(persona: string, candidate: Scheda[], m: Modifiche): string | null {
  const unica = candidate.length === 1 ? candidate[0] : null;
  const righe: string[] = [];

  if (m.ultimoContatto && !(unica?.ultimoContatto && unica.ultimoContatto.slice(0, 10) >= m.ultimoContatto)) {
    righe.push(ETICHETTE.contatto + inItaliano(m.ultimoContatto));
  }
  if (m.stato && m.stato !== unica?.stato) {
    righe.push(ETICHETTE.stato + (unica?.stato ? `${unica.stato} → ` : "") + m.stato);
  }
  if (m.prossimoPasso) righe.push(ETICHETTE.passo + m.prossimoPasso);
  if (m.entro !== undefined) {
    righe.push(ETICHETTE.entro + (m.entro ? inItaliano(m.entro) : DA_DEFINIRE));
  }
  if (m.prossimoPasso && unica?.prossimoPasso && unica.prossimoPasso !== m.prossimoPasso) {
    righe.push(`(sostituisce: ${unaRiga(unica.prossimoPasso, 300)})`);
  }
  if (m.nota) righe.push(ETICHETTE.nota + m.nota);
  if (righe.length === 0) return null;

  const titolo = unica ? nomeScheda(unica) : unaRiga(persona, 100);
  return [`📇 ${titolo}`, "", ...righe, "", unica ? DOMANDA : DOMANDA_SCELTA].join("\n");
}

export function rileggiProposta(testo: string): Modifiche {
  const righe = testo.split("\n");
  const campo = (etichetta: string) =>
    righe.find((r) => r.startsWith(etichetta))?.slice(etichetta.length).trim() || null;

  const contatto = campo(ETICHETTE.contatto);
  const stato = campo(ETICHETTE.stato)?.split("→").pop()?.trim();
  const entro = campo(ETICHETTE.entro);
  return {
    ultimoContatto: contatto ? inIso(contatto) : null,
    stato: STATI.find((s) => s === stato) ?? null,
    prossimoPasso: campo(ETICHETTE.passo),
    entro: entro === null ? undefined : entro === DA_DEFINIRE ? null : inIso(entro) ?? undefined,
    nota: campo(ETICHETTE.nota),
  };
}

/** Il testo della proposta senza la domanda finale, per aggiungere l'esito. */
export const senzaDomanda = (testo: string) =>
  testo.replace(new RegExp(`\\n*(${[DOMANDA, DOMANDA_SCELTA].map((d) => d.replace("?", "\\?")).join("|")})$`), "");
