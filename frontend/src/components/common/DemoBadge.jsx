import React from "react";

export default function DemoBadge({ label = "Demo Data" }) {
  return (
    <span className="inline-flex items-center rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
      {label}
    </span>
  );
}
