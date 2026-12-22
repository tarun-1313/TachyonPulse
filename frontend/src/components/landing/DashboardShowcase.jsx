import React from "react";
import { AlertTriangle, CheckCircle2, Cpu, Flame, Globe } from "lucide-react";

export default function DashboardShowcase() {
  return (
    <section
      id="showcase"
      className="border-b border-slate-800/70 bg-[#080E1A] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Everything You Need to Understand Performance
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            From external HTTP availability checks to internal Python runtime
            telemetry, every signal is unified in one workspace.
          </p>
        </div>

        {/* Browser Window Frame */}
        <div className="mt-12 overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1526] shadow-2xl shadow-black/60 transition-transform duration-300 hover:-translate-y-0.5">
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#0A1120] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" />
              <span className="h-3 w-3 rounded-full bg-amber-400/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
            </div>
            <div className="rounded-md border border-slate-800 bg-[#060B14] px-4 py-1 font-mono text-[11px] text-slate-400">
              app.tachyonpulse.local/dashboard
            </div>
            <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
              Illustrative Demo View
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12">
            {/* Left Column: Website Availability + Response Trends */}
            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3">
                  <p className="text-[11px] text-slate-400">Availability</p>
                  <p className="mt-1 text-lg font-semibold text-emerald-400">
                    99.94%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3">
                  <p className="text-[11px] text-slate-400">Avg Response</p>
                  <p className="mt-1 text-lg font-semibold text-white">92 ms</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3">
                  <p className="text-[11px] text-slate-400">CPU Usage</p>
                  <p className="mt-1 text-lg font-semibold text-cyan-400">
                    24.5%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3">
                  <p className="text-[11px] text-slate-400">Memory RSS</p>
                  <p className="mt-1 text-lg font-semibold text-teal-300">
                    68.4 MB
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Globe className="h-4 w-4 text-cyan-400" />
                    Website Monitoring Targets
                  </div>
                  <span className="text-[11px] text-slate-400">
                    SSRF-protected checks
                  </span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#0D1526] px-3 py-2">
                    <span className="font-medium text-slate-200">
                      https://api.example.com
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 200 OK &middot;
                      74 ms
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#0D1526] px-3 py-2">
                    <span className="font-medium text-slate-200">
                      http://127.0.0.1:8001/health
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-cyan-400">
                      <Cpu className="h-3.5 w-3.5" /> Local Agent &middot; 4 ms
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Active Profiling & Blocking Alert */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Flame className="h-4 w-4 text-cyan-400" />
                    Active Profiling Session
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                    async_aware
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  PID 7256 &middot; 1,130 samples &middot; 4 OS threads &middot;
                  14 async tasks
                </p>
                <div className="mt-3 space-y-1 font-mono text-[10px]">
                  <div className="rounded bg-cyan-500/80 px-2 py-1 text-slate-950 font-semibold">
                    [async] Task-10; _async_worker; sleep
                  </div>
                  <div className="rounded bg-teal-400/80 px-2 py-1 text-slate-950 font-semibold">
                    [thread] MainThread; serve; _run_once
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  Blocking Operation Alert
                </div>
                <p className="mt-1 text-xs text-slate-200">
                  Detected <code className="font-mono">time.sleep</code> in{" "}
                  <code className="font-mono">hidden_blocking_route</code>{" "}
                  (~50ms event-loop stall).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
