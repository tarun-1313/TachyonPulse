import React, { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { dashboardService, websitesService } from "../services/api";

export default function SettingsPage() {
  const [dbConnected, setDbConnected] = useState(null);

  useEffect(() => {
    dashboardService
      .getSummary()
      .then((data) => setDbConnected(data.database_connected))
      .catch(() => setDbConnected(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-6 shadow-lg shadow-black/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#648CFF]/25 bg-[#648CFF]/10 text-[#648CFF]">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#E5ECF5]">
                Platform Settings
              </h2>
              <p className="text-xs text-[#8E9FB8]">
                Environment and runtime connection diagnostics
              </p>
            </div>
          </div>
          <StatusBadge
            label={
              dbConnected === null
                ? "Checking..."
                : dbConnected
                  ? "Database Connected"
                  : "Database Offline"
            }
            variant={
              dbConnected === null
                ? "neutral"
                : dbConnected
                  ? "success"
                  : "error"
            }
          />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4">
            <p className="text-xs text-[#8E9FB8]">Configured Backend API URL</p>
            <p className="mt-1 font-mono text-sm font-medium text-[#648CFF]">
              {websitesService.apiBaseUrl}
            </p>
          </div>
          <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4">
            <p className="text-xs text-[#8E9FB8]">Design System</p>
            <p className="mt-1 text-sm font-medium text-[#E5ECF5]">
              Midnight Aurora &middot; Live Monitoring Enabled
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
