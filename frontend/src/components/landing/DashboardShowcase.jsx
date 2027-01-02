import React, { lazy, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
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
  ArrowRight,
  CheckCircle2,
  Cpu,
  Flame,
  GitCompare,
  GitFork,
  Globe,
  Network,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import FlameGraphViewer from "../dashboard/FlameGraphViewer";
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
  { id: "overview", label: "Overview", route: "/dashboard", icon: Globe },
  { id: "profiler", label: "Python Profiler", route: "/profiler", icon: Cpu },
  { id: "flame", label: "Flame Graphs", route: "/flame-graphs", icon: Flame },
  { id: "tracing", label: "Distributed Tracing", route: "/tracing", icon: GitFork },
  { id: "differential", label: "Differential Analysis", route: "/differential", icon: GitCompare },
  { id: "service-map", label: "Service Map", route: "/service-map", icon: Network },
  { id: "alerts", label: "Intelligent Alerts", route: "/incidents", icon: ShieldAlert },
  { id: "recommendations", label: "Recommendations", route: "/recommendations", icon: Sparkles },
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
  { id: "al_1", title: "Event-Loop Blocking Detected", metric: "time.sleep() stalled loop ~55 ms", severity: "Critical", status: "Open", targetTab: "tracing" },
  { id: "al_2", title: "High Database Span Latency", metric: "postgres-orders SELECT > 85 ms p95", severity: "Warning", status: "Acknowledged", targetTab: "service-map" },
  { id: "al_3", title: "CPU Utilization Spike", metric: "serialize_orders() reached 68% CPU", severity: "Warning", status: "Open", targetTab: "flame" },
];

