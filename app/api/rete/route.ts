import { NextResponse } from "next/server";
import { raccontoAttivo } from "@/lib/racconto";
import { aggiornaScheda, leggiModifiche, leggiSchede } from "@/lib/rete";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errore(error: any) {
  // Solo il codice: nei log non devono finire i testi sui contatti.
  console.error("Errore Notion:", error?.code ?? error?.message);
  const messaggio =
    error?.code === "restricted_resource"
      ? "Notion non permette di scrivere: all'integrazione venturo-rete manca il permesso di aggiornare i contenuti."
      : "Notion non ha risposto come previsto. Riprova tra un minuto.";
  return NextResponse.json({ error: messaggio }, { status: 502 });
}

export async function GET() {
  try {
    return NextResponse.json({ schede: await leggiSchede(), racconto: raccontoAttivo() });
  } catch (error) {
    return errore(error);
  }
}

export async function POST(request: Request) {
  // Un altro sito non può inviare JSON senza un controllo preventivo del browser:
  // così non può sfruttare le credenziali già salvate.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ error: "Formato non valido." }, { status: 415 });
  }
  const modifiche = leggiModifiche(await request.json().catch(() => null));
  if (typeof modifiche === "string") return NextResponse.json({ error: modifiche }, { status: 400 });
  try {
    await aggiornaScheda(modifiche);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errore(error);
  }
}
