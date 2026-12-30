import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { apmService } from "../services/api";

const SEVERITY_BADGE = {
  critical: "bg-[#F16D83]/15 text-[#F16D83] ring-1 ring-[#F16D83]/30",
  warning: "bg-[#F5B85B]/15 text-[#F5B85B] ring-1 ring-[#F5B85B]/30",
  opportunity: "bg-[#45D6C5]/15 text-[#45D6C5] ring-1 ring-[#45D6C5]/30",
};

export default function RecommendationsPage({ searchQuery = "" }) {
  const [recommendations, setRecommendations] = useState([]);
  const [statusFilter, setStatusFilter] = useState("active");
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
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

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recommendations;
    return recommendations.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        (r.affected_function || "").toLowerCase().includes(q)
    );
  }, [recommendations, searchQuery]);

  const counts = useMemo(() => {
    return {
      critical: filtered.filter((r) => r.severity === "critical").length,
      warning: filtered.filter((r) => r.severity === "warning").length,
      opportunity: filtered.filter((r) => r.severity === "opportunity").length,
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
          <p className="text-xs text-[#8D9CB5]">Optimization Opportunities</p>
          <p className="mt-1 text-2xl font-semibold text-[#45D6C5]">
            {counts.opportunity}
          </p>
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
          {filtered.map((rec) => (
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
                    <span className="rounded bg-[#1D2B40] px-2 py-0.5 text-xs text-[#648CFF]">
                      {rec.category}
                    </span>
                    <span className="rounded bg-[#1D2B40] px-2 py-0.5 text-xs text-[#8D9CB5]">
                      Confidence: {rec.confidence}
                    </span>
                    <span className="text-xs text-[#8D9CB5]">{rec.finding_type}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#E5ECF5]">{rec.title}</h3>
                  <p className="text-sm text-[#8D9CB5]">{rec.summary}</p>
                  {(rec.affected_function || rec.filename) && (
                    <p className="font-mono text-xs text-[#45D6C5]">
                      {rec.affected_function || ""}
                      {rec.filename ? ` · ${rec.filename}:${rec.line_number}` : ""}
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
          ))}
        </div>
      )}
    </div>
  );
}
