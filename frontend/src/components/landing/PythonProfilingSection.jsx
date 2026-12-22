import React from "react";
import { AlertTriangle, Flame, Layers } from "lucide-react";

export default function PythonProfilingSection() {
  return (
    <section
      id="python-profiling"
      className="border-b border-slate-800/70 bg-[#080E1A] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Go Beyond the Surface of Your Python Applications.
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Understand how your Python application executes, where it spends its
            resources, and what may be affecting its responsiveness.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 1. Async-Aware Stack Inspection */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1526] p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">
                Async-Aware Stack Inspection
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Combines OS thread stacks with recursive asyncio coroutine
                await-chain walking so suspended tasks remain traceable.
              </p>
            </div>

            <pre className="mt-5 overflow-x-auto rounded-xl border border-slate-800 bg-[#060B14] p-3.5 font-mono text-[11px] leading-relaxed text-cyan-300">
              {`request_handler()
  └─ process_request()
      └─ fetch_data()
          └─ await database_query()
              └─ await connection.execute()`}
            </pre>
          </div>

          {/* 2. Flame Graph Analysis */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1526] p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
                <Flame className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">
                Flame Graph Analysis
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Collected samples are aggregated into folded stacks and rendered
                with interactive zoom and search to surface hotspots.
              </p>
            </div>

            <div className="mt-5 space-y-1.5 rounded-xl border border-slate-800 bg-[#060B14] p-3.5 font-mono text-[10px] font-semibold text-slate-950">
              <div className="flex gap-1">
                <div className="w-8/12 rounded bg-cyan-300 px-2 py-1">
                  [async] Task-1 (70%)
                </div>
                <div className="w-4/12 rounded bg-teal-300 px-2 py-1">
                  [thread] Main (30%)
                </div>
              </div>
              <div className="flex gap-1">
                <div className="w-5/12 rounded bg-sky-300 px-2 py-1">
                  process_request
                </div>
                <div className="w-3/12 rounded bg-emerald-300 px-2 py-1">
                  cache_get
                </div>
                <div className="w-4/12 rounded bg-indigo-300 px-2 py-1">
                  _run_once
                </div>
              </div>
              <div className="flex gap-1">
                <div className="w-5/12 rounded bg-rose-300 px-2 py-1">
                  database_query
                </div>
                <div className="w-3/12 rounded bg-transparent" />
                <div className="w-4/12 rounded bg-amber-300 px-2 py-1">
                  select.poll
                </div>
              </div>
            </div>
          </div>

          {/* 3. Blocking Operation Investigation */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1526] p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">
                Blocking Operation Investigation
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Identifies synchronous stalls inside async routes. Exact source
                location depends on available instrumentation and profiling data.
              </p>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-[#060B14] p-3.5 text-[11px]">
              <div>
                <dt className="text-slate-500">Function</dt>
                <dd className="font-mono text-white">hidden_blocking_route</dd>
              </div>
              <div>
                <dt className="text-slate-500">Blocking Call</dt>
                <dd className="font-mono text-amber-300">time.sleep</dd>
              </div>
              <div>
                <dt className="text-slate-500">Source Location</dt>
                <dd className="font-mono text-slate-300">app.py:20</dd>
              </div>
              <div>
                <dt className="text-slate-500">Event-Loop Delay</dt>
                <dd className="font-mono text-rose-300">~50 ms (Detected)</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
