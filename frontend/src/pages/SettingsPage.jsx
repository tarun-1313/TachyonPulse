import React from "react";
import { Settings } from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";
import { websitesService } from "../services/api";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-6 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#087E8B]/10 text-[#087E8B]">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#172B3A]">
                Platform Settings
              </h2>
              <p className="text-xs text-[#718096]">
                Week 1 environment and connection overview
              </p>
            </div>
          </div>
          <DemoBadge label="Placeholder" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] p-4">
            <p className="text-xs text-[#718096]">Configured Backend API URL</p>
            <p className="mt-1 font-mono text-sm font-medium text-[#087E8B]">
              {websitesService.apiBaseUrl}
            </p>
          </div>
          <div className="rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] p-4">
            <p className="text-xs text-[#718096]">Design System &amp; Stage</p>
            <p className="mt-1 text-sm font-medium text-[#172B3A]">
              Arctic Command &middot; Week 1 Foundation
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
