import React from "react";
import { Bell } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";

export default function AlertsPage() {
  return (
    <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
        <Bell className="h-6 w-6" />
      </div>
      <div className="mt-4 flex items-center justify-center gap-2">
        <h2 className="text-lg font-semibold text-white">Alerts</h2>
        <DemoBadge label="Placeholder" />
      </div>
      <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">
        Threshold rules, downtime notifications, and anomaly alerts will be
        configured here in upcoming development phases.
      </p>
    </div>
  );
}
