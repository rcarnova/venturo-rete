import type { Contact, ScoredContact, StrategicRole, Temperature, Awareness } from "./types";

const ROLE_WEIGHT: Record<StrategicRole, number> = {
  "Cliente Potenziale": 4,
  Partner: 3,
  Referral: 2,
  Stakeholder: 1,
};

const TEMP_WEIGHT: Record<Temperature, number> = {
  "🟢 Calda": 2,
  "🟡 Tiepida": 1,
};

const AWARENESS_WEIGHT: Record<Awareness, number> = {
  "✅ Chiaramente": 1.5,
  "🟡 Vagamente": 1,
};

const SCORE_MAX = 4 * 2 * 1.5 * 1.2;

function parseDateLoose(value: string | null): Date | null {
  if (!value) return null;
  const iso = new Date(value);
  if (!isNaN(iso.getTime())) return iso;
  const match = value.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (match) {
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    let year = parseInt(match[3], 10);
    if (year < 100) year += 2000;
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

function daysBetween(later: Date, earlier: Date): number {
  return Math.floor((later.getTime() - earlier.getTime()) / (1000 * 60 * 60 * 24));
}

function recencyFactor(daysSince: number | null): number {
  if (daysSince === null) return 0.8;
  if (daysSince < 30) return 1.2;
  if (daysSince < 90) return 1.0;
  return 0.7;
}

function nextActionStatus(dataNextAction: string | null, now: Date): ScoredContact["nextActionStatus"] {
  if (!dataNextAction) return "none";
  const date = parseDateLoose(dataNextAction);
  if (!date) return "none";
  const diff = daysBetween(date, now);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  return "upcoming";
}

export function scoreContact(contact: Contact, now: Date = new Date()): ScoredContact {
  const role = contact.ruoloStrategico ? ROLE_WEIGHT[contact.ruoloStrategico] : 1;
  const temp = contact.temperatura ? TEMP_WEIGHT[contact.temperatura] : 1;
  const awareness = contact.saCosaFaVenturo ? AWARENESS_WEIGHT[contact.saCosaFaVenturo] : 1;

  const lastContactDate = parseDateLoose(contact.ultimoContatto);
  const daysSinceLastContact = lastContactDate ? daysBetween(now, lastContactDate) : null;
  const recency = recencyFactor(daysSinceLastContact);

  const raw = role * temp * awareness * recency;
  const score = Math.round((raw / SCORE_MAX) * 100);

  return {
    ...contact,
    score,
    daysSinceLastContact,
    nextActionStatus: nextActionStatus(contact.dataNextAction, now),
  };
}

export function scoreContacts(contacts: Contact[], now: Date = new Date()): ScoredContact[] {
  return contacts.map((c) => scoreContact(c, now));
}
