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
      <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-6 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-cyan-500/20 bg-cyan-500/10 text-cyan-400">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Platform Settings
              </h2>
              <p className="text-xs text-slate-400">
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
          <div className="rounded-[10px] border border-slate-800 bg-[#080E1A] p-4">
            <p className="text-xs text-slate-400">Configured Backend API URL</p>
            <p className="mt-1 font-mono text-sm font-medium text-cyan-400">
              {websitesService.apiBaseUrl}
            </p>
          </div>
          <div className="rounded-[10px] border border-slate-800 bg-[#080E1A] p-4">
            <p className="text-xs text-slate-400">Design System</p>
            <p className="mt-1 text-sm font-medium text-white">
              Midnight Navy &middot; Live Monitoring Enabled
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
