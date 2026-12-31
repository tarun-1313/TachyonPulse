import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Copy,
  Flame,
  GitCompare,
  GitFork,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { apmService } from "../services/api";

const SEVERITY_BADGE = {
  critical: "bg-[#F16D83]/15 text-[#F16D83] ring-1 ring-[#F16D83]/30",
  warning: "bg-[#F5B85B]/15 text-[#F5B85B] ring-1 ring-[#F5B85B]/30",
  info: "bg-[#45D6C5]/15 text-[#45D6C5] ring-1 ring-[#45D6C5]/30",
  opportunity: "bg-[#45D6C5]/15 text-[#45D6C5] ring-1 ring-[#45D6C5]/30",
};

const EVIDENCE_BADGE = {
  confirmed: "bg-[#45D6C5]/15 text-[#45D6C5]",
  observed: "bg-[#648CFF]/15 text-[#648CFF]",
  suspected: "bg-[#F5B85B]/15 text-[#F5B85B]",
};

function formatMeasuredValue(rec) {
  const ev = rec.evidence || {};
  if (ev.duration_ms !== undefined) return `${Number(ev.duration_ms).toFixed(1)} ms`;
  if (ev.observed_delay_ms !== undefined) return `${Number(ev.observed_delay_ms).toFixed(1)} ms delay`;
  if (ev.event_loop_delay_ms !== undefined) return `${Number(ev.event_loop_delay_ms).toFixed(1)} ms lag`;
  if (ev.cpu_share_pct !== undefined) return `${Number(ev.cpu_share_pct).toFixed(1)}% CPU share`;
  if (ev.absolute_difference !== undefined) return `+${Number(ev.absolute_difference).toFixed(1)}% CPU delta`;
  if (ev.memory_mb !== undefined) return `${Number(ev.memory_mb).toFixed(1)} MB RSS`;
  return null;
}

