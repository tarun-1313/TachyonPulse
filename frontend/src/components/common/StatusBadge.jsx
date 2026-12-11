import React from "react";

const VARIANT_STYLES = {
  success: "border-[#159B72]/25 bg-[#159B72]/10 text-[#159B72]",
  warning: "border-[#E5A33D]/30 bg-[#E5A33D]/10 text-[#B7791F]",
  error: "border-[#D95757]/25 bg-[#D95757]/10 text-[#D95757]",
  info: "border-[#087E8B]/25 bg-[#087E8B]/10 text-[#087E8B]",
  neutral: "border-[#E3E9ED] bg-[#F4F7F8] text-[#718096]",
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
