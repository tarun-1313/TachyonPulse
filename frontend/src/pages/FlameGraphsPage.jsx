import React from "react";
import { Flame } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";

export default function FlameGraphsPage() {
  return (
    <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400 ring-1 ring-purple-500/30">
        <Flame className="h-6 w-6" />
      </div>
      <div className="mt-4 flex items-center justify-center gap-2">
        <h2 className="text-lg font-semibold text-white">Flame Graphs</h2>
        <DemoBadge label="Coming Soon" />
      </div>
      <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">
        Interactive call-stack flame graph profiling will be available in a
        future development stage. Once the Python profiling agent captures stack
        samples, you will be able to inspect hot functions and asyncio blocking
        frames here.
      </p>
    </div>
  );
}
