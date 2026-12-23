import { NextResponse } from "next/server";
import { COOKIE, creaSessione, credenzialiValide, DURATA_SECONDI } from "@/lib/sessione";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const dati = await request.formData().catch(() => new FormData());
  const campo = (nome: string) => {
    const v = dati.get(nome);
    return typeof v === "string" ? v : "";
  };
  const da = campo("da") === "/aggiorna" ? "/aggiorna" : "/";

  // Percorsi relativi: dietro il proxy l'indirizzo della richiesta può non essere quello pubblico.
  const vai = (location: string) => new NextResponse(null, { status: 303, headers: { location } });

  if (!(await credenzialiValide(campo("utente"), campo("password")))) {
    // Rallenta chi prova password a raffica.
    await new Promise((r) => setTimeout(r, 1000));
    return vai(`/login?errore=1${da === "/" ? "" : `&da=${da}`}`);
  }
  const risposta = vai(da);
  risposta.cookies.set(COOKIE, await creaSessione(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURATA_SECONDI,
  });
  return risposta;
}