export default function RecommendationsPage({ searchQuery = "" }) {
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState([]);
  const [statusFilter, setStatusFilter] = useState("active");
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState("");

  const loadRecommendations = useCallback(async () => {
    try {
      setError("");
      const data = await apmService.listRecommendations(
        statusFilter === "all" ? null : statusFilter
      );
      setRecommendations(data || []);
    } catch (err) {
      setError(
        err?.response?.data?.detail || err.message || "Failed to load recommendations"
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      setError("");
      await apmService.analyzeRecommendations();
      await loadRecommendations();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStatus = async (recId, status) => {
    try {
      await apmService.updateRecommendationStatus(recId, { status });
      await loadRecommendations();
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Status update failed");
    }
  };

  const handleCopyLocation = async (rec) => {
    const loc = `${rec.filename}:${rec.line_number || 0}`;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(loc);
      }
      setCopiedId(rec.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard permission errors in non-HTTPS contexts
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recommendations;
    return recommendations.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        (r.affected_function || "").toLowerCase().includes(q) ||
        (r.evidence?.affected_app || "").toLowerCase().includes(q)
    );
  }, [recommendations, searchQuery]);

  const counts = useMemo(() => {
    return {
      critical: filtered.filter((r) => r.severity === "critical").length,
      warning: filtered.filter((r) => r.severity === "warning").length,
      info: filtered.filter(
        (r) => r.severity === "info" || r.severity === "opportunity"
      ).length,
    };
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A78BFA]/15 text-[#A78BFA]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#E5ECF5]">
              AI-Powered Performance Recommendations
            </h2>
            <p className="text-xs text-[#8D9CB5]">
              Evidence-backed bottlenecks derived from real CPU profiles, async event-loop blocks, slow spans, and regressions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={analyzing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#45D6C5] px-4 py-2 text-xs font-semibold text-[#080D18] hover:bg-[#5ce0d0] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${analyzing ? "animate-spin" : ""}`} />
          {analyzing ? "Analyzing Telemetry..." : "Analyze Telemetry"}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-4">
          <p className="text-xs text-[#8D9CB5]">Critical Bottlenecks</p>
          <p className="mt-1 text-2xl font-semibold text-[#F16D83]">{counts.critical}</p>
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-4">
          <p className="text-xs text-[#8D9CB5]">Performance Warnings</p>
          <p className="mt-1 text-2xl font-semibold text-[#F5B85B]">{counts.warning}</p>
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-4">
          <p className="text-xs text-[#8D9CB5]">Info & Opportunities</p>
          <p className="mt-1 text-2xl font-semibold text-[#45D6C5]">{counts.info}</p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {["active", "reviewed", "dismissed", "all"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
              statusFilter === st
                ? "bg-[#A78BFA]/20 text-[#A78BFA] ring-1 ring-[#A78BFA]/40"
                : "bg-[#111C2D] text-[#8D9CB5] hover:text-[#E5ECF5]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-[#F16D83]/30 bg-[#F16D83]/10 px-4 py-3 text-sm text-[#F16D83]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-10 text-center text-sm text-[#8D9CB5]">
          Loading recommendations...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-10 text-center">
          <Sparkles className="mx-auto mb-2 h-8 w-8 text-[#A78BFA]/60" />
          <p className="text-sm font-medium text-[#E5ECF5]">
            No recommendations in this view
          </p>
          <p className="mt-1 text-xs text-[#8D9CB5]">
            Click "Analyze Telemetry" after collecting traces, blocking findings, or profiling snapshots.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => {
            const measured = formatMeasuredValue(rec);
            const ev = rec.evidence || {};
            return (
              <div
                key={rec.id}
                className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          SEVERITY_BADGE[rec.severity] || SEVERITY_BADGE.warning
                        }`}
                      >
                        {rec.severity}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          EVIDENCE_BADGE[rec.finding_type] || EVIDENCE_BADGE.observed
                        }`}
                      >
                        {rec.finding_type}
                      </span>
                      <span className="rounded bg-[#1D2B40] px-2 py-0.5 text-xs text-[#648CFF]">
                        {rec.category}
                      </span>
                      <span className="rounded bg-[#1D2B40] px-2 py-0.5 text-xs text-[#8D9CB5]">
                        Confidence: {rec.confidence}
                      </span>
                      {measured && (
                        <span className="rounded bg-[#1D2B40] px-2 py-0.5 font-mono text-xs text-[#45D6C5]">
                          {measured}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-[#E5ECF5]">{rec.title}</h3>
                    <p className="text-sm text-[#8D9CB5]">{rec.summary}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8D9CB5]">
                      {ev.affected_app && (
                        <span>
                          App: <strong className="text-[#E5ECF5]">{ev.affected_app}</strong>
                        </span>
                      )}
                      {rec.affected_function && (
                        <span className="font-mono text-[#45D6C5]">
                          fn: {rec.affected_function}
                        </span>
                      )}
                      {rec.filename && (
                        <span className="inline-flex items-center gap-1 font-mono text-[#E5ECF5]">
                          {rec.filename}:{rec.line_number}
                          <button
                            type="button"
                            onClick={() => handleCopyLocation(rec)}
                            title="Copy source location"
                            className="rounded p-0.5 text-[#8D9CB5] hover:text-[#45D6C5]"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          {copiedId === rec.id && (
                            <span className="text-[10px] text-[#45D6C5]">Copied</span>
                          )}
                        </span>
                      )}
                      {rec.trace_id && (
                        <span className="font-mono">Trace: {rec.trace_id}</span>
                      )}
                      {ev.session_id && (
                        <span className="font-mono">Session #{ev.session_id}</span>
                      )}
                    </div>

                    {ev.classification_reason && (
                      <p className="text-xs italic text-[#718096]">
                        Classification rationale: {ev.classification_reason}
                      </p>
                    )}
                  </div>

                  {rec.status === "active" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStatus(rec.id, "reviewed")}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#45D6C5]/15 px-3 py-1.5 text-xs font-medium text-[#45D6C5] hover:bg-[#45D6C5]/25"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Reviewed
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatus(rec.id, "dismissed")}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#8D9CB5] hover:text-[#E5ECF5]"
                      >
                        <X className="h-3.5 w-3.5" />
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>

                {/* Context-Preserving Investigation Navigation */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {rec.trace_id && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/tracing?traceId=${encodeURIComponent(rec.trace_id)}`)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#648CFF]/15 px-3 py-1.5 text-xs font-medium text-[#648CFF] hover:bg-[#648CFF]/25"
                    >
                      <GitFork className="h-3.5 w-3.5" />
                      Inspect Trace
                    </button>
                  )}
                  {(ev.session_id ||
                    ["cpu_hotspot", "blocking_call", "event_loop_delay"].includes(
                      rec.category
                    )) && (
                    <button
                      type="button"
                      onClick={() => navigate("/flame-graphs")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#A78BFA]/15 px-3 py-1.5 text-xs font-medium text-[#A78BFA] hover:bg-[#A78BFA]/25"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Open Flame Graph
                    </button>
                  )}
                  {(ev.comparison_id || rec.category === "cpu_regression") && (
                    <button
                      type="button"
                      onClick={() => navigate("/differential")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5B85B]/15 px-3 py-1.5 text-xs font-medium text-[#F5B85B] hover:bg-[#F5B85B]/25"
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                      View Differential Analysis
                    </button>
                  )}
                </div>

                {rec.investigation_steps?.length > 0 && (
                  <div className="mt-4 rounded-lg bg-[#080D18]/70 p-3">
                    <div className="mb-1.5 text-xs font-semibold text-[#E5ECF5]">
                      Recommended Investigation Steps
                    </div>
                    <ul className="list-inside list-disc space-y-1 text-xs text-[#8D9CB5]">
                      {rec.investigation_steps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
