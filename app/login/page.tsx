import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accedi alla Rete",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/icona.png" },
};

const campo =
  "w-full rounded-lg border border-venturo-border bg-venturo-deep px-4 py-3 text-base text-venturo-star focus:border-venturo-neon focus:outline-none";

export default function Page({ searchParams }: { searchParams: { da?: string; errore?: string } }) {
  return (
    <main className="mx-auto max-w-sm px-5 pt-16">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">
        Rete <span className="text-venturo-neon">Venturo</span>
      </h1>
      {searchParams.errore && (
        <p role="alert" className="mb-5 rounded-lg border border-cluster-welfare px-4 py-3">
          Utente o password non corretti.
        </p>
      )}
      {/* Un modulo semplice, senza JavaScript: funziona ovunque e il telefono sa salvare la password. */}
      <form method="post" action="/api/login" className="space-y-5">
        <input type="hidden" name="da" value={searchParams.da === "/aggiorna" ? "/aggiorna" : "/"} />
        <div>
          <label htmlFor="utente" className="mb-2 block text-sm text-venturo-starDim">
            Utente
          </label>
          <input
            id="utente"
            name="utente"
            required
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={campo}
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-sm text-venturo-starDim">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className={campo}
          />
        </div>
        <button className="w-full rounded-lg bg-venturo-neon px-4 py-4 font-semibold text-venturo-ink">
          Entra
        </button>
      </form>
    </main>
  );
}
