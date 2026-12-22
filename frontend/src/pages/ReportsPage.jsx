import React, { useCallback, useEffect, useState } from "react";
import { FileBarChart2, RefreshCw } from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { dashboardService } from "../services/api";

export default function ReportsPage({ searchQuery = "" }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    try {
      const data = await dashboardService.getReports();
      setRows(data);
      setError("");
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to load availability reports."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRows = normalizedQuery
    ? rows.filter(
        (r) =>
          r.name.toLowerCase().includes(normalizedQuery) ||
          r.url.toLowerCase().includes(normalizedQuery)
      )
    : rows;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-card sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
            <FileBarChart2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Availability &amp; Latency Reports
            </h2>
            <p className="text-xs text-slate-400">
              Aggregated uptime and response-time percentiles computed from
              database check history
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadReports}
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

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1526] shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#080E1A] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Target</th>
                <th className="px-5 py-3.5 font-semibold">Checks</th>
                <th className="px-5 py-3.5 font-semibold">Availability</th>
                <th className="px-5 py-3.5 font-semibold">Avg Latency</th>
                <th className="px-5 py-3.5 font-semibold">Min / Max</th>
                <th className="px-5 py-3.5 font-semibold">Current Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-slate-400"
                  >
                    Loading report data...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-slate-400"
                  >
                    {normalizedQuery
                      ? `No reports match "${searchQuery}".`
                      : "No data available yet."}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.website_id} className="transition-colors hover:bg-slate-800/40">
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">{row.name}</p>
                      <p className="text-xs text-slate-400">{row.url}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-200">
                      {row.online_checks} / {row.total_checks}
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold text-white">
                      {row.availability_percent != null
                        ? `${row.availability_percent}%`
                        : "—"}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-cyan-300">
                      {row.avg_response_time_ms != null
                        ? `${row.avg_response_time_ms} ms`
                        : "—"}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-400">
                      {row.min_response_time_ms != null
                        ? `${row.min_response_time_ms} / ${row.max_response_time_ms} ms`
                        : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        label={row.status}
                        variant={
                          row.status === "online"
                            ? "success"
                            : row.status === "offline" ||
                                row.status === "dns_failed" ||
                                row.status === "error"
                              ? "error"
                              : "warning"
                        }
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
