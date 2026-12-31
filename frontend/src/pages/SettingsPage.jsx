import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Settings, Trash2 } from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { agentsService, apmService, websitesService } from "../services/api";

export default function SettingsPage() {
  const [diag, setDiag] = useState(null);
  const [actionMessage, setActionMessage] = useState("");
  const [error, setError] = useState("");

  const loadDiagnostics = useCallback(async () => {
    try {
      setError("");
      const data = await apmService.getDiagnostics();
      setDiag(data);
    } catch (err) {
      setError(
        err?.response?.data?.detail || err.message || "Failed to load diagnostics"
      );
    }
  }, []);

  useEffect(() => {
    loadDiagnostics();
  }, [loadDiagnostics]);

  const handleCleanupAgents = async () => {
    try {
      setError("");
      const res = await agentsService.cleanupStaleAgents();
      setActionMessage(
        `Removed ${res.removed_agents} disconnected agent(s) and resolved ${res.resolved_alerts} stale disconnect alert(s). Historical profiling sessions were preserved.`
      );
      await loadDiagnostics();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Cleanup failed");
    }
  };

  const handleClearDemo = async () => {
    try {
      setError("");
      const res = await apmService.clearDemoTelemetry();
      setActionMessage(
        `Cleared ${res.deleted_traces} demo trace(s), ${res.deleted_services} demo service(s), and ${res.deleted_recommendations} demo recommendation(s). Real monitoring history is untouched.`
      );
      await loadDiagnostics();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Demo cleanup failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-6 shadow-lg shadow-black/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#648CFF]/25 bg-[#648CFF]/10 text-[#648CFF]">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#E5ECF5]">
                Platform Settings &amp; Diagnostics
              </h2>
              <p className="text-xs text-[#8E9FB8]">
                Non-sensitive runtime configuration, database health, and telemetry hygiene
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge
              label={
                diag === null
                  ? "Checking..."
                  : diag.database_connected
                    ? "Database Connected"
                    : "Database Offline"
              }
              variant={
                diag === null
                  ? "neutral"
                  : diag.database_connected
                    ? "success"
                    : "error"
              }
            />
            <button
              type="button"
              onClick={loadDiagnostics}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#E5ECF5] hover:bg-[#243650]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#45D6C5]" />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-[#F16D83]/30 bg-[#F16D83]/10 px-4 py-2.5 text-xs text-[#F16D83]">
            {error}
          </div>
        )}

        {actionMessage && (
          <div className="mt-4 rounded-lg border border-[#45D6C5]/30 bg-[#45D6C5]/10 px-4 py-2.5 text-xs text-[#45D6C5]">
            {actionMessage}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4">
            <p className="text-xs text-[#8E9FB8]">Configured Backend API URL</p>
            <p className="mt-1 font-mono text-sm font-medium text-[#648CFF]">
              {websitesService.apiBaseUrl}
            </p>
          </div>
          <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4">
            <p className="text-xs text-[#8E9FB8]">Environment &amp; Version</p>
            <p className="mt-1 text-sm font-medium text-[#E5ECF5]">
              {diag ? `${diag.app_name} v${diag.app_version} (${diag.environment})` : "Loading..."}
            </p>
          </div>
          <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4">
            <p className="text-xs text-[#8E9FB8]">Agents (Connected / Total)</p>
            <p className="mt-1 text-sm font-medium text-[#45D6C5]">
              {diag ? `${diag.connected_agents} / ${diag.total_agents}` : "—"}
            </p>
          </div>
          <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4">
            <p className="text-xs text-[#8E9FB8]">Monitoring Interval</p>
            <p className="mt-1 text-sm font-medium text-[#E5ECF5]">
              {diag
                ? `${diag.monitor_interval_seconds}s (Background: ${
                    diag.background_monitor_enabled ? "Enabled" : "Disabled"
                  })`
                : "—"}
            </p>
          </div>
          <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4">
            <p className="text-xs text-[#8E9FB8]">Agent Offline Threshold</p>
            <p className="mt-1 text-sm font-medium text-[#E5ECF5]">
              {diag ? `${diag.agent_offline_threshold_seconds}s` : "—"}
            </p>
          </div>
          <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4">
            <p className="text-xs text-[#8E9FB8]">Traces (Demo / Total)</p>
            <p className="mt-1 text-sm font-medium text-[#E5ECF5]">
              {diag ? `${diag.demo_traces} demo / ${diag.total_traces} total` : "—"}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-white/[0.06] pt-5">
          <button
            type="button"
            onClick={handleCleanupAgents}
            className="inline-flex items-center gap-2 rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-4 py-2 text-xs font-medium text-[#E5ECF5] hover:bg-[#243650]"
          >
            <Trash2 className="h-3.5 w-3.5 text-[#F5B85B]" />
            Clean Up Disconnected Agents
          </button>
          <button
            type="button"
            onClick={handleClearDemo}
            className="inline-flex items-center gap-2 rounded-[10px] border border-[#F5B85B]/30 bg-[#F5B85B]/10 px-4 py-2 text-xs font-medium text-[#F5B85B] hover:bg-[#F5B85B]/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Demo Telemetry
          </button>
        </div>
      </div>
    </div>
  );
}
