import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  GitCompare,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import StatusBadge from "../components/common/StatusBadge";
import { differentialService, profilingService } from "../services/api";

const PAGE_SIZE = 10;

const CLASSIFICATION_BADGE = {
  REGRESSED: { label: "REGRESSED", variant: "error" },
  IMPROVED: { label: "IMPROVED", variant: "success" },
  NEW: { label: "NEW", variant: "info" },
  REMOVED: { label: "REMOVED", variant: "warning" },
  UNCHANGED: { label: "UNCHANGED", variant: "neutral" },
};

const TOOLTIP_STYLE = {
  backgroundColor: "#1D2B40",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  borderRadius: "10px",
  color: "#E5ECF5",
  fontSize: "12px",
};

export default function DifferentialAnalysisPage() {
  const [snapshots, setSnapshots] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [baselineId, setBaselineId] = useState("");
  const [comparisonId, setComparisonId] = useState("");
  const [thresholdPct, setThresholdPct] = useState(5);
  const [comparisonMode, setComparisonMode] = useState("cpu");

  const [newSessionId, setNewSessionId] = useState("");
  const [commitLabel, setCommitLabel] = useState("");
  const [creatingSnapshot, setCreatingSnapshot] = useState(false);

  const [comparisonResult, setComparisonResult] = useState(null);
  const [selectedFunction, setSelectedFunction] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Table controls
  const [searchTerm, setSearchTerm] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("default");
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    try {
      const [snaps, sessList] = await Promise.all([
        differentialService.listSnapshots(),
        profilingService.listSessions(),
      ]);
      setSnapshots(snaps);
      setSessions(sessList);
      setError("");

      if (snaps.length >= 2) {
        setBaselineId((prev) => prev || String(snaps[1].id));
        setComparisonId((prev) => prev || String(snaps[0].id));
      } else if (snaps.length === 1) {
        setBaselineId((prev) => prev || String(snaps[0].id));
      }

      if (sessList.length > 0) {
        setNewSessionId((prev) => prev || String(sessList[0].id));
      }
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to load profiling snapshots."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateSnapshot = async (e) => {
    e.preventDefault();
    if (!newSessionId || !commitLabel.trim()) {
      setError("Select a profiling session and enter a commit or version label.");
      return;
    }
    setCreatingSnapshot(true);
    setError("");
    try {
      const created = await differentialService.createSnapshot({
        session_id: Number(newSessionId),
        commit_label: commitLabel.trim(),
      });
      setCommitLabel("");
      await loadData();
      if (!baselineId) {
        setBaselineId(String(created.id));
      } else {
        setComparisonId(String(created.id));
      }
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Failed to create profiling snapshot."
      );
    } finally {
      setCreatingSnapshot(false);
    }
  };

  const handleDeleteSnapshot = async (id) => {
    setError("");
    try {
      await differentialService.deleteSnapshot(id);
      if (String(id) === baselineId) setBaselineId("");
      if (String(id) === comparisonId) setComparisonId("");
      setComparisonResult(null);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to delete snapshot.");
    }
  };

  const handleCompare = async () => {
    if (!baselineId || !comparisonId) {
      setError("Select both Commit A (baseline) and Commit B (comparison) snapshots.");
      return;
    }
    if (String(baselineId) === String(comparisonId)) {
      setError("Commit A and Commit B must be different snapshots.");
      return;
    }
    setComparing(true);
    setError("");
    setSelectedFunction(null);
    setPage(1);
    try {
      const res = await differentialService.compareSnapshots({
        baseline_snapshot_id: Number(baselineId),
        comparison_snapshot_id: Number(comparisonId),
        regression_threshold_pct: Number(thresholdPct) || 5.0,
        comparison_mode: comparisonMode,
      });
      setComparisonResult(res);
      if (res.results.length > 0) {
        setSelectedFunction(res.results[0]);
      }
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Failed to compare snapshots."
      );
    } finally {
      setComparing(false);
    }
  };

  const baselineSnap = snapshots.find((s) => String(s.id) === String(baselineId));
  const comparisonSnap = snapshots.find(
    (s) => String(s.id) === String(comparisonId)
  );

  const filteredResults = useMemo(() => {
    const rows = comparisonResult?.results || [];
    const q = searchTerm.trim().toLowerCase();
    let list = rows.filter((r) => {
      if (classFilter !== "ALL" && r.classification !== classFilter) return false;
      if (
        q &&
        !r.function_name.toLowerCase().includes(q) &&
        !r.filename.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "diff_desc") {
      list = [...list].sort(
        (a, b) => b.absolute_difference - a.absolute_difference
      );
    } else if (sortBy === "diff_asc") {
      list = [...list].sort(
        (a, b) => a.absolute_difference - b.absolute_difference
      );
    } else if (sortBy === "pct_desc") {
      list = [...list].sort(
        (a, b) => (b.percentage_change ?? 0) - (a.percentage_change ?? 0)
      );
    }
    return list;
  }, [comparisonResult, searchTerm, classFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const paginatedRows = filteredResults.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const chartData = useMemo(() => {
    if (!comparisonResult) return [];
    return comparisonResult.results
      .filter((r) => r.classification !== "UNCHANGED")
      .slice(0, 8)
      .map((r) => ({
        name:
          r.function_name.length > 18
            ? `${r.function_name.slice(0, 16)}…`
            : r.function_name,
        commitA: Number(r.baseline_share_pct.toFixed(2)),
        commitB: Number(r.comparison_share_pct.toFixed(2)),
      }));
  }, [comparisonResult]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#648CFF]/25 bg-[#648CFF]/10 text-[#648CFF]">
            <GitCompare className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#E5ECF5]">
              Performance Differential Analysis
            </h2>
            <p className="mt-0.5 text-xs text-[#8E9FB8]">
              Compare profiling snapshots and discover functions responsible for
              performance regressions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 self-start rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-3 py-2 text-xs font-medium text-[#E5ECF5] transition-colors hover:bg-[#243650] sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#45D6C5]" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#F16D83]/30 bg-[#F16D83]/10 p-4 text-xs text-[#F16D83]">
          {error}
        </div>
      )}

      {/* Save Session as Snapshot */}
      <form
        onSubmit={handleCreateSnapshot}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20"
      >
        <div className="min-w-[200px] flex-1">
          <label
            htmlFor="snapshot-session-select"
            className="block text-[11px] font-medium text-[#8E9FB8]"
          >
            Profiling Session
          </label>
          <select
            id="snapshot-session-select"
            value={newSessionId}
            onChange={(e) => setNewSessionId(e.target.value)}
            className="mt-1 w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-2 text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
          >
            {sessions.length === 0 ? (
              <option value="">No profiling sessions available</option>
            ) : (
              sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  Session #{s.id} · {s.profiling_mode} · {s.total_samples} samples
                </option>
              ))
            )}
          </select>
        </div>

        <div className="min-w-[180px] flex-1">
          <label
            htmlFor="commit-label-input"
            className="block text-[11px] font-medium text-[#8E9FB8]"
          >
            Commit / Version Label
          </label>
          <input
            id="commit-label-input"
            type="text"
            value={commitLabel}
            onChange={(e) => setCommitLabel(e.target.value)}
            placeholder="e.g., commit-a-baseline"
            className="mt-1 w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-2 text-xs text-[#E5ECF5] placeholder-[#6F829E] focus:border-[#648CFF] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={creatingSnapshot || sessions.length === 0}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#45D6C5] px-4 py-2 text-xs font-semibold text-[#080D18] transition-colors hover:bg-[#5DE0D1] disabled:opacity-50"
        >
          <Camera className="h-3.5 w-3.5" />
          {creatingSnapshot ? "Saving..." : "Save Snapshot"}
        </button>
      </form>

      {/* Empty State when no snapshots exist */}
      {!loading && snapshots.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#111C2D] p-10 text-center">
          <PlusCircle className="mx-auto h-8 w-8 text-[#648CFF]" />
          <h3 className="mt-3 text-sm font-semibold text-[#E5ECF5]">
            No profiling snapshots saved yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#8E9FB8]">
            Run a profiling session on the Flame Graphs page, then save two
            sessions as snapshots (Commit A and Commit B) above to compare CPU
            regressions and improvements.
          </p>
        </div>
      ) : (
        <>
          {/* Snapshot Selection & Metadata */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 shadow-lg shadow-black/20 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <label
                htmlFor="commit-a-select"
                className="block text-[11px] font-medium text-[#8E9FB8]"
              >
                Commit A (Baseline)
              </label>
              <div className="mt-1 flex gap-2">
                <select
                  id="commit-a-select"
                  value={baselineId}
                  onChange={(e) => setBaselineId(e.target.value)}
                  className="w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-2 text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
                >
                  <option value="">Select baseline...</option>
                  {snapshots.map((snap) => (
                    <option
                      key={snap.id}
                      value={snap.id}
                      disabled={String(snap.id) === String(comparisonId)}
                    >
                      #{snap.id} · {snap.commit_label} ({snap.total_samples} samples)
                    </option>
                  ))}
                </select>
                {baselineSnap && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSnapshot(baselineSnap.id)}
                    title="Delete Commit A snapshot"
                    className="rounded-[10px] border border-white/[0.08] bg-[#0B1221] p-2 text-[#8E9FB8] hover:text-[#F16D83]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {baselineSnap && (
                <div className="mt-2 space-y-0.5 text-[11px] text-[#8E9FB8]">
                  <p>
                    <span className="font-mono text-[#648CFF]">ID #{baselineSnap.id}</span> ·{" "}
                    {baselineSnap.application_name}
                  </p>
                  <p>
                    Mode: {baselineSnap.profiling_mode} · Duration:{" "}
                    {Number(baselineSnap.collection_duration || 0).toFixed(1)}s ·{" "}
                    {baselineSnap.sampling_frequency} Hz
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-4">
              <label
                htmlFor="commit-b-select"
                className="block text-[11px] font-medium text-[#8E9FB8]"
              >
                Commit B (Comparison)
              </label>
              <div className="mt-1 flex gap-2">
                <select
                  id="commit-b-select"
                  value={comparisonId}
                  onChange={(e) => setComparisonId(e.target.value)}
                  className="w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-2 text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
                >
                  <option value="">Select comparison...</option>
                  {snapshots.map((snap) => (
                    <option
                      key={snap.id}
                      value={snap.id}
                      disabled={String(snap.id) === String(baselineId)}
                    >
                      #{snap.id} · {snap.commit_label} ({snap.total_samples} samples)
                    </option>
                  ))}
                </select>
                {comparisonSnap && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSnapshot(comparisonSnap.id)}
                    title="Delete Commit B snapshot"
                    className="rounded-[10px] border border-white/[0.08] bg-[#0B1221] p-2 text-[#8E9FB8] hover:text-[#F16D83]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {comparisonSnap && (
                <div className="mt-2 space-y-0.5 text-[11px] text-[#8E9FB8]">
                  <p>
                    <span className="font-mono text-[#45D6C5]">ID #{comparisonSnap.id}</span> ·{" "}
                    {comparisonSnap.application_name}
                  </p>
                  <p>
                    Mode: {comparisonSnap.profiling_mode} · Duration:{" "}
                    {Number(comparisonSnap.collection_duration || 0).toFixed(1)}s ·{" "}
                    {comparisonSnap.sampling_frequency} Hz
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-2 lg:col-span-4">
              <div className="min-w-[120px] flex-1">
                <label
                  htmlFor="comparison-mode-select"
                  className="block text-[11px] font-medium text-[#8E9FB8]"
                >
                  Metric Mode
                </label>
                <select
                  id="comparison-mode-select"
                  value={comparisonMode}
                  onChange={(e) => setComparisonMode(e.target.value)}
                  className="mt-1 w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-2.5 py-2 text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
                >
                  <option value="cpu">CPU Samples</option>
                  <option value="wait">Execution / Wait</option>
                  <option value="all">All Samples</option>
                </select>
              </div>
              <div className="w-20">
                <label
                  htmlFor="threshold-input"
                  className="block text-[11px] font-medium text-[#8E9FB8]"
                >
                  Thresh %
                </label>
                <input
                  id="threshold-input"
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  value={thresholdPct}
                  onChange={(e) => setThresholdPct(e.target.value)}
                  className="mt-1 w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] px-2.5 py-2 text-xs text-[#E5ECF5] focus:border-[#648CFF] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleCompare}
                disabled={
                  comparing ||
                  !baselineId ||
                  !comparisonId ||
                  String(baselineId) === String(comparisonId)
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#45D6C5] px-4 py-2 text-xs font-semibold text-[#080D18] transition-colors hover:bg-[#5DE0D1] disabled:opacity-50"
              >
                <GitCompare className="h-3.5 w-3.5" />
                {comparing ? "Comparing..." : "Compare"}
              </button>
            </div>
          </div>

          {snapshots.length === 1 && (
            <div className="rounded-xl border border-[#648CFF]/25 bg-[#648CFF]/10 p-3.5 text-xs text-[#648CFF]">
              Only 1 snapshot is saved. Create a second snapshot from another
              profiling session to compare Commit A vs Commit B.
            </div>
          )}

          {/* Comparison Results */}
          {comparisonResult && (
            <>
              {comparisonResult.summary.warnings?.length > 0 && (
                <div className="rounded-xl border border-[#F5B85B]/30 bg-[#F5B85B]/10 p-3.5 text-xs text-[#F5B85B]">
                  {comparisonResult.summary.warnings.join(" ")}
                </div>
              )}

              {comparisonResult.summary.regressed === 0 &&
                comparisonResult.summary.improved === 0 &&
                comparisonResult.summary.new_functions === 0 &&
                comparisonResult.summary.removed_functions === 0 &&
                comparisonResult.summary.total_functions > 0 && (
                  <div className="rounded-xl border border-[#45D6C5]/25 bg-[#45D6C5]/10 p-3.5 text-xs text-[#45D6C5]">
                    Snapshots have identical normalized distributions in{" "}
                    <strong className="uppercase">{comparisonResult.comparison_mode}</strong>{" "}
                    mode (0 regressions, 0 improvements).
                  </div>
                )}

              {/* Summary Cards */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-4">
                  <p className="text-xs text-[#8E9FB8]">Functions Analyzed</p>
                  <p className="mt-1 text-2xl font-semibold text-[#E5ECF5]">
                    {comparisonResult.summary.total_functions}
                  </p>
                </div>
                <div className="rounded-xl border border-[#F16D83]/25 bg-[#111C2D] p-4">
                  <p className="text-xs text-[#F16D83]">Regressed</p>
                  <p className="mt-1 text-2xl font-semibold text-[#F16D83]">
                    {comparisonResult.summary.regressed}
                  </p>
                </div>
                <div className="rounded-xl border border-[#45D6C5]/25 bg-[#111C2D] p-4">
                  <p className="text-xs text-[#45D6C5]">Improved</p>
                  <p className="mt-1 text-2xl font-semibold text-[#45D6C5]">
                    {comparisonResult.summary.improved}
                  </p>
                </div>
                <div className="rounded-xl border border-[#648CFF]/25 bg-[#111C2D] p-4">
                  <p className="text-xs text-[#648CFF]">New</p>
                  <p className="mt-1 text-2xl font-semibold text-[#648CFF]">
                    {comparisonResult.summary.new_functions}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-4">
                  <p className="text-xs text-[#8E9FB8]">Removed</p>
                  <p className="mt-1 text-2xl font-semibold text-[#F5B85B]">
                    {comparisonResult.summary.removed_functions}
                  </p>
                </div>
              </div>

              {/* Before vs After Bar Chart + Function Inspector */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 lg:col-span-7">
                  <h3 className="text-sm font-semibold text-[#E5ECF5]">
                    Before vs After CPU Share (%)
                  </h3>
                  <p className="text-xs text-[#8E9FB8]">
                    Normalized sample share comparison ({comparisonResult.baseline_commit_label} vs{" "}
                    {comparisonResult.comparison_commit_label})
                  </p>
                  {chartData.length === 0 ? (
                    <div className="mt-4 flex h-56 items-center justify-center rounded-lg border border-dashed border-white/[0.08] bg-[#0B1221] text-xs text-[#8E9FB8]">
                      No significant CPU share changes detected between snapshots.
                    </div>
                  ) : (
                    <div className="mt-4 h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#1D2B40"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="name"
                            stroke="#8E9FB8"
                            fontSize={11}
                            tickLine={false}
                          />
                          <YAxis
                            stroke="#8E9FB8"
                            fontSize={11}
                            unit="%"
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip contentStyle={TOOLTIP_STYLE} />
                          <Legend />
                          <Bar
                            dataKey="commitA"
                            name={comparisonResult.baseline_commit_label}
                            fill="#648CFF"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="commitB"
                            name={comparisonResult.comparison_commit_label}
                            fill="#F16D83"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Selected Function Details */}
                <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5 lg:col-span-5">
                  <h3 className="text-sm font-semibold text-[#E5ECF5]">
                    Function Details
                  </h3>
                  <p className="text-xs text-[#8E9FB8]">
                    Click any row in the regression table to inspect details
                  </p>

                  {selectedFunction ? (
                    <div className="mt-4 space-y-3 text-xs">
                      <div className="rounded-lg border border-white/[0.06] bg-[#0B1221] p-3">
                        <span className="text-[10px] text-[#8E9FB8]">Function</span>
                        <p className="mt-0.5 break-all font-mono font-semibold text-[#E5ECF5]">
                          {selectedFunction.function_name}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-[#648CFF]">
                          {selectedFunction.filename}:{selectedFunction.line_number}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-lg border border-white/[0.06] bg-[#0B1221] p-3">
                          <span className="text-[10px] text-[#8E9FB8]">
                            Commit A Weight &amp; Share
                          </span>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#E5ECF5]">
                            {selectedFunction.baseline_weight} (
                            {selectedFunction.baseline_share_pct.toFixed(2)}%)
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#8E9FB8]">
                            Est. Time: ~{selectedFunction.baseline_est_ms ?? 0} ms
                          </p>
                        </div>
                        <div className="rounded-lg border border-white/[0.06] bg-[#0B1221] p-3">
                          <span className="text-[10px] text-[#8E9FB8]">
                            Commit B Weight &amp; Share
                          </span>
                          <p className="mt-0.5 font-mono text-sm font-semibold text-[#E5ECF5]">
                            {selectedFunction.comparison_weight} (
                            {selectedFunction.comparison_share_pct.toFixed(2)}%)
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#8E9FB8]">
                            Est. Time: ~{selectedFunction.comparison_est_ms ?? 0} ms
                          </p>
                        </div>
                      </div>

                      {selectedFunction.stack_context && (
                        <div className="rounded-lg border border-white/[0.06] bg-[#0B1221] p-3">
                          <span className="text-[10px] text-[#8E9FB8]">
                            Representative Stack Context
                          </span>
                          <p className="mt-1 break-all font-mono text-[11px] text-[#A78BFA]">
                            {selectedFunction.stack_context}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-6 text-xs text-[#8E9FB8]">
                      Select a function row below.
                    </div>
                  )}
                </div>
              </div>

              {/* Regression Table */}
              <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] shadow-lg shadow-black/20">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] p-4">
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9FB8]" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Filter function or file..."
                      className="w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] py-1.5 pl-8 pr-3 text-xs text-[#E5ECF5] placeholder-[#6F829E] focus:border-[#648CFF] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={classFilter}
                      onChange={(e) => {
                        setClassFilter(e.target.value);
                        setPage(1);
                      }}
                      aria-label="Filter by classification"
                      className="rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-1.5 text-xs text-[#E5ECF5]"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="REGRESSED">Regressed</option>
                      <option value="IMPROVED">Improved</option>
                      <option value="NEW">New</option>
                      <option value="REMOVED">Removed</option>
                      <option value="UNCHANGED">Unchanged</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      aria-label="Sort results"
                      className="rounded-[10px] border border-white/[0.08] bg-[#080D18] px-3 py-1.5 text-xs text-[#E5ECF5]"
                    >
                      <option value="default">Sort: Severity</option>
                      <option value="diff_desc">Highest Regression</option>
                      <option value="diff_asc">Highest Improvement</option>
                      <option value="pct_desc">Highest % Change</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.07] bg-[#0B1221] uppercase tracking-wider text-[#8E9FB8]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Function</th>
                        <th className="px-4 py-3 font-semibold">Source File</th>
                        <th className="px-4 py-3 font-semibold">Commit A Share</th>
                        <th className="px-4 py-3 font-semibold">Commit B Share</th>
                        <th className="px-4 py-3 font-semibold">Abs Change</th>
                        <th className="px-4 py-3 font-semibold">% Change</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {paginatedRows.map((row) => {
                        const badge =
                          CLASSIFICATION_BADGE[row.classification] ||
                          CLASSIFICATION_BADGE.UNCHANGED;
                        const isPositive = row.absolute_difference > 0;
                        const isSelected = selectedFunction?.id === row.id;

                        return (
                          <tr
                            key={row.id}
                            onClick={() => setSelectedFunction(row)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? "bg-[#1D2B40]/70"
                                : "hover:bg-[#1D2B40]/40"
                            }`}
                          >
                            <td className="px-4 py-3 font-mono font-medium text-[#E5ECF5]">
                              {row.function_name}
                            </td>
                            <td className="px-4 py-3 font-mono text-[#8E9FB8]">
                              {row.filename}:{row.line_number}
                            </td>
                            <td className="px-4 py-3 font-mono text-[#C5D1E3]">
                              {row.baseline_share_pct.toFixed(2)}%
                            </td>
                            <td className="px-4 py-3 font-mono text-[#C5D1E3]">
                              {row.comparison_share_pct.toFixed(2)}%
                            </td>
                            <td
                              className={`px-4 py-3 font-mono font-semibold ${
                                isPositive
                                  ? "text-[#F16D83]"
                                  : row.absolute_difference < 0
                                    ? "text-[#45D6C5]"
                                    : "text-[#8E9FB8]"
                              }`}
                            >
                              <span className="inline-flex items-center gap-0.5">
                                {isPositive && <ArrowUpRight className="h-3 w-3" />}
                                {row.absolute_difference < 0 && (
                                  <ArrowDownRight className="h-3 w-3" />
                                )}
                                {isPositive ? "+" : ""}
                                {row.absolute_difference.toFixed(2)}%
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono text-[#E5ECF5]">
                              {row.percentage_change != null
                                ? `${row.percentage_change > 0 ? "+" : ""}${row.percentage_change.toFixed(1)}%`
                                : "New"}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                label={badge.label}
                                variant={badge.variant}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-3 text-xs text-[#8E9FB8]">
                  <span>
                    Showing {paginatedRows.length} of {filteredResults.length} functions
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-white/[0.08] bg-[#0B1221] p-1.5 text-[#E5ECF5] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span>
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="rounded-lg border border-white/[0.08] bg-[#0B1221] p-1.5 text-[#E5ECF5] disabled:opacity-40"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
