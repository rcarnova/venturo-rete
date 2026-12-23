import { createHash, timingSafeEqual } from "crypto";

export interface Bottone {
  text: string;
  /** Massimo 64 byte. */
  callback_data: string;
}

function token(): string {
  const t = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!t) throw new Error("TELEGRAM_BOT_TOKEN non configurato");
  return t;
}

/** Ricavato dal token, così non c'è un'altra chiave da generare e conservare. */
export const segretoWebhook = () => createHash("sha256").update(`webhook:${token()}`).digest("hex");

export function daTelegram(request: Request): boolean {
  const ricevuto = Buffer.from(request.headers.get("x-telegram-bot-api-secret-token") ?? "");
  const atteso = Buffer.from(segretoWebhook());
  return ricevuto.length === atteso.length && timingSafeEqual(ricevuto, atteso);
}

export async function chiama<T = any>(metodo: string, parametri: object): Promise<T> {
  const r = await fetch(`https://api.telegram.org/bot${token()}/${metodo}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(parametri),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const corpo = await r.json();
  if (!corpo.ok) throw new Error(`Telegram ${metodo}: ${corpo.description}`);
  return corpo.result;
}

export const scrivi = (chat_id: number, text: string, bottoni: Bottone[] = []) =>
  chiama("sendMessage", {
    chat_id,
    text,
    link_preview_options: { is_disabled: true },
    // Un bottone per riga: i nomi con l'azienda sono lunghi.
    ...(bottoni.length && { reply_markup: { inline_keyboard: bottoni.map((b) => [b]) } }),
  });

/** TELEGRAM_ALLOWED_USERS ha la forma "123456:Ros,789012:Massimo". */
export function nomeAutorizzato(userId: number): string | null {
  for (const voce of (process.env.TELEGRAM_ALLOWED_USERS ?? "").split(",")) {
    const [id, nome] = voce.split(":").map((s) => s.trim());
    if (id === String(userId) && nome) return nome;
  }
  return null;
}
