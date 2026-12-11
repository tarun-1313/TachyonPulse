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
        <DemoBadge label="Coming Soon" />
      </div>
      <p className="mx-auto mt-2 max-w-lg text-sm text-[#718096]">
        Interactive call-stack flame graph profiling will be available in a
        future development stage. Once the Python profiling agent captures stack
        samples, you will be able to inspect hot functions and asyncio blocking
        frames here.
      </p>
    </div>
  );
}
