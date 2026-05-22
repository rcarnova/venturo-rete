import type { Cluster, ClusterMeta, PositionedContact, ScoredContact } from "./types";

export const CANVAS = {
  width: 900,
  height: 760,
  cx: 450,
  cy: 380,
  innerRadius: 90,
  outerRadius: 320,
};

export const CLUSTERS: ClusterMeta[] = [
  { id: "🏢 Insider Grandi Aziende", shortLabel: "INSIDER", fullLabel: "Insider grandi aziende", startAngle: 0, endAngle: 60, color: "#7F77DD" },
  { id: "🖥️ Tech Ecosystem", shortLabel: "TECH", fullLabel: "Tech ecosystem", startAngle: 60, endAngle: 120, color: "#378ADD" },
  { id: "🚀 Cosmico", shortLabel: "COSMICO", fullLabel: "Cosmico", startAngle: 120, endAngle: 180, color: "#1D9E75" },
  { id: "🤝 Welfare e Rete Massimo", shortLabel: "WELFARE", fullLabel: "Welfare e rete Massimo", startAngle: 180, endAngle: 240, color: "#D85A30" },
  { id: "🧠 Coach e Psicologi", shortLabel: "COACH", fullLabel: "Coach e psicologi", startAngle: 240, endAngle: 300, color: "#639922" },
  { id: "🔗 Altro", shortLabel: "ALTRO", fullLabel: "Altro", startAngle: 300, endAngle: 360, color: "#888780" },
];

const CLUSTER_INDEX: Map<string, ClusterMeta> = new Map(CLUSTERS.map((c) => [c.id, c]));

export function getCluster(id: Cluster | null): ClusterMeta {
  if (id && CLUSTER_INDEX.has(id)) return CLUSTER_INDEX.get(id)!;
  return CLUSTER_INDEX.get("🔗 Altro")!;
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function polar(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function radiusFromScore(score: number): number {
  const t = Math.max(0, Math.min(1, score / 100));
  return CANVAS.outerRadius - (CANVAS.outerRadius - CANVAS.innerRadius - 20) * t;
}

function starRadiusFromRole(role: string | null): number {
  switch (role) {
    case "Cliente Potenziale": return 7;
    case "Partner": return 6;
    case "Referral": return 5;
    case "Stakeholder": return 4;
    default: return 4;
  }
}

export function positionContacts(contacts: ScoredContact[]): PositionedContact[] {
  const buckets: Map<string, ScoredContact[]> = new Map();
  for (const c of contacts) {
    const key = (c.cluster ?? "🔗 Altro") as string;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(c);
  }

  const positioned: PositionedContact[] = [];

  for (const [clusterId, members] of buckets.entries()) {
    const meta = getCluster(clusterId as Cluster);
    const span = meta.endAngle - meta.startAngle;
    const margin = 6;
    const usableSpan = span - margin * 2;

    members.forEach((member) => {
      const seed = hashString(member.id);
      const offset = (seed % 10000) / 10000;
      const angle = meta.startAngle + margin + offset * usableSpan;
      const baseRadius = radiusFromScore(member.score);
      const jitter = ((seed >> 8) % 30) - 15;
      const radius = Math.max(CANVAS.innerRadius + 15, Math.min(CANVAS.outerRadius - 10, baseRadius + jitter));
      const { x, y } = polar(CANVAS.cx, CANVAS.cy, radius, angle);
      positioned.push({
        ...member,
        x,
        y,
        radius: starRadiusFromRole(member.ruoloStrategico),
      });
    });
  }

  return positioned;
}

export function clusterSectorPath(meta: ClusterMeta): string {
  const r = CANVAS.outerRadius + 10;
  const p1 = polar(CANVAS.cx, CANVAS.cy, r, meta.startAngle);
  const p2 = polar(CANVAS.cx, CANVAS.cy, r, meta.endAngle);
  return `M ${CANVAS.cx} ${CANVAS.cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
}

export function clusterLabelPoint(meta: ClusterMeta): { x: number; y: number } {
  const mid = (meta.startAngle + meta.endAngle) / 2;
  return polar(CANVAS.cx, CANVAS.cy, CANVAS.outerRadius + 30, mid);
}

export function clusterDividerLine(angleDeg: number): { x1: number; y1: number; x2: number; y2: number } {
  const inner = polar(CANVAS.cx, CANVAS.cy, CANVAS.innerRadius + 5, angleDeg);
  const outer = polar(CANVAS.cx, CANVAS.cy, CANVAS.outerRadius + 5, angleDeg);
  return { x1: inner.x, y1: inner.y, x2: outer.x, y2: outer.y };
}
