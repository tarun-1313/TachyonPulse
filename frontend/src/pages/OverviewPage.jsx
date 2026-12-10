import React from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Gauge,
  Globe,
  WifiOff,
} from "lucide-react";
import SummaryCard from "../components/dashboard/SummaryCard";
import PerformanceCharts from "../components/dashboard/PerformanceCharts";
import RecentActivity from "../components/dashboard/RecentActivity";
import { DEMO_SUMMARY_METRICS } from "../utils/demoData";

const METRIC_ICONS = {
  "total-websites": Globe,
  "websites-online": CheckCircle2,
  "avg-response": Gauge,
  "connected-agents": Cpu,
  "active-alerts": AlertTriangle,
};

export default function OverviewPage({ backendHealth }) {
  const { status, healthData, errorMessage, refresh } = backendHealth;

  return (
    <div className="space-y-6">
      {/* Live Backend Connection Banner */}
      <div
        className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
          status === "connected"
            ? "border-emerald-500/30 bg-emerald-500/10"
            : status === "checking"
              ? "border-blue-500/30 bg-blue-500/10"
              : "border-rose-500/30 bg-rose-500/10"
        }`}
      >
        <div className="flex items-start gap-3 sm:items-center">
          {status === "connected" ? (
            <Activity className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400 sm:mt-0" />
          ) : (
            <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-rose-400 sm:mt-0" />
          )}
          <div>
            <p className="text-sm font-medium text-white">
              {status === "connected"
                ? `Backend Connected — ${healthData?.application} v${healthData?.version}`
                : status === "checking"
                  ? "Checking TachyonPulse backend connection..."
                  : "Backend Disconnected"}
            </p>
            <p className="text-xs text-slate-300">
              {status === "connected"
                ? "GET /api/v1/health responded with status: healthy."
                : status === "checking"
                  ? "Attempting to reach GET /api/v1/health."
                  : `${errorMessage} Start the FastAPI server on port 8000 to connect.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="self-start rounded-lg border border-white/15 bg-[#111827]/70 px-3 py-1.5 text-xs font-medium text-white hover:bg-[#111827] sm:self-auto"
        >
          Recheck Health
        </button>
      </div>

      {/* Summary Cards */}
      <section aria-label="Dashboard summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {DEMO_SUMMARY_METRICS.map((metric) => (
            <SummaryCard
              key={metric.id}
              label={metric.label}
              value={metric.value}
              subtext={metric.subtext}
              accent={metric.accent}
              icon={METRIC_ICONS[metric.id]}
            />
          ))}
        </div>
      </section>

      {/* Performance Charts */}
      <section aria-label="Performance charts">
        <PerformanceCharts />
      </section>

      {/* Recent Activity */}
      <section aria-label="Recent activity">
        <RecentActivity />
      </section>
    </div>
  );
}
