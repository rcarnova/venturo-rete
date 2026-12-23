import { Client } from "@notionhq/client";
import { FIRME, MAX_NOTA, MAX_PASSO, STATI, type Modifiche, type Scheda } from "./rete-tipi";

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
    ultimoContatto: p["Ultimo Contatto"]?.date?.start?.slice(0, 10) ?? null,
    prossimoPasso: testo(p["Next Action"]),
    entro: p["Data Next Action"]?.date?.start?.slice(0, 10) ?? null,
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

/** Una pagina restituisce al massimo 25 frammenti per campo: oltre, vanno letti a parte per non perderli. */
async function leggiNote(page: any): Promise<any[]> {
  const prop = page.properties["Note Relazione"];
  if (prop.rich_text.length < 25) return prop.rich_text;
  const note: any[] = [];
  let cursor: string | undefined;
  do {
    const r: any = await notion().pages.properties.retrieve({
      page_id: page.id,
      property_id: prop.id,
      page_size: 100,
      start_cursor: cursor,
    });
    note.push(...r.results.map((x: any) => x.rich_text));
    cursor = r.has_more ? r.next_cursor : undefined;
  } while (cursor);
  return note;
}

function aggiungiRiga(note: any[], riga: string): any[] {
  const frammenti = note.map(riscrivibile);
  const ultimo = frammenti[frammenti.length - 1];
  const testoSemplice =
    ultimo?.type === "text" &&
    !ultimo.text.link &&
    Object.values(ultimo.annotations ?? {}).every((v) => v === false || v === "default");
  // Si allunga l'ultimo frammento quando si può: Notion ne accetta al massimo 100 per campo.
  if (testoSemplice && ultimo.text.content.length + riga.length + 1 <= 2000) {
    ultimo.text = { content: `${ultimo.text.content}\n${riga}` };
    return frammenti;
  }
  return [...frammenti, { type: "text", text: { content: (note.length ? "\n" : "") + riga } }];
}

export async function aggiornaScheda({ id, firma, ...m }: Modifiche): Promise<void> {
  const page: any = await notion().pages.retrieve({ page_id: id });
  if (soloId(page.parent?.database_id ?? "") !== soloId(databaseId())) {
    throw new Error("La pagina non appartiene alla Rete Venturo");
  }
  const scheda = leggiScheda(page);
  const properties: Record<string, any> = {};

  // Un contatto più vecchio di quello già registrato non riporta indietro la data.
  if (m.contatto && m.contatto > (scheda.ultimoContatto ?? "")) {
    properties["Ultimo Contatto"] = { date: { start: m.contatto } };
  }
  if (m.stato) properties["Stato Lavorazione"] = { select: { name: m.stato } };
  if (m.prossimoPasso !== undefined) {
    properties["Next Action"] = {
      rich_text: m.prossimoPasso ? [{ type: "text", text: { content: m.prossimoPasso } }] : [],
    };
  }
  if (m.entro !== undefined) {
    properties["Data Next Action"] = { date: m.entro ? { start: m.entro } : null };
  }
  if (m.nota) {
    const [a, mm, g] = (m.contatto ?? oggiInItalia()).split("-");
    const riga = `${g}/${mm}/${a} (${firma}): ${m.nota}`;
    const note = await leggiNote(page);
    // Un secondo invio dopo un errore di rete non deve duplicare la nota.
    if (!testo({ rich_text: note }).includes(riga)) {
      properties["Note Relazione"] = { rich_text: aggiungiRiga(note, riga) };
    }
  }

  if (Object.keys(properties).length > 0) {
    await notion().pages.update({ page_id: id, properties });
  }
}

export const oggiInItalia = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());

export const data = (v: unknown): v is string => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().startsWith(v);
};

/** Controlla ciò che arriva dal browser. Restituisce un testo d'errore se qualcosa non va. */
export function leggiModifiche(b: any): Modifiche | string {
  if (typeof b?.id !== "string" || !/^[0-9a-f]{32}$/.test(b.id)) return "Scheda non valida.";
  if (!FIRME.includes(b.firma)) return "Scegli chi sta scrivendo.";
  if (b.contatto !== undefined && (!data(b.contatto) || b.contatto > oggiInItalia())) {
    return "La data del contatto non può essere nel futuro.";
  }
  if (b.stato !== undefined && !STATI.includes(b.stato)) return "Stato non valido.";
  if (b.entro !== undefined && b.entro !== null && !data(b.entro)) return "Data del prossimo passo non valida.";
  if (b.prossimoPasso !== undefined && (typeof b.prossimoPasso !== "string" || b.prossimoPasso.length > MAX_PASSO)) {
    return "Prossimo passo troppo lungo.";
  }
  if (b.nota !== undefined && (typeof b.nota !== "string" || b.nota.length > MAX_NOTA)) return "Nota troppo lunga.";
  return {
    id: b.id,
    firma: b.firma,
    contatto: b.contatto,
    stato: b.stato,
    prossimoPasso: b.prossimoPasso?.trim(),
    entro: b.entro,
    nota: b.nota?.trim(),
  };
}
