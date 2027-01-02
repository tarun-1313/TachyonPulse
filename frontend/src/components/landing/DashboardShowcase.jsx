import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
} from "recharts";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Cpu,
  Flame,
  GitCompare,
  GitFork,
  Globe,
  Network,
  ShieldAlert,
} from "lucide-react";
import { MOTION_EASE } from "./MotionPrimitives";
import { RadarRingsBackground } from "./CyberBackground";

export const JOURNEY_STAGES = [
  {
    index: 0,
    num: "00",
    id: "overview",
    label: "COMMAND CENTER OVERVIEW",
    title: "Command Center Overview",
    route: "/dashboard",
    capability: "Unified Full-Stack Observability",
    highlight: "8 Live Telemetry Modules · Illustrative Demo",
    summary:
      "Start with the complete TachyonPulse command center — website availability, Python CPU & memory, Flame Graphs, traces, service maps, and alerts in one view.",
    progressTarget: 0.02,
  },
  {
    index: 1,
    num: "01",
    id: "profiler",
    label: "PYTHON PROFILER",
    title: "Python Profiler",
    route: "/profiler",
    capability: "Process CPU, RSS Memory & Event-Loop Lag",
    highlight: "PID 28360 · 24.5% CPU · 68.4 MB RSS · 1.8 ms lag",
    summary:
      "Zooms into process-level CPU utilization, RSS memory, OS thread counts, and asyncio event-loop delay collected without restarting your Python app.",
    progressTarget: 0.17,
  },
  {
    index: 2,
    num: "02",
    id: "flame",
    label: "FLAME GRAPHS",
    title: "Flame Graphs",
    route: "/flame-graphs",
    capability: "Async-Aware Stack Reconstruction",
    highlight: "100 Samples · Depth 4 · Coroutine Await Chains",
    summary:
      "Zooms into folded call stacks combining OS threads and suspended asyncio tasks so expensive functions and blocking frames stand out immediately.",
    progressTarget: 0.3,
  },
  {
    index: 3,
    num: "03",
    id: "tracing",
    label: "DISTRIBUTED REQUEST TRACING",
    title: "Distributed Request Tracing",
    route: "/tracing",
    capability: "Parent-Child Waterfall & SQL Spans",
    highlight: "GET /api/orders · 145.5 ms · 3 Spans",
    summary:
      "Zooms into end-to-end request waterfalls across FastAPI endpoints, PostgreSQL queries, and external HTTP calls with sanitized attributes.",
    progressTarget: 0.43,
  },
  {
    index: 4,
    num: "04",
    id: "differential",
    label: "DIFFERENTIAL ANALYSIS",
    title: "Differential Analysis",
    route: "/differential",
    capability: "Commit A vs Commit B Regression Diff",
    highlight: "serialize_orders() +24.0% REGRESSED",
    summary:
      "Zooms into normalized CPU share comparisons between Commit A and Commit B to pinpoint regressed, improved, new, and removed functions.",
    progressTarget: 0.56,
  },
  {
    index: 5,
    num: "05",
    id: "service-map",
    label: "APPLICATION SERVICE MAP",
    title: "Application Service Map",
    route: "/service-map",
    capability: "Observed Dependency Topology",
    highlight: "orders-api → postgres-orders & payments-gateway",
    summary:
      "Zooms into live service-to-service, database, and external API relationships derived directly from observed distributed traces.",
    progressTarget: 0.69,
  },
  {
    index: 6,
    num: "06",
    id: "alerts",
    label: "INTELLIGENT ALERTS",
    title: "Intelligent Alerts",
    route: "/incidents",
    capability: "Deduplicated Blocking & Latency Incidents",
    highlight: "time.sleep() ~55 ms Stall · async_tasks.py:45",
    summary:
      "Zooms into event-loop blocking findings and high-latency breaches grouped into deduplicated incidents with linked source evidence.",
    progressTarget: 0.82,
  },
];

