import React from "react";
import { Bell } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";

export default function AlertsPage() {
  return (
    <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-8 text-center shadow-card">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#E5A33D]/15 text-[#B7791F]">
        <Bell className="h-6 w-6" />
      </div>
      <div className="mt-4 flex items-center justify-center gap-2">
        <h2 className="text-lg font-semibold text-[#172B3A]">Alerts</h2>
        <DemoBadge label="Placeholder" />
      </div>
      <p className="mx-auto mt-2 max-w-lg text-sm text-[#718096]">
        Threshold rules, downtime notifications, and anomaly alerts will be
        configured here in upcoming development phases.
      </p>
    </div>
  );
}
