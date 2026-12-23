import { NextResponse } from "next/server";
import { interpretaRacconto, raccontoAttivo } from "@/lib/racconto";
import { leggiSchede } from "@/lib/rete";
import { MAX_RACCONTO } from "@/lib/rete-tipi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const rispondi = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Legge un racconto e propone come compilare le schede. Non scrive nulla su Notion. */
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return rispondi("Formato non valido.", 415);
  }
  if (!raccontoAttivo()) return rispondi("La compilazione automatica non è attiva. Cerca il contatto e scrivi a mano.", 503);

  const racconto = (await request.json().catch(() => null))?.racconto;
  if (typeof racconto !== "string" || !racconto.trim()) return rispondi("Racconta prima com'è andata.", 400);
  if (racconto.length > MAX_RACCONTO) return rispondi("Racconto troppo lungo: dividilo in due.", 400);

  try {
    return NextResponse.json({ bozze: await interpretaRacconto(racconto.trim(), await leggiSchede()) });
  } catch (error: any) {
    // Solo tipo, codice e motivo del rifiuto dell'API: nei log non devono finire i testi sui contatti.
    console.error("Errore racconto:", error?.name, error?.status ?? error?.code, error?.error?.error?.message ?? "");
    if (error?.status === 401 || error?.status === 403) {
      return rispondi("La chiave Claude non è valida: va controllata su Vercel. Intanto puoi compilare a mano.", 502);
    }
    if (error?.status === 400) {
      return rispondi("Claude ha rifiutato la richiesta: forse il credito o il tetto di spesa è finito. Intanto puoi compilare a mano.", 502);
    }
    return rispondi("Non sono riuscito a leggere il racconto. Riprova, o compila a mano.", 502);
  }
}
