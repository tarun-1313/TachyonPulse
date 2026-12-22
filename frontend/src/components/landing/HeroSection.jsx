import React from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, Cpu, Globe } from "lucide-react";

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-slate-800/70 bg-[#060B14] py-16 sm:py-24">
      {/* Subtle atmospheric glow */}
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Copy & CTAs */}
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-cyan-300">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            APPLICATION OBSERVABILITY PLATFORM
          </div>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:leading-[1.12]">
            Your Applications. Every Signal.{" "}
            <span className="bg-gradient-to-r from-cyan-400 to-teal-300 bg-clip-text text-transparent">
              One Clear Picture.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Monitor website health, understand Python application behaviour, and
            uncover performance bottlenecks with powerful observability and
            profiling capabilities.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:from-cyan-400 hover:to-teal-400"
            >
              Explore Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-6 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
            >
              Discover Features
            </a>
          </div>

          <p className="mt-6 text-xs font-medium text-slate-400">
            Built for developers who want to understand what is happening inside
            their applications.
          </p>
        </div>

        {/* Right: Product Interface Preview */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1526] p-4 shadow-2xl shadow-black/50">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-2 font-mono text-[11px] text-slate-400">
                  tachyonpulse / overview
                </span>
              </div>
              <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                Demo Preview
              </span>
            </div>

            {/* Mini Summary Strip */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Websites</span>
                  <Globe className="h-3.5 w-3.5 text-cyan-400" />
                </div>
                <p className="mt-1 text-base font-semibold text-white">
                  12 / 12
                </p>
                <p className="text-[10px] text-emerald-400">All Online</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Avg Latency</span>
                  <Activity className="h-3.5 w-3.5 text-teal-400" />
                </div>
                <p className="mt-1 text-base font-semibold text-white">84 ms</p>
                <p className="text-[10px] text-slate-400">Sample HTTP</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>CPU / Mem</span>
                  <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                </div>
                <p className="mt-1 text-base font-semibold text-white">
                  18% &middot; 64MB
                </p>
                <p className="text-[10px] text-cyan-300">Agent Active</p>
              </div>
            </div>

            {/* Mini Response-Time SVG Trend */}
            <div className="mt-3 rounded-xl border border-slate-800 bg-[#080E1A] p-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-300">
                  Response-Time Trend
                </span>
                <span className="font-mono text-cyan-400">p95: 112 ms</span>
              </div>
              <svg viewBox="0 0 320 60" className="h-14 w-full">
                <defs>
                  <linearGradient id="heroLineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 44 Q40 36 80 38 T160 28 T240 34 T320 18 L320 60 L0 60 Z"
                  fill="url(#heroLineGrad)"
                />
                <path
                  d="M0 44 Q40 36 80 38 T160 28 T240 34 T320 18"
                  fill="none"
                  stroke="#06B6D4"
                  strokeWidth="2"
                />
              </svg>
            </div>

            {/* Mini Flame Graph Bars */}
            <div className="mt-3 rounded-xl border border-slate-800 bg-[#080E1A] p-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-300">
                  Async Flame Graph Preview
                </span>
                <span className="text-slate-400">1,130 samples (demo)</span>
              </div>
              <div className="space-y-1 font-mono text-[10px]">
                <div className="flex gap-1">
                  <div className="w-7/12 rounded bg-cyan-500/80 px-2 py-0.5 text-slate-950 font-semibold">
                    request_handler
                  </div>
                  <div className="w-5/12 rounded bg-teal-500/70 px-2 py-0.5 text-slate-950 font-semibold">
                    background_loop
                  </div>
                </div>
                <div className="flex gap-1">
                  <div className="w-4/12 rounded bg-sky-400/80 px-2 py-0.5 text-slate-950 font-semibold">
                    database_query
                  </div>
                  <div className="w-3/12 rounded bg-amber-400/85 px-2 py-0.5 text-slate-950 font-semibold">
                    time.sleep (50ms)
                  </div>
                  <div className="w-5/12 rounded bg-indigo-400/70 px-2 py-0.5 text-slate-950 font-semibold">
                    _poll
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
