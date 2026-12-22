import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Cpu,
  RefreshCw,
  Server,
  Terminal,
  Wifi,
  WifiOff,
} from "lucide-react";
import StatusBadge from "../components/common/StatusBadge";
import { ProfilerPerformanceCharts } from "../components/dashboard/PerformanceCharts";
import { agentsService, profilingService } from "../services/api";

export default function PythonProfilerPage() {
  const [agents, setAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAgents = useCallback(async () => {
    try {
      const [data, findingsList] = await Promise.all([
        agentsService.listAgents(),
        profilingService.listFindings(),
      ]);
      setAgents(data);
      setFindings(findingsList);
      setError("");
      if (data.length > 0) {
        const targetId = selectedAgentId ?? data[0].id;
        setSelectedAgentId(targetId);
        const samples = await agentsService.getAgentMetrics(targetId);
        setMetrics(samples);
      } else {
        setMetrics([]);
      }
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to load Python agent telemetry."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedAgentId]);

  useEffect(() => {
    loadAgents();
    const timer = setInterval(loadAgents, 10000);
    return () => clearInterval(timer);
  }, [loadAgents]);

  const activeAgent =
    agents.find((a) => a.id === selectedAgentId) || agents[0] || null;
  const isConnected = activeAgent?.status === "connected";
  const latest = activeAgent?.latest_metric || null;

  return (
    <div className="space-y-6">
      {/* Header & Connection Status */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-lg shadow-black/20 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Python Application Profiler
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Live CPU, RSS memory, thread count, and asyncio event-loop delay
              from authenticated local Python agents.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge
            label={
              loading
                ? "Checking..."
                : activeAgent
                  ? isConnected
                    ? "Connected"
                    : "Disconnected"
                  : "Not Connected"
            }
            variant={
              isConnected ? "success" : activeAgent ? "error" : "warning"
            }
          />
          <button
            type="button"
            onClick={loadAgents}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-slate-700 bg-[#080E1A] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Agent Connection & Process Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Registered Agents ({agents.length})
            </h3>
            {isConnected ? (
              <Wifi className="h-4 w-4 text-emerald-400" />
            ) : (
              <WifiOff className="h-4 w-4 text-slate-400" />
            )}
          </div>

          {agents.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-800 bg-[#080E1A] p-6 text-center">
              <p className="text-sm font-medium text-white">
                No Python Agent Connected
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Run the local agent below to stream process metrics and
                localhost checks.
              </p>
            </div>
          ) : (
            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
              {agents.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setSelectedAgentId(agent.id)}
                  className={`flex w-full items-center justify-between rounded-[10px] border p-3 text-left transition-colors ${
                    agent.id === activeAgent?.id
                      ? "border-cyan-500/60 bg-cyan-500/10"
                      : "border-slate-800 bg-[#080E1A] hover:border-slate-700"
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {agent.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {agent.hostname || "localhost"} &middot; Last seen:{" "}
                      {agent.last_seen_at
                        ? new Date(agent.last_seen_at).toLocaleTimeString()
                        : "Never"}
                    </p>
                  </div>
                  <StatusBadge
                    label={
                      agent.status === "connected"
                        ? "Connected"
                        : "Disconnected"
                    }
                    variant={
                      agent.status === "connected" ? "success" : "error"
                    }
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Process Information
            </h3>
            <Server className="h-4 w-4 text-slate-400" />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-[10px] border border-slate-800 bg-[#080E1A] p-3">
              <dt className="text-slate-400">Process ID (PID)</dt>
              <dd className="mt-1 font-mono font-medium text-white">
                {activeAgent?.pid ?? "—"}
              </dd>
            </div>
            <div className="rounded-[10px] border border-slate-800 bg-[#080E1A] p-3">
              <dt className="text-slate-400">Python Runtime</dt>
              <dd className="mt-1 font-mono font-medium text-white">
                {activeAgent?.python_version ?? "—"}
              </dd>
            </div>
            <div className="rounded-[10px] border border-slate-800 bg-[#080E1A] p-3">
              <dt className="text-slate-400">Event Loop Delay</dt>
              <dd className="mt-1 font-mono font-medium text-cyan-300">
                {latest?.event_loop_delay_ms != null
                  ? `${latest.event_loop_delay_ms} ms`
                  : "—"}
              </dd>
            </div>
            <div className="rounded-[10px] border border-slate-800 bg-[#080E1A] p-3">
              <dt className="text-slate-400">Active Threads</dt>
              <dd className="mt-1 font-mono font-medium text-white">
                {latest?.thread_count ?? "—"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Real CPU & Memory Charts */}
      <ProfilerPerformanceCharts agentMetrics={metrics} />

      {/* Blocking Call Findings */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-lg shadow-black/20">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">
              Event-Loop Blocking Findings ({findings.length})
            </h3>
          </div>
        </div>

        {findings.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-slate-800 bg-[#080E1A] p-6 text-center text-xs text-slate-400">
            No data available yet.
          </div>
        ) : (
          <div className="space-y-3">
            {findings.map((f) => (
              <div
                key={f.id}
                className="rounded-[10px] border border-slate-800 bg-[#080E1A] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={f.severity.toUpperCase()}
                      variant={f.severity === "critical" ? "error" : "warning"}
                    />
                    <span className="text-xs font-semibold text-white">
                      Blocking operation inside async route: {f.function_name} (
                      {f.blocking_call})
                    </span>
                  </div>
                  <span className="font-mono text-xs text-cyan-300">
                    ~{f.observed_delay_ms} ms &middot; PID {f.process_id}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-slate-400">
                  {f.filename}:{f.line_number}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Local Agent Execution Command */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5 shadow-lg shadow-black/20">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">
            Start Local Monitoring &amp; Profiling Agent
          </h3>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Run the authenticated local agent from the repository root to profile
          a local Python process (or the simulator PID) and execute localhost
          checks:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-[10px] border border-slate-800 bg-[#060B14] p-4 font-mono text-xs text-cyan-300">
          {`.\\.venv\\Scripts\\python.exe agent\\local_agent.py --backend http://127.0.0.1:8000 --token tachyon-dev-agent-key`}
        </pre>
      </div>
    </div>
  );
}
