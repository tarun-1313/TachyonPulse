import React from "react";
import DemoBadge from "../common/DemoBadge";

const ACCENT_CLASSES = {
  blue: "bg-blue-500/15 text-blue-400 ring-blue-500/30",
  purple: "bg-purple-500/15 text-purple-400 ring-purple-500/30",
  green: "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30",
  amber: "bg-amber-500/15 text-amber-400 ring-amber-500/30",
  red: "bg-rose-500/15 text-rose-400 ring-rose-500/30",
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
    <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-4 transition-colors hover:border-slate-600">
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 ${iconStyle}`}
        >
          {Icon && <Icon className="h-4 w-4" />}
        </div>
        <DemoBadge label="Demo" />
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-white">
          {value}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">{subtext}</p>
      </div>
    </div>
  );
}
