import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const user = process.env.BASIC_AUTH_USER;
  const password = process.env.BASIC_AUTH_PASSWORD;
  if (!user || !password) {
    // In produzione la mappa contiene dati personali: senza credenziali configurate resta chiusa.
    if (process.env.VERCEL_ENV !== "production") return NextResponse.next();
    return new NextResponse("Accesso chiuso: imposta BASIC_AUTH_USER e BASIC_AUTH_PASSWORD su Vercel", {
      status: 503,
    });
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader) {
    const encoded = authHeader.split(" ")[1] ?? "";
    const decoded = Buffer.from(encoded, "base64").toString();
    const [u, p] = decoded.split(":");
    if (u === user && p === password) {
      return NextResponse.next();
    }
  }

  return new NextResponse("Autenticazione richiesta", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Venturo Rete"' },
  });
}

export const config = {
  // Icona e manifest non contengono dati: il telefono li legge senza credenziali.
  matcher: ["/((?!_next|favicon.ico|icona.png|manifest.webmanifest).*)"],
};
