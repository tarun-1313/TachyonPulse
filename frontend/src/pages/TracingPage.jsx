import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  GitFork,
  RefreshCw,
} from "lucide-react";
import { apmService } from "../services/api";

const KIND_COLORS = {
  server: "bg-[#45D6C5]",
  db: "bg-[#A78BFA]",
  client: "bg-[#648CFF]",
  internal: "bg-[#5EC2E7]",
};

function buildSpanTreeOrder(spans) {
  const childrenByParent = new Map();
  spans.forEach((s) => {
    const key = s.parent_span_id || "__root__";
    if (!childrenByParent.has(key)) childrenByParent.set(key, []);
    childrenByParent.get(key).push(s);
  });

  const ordered = [];
  const visited = new Set();

  function dfs(parentKey, depth) {
    const kids = childrenByParent.get(parentKey) || [];
    kids.sort((a, b) => a.start_offset_ms - b.start_offset_ms);
    for (const s of kids) {
      if (visited.has(s.span_id)) continue;
      visited.add(s.span_id);
      ordered.push({ ...s, depth });
      dfs(s.span_id, depth + 1);
    }
  }

  dfs("__root__", 0);
  // Append any orphan spans safely
  spans.forEach((s) => {
    if (!visited.has(s.span_id)) {
      ordered.push({ ...s, depth: 0 });
    }
  });
  return ordered;
}

