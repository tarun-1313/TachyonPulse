import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Flame,
  GitCompare,
  GitFork,
  Globe,
  Maximize2,
  Minimize2,
  Network,
  Search,
  ShieldAlert,
} from "lucide-react";
import FlameGraphViewer from "../dashboard/FlameGraphViewer";
import { MOTION_EASE, Reveal } from "./MotionPrimitives";
import { RadarRingsBackground } from "./CyberBackground";

const JOURNEY_FEATURES = [
  {
    id: "profiler",
    num: "01",
    label: "Python Profiler",
    route: "/profiler",
    icon: Cpu,
    origin: "60% 20%",
    accent: "#45D6C5",
    summary:
      "Tracks process CPU %, RSS memory, OS threads, and asyncio event-loop delay without restarting your Python service.",
  },
  {
    id: "flame",
    num: "02",
    label: "Flame Graphs",
    route: "/flame-graphs",
    icon: Flame,
    origin: "85% 20%",
    accent: "#A78BFA",
    summary:
      "Reconstructs OS thread stacks and suspended coroutine await chains into zoomable, searchable d3-flame-graph profiles.",
  },
  {
    id: "tracing",
    num: "03",
    label: "Distributed Request Tracing",
    route: "/tracing",
    icon: GitFork,
    origin: "20% 75%",
    accent: "#648CFF",
    summary:
      "Captures parent-child span waterfalls across FastAPI routes, SQL queries, and external HTTP calls with sanitized attributes.",
  },
  {
    id: "differential",
    num: "04",
    label: "Differential Analysis",
    route: "/differential",
    icon: GitCompare,
    origin: "50% 75%",
    accent: "#F16D83",
    summary:
      "Compares Commit A vs Commit B CPU sample shares to pinpoint regressed, improved, new, and removed functions.",
  },
  {
    id: "service-map",
    num: "05",
    label: "Application Service Map",
    route: "/service-map",
    icon: Network,
    origin: "75% 75%",
    accent: "#45D6C5",
    summary:
      "Discovers live service-to-service, database, and external API dependencies directly from observed distributed traces.",
  },
  {
    id: "alerts",
    num: "06",
    label: "Intelligent Alerts",
    route: "/incidents",
    icon: ShieldAlert,
    origin: "90% 80%",
    accent: "#F5B85B",
    summary:
      "Groups blocking operations, latency spikes, and CPU breaches into deduplicated incidents with linked trace evidence.",
  },
];

const PROFILER_SERIES = [
  { t: "10:00", cpu: 18, mem: 62 },
  { t: "10:02", cpu: 24, mem: 64 },
  { t: "10:04", cpu: 68, mem: 67 },
  { t: "10:06", cpu: 41, mem: 68 },
  { t: "10:08", cpu: 23, mem: 66 },
];

const DEMO_TRACES = [
  {
    id: "tr_8c7af1adb5",
    route: "GET /api/orders",
    durationMs: 145.5,
    status: 200,
    spans: [
      { id: "sp_1", name: "GET /api/orders", service: "orders-api", kind: "server", left: "0%", width: "100%", ms: 145.5, color: "bg-[#45D6C5]", attrs: { "http.method": "GET", "http.status_code": 200, authorization: "[REDACTED]" } },
      { id: "sp_2", name: "└ SELECT * FROM orders", service: "postgres-orders", kind: "db", left: "8%", width: "61%", ms: 88.2, color: "bg-[#F5B85B]", attrs: { "db.system": "postgresql", "db.statement": "SELECT * FROM orders WHERE tenant_id = $1", rows: 240 } },
      { id: "sp_3", name: "└ POST /v1/charge", service: "payments-gateway", kind: "client", left: "70%", width: "27%", ms: 40.0, color: "bg-[#648CFF]", attrs: { "http.method": "POST", "http.status_code": 200, "net.peer": "payments-gateway" } },
    ],
  },
  {
    id: "tr_4b92e01c88",
    route: "POST /api/checkout",
    durationMs: 218.0,
    status: 500,
    spans: [
      { id: "sp_4", name: "POST /api/checkout", service: "orders-api", kind: "server", left: "0%", width: "100%", ms: 218.0, color: "bg-[#F16D83]", attrs: { "http.method": "POST", "http.status_code": 500, error: "GatewayTimeoutError" } },
      { id: "sp_5", name: "└ run_blocking_workload", service: "orders-api", kind: "internal", left: "12%", width: "26%", ms: 55.4, color: "bg-[#F5B85B]", attrs: { "code.filepath": "async_tasks.py", "code.lineno": 45, blocking_call: "time.sleep" } },
      { id: "sp_6", name: "└ POST /v1/authorize", service: "payments-gateway", kind: "client", left: "40%", width: "58%", ms: 126.4, color: "bg-[#F16D83]", attrs: { "http.status_code": 504, timeout_ms: 120 } },
    ],
  },
];

