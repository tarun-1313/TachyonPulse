import React, { useCallback, useEffect, useState } from "react";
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
import { agentsService, dashboardService } from "../services/api";

export default function OverviewPage({ backendHealth }) {
  const { status, healthData, errorMessage, refresh } = backendHealth;
  const isConnected = status === "connected";
  const isChecking = status === "checking";

  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState({
    response_time_series: [],
    availability_history: [],
    recent_activity: [],
  });
  const [agentMetrics, setAgentMetrics] = useState([]);
  const [loadError, setLoadError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const [summaryData, chartsData, agentsData] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getCharts(),
        agentsService.listAgents(),
      ]);
      setSummary(summaryData);
      setCharts(chartsData);
      setLoadError("");

      if (agentsData.length > 0) {
        const metrics = await agentsService.getAgentMetrics(agentsData[0].id);
        setAgentMetrics(metrics);
      } else {
        setAgentMetrics([]);
      }
    } catch (err) {
      setLoadError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to load dashboard metrics."
      );
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(loadDashboard, 15000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  const handleRecheck = () => {
    refresh();
    loadDashboard();
  };

  const connectedAgents = summary?.connected_agents ?? 0;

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
                  ? summary?.database_connected
                    ? "API & Database connected"
                    : "GET /api/v1/health responding normally"
                  : isChecking
                    ? "Connecting to /api/v1/health..."
                    : `${errorMessage} Start FastAPI on port 8000 to connect.`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRecheck}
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
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                connectedAgents > 0 ? "bg-[#159B72]" : "bg-[#E5A33D]"
              }`}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#172B3A]">
                Local Agent:{" "}
                {connectedAgents > 0 ? "Connected" : "Disconnected"}
              </p>
              <p className="text-xs text-[#718096]">
                {connectedAgents > 0
                  ? `${connectedAgents} active agent(s) reporting`
                  : "Start local_agent.py for localhost checks"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-[#D95757]/30 bg-[#D95757]/10 p-4 text-xs text-[#D95757]">
          {loadError}
        </div>
      )}

      {/* Real Summary Metric Cards */}
      <section aria-label="Dashboard summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <SummaryCard
            label="Total Websites"
            value={summary ? String(summary.total_websites) : "—"}
            subtext="Registered in database"
            accent="blue"
            icon={Globe}
          />
          <SummaryCard
            label="Websites Online"
            value={
              summary
                ? `${summary.websites_online} / ${summary.total_websites}`
                : "—"
            }
            subtext="Verified by HTTP checks"
            accent="green"
            icon={CheckCircle2}
          />
          <SummaryCard
            label="Avg Response Time"
            value={
              summary?.avg_response_time_ms != null
                ? `${summary.avg_response_time_ms} ms`
                : "—"
            }
            subtext={
              summary?.avg_response_time_ms != null
                ? "Measured across recent checks"
                : "No monitoring data available yet"
            }
            accent="purple"
            icon={Gauge}
          />
          <SummaryCard
            label="Connected Python Agents"
            value={summary ? String(summary.connected_agents) : "—"}
            subtext={
              summary
                ? `${summary.total_agents} registered total`
                : "Awaiting backend"
            }
            accent="amber"
            icon={Cpu}
          />
          <SummaryCard
            label="Active Alerts"
            value={summary ? String(summary.active_alerts) : "—"}
            subtext="Unresolved incidents"
            accent="red"
            icon={AlertTriangle}
          />
        </div>
      </section>

      {/* Real Website Charts */}
      <section aria-label="Website monitoring charts">
        <WebsitePerformanceCharts
          responseTimeSeries={charts.response_time_series}
          availabilityHistory={charts.availability_history}
        />
      </section>

      {/* Real Profiler Charts */}
      <section aria-label="Python profiler charts" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#172B3A]">
            Python Runtime Telemetry
          </h2>
          <span className="text-xs text-[#718096]">
            {agentMetrics.length > 0
              ? `${agentMetrics.length} recent sample(s)`
              : "No agent samples recorded yet"}
          </span>
        </div>
        <ProfilerPerformanceCharts agentMetrics={agentMetrics} />
      </section>

      {/* Real Recent Activity */}
      <section aria-label="Recent activity">
        <RecentActivity activities={charts.recent_activity} />
      </section>
    </div>
  );
}
