"use client";

import { CLUSTERS } from "@/lib/geometry";

export default function Legend() {
  return (
    <div className="border-t border-venturo-border pt-4 mt-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div>
          <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim mb-2">
            Posizione angolare
          </div>
          <div className="text-xs leading-relaxed text-venturo-star/80">
            Settore = cluster di appartenenza
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {CLUSTERS.map((c) => (
              <div key={c.id} className="flex items-center gap-1.5">
                <span
                  className="inline-block w-2 h-2 rounded-sm"
                  style={{ background: c.color, opacity: 0.7 }}
                />
                <span className="font-mono text-[9px] tracking-wider2 uppercase text-venturo-starDim">
                  {c.shortLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim mb-2">
            Distanza dal centro
          </div>
          <div className="text-xs leading-relaxed text-venturo-star/80">
            Score più alto = stella più vicina a Venturo. Combina ruolo strategico × temperatura × consapevolezza × recenza.
          </div>
        </div>

        <div>
          <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim mb-2">
            Dimensione
          </div>
          <div className="text-xs leading-relaxed text-venturo-star/80">
            Più grande = ruolo strategico più rilevante (Cliente Potenziale &gt; Partner &gt; Referral &gt; Stakeholder).
          </div>
        </div>

        <div>
          <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim mb-2">
            Colore e bordi
          </div>
          <div className="text-xs leading-relaxed text-venturo-star/80 space-y-1">
            <div>
              <span className="text-venturo-neon">●</span> giallo + alone = sa chiaramente cosa fa Venturo
            </div>
            <div>
              <span className="text-cluster-welfare">○</span> bordo arancio = next action in ritardo
            </div>
            <div>
              <span className="text-venturo-neon">○</span> bordo giallo tratteggiato = next action oggi
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
