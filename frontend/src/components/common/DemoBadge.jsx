import React from "react";

export default function DemoBadge({ label = "Demo Data" }) {
  return (
    <span className="inline-flex items-center rounded-md border border-[#E3E9ED] bg-[#F4F7F8] px-2 py-0.5 text-[11px] font-medium text-[#718096]">
      {label}
    </span>
  );
}
