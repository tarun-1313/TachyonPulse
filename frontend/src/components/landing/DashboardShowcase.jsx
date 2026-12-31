import React, { lazy, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { AlertTriangle, ArrowRight, CheckCircle2, Cpu, Flame, GitCompare, GitFork, Globe, Network, ShieldAlert, Sparkles } from "lucide-react";
import { MOTION_EASE, Reveal } from "./MotionPrimitives";
import { RadarRingsBackground } from "./CyberBackground";
import Canvas3DWrapper from "./charts3d/Canvas3DWrapper";
import {
  Benchmark2DFallback,
  Cpu2DFallback,
  Memory2DFallback,
  ResponseTime2DFallback,
} from "./charts3d/Fallbacks2D";

const Cpu3DGraph = lazy(() => import("./charts3d/Cpu3DGraph"));
const Memory3DGraph = lazy(() => import("./charts3d/Memory3DGraph"));
const ResponseTime3DGraph = lazy(() => import("./charts3d/ResponseTime3DGraph"));
const Benchmark3DChart = lazy(() => import("./charts3d/Benchmark3DChart"));

const SHOWCASE_TABS = [
  { id: "dashboard", label: "Main Dashboard", route: "/dashboard", icon: Globe },
  { id: "profiler", label: "Python Profiler", route: "/profiler", icon: Cpu },
  { id: "flame", label: "Flame Graphs", route: "/flame-graphs", icon: Flame },
  { id: "tracing", label: "Distributed Tracing", route: "/tracing", icon: GitFork },
  { id: "differential", label: "Differential Analysis", route: "/differential", icon: GitCompare },
  { id: "service-map", label: "Service Map", route: "/service-map", icon: Network },
  { id: "alerts", label: "Intelligent Alerts", route: "/incidents", icon: ShieldAlert },
  { id: "recommendations", label: "Recommendations", route: "/recommendations", icon: Sparkles },
];

export default function DashboardShowcase() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const frameRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "center center"],
  });

  const frameScale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);
  const frameRotateX = useTransform(scrollYProgress, [0, 1], [5, 0]);
  const frameOpacity = useTransform(scrollYProgress, [0, 0.35], [0.72, 1]);

  return (
    <section
      id="showcase"
      className="relative overflow-hidden border-b border-white/[0.06] bg-gradient-to-b from-[#080D18] via-[#0C1424] to-[#080D18] py-20"
    >
      <RadarRingsBackground />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/20 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            3D Observability Command Center
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            One Platform. Complete Performance Visibility.
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            Switch between live product modules — from 3D CPU &amp; memory telemetry
            to request waterfalls, Flame Graphs, and evidence-backed recommendations.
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
          className="mt-12 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111C2D] shadow-2xl shadow-black/70"
        >
          <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#1D2B40] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" />
              <span className="h-3 w-3 rounded-full bg-[#F5B85B]/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
            </div>
            <div className="rounded-md border border-white/[0.07] bg-[#080D18] px-4 py-1 font-mono text-[11px] text-[#8E9FB8]">
              app.tachyonpulse.local/dashboard
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#648CFF]/25 bg-[#648CFF]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#648CFF]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#45D6C5]" />
              Illustrative Demo View
            </span>
          </div>

          <div className="border-b border-white/[0.06] bg-[#0B1221] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Product previews">
              {SHOWCASE_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? "bg-[#45D6C5]/15 text-[#45D6C5] ring-1 ring-[#45D6C5]/40"
                        : "text-[#8E9FB8] hover:bg-[#1D2B40] hover:text-[#E5ECF5]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 p-5">
            {activeTab !== "dashboard" ? (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-6">
                {(() => {
                  const tabObj = SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];
                  const previews = {
                    profiler: {
                      title: "Python Process & Asyncio Profiler (Illustrative Preview)",
                      summary: "Tracks connected Python agents, live CPU %, RSS memory, thread counts, and asyncio event-loop delay.",
                      items: ["agent: inproc-api-worker · Connected", "CPU: 24.5% · RSS Memory: 68.4 MB", "Event-Loop Delay: 1.8 ms (Healthy)"],
                    },
                    flame: {
                      title: "Interactive OS Thread & Async Flame Graphs (Illustrative Preview)",
                      summary: "Streams folded stack profiles over WebSockets every 2 seconds to visualize coroutine await chains.",
                      items: ["root -> [async] Task-10 -> fetch_orders() -> await db.execute()", "Sample Weight: 1,130 samples · Color-coded by function", "Supports Zoom, Search, Pause/Resume & Snapshot Export"],
                    },
                    tracing: {
                      title: "Distributed Request Tracing Waterfall (Illustrative Preview)",
                      summary: "Captures FastAPI HTTP spans, nested database queries, and external HTTP calls with sanitized headers.",
                      items: ["GET /api/orders · HTTP 200 · 145.5 ms", "├─ SELECT * FROM orders (db) · 88.2 ms", "└─ POST /v1/charge (client) · 40.0 ms · authorization: [REDACTED]"],
                    },
                    differential: {
                      title: "Snapshot Differential Analysis (Illustrative Preview)",
                      summary: "Normalizes Commit A vs Commit B CPU share across durations and highlights NEW, REGRESSED, and IMPROVED functions.",
                      items: ["Commit A (v1.4.0) vs Commit B (v1.4.1)", "REGRESSED: serialize_report() +18.4% CPU share", "Interactive Stack Trace Explorer with line-level context"],
                    },
                    "service-map": {
                      title: "Observed Application Service Map (Illustrative Preview)",
                      summary: "Builds directed service topology from real distributed traces — never fabricating unobserved dependencies.",
                      items: ["orders-api (python_app) -> postgres-orders (database)", "orders-api (python_app) -> payments-gateway (external_http)", "Displays request counts, avg latency, error rate & zoom/pan"],
                    },
                    alerts: {
                      title: "Intelligent Alerts & Incident Management (Illustrative Preview)",
                      summary: "Evaluates configurable threshold rules, deduplicates repeated breaches, and manages incident lifecycles.",
                      items: ["Rule: Async Blocking Call (> 50 ms) · Warning", "Incident Status: Open -> Acknowledged -> Resolved", "Grouped occurrence counter + investigation timeline notes"],
                    },
                    recommendations: {
                      title: "AI-Powered Performance Recommendations (Illustrative Preview)",
                      summary: "Turns real CPU hotspots, slow DB spans, blocking calls, and regressions into evidence-backed next steps.",
                      items: ["CONFIRMED: Blocking time.sleep detected in async route", "OBSERVED: Slow DB span SELECT * FROM orders (340.0 ms)", "One-click navigation to Trace, Flame Graph, or Differential Analysis"],
                    },
                  };
                  const p = previews[activeTab];
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-base font-semibold text-[#E5ECF5]">{p.title}</h3>
                          <p className="mt-1 text-xs text-[#8E9FB8]">{p.summary}</p>
                        </div>
                        <Link
                          to={tabObj.route}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#45D6C5] px-4 py-2 text-xs font-semibold text-[#080D18] hover:bg-[#5ce0d0]"
                        >
                          Open {tabObj.label}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {p.items.map((line, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-white/[0.06] bg-[#111C2D] p-3 font-mono text-xs text-[#E5ECF5]"
                          >
                            {line}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
            <>
            {/* Top KPI Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Availability (Demo)", val: "99.94%", color: "text-[#45D6C5]" },
                { label: "Avg Response (Demo)", val: "92 ms", color: "text-[#E5ECF5]" },
                { label: "CPU Usage (Demo)", val: "24.5%", color: "text-[#45D6C5]" },
                { label: "Memory RSS (Demo)", val: "68.4 MB", color: "text-[#A78BFA]" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-3 transition-colors hover:border-[#648CFF]/25"
                >
                  <p className="text-[11px] text-[#8E9FB8]">{stat.label}</p>
                  <p className={`mt-1 text-lg font-semibold ${stat.color}`}>
                    {stat.val}
                  </p>
                </div>
              ))}
            </div>

            {/* 4 Interactive 3D Graphs (with 2D fallbacks) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Canvas3DWrapper heightClass="h-56" fallback={<Cpu2DFallback />}>
                {({ inView }) => <Cpu3DGraph inView={inView} />}
              </Canvas3DWrapper>

              <Canvas3DWrapper heightClass="h-56" fallback={<Memory2DFallback />}>
                {({ inView }) => <Memory3DGraph inView={inView} />}
              </Canvas3DWrapper>

              <Canvas3DWrapper heightClass="h-56" fallback={<ResponseTime2DFallback />}>
                {({ inView }) => <ResponseTime3DGraph inView={inView} />}
              </Canvas3DWrapper>

              <Canvas3DWrapper heightClass="h-56" fallback={<Benchmark2DFallback />}>
                {({ inView }) => <Benchmark3DChart inView={inView} />}
              </Canvas3DWrapper>
            </div>

            {/* Bottom Row: Targets + Active Profiling + Blocking Alert */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-4 lg:col-span-6">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                    <Globe className="h-4 w-4 text-[#45D6C5]" />
                    Website Monitoring Targets
                  </div>
                  <span className="text-[11px] text-[#8E9FB8]">
                    SSRF-protected checks
                  </span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#111C2D] px-3 py-2">
                    <span className="font-medium text-[#E5ECF5]">
                      https://api.example.com
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#45D6C5]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 200 OK &middot;
                      74 ms
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#111C2D] px-3 py-2">
                    <span className="font-medium text-[#E5ECF5]">
                      http://127.0.0.1:8001/health
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#45D6C5]">
                      <Cpu className="h-3.5 w-3.5" /> Local Agent &middot; 4 ms
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-4 lg:col-span-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                    <Flame className="h-4 w-4 text-[#45D6C5]" />
                    Active Session
                  </div>
                  <span className="rounded-full bg-[#45D6C5]/15 px-2 py-0.5 text-[10px] font-medium text-[#45D6C5]">
                    async_aware
                  </span>
                </div>
                <p className="text-[11px] text-[#8E9FB8]">
                  PID 7256 &middot; 1,130 samples &middot; 4 threads
                </p>
                <motion.div
                  initial={{ opacity: 0, x: -6 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, ease: MOTION_EASE }}
                  className="mt-2.5 rounded bg-[#45D6C5]/90 px-2 py-1 font-mono text-[10px] font-semibold text-[#080D18]"
                >
                  [async] Task-10; _async_worker
                </motion.div>
              </div>

              <div className="rounded-xl border border-[#F5B85B]/25 bg-[#F5B85B]/10 p-4 lg:col-span-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F5B85B]">
                    <AlertTriangle className="h-4 w-4" />
                    Blocking Alert
                  </div>
                  <span className="h-2 w-2 animate-ping rounded-full bg-[#F5B85B]" />
                </div>
                <p className="mt-1.5 text-xs text-[#E5ECF5]">
                  Detected <code className="font-mono">time.sleep</code> in{" "}
                  <code className="font-mono">hidden_blocking_route</code>{" "}
                  (~50ms stall).
                </p>
              </div>
            </div>
            </>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
