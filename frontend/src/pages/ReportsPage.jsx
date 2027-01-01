import React, { useCallback, useEffect, useState } from "react";
import { Download, Eye, FileBarChart2, RefreshCw } from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { dashboardService } from "../services/api";

export default function ReportsPage({ searchQuery = "" }) {
  const [rows, setRows] = useState([]);
  const [days, setDays] = useState(7);
  const [reportType, setReportType] = useState("overall");
  const [reportApp, setReportApp] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    try {
      const data = await dashboardService.getReports(days);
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
  }, [days]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handlePreviewHtml = async () => {
    setPreviewing(true);
    try {
      setError("");
      const html = await dashboardService.fetchHtmlReport({
        reportType,
        appName: reportApp,
        days,
      });
      setPreviewHtml(html);
    } catch (err) {
      setError(
        err?.response?.data?.detail || err?.message || "Failed to generate HTML report."
      );
    } finally {
      setPreviewing(false);
    }
  };

  const downloadUrl = dashboardService.getHtmlReportDownloadUrl({
    reportType,
    appName: reportApp,
    days,
  });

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
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#45D6C5]/25 bg-[#45D6C5]/10 text-[#45D6C5]">
            <FileBarChart2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#E5ECF5]">
              Availability &amp; Latency Reports
            </h2>
            <p className="text-xs text-[#8E9FB8]">
              Aggregated uptime and response-time percentiles computed from
              database check history
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Reporting window"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-2.5 py-2 text-xs text-[#E5ECF5]"
          >
            <option value={1}>Last 24 hours</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={365}>Last 365 days</option>
          </select>
          <button
            type="button"
            onClick={loadReports}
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

      {/* Exportable HTML Performance Reports */}
      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#E5ECF5]">
              Exportable HTML Performance Reports
            </h3>
            <p className="mt-0.5 text-xs text-[#8E9FB8]">
              Generate offline-ready, print-friendly HTML reports backed by real stored telemetry.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Report type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-2.5 py-2 text-xs text-[#E5ECF5]"
            >
              <option value="overall">Overall Performance Summary</option>
              <option value="availability">Website Availability Report</option>
              <option value="performance">Application Performance Report</option>
              <option value="profiling">Python Profiling Report</option>
              <option value="blocking">Event Loop Blocking Report</option>
              <option value="hung_snapshots">Hung-Process Diagnostic Report</option>
              <option value="differential">Differential Analysis Report</option>
              <option value="tracing">Distributed Request Tracing Report</option>
            </select>
            <input
              type="text"
              value={reportApp}
              onChange={(e) => setReportApp(e.target.value)}
              placeholder="Filter app (optional)..."
              className="rounded-[10px] border border-white/[0.08] bg-[#0B1221] px-3 py-2 text-xs text-[#E5ECF5] placeholder-[#718096]"
            />
            <button
              type="button"
              onClick={handlePreviewHtml}
              disabled={previewing}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-3 py-2 text-xs font-medium text-[#E5ECF5] hover:bg-[#243650]"
            >
              <Eye className="h-3.5 w-3.5 text-[#648CFF]" />
              {previewing ? "Generating..." : "Preview HTML"}
            </button>
            <a
              href={downloadUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#45D6C5] px-3 py-2 text-xs font-semibold text-[#080D18] hover:bg-[#5ce0d0]"
            >
              <Download className="h-3.5 w-3.5" />
              Export HTML Report
            </a>
          </div>
        </div>
        {previewHtml && (
          <div className="mt-4 overflow-hidden rounded-lg border border-white/[0.08] bg-[#080D18]">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2 text-xs text-[#8E9FB8]">
              <span>Report Preview</span>
              <button
                type="button"
                onClick={() => setPreviewHtml("")}
                className="text-xs text-[#E5ECF5] hover:text-[#45D6C5]"
              >
                Close Preview
              </button>
            </div>
            <iframe
              title="HTML Report Preview"
              sandbox=""
              srcDoc={previewHtml}
              className="h-80 w-full border-0 bg-[#080D18]"
            />
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#111C2D] shadow-lg shadow-black/20">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.07] bg-[#0B1221] text-xs uppercase tracking-wider text-[#8E9FB8]">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Target</th>
                <th className="px-5 py-3.5 font-semibold">Checks</th>
                <th className="px-5 py-3.5 font-semibold">Availability</th>
                <th className="px-5 py-3.5 font-semibold">Avg Latency</th>
                <th className="px-5 py-3.5 font-semibold">Min / Max</th>
                <th className="px-5 py-3.5 font-semibold">Current Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-[#8E9FB8]"
                  >
                    Loading report data...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-[#8E9FB8]"
                  >
                    {normalizedQuery
                      ? `No reports match "${searchQuery}".`
                      : "No data available yet."}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.website_id} className="transition-colors hover:bg-[#1D2B40]/50">
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#E5ECF5]">{row.name}</p>
                      <p className="text-xs text-[#8E9FB8]">{row.url}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#E5ECF5]">
                      {row.online_checks} / {row.total_checks}
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold text-[#45D6C5]">
                      {row.availability_percent != null
                        ? `${row.availability_percent}%`
                        : "—"}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-[#648CFF]">
                      {row.avg_response_time_ms != null
                        ? `${row.avg_response_time_ms} ms`
                        : "—"}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-[#8E9FB8]">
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
