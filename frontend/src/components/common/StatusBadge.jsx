import React from "react";

const VARIANT_STYLES = {
  success: "border-[#45D6C5]/25 bg-[#45D6C5]/10 text-[#45D6C5]",
  warning: "border-[#F5B85B]/25 bg-[#F5B85B]/10 text-[#F5B85B]",
  error: "border-[#F16D83]/25 bg-[#F16D83]/10 text-[#F16D83]",
  info: "border-[#648CFF]/25 bg-[#648CFF]/10 text-[#648CFF]",
  neutral: "border-white/[0.08] bg-[#1D2B40] text-[#8E9FB8]",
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
