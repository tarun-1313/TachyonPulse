import React from "react";

export function Cpu2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#080E1A] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">CPU Utilization (Demo)</span>
        <span className="font-mono text-cyan-400">Peak: 64%</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <defs>
          <linearGradient id="cpu2dGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path
          d="M0 72 L40 65 L80 56 L120 62 L160 40 L200 18 L240 44 L280 60 L280 90 L0 90 Z"
          fill="url(#cpu2dGrad)"
        />
        <path
          d="M0 72 L40 65 L80 56 L120 62 L160 40 L200 18 L240 44 L280 60"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="2.5"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-slate-400">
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
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#080E1A] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">Memory Usage (Demo)</span>
        <span className="font-mono text-teal-300">RSS 64 MB · Heap 44 MB</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <path
          d="M0 50 L46 46 L92 38 L138 30 L184 18 L230 42 L280 40 L280 90 L0 90 Z"
          fill="#14B8A6"
          fillOpacity="0.25"
        />
        <path
          d="M0 64 L46 60 L92 52 L138 46 L184 34 L230 58 L280 56 L280 90 L0 90 Z"
          fill="#38BDF8"
          fillOpacity="0.3"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-slate-400">
        <span>RSS (Teal)</span>
        <span>Heap (Sky)</span>
        <span>Cleanup @ 10:25</span>
      </div>
    </div>
  );
}

export function ResponseTime2DFallback() {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#080E1A] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">Response Time (Demo)</span>
        <span className="font-mono text-cyan-400">64–134 ms</span>
      </div>
      <svg viewBox="0 0 280 90" className="my-2 h-32 w-full">
        <path
          d="M0 54 L46 46 L92 58 L138 18 L184 42 L230 50 L280 60"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex justify-between font-mono text-[10px] text-slate-400">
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
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#080E1A] p-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">Overhead Comparison (Demo)</span>
        <span className="font-mono text-emerald-400">&lt; 2% Overhead</span>
      </div>
      <div className="my-2 space-y-2 text-[11px]">
        {rows.map((item) => (
          <div
            key={item.metric}
            className="flex items-center justify-between rounded-lg bg-[#0D1526] px-3 py-1.5"
          >
            <span className="font-medium text-slate-300">{item.metric}</span>
            <span className="font-mono text-cyan-300">{item.unit}</span>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-400">
        Illustrative benchmark: Baseline vs TachyonPulse attached
      </p>
    </div>
  );
}

export function FlameGraph2DFallback() {
  const levels = [
    [
      { id: "db", name: "await database_query", pct: 27.4, color: "#22D3EE" },
      { id: "sleep", name: "time.sleep (50ms stall)", pct: 16.5, color: "#F59E0B" },
    ],
    [
      { id: "proc", name: "process_request", pct: 44.0, color: "#38BDF8" },
      { id: "cache", name: "cache_lookup", pct: 26.0, color: "#10B981" },
      { id: "poll", name: "selectors.select", pct: 30.0, color: "#818CF8" },
    ],
    [
      { id: "task1", name: "[async] Task-1: handle_request", pct: 70.0, color: "#06B6D4" },
      { id: "main", name: "[thread] MainThread: _run_once", pct: 30.0, color: "#14B8A6" },
    ],
    [{ id: "root", name: "root (all 1,130 demo samples)", pct: 100.0, color: "#64748B" }],
  ];
  return (
    <div className="space-y-1.5 rounded-xl border border-slate-800 bg-[#060B14] p-3.5 font-mono text-[10px]">
      {levels.map((row, idx) => (
        <div key={idx} className="flex h-7 w-full gap-1">
          {row.map((b) => (
            <div
              key={b.id}
              style={{ width: `${b.pct}%`, backgroundColor: b.color }}
              className="truncate rounded px-2 py-1 font-semibold text-slate-950"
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
