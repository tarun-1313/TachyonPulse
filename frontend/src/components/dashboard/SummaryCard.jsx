import React from "react";

const ACCENT_CLASSES = {
  blue: "border border-[#648CFF]/25 bg-[#648CFF]/10 text-[#648CFF]",
  purple: "border border-[#A78BFA]/25 bg-[#A78BFA]/10 text-[#A78BFA]",
  green: "border border-[#45D6C5]/25 bg-[#45D6C5]/10 text-[#45D6C5]",
  amber: "border border-[#F5B85B]/25 bg-[#F5B85B]/10 text-[#F5B85B]",
  red: "border border-[#F16D83]/25 bg-[#F16D83]/10 text-[#F16D83]",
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
    <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-4 shadow-lg shadow-black/20 transition-all duration-150 hover:border-white/[0.14] hover:bg-[#142236]">
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${iconStyle}`}
        >
          {Icon && <Icon className="h-4 w-4" />}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-[#8E9FB8]">{label}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-[#E5ECF5]">
          {value}
        </p>
        <p className="mt-1 text-[11px] text-[#8E9FB8]">{subtext}</p>
      </div>
    </div>
  );
}
