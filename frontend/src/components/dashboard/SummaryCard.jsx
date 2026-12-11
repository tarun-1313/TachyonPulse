import React from "react";
import DemoBadge from "../common/DemoBadge";

const ACCENT_CLASSES = {
  blue: "bg-[#087E8B]/10 text-[#087E8B]",
  purple: "bg-[#4C9FAD]/15 text-[#087E8B]",
  green: "bg-[#159B72]/10 text-[#159B72]",
  amber: "bg-[#E5A33D]/15 text-[#B7791F]",
  red: "bg-[#D95757]/10 text-[#D95757]",
};

export default function SummaryCard({
  label,
  value,
  subtext,
  accent = "blue",
  icon: Icon,
}) {
  const iconStyle = ACCENT_CLASSES[accent] || ACCENT_CLASSES.blue;

  return (
    <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-4 shadow-card transition-all duration-150 hover:border-[#CBD5E1] hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${iconStyle}`}
        >
          {Icon && <Icon className="h-4 w-4" />}
        </div>
        <DemoBadge label="Demo" />
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-[#718096]">{label}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-[#172B3A]">
          {value}
        </p>
        <p className="mt-1 text-[11px] text-[#718096]">{subtext}</p>
      </div>
    </div>
  );
}
