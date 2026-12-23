import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { accessoConfigurato, COOKIE, sessioneValida } from "@/lib/sessione";

export async function middleware(request: NextRequest) {
  if (!accessoConfigurato()) {
    // In produzione l'app contiene dati personali: senza credenziali configurate resta chiusa.
    if (process.env.VERCEL_ENV !== "production") return NextResponse.next();
    return new NextResponse("Accesso chiuso: imposta BASIC_AUTH_USER e BASIC_AUTH_PASSWORD su Vercel", {
      status: 503,
    });
  }

  if (await sessioneValida(request.cookies.get(COOKIE)?.value)) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Accesso scaduto: entra di nuovo." }, { status: 401 });
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("da", pathname);
  return NextResponse.redirect(login);
}

export const config = {
  // Icona, manifest e login non contengono dati e servono prima dell'accesso.
  matcher: ["/((?!_next/|favicon.ico$|icona.png$|manifest.webmanifest$|login$|api/login$).*)"],
};