const DEMO_RECOMMENDATIONS = [
  {
    id: "rec_1",
    severity: "Warning",
    evidence: "Confirmed",
    location: "async_tasks.py:45",
    fn: "run_blocking_workload",
    title: "Blocking time.sleep detected inside async def route",
    evidenceSummary: "55.4 ms synchronous stall observed across 3 traces and 22% flame graph weight.",
    steps: [
      "Inspect async_tasks.py:45 inside run_blocking_workload.",
      "Replace synchronous time.sleep() with await asyncio.sleep() or asyncio.to_thread().",
      "Verify event-loop delay drops below 5 ms in Python Profiler.",
    ],
    targetTab: "flame",
  },
  {
    id: "rec_2",
    severity: "Critical",
    evidence: "Observed",
    location: "orders_repo.py:112",
    fn: "serialize_orders",
    title: "Unbounded JSON serialization & N+1 query in GET /api/orders",
    evidenceSummary: "+24.0% CPU share regression in Commit B alongside 88.2 ms PostgreSQL span.",
    steps: [
      "Add pagination or column projection to SELECT * FROM orders.",
      "Switch to orjson or Pydantic model_dump_json() for batch serialization.",
      "Re-run Differential Analysis to confirm CPU share recovery.",
    ],
    targetTab: "differential",
  },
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

function TabHeader({ title, subtitle, route, label }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
      <div>
        <h3 className="text-base font-semibold text-[#E5ECF5]">{title}</h3>
        <p className="mt-1 text-xs text-[#94A3B8]">{subtitle}</p>
      </div>
      <Link
        to={route}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#45D6C5] px-4 py-2 text-xs font-semibold text-[#080D18] transition hover:bg-[#5ce0d0]"
      >
        Open {label}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export default function DashboardShowcase() {
  const [activeTab, setActiveTab] = useState("overview");
  const [flameSearch, setFlameSearch] = useState("");
  const [selectedTraceId, setSelectedTraceId] = useState(DEMO_TRACES[0].id);
  const [selectedSpanId, setSelectedSpanId] = useState(DEMO_TRACES[0].spans[1].id);
  const [commitA, setCommitA] = useState("v1.4.0");
  const [commitB, setCommitB] = useState("v1.4.1");
  const [hoveredNodeId, setHoveredNodeId] = useState("postgres-orders");
  const [ackAlerts, setAckAlerts] = useState({});
  const [selectedRecId, setSelectedRecId] = useState(DEMO_RECOMMENDATIONS[0].id);

  const frameRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "center center"],
  });

  const frameScale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);
  const frameRotateX = useTransform(scrollYProgress, [0, 1], [4, 0]);
  const frameOpacity = useTransform(scrollYProgress, [0, 0.35], [0.75, 1]);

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

  const activeRec =
    DEMO_RECOMMENDATIONS.find((r) => r.id === selectedRecId) || DEMO_RECOMMENDATIONS[0];

  return (
    <section
      id="showcase"
      className="relative overflow-hidden border-b border-white/[0.06] bg-gradient-to-b from-[#080D18] via-[#0C1424] to-[#080D18] py-20"
    >
      <RadarRingsBackground />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/20 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            Interactive Product Tour
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            One Platform. Complete Performance Visibility.
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
            Switch between live product modules — inspect CPU telemetry, zoom
            Flame Graphs, trace request waterfalls, and explore differential regressions.
          </p>
        </Reveal>

        <motion.div
          ref={frameRef}
          style={{
            scale: frameScale,
            rotateX: frameRotateX,
            opacity: frameOpacity,
            transformPerspective: 1200,
          }}
          className="mt-10 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111C2D] shadow-2xl shadow-black/70"
        >
          {/* Window Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#18263A] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" />
              <span className="h-3 w-3 rounded-full bg-[#F5B85B]/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
            </div>
            <div className="rounded-md border border-white/[0.07] bg-[#080D18] px-4 py-1 font-mono text-[11px] text-[#94A3B8]">
              app.tachyonpulse.local/dashboard
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#648CFF]/25 bg-[#648CFF]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#648CFF]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#45D6C5]" />
              Illustrative Demo
            </span>
          </div>

          {/* Module Tabs */}
          <div className="overflow-x-auto border-b border-white/[0.06] bg-[#0B1221] px-4 py-2.5">
            <div className="flex min-w-max items-center gap-1.5" role="tablist" aria-label="Product previews">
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
                        : "text-[#94A3B8] hover:bg-[#18263A] hover:text-[#E5ECF5]"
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
            {/* 1. OVERVIEW */}
            {activeTab === "overview" && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    { label: "Availability (Demo)", val: "99.94%", color: "text-[#45D6C5]" },
                    { label: "Avg Response (Demo)", val: "92 ms", color: "text-[#E5ECF5]" },
                    { label: "Connected Agents", val: "2 Active", color: "text-[#45D6C5]" },
                    { label: "Active Incidents", val: "1 Open", color: "text-[#F5B85B]" },
                    { label: "CPU Usage (Demo)", val: "24.5%", color: "text-[#648CFF]" },
                    { label: "Memory RSS (Demo)", val: "68.4 MB", color: "text-[#A78BFA]" },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-3"
                    >
                      <p className="text-[11px] text-[#94A3B8]">{stat.label}</p>
                      <p className={`mt-1 text-base font-semibold ${stat.color}`}>
                        {stat.val}
                      </p>
                    </div>
                  ))}
                </div>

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

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-4 lg:col-span-6">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                        <Globe className="h-4 w-4 text-[#45D6C5]" />
                        Recent Monitoring Activity
                      </span>
                      <span className="text-[11px] text-[#94A3B8]">Illustrative Demo</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#111C2D] px-3 py-2">
                        <span className="font-medium text-[#E5ECF5]">https://api.example.com</span>
                        <span className="inline-flex items-center gap-1.5 text-[#45D6C5]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> 200 OK &middot; 74 ms
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#111C2D] px-3 py-2">
                        <span className="font-medium text-[#E5ECF5]">http://localhost:8001/health</span>
                        <span className="inline-flex items-center gap-1.5 text-[#45D6C5]">
                          <Cpu className="h-3.5 w-3.5" /> Local Agent &middot; 4 ms
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-4 lg:col-span-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5ECF5]">
                        <Flame className="h-4 w-4 text-[#45D6C5]" />
                        Active Session
                      </span>
                      <span className="rounded-full bg-[#45D6C5]/15 px-2 py-0.5 text-[10px] font-medium text-[#45D6C5]">
                        async_aware
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">
                      PID 28360 &middot; 1,130 samples &middot; 6 threads
                    </p>
                    <div className="mt-2.5 rounded bg-[#45D6C5]/90 px-2 py-1 font-mono text-[10px] font-semibold text-[#080D18]">
                      [async] Task-10; fetch_orders
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#F5B85B]/25 bg-[#F5B85B]/10 p-4 lg:col-span-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5B85B]">
                        <AlertTriangle className="h-4 w-4" />
                        Blocking Alert
                      </span>
                      <span className="h-2 w-2 animate-ping rounded-full bg-[#F5B85B]" />
                    </div>
                    <p className="mt-1.5 text-xs text-[#E5ECF5]">
                      Detected <code className="font-mono">time.sleep</code> in{" "}
                      <code className="font-mono">run_blocking_workload</code> (~55 ms stall).
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* 2. PYTHON PROFILER */}
            {activeTab === "profiler" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Python Process & Asyncio Profiler (Illustrative Demo)"
                  subtitle="Inspects live CPU utilization, RSS memory, active OS threads, Python version, and asyncio event-loop delay."
                  route="/profiler"
                  label="Python Profiler"
                />
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                  <div className="h-56 lg:col-span-2">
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
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
                    <div className="rounded-lg border border-white/[0.07] bg-[#111C2D] p-3">
                      <p className="text-[11px] text-[#94A3B8]">Process ID &amp; Runtime</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#45D6C5]">PID 28360 &middot; Python 3.11.9</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.07] bg-[#111C2D] p-3">
                      <p className="text-[11px] text-[#94A3B8]">Event-Loop Delay</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#E5ECF5]">1.8 ms (Healthy)</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.07] bg-[#111C2D] p-3">
                      <p className="text-[11px] text-[#94A3B8]">Threads &amp; Agent Status</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#648CFF]">6 Threads &middot; Connected</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. FLAME GRAPHS */}
            {activeTab === "flame" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Interactive OS Thread & Async Flame Graphs (Illustrative Demo)"
                  subtitle="Click any stack frame to zoom into expensive functions, inspect sample weights, or filter call stacks."
                  route="/flame-graphs"
                  label="Flame Graphs"
                />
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
                  <div className="flex items-center gap-3 font-mono text-[11px] text-[#94A3B8]">
                    <span>Max Stack Depth: 4</span>
                    <span>&middot;</span>
                    <span>Total Weight: 100 samples</span>
                  </div>
                </div>
                <FlameGraphViewer flameTree={filteredFlameTree} />
              </div>
            )}

            {/* 4. DISTRIBUTED TRACING */}
            {activeTab === "tracing" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Distributed Request Tracing Waterfall (Illustrative Demo)"
                  subtitle="Select a trace and click any parent or child span to inspect exact timings and sanitized attributes."
                  route="/tracing"
                  label="Distributed Tracing"
                />
                <div className="mb-4 flex flex-wrap gap-2">
                  {DEMO_TRACES.map((tr) => {
                    const active = tr.id === activeTrace.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          setSelectedTraceId(tr.id);
                          setSelectedSpanId(tr.spans[0].id);
                        }}
                        className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                          active
                            ? "border-[#45D6C5]/50 bg-[#45D6C5]/10 text-[#45D6C5]"
                            : "border-white/[0.08] bg-[#111C2D] text-[#94A3B8] hover:text-[#E5ECF5]"
                        }`}
                      >
                        {tr.route} &middot; {tr.durationMs} ms &middot; HTTP {tr.status}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="space-y-2.5 rounded-xl border border-white/[0.06] bg-[#111C2D] p-4 font-mono text-xs lg:col-span-7">
                    <div className="mb-2 flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <span>Trace ID: {activeTrace.id}</span>
                      <span>Total: {activeTrace.durationMs} ms</span>
                    </div>
                    {activeTrace.spans.map((sp) => {
                      const isSel = sp.id === activeSpan.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setSelectedSpanId(sp.id)}
                          className={`block w-full rounded-lg border p-2 text-left transition ${
                            isSel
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
                      );
                    })}
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#111C2D] p-4 lg:col-span-5">
                    <p className="text-xs font-semibold text-[#E5ECF5]">
                      Span Inspector: <span className="font-mono text-[#45D6C5]">{activeSpan.name}</span>
                    </p>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">
                      Service: {activeSpan.service} &middot; Kind: {activeSpan.kind} &middot; {activeSpan.ms} ms
                    </p>
                    <pre className="mt-3 overflow-x-auto rounded-lg border border-white/[0.05] bg-[#080D18] p-3 font-mono text-[11px] text-[#45D6C5]">
                      {JSON.stringify(activeSpan.attrs, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {/* 5. DIFFERENTIAL ANALYSIS */}
            {activeTab === "differential" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Snapshot Differential Analysis (Illustrative Demo)"
                  subtitle="Compare normalized CPU share between Commit A and Commit B to spot regressions, improvements, and new or removed functions."
                  route="/differential"
                  label="Differential Analysis"
                />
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
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  row.status === "REGRESSED"
                                    ? "bg-[#F16D83]/15 text-[#F16D83]"
                                    : row.status === "IMPROVED"
                                    ? "bg-[#45D6C5]/15 text-[#45D6C5]"
                                    : row.status === "NEW"
                                    ? "bg-[#F5B85B]/15 text-[#F5B85B]"
                                    : "bg-[#94A3B8]/15 text-[#94A3B8]"
                                }`}
                              >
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

            {/* 6. SERVICE MAP */}
            {activeTab === "service-map" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Observed Application Service Map (Illustrative Demo)"
                  subtitle="Hover or click any application, database, or external service node to inspect live dependency metrics."
                  route="/service-map"
                  label="Service Map"
                />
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
              </div>
            )}

            {/* 7. INTELLIGENT ALERTS */}
            {activeTab === "alerts" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Intelligent Alerts & Incident Management (Illustrative Demo)"
                  subtitle="Detects event-loop blocking, latency spikes, and CPU anomalies with deduplicated incident tracking."
                  route="/incidents"
                  label="Intelligent Alerts"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {DEMO_ALERTS.map((al) => {
                    const isAck = Boolean(ackAlerts[al.id]);
                    const statusLabel = isAck ? "Acknowledged" : al.status;
                    return (
                      <div key={al.id} className="rounded-xl border border-white/[0.08] bg-[#111C2D] p-4">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={`rounded-full px-2 py-0.5 font-semibold ${al.severity === "Critical" ? "bg-[#F16D83]/15 text-[#F16D83]" : "bg-[#F5B85B]/15 text-[#F5B85B]"}`}>
                            {al.severity}
                          </span>
                          <span className="font-mono text-[#45D6C5]">{statusLabel}</span>
                        </div>
                        <p className="mt-2.5 text-sm font-semibold text-[#E5ECF5]">{al.title}</p>
                        <p className="mt-1 text-xs text-[#94A3B8]">{al.metric}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveTab(al.targetTab)}
                            className="rounded-md bg-[#18263A] px-2.5 py-1 text-[11px] font-medium text-[#45D6C5] hover:bg-[#45D6C5]/15"
                          >
                            Investigate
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
              </div>
            )}

            {/* 8. RECOMMENDATIONS */}
            {activeTab === "recommendations" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="AI-Powered Performance Recommendations (Illustrative Demo)"
                  subtitle="Correlates profiling, tracing, and differential evidence into actionable root-cause steps."
                  route="/recommendations"
                  label="Recommendations"
                />
                <div className="mb-3 flex flex-wrap gap-2">
                  {DEMO_RECOMMENDATIONS.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedRecId(rec.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        rec.id === activeRec.id
                          ? "border-[#45D6C5]/50 bg-[#45D6C5]/10 text-[#45D6C5]"
                          : "border-white/[0.08] bg-[#111C2D] text-[#94A3B8] hover:text-[#E5ECF5]"
                      }`}
                    >
                      {rec.location} &middot; {rec.fn}()
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-[#45D6C5]/25 bg-[#111C2D] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F5B85B]/15 px-2.5 py-0.5 text-xs font-medium text-[#F5B85B]">{activeRec.severity}</span>
                    <span className="rounded-full bg-[#45D6C5]/15 px-2.5 py-0.5 text-xs font-medium text-[#45D6C5]">{activeRec.evidence}</span>
                    <span className="font-mono text-xs text-[#648CFF]">{activeRec.location}</span>
                  </div>
                  <h4 className="mt-2 text-sm font-semibold text-[#E5ECF5]">{activeRec.title}</h4>
                  <p className="mt-1 text-xs text-[#94A3B8]">{activeRec.evidenceSummary}</p>
                  <ul className="mt-3 list-inside list-disc space-y-1 text-xs text-[#E5ECF5]/90">
                    {activeRec.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setActiveTab(activeRec.targetTab)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#45D6C5]/35 bg-[#45D6C5]/10 px-3 py-1.5 text-xs font-semibold text-[#45D6C5] hover:bg-[#45D6C5]/20"
                  >
                    Inspect Evidence Module <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
