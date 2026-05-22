"use client";

import type { Owner } from "@/lib/types";

export interface FilterState {
  owner: Owner | "all";
  staleOnly: boolean;
  hotOnly: boolean;
}

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  totalCount: number;
  visibleCount: number;
  fetchedAt: string | null;
  onRefresh: () => void;
  isRefreshing: boolean;
}

function ChipGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`font-mono text-[10px] tracking-wider2 uppercase px-3 py-1.5 border transition-colors ${
              active
                ? "border-venturo-neon text-venturo-neon"
                : "border-venturo-border text-venturo-starDim hover:text-venturo-star"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`font-mono text-[10px] tracking-wider2 uppercase px-3 py-1.5 border transition-colors ${
        value
          ? "border-venturo-neon text-venturo-neon"
          : "border-venturo-border text-venturo-starDim hover:text-venturo-star"
      }`}
    >
      {label}
    </button>
  );
}

export default function FilterBar({
  filters,
  onChange,
  totalCount,
  visibleCount,
  fetchedAt,
  onRefresh,
  isRefreshing,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-2">
      <div>
        <div className="font-mono text-[9px] tracking-wider2 uppercase text-venturo-starDim mb-1">Owner</div>
        <ChipGroup
          value={filters.owner}
          onChange={(v) => onChange({ ...filters, owner: v })}
          options={[
            { label: "Tutti", value: "all" },
            { label: "Ros", value: "Ros" },
            { label: "Massimo", value: "Massimo" },
            { label: "Condiviso", value: "Condiviso" },
          ]}
        />
      </div>

      <div>
        <div className="font-mono text-[9px] tracking-wider2 uppercase text-venturo-starDim mb-1">Filtri</div>
        <div className="flex gap-1">
          <Toggle
            label="Non sento da 60g+"
            value={filters.staleOnly}
            onChange={(v) => onChange({ ...filters, staleOnly: v })}
          />
          <Toggle
            label="Solo calde"
            value={filters.hotOnly}
            onChange={(v) => onChange({ ...filters, hotOnly: v })}
          />
        </div>
      </div>

      <div className="ml-auto flex items-center gap-4">
        <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim">
          {visibleCount} / {totalCount} stelle
        </div>
        {fetchedAt && (
          <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim">
            sync {new Date(fetchedAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
          </div>
        )}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="font-mono text-[10px] tracking-wider2 uppercase px-3 py-1.5 border border-venturo-border text-venturo-starDim hover:text-venturo-star disabled:opacity-50"
        >
          {isRefreshing ? "..." : "↻ refresh"}
        </button>
      </div>
    </div>
  );
}
