/** Condivisi tra la pagina e il server: qui niente codice che usa il token Notion. */

export const FIRME = ["Ros", "Massimo"] as const;
export type Firma = (typeof FIRME)[number];

/** Un frammento di testo su Notion arriva a 2000 caratteri, data e firma comprese. */
export const MAX_NOTA = 1900;
export const MAX_PASSO = 1900;
export const MAX_RACCONTO = 6000;

export const STATI = [
  "Da qualificare",
  "Da attivare",
  "Contattato",
  "Attesa risposta",
  "Call fissata",
  "Call fatta",
  "Intro richiesta",
  "Intro ottenuta",
  "Mauro attivato",
  "Proposta inviata",
  "Follow-up",
  "Nurture",
  "Park",
  "Chiuso non ora",
  "Opportunità in corso",
] as const;

export type Stato = (typeof STATI)[number];

export interface Scheda {
  id: string;
  nome: string;
  azienda: string;
  stato: string | null;
  ultimoContatto: string | null;
  prossimoPasso: string;
  entro: string | null;
}

/** I campi assenti non vengono toccati. */
export interface Modifiche {
  id: string;
  firma: Firma;
  contatto?: string;
  stato?: Stato;
  prossimoPasso?: string;
  /** null svuota la data. */
  entro?: string | null;
  nota?: string;
}

/** Quello che Claude ha capito di un racconto: riempie il modulo, non viene salvato da solo. */
export interface Bozza {
  persona: string;
  /** Id delle schede possibili, la più probabile per prima. */
  schede: string[];
  contatto: string | null;
  stato: Stato | null;
  prossimoPasso: string | null;
  entro: string | null;
  nota: string;
}
