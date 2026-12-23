import type { Metadata, Viewport } from "next";
import AggiornaContatto from "@/components/AggiornaContatto";

export const metadata: Metadata = {
  title: "Aggiorna la Rete",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/icona.png" },
  appleWebApp: { capable: true, title: "Rete", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0A0E1A" };

export default function Page() {
  return (
    <main className="mx-auto min-h-screen max-w-lg px-5 pb-16 pt-[max(2rem,env(safe-area-inset-top))]">
      <header className="mb-6 flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">
          Rete <span className="text-venturo-neon">Venturo</span>
        </h1>
        <a href="/" className="py-2 text-sm text-venturo-starDim underline underline-offset-4">
          Mappa
        </a>
      </header>
      <AggiornaContatto />
    </main>
  );
}