const DIFF_DATASETS = {
  "v1.4.0->v1.4.1": [
    { fn: "serialize_orders()", commitA: 14.0, commitB: 38.0, status: "REGRESSED", delta: "+24.0%" },
    { fn: "db_fetch_items()", commitA: 32.0, commitB: 28.0, status: "IMPROVED", delta: "-4.0%" },
    { fn: "auth_verify_jwt()", commitA: 19.0, commitB: 12.0, status: "IMPROVED", delta: "-7.0%" },
    { fn: "compress_payload()", commitA: 0.0, commitB: 11.5, status: "NEW", delta: "+11.5%" },
    { fn: "legacy_xml_parse()", commitA: 8.5, commitB: 0.0, status: "REMOVED", delta: "-8.5%" },
  ],
  "v1.3.9->v1.4.1": [
    { fn: "serialize_orders()", commitA: 16.5, commitB: 38.0, status: "REGRESSED", delta: "+21.5%" },
    { fn: "db_fetch_items()", commitA: 35.0, commitB: 28.0, status: "IMPROVED", delta: "-7.0%" },
    { fn: "auth_verify_jwt()", commitA: 22.0, commitB: 12.0, status: "IMPROVED", delta: "-10.0%" },
    { fn: "compress_payload()", commitA: 0.0, commitB: 11.5, status: "NEW", delta: "+11.5%" },
  ],
};

const SERVICE_NODES = [
  { id: "orders-api", label: "orders-api", type: "Python App (FastAPI)", latency: "42 ms", rps: "148 req/s", err: "0.2%", x: 45, y: 65, w: 150, stroke: "#45D6C5" },
  { id: "postgres-orders", label: "postgres-orders", type: "PostgreSQL Database", latency: "88 ms", rps: "312 qps", err: "0.0%", x: 370, y: 18, w: 185, stroke: "#F5B85B" },
  { id: "payments-gateway", label: "payments-gateway", type: "External HTTP Service", latency: "40 ms", rps: "44 req/s", err: "1.1%", x: 370, y: 112, w: 185, stroke: "#648CFF" },
];

const DEMO_ALERTS = [
  { id: "al_1", title: "Event-Loop Blocking Detected", metric: "time.sleep() stalled loop ~55 ms (async_tasks.py:45)", severity: "Critical", status: "Open", targetId: "tracing" },
  { id: "al_2", title: "High Database Span Latency", metric: "postgres-orders SELECT > 85 ms p95", severity: "Warning", status: "Acknowledged", targetId: "service-map" },
  { id: "al_3", title: "CPU Utilization Spike", metric: "serialize_orders() reached 68% CPU", severity: "Warning", status: "Open", targetId: "flame" },
];

const SHOWCASE_FLAME_TREE = {
  name: "root",
  value: 100,
  children: [
    {
      name: "uvicorn.run",
      value: 100,
      children: [
        {
          name: "GET /api/orders",
          value: 68,
          children: [
            { name: "serialize_orders:42", value: 40, children: [] },
            { name: "postgres.execute:88", value: 28, children: [] },
          ],
        },
        {
          name: "[async] Task-10;fetch_orders",
          value: 32,
          children: [{ name: "time.sleep:51", value: 22, children: [] }],
        },
      ],
    },
  ],
};

function filterFlameTree(node, query) {
  if (!query.trim()) return node;
  const q = query.trim().toLowerCase();
  const selfMatch = node.name.toLowerCase().includes(q);
  const filteredChildren = (node.children || [])
    .map((c) => filterFlameTree(c, query))
    .filter(Boolean);
  if (selfMatch || filteredChildren.length > 0) {
    return {
      ...node,
      children: selfMatch ? node.children || [] : filteredChildren,
    };
  }
  return null;
}

