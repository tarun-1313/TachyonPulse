import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCircle2, RefreshCw } from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { alertsService } from "../services/api";

export default function AlertsPage({ searchQuery = "" }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async () => {
    try {
      const data = await alertsService.listAlerts();
      setAlerts(data);
      setError("");
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to load alerts from backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleResolve = async (alertId) => {
    try {
      await alertsService.resolveAlert(alertId);
      await loadAlerts();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to resolve alert.");
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAlerts = normalizedQuery
    ? alerts.filter(
        (a) =>
          a.title.toLowerCase().includes(normalizedQuery) ||
          a.message.toLowerCase().includes(normalizedQuery)
      )
    : alerts;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-card sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-amber-500/20 bg-amber-500/10 text-amber-400">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Alerts</h2>
            <p className="text-xs text-slate-400">
              Real incidents triggered by offline websites, high CPU, or
              event-loop blocking
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadAlerts}
          className="inline-flex items-center gap-1.5 self-start rounded-[10px] border border-slate-800 bg-[#080E1A] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:bg-slate-900 sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-[#0D1526] shadow-card">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Loading alerts...
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            {normalizedQuery
              ? `No alerts match "${searchQuery}".`
              : "No data available yet."}
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      label={
                        alert.is_resolved
                          ? "Resolved"
                          : alert.severity.toUpperCase()
                      }
                      variant={
                        alert.is_resolved
                          ? "success"
                          : alert.severity === "critical"
                            ? "error"
                            : "warning"
                      }
                    />
                    <h3 className="text-sm font-semibold text-white">
                      {alert.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400">{alert.message}</p>
                  <p className="text-[11px] text-slate-500">
                    Triggered: {new Date(alert.created_at).toLocaleString()}
                    {alert.resolved_at &&
                      ` · Resolved: ${new Date(
                        alert.resolved_at
                      ).toLocaleString()}`}
                  </p>
                </div>

                {!alert.is_resolved && (
                  <button
                    type="button"
                    onClick={() => handleResolve(alert.id)}
                    className="inline-flex items-center gap-1.5 self-start rounded-[10px] border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 sm:self-auto"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
