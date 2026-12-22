import React from "react";

const VARIANT_STYLES = {
  success: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  warning: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  error: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  info: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
  neutral: "border-slate-700 bg-slate-800/70 text-slate-300",
};

export default function StatusBadge({ label, variant = "neutral" }) {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles}`}
    >
      {label}
    </span>
  );
}
