import React from "react";

const ACCENT_CLASSES = {
  blue: "border border-cyan-500/30 bg-cyan-500/10 text-cyan-400",
  purple: "border border-teal-500/30 bg-teal-500/10 text-teal-400",
  green: "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  amber: "border border-amber-500/30 bg-amber-500/10 text-amber-400",
  red: "border border-rose-500/30 bg-rose-500/10 text-rose-400",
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
    <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-4 shadow-lg shadow-black/20 transition-all duration-150 hover:border-cyan-500/40">
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${iconStyle}`}
        >
          {Icon && <Icon className="h-4 w-4" />}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-white">
          {value}
        </p>
        <p className="mt-1 text-[11px] text-slate-400">{subtext}</p>
      </div>
    </div>
  );
}
