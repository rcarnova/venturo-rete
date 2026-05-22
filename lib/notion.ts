import { Client } from "@notionhq/client";
import type {
  Contact,
  Cluster,
  StrategicRole,
  Temperature,
  Awareness,
  Owner,
} from "./types";

let cachedClient: Client | null = null;

function getClient(): Client {
  if (!cachedClient) {
    const token = process.env.NOTION_TOKEN;
    if (!token) {
      throw new Error("NOTION_TOKEN non configurato in .env.local");
    }
    cachedClient = new Client({ auth: token });
  }
  return cachedClient;
}

function readTitle(prop: any): string {
  if (!prop || prop.type !== "title") return "";
  return (prop.title ?? []).map((t: any) => t.plain_text).join("").trim();
}

function readRichText(prop: any): string | null {
  if (!prop) return null;
  const arr = prop.type === "rich_text" ? prop.rich_text : prop.type === "text" ? prop.text : null;
  if (!arr || !Array.isArray(arr)) return null;
  const text = arr.map((t: any) => t.plain_text).join("").trim();
  return text.length > 0 ? text : null;
}

function readSelect<T extends string>(prop: any): T | null {
  if (!prop || prop.type !== "select") return null;
  return (prop.select?.name as T) ?? null;
}

function readDate(prop: any): string | null {
  if (!prop || prop.type !== "date") return null;
  return prop.date?.start ?? null;
}

function readEmail(prop: any): string | null {
  if (!prop) return null;
  if (prop.type === "email") return prop.email ?? null;
  return readRichText(prop);
}

function mapPage(page: any): Contact {
  const p = page.properties ?? {};
  return {
    id: page.id,
    notionUrl: page.url,
    nome: readTitle(p.Nome) || "(senza nome)",
    azienda: readRichText(p.Azienda),
    ruolo: readRichText(p.Ruolo),
    email: readEmail(p.Email),
    cluster: readSelect<Cluster>(p.Cluster),
    ruoloStrategico: readSelect<StrategicRole>(p["Ruolo Strategico"]),
    temperatura: readSelect<Temperature>(p.Temperatura),
    saCosaFaVenturo: readSelect<Awareness>(p["Sa cosa fa Venturo"]),
    owner: readSelect<Owner>(p.Owner),
    ultimoContatto: readRichText(p["Ultimo Contatto"]),
    nextAction: readRichText(p["Next Action"]),
    dataNextAction: readDate(p["Data Next Action"]),
    noteRelazione: readRichText(p["Note Relazione"]),
  };
}

interface CacheEntry {
  expiresAt: number;
  data: Contact[];
}
let cache: CacheEntry | null = null;

export async function fetchContacts(opts: { force?: boolean } = {}): Promise<Contact[]> {
  const ttl = parseInt(process.env.NOTION_CACHE_TTL ?? "300", 10) * 1000;
  const now = Date.now();
  if (!opts.force && cache && cache.expiresAt > now) {
    return cache.data;
  }

  const databaseId = process.env.NOTION_DATABASE_ID;
  if (!databaseId) {
    throw new Error("NOTION_DATABASE_ID non configurato in .env.local");
  }

  const client = getClient();
  const results: any[] = [];
  let cursor: string | undefined = undefined;

  do {
    const response = await client.databases.query({
      database_id: databaseId,
      page_size: 100,
      start_cursor: cursor,
    });
    results.push(...response.results);
    cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
  } while (cursor);

  const contacts = results.map(mapPage);
  cache = { data: contacts, expiresAt: now + ttl };
  return contacts;
}

export function invalidateCache(): void {
  cache = null;
}
