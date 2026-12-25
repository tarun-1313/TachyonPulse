import React from "react";

export default function DemoBadge({ label = "Demo Data" }) {
  return (
    <span className="inline-flex items-center rounded-md border border-[#648CFF]/25 bg-[#648CFF]/10 px-2 py-0.5 text-[11px] font-medium text-[#648CFF]">
      {label}
    </span>
  );
}