export default function TracingPage({ searchQuery = "" }) {
  const [traces, setTraces] = useState([]);
  const [selectedTrace, setSelectedTrace] = useState(null);
  const [selectedSpan, setSelectedSpan] = useState(null);
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  const loadTraces = useCallback(async () => {
    try {
      setError("");
      const data = await apmService.listTraces({
        limit: 50,
        errors_only: errorsOnly,
      });
      setTraces(data || []);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to load traces");
    } finally {
      setLoading(false);
    }
  }, [errorsOnly]);

  const selectTrace = useCallback(async (traceId) => {
    setDetailLoading(true);
    try {
      const detail = await apmService.getTraceDetail(traceId);
      setSelectedTrace(detail);
      setSelectedSpan(detail?.spans?.[0] || null);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to load trace detail");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTraces();
  }, [loadTraces]);

  useEffect(() => {
    if (traces.length > 0 && !selectedTrace) {
      selectTrace(traces[0].trace_id);
    }
  }, [traces, selectedTrace, selectTrace]);

  const filteredTraces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return traces;
    return traces.filter(
      (t) =>
        t.root_operation.toLowerCase().includes(q) ||
        t.trace_id.toLowerCase().includes(q) ||
        (t.http_route || "").toLowerCase().includes(q)
    );
  }, [traces, searchQuery]);

  const orderedSpans = useMemo(
    () => (selectedTrace ? buildSpanTreeOrder(selectedTrace.spans || []) : []),
    [selectedTrace]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#648CFF]/15 text-[#648CFF]">
            <GitFork className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#E5ECF5]">
              Distributed Request Tracing
            </h2>
            <p className="text-xs text-[#8D9CB5]">
              End-to-end request waterfall timelines across FastAPI endpoints, database queries, and external HTTP calls.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setErrorsOnly((prev) => !prev)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              errorsOnly
                ? "bg-[#F16D83]/15 text-[#F16D83] ring-1 ring-[#F16D83]/40"
                : "bg-[#1D2B40] text-[#8D9CB5] hover:text-[#E5ECF5]"
            }`}
          >
            {errorsOnly ? "Showing Errors Only" : "Filter: Errors Only"}
          </button>
          <button
            type="button"
            onClick={loadTraces}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#E5ECF5] hover:bg-[#243550]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#F16D83]/30 bg-[#F16D83]/10 px-4 py-3 text-sm text-[#F16D83]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-12 text-center text-sm text-[#8D9CB5]">
          Loading distributed traces...
        </div>
      ) : filteredTraces.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-12 text-center">
          <GitFork className="mx-auto mb-3 h-10 w-10 text-[#648CFF]/60" />
          <h3 className="text-base font-semibold text-[#E5ECF5]">
            No distributed traces recorded yet
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-sm text-[#8D9CB5]">
            Attach{" "}
            <code className="rounded bg-[#1D2B40] px-1.5 py-0.5 text-xs text-[#45D6C5]">
              TachyonASGIMiddleware
            </code>{" "}
            or{" "}
            <code className="rounded bg-[#1D2B40] px-1.5 py-0.5 text-xs text-[#45D6C5]">
              trace_span()
            </code>{" "}
            in your FastAPI service to inspect request waterfalls.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Trace List */}
          <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#111C2D] p-4 lg:col-span-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8D9CB5]">
              Recent Traces ({filteredTraces.length})
            </div>
            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {filteredTraces.map((trace) => {
                const isSelected = selectedTrace?.trace_id === trace.trace_id;
                return (
                  <button
                    key={trace.trace_id}
                    type="button"
                    onClick={() => selectTrace(trace.trace_id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-[#45D6C5]/40 bg-[#1D2B40]"
                        : "border-white/[0.05] bg-[#080D18]/50 hover:bg-[#1D2B40]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-[#E5ECF5]">
                        {trace.root_operation}
                      </span>
                      {trace.has_error ? (
                        <AlertCircle className="h-4 w-4 shrink-0 text-[#F16D83]" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#45D6C5]" />
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs text-[#8D9CB5]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {trace.duration_ms.toFixed(1)} ms
                      </span>
                      <span>
                        {trace.status_code ? `HTTP ${trace.status_code} · ` : ""}
                        {trace.span_count} spans
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Waterfall + Span Inspector */}
          <div className="space-y-6 lg:col-span-8">
            <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5">
              {detailLoading ? (
                <p className="text-sm text-[#8D9CB5]">Loading span waterfall...</p>
              ) : selectedTrace ? (
                <>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
                    <div>
                      <h3 className="text-base font-semibold text-[#E5ECF5]">
                        {selectedTrace.root_operation}
                      </h3>
                      <p className="text-xs text-[#8D9CB5]">
                        Trace ID:{" "}
                        <code className="text-[#45D6C5]">{selectedTrace.trace_id}</code> · Total{" "}
                        {selectedTrace.duration_ms.toFixed(2)} ms
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        selectedTrace.has_error
                          ? "bg-[#F16D83]/15 text-[#F16D83]"
                          : "bg-[#45D6C5]/15 text-[#45D6C5]"
                      }`}
                    >
                      {selectedTrace.has_error ? "Error" : "OK"}
                    </span>
                  </div>

                  {/* Waterfall Rows */}
                  <div className="space-y-2">
                    {orderedSpans.map((span) => {
                      const total = Math.max(selectedTrace.duration_ms, 0.01);
                      const leftPct = Math.min(
                        98,
                        Math.max(0, (span.start_offset_ms / total) * 100)
                      );
                      const widthPct = Math.max(
                        1.8,
                        Math.min(100 - leftPct, (span.duration_ms / total) * 100)
                      );
                      const barColor =
                        span.status === "error"
                          ? "bg-[#F16D83]"
                          : KIND_COLORS[span.span_kind] || "bg-[#5EC2E7]";
                      const isSpanSelected = selectedSpan?.span_id === span.span_id;

                      return (
                        <button
                          key={span.span_id}
                          type="button"
                          onClick={() => setSelectedSpan(span)}
                          className={`grid w-full grid-cols-12 items-center gap-3 rounded-lg px-2.5 py-2 text-left transition ${
                            isSpanSelected ? "bg-[#1D2B40]" : "hover:bg-[#1D2B40]/50"
                          }`}
                        >
                          <div
                            className="col-span-5 truncate text-xs"
                            style={{ paddingLeft: `${span.depth * 14}px` }}
                          >
                            <span className="font-medium text-[#E5ECF5]">
                              {span.operation_name}
                            </span>
                            <span className="ml-1.5 text-[11px] text-[#8D9CB5]">
                              ({span.service_name})
                            </span>
                          </div>
                          <div className="col-span-5 h-3.5 rounded bg-[#080D18] p-0.5">
                            <div
                              className={`h-full rounded ${barColor}`}
                              style={{
                                marginLeft: `${leftPct}%`,
                                width: `${widthPct}%`,
                              }}
                            />
                          </div>
                          <div className="col-span-2 text-right font-mono text-xs text-[#8D9CB5]">
                            {span.duration_ms.toFixed(1)} ms
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#8D9CB5]">Select a trace to view its waterfall.</p>
              )}
            </div>

            {/* Selected Span Details */}
            {selectedSpan && (
              <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-5">
                <h4 className="text-sm font-semibold text-[#E5ECF5]">
                  Span Inspector · {selectedSpan.operation_name}
                </h4>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-[#1D2B40]/60 p-2.5">
                    <span className="text-[#8D9CB5]">Service</span>
                    <div className="mt-0.5 font-medium text-[#E5ECF5]">
                      {selectedSpan.service_name}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#1D2B40]/60 p-2.5">
                    <span className="text-[#8D9CB5]">Kind</span>
                    <div className="mt-0.5 font-medium text-[#648CFF]">
                      {selectedSpan.span_kind}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#1D2B40]/60 p-2.5">
                    <span className="text-[#8D9CB5]">Duration</span>
                    <div className="mt-0.5 font-medium text-[#45D6C5]">
                      {selectedSpan.duration_ms.toFixed(2)} ms
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#1D2B40]/60 p-2.5">
                    <span className="text-[#8D9CB5]">Source</span>
                    <div className="mt-0.5 truncate font-mono text-[#E5ECF5]">
                      {selectedSpan.filename
                        ? `${selectedSpan.filename}:${selectedSpan.line_number}`
                        : "runtime"}
                    </div>
                  </div>
                </div>

                {selectedSpan.error_message && (
                  <div className="mt-3 rounded-lg border border-[#F16D83]/30 bg-[#F16D83]/10 p-3 text-xs text-[#F16D83]">
                    {selectedSpan.error_message}
                  </div>
                )}

                {selectedSpan.attributes &&
                  Object.keys(selectedSpan.attributes).length > 0 && (
                    <div className="mt-3">
                      <div className="mb-1 text-xs font-medium text-[#8D9CB5]">
                        Sanitized Attributes
                      </div>
                      <pre className="overflow-x-auto rounded-lg bg-[#080D18] p-3 font-mono text-xs text-[#E5ECF5]">
                        {JSON.stringify(selectedSpan.attributes, null, 2)}
                      </pre>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
