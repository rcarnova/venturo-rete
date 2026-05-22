import { NextResponse } from "next/server";
import { fetchContacts } from "@/lib/notion";
import { scoreContacts } from "@/lib/scoring";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const force = url.searchParams.get("refresh") === "1";

  try {
    const contacts = await fetchContacts({ force });
    const scored = scoreContacts(contacts);
    return NextResponse.json({
      contacts: scored,
      fetchedAt: new Date().toISOString(),
      count: scored.length,
    });
  } catch (error: any) {
    console.error("Errore fetch contatti:", error);
    return NextResponse.json(
      { error: error.message ?? "Errore sconosciuto" },
      { status: 500 }
    );
  }
}
