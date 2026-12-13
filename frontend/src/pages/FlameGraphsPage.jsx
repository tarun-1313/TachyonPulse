import React from "react";
import { Flame } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";

export default function FlameGraphsPage() {
  return (
    <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-8 text-center shadow-card">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#087E8B]/10 text-[#087E8B]">
        <Flame className="h-6 w-6" />
      </div>
      <div className="mt-4 flex items-center justify-center gap-2">
        <h2 className="text-lg font-semibold text-[#172B3A]">Flame Graphs</h2>
        <DemoBadge label="Not Implemented Yet" />
      </div>
      <p className="mx-auto mt-2 max-w-lg text-sm text-[#718096]">
        Call-stack sampling and interactive flame graph rendering are planned for
        a future phase. Process-level CPU, memory, and event-loop delay
        profiling are active on the Python Profiler page.
      </p>
    </div>
  );
}
