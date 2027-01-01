import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCircle2, RefreshCw } from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { alertsService } from "../services/api";

export default function AlertsPage({ searchQuery = "" }) {
  const [alerts, setAlerts] = useState([]);
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [localSearch, setLocalSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async () => {
    try {
      const data = await alertsService.listAlerts({
        severity: severityFilter !== "all" ? severityFilter : undefined,
        status_filter: statusFilter !== "all" ? statusFilter : undefined,
        search: (localSearch || searchQuery).trim() || undefined,
      });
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
  }, [severityFilter, statusFilter, localSearch, searchQuery]);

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

  const normalizedQuery = (localSearch || searchQuery).trim().toLowerCase();
  const filteredAlerts = normalizedQuery
    ? alerts.filter(
        (a) =>
          a.title.toLowerCase().includes(normalizedQuery) ||
          a.message.toLowerCase().includes(normalizedQuery)
      )
    : alerts;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#F5B85B]/25 bg-[#F5B85B]/10 text-[#F5B85B]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#E5ECF5]">Alerts</h2>
            <p className="text-xs text-[#8E9FB8]">
              Real incidents triggered by offline websites, high CPU, or
              event-loop blocking
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search alerts..."
            className="rounded-[10px] border border-white/[0.08] bg-[#0B1221] px-3 py-1.5 text-xs text-[#E5ECF5] placeholder-[#718096]"
          />
          <select
            aria-label="Severity filter"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-2.5 py-1.5 text-xs text-[#E5ECF5]"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>
          <select
            aria-label="Status filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-2.5 py-1.5 text-xs text-[#E5ECF5]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="resolved">Resolved</option>
          </select>
          {(localSearch || severityFilter !== "all" || statusFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch("");
                setSeverityFilter("all");
                setStatusFilter("all");
              }}
              className="rounded-[10px] bg-[#1D2B40] px-2.5 py-1.5 text-xs text-[#8E9FB8] hover:text-[#E5ECF5]"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={loadAlerts}
            className="inline-flex items-center gap-1.5 self-start rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-3 py-2 text-xs font-medium text-[#E5ECF5] transition-colors hover:bg-[#243650] sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#45D6C5]" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#F16D83]/30 bg-[#F16D83]/10 p-4 text-xs text-[#F16D83]">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] shadow-lg shadow-black/20">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#8E9FB8]">
            Loading alerts...
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#8E9FB8]">
            {normalizedQuery
              ? `No alerts match "${searchQuery}".`
              : "No data available yet."}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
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
                    <h3 className="text-sm font-semibold text-[#E5ECF5]">
                      {alert.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#8E9FB8]">{alert.message}</p>
                  <p className="text-[11px] text-[#6F829E]">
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
                    className="inline-flex items-center gap-1.5 self-start rounded-[10px] border border-[#45D6C5]/25 bg-[#45D6C5]/10 px-3 py-1.5 text-xs font-medium text-[#45D6C5] transition-colors hover:bg-[#45D6C5]/20 sm:self-auto"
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
