import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  GitFork,
  RefreshCw,
  Search,
} from "lucide-react";
import { apmService } from "../services/api";

const KIND_COLORS = {
  server: "bg-[#45D6C5]",
  db: "bg-[#A78BFA]",
  client: "bg-[#648CFF]",
  internal: "bg-[#5EC2E7]",
};

function buildSpanTreeOrder(spans) {
  const byId = new Map();
  spans.forEach((s) => byId.set(s.span_id, s));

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
      ordered.push({ ...s, depth, isOrphan: false });
      dfs(s.span_id, depth + 1);
    }
  }

  dfs("__root__", 0);
  // Append any orphan spans whose parent_span_id is missing from the trace
  spans.forEach((s) => {
    if (!visited.has(s.span_id)) {
      ordered.push({ ...s, depth: 0, isOrphan: Boolean(s.parent_span_id) });
      dfs(s.span_id, 1);
    }
  });
  return { ordered, byId, childrenByParent };
}

function computeSpanOffsetMs(span, trace) {
  if (span.started_at && trace?.started_at) {
    const sMs = new Date(span.started_at).getTime();
    const tMs = new Date(trace.started_at).getTime();
    if (!Number.isNaN(sMs) && !Number.isNaN(tMs) && sMs > tMs) {
      return sMs - tMs;
    }
  }
  return Math.max(0, Number(span.start_offset_ms || 0));
}

