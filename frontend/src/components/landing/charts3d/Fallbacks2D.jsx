import React from "react";

export function Cpu2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-white/[0.07] bg-[#0B1221] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#E5ECF5]">CPU Utilization (Demo)</span>
        <span className="font-mono text-[#648CFF]">Peak: 64%</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <defs>
          <linearGradient id="cpu2dGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#648CFF" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#648CFF" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path
          d="M0 72 L40 65 L80 56 L120 62 L160 40 L200 18 L240 44 L280 60 L280 90 L0 90 Z"
          fill="url(#cpu2dGrad)"
        />
        <path
          d="M0 72 L40 65 L80 56 L120 62 L160 40 L200 18 L240 44 L280 60"
          fill="none"
          stroke="#648CFF"
          strokeWidth="2.5"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-[#8E9FB8]">
        <span>10:00</span>
        <span>10:15</span>
        <span>10:25 (Spike)</span>
        <span>10:35</span>
      </div>
    </div>
  );
}

export function Memory2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-white/[0.07] bg-[#0B1221] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#E5ECF5]">Memory Usage (Demo)</span>
        <span className="font-mono text-[#A78BFA]">RSS 64 MB · Heap 44 MB</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <path
          d="M0 50 L46 46 L92 38 L138 30 L184 18 L230 42 L280 40 L280 90 L0 90 Z"
          fill="#A78BFA"
          fillOpacity="0.25"
        />
        <path
          d="M0 64 L46 60 L92 52 L138 46 L184 34 L230 58 L280 56 L280 90 L0 90 Z"
          fill="#648CFF"
          fillOpacity="0.28"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-[#8E9FB8]">
        <span>RSS (Violet)</span>
        <span>Heap (Blue)</span>
        <span>Cleanup @ 10:25</span>
      </div>
    </div>
  );
}

export function ResponseTime2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-white/[0.07] bg-[#0B1221] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#E5ECF5]">Response Time (Demo)</span>
        <span className="font-mono text-[#648CFF]">64–134 ms</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <path
          d="M0 54 L46 46 L92 58 L138 18 L184 42 L230 50 L280 60"
          fill="none"
          stroke="#648CFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-[#8E9FB8]">
        <span>12:58</span>
        <span>13:04 (134ms)</span>
        <span>13:10</span>
      </div>
    </div>
  );
}

export function Benchmark2DFallback() {
  const rows = [
    { metric: "RPS (x100)", unit: "1,840 vs 1,810 RPS (-1.6%)" },
    { metric: "Avg ms", unit: "5.4 ms vs 5.5 ms" },
    { metric: "p95 ms", unit: "9.8 ms vs 10.0 ms" },
    { metric: "p99 ms", unit: "14.2 ms vs 14.5 ms" },
  ];
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-white/[0.07] bg-[#0B1221] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#E5ECF5]">Overhead Comparison (Demo)</span>
        <span className="font-mono text-[#45D6C5]">&lt; 2% Overhead</span>
      </div>
      <div className="my-2 space-y-2 text-[11px]">
        {rows.map((item) => (
          <div
            key={item.metric}
            className="flex items-center justify-between rounded-lg bg-[#111C2D] px-3 py-1.5"
          >
            <span className="font-medium text-[#C5D1E3]">{item.metric}</span>
            <span className="font-mono text-[#45D6C5]">{item.unit}</span>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-[#8E9FB8]">
        Illustrative benchmark: Baseline vs TachyonPulse attached
      </p>
    </div>
  );
}

export function FlameGraph2DFallback() {
  const levels = [
    [
      { id: "db", name: "await database_query", pct: 27.4, color: "#93B1FF" },
      { id: "sleep", name: "time.sleep (50ms stall)", pct: 16.5, color: "#F5B85B" },
    ],
    [
      { id: "proc", name: "process_request", pct: 44.0, color: "#7FA0FF" },
      { id: "cache", name: "cache_lookup", pct: 26.0, color: "#A78BFA" },
      { id: "poll", name: "selectors.select", pct: 30.0, color: "#66E0D1" },
    ],
    [
      { id: "task1", name: "[async] Task-1: handle_request", pct: 70.0, color: "#648CFF" },
      { id: "main", name: "[thread] MainThread: _run_once", pct: 30.0, color: "#45D6C5" },
    ],
    [{ id: "root", name: "root (all 1,130 demo samples)", pct: 100.0, color: "#64748B" }],
  ];
  return (
    <div className="space-y-1.5 rounded-xl border border-white/[0.07] bg-[#0B1221] p-3.5 font-mono text-[10px]">
      {levels.map((row, idx) => (
        <div key={idx} className="flex h-7 w-full gap-1">
          {row.map((b) => (
            <div
              key={b.id}
              style={{ width: `${b.pct}%`, backgroundColor: b.color }}
              className="truncate rounded px-2 py-1 font-semibold text-[#080D18]"
              title={`${b.name} (${b.pct}%)`}
            >
              {b.name}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
