import { NextResponse } from "next/server";
import { interpreta } from "@/lib/bot/interpreta";
import { nomeScheda, pulisci, rileggiProposta, scriviProposta, senzaDomanda } from "@/lib/bot/proposta";
import { aggiornaScheda, leggiSchede } from "@/lib/bot/rete";
import { chiama, daTelegram, nomeAutorizzato, scrivi } from "@/lib/bot/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_PROPOSTE = 5;
const MAX_CARATTERI = 3000;

const AIUTO =
  "Scrivimi due righe dopo una call, per esempio:\n\n" +
  "“Sentita oggi Giulia Rossi, interessata a Lumen. La richiamo il 12 gennaio.”\n\n" +
  "Trovo la scheda nella Rete, ti mostro cosa cambierei e scrivo solo se confermi. " +
  "Per correggere una proposta, rispondi a quel messaggio.";

const oggiInItalia = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());

async function gestisciMessaggio(msg: any, autore: string) {
  const chat = msg.chat.id;
  if (!msg.text) return scrivi(chat, "Per ora leggo solo messaggi di testo, niente vocali o file.");
  if (msg.text.startsWith("/")) return scrivi(chat, AIUTO);
  if (msg.text.length > MAX_CARATTERI) return scrivi(chat, "Messaggio troppo lungo: mandami una sintesi.");

  await chiama("sendChatAction", { chat_id: chat, action: "typing" });
  const oggi = oggiInItalia();
  const schede = await leggiSchede();
  const originale = msg.reply_to_message;
  const proposta = originale?.from?.is_bot && originale.text?.startsWith("📇") ? originale.text : null;
  const aggiornamenti = await interpreta(msg.text, proposta, schede, autore, oggi);

  if (aggiornamenti.length === 0) {
    return scrivi(chat, "Non ho trovato aggiornamenti su un contatto. Scrivimi chi hai sentito e com'è andata.");
  }

  for (const a of aggiornamenti.slice(0, MAX_PROPOSTE)) {
    const candidate = [...new Set(a.schede)]
      .map((n) => schede[n - 1])
      .filter(Boolean)
      .slice(0, 4);
    if (candidate.length === 0) {
      await scrivi(chat, `Non trovo ${a.persona} nella Rete. Per ora aggiorno solo schede che esistono già.`);
      continue;
    }
    const testo = scriviProposta(a.persona, candidate, pulisci(a, oggi));
    if (!testo) {
      await scrivi(chat, `${nomeScheda(candidate[0])}: non vedo niente da aggiornare.`);
      continue;
    }
    await scrivi(chat, testo, [
      ...candidate.map((s) => ({
        text: candidate.length === 1 ? "✅ Aggiorna" : nomeScheda(s).slice(0, 60),
        callback_data: `ok:${s.id}`,
      })),
      { text: "Annulla", callback_data: "no" },
    ]);
  }
  if (aggiornamenti.length > MAX_PROPOSTE) {
    await scrivi(chat, `Mi fermo ai primi ${MAX_PROPOSTE} contatti: rimandami gli altri in un secondo messaggio.`);
  }
}

async function gestisciBottone(query: any, autore: string) {
  const msg = query.message;
  // Telegram non restituisce il testo dei messaggi troppo vecchi.
  if (!msg?.text) return scrivi(query.from.id, "Questa proposta è troppo vecchia: riscrivimi l'aggiornamento.");

  const chiudi = (esito: string) =>
    chiama("editMessageText", {
      chat_id: msg.chat.id,
      message_id: msg.message_id,
      text: `${senzaDomanda(msg.text)}\n\n${esito}`,
      link_preview_options: { is_disabled: true },
    });

  if (query.data === "no") return chiudi("Annullato, non ho scritto niente.");
  const id = /^ok:([0-9a-f]{32})$/.exec(query.data ?? "")?.[1];
  if (!id) return;
  const scheda = await aggiornaScheda(id, rileggiProposta(msg.text), autore, oggiInItalia());
  return chiudi(`✅ Aggiornata: ${nomeScheda(scheda)}`);
}

export async function POST(request: Request) {
  if (!process.env.TELEGRAM_BOT_TOKEN || !daTelegram(request)) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }
  const update = await request.json();
  const query = update.callback_query;
  const msg = update.message;
  const utente = query?.from ?? msg?.from;
  const chat = query?.message?.chat ?? msg?.chat;

  // Si risponde sempre 200: con un errore Telegram rimanderebbe lo stesso messaggio più volte.
  if (!utente || chat?.type !== "private") return NextResponse.json({ ok: true });

  try {
    const autore = nomeAutorizzato(utente.id);
    if (query) await chiama("answerCallbackQuery", { callback_query_id: query.id }).catch(() => {});
    if (!autore) {
      await scrivi(chat.id, `Questo bot è privato. Il tuo codice Telegram è ${utente.id}.`);
    } else if (query) {
      await gestisciBottone(query, autore);
    } else {
      await gestisciMessaggio(msg, autore);
    }
  } catch (error) {
    // Solo il messaggio d'errore: nei log non devono finire i testi sui contatti.
    console.error("Errore bot Telegram:", error instanceof Error ? error.message : "sconosciuto");
    await scrivi(
      chat.id,
      query
        ? "Non sono sicuro di aver aggiornato la scheda. Riprova con lo stesso bottone tra un minuto."
        : "Qualcosa non ha funzionato e non ho scritto niente. Riprova tra un minuto."
    ).catch(() => {});
  }
  return NextResponse.json({ ok: true });
}
