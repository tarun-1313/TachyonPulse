import React from "react";
import { FileBarChart2 } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";

export default function ReportsPage() {
  return (
    <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
        <FileBarChart2 className="h-6 w-6" />
      </div>
      <div className="mt-4 flex items-center justify-center gap-2">
        <h2 className="text-lg font-semibold text-white">Reports</h2>
        <DemoBadge label="Placeholder" />
      </div>
      <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">
        Historical uptime summaries, latency percentiles, and exportable
        performance reports will be available in a future stage.
      </p>
    </div>
  );
}
