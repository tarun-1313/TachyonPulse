import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Download,
  Flame,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCw,
  Square,
  Terminal,
  Upload,
} from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";
import StatusBadge from "../components/common/StatusBadge";
import FlameGraphViewer from "../components/dashboard/FlameGraphViewer";
import { useProfilingStream } from "../hooks/useProfilingStream";
import {
  agentsService,
  differentialService,
  profilingService,
} from "../services/api";

const DEMO_FOLDED_PROFILE = `[async] Task-1;request_handler:42;process_request:58;fetch_data:74;database_query:91 18
[async] Task-1;request_handler:42;process_request:58;cache_lookup:33 7
[thread] MainThread;run_forever:110;hidden_blocking_route:28;sleep:0 12`;

export default function FlameGraphsPage() {
  const [sessions, setSessions] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [profilingMode, setProfilingMode] = useState("async_aware");
  const [profileData, setProfileData] = useState(null);
  const [importText, setImportText] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snapshotMsg, setSnapshotMsg] = useState("");

  const loadInitial = useCallback(async () => {
    try {
      const [sessionsList, agentsList] = await Promise.all([
        profilingService.listSessions(),
        agentsService.listAgents(),
      ]);
      setSessions(sessionsList);
      setAgents(agentsList);
      setError("");

      setSelectedAgentId((prev) => {
        if (prev && agentsList.some((a) => String(a.id) === String(prev))) {
          return prev;
        }
        const connected = agentsList.filter((a) => a.status === "connected");
        const inproc = connected.find((a) => a.name.startsWith("inproc-"));
        const chosen = inproc || connected[0];
        return chosen ? String(chosen.id) : "";
      });

      if (sessionsList.length > 0) {
        const targetId = selectedSessionId ?? sessionsList[0].id;
        setSelectedSessionId(targetId);
        const folded = await profilingService.getFoldedProfile(targetId);
        setProfileData((prev) =>
          prev &&
          prev.session_id === folded.session_id &&
          prev.folded_text === folded.folded_text
            ? prev
            : folded
        );
      } else {
        setProfileData(null);
      }
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to load profiling sessions."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedSessionId]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  // Auto-detect newly started profiling agents while none are connected
  useEffect(() => {
    const hasConnected = agents.some((a) => a.status === "connected");
    if (hasConnected) return undefined;
    const timer = setInterval(async () => {
      try {
        const list = await agentsService.listAgents();
        if (list.some((a) => a.status === "connected")) {
          loadInitial();
        }
      } catch {
        // Ignore transient poll errors while waiting for backend/agent
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [agents, loadInitial]);

  const activeSession =
    sessions.find((s) => s.id === selectedSessionId) || null;

  const isLiveStreamEnabled =
    Boolean(selectedSessionId) &&
    activeSession?.status === "running" &&
    !profileData?.is_imported;

  const handleTreeUpdate = useCallback((updatedTree, meta) => {
    setProfileData((prev) => ({
      ...(prev || { session_id: selectedSessionId, is_imported: false }),
      total_samples: updatedTree?.value ?? meta?.total_samples ?? 0,
      flame_tree: updatedTree,
    }));
    if (meta?.total_samples != null) {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === selectedSessionId
            ? {
                ...s,
                total_samples: meta.total_samples,
                thread_count: meta.thread_count ?? s.thread_count,
                task_count: meta.task_count ?? s.task_count,
              }
            : s
        )
      );
    }
  }, [selectedSessionId]);

  const handleStreamStopped = useCallback(() => {
    loadInitial();
  }, [loadInitial]);

  const {
    connectionState,
    paused,
    setPaused,
    lastUpdateAt,
    streamStats,
    recentEvents,
    newlyObserved,
    wsError,
    reconnect,
    setInitialTree,
  } = useProfilingStream({
    sessionId: selectedSessionId,
    enabled: isLiveStreamEnabled,
    onTreeUpdate: handleTreeUpdate,
    onSessionStopped: handleStreamStopped,
  });

  useEffect(() => {
    if (profileData?.flame_tree) {
      setInitialTree(profileData.flame_tree);
    }
  }, [profileData?.flame_tree, setInitialTree]);

  const handleSaveSnapshot = async () => {
    if (!selectedSessionId) return;
    const label = `session-${selectedSessionId}-${new Date().toISOString().slice(11, 19)}`;
    setError("");
    setSnapshotMsg("");
    try {
      const snap = await differentialService.createSnapshot({
        session_id: selectedSessionId,
        commit_label: label,
      });
      setSnapshotMsg(
        `Saved snapshot #${snap.id} (${snap.commit_label}). Open Differential to compare.`
      );
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Failed to save profiling snapshot."
      );
    }
  };

  const connectedAgents = agents.filter((a) => a.status === "connected");

  const handleSelectSession = async (idValue) => {
    const id = Number(idValue);
    setSelectedSessionId(id);
    setError("");
    try {
      const folded = await profilingService.getFoldedProfile(id);
      setProfileData(folded);
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to load profile data.");
    }
  };

  const handleStartProfiling = async () => {
    setError("");
    try {
      const selectedAgent = agents.find(
        (a) => String(a.id) === String(selectedAgentId)
      );
      const created = await profilingService.startSession({
        agent_id: selectedAgent ? selectedAgent.id : null,
        process_id: selectedAgent?.pid || null,
        profiling_mode: profilingMode,
      });
      setSelectedSessionId(created.id);
      await loadInitial();
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Failed to start profiling session."
      );
    }
  };

  const handleStopProfiling = async () => {
    if (!selectedSessionId) return;
    setError("");
    try {
      await profilingService.stopSession(selectedSessionId);
      await loadInitial();
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Failed to stop profiling session."
      );
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const imported = await profilingService.importFoldedProfile(importText);
      setProfileData(imported);
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Invalid folded stack profile format."
      );
    }
  };

  const durationSeconds =
    activeSession?.start_time && activeSession?.end_time
      ? Math.max(
          0,
          Math.round(
            (new Date(activeSession.end_time) -
              new Date(activeSession.start_time)) /
              1000
          )
        )
      : null;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#45D6C5]/25 bg-[#45D6C5]/10 text-[#45D6C5]">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#E5ECF5]">
                Flame Graphs
              </h2>
              <p className="mt-1 text-xs text-[#8E9FB8]">
                Interactive OS thread and async-aware coroutine await-chain
                flame graphs rendered from folded stack profiles.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleStartProfiling}
              disabled={connectedAgents.length === 0}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#45D6C5] px-3 py-2 text-xs font-semibold text-[#080D18] hover:bg-[#5DE0D1] disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5" />
              Start Profiling
            </button>
            <button
              type="button"
              onClick={handleStopProfiling}
              disabled={!activeSession || activeSession.status !== "running"}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#F16D83]/25 bg-rose-500/15 px-3 py-2 text-xs font-medium text-[#F16D83] hover:bg-rose-500/20 disabled:opacity-40"
            >
              <Square className="h-3.5 w-3.5" />
              Stop Profiling
            </button>
            <button
              type="button"
              onClick={loadInitial}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#0B1221] px-3 py-2 text-xs font-medium text-[#E5ECF5] hover:bg-[#1D2B40]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#45D6C5]" />
              Refresh
            </button>
            {selectedSessionId && !profileData?.is_imported && (
              <>
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#0B1221] px-3 py-2 text-xs font-medium text-[#E5ECF5] hover:bg-[#1D2B40]"
                >
                  <Camera className="h-3.5 w-3.5 text-[#648CFF]" />
                  Save Snapshot
                </button>
                <a
                  href={profilingService.getDownloadUrl(selectedSessionId)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#0B1221] px-3 py-2 text-xs font-medium text-[#E5ECF5] hover:bg-[#1D2B40]"
                >
                  <Download className="h-3.5 w-3.5 text-[#45D6C5]" />
                  Export Profile
                </a>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#0B1221] px-3 py-2 text-xs font-medium text-[#E5ECF5] hover:bg-[#1D2B40]"
            >
              <Upload className="h-3.5 w-3.5 text-[#45D6C5]" />
              Import Folded
            </button>
          </div>
        </div>

        {/* Selectors */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/[0.07] pt-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="session-select"
              className="block text-[11px] font-medium text-[#8E9FB8]"
            >
              Profiling Session
            </label>
            <select
              id="session-select"
              value={selectedSessionId || ""}
              onChange={(e) => handleSelectSession(e.target.value)}
              className="mt-1 w-full rounded-[10px] border border-white/[0.07] bg-[#080D18] px-3 py-1.5 text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
            >
              {sessions.length === 0 ? (
                <option value="">No profiling sessions yet</option>
              ) : (
                sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    Session #{s.id} ({s.profiling_mode}) â€” {s.total_samples}{" "}
                    samples
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="agent-select"
              className="block text-[11px] font-medium text-[#8E9FB8]"
            >
              Target Process / Agent
            </label>
            <select
              id="agent-select"
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="mt-1 w-full rounded-[10px] border border-white/[0.07] bg-[#080D18] px-3 py-1.5 text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
            >
              {connectedAgents.length === 0 ? (
                <option value="">No connected agents</option>
              ) : (
                connectedAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} (PID {a.pid ?? "â€”"})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="mode-select"
              className="block text-[11px] font-medium text-[#8E9FB8]"
            >
              Profiling Mode
            </label>
            <select
              id="mode-select"
              value={profilingMode}
              onChange={(e) => setProfilingMode(e.target.value)}
              className="mt-1 w-full rounded-[10px] border border-white/[0.07] bg-[#080D18] px-3 py-1.5 text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
            >
              <option value="async_aware">Async-Aware Profiling</option>
              <option value="standard">Standard Thread Profiling</option>
              <option value="lightweight">Lightweight Monitoring</option>
            </select>
          </div>
        </div>
      </div>

      {!loading && connectedAgents.length === 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#F5B85B]/25 bg-[#F5B85B]/10 p-4 text-xs text-[#E5ECF5]">
          <div className="flex items-center gap-2 font-semibold text-[#F5B85B]">
            <Terminal className="h-4 w-4" />
            <span>No Connected Profiling Agent</span>
          </div>
          <p className="text-[#C5D1E3]">
            Start the Target Workload Simulator with in-process async-aware
            instrumentation to collect real OS thread &amp; coroutine samples:
          </p>
          <pre className="overflow-x-auto rounded-lg border border-white/[0.07] bg-[#080D18] p-2.5 font-mono text-[11px] text-[#648CFF]">
            {`$env:PYTHONPATH="D:\\TachyonPulse\\TachyonPulse\\agent"; $env:TACHYONPULSE_PROFILE="1"; $env:TACHYONPULSE_MODE="async_aware"; .\\.venv\\Scripts\\python.exe -m uvicorn app:app --app-dir simulator --port 8001`}
          </pre>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#F16D83]/25 bg-[#F16D83]/10 p-4 text-xs text-[#F16D83]">
          {error}
        </div>
      )}

      {activeSession?.diagnostic_message && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-[#F5B85B]/10 p-4 text-xs text-[#E5ECF5]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B85B]" />
          <div>
            <p className="font-semibold text-[#F5B85B]">Profiling Diagnostic</p>
            <p className="mt-0.5 text-[#C5D1E3]">
              {activeSession.diagnostic_message}
            </p>
          </div>
        </div>
      )}

      {/* Static Folded Stack Import */}
      {showImport && (
        <form
          onSubmit={handleImportSubmit}
          className="space-y-3 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#E5ECF5]">
                Import Static Folded Stack Profile
              </h3>
              <p className="text-xs text-[#8E9FB8]">
                Paste folded stack lines (`frame1;frame2 10`). Rendered as an
                imported profile, separate from live monitoring data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setImportText(DEMO_FOLDED_PROFILE)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0B1221] px-2.5 py-1 text-xs font-medium text-[#E5ECF5] hover:bg-[#1D2B40]"
            >
              Load DEMO Example
            </button>
          </div>

          <textarea
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="[async] Task-1;request_handler;process_request;database_query 15"
            className="w-full rounded-[10px] border border-white/[0.07] bg-[#080D18] p-3 font-mono text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
          />

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={!importText.trim()}
              className="rounded-[10px] bg-[#45D6C5] px-4 py-1.5 text-xs font-semibold text-[#080D18] hover:bg-[#5DE0D1] disabled:opacity-50"
            >
              Render Imported Profile
            </button>
          </div>
        </form>
      )}

      {/* Profile Metadata */}
      {snapshotMsg && (
        <div className="rounded-xl border border-[#45D6C5]/30 bg-[#45D6C5]/10 p-3.5 text-xs text-[#45D6C5]">
          {snapshotMsg}
        </div>
      )}

      {/* Live WebSocket Stream Status Bar */}
      {activeSession && !profileData?.is_imported && (
        <div className="space-y-2.5 rounded-xl border border-white/[0.07] bg-[#111C2D] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#E5ECF5]">
                <Radio
                  className={`h-3.5 w-3.5 ${
                    connectionState === "streaming"
                      ? "animate-pulse text-[#45D6C5]"
                      : connectionState === "error"
                        ? "text-[#F16D83]"
                        : "text-[#648CFF]"
                  }`}
                />
                Live Stream (2s cadence):
              </span>
              <StatusBadge
                label={
                  connectionState.charAt(0).toUpperCase() +
                  connectionState.slice(1)
                }
                variant={
                  connectionState === "streaming" || connectionState === "connected"
                    ? "success"
                    : connectionState === "connecting" ||
                        connectionState === "reconnecting"
                      ? "info"
                      : connectionState === "error"
                        ? "error"
                        : "neutral"
                }
              />
              {lastUpdateAt && (
                <span className="text-[#8E9FB8]">
                  Last update: {new Date(lastUpdateAt).toLocaleTimeString()} ·{" "}
                  <span className="font-mono text-[#E5ECF5]">
                    {streamStats.totalSamples || activeSession.total_samples} samples
                  </span>
                  {streamStats.lastBatchCount > 0 && (
                    <span className="ml-1.5 rounded bg-[#45D6C5]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#45D6C5]">
                      +{streamStats.lastBatchCount} batch
                    </span>
                  )}
                  {streamStats.sequence > 0 && (
                    <span className="ml-1.5 font-mono text-[10px] text-[#648CFF]">
                      seq #{streamStats.sequence}
                    </span>
                  )}
                </span>
              )}
              {wsError && <span className="text-[#F16D83]">{wsError}</span>}
            </div>

            <div className="flex items-center gap-2">
              {isLiveStreamEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#1D2B40] px-2.5 py-1 text-xs font-medium text-[#E5ECF5] hover:bg-[#243650]"
                  >
                    {paused ? (
                      <>
                        <Play className="h-3 w-3 text-[#45D6C5]" /> Resume
                      </>
                    ) : (
                      <>
                        <Pause className="h-3 w-3 text-[#F5B85B]" /> Pause
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={reconnect}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#1D2B40] px-2.5 py-1 text-xs font-medium text-[#E5ECF5] hover:bg-[#243650]"
                  >
                    <RotateCw className="h-3 w-3 text-[#648CFF]" /> Reconnect
                  </button>
                </>
              )}
            </div>
          </div>

          {recentEvents.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-2 text-[11px]">
              <span className="text-[#8E9FB8]">Stream Feed:</span>
              {recentEvents.map((ev) => (
                <span
                  key={ev.id}
                  className="inline-flex items-center gap-1 rounded-md border border-white/[0.07] bg-[#0B1221] px-2 py-0.5 font-mono text-[10px] text-[#C5D1E3]"
                >
                  <span className="text-[#45D6C5]">+{ev.count}</span>
                  <span>{ev.topFunction}</span>
                  <span className="text-[#6F829E]">
                    ({new Date(ev.time).toLocaleTimeString()})
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {newlyObserved.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#648CFF]/25 bg-[#648CFF]/10 px-4 py-2.5 text-xs">
          <span className="font-semibold text-[#648CFF]">
            Newly Observed Functions:
          </span>
          {newlyObserved.map((fn) => (
            <span
              key={fn}
              className="rounded-md border border-[#648CFF]/30 bg-[#111C2D] px-2 py-0.5 font-mono text-[11px] text-[#E5ECF5]"
            >
              {fn}
            </span>
          ))}
        </div>
      )}

      {activeSession && !profileData?.is_imported && (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/[0.07] bg-[#111C2D] p-4 shadow-lg shadow-black/20 sm:grid-cols-4 lg:grid-cols-7">
          <div>
            <p className="text-[11px] text-[#8E9FB8]">Process ID</p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-[#E5ECF5]">
              {activeSession.process_id ?? "Missing"}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#8E9FB8]">Mode</p>
            <p className="mt-0.5 text-xs font-semibold text-[#648CFF]">
              {activeSession.profiling_mode}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#8E9FB8]">Start Time</p>
            <p className="mt-0.5 text-xs text-[#E5ECF5]">
              {new Date(activeSession.start_time).toLocaleTimeString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#8E9FB8]">Duration</p>
            <p className="mt-0.5 font-mono text-xs text-[#E5ECF5]">
              {durationSeconds !== null ? `${durationSeconds}s` : "Active"}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#8E9FB8]">Total Samples</p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-[#E5ECF5]">
              {activeSession.total_samples}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#8E9FB8]">Threads / Tasks</p>
            <p className="mt-0.5 font-mono text-xs text-[#E5ECF5]">
              {activeSession.thread_count} / {activeSession.task_count}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#8E9FB8]">Status</p>
            <div className="mt-0.5">
              <StatusBadge
                label={activeSession.status}
                variant={
                  activeSession.status === "running"
                    ? "success"
                    : activeSession.status === "failed"
                      ? "error"
                      : activeSession.status === "completed_empty"
                        ? "warning"
                        : "neutral"
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Flame Graph Visualization */}
      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[#E5ECF5]">
              Call-Stack Visualization
            </h3>
            {profileData?.is_imported && (
              <DemoBadge label="Imported Static Profile" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#8E9FB8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#99E2EA]" />
              Async Root
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#B8D8E3]" />
              OS Thread Root
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-r from-[#FDA4AF] via-[#7DD3FC] to-[#C4B5FD]" />
              Unique High-Contrast Color Per Function
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-[#8E9FB8]">
            Loading flame graph data...
          </div>
        ) : (
          <FlameGraphViewer
            flameTree={profileData?.flame_tree}
            emptyMessage="No data available yet. Start a profiling session on a connected agent or import a folded stack profile."
          />
        )}
      </div>
    </div>
  );
}
