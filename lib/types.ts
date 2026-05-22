export type Cluster =
  | "🏢 Insider Grandi Aziende"
  | "🖥️ Tech Ecosystem"
  | "🚀 Cosmico"
  | "🔗 Altro"
  | "🧠 Coach e Psicologi"
  | "🤝 Welfare e Rete Massimo";

export type StrategicRole =
  | "Cliente Potenziale"
  | "Partner"
  | "Referral"
  | "Stakeholder";

export type Temperature = "🟡 Tiepida" | "🟢 Calda";

export type Awareness = "🟡 Vagamente" | "✅ Chiaramente";

export type Owner = "Ros" | "Massimo" | "Condiviso";

export interface Contact {
  id: string;
  notionUrl: string;
  nome: string;
  azienda: string | null;
  ruolo: string | null;
  email: string | null;
  cluster: Cluster | null;
  ruoloStrategico: StrategicRole | null;
  temperatura: Temperature | null;
  saCosaFaVenturo: Awareness | null;
  owner: Owner | null;
  ultimoContatto: string | null;
  nextAction: string | null;
  dataNextAction: string | null;
  noteRelazione: string | null;
}

export interface ScoredContact extends Contact {
  score: number;
  daysSinceLastContact: number | null;
  nextActionStatus: "overdue" | "today" | "upcoming" | "none";
}

export interface PositionedContact extends ScoredContact {
  x: number;
  y: number;
  radius: number;
}

export interface ClusterMeta {
  id: Cluster;
  shortLabel: string;
  fullLabel: string;
  startAngle: number;
  endAngle: number;
  color: string;
}
