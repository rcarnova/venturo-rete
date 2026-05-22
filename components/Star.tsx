"use client";

import type { PositionedContact } from "@/lib/types";

interface StarProps {
  contact: PositionedContact;
  isSelected: boolean;
  isDimmed: boolean;
  onSelect: (contact: PositionedContact) => void;
}

export default function Star({ contact, isSelected, isDimmed, onSelect }: StarProps) {
  const isHot = contact.saCosaFaVenturo === "✅ Chiaramente";
  const isOverdue = contact.nextActionStatus === "overdue";
  const isToday = contact.nextActionStatus === "today";

  const fill = isHot ? "#E1FF00" : "#E0E8F5";
  const opacity = isDimmed ? 0.18 : 1;
  const auraRadius = contact.radius * 2.4;

  return (
    <g
      className="star-hot"
      opacity={opacity}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(contact);
      }}
    >
      {isHot && (
        <circle cx={contact.x} cy={contact.y} r={auraRadius} fill={fill} opacity={0.18} />
      )}
      <circle cx={contact.x} cy={contact.y} r={contact.radius} fill={fill} />
      {isOverdue && (
        <circle
          cx={contact.x}
          cy={contact.y}
          r={contact.radius + 4}
          fill="none"
          stroke="#D85A30"
          strokeWidth={1.5}
        />
      )}
      {isToday && (
        <circle
          cx={contact.x}
          cy={contact.y}
          r={contact.radius + 4}
          fill="none"
          stroke="#E1FF00"
          strokeWidth={1.5}
          strokeDasharray="2 2"
        />
      )}
      {isSelected && (
        <circle
          cx={contact.x}
          cy={contact.y}
          r={contact.radius + 9}
          fill="none"
          stroke="#E1FF00"
          strokeWidth={1.5}
        />
      )}
      <title>{`${contact.nome}${contact.azienda ? " · " + contact.azienda : ""}`}</title>
    </g>
  );
}
