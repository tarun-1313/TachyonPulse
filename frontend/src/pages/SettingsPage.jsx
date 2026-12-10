import React from "react";
import { Settings } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";
import { websitesService } from "../services/api";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#263244] bg-[#151D2B] p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-700/40 text-slate-300">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Platform Settings
              </h2>
              <p className="text-xs text-slate-400">
                Week 1 environment and connection overview
              </p>
            </div>
          </div>
          <DemoBadge label="Placeholder" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-[#263244] bg-[#0B0F19] p-4">
            <p className="text-xs text-slate-400">Configured Backend API URL</p>
            <p className="mt-1 font-mono text-sm text-blue-400">
              {websitesService.apiBaseUrl}
            </p>
          </div>
          <div className="rounded-lg border border-[#263244] bg-[#0B0F19] p-4">
            <p className="text-xs text-slate-400">Build Stage</p>
            <p className="mt-1 text-sm font-medium text-white">
              Week 1 — Foundation
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
