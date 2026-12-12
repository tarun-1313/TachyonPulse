import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Gauge,
  Globe,
  RefreshCw,
} from "lucide-react";
import SummaryCard from "../components/dashboard/SummaryCard";
import {
  ProfilerPerformanceCharts,
  WebsitePerformanceCharts,
} from "../components/dashboard/PerformanceCharts";
import RecentActivity from "../components/dashboard/RecentActivity";
import {
  DEMO_LOCAL_AGENT_STATUS,
  DEMO_SUMMARY_METRICS,
} from "../utils/demoData";

const METRIC_ICONS = {
  "total-websites": Globe,
  "websites-online": CheckCircle2,
  "avg-response": Gauge,
  "connected-agents": Cpu,
  "active-alerts": AlertTriangle,
};

export default function OverviewPage({ backendHealth }) {
  const { status, healthData, errorMessage, refresh } = backendHealth;
  const isConnected = status === "connected";
  const isChecking = status === "checking";

  return (
    <div className="space-y-6">
      {/* Compact Backend & Local Agent Status Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] px-4 py-3 shadow-card sm:flex-row sm:items-center lg:col-span-2">
          <div className="flex items-center gap-3">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                isConnected
                  ? "bg-[#159B72]"
                  : isChecking
                    ? "bg-[#4C9FAD]"
                    : "bg-[#D95757]"
              }`}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-sm font-semibold text-[#172B3A]">
                {isConnected
                  ? `${healthData?.application} Backend Healthy`
                  : isChecking
                    ? "Checking Backend Status..."
                    : "Backend Disconnected"}
              </span>
              {isConnected && healthData?.version && (
                <span className="rounded-md border border-[#E3E9ED] bg-[#F4F7F8] px-2 py-0.5 font-mono text-[11px] font-medium text-[#718096]">
                  v{healthData.version}
                </span>
              )}
              <span className="text-xs text-[#718096]">
                {isConnected
                  ? "GET /api/v1/health responding normally"
                  : isChecking
                    ? "Connecting to /api/v1/health..."
                    : `${errorMessage} Start FastAPI on port 8000 to connect.`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 self-start rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-1.5 text-xs font-medium text-[#172B3A] transition-colors hover:border-[#087E8B]/40 hover:bg-[#FFFFFF] sm:self-auto"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#087E8B] ${
                isChecking ? "animate-spin" : ""
              }`}
            />
            Recheck Health
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] px-4 py-3 shadow-card">
          <div className="flex items-center gap-3">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#E5A33D]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#172B3A]">
                Local Agent: {DEMO_LOCAL_AGENT_STATUS.statusLabel}
              </p>
              <p className="text-xs text-[#718096]">
                Localhost &amp; LAN checks (Week 2+)
              </p>
            </div>
          </div>
          <span className="rounded-md border border-[#E3E9ED] bg-[#F4F7F8] px-2 py-0.5 text-[11px] font-medium text-[#718096]">
            Placeholder
          </span>
        </div>
      </div>

      {/* Summary Metric Cards */}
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

      {/* Primary Website Charts */}
      <section aria-label="Website monitoring charts">
        <WebsitePerformanceCharts />
      </section>

      {/* Profiler Charts Section */}
      <section aria-label="Python profiler charts" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#172B3A]">
            Python Runtime Telemetry Preview
          </h2>
          <span className="text-xs text-[#718096]">
            Sample workload curves
          </span>
        </div>
        <ProfilerPerformanceCharts />
      </section>

      {/* Recent Activity */}
      <section aria-label="Recent activity">
        <RecentActivity />
      </section>
    </div>
  );
}
