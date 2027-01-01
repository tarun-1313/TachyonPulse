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
  const [hungSnapshots, setHungSnapshots] = useState([]);
  const [selectedSnapshot, setSelectedSnapshot] = useState(null);
  const [snapshotSearch, setSnapshotSearch] = useState("");
  const [snapshotStatusFilter, setSnapshotStatusFilter] = useState("all");
  const [capabilities, setCapabilities] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAgents = useCallback(async () => {
    try {
      const [data, findingsList, snapsList, caps] = await Promise.all([
        agentsService.listAgents(),
        profilingService.listFindings(),
        profilingService.listHungSnapshots({
          search: snapshotSearch.trim() || undefined,
          status_filter: snapshotStatusFilter !== "all" ? snapshotStatusFilter : undefined,
        }),
        profilingService.getRuntimeCapabilities().catch(() => null),
      ]);
      setAgents(data);
      setFindings(findingsList);
      setHungSnapshots(snapsList || []);
      if (caps) setCapabilities(caps);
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
  }, [selectedAgentId, snapshotSearch, snapshotStatusFilter]);

  const handleViewSnapshot = async (snapshotId) => {
    try {
      const detail = await profilingService.getHungSnapshot(snapshotId);
      setSelectedSnapshot(detail);
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to load hung-process snapshot.");
    }
  };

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
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#45D6C5]/25 bg-[#45D6C5]/10 text-[#45D6C5]">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#E5ECF5]">
              Python Application Profiler
            </h2>
            <p className="mt-1 text-xs text-[#8E9FB8]">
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
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#0B1221] px-3 py-1.5 text-xs font-medium text-[#E5ECF5] hover:bg-[#1D2B40]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#45D6C5]" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#F16D83]/25 bg-[#F16D83]/10 p-4 text-xs text-[#F16D83]">
          {error}
        </div>
      )}

      {/* Agent Connection & Process Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#E5ECF5]">
              Registered Agents ({agents.length})
            </h3>
            {isConnected ? (
              <Wifi className="h-4 w-4 text-[#45D6C5]" />
            ) : (
              <WifiOff className="h-4 w-4 text-[#8E9FB8]" />
            )}
          </div>

          {agents.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-white/[0.07] bg-[#0B1221] p-6 text-center">
              <p className="text-sm font-medium text-[#E5ECF5]">
                No Python Agent Connected
              </p>
              <p className="mt-1 text-xs text-[#8E9FB8]">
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
                      ? "border-cyan-500/60 bg-[#45D6C5]/10"
                      : "border-white/[0.07] bg-[#0B1221] hover:border-white/[0.1]"
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-[#E5ECF5]">
                      {agent.name}
                    </p>
                    <p className="text-[11px] text-[#8E9FB8]">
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

        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#E5ECF5]">
              Process Information
            </h3>
            <Server className="h-4 w-4 text-[#8E9FB8]" />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-3">
              <dt className="text-[#8E9FB8]">Process ID (PID)</dt>
              <dd className="mt-1 font-mono font-medium text-[#E5ECF5]">
                {activeAgent?.pid ?? "â€”"}
              </dd>
            </div>
            <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-3">
              <dt className="text-[#8E9FB8]">Python Runtime</dt>
              <dd className="mt-1 font-mono font-medium text-[#E5ECF5]">
                {activeAgent?.python_version ?? "â€”"}
              </dd>
            </div>
            <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-3">
              <dt className="text-[#8E9FB8]">Event Loop Delay</dt>
              <dd className="mt-1 font-mono font-medium text-[#648CFF]">
                {latest?.event_loop_delay_ms != null
                  ? `${latest.event_loop_delay_ms} ms`
                  : "â€”"}
              </dd>
            </div>
            <div className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-3">
              <dt className="text-[#8E9FB8]">Active Threads</dt>
              <dd className="mt-1 font-mono font-medium text-[#E5ECF5]">
                {latest?.thread_count ?? "â€”"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Real CPU & Memory Charts */}
      <ProfilerPerformanceCharts agentMetrics={metrics} />

      {/* Blocking Call Findings */}
      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#F5B85B]" />
            <h3 className="text-sm font-semibold text-[#E5ECF5]">
              Event-Loop Blocking Findings ({findings.length})
            </h3>
          </div>
        </div>

        {findings.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-white/[0.07] bg-[#0B1221] p-6 text-center text-xs text-[#8E9FB8]">
            No data available yet.
          </div>
        ) : (
          <div className="space-y-3">
            {findings.map((f) => (
              <div
                key={f.id}
                className="rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={f.severity.toUpperCase()}
                      variant={f.severity === "critical" ? "error" : "warning"}
                    />
                    <span className="text-xs font-semibold text-[#E5ECF5]">
                      Blocking operation inside async route: {f.function_name} (
                      {f.blocking_call})
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#648CFF]">
                    ~{f.observed_delay_ms} ms &middot; PID {f.process_id}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-[#8E9FB8]">
                  {f.filename}:{f.line_number}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hung-Process Diagnostic Snapshots */}
      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#E5ECF5]">
              Hung-Process Diagnostic Snapshots
            </h3>
            <p className="mt-0.5 text-xs text-[#8E9FB8]">
              One-shot thread &amp; coroutine tracebacks captured automatically on health-check timeouts.
              {capabilities
                ? ` Runtime: Python ${capabilities.python_version} (${capabilities.stack_visibility}).`
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={snapshotSearch}
              onChange={(e) => setSnapshotSearch(e.target.value)}
              placeholder="Search app or trigger..."
              className="rounded-[10px] border border-white/[0.08] bg-[#0B1221] px-3 py-1.5 text-xs text-[#E5ECF5] placeholder-[#718096]"
            />
            <select
              aria-label="Snapshot status filter"
              value={snapshotStatusFilter}
              onChange={(e) => setSnapshotStatusFilter(e.target.value)}
              className="rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-2.5 py-1.5 text-xs text-[#E5ECF5]"
            >
              <option value="all">All Statuses</option>
              <option value="captured">Captured</option>
              <option value="pending">Pending</option>
              <option value="recovered">Recovered</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        {hungSnapshots.length === 0 ? (
          <p className="mt-3 text-xs text-[#8E9FB8]">
            No hung-process snapshots captured yet.
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {hungSnapshots.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-white/[0.07] bg-[#0B1221] p-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={s.status.toUpperCase()}
                      variant={
                        s.status === "captured"
                          ? "warning"
                          : s.status === "failed"
                            ? "error"
                            : "neutral"
                      }
                    />
                    <span className="text-xs font-semibold text-[#E5ECF5]">
                      {s.application_name} (PID {s.process_id || "N/A"})
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8E9FB8]">
                    Trigger: {s.trigger_reason} &middot; {s.thread_count} threads / {s.coroutine_count} tasks
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleViewSnapshot(s.id)}
                  className="rounded-lg bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#45D6C5] hover:bg-[#243650]"
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        )}

        {selectedSnapshot && (
          <div className="mt-4 space-y-4 rounded-xl border border-[#45D6C5]/25 bg-[#080D18] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
              <div>
                <h4 className="text-sm font-semibold text-[#E5ECF5]">
                  Snapshot #{selectedSnapshot.id} · {selectedSnapshot.application_name}
                </h4>
                <p className="text-xs text-[#8E9FB8]">
                  PID {selectedSnapshot.process_id || "N/A"} &middot; Incident #{selectedSnapshot.incident_id || "N/A"} &middot; Duration {selectedSnapshot.collection_duration_ms} ms
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSnapshot(null)}
                className="text-xs text-[#8E9FB8] hover:text-[#E5ECF5]"
              >
                Close
              </button>
            </div>

            <div>
              <h5 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#648CFF]">
                Thread Tracebacks ({selectedSnapshot.threads?.length || 0})
              </h5>
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {(selectedSnapshot.threads || []).map((th, idx) => (
                  <details
                    key={idx}
                    open={!th.is_profiler_thread && idx === 0}
                    className="rounded-lg border border-white/[0.06] bg-[#111C2D] p-2.5 text-xs"
                  >
                    <summary className="cursor-pointer font-medium text-[#E5ECF5]">
                      {th.thread_name} (TID {th.thread_id})
                      {th.is_profiler_thread ? " [Profiler]" : ""} &middot; {th.frames?.length || 0} frames
                    </summary>
                    <div className="mt-2 space-y-1 pl-3 font-mono text-[11px]">
                      {(th.frames || []).map((fr, fi) => (
                        <div key={fi} className="text-[#8E9FB8]">
                          <span className="text-[#45D6C5]">{fr.function_name}</span> at{" "}
                          <span className="text-[#E5ECF5]">{fr.filename}:{fr.line_number}</span>
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            </div>

            <div>
              <h5 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#A78BFA]">
                Coroutine Await Chains ({selectedSnapshot.coroutines?.length || 0})
              </h5>
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {(selectedSnapshot.coroutines || []).map((co, idx) => (
                  <details
                    key={idx}
                    open={idx === 0}
                    className="rounded-lg border border-white/[0.06] bg-[#111C2D] p-2.5 text-xs"
                  >
                    <summary className="cursor-pointer font-medium text-[#E5ECF5]">
                      {co.task_name} ({co.coro_name}) ·{" "}
                      <span className="text-[#A78BFA]">{co.task_state}</span>
                    </summary>
                    <div className="mt-2 space-y-1 pl-3 font-mono text-[11px]">
                      {(co.await_chain || []).map((aw, ai) => (
                        <div key={ai} className="text-[#8E9FB8]">
                          <span className="text-[#A78BFA]">{aw.function_name}</span> [{aw.state}] at{" "}
                          <span className="text-[#E5ECF5]">{aw.filename}:{aw.line_number}</span>
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Local Agent Execution Command */}
      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[#45D6C5]" />
          <h3 className="text-sm font-semibold text-[#E5ECF5]">
            Start Local Monitoring &amp; Profiling Agent
          </h3>
        </div>
        <p className="mt-2 text-xs text-[#8E9FB8]">
          Run the authenticated local agent from the repository root to profile
          a local Python process (or the simulator PID) and execute localhost
          checks:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-[10px] border border-white/[0.07] bg-[#080D18] p-4 font-mono text-xs text-[#648CFF]">
          {`.\\.venv\\Scripts\\python.exe agent\\local_agent.py --backend http://127.0.0.1:8000 --token tachyon-dev-agent-key`}
        </pre>
      </div>
    </div>
  );
}