export default function TracingPage({ searchQuery = "" }) {
  const [searchParams] = useSearchParams();
  const initialTraceId = searchParams.get("traceId");
  const [traces, setTraces] = useState([]);
  const [selectedTrace, setSelectedTrace] = useState(null);
  const [selectedSpan, setSelectedSpan] = useState(null);
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const [sortOption, setSortOption] = useState("started_at:desc");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [expandedSections, setExpandedSections] = useState({
    timing: true,
    relations: true,
    attributes: true,
  });

  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const loadTraces = useCallback(async () => {
    try {
      setError("");
      const [sortBy, sortOrder] = sortOption.split(":");
      const combinedSearch = (localSearch || searchQuery || "").trim();
      const data = await apmService.listTraces({
        limit: 50,
        errors_only: errorsOnly ? true : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
        search: combinedSearch || undefined,
      });
      setTraces(data || []);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || "Failed to load traces");
    } finally {
      setLoading(false);
    }
  }, [errorsOnly, sortOption, localSearch, searchQuery]);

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
    if (initialTraceId) {
      selectTrace(initialTraceId);
    } else if (traces.length > 0 && !selectedTrace) {
      selectTrace(traces[0].trace_id);
    }
  }, [initialTraceId, traces, selectedTrace, selectTrace]);

  const filteredTraces = useMemo(() => {
    const q = (localSearch || searchQuery).trim().toLowerCase();
    if (!q) return traces;
    return traces.filter(
      (t) =>
        t.root_operation.toLowerCase().includes(q) ||
        t.trace_id.toLowerCase().includes(q) ||
        (t.http_route || "").toLowerCase().includes(q)
    );
  }, [traces, localSearch, searchQuery]);

  const { ordered: orderedSpans, byId: spanById, childrenByParent } = useMemo(
    () =>
      selectedTrace
        ? buildSpanTreeOrder(selectedTrace.spans || [])
        : { ordered: [], byId: new Map(), childrenByParent: new Map() },
    [selectedTrace]
  );

  const hasMissingParent = useMemo(
    () => orderedSpans.some((s) => s.isOrphan),
    [orderedSpans]
  );

  const selectedChildIds = useMemo(() => {
    if (!selectedSpan) return new Set();
    const kids = childrenByParent.get(selectedSpan.span_id) || [];
    return new Set(kids.map((k) => k.span_id));
  }, [selectedSpan, childrenByParent]);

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

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8D9CB5]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search route or trace ID..."
              className="rounded-lg border border-white/[0.08] bg-[#080D18] py-1.5 pl-8 pr-3 text-xs text-[#E5ECF5] placeholder-[#718096] focus:border-[#45D6C5] focus:outline-none"
            />
          </div>
          <select
            aria-label="Sort traces"
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="rounded-lg border border-white/[0.08] bg-[#1D2B40] px-2.5 py-1.5 text-xs text-[#E5ECF5]"
          >
            <option value="started_at:desc">Newest First</option>
            <option value="started_at:asc">Oldest First</option>
            <option value="duration_ms:desc">Slowest First</option>
            <option value="duration_ms:asc">Fastest First</option>
          </select>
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
                      <div className="flex shrink-0 items-center gap-1.5">
                        {trace.trace_id.startsWith("trace-demo-") && (
                          <span className="rounded bg-[#F5B85B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#F5B85B]">
                            DEMO
                          </span>
                        )}
                        {trace.has_error ? (
                          <AlertCircle className="h-4 w-4 text-[#F16D83]" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-[#45D6C5]" />
                        )}
                      </div>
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
                        {selectedTrace.status_code ? ` · HTTP ${selectedTrace.status_code}` : ""}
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

                  {selectedTrace.error_message && (
                    <div className="mb-3 rounded-lg border border-[#F16D83]/30 bg-[#F16D83]/10 px-3 py-2 text-xs text-[#F16D83]">
                      Request Error: {selectedTrace.error_message}
                    </div>
                  )}

                  {hasMissingParent && (
                    <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#F5B85B]/30 bg-[#F5B85B]/10 px-3 py-2 text-xs text-[#F5B85B]">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      Incomplete trace: one or more spans reference an upstream parent span that was not reported.
                    </div>
                  )}

                  {orderedSpans.length === 0 ? (
                    <div className="rounded-lg border border-white/[0.06] bg-[#080D18]/60 p-6 text-center text-xs text-[#8D9CB5]">
                      No spans recorded for this trace.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Time Ruler */}
                      <div className="grid grid-cols-12 items-center gap-3 px-2.5 text-[10px] text-[#718096]">
                        <div className="col-span-5">Operation / Service</div>
                        <div className="col-span-5 flex justify-between font-mono">
                          <span>0 ms</span>
                          <span>{(selectedTrace.duration_ms / 2).toFixed(1)} ms</span>
                          <span>{selectedTrace.duration_ms.toFixed(1)} ms</span>
                        </div>
                        <div className="col-span-2 text-right">Duration</div>
                      </div>

                      {orderedSpans.map((span) => {
                        const total = Math.max(selectedTrace.duration_ms, 0.01);
                        const offsetMs = computeSpanOffsetMs(span, selectedTrace);
                        const leftPct = Math.min(98, Math.max(0, (offsetMs / total) * 100));
                        const widthPct = Math.max(
                          1.8,
                          Math.min(100 - leftPct, (span.duration_ms / total) * 100)
                        );
                        const barColor =
                          span.status === "error"
                            ? "bg-[#F16D83]"
                            : KIND_COLORS[span.span_kind] || "bg-[#5EC2E7]";
                        const isSpanSelected = selectedSpan?.span_id === span.span_id;
                        const isParentOfSelected =
                          selectedSpan?.parent_span_id === span.span_id;
                        const isChildOfSelected = selectedChildIds.has(span.span_id);

                        return (
                          <button
                            key={span.span_id}
                            type="button"
                            onClick={() => setSelectedSpan(span)}
                            className={`grid w-full grid-cols-12 items-center gap-3 rounded-lg px-2.5 py-2 text-left transition ${
                              isSpanSelected
                                ? "bg-[#1D2B40] ring-1 ring-[#45D6C5]/40"
                                : isParentOfSelected
                                  ? "bg-[#648CFF]/10 ring-1 ring-[#648CFF]/30"
                                  : isChildOfSelected
                                    ? "bg-[#A78BFA]/10 ring-1 ring-[#A78BFA]/30"
                                    : "hover:bg-[#1D2B40]/50"
                            }`}
                          >
                            <div
                              className="col-span-5 flex items-center gap-1.5 truncate text-xs"
                              style={{ paddingLeft: `${span.depth * 14}px` }}
                            >
                              {span.depth > 0 && (
                                <span className="text-[#718096]">└</span>
                              )}
                              <span className="truncate font-medium text-[#E5ECF5]">
                                {span.operation_name}
                              </span>
                              <span className="shrink-0 text-[11px] text-[#8D9CB5]">
                                ({span.service_name})
                              </span>
                              {isParentOfSelected && (
                                <span className="rounded bg-[#648CFF]/20 px-1 py-0.5 text-[10px] text-[#648CFF]">
                                  Parent
                                </span>
                              )}
                              {isChildOfSelected && (
                                <span className="rounded bg-[#A78BFA]/20 px-1 py-0.5 text-[10px] text-[#A78BFA]">
                                  Child
                                </span>
                              )}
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
                  )}
                </>
              ) : (
                <p className="text-sm text-[#8D9CB5]">Select a trace to view its waterfall.</p>
              )}
            </div>

            {/* Selected Span Details */}
            {selectedSpan && (
              <div className="space-y-4 rounded-xl border border-white/[0.07] bg-[#111C2D] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#E5ECF5]">
                    Span Inspector · {selectedSpan.operation_name}
                  </h4>
                  <span className="font-mono text-[11px] text-[#8D9CB5]">
                    span_id: {selectedSpan.span_id}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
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
                  <div className="rounded-lg border border-[#F16D83]/30 bg-[#F16D83]/10 p-3 text-xs text-[#F16D83]">
                    {selectedSpan.error_message}
                  </div>
                )}

                {/* Expandable Timing & Timestamps */}
                <div className="rounded-lg border border-white/[0.06] bg-[#080D18]/50">
                  <button
                    type="button"
                    onClick={() => toggleSection("timing")}
                    className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-[#E5ECF5]"
                  >
                    <span>Timing & Timestamps</span>
                    {expandedSections.timing ? (
                      <ChevronDown className="h-3.5 w-3.5 text-[#8D9CB5]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-[#8D9CB5]" />
                    )}
                  </button>
                  {expandedSections.timing && (
                    <div className="grid grid-cols-1 gap-2 border-t border-white/[0.06] px-3 py-2.5 text-xs text-[#8D9CB5] sm:grid-cols-3">
                      <div>
                        Start Offset:{" "}
                        <span className="font-mono text-[#E5ECF5]">
                          {computeSpanOffsetMs(selectedSpan, selectedTrace).toFixed(2)} ms
                        </span>
                      </div>
                      <div className="truncate">
                        Started:{" "}
                        <span className="font-mono text-[#E5ECF5]">
                          {selectedSpan.started_at || "N/A"}
                        </span>
                      </div>
                      <div className="truncate">
                        Ended:{" "}
                        <span className="font-mono text-[#E5ECF5]">
                          {selectedSpan.ended_at || "N/A"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Expandable Parent-Child Relationships */}
                <div className="rounded-lg border border-white/[0.06] bg-[#080D18]/50">
                  <button
                    type="button"
                    onClick={() => toggleSection("relations")}
                    className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-[#E5ECF5]"
                  >
                    <span>Parent-Child Relationships</span>
                    {expandedSections.relations ? (
                      <ChevronDown className="h-3.5 w-3.5 text-[#8D9CB5]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-[#8D9CB5]" />
                    )}
                  </button>
                  {expandedSections.relations && (
                    <div className="space-y-1.5 border-t border-white/[0.06] px-3 py-2.5 text-xs text-[#8D9CB5]">
                      <div className="flex items-center gap-2">
                        <span>Parent Span:</span>
                        {selectedSpan.parent_span_id &&
                        spanById.get(selectedSpan.parent_span_id) ? (
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedSpan(spanById.get(selectedSpan.parent_span_id))
                            }
                            className="inline-flex items-center gap-1 font-mono text-[#648CFF] hover:underline"
                          >
                            {spanById.get(selectedSpan.parent_span_id).operation_name}
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        ) : (
                          <span className="font-mono text-[#E5ECF5]">
                            {selectedSpan.parent_span_id || "Root span"}
                          </span>
                        )}
                      </div>
                      <div>
                        Direct Child Spans:{" "}
                        <span className="font-mono text-[#A78BFA]">
                          {selectedChildIds.size}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Expandable Sanitized Attributes */}
                {selectedSpan.attributes &&
                  Object.keys(selectedSpan.attributes).length > 0 && (
                    <div className="rounded-lg border border-white/[0.06] bg-[#080D18]/50">
                      <button
                        type="button"
                        onClick={() => toggleSection("attributes")}
                        className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-[#E5ECF5]"
                      >
                        <span>Sanitized Attributes</span>
                        {expandedSections.attributes ? (
                          <ChevronDown className="h-3.5 w-3.5 text-[#8D9CB5]" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-[#8D9CB5]" />
                        )}
                      </button>
                      {expandedSections.attributes && (
                        <pre className="overflow-x-auto border-t border-white/[0.06] p-3 font-mono text-xs text-[#E5ECF5]">
                          {JSON.stringify(selectedSpan.attributes, null, 2)}
                        </pre>
                      )}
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
