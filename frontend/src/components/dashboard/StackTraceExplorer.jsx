import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  GitBranch,
  HelpCircle,
  Layers,
  Search,
} from "lucide-react";

/**
 * Parse a semicolon-delimited representative stack string from the backend
 * (e.g. "[async] Task-1;handler:42;db_query:91" or "[thread] MainThread;run:10")
 * without fabricating any missing file paths, line numbers, or IDs.
 */
export function parseRepresentativeStack(stackContext, selectedFn) {
  if (!stackContext || typeof stackContext !== "string" || !stackContext.trim()) {
    return null;
  }

  const rawParts = stackContext
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParts.length === 0) return null;

  let stackType = "thread";
  let actorLabel = null;
  let frameParts = rawParts;

  const first = rawParts[0];
  if (first.startsWith("[async]")) {
    stackType = "async";
    actorLabel = first.replace(/^\[async\]\s*/i, "").trim() || null;
    frameParts = rawParts.slice(1);
  } else if (first.startsWith("[thread]")) {
    stackType = "thread";
    actorLabel = first.replace(/^\[thread\]\s*/i, "").trim() || null;
    frameParts = rawParts.slice(1);
  }

  const frames = frameParts.map((part, idx) => {
    const colonIdx = part.lastIndexOf(":");
    let fnName = part;
    let lineNumber = null;
    if (colonIdx > 0 && /^\d+$/.test(part.slice(colonIdx + 1))) {
      fnName = part.slice(0, colonIdx);
      lineNumber = Number(part.slice(colonIdx + 1));
    }

    const isLast = idx === frameParts.length - 1;
    const matchesSelected =
      selectedFn &&
      fnName === selectedFn.function_name &&
      (lineNumber == null ||
        selectedFn.line_number === 0 ||
        lineNumber === selectedFn.line_number);

    return {
      id: `${idx}-${part}`,
      depth: idx,
      functionName: fnName,
      lineNumber: matchesSelected && selectedFn.line_number ? selectedFn.line_number : lineNumber,
      filename: matchesSelected ? selectedFn.filename : null,
      moduleName: matchesSelected ? selectedFn.module_name : null,
      isSelected: Boolean(matchesSelected || isLast),
      isLeaf: isLast,
      asyncState:
        stackType === "async"
          ? isLast
            ? "active"
            : "suspended"
          : null,
    };
  });

  return {
    stackType,
    actorLabel,
    frames,
  };
}

