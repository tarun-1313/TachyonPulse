import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { AlertTriangle, CheckCircle2, Cpu, Flame, Globe } from "lucide-react";
import { MOTION_EASE, Reveal } from "./MotionPrimitives";

export default function DashboardShowcase() {
  const frameRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "center center"],
  });

  const frameScale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);
  const frameRotateX = useTransform(scrollYProgress, [0, 1], [6, 0]);
  const frameOpacity = useTransform(scrollYProgress, [0, 0.35], [0.7, 1]);

  return (
    <section
      id="showcase"
      className="relative border-b border-slate-800/70 bg-gradient-to-b from-[#080E1A] via-[#070C17] to-[#080E1A] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            Unified Workspace
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Everything You Need to Understand Performance
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            From external HTTP availability checks to internal Python runtime
            telemetry, every signal is unified in one workspace.
          </p>
        </Reveal>

        {/* Browser Window Frame with scroll-linked depth */}
        <motion.div
          ref={frameRef}
          style={{
            scale: frameScale,
            rotateX: frameRotateX,
            opacity: frameOpacity,
            transformPerspective: 1200,
          }}
          className="mt-12 overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1526] shadow-2xl shadow-black/70"
        >
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#0A1120] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" />
              <span className="h-3 w-3 rounded-full bg-amber-400/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
            </div>
            <div className="rounded-md border border-slate-800 bg-[#060B14] px-4 py-1 font-mono text-[11px] text-slate-400">
              app.tachyonpulse.local/dashboard
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-medium text-cyan-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
              Illustrative Demo View
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12">
            {/* Left Column: Website Availability + Response & Telemetry Trends */}
            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Availability", val: "99.94%", color: "text-emerald-400" },
                  { label: "Avg Response", val: "92 ms", color: "text-white" },
                  { label: "CPU Usage", val: "24.5%", color: "text-cyan-400" },
                  { label: "Memory RSS", val: "68.4 MB", color: "text-teal-300" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-800 bg-[#080E1A] p-3 transition-colors hover:border-cyan-500/30"
                  >
                    <p className="text-[11px] text-slate-400">{stat.label}</p>
                    <p className={`mt-1 text-lg font-semibold ${stat.color}`}>
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>

              {/* Animated Response & CPU Sparklines */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3.5">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-300">
                      HTTP Response Time (Demo)
                    </span>
                    <span className="font-mono text-cyan-400">92 ms avg</span>
                  </div>
                  <svg viewBox="0 0 220 48" className="h-12 w-full overflow-visible">
                    <motion.path
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.1, ease: MOTION_EASE }}
                      d="M0 36 L30 28 L60 32 L90 18 L120 26 L150 14 L180 22 L220 12"
                      fill="none"
                      stroke="#06B6D4"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-3.5">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-300">
                      CPU &amp; Memory Trend (Demo)
                    </span>
                    <span className="font-mono text-teal-300">24.5% / 68MB</span>
                  </div>
                  <svg viewBox="0 0 220 48" className="h-12 w-full overflow-visible">
                    <motion.path
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.1, delay: 0.15, ease: MOTION_EASE }}
                      d="M0 34 L35 30 L70 22 L105 25 L140 16 L175 19 L220 15"
                      fill="none"
                      stroke="#14B8A6"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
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
                  <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#0D1526] px-3 py-2 transition-colors hover:border-emerald-500/30">
                    <span className="font-medium text-slate-200">
                      https://api.example.com
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 200 OK &middot;
                      74 ms
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#0D1526] px-3 py-2 transition-colors hover:border-cyan-500/30">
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
                <div className="mt-3 space-y-1.5 font-mono text-[10px]">
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: 0.2 }}
                    className="rounded bg-cyan-400/90 px-2 py-1 font-semibold text-slate-950"
                  >
                    [async] Task-10; _async_worker; sleep
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: 0.32 }}
                    className="rounded bg-teal-400/85 px-2 py-1 font-semibold text-slate-950"
                  >
                    [thread] MainThread; serve; _run_once
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: 0.44 }}
                    className="w-4/5 rounded bg-amber-300/90 px-2 py-1 font-semibold text-slate-950"
                  >
                    [blocking] hidden_blocking_route (50ms)
                  </motion.div>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    Blocking Operation Alert
                  </div>
                  <span className="h-2 w-2 animate-ping rounded-full bg-amber-400" />
                </div>
                <p className="mt-1.5 text-xs text-slate-200">
                  Detected <code className="font-mono">time.sleep</code> in{" "}
                  <code className="font-mono">hidden_blocking_route</code>{" "}
                  (~50ms event-loop stall).
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
