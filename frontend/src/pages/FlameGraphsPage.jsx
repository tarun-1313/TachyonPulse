import React, { useCallback, useEffect, useState } from "react";
import {
  Download,
  Flame,
  Play,
  RefreshCw,
  Square,
  Upload,
} from "lucide-react";
import DemoBadge from "../components/common/DemoBadge";
import StatusBadge from "../components/common/StatusBadge";
import FlameGraphViewer from "../components/dashboard/FlameGraphViewer";
import { agentsService, profilingService } from "../services/api";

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

  const loadInitial = useCallback(async () => {
    try {
      const [sessionsList, agentsList] = await Promise.all([
        profilingService.listSessions(),
        agentsService.listAgents(),
      ]);
      setSessions(sessionsList);
      setAgents(agentsList);
      setError("");

      if (sessionsList.length > 0) {
        const targetId = selectedSessionId ?? sessionsList[0].id;
        setSelectedSessionId(targetId);
        const folded = await profilingService.getFoldedProfile(targetId);
        setProfileData(folded);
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

  const activeSession =
    sessions.find((s) => s.id === selectedSessionId) || null;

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
      <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#087E8B]/10 text-[#087E8B]">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#172B3A]">
                Flame Graphs
              </h2>
              <p className="mt-1 text-xs text-[#718096]">
                Interactive OS thread and async-aware coroutine await-chain
                flame graphs rendered from folded stack profiles.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleStartProfiling}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#087E8B] px-3 py-2 text-xs font-medium text-white hover:bg-[#066873]"
            >
              <Play className="h-3.5 w-3.5" />
              Start Profiling
            </button>
            <button
              type="button"
              onClick={handleStopProfiling}
              disabled={!activeSession || activeSession.status !== "running"}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#D95757]/30 bg-[#D95757]/10 px-3 py-2 text-xs font-medium text-[#D95757] hover:bg-[#D95757]/15 disabled:opacity-40"
            >
              <Square className="h-3.5 w-3.5" />
              Stop Profiling
            </button>
            <button
              type="button"
              onClick={loadInitial}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-2 text-xs font-medium text-[#172B3A] hover:bg-[#FFFFFF]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#087E8B]" />
              Refresh
            </button>
            {selectedSessionId && !profileData?.is_imported && (
              <a
                href={profilingService.getDownloadUrl(selectedSessionId)}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E3E9ED] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#172B3A] hover:bg-[#F4F7F8]"
              >
                <Download className="h-3.5 w-3.5 text-[#087E8B]" />
                Export Profile
              </a>
            )}
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E3E9ED] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#172B3A] hover:bg-[#F4F7F8]"
            >
              <Upload className="h-3.5 w-3.5 text-[#087E8B]" />
              Import Folded
            </button>
          </div>
        </div>

        {/* Selectors */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E3E9ED] pt-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="session-select"
              className="block text-[11px] font-medium text-[#718096]"
            >
              Profiling Session
            </label>
            <select
              id="session-select"
              value={selectedSessionId || ""}
              onChange={(e) => handleSelectSession(e.target.value)}
              className="mt-1 w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-1.5 text-xs text-[#172B3A]"
            >
              {sessions.length === 0 ? (
                <option value="">No profiling sessions yet</option>
              ) : (
                sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    Session #{s.id} ({s.profiling_mode}) — {s.total_samples}{" "}
                    samples
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="agent-select"
              className="block text-[11px] font-medium text-[#718096]"
            >
              Target Process / Agent
            </label>
            <select
              id="agent-select"
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="mt-1 w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-1.5 text-xs text-[#172B3A]"
            >
              <option value="">Any / Auto-attach</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} (PID {a.pid ?? "—"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="mode-select"
              className="block text-[11px] font-medium text-[#718096]"
            >
              Profiling Mode
            </label>
            <select
              id="mode-select"
              value={profilingMode}
              onChange={(e) => setProfilingMode(e.target.value)}
              className="mt-1 w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-1.5 text-xs text-[#172B3A]"
            >
              <option value="async_aware">Async-Aware Profiling</option>
              <option value="standard">Standard Thread Profiling</option>
              <option value="lightweight">Lightweight Monitoring</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#D95757]/30 bg-[#D95757]/10 p-4 text-xs text-[#D95757]">
          {error}
        </div>
      )}

      {/* Static Folded Stack Import */}
      {showImport && (
        <form
          onSubmit={handleImportSubmit}
          className="space-y-3 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#172B3A]">
                Import Static Folded Stack Profile
              </h3>
              <p className="text-xs text-[#718096]">
                Paste folded stack lines (`frame1;frame2 10`). Rendered as an
                imported profile, separate from live monitoring data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setImportText(DEMO_FOLDED_PROFILE)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E9ED] bg-[#F4F7F8] px-2.5 py-1 text-xs font-medium text-[#172B3A] hover:bg-[#FFFFFF]"
            >
              Load DEMO Example
            </button>
          </div>

          <textarea
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="[async] Task-1;request_handler;process_request;database_query 15"
            className="w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] p-3 font-mono text-xs text-[#172B3A] focus:border-[#087E8B] focus:bg-[#FFFFFF] focus:outline-none"
          />

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={!importText.trim()}
              className="rounded-[10px] bg-[#087E8B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#066873] disabled:opacity-50"
            >
              Render Imported Profile
            </button>
          </div>
        </form>
      )}

      {/* Profile Metadata */}
      {activeSession && !profileData?.is_imported && (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-4 shadow-card sm:grid-cols-4 lg:grid-cols-7">
          <div>
            <p className="text-[11px] text-[#718096]">Process ID</p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-[#172B3A]">
              {activeSession.process_id ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#718096]">Mode</p>
            <p className="mt-0.5 text-xs font-semibold text-[#172B3A]">
              {activeSession.profiling_mode}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#718096]">Start Time</p>
            <p className="mt-0.5 text-xs text-[#172B3A]">
              {new Date(activeSession.start_time).toLocaleTimeString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#718096]">Duration</p>
            <p className="mt-0.5 font-mono text-xs text-[#172B3A]">
              {durationSeconds !== null ? `${durationSeconds}s` : "Active"}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#718096]">Total Samples</p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-[#172B3A]">
              {activeSession.total_samples}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#718096]">Threads / Tasks</p>
            <p className="mt-0.5 font-mono text-xs text-[#172B3A]">
              {activeSession.thread_count} / {activeSession.task_count}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#718096]">Status</p>
            <div className="mt-0.5">
              <StatusBadge
                label={activeSession.status}
                variant={
                  activeSession.status === "running" ? "success" : "neutral"
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Flame Graph Visualization */}
      <div className="rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[#172B3A]">
              Call-Stack Visualization
            </h3>
            {profileData?.is_imported && (
              <DemoBadge label="Imported Static Profile" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#718096]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#087E8B]" />
              Async Coroutine Chain
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#4C9FAD]" />
              OS Thread Stack
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-[#718096]">
            Loading flame graph data...
          </div>
        ) : (
          <FlameGraphViewer
            flameTree={profileData?.flame_tree}
            emptyMessage="No data available yet. Start a profiling session or import a folded stack profile."
          />
        )}
      </div>
    </div>
  );
}