export default function StackTraceExplorer({
  selectedFunction,
  baselineLabel = "Commit A",
  comparisonLabel = "Commit B",
}) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [copiedPath, setCopiedPath] = useState("");

  const parsed = useMemo(
    () =>
      parseRepresentativeStack(
        selectedFunction?.stack_context,
        selectedFunction
      ),
    [selectedFunction]
  );

  if (!selectedFunction || !parsed || parsed.frames.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#0B1221] p-4 text-center">
        <p className="text-xs text-[#8E9FB8]">
          No representative stack trace recorded for this function.
        </p>
      </div>
    );
  }

  const belongsToCommitB = (selectedFunction.comparison_weight ?? 0) > 0;
  const sourceCommitLabel = belongsToCommitB ? comparisonLabel : baselineLabel;

  const query = search.trim().toLowerCase();
  const frames = parsed.frames;
  const isLong = frames.length > 6;

  // Collapse middle frames when >6 frames and not searching/expanded
  const visibleFrames =
    isLong && !expanded && !query
      ? [frames[0], frames[1], { id: "collapsed", isCollapsedPlaceholder: true, hiddenCount: frames.length - 5 }, ...frames.slice(-3)]
      : frames;

  const filteredFrames = query
    ? visibleFrames.filter(
        (f) =>
          !f.isCollapsedPlaceholder &&
          (f.functionName.toLowerCase().includes(query) ||
            (f.filename && f.filename.toLowerCase().includes(query)) ||
            (f.moduleName && f.moduleName.toLowerCase().includes(query)))
      )
    : visibleFrames;

  const handleCopyPath = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPath(text);
      setTimeout(() => setCopiedPath(""), 1800);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS test environments
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-3.5">
      {/* Explorer Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E5ECF5]">
            {parsed.stackType === "async" ? (
              <Layers className="h-3.5 w-3.5 text-[#A78BFA]" />
            ) : (
              <Cpu className="h-3.5 w-3.5 text-[#648CFF]" />
            )}
            Stack Trace Explorer
          </span>

          <span
            title={
              parsed.stackType === "async"
                ? "Asynchronous coroutine await chain reconstructed from cr_await / gi_yieldfrom."
                : "Synchronous OS thread call stack captured via sys._current_frames()."
            }
            className={`inline-flex cursor-help items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
              parsed.stackType === "async"
                ? "border-[#A78BFA]/30 bg-[#A78BFA]/10 text-[#A78BFA]"
                : "border-[#648CFF]/30 bg-[#648CFF]/10 text-[#648CFF]"
            }`}
          >
            {parsed.stackType === "async" ? "Async Coroutine" : "OS Thread"}
            <HelpCircle className="h-2.5 w-2.5 opacity-75" />
          </span>

          <span
            title={`Representative stack captured from ${sourceCommitLabel}.`}
            className="inline-flex items-center gap-1 rounded-full border border-[#45D6C5]/25 bg-[#45D6C5]/10 px-2 py-0.5 text-[10px] font-medium text-[#45D6C5]"
          >
            <GitBranch className="h-2.5 w-2.5" />
            {belongsToCommitB ? "Commit B" : "Commit A"}: {sourceCommitLabel}
          </span>
        </div>

        {isLong && !query && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#111C2D] px-2 py-0.5 text-[10px] font-medium text-[#E5ECF5] hover:bg-[#1D2B40]"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3 w-3 text-[#45D6C5]" /> Collapse
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3 text-[#45D6C5]" /> Expand ({frames.length})
              </>
            )}
          </button>
        )}
      </div>

      {/* Actor + Search Row */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        {parsed.actorLabel ? (
          <span
            title={
              parsed.stackType === "async"
                ? "Asyncio Task identifier executing this coroutine chain."
                : "OS Thread name / identifier."
            }
            className="font-mono text-[10px] text-[#8E9FB8]"
          >
            {parsed.stackType === "async" ? "Task:" : "Thread:"}{" "}
            <span className="text-[#E5ECF5]">{parsed.actorLabel}</span>
          </span>
        ) : (
          <span />
        )}

        <div className="relative w-full sm:w-48">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#8E9FB8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter stack frames..."
            aria-label="Filter stack frames"
            className="w-full rounded-lg border border-white/[0.08] bg-[#080D18] py-1 pl-6 pr-2 text-[11px] text-[#E5ECF5] placeholder-[#6F829E] focus:border-[#648CFF] focus:outline-none"
          />
        </div>
      </div>

      {/* Frame Hierarchy List */}
      <div className="mt-2.5 max-h-64 space-y-1 overflow-y-auto pr-1">
        {filteredFrames.length === 0 ? (
          <p className="py-3 text-center text-[11px] text-[#8E9FB8]">
            No stack frames match &ldquo;{search}&rdquo;.
          </p>
        ) : (
          filteredFrames.map((frame) => {
            if (frame.isCollapsedPlaceholder) {
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="ml-4 flex w-[calc(100%-1rem)] items-center justify-center rounded-md border border-dashed border-white/[0.1] bg-[#111C2D]/60 py-1 text-[10px] text-[#648CFF] hover:bg-[#1D2B40]"
                >
                  Show {frame.hiddenCount} intermediate frames
                </button>
              );
            }

            const indentPx = Math.min(frame.depth * 12, 48);
            const fullLoc = frame.filename
              ? `${frame.filename}${frame.lineNumber ? `:${frame.lineNumber}` : ""}`
              : null;

            return (
              <div
                key={frame.id}
                style={{ marginLeft: `${indentPx}px` }}
                className={`relative rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors ${
                  frame.isSelected
                    ? "border-[#45D6C5]/40 bg-[#45D6C5]/10"
                    : "border-white/[0.05] bg-[#111C2D]/70 hover:border-white/[0.12]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    {frame.depth > 0 && (
                      <span className="font-mono text-[#6F829E]" aria-hidden="true">
                        └─
                      </span>
                    )}
                    <span
                      className={`font-mono font-semibold ${
                        frame.isSelected
                          ? "text-[#45D6C5]"
                          : parsed.stackType === "async"
                            ? "text-[#A78BFA]"
                            : "text-[#648CFF]"
                      }`}
                    >
                      {frame.functionName}
                    </span>
                    {frame.lineNumber != null && frame.lineNumber > 0 && (
                      <span className="font-mono text-[10px] text-[#8E9FB8]">
                        :{frame.lineNumber}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {frame.asyncState && (
                      <span
                        title={
                          frame.asyncState === "active"
                            ? "Leaf awaited frame at sample capture."
                            : "Suspended coroutine waiting on a child awaitable."
                        }
                        className={`rounded px-1.5 py-0.5 text-[9px] font-medium ${
                          frame.asyncState === "active"
                            ? "bg-[#45D6C5]/20 text-[#45D6C5]"
                            : "bg-[#1D2B40] text-[#8E9FB8]"
                        }`}
                      >
                        {frame.asyncState === "active" ? "Active Leaf" : "Suspended"}
                      </span>
                    )}
                    {frame.isSelected && (
                      <span className="rounded bg-[#45D6C5]/20 px-1.5 py-0.5 text-[9px] font-semibold text-[#45D6C5]">
                        Selected
                      </span>
                    )}
                  </div>
                </div>

                {(fullLoc || frame.moduleName) && (
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#8E9FB8]">
                    {fullLoc && (
                      <button
                        type="button"
                        onClick={() => handleCopyPath(fullLoc)}
                        title="Click to copy file path"
                        className="inline-flex max-w-full items-center gap-1 truncate rounded bg-[#080D18]/80 px-1.5 py-0.5 font-mono text-[#C5D1E3] hover:text-[#45D6C5]"
                      >
                        <span className="truncate">{fullLoc}</span>
                        {copiedPath === fullLoc ? (
                          <Check className="h-2.5 w-2.5 shrink-0 text-[#45D6C5]" />
                        ) : (
                          <Copy className="h-2.5 w-2.5 shrink-0 opacity-70" />
                        )}
                      </button>
                    )}
                    {frame.moduleName && (
                      <span className="font-mono text-[#6F829E]">
                        mod: {frame.moduleName}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