export default function DashboardShowcase() {
  const [activeId, setActiveId] = useState(null); // null = Overview, or JOURNEY_FEATURES id
  const [flameSearch, setFlameSearch] = useState("");
  const [selectedTraceId, setSelectedTraceId] = useState(DEMO_TRACES[0].id);
  const [selectedSpanId, setSelectedSpanId] = useState(DEMO_TRACES[0].spans[1].id);
  const [commitA, setCommitA] = useState("v1.4.0");
  const [commitB, setCommitB] = useState("v1.4.1");
  const [hoveredNodeId, setHoveredNodeId] = useState("postgres-orders");
  const [ackAlerts, setAckAlerts] = useState({});

  const activeIndex = JOURNEY_FEATURES.findIndex((f) => f.id === activeId);
  const activeFeature = activeIndex >= 0 ? JOURNEY_FEATURES[activeIndex] : null;
  const nextFeature =
    activeIndex >= 0 && activeIndex < JOURNEY_FEATURES.length - 1
      ? JOURNEY_FEATURES[activeIndex + 1]
      : null;

  const progressPercent = activeFeature
    ? ((activeIndex + 1) / JOURNEY_FEATURES.length) * 100
    : 0;

  const filteredFlameTree = useMemo(
    () => filterFlameTree(SHOWCASE_FLAME_TREE, flameSearch),
    [flameSearch]
  );

  const activeTrace =
    DEMO_TRACES.find((t) => t.id === selectedTraceId) || DEMO_TRACES[0];
  const activeSpan =
    activeTrace.spans.find((s) => s.id === selectedSpanId) || activeTrace.spans[0];
  const diffRows =
    DIFF_DATASETS[`${commitA}->${commitB}`] || DIFF_DATASETS["v1.4.0->v1.4.1"];
  const hoveredNode =
    SERVICE_NODES.find((n) => n.id === hoveredNodeId) || SERVICE_NODES[0];

  const handleKeyDown = (e) => {
    if (e.key === "Escape" && activeId) {
      setActiveId(null);
    } else if (e.key === "ArrowRight") {
      if (!activeId) setActiveId(JOURNEY_FEATURES[0].id);
      else if (nextFeature) setActiveId(nextFeature.id);
    } else if (e.key === "ArrowLeft" && activeIndex > 0) {
      setActiveId(JOURNEY_FEATURES[activeIndex - 1].id);
    }
  };

  return (
    <section
      id="showcase"
      onKeyDown={handleKeyDown}
      className="relative overflow-hidden border-b border-white/[0.06] bg-gradient-to-b from-[#080D18] via-[#0C1424] to-[#080D18] py-20"
    >
      <RadarRingsBackground />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/20 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            Cinematic Command Center Tour
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            One Platform. Complete Performance Visibility.
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
            Click any module below to zoom into its live visualization, or follow the guided 6-step observability journey.
          </p>
        </Reveal>

        {/* Command Center Window */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111C2D] shadow-2xl shadow-black/75">
          {/* Top Window Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#18263A] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" />
              <span className="h-3 w-3 rounded-full bg-[#F5B85B]/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
              <span className="ml-2 hidden font-mono text-[11px] text-[#94A3B8] sm:inline">
                app.tachyonpulse.local/command-center
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeFeature ? (
                <button
                  type="button"
                  onClick={() => setActiveId(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#45D6C5]/40 bg-[#45D6C5]/10 px-3 py-1 text-xs font-semibold text-[#45D6C5] transition hover:bg-[#45D6C5]/20"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  Back to Overview
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveId(JOURNEY_FEATURES[0].id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#45D6C5] px-3 py-1 text-xs font-semibold text-[#080D18] transition hover:bg-[#5DE0D1]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Start Zoom Tour
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#648CFF]/25 bg-[#648CFF]/10 px-2.5 py-1 text-[10px] font-medium text-[#648CFF]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#45D6C5]" />
                Illustrative Demo
              </span>
            </div>
          </div>

          {/* Main Viewport: Overview Grid OR Zoomed Feature */}
          <div className="relative min-h-[460px] overflow-hidden p-5">
            <AnimatePresence mode="wait">
              {!activeFeature ? (
                /* OVERVIEW MINIATURE DASHBOARD */
                <motion.div
                  key="overview-grid"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.04, filter: "blur(3px)" }}
                  transition={{ duration: 0.35, ease: MOTION_EASE }}
                  className="space-y-4"
                >
                  {/* Top Row: Website Monitoring + CPU/Mem Summary + 01 Profiler + 02 Flame Graphs */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
                    {/* Website Monitoring (Non-journey context card) */}
                    <div className="rounded-xl border border-white/[0.08] bg-[#0B1221] p-4 lg:col-span-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#E5ECF5]">
                        <span className="inline-flex items-center gap-2">
                          <Globe className="h-4 w-4 text-[#45D6C5]" />
                          Website Monitoring
                        </span>
                        <span className="text-[#45D6C5]">99.94%</span>
                      </div>
                      <div className="mt-3 space-y-2 text-[11px]">
                        <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#111C2D] px-3 py-1.5">
                          <span className="text-[#E5ECF5]">https://api.example.com</span>
                          <span className="text-[#45D6C5]">200 OK · 74 ms</span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#111C2D] px-3 py-1.5">
                          <span className="text-[#E5ECF5]">http://localhost:8001</span>
                          <span className="text-[#45D6C5]">Agent · 4 ms</span>
                        </div>
                      </div>
                    </div>

                    {/* 01 Python Profiler (Zoomable) */}
                    <button
                      type="button"
                      onClick={() => setActiveId("profiler")}
                      className="group rounded-xl border border-white/[0.08] bg-[#0B1221] p-4 text-left transition hover:border-[#45D6C5]/50 hover:bg-[#111C2D] lg:col-span-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                          <Cpu className="h-4 w-4 text-[#45D6C5]" />
                          01 · Python Profiler
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#45D6C5] opacity-80 group-hover:opacity-100">
                          Zoom In <Maximize2 className="h-3 w-3" />
                        </span>
                      </div>
                      <div className="mt-2 h-16">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={PROFILER_SERIES}>
                            <Area type="monotone" dataKey="cpu" stroke="#45D6C5" fill="rgba(69,214,197,0.18)" strokeWidth={1.8} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-[#94A3B8]">
                        PID 28360 · 24.5% CPU · 68 MB RSS
                      </p>
                    </button>

                    {/* 02 Flame Graphs (Zoomable) */}
                    <button
                      type="button"
                      onClick={() => setActiveId("flame")}
                      className="group rounded-xl border border-white/[0.08] bg-[#0B1221] p-4 text-left transition hover:border-[#A78BFA]/50 hover:bg-[#111C2D] lg:col-span-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                          <Flame className="h-4 w-4 text-[#A78BFA]" />
                          02 · Flame Graphs
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#A78BFA] opacity-80 group-hover:opacity-100">
                          Zoom In <Maximize2 className="h-3 w-3" />
                        </span>
                      </div>
                      <div className="mt-3 space-y-1 font-mono text-[10px]">
                        <div className="rounded bg-[#648CFF] px-2 py-0.5 font-semibold text-[#080D18]">uvicorn.run (100%)</div>
                        <div className="flex gap-1">
                          <div className="w-7/12 rounded bg-[#45D6C5] px-2 py-0.5 font-semibold text-[#080D18]">GET /api/orders</div>
                          <div className="w-5/12 rounded bg-[#A78BFA] px-2 py-0.5 font-semibold text-[#080D18]">Task-10</div>
                        </div>
                      </div>
                      <p className="mt-2 font-mono text-[11px] text-[#94A3B8]">
                        OS Threads + Async Await Chains
                      </p>
                    </button>
                  </div>

                  {/* Bottom Row: 03 Tracing, 04 Differential, 05 Service Map, 06 Alerts */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => setActiveId("tracing")}
                      className="group rounded-xl border border-white/[0.08] bg-[#0B1221] p-4 text-left transition hover:border-[#648CFF]/50 hover:bg-[#111C2D]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                          <GitFork className="h-4 w-4 text-[#648CFF]" />
                          03 · Distributed Tracing
                        </span>
                        <Maximize2 className="h-3 w-3 text-[#648CFF]" />
                      </div>
                      <div className="mt-3 space-y-1.5">
                        <div className="h-2 w-full rounded bg-[#45D6C5]" />
                        <div className="ml-3 h-2 w-8/12 rounded bg-[#F5B85B]" />
                      </div>
                      <p className="mt-3 font-mono text-[11px] text-[#94A3B8]">
                        GET /api/orders · 145.5 ms
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveId("differential")}
                      className="group rounded-xl border border-white/[0.08] bg-[#0B1221] p-4 text-left transition hover:border-[#F16D83]/50 hover:bg-[#111C2D]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                          <GitCompare className="h-4 w-4 text-[#F16D83]" />
                          04 · Differential Analysis
                        </span>
                        <Maximize2 className="h-3 w-3 text-[#F16D83]" />
                      </div>
                      <p className="mt-3 font-mono text-xs text-[#F16D83]">
                        REGRESSED: serialize_orders +24%
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-[#45D6C5]">
                        IMPROVED: auth_jwt -7%
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveId("service-map")}
                      className="group rounded-xl border border-white/[0.08] bg-[#0B1221] p-4 text-left transition hover:border-[#45D6C5]/50 hover:bg-[#111C2D]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                          <Network className="h-4 w-4 text-[#45D6C5]" />
                          05 · Service Map
                        </span>
                        <Maximize2 className="h-3 w-3 text-[#45D6C5]" />
                      </div>
                      <p className="mt-3 font-mono text-xs text-[#E5ECF5]">
                        orders-api → postgres-orders
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-[#94A3B8]">
                        3 observed nodes · 2 edges
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveId("alerts")}
                      className="group rounded-xl border border-[#F5B85B]/30 bg-[#F5B85B]/5 p-4 text-left transition hover:border-[#F5B85B]/60 hover:bg-[#F5B85B]/10"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5B85B]">
                          <AlertTriangle className="h-4 w-4" />
                          06 · Intelligent Alerts
                        </span>
                        <Maximize2 className="h-3 w-3 text-[#F5B85B]" />
                      </div>
                      <p className="mt-3 font-mono text-xs text-[#E5ECF5]">
                        55 ms time.sleep() stall
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-[#94A3B8]">
                        async_tasks.py:45 · 1 Open
                      </p>
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* CINEMATIC ZOOMED-IN FEATURE VIEW */
                <motion.div
                  key={`zoom-${activeFeature.id}`}
                  style={{ transformOrigin: activeFeature.origin }}
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.35, ease: MOTION_EASE }}
                  className="rounded-xl border border-[#45D6C5]/30 bg-[#0B1221] p-5 shadow-2xl"
                >
                  {/* Zoomed Header + Navigation */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                    <div>
                      <span
                        className="font-mono text-[11px] font-semibold uppercase tracking-wider"
                        style={{ color: activeFeature.accent }}
                      >
                        {activeFeature.num} / 06 &middot; Zoomed Inspection
                      </span>
                      <h3 className="mt-1 text-lg font-bold text-[#E5ECF5]">
                        {activeFeature.label}
                      </h3>
                      <p className="mt-1 max-w-2xl text-xs text-[#94A3B8]">
                        {activeFeature.summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveId(null)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#111C2D] px-3 py-1.5 text-xs font-medium text-[#E5ECF5] hover:border-[#45D6C5]/40"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back to Overview
                      </button>
                      <Link
                        to={activeFeature.route}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#648CFF]/35 bg-[#648CFF]/10 px-3 py-1.5 text-xs font-medium text-[#648CFF] hover:bg-[#648CFF]/20"
                      >
                        Return to Dashboard
                      </Link>
                      {nextFeature ? (
                        <button
                          type="button"
                          onClick={() => setActiveId(nextFeature.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#45D6C5] px-3.5 py-1.5 text-xs font-semibold text-[#080D18] hover:bg-[#5DE0D1]"
                        >
                          Explore Next Feature
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveId(null)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#45D6C5] px-3.5 py-1.5 text-xs font-semibold text-[#080D18] hover:bg-[#5DE0D1]"
                        >
                          Finish Tour
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Feature-Specific Enlarged Visualizations */}
                  {activeFeature.id === "profiler" && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                      <div className="h-60 lg:col-span-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={PROFILER_SERIES}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                            <XAxis dataKey="t" stroke="#64748B" fontSize={11} />
                            <YAxis stroke="#64748B" fontSize={11} />
                            <Tooltip contentStyle={{ backgroundColor: "#080D18", borderColor: "rgba(255,255,255,0.1)", fontSize: 12 }} />
                            <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#45D6C5" fill="rgba(69,214,197,0.18)" strokeWidth={2} />
                            <Area type="monotone" dataKey="mem" name="RSS MB" stroke="#A78BFA" fill="rgba(167,139,250,0.15)" strokeWidth={2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-3">
                        <div className="rounded-lg border border-white/[0.07] bg-[#111C2D] p-3">
                          <p className="text-[11px] text-[#94A3B8]">Process &amp; Runtime</p>
                          <p className="mt-1 font-mono text-sm font-semibold text-[#45D6C5]">PID 28360 &middot; Python 3.11.9</p>
                        </div>
                        <div className="rounded-lg border border-white/[0.07] bg-[#111C2D] p-3">
                          <p className="text-[11px] text-[#94A3B8]">Event-Loop Delay</p>
                          <p className="mt-1 font-mono text-sm font-semibold text-[#E5ECF5]">1.8 ms (Healthy)</p>
                        </div>
                        <div className="rounded-lg border border-white/[0.07] bg-[#111C2D] p-3">
                          <p className="text-[11px] text-[#94A3B8]">Threads &amp; Agent Status</p>
                          <p className="mt-1 font-mono text-sm font-semibold text-[#648CFF]">6 OS Threads &middot; Connected</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeFeature.id === "flame" && (
                    <div>
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="relative w-full max-w-xs">
                          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
                          <input
                            type="text"
                            value={flameSearch}
                            onChange={(e) => setFlameSearch(e.target.value)}
                            placeholder="Filter stack frames (e.g. serialize)..."
                            aria-label="Filter flame graph frames"
                            className="w-full rounded-lg border border-white/[0.1] bg-[#111C2D] py-1.5 pl-8 pr-3 text-xs text-[#E5ECF5] placeholder-[#94A3B8] focus:border-[#45D6C5] focus:outline-none"
                          />
                        </div>
                        <span className="font-mono text-[11px] text-[#94A3B8]">
                          Max Depth: 4 &middot; 100 sample weight &middot; Click any frame to zoom
                        </span>
                      </div>
                      <FlameGraphViewer flameTree={filteredFlameTree} />
                    </div>
                  )}

                  {activeFeature.id === "tracing" && (
                    <div>
                      <div className="mb-4 flex flex-wrap gap-2">
                        {DEMO_TRACES.map((tr) => (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => {
                              setSelectedTraceId(tr.id);
                              setSelectedSpanId(tr.spans[0].id);
                            }}
                            className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                              tr.id === activeTrace.id
                                ? "border-[#45D6C5]/50 bg-[#45D6C5]/10 text-[#45D6C5]"
                                : "border-white/[0.08] bg-[#111C2D] text-[#94A3B8] hover:text-[#E5ECF5]"
                            }`}
                          >
                            {tr.route} &middot; {tr.durationMs} ms &middot; HTTP {tr.status}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="space-y-2.5 rounded-xl border border-white/[0.06] bg-[#111C2D] p-4 font-mono text-xs lg:col-span-7">
                          {activeTrace.spans.map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => setSelectedSpanId(sp.id)}
                              className={`block w-full rounded-lg border p-2 text-left transition ${
                                sp.id === activeSpan.id
                                  ? "border-[#45D6C5]/50 bg-[#18263A]"
                                  : "border-transparent hover:bg-[#18263A]/60"
                              }`}
                            >
                              <div className="flex justify-between text-[11px] text-[#E5ECF5]">
                                <span>{sp.name} ({sp.service})</span>
                                <span className="text-[#94A3B8]">{sp.ms} ms</span>
                              </div>
                              <div className="mt-1.5 h-2.5 rounded bg-[#080D18]">
                                <div className={`h-full rounded ${sp.color}`} style={{ marginLeft: sp.left, width: sp.width }} />
                              </div>
                            </button>
                          ))}
                        </div>
                        <div className="rounded-xl border border-white/[0.06] bg-[#111C2D] p-4 lg:col-span-5">
                          <p className="text-xs font-semibold text-[#E5ECF5]">
                            Span Inspector: <span className="font-mono text-[#45D6C5]">{activeSpan.name}</span>
                          </p>
                          <pre className="mt-3 overflow-x-auto rounded-lg border border-white/[0.05] bg-[#080D18] p-3 font-mono text-[11px] text-[#45D6C5]">
                            {JSON.stringify(activeSpan.attrs, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeFeature.id === "differential" && (
                    <div>
                      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
                        <label className="flex items-center gap-2 text-[#94A3B8]">
                          Commit A:
                          <select
                            value={commitA}
                            onChange={(e) => setCommitA(e.target.value)}
                            className="rounded-md border border-white/[0.1] bg-[#111C2D] px-2.5 py-1 font-mono text-[#E5ECF5]"
                          >
                            <option value="v1.4.0">v1.4.0 (Baseline)</option>
                            <option value="v1.3.9">v1.3.9 (Legacy)</option>
                          </select>
                        </label>
                        <label className="flex items-center gap-2 text-[#94A3B8]">
                          Commit B:
                          <select
                            value={commitB}
                            onChange={(e) => setCommitB(e.target.value)}
                            className="rounded-md border border-white/[0.1] bg-[#111C2D] px-2.5 py-1 font-mono text-[#E5ECF5]"
                          >
                            <option value="v1.4.1">v1.4.1 (Current)</option>
                          </select>
                        </label>
                      </div>
                      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                        <div className="h-56 lg:col-span-6">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={diffRows}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                              <XAxis dataKey="fn" stroke="#64748B" fontSize={10} />
                              <YAxis stroke="#64748B" fontSize={11} unit="%" />
                              <Tooltip contentStyle={{ backgroundColor: "#080D18", borderColor: "rgba(255,255,255,0.1)", fontSize: 12 }} />
                              <Bar dataKey="commitA" name={commitA} fill="#648CFF" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="commitB" name={commitB} fill="#F16D83" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="overflow-x-auto lg:col-span-6">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                                <th className="py-2 pr-3">Function</th>
                                <th className="py-2 pr-3">Status</th>
                                <th className="py-2 text-right">CPU Delta</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.06] font-mono">
                              {diffRows.map((row) => (
                                <tr key={row.fn}>
                                  <td className="py-2 pr-3 text-[#E5ECF5]">{row.fn}</td>
                                  <td className="py-2 pr-3">
                                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${row.status === "REGRESSED" ? "bg-[#F16D83]/15 text-[#F16D83]" : row.status === "IMPROVED" ? "bg-[#45D6C5]/15 text-[#45D6C5]" : row.status === "NEW" ? "bg-[#F5B85B]/15 text-[#F5B85B]" : "bg-[#94A3B8]/15 text-[#94A3B8]"}`}>
                                      {row.status}
                                    </span>
                                  </td>
                                  <td className="py-2 text-right text-[#E5ECF5]">{row.delta}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeFeature.id === "service-map" && (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                      <svg viewBox="0 0 600 185" className="h-48 w-full rounded-xl border border-white/[0.06] bg-[#080D18] lg:col-span-8">
                        <path d="M 195 90 C 265 90, 295 43, 370 43" fill="none" stroke="#F5B85B" strokeWidth="2" strokeDasharray="6 4">
                          <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.2s" repeatCount="indefinite" />
                        </path>
                        <path d="M 195 90 C 265 90, 295 137, 370 137" fill="none" stroke="#648CFF" strokeWidth="2" strokeDasharray="6 4">
                          <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.2s" repeatCount="indefinite" />
                        </path>
                        {SERVICE_NODES.map((n) => (
                          <g
                            key={n.id}
                            transform={`translate(${n.x},${n.y})`}
                            onMouseEnter={() => setHoveredNodeId(n.id)}
                            onClick={() => setHoveredNodeId(n.id)}
                            className="cursor-pointer"
                          >
                            <rect
                              width={n.w}
                              height="50"
                              rx="10"
                              fill={hoveredNodeId === n.id ? "#18263A" : "#111C2D"}
                              stroke={n.stroke}
                              strokeWidth={hoveredNodeId === n.id ? "2.2" : "1.4"}
                            />
                            <text x="14" y="23" className="fill-[#E5ECF5] text-[12px] font-semibold">{n.label}</text>
                            <text x="14" y="39" className="fill-[#94A3B8] text-[10px]">{n.type.split(" ")[0]} &middot; {n.latency}</text>
                          </g>
                        ))}
                      </svg>
                      <div className="rounded-xl border border-white/[0.07] bg-[#111C2D] p-4 text-xs lg:col-span-4">
                        <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Node Inspector</p>
                        <p className="mt-1.5 font-mono text-sm font-semibold text-[#45D6C5]">{hoveredNode.label}</p>
                        <p className="mt-0.5 text-[#94A3B8]">{hoveredNode.type}</p>
                        <div className="mt-3 space-y-1.5 font-mono text-[11px]">
                          <div className="flex justify-between"><span className="text-[#94A3B8]">Avg Latency</span><span className="text-[#E5ECF5]">{hoveredNode.latency}</span></div>
                          <div className="flex justify-between"><span className="text-[#94A3B8]">Throughput</span><span className="text-[#E5ECF5]">{hoveredNode.rps}</span></div>
                          <div className="flex justify-between"><span className="text-[#94A3B8]">Error Rate</span><span className="text-[#E5ECF5]">{hoveredNode.err}</span></div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeFeature.id === "alerts" && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {DEMO_ALERTS.map((al) => {
                        const isAck = Boolean(ackAlerts[al.id]);
                        return (
                          <div key={al.id} className="rounded-xl border border-white/[0.08] bg-[#111C2D] p-4">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className={`rounded-full px-2 py-0.5 font-semibold ${al.severity === "Critical" ? "bg-[#F16D83]/15 text-[#F16D83]" : "bg-[#F5B85B]/15 text-[#F5B85B]"}`}>
                                {al.severity}
                              </span>
                              <span className="font-mono text-[#45D6C5]">{isAck ? "Acknowledged" : al.status}</span>
                            </div>
                            <p className="mt-2.5 text-sm font-semibold text-[#E5ECF5]">{al.title}</p>
                            <p className="mt-1 text-xs text-[#94A3B8]">{al.metric}</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveId(al.targetId)}
                                className="rounded-md bg-[#18263A] px-2.5 py-1 text-[11px] font-medium text-[#45D6C5] hover:bg-[#45D6C5]/15"
                              >
                                Inspect Evidence
                              </button>
                              <button
                                type="button"
                                onClick={() => setAckAlerts((prev) => ({ ...prev, [al.id]: !prev[al.id] }))}
                                className="rounded-md border border-white/[0.1] px-2.5 py-1 text-[11px] text-[#94A3B8] hover:text-[#E5ECF5]"
                              >
                                {isAck ? "Unacknowledge" : "Acknowledge"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 8. Interactive Feature Journey Progress Indicator */}
          <div
            aria-label="Feature journey progress"
            className="border-t border-white/[0.08] bg-[#0B1221] px-4 py-3.5 sm:px-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Synchronized Number & Feature Name */}
              <div className="flex items-center gap-3 font-mono text-xs">
                <span className="rounded-md border border-[#45D6C5]/35 bg-[#45D6C5]/10 px-2 py-0.5 font-semibold text-[#45D6C5]">
                  {activeFeature ? activeFeature.num : "00"} / 06
                </span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={activeFeature ? activeFeature.id : "overview"}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="font-semibold uppercase tracking-wider text-[#E5ECF5]"
                  >
                    {activeFeature ? activeFeature.label : "Command Center Overview"}
                  </motion.span>
                </AnimatePresence>
              </div>

              {/* Step Jump Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveId(null)}
                  className={`rounded-md px-2 py-1 font-mono text-[11px] transition ${
                    !activeFeature
                      ? "bg-[#648CFF]/20 text-[#648CFF] ring-1 ring-[#648CFF]/40"
                      : "text-[#94A3B8] hover:bg-[#18263A] hover:text-[#E5ECF5]"
                  }`}
                >
                  Overview
                </button>
                {JOURNEY_FEATURES.map((feat) => {
                  const isCurrent = feat.id === activeId;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => setActiveId(feat.id)}
                      title={feat.label}
                      className={`rounded-md px-2 py-1 font-mono text-[11px] transition ${
                        isCurrent
                          ? "bg-[#45D6C5]/20 font-semibold text-[#45D6C5] ring-1 ring-[#45D6C5]/50"
                          : "text-[#94A3B8] hover:bg-[#18263A] hover:text-[#E5ECF5]"
                      }`}
                    >
                      {feat.num}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Animated Horizontal Progress Bar */}
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#18263A]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#45D6C5] via-[#648CFF] to-[#A78BFA]"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.35, ease: MOTION_EASE }}
                style={{ boxShadow: "0 0 12px rgba(69, 214, 197, 0.55)" }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
