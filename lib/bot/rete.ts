import { Client } from "@notionhq/client";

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
}

export interface Modifiche {
  ultimoContatto: string | null;
  stato: Stato | null;
  prossimoPasso: string | null;
  /** undefined: non toccare. null: svuotare, perché il nuovo passo non ha ancora una data. */
  entro: string | null | undefined;
  nota: string | null;
}

/** Limite dell'API Notion per un singolo frammento di testo. */
const MAX_TESTO = 2000;

let client: Client | null = null;

function notion(): Client {
  if (!client) {
    if (!process.env.NOTION_TOKEN) throw new Error("NOTION_TOKEN non configurato");
    client = new Client({
      auth: process.env.NOTION_TOKEN,
      // Il client usa node-fetch per default: con fetch nativo si evita la cache di Next.
      fetch: ((url: string, init: RequestInit) =>
        fetch(url, { ...init, cache: "no-store" })) as any,
    });
  }
  return client;
}

function databaseId(): string {
  const id = process.env.NOTION_DATABASE_ID;
  if (!id) throw new Error("NOTION_DATABASE_ID non configurato");
  return id;
}

const soloId = (id: string) => id.replace(/-/g, "").toLowerCase();

const testo = (prop: any): string =>
  ((prop?.title ?? prop?.rich_text ?? []) as any[]).map((t) => t.plain_text).join("").trim();

function leggiScheda(page: any): Scheda {
  const p = page.properties ?? {};
  return {
    id: soloId(page.id),
    nome: testo(p.Nome) || "(senza nome)",
    azienda: testo(p.Azienda),
    stato: p["Stato Lavorazione"]?.select?.name ?? null,
    ultimoContatto: p["Ultimo Contatto"]?.date?.start ?? null,
    prossimoPasso: testo(p["Next Action"]),
  };
}

export async function leggiSchede(): Promise<Scheda[]> {
  const schede: Scheda[] = [];
  let cursor: string | undefined;
  do {
    const r: any = await notion().databases.query({
      database_id: databaseId(),
      page_size: 100,
      start_cursor: cursor,
    });
    schede.push(...r.results.map(leggiScheda));
    cursor = r.has_more ? r.next_cursor : undefined;
  } while (cursor);
  return schede;
}

/** Un frammento letto da Notion contiene campi che in scrittura non sono ammessi. */
function riscrivibile({ plain_text, href, ...frammento }: any) {
  return frammento;
}

export async function aggiornaScheda(
  pageId: string,
  m: Modifiche,
  firma: string,
  oggi: string
): Promise<Scheda> {
  const page: any = await notion().pages.retrieve({ page_id: pageId });
  if (soloId(page.parent?.database_id ?? "") !== soloId(databaseId())) {
    throw new Error("La pagina non appartiene alla Rete Venturo");
  }
  const scheda = leggiScheda(page);
  const properties: Record<string, any> = {};

  if (m.ultimoContatto && m.ultimoContatto > (scheda.ultimoContatto ?? "").slice(0, 10)) {
    properties["Ultimo Contatto"] = { date: { start: m.ultimoContatto } };
  }
  if (m.stato) properties["Stato Lavorazione"] = { select: { name: m.stato } };
  if (m.prossimoPasso) {
    properties["Next Action"] = { rich_text: [{ type: "text", text: { content: m.prossimoPasso } }] };
  }
  if (m.entro !== undefined) {
    properties["Data Next Action"] = { date: m.entro ? { start: m.entro } : null };
  }
  if (m.nota) {
    const [a, mm, g] = (m.ultimoContatto ?? oggi).split("-");
    const riga = `${g}/${mm}/${a} (${firma}): ${m.nota}`;
    const note = page.properties["Note Relazione"]?.rich_text ?? [];
    // Un doppio tocco su "Aggiorna" non deve duplicare la nota.
    if (!testo({ rich_text: note }).includes(riga)) {
      const prefisso = note.length ? "\n" : "";
      properties["Note Relazione"] = {
        rich_text: [
          ...note.map(riscrivibile),
          { type: "text", text: { content: (prefisso + riga).slice(0, MAX_TESTO) } },
        ],
      };
    }
  }

  if (Object.keys(properties).length > 0) {
    await notion().pages.update({ page_id: pageId, properties });
  }
  return scheda;
}
