import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import flamegraph from "d3-flame-graph";
import { RotateCcw, Search } from "lucide-react";

export default function FlameGraphViewer({ flameTree, emptyMessage }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [hoveredFrame, setHoveredFrame] = useState(null);

  const hasSamples = flameTree && flameTree.value > 0;

  useEffect(() => {
    if (!containerRef.current || !hasSamples) {
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      return;
    }

    const width = containerRef.current.clientWidth || 900;
    const totalValue = flameTree.value || 1;

    const chart = flamegraph()
      .width(width)
      .cellHeight(22)
      .transitionDuration(250)
      .minFrameSize(1)
      .selfValue(false)
      .onHover((d) => {
        if (d?.data) {
          setHoveredFrame({
            name: d.data.name,
            value: d.data.value,
            pct: ((d.data.value / totalValue) * 100).toFixed(1),
            stackType: d.data.stackType || "frame",
          });
        }
      });

    if (typeof chart.setColorMapper === "function") {
      chart.setColorMapper((d, originalColor) => {
        const name = d?.data?.name || "";
        const st = d?.data?.stackType;
        if (name.startsWith("[async]") || st === "async") return "#087E8B";
        if (name.startsWith("[thread]") || st === "thread") return "#4C9FAD";
        return originalColor;
      });
    }

    containerRef.current.innerHTML = "";
    d3.select(containerRef.current).datum(flameTree).call(chart);
    chartRef.current = chart;

    return () => {
      chartRef.current = null;
    };
  }, [flameTree, hasSamples]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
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
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#E3E9ED] bg-[#F4F7F8] p-6 text-center">
        <p className="text-sm text-[#718096]">
          {emptyMessage || "No data available yet."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]" />
          <input
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Search function name..."
            aria-label="Search function name"
            className="w-full rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] py-1.5 pl-8 pr-3 text-xs text-[#172B3A] placeholder-[#718096] focus:border-[#087E8B] focus:bg-[#FFFFFF] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          {hoveredFrame && (
            <div className="rounded-[10px] border border-[#E3E9ED] bg-[#F4F7F8] px-3 py-1 text-xs text-[#172B3A]">
              <span className="font-mono font-semibold">{hoveredFrame.name}</span>
              <span className="mx-1.5 text-[#718096]">&middot;</span>
              <span>
                {hoveredFrame.value} samples ({hoveredFrame.pct}%)
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleResetZoom}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E3E9ED] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#172B3A] hover:bg-[#F4F7F8]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#087E8B]" />
            Reset Zoom
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        data-testid="flamegraph-canvas"
        className="w-full overflow-x-auto rounded-xl border border-[#E3E9ED] bg-[#FFFFFF] p-4"
      />
    </div>
  );
}