export function stageFromProgress(p) {
  if (p < 0.11 || p >= 0.9) return 0;
  if (p < 0.24) return 1;
  if (p < 0.37) return 2;
  if (p < 0.5) return 3;
  if (p < 0.63) return 4;
  if (p < 0.76) return 5;
  return 6;
}

const PROFILER_SERIES = [
  { t: "10:00", cpu: 18, mem: 62 },
  { t: "10:02", cpu: 24, mem: 64 },
  { t: "10:04", cpu: 68, mem: 67 },
  { t: "10:06", cpu: 41, mem: 68 },
  { t: "10:08", cpu: 23, mem: 66 },
];

const DIFF_SERIES = [
  { fn: "serialize", a: 14, b: 38 },
  { fn: "db_fetch", a: 32, b: 28 },
  { fn: "auth_jwt", a: 19, b: 12 },
];

export default function DashboardShowcase() {
  const tourRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const { scrollYProgress } = useScroll({
    target: tourRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (!isDesktop || prefersReducedMotion) return;
    const next = stageFromProgress(latest);
    setActiveStageIndex((prev) => (prev === next ? prev : next));
  });

  // Smooth camera keyframes driven directly by scrollYProgress (0 -> 1)
  const cameraScale = useTransform(
    scrollYProgress,
    [0, 0.1, 0.17, 0.24, 0.3, 0.37, 0.43, 0.5, 0.56, 0.63, 0.69, 0.76, 0.82, 0.9, 1],
    [1, 1, 1.46, 1.46, 1.46, 1.46, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1, 1]
  );

  const cameraX = useTransform(
    scrollYProgress,
    [0, 0.1, 0.17, 0.24, 0.3, 0.37, 0.43, 0.5, 0.56, 0.63, 0.69, 0.76, 0.82, 0.9, 1],
    ["0%", "0%", "0%", "0%", "-25%", "-25%", "27%", "27%", "9%", "9%", "-9%", "-9%", "-27%", "0%", "0%"]
  );

  const cameraY = useTransform(
    scrollYProgress,
    [0, 0.1, 0.17, 0.24, 0.3, 0.37, 0.43, 0.5, 0.56, 0.63, 0.69, 0.76, 0.82, 0.9, 1],
    ["0%", "0%", "17%", "17%", "17%", "17%", "-18%", "-18%", "-18%", "-18%", "-18%", "-18%", "-18%", "0%", "0%"]
  );

  const scrollToStage = (stageIndex) => {
    const stage = JOURNEY_STAGES[stageIndex] || JOURNEY_STAGES[0];
    if (!isDesktop || prefersReducedMotion || !tourRef.current) {
      setActiveStageIndex(stage.index);
      return;
    }
    const rect = tourRef.current.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(tourRef.current.offsetHeight - window.innerHeight, 0);
    const targetY = docTop + scrollable * stage.progressTarget;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const activeStage = JOURNEY_STAGES[activeStageIndex] || JOURNEY_STAGES[0];
  const progressPercent = (activeStage.index / 6) * 100;

  const panelClass = (stageIdx, accentBorder = "border-[#45D6C5]/70") => {
    const isFocused = activeStageIndex === stageIdx;
    const isDimmed = activeStageIndex !== 0 && !isFocused;
    return `rounded-xl border p-4 text-left transition-all duration-300 ${
      isFocused
        ? `z-20 bg-[#18263A] ${accentBorder} shadow-2xl shadow-[#45D6C5]/15 ring-1 ring-[#45D6C5]/40`
        : isDimmed
        ? "border-white/[0.05] bg-[#0B1221]/70 opacity-30 blur-[0.6px]"
        : "border-white/[0.08] bg-[#0B1221] hover:border-white/[0.2]"
    }`;
  };

  return (
    <section
      id="showcase"
      ref={tourRef}
      className={`relative border-b border-white/[0.06] bg-gradient-to-b from-[#080D18] via-[#0C1424] to-[#080D18] ${
        isDesktop && !prefersReducedMotion ? "lg:h-[420vh]" : "py-16"
      }`}
    >
      <div
        className={`${
          isDesktop && !prefersReducedMotion
            ? "sticky top-16 flex min-h-[calc(100vh-4rem)] flex-col justify-center py-6"
            : ""
        } relative overflow-hidden`}
      >
        <RadarRingsBackground />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Compact Header */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full border border-[#648CFF]/25 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
                Scroll-Driven Cinematic Tour
              </span>
              <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-[#E5ECF5] sm:text-3xl">
                One Platform. Complete Performance Visibility.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeStageIndex !== 0 && (
                <button
                  type="button"
                  onClick={() => scrollToStage(0)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#45D6C5]/40 bg-[#45D6C5]/10 px-3 py-1.5 text-xs font-semibold text-[#45D6C5] transition hover:bg-[#45D6C5]/20"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Overview
                </button>
              )}
              <Link
                to={activeStage.route}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#45D6C5] px-3.5 py-1.5 text-xs font-semibold text-[#080D18] transition hover:bg-[#5DE0D1]"
              >
                Open {activeStage.title}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Sticky Command Center Frame + Side Explanation */}
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left/Main: Camera Viewport */}
            <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111C2D] shadow-2xl shadow-black/75 lg:col-span-9">
              <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#18263A] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F5B85B]/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  <span className="ml-2 font-mono text-[11px] text-[#94A3B8]">
                    app.tachyonpulse.local/command-center
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#648CFF]/25 bg-[#648CFF]/10 px-2 py-0.5 text-[10px] font-medium text-[#648CFF]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#45D6C5]" />
                  Illustrative Demo
                </span>
              </div>

              {/* Camera Pan & Zoom Canvas */}
              <div className="overflow-hidden p-4 sm:p-5">
                <motion.div
                  style={
                    isDesktop && !prefersReducedMotion
                      ? {
                          scale: cameraScale,
                          x: cameraX,
                          y: cameraY,
                          transformOrigin: "50% 50%",
                          transformPerspective: 1200,
                        }
                      : undefined
                  }
                  className="space-y-4 will-change-transform"
                >
                  {/* Row 1: Website Monitoring + 01 Python Profiler + 02 Flame Graphs */}
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                    <div
                      className={`rounded-xl border p-4 transition-all duration-300 ${
                        activeStageIndex !== 0
                          ? "border-white/[0.05] bg-[#0B1221]/70 opacity-30 blur-[0.6px]"
                          : "border-white/[0.08] bg-[#0B1221]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#E5ECF5]">
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="h-4 w-4 text-[#45D6C5]" />
                          Website Monitoring
                        </span>
                        <span className="text-[#45D6C5]">99.94%</span>
                      </div>
                      <div className="mt-3 space-y-1.5 text-[11px]">
                        <div className="flex justify-between rounded bg-[#111C2D] px-2.5 py-1.5">
                          <span className="text-[#E5ECF5]">api.example.com</span>
                          <span className="text-[#45D6C5]">200 · 74 ms</span>
                        </div>
                        <div className="flex justify-between rounded bg-[#111C2D] px-2.5 py-1.5">
                          <span className="text-[#E5ECF5]">localhost:8001</span>
                          <span className="text-[#45D6C5]">Agent · 4 ms</span>
                        </div>
                      </div>
                    </div>

                    {/* 01 Python Profiler */}
                    <button
                      type="button"
                      onClick={() => scrollToStage(1)}
                      className={panelClass(1, "border-[#45D6C5]/75")}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#E5ECF5]">
                        <span className="inline-flex items-center gap-1.5">
                          <Cpu className="h-4 w-4 text-[#45D6C5]" />
                          01 · Python Profiler
                        </span>
                        <span className="font-mono text-[10px] text-[#45D6C5]">1.8 ms lag</span>
                      </div>
                      <div className="mt-2 h-16">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={PROFILER_SERIES}>
                            <Area type="monotone" dataKey="cpu" stroke="#45D6C5" fill="rgba(69,214,197,0.22)" strokeWidth={1.8} />
                            <Area type="monotone" dataKey="mem" stroke="#A78BFA" fill="rgba(167,139,250,0.14)" strokeWidth={1.5} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-[#94A3B8]">
                        PID 28360 · 6 Threads · 68.4 MB RSS
                      </p>
                    </button>

                    {/* 02 Flame Graphs */}
                    <button
                      type="button"
                      onClick={() => scrollToStage(2)}
                      className={panelClass(2, "border-[#A78BFA]/75")}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#E5ECF5]">
                        <span className="inline-flex items-center gap-1.5">
                          <Flame className="h-4 w-4 text-[#A78BFA]" />
                          02 · Flame Graphs
                        </span>
                        <span className="font-mono text-[10px] text-[#A78BFA]">100 samples</span>
                      </div>
                      <div className="mt-3 space-y-1 font-mono text-[9.5px]">
                        <div className="rounded bg-[#648CFF] px-2 py-0.5 font-semibold text-[#080D18]">uvicorn.run (100%)</div>
                        <div className="flex gap-1">
                          <div className="w-7/12 rounded bg-[#45D6C5] px-1.5 py-0.5 font-semibold text-[#080D18]">GET /orders</div>
                          <div className="w-5/12 rounded bg-[#A78BFA] px-1.5 py-0.5 font-semibold text-[#080D18]">Task-10</div>
                        </div>
                        <div className="flex gap-1">
                          <div className="w-4/12 rounded bg-[#F16D83] px-1.5 py-0.5 font-semibold text-[#080D18]">serialize</div>
                          <div className="w-8/12 rounded bg-[#F5B85B] px-1.5 py-0.5 font-semibold text-[#080D18]">time.sleep:51</div>
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Row 2: 03 Tracing, 04 Differential, 05 Service Map, 06 Alerts */}
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => scrollToStage(3)}
                      className={panelClass(3, "border-[#648CFF]/75")}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#E5ECF5]">
                        <span className="inline-flex items-center gap-1.5">
                          <GitFork className="h-4 w-4 text-[#648CFF]" />
                          03 · Tracing
                        </span>
                        <span className="font-mono text-[10px] text-[#648CFF]">145.5 ms</span>
                      </div>
                      <div className="mt-3 space-y-1.5">
                        <div className="h-2 w-full rounded bg-[#45D6C5]" />
                        <div className="ml-3 h-2 w-8/12 rounded bg-[#F5B85B]" />
                        <div className="ml-10 h-2 w-4/12 rounded bg-[#648CFF]" />
                      </div>
                      <p className="mt-2 font-mono text-[10px] text-[#94A3B8]">
                        SELECT orders (88.2 ms)
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => scrollToStage(4)}
                      className={panelClass(4, "border-[#F16D83]/75")}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#E5ECF5]">
                        <span className="inline-flex items-center gap-1.5">
                          <GitCompare className="h-4 w-4 text-[#F16D83]" />
                          04 · Differential
                        </span>
                        <span className="font-mono text-[10px] text-[#F16D83]">+24%</span>
                      </div>
                      <div className="mt-2 h-12">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={DIFF_SERIES}>
                            <Bar dataKey="a" fill="#648CFF" radius={[2, 2, 0, 0]} />
                            <Bar dataKey="b" fill="#F16D83" radius={[2, 2, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-[#F16D83]">
                        Commit A vs Commit B
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => scrollToStage(5)}
                      className={panelClass(5, "border-[#45D6C5]/75")}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#E5ECF5]">
                        <span className="inline-flex items-center gap-1.5">
                          <Network className="h-4 w-4 text-[#45D6C5]" />
                          05 · Service Map
                        </span>
                        <span className="font-mono text-[10px] text-[#45D6C5]">3 nodes</span>
                      </div>
                      <div className="mt-3 space-y-1 font-mono text-[10px]">
                        <div className="text-[#45D6C5]">orders-api → postgres</div>
                        <div className="text-[#648CFF]">orders-api → payments</div>
                      </div>
                      <p className="mt-2 text-[10px] text-[#94A3B8]">Trace-derived topology</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => scrollToStage(6)}
                      className={panelClass(6, "border-[#F5B85B]/75")}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#F5B85B]">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldAlert className="h-4 w-4" />
                          06 · Alerts
                        </span>
                        <AlertTriangle className="h-3.5 w-3.5" />
                      </div>
                      <p className="mt-3 font-mono text-[10px] text-[#E5ECF5]">
                        55 ms time.sleep() stall
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-[#94A3B8]">
                        async_tasks.py:45 · Open
                      </p>
                    </button>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Right: Synchronized Feature Explanation Panel */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.09] bg-[#111C2D] p-5 lg:col-span-3">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStage.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: MOTION_EASE }}
                >
                  <span className="font-mono text-xs font-semibold text-[#45D6C5]">
                    {activeStage.num} / 06 &mdash; {activeStage.label}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-[#E5ECF5]">
                    {activeStage.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
                    {activeStage.summary}
                  </p>

                  <div className="mt-4 rounded-xl border border-[#648CFF]/25 bg-[#080D18] p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#648CFF]">
                      Capability
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#E5ECF5]">
                      {activeStage.capability}
                    </p>
                  </div>

                  <div className="mt-3 rounded-xl border border-[#45D6C5]/25 bg-[#080D18] p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#45D6C5]">
                      Observed Signal (Demo)
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#E5ECF5]">
                      {activeStage.highlight}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                <button
                  type="button"
                  onClick={() => scrollToStage(Math.max(0, activeStageIndex - 1))}
                  disabled={activeStageIndex === 0}
                  className="rounded-lg border border-white/[0.1] px-2.5 py-1.5 text-xs text-[#E5ECF5] disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() =>
                    scrollToStage(activeStageIndex < 6 ? activeStageIndex + 1 : 0)
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#18263A] px-3 py-1.5 text-xs font-semibold text-[#45D6C5] hover:bg-[#45D6C5]/15"
                >
                  {activeStageIndex < 6 ? "Next Stage" : "Back to Overview"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Synchronized Feature Journey Progress Indicator */}
          <div
            aria-label="Feature journey progress"
            className="mt-4 rounded-xl border border-white/[0.08] bg-[#0B1221] px-4 py-3"
          >
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 font-mono text-xs">
                <span className="rounded-md border border-[#45D6C5]/35 bg-[#45D6C5]/10 px-2 py-0.5 font-semibold text-[#45D6C5]">
                  {activeStage.num} / 06
                </span>
                <span className="font-semibold uppercase tracking-wider text-[#E5ECF5]">
                  {activeStage.label}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {JOURNEY_STAGES.map((stage) => {
                  const isCurrent = stage.index === activeStageIndex;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => scrollToStage(stage.index)}
                      title={stage.label}
                      className={`rounded-md px-2 py-1 font-mono text-[11px] transition ${
                        isCurrent
                          ? "bg-[#45D6C5]/20 font-semibold text-[#45D6C5] ring-1 ring-[#45D6C5]/50"
                          : "text-[#94A3B8] hover:bg-[#18263A] hover:text-[#E5ECF5]"
                      }`}
                    >
                      {stage.index === 0 ? "Overview" : stage.num}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#18263A]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#45D6C5] via-[#648CFF] to-[#A78BFA]"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.3, ease: MOTION_EASE }}
                style={{ boxShadow: "0 0 12px rgba(69, 214, 197, 0.55)" }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
