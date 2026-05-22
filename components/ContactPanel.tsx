"use client";

import type { ScoredContact } from "@/lib/types";

interface ContactPanelProps {
  contact: ScoredContact | null;
  onClose: () => void;
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="mb-3">
      <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim mb-1">{label}</div>
      <div className="text-sm text-venturo-star whitespace-pre-wrap">{value}</div>
    </div>
  );
}

function Pill({ label, accent }: { label: string; accent?: string }) {
  return (
    <span
      className="inline-block font-mono text-[10px] tracking-wider2 uppercase px-2 py-1 rounded-sm border"
      style={{ borderColor: accent ?? "#1F2A40", color: accent ?? "#8FA3BF" }}
    >
      {label}
    </span>
  );
}

export default function ContactPanel({ contact, onClose }: ContactPanelProps) {
  if (!contact) return null;

  const statusColor =
    contact.nextActionStatus === "overdue"
      ? "#D85A30"
      : contact.nextActionStatus === "today"
      ? "#E1FF00"
      : "#8FA3BF";

  return (
    <aside
      className="panel-slide-in fixed top-0 right-0 h-full w-full max-w-md bg-venturo-deep border-l border-venturo-border overflow-y-auto scrollbar-venturo z-50"
    >
      <div className="p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-2xl font-semibold leading-tight">{contact.nome}</h2>
            {(contact.ruolo || contact.azienda) && (
              <p className="text-sm text-venturo-starDim mt-1">
                {[contact.ruolo, contact.azienda].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-venturo-starDim hover:text-venturo-star font-mono text-xs"
            aria-label="Chiudi"
          >
            CHIUDI ×
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {contact.cluster && <Pill label={contact.cluster.replace(/^\W+\s*/, "")} />}
          {contact.ruoloStrategico && <Pill label={contact.ruoloStrategico} />}
          {contact.temperatura && <Pill label={contact.temperatura.replace(/^\W+\s*/, "")} />}
          {contact.saCosaFaVenturo && (
            <Pill
              label={contact.saCosaFaVenturo.replace(/^\W+\s*/, "")}
              accent={contact.saCosaFaVenturo === "✅ Chiaramente" ? "#E1FF00" : undefined}
            />
          )}
          {contact.owner && <Pill label={contact.owner} />}
        </div>

        <div
          className="mb-6 p-4 rounded-sm border border-venturo-border"
          style={{ background: "rgba(225, 255, 0, 0.04)" }}
        >
          <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim mb-2">
            Score conversazione
          </div>
          <div className="flex items-baseline gap-3">
            <div className="text-3xl font-semibold text-venturo-neon">{contact.score}</div>
            <div className="text-xs text-venturo-starDim">/ 100</div>
          </div>
        </div>

        <Field label="Email" value={contact.email} />
        <Field label="Ultimo contatto" value={contact.ultimoContatto} />

        {contact.dataNextAction && (
          <div className="mb-3">
            <div className="font-mono text-[10px] tracking-wider2 uppercase text-venturo-starDim mb-1">
              Data next action
            </div>
            <div className="text-sm" style={{ color: statusColor }}>
              {contact.dataNextAction}
              {contact.nextActionStatus === "overdue" && " · in ritardo"}
              {contact.nextActionStatus === "today" && " · oggi"}
            </div>
          </div>
        )}

        <Field label="Next action" value={contact.nextAction} />
        <Field label="Note relazione" value={contact.noteRelazione} />

        <a
          href={contact.notionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block mt-4 font-mono text-xs tracking-wider2 uppercase border border-venturo-neon text-venturo-neon px-4 py-2 hover:bg-venturo-neon hover:text-venturo-night transition-colors"
        >
          Apri in Notion ↗
        </a>
      </div>
    </aside>
  );
}
