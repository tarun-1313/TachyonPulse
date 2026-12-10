import React from "react";

export default function DemoBadge({ label = "Demo Data" }) {
  return (
    <span className="inline-flex items-center rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-medium text-purple-300">
      {label}
    </span>
  );
}
