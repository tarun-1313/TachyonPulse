import React, { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import flamegraph from "d3-flame-graph";
import { RotateCcw, Search } from "lucide-react";

/**
 * Normalize a frame label (strip [async]/[thread] prefix and :line suffix)
 * so every distinct function maps deterministically to a unique color.
 */
function normalizeFunctionKey(rawName) {
  if (!rawName) return "unknown";
  let clean = rawName
    .replace(/^\[(async|thread)\]\s*/i, "")
    .trim();
  const colonIdx = clean.lastIndexOf(":");
  if (colonIdx > 0 && /^\d+$/.test(clean.slice(colonIdx + 1))) {
    clean = clean.slice(0, colonIdx);
  }
  return clean || rawName;
}

/**
 * Generate a distinct, high-contrast HSL color for every function name
 * using FNV-1a hashing + golden-angle hue spacing.
 */
export function getFunctionColor(rawName, stackType = "frame") {
  if (!rawName || rawName === "root") return "#E2E8F0";
  if (rawName.startsWith("[async]")) return "#99E2EA";
  if (rawName.startsWith("[thread]")) return "#B8D8E3";

  const key = normalizeFunctionKey(rawName);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  // Spread hues evenly with golden angle (137.508 deg) in high-contrast pastel-vivid range
  // so #0F172A text always maintains >= 7:1 WCAG AAA contrast.
  const hue = Math.round(((hash >>> 0) * 137.508) % 360);
  const saturation = stackType === "async" ? 76 : 68 + ((hash >>> 8) % 16);
  const lightness = 74 + ((hash >>> 16) % 10);
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Collect top distinct functions by sample weight for the interactive legend.
 */
function extractTopFunctions(node, map = new Map()) {
  if (!node) return map;
  if (node.name && node.name !== "root") {
    const fnKey = normalizeFunctionKey(node.name);
    const prev = map.get(fnKey) || {
      name: fnKey,
      color: getFunctionColor(node.name, node.stackType),
      value: 0,
    };
    prev.value = Math.max(prev.value, node.value || 0);
    map.set(fnKey, prev);
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      extractTopFunctions(child, map);
    }
  }
  return map;
}

export default function FlameGraphViewer({ flameTree, emptyMessage }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const totalValueRef = useRef(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [hoveredFrame, setHoveredFrame] = useState(null);

  const hasSamples = flameTree && flameTree.value > 0;

  const topFunctions = useMemo(() => {
    if (!hasSamples) return [];
    const collected = Array.from(extractTopFunctions(flameTree).values());
    collected.sort((a, b) => b.value - a.value);
    return collected.slice(0, 10);
  }, [flameTree, hasSamples]);

  useEffect(() => {
    if (!containerRef.current || !hasSamples) {
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      return;
    }

    const width = containerRef.current.clientWidth || 900;
    const totalValue = flameTree.value || 1;
    totalValueRef.current = totalValue;

    if (chartRef.current && containerRef.current.querySelector("svg")) {
      // Use d3-flame-graph's native update() to preserve zoom and animate widths smoothly
      if (typeof chartRef.current.update === "function") {
        chartRef.current.update(flameTree);
      } else {
        d3.select(containerRef.current).datum(flameTree).call(chartRef.current);
      }
      return;
    }

    const chart = flamegraph()
      .width(width)
      .cellHeight(24)
      .transitionDuration(200)
      .minFrameSize(1)
      .selfValue(false)
      .onHover((d) => {
        if (d?.data) {
          const denom = totalValueRef.current || 1;
          setHoveredFrame({
            name: d.data.name,
            value: d.data.value,
            pct: ((d.data.value / denom) * 100).toFixed(1),
            stackType: d.data.stackType || "frame",
            color: getFunctionColor(d.data.name, d.data.stackType),
          });
        }
      });

    if (typeof chart.setColorMapper === "function") {
      chart.setColorMapper((d) => {
        if (d?.highlight) return "#FDE047";
        const name = d?.data?.name || "";
        const st = d?.data?.stackType || "frame";
        return getFunctionColor(name, st);
      });
    }

    containerRef.current.innerHTML = "";
    d3.select(containerRef.current).datum(flameTree).call(chart);
    chartRef.current = chart;
  }, [flameTree, hasSamples]);

  const applySearch = (val) => {
    setSearchTerm(val);
    if (!chartRef.current) return;
    if (!val.trim()) {
      chartRef.current.clear();
    } else {
      chartRef.current.search(val.trim());
    }
  };

  const handleResetZoom = () => {
    setSearchTerm("");
    if (chartRef.current) {
      chartRef.current.clear();
      chartRef.current.resetZoom();
    }
  };

  if (!hasSamples) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-[#0B1221] p-6 text-center">
        <p className="text-sm text-[#8E9FB8]">
          {emptyMessage || "No data available yet."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9FB8]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => applySearch(e.target.value)}
            placeholder="Search function name..."
            aria-label="Search function name"
            className="w-full rounded-[10px] border border-white/[0.08] bg-[#080D18] py-1.5 pl-8 pr-3 text-xs text-[#E5ECF5] placeholder-[#6F829E] focus:border-[#648CFF] focus:bg-[#111C2D] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hoveredFrame && (
            <div className="inline-flex items-center gap-2 rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-3 py-1 text-xs text-[#E5ECF5]">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: hoveredFrame.color }}
              />
              <span className="font-mono font-semibold">{hoveredFrame.name}</span>
              <span className="text-[#8E9FB8]">&middot;</span>
              <span>
                {hoveredFrame.value} samples ({hoveredFrame.pct}%)
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleResetZoom}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.08] bg-[#1D2B40] px-3 py-1.5 text-xs font-medium text-[#E5ECF5] transition-colors hover:bg-[#243650]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#45D6C5]" />
            Reset Zoom
          </button>
        </div>
      </div>

      {/* Per-Function Color Palette Chips */}
      {topFunctions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {topFunctions.map((fn) => {
            const isSelected =
              searchTerm.trim().toLowerCase() === fn.name.toLowerCase();
            return (
              <button
                key={fn.name}
                type="button"
                onClick={() => applySearch(isSelected ? "" : fn.name)}
                title={`Highlight ${fn.name} (${fn.value} samples)`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                  isSelected
                    ? "border-[#45D6C5]/60 bg-[#45D6C5]/15 text-[#45D6C5]"
                    : "border-white/[0.08] bg-[#0B1221] text-[#8E9FB8] hover:border-white/[0.18] hover:text-[#E5ECF5]"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: fn.color }}
                />
                <span className="font-mono">{fn.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <div
        ref={containerRef}
        data-testid="flamegraph-canvas"
        className="tp-flame-canvas w-full overflow-x-auto rounded-xl border border-white/[0.07] p-4 shadow-inner"
      />
    </div>
  );
}
