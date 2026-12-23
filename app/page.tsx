import ConstellationView from "@/components/ConstellationView";

export default function Page() {
  return (
    <main className="min-h-screen px-6 py-8 md:px-10 md:py-10 max-w-7xl mx-auto">
      <header className="mb-8 flex items-baseline justify-between border-b border-venturo-border pb-4">
        <div>
          <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim mb-1">
            Venturo · mission control
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
            Rete <span className="text-venturo-neon">Venturo</span>
          </h1>
        </div>
        <a
          href="/aggiorna"
          className="rounded-full bg-venturo-neon px-4 py-2 text-sm font-semibold text-venturo-ink md:order-last"
        >
          Aggiorna un contatto
        </a>
        <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim text-right hidden md:block">
          La cultura non comunicata<br />è un rischio di business
        </div>
      </header>

      <ConstellationView />
    </main>
  );
}
