"use client";

import { useEffect, useMemo, useState } from "react";
import type { ScoredContact, PositionedContact } from "@/lib/types";
import {
  CANVAS,
  CLUSTERS,
  clusterSectorPath,
  clusterLabelPoint,
  clusterDividerLine,
  positionContacts,
} from "@/lib/geometry";
import Star from "./Star";
import ContactPanel from "./ContactPanel";
import FilterBar, { FilterState } from "./FilterBar";
import Legend from "./Legend";

const BACKGROUND_STARS = Array.from({ length: 60 }).map((_, i) => {
  const seed = (i * 9301 + 49297) % 233280;
  return {
    cx: (seed % 900),
    cy: ((seed * 7) % 760),
    r: 0.4 + ((seed * 3) % 100) / 100,
    opacity: 0.2 + ((seed * 11) % 30) / 100,
  };
});

export default function ConstellationView() {
  const [contacts, setContacts] = useState<ScoredContact[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ScoredContact | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    owner: "all",
    staleOnly: false,
    hotOnly: false,
  });

  async function load(force = false) {
    try {
      if (force) setRefreshing(true);
      const res = await fetch(`/api/contacts${force ? "?refresh=1" : ""}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setContacts(json.contacts ?? []);
      setFetchedAt(json.fetchedAt ?? null);
      setError(null);
    } catch (e: any) {
      setError(e.message ?? "Errore caricamento");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return contacts.filter((c) => {
      if (filters.owner !== "all" && c.owner !== filters.owner) return false;
      if (filters.staleOnly) {
        if (c.daysSinceLastContact === null || c.daysSinceLastContact < 60) return false;
      }
      if (filters.hotOnly && c.temperatura !== "🟢 Calda") return false;
      return true;
    });
  }, [contacts, filters]);

  const positioned: PositionedContact[] = useMemo(() => positionContacts(filtered), [filtered]);
  const visibleIds = useMemo(() => new Set(positioned.map((p) => p.id)), [positioned]);

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="font-mono text-xs tracking-wider2 uppercase text-venturo-starDim">
          Carico la rete...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center gap-3">
        <div className="font-mono text-xs tracking-wider2 uppercase text-cluster-welfare">
          Errore: {error}
        </div>
        <button
          onClick={() => load(true)}
          className="font-mono text-[10px] tracking-wider2 uppercase border border-venturo-border px-3 py-1.5 text-venturo-starDim hover:text-venturo-star"
        >
          Riprova
        </button>
      </div>
    );
  }

  return (
    <>
      <FilterBar
        filters={filters}
        onChange={setFilters}
        totalCount={contacts.length}
        visibleCount={positioned.length}
        fetchedAt={fetchedAt}
        onRefresh={() => load(true)}
        isRefreshing={refreshing}
      />

      <div className="mt-6 relative" onClick={() => setSelected(null)}>
        <svg
          viewBox={`0 0 ${CANVAS.width} ${CANVAS.height}`}
          className="w-full h-auto"
          role="img"
          aria-label="Mappa stellare della rete Venturo"
        >
          <rect x={0} y={0} width={CANVAS.width} height={CANVAS.height} fill="#0A0E1A" />

          <g>
            {BACKGROUND_STARS.map((s, i) => (
              <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill="#E0E8F5" opacity={s.opacity} />
            ))}
          </g>

          <g>
            {CLUSTERS.map((meta) => (
              <path key={meta.id} d={clusterSectorPath(meta)} fill={meta.color} opacity={0.06} />
            ))}
          </g>

          <g stroke="#3A4A5F" strokeWidth={0.5} strokeDasharray="2 4" opacity={0.5}>
            {[0, 60, 120, 180, 240, 300].map((angle) => {
              const line = clusterDividerLine(angle);
              return <line key={angle} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />;
            })}
          </g>

          <circle
            cx={CANVAS.cx}
            cy={CANVAS.cy}
            r={CANVAS.outerRadius - 60}
            fill="none"
            stroke="#2A3A55"
            strokeWidth={0.5}
            strokeDasharray="1 3"
            opacity={0.5}
          />
          <circle
            cx={CANVAS.cx}
            cy={CANVAS.cy}
            r={CANVAS.outerRadius}
            fill="none"
            stroke="#2A3A55"
            strokeWidth={0.5}
            strokeDasharray="1 3"
            opacity={0.4}
          />

          <g>
            {CLUSTERS.map((meta) => {
              const p = clusterLabelPoint(meta);
              return (
                <text
                  key={meta.id}
                  x={p.x}
                  y={p.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontFamily="IBM Plex Mono, monospace"
                  fontSize={11}
                  fontWeight={500}
                  fill="#8FA3BF"
                  letterSpacing={1}
                >
                  {meta.shortLabel}
                </text>
              );
            })}
          </g>

          <g>
            {positioned.map((c) => (
              <Star
                key={c.id}
                contact={c}
                isSelected={selected?.id === c.id}
                isDimmed={selected !== null && selected.id !== c.id}
                onSelect={(contact) => setSelected(contact)}
              />
            ))}
          </g>

          <g>
            <circle cx={CANVAS.cx} cy={CANVAS.cy} r={26} fill="#0A0E1A" stroke="#E1FF00" strokeWidth={1.5} />
            <circle cx={CANVAS.cx} cy={CANVAS.cy} r={4} fill="#E1FF00" />
            <text
              x={CANVAS.cx}
              y={CANVAS.cy + 4}
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize={12}
              fontWeight={500}
              fill="#E1FF00"
              letterSpacing={1.5}
            >
              V
            </text>
          </g>
        </svg>
      </div>

      <Legend />

      <ContactPanel contact={selected} onClose={() => setSelected(null)} />
    </>
  );
}
