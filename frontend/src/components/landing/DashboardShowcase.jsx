import React, { lazy, useRef, useState } from "react";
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
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Flame,
  GitCompare,
  GitFork,
  Globe,
  Network,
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
  { id: "dashboard", label: "Main Dashboard", route: "/dashboard", icon: Globe },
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

const DIFF_SERIES = [
  { fn: "serialize()", commitA: 14, commitB: 38 },
  { fn: "db_fetch()", commitA: 32, commitB: 28 },
  { fn: "auth_jwt()", commitA: 19, commitB: 12 },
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
            {activeTab === "profiler" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Python Process & Asyncio Profiler (Illustrative Preview)"
                  subtitle="Visualizes live CPU utilization, RSS memory, active threads, and asyncio event-loop delay from connected Python agents."
                  route="/profiler"
                  label="Python Profiler"
                />
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                  <div className="h-52 lg:col-span-2">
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
                      <p className="text-[11px] text-[#94A3B8]">Connected Process</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#45D6C5]">inproc-api-worker (PID 28360)</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.07] bg-[#111C2D] p-3">
                      <p className="text-[11px] text-[#94A3B8]">Event-Loop Delay</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#E5ECF5]">1.8 ms (Healthy)</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.07] bg-[#111C2D] p-3">
                      <p className="text-[11px] text-[#94A3B8]">Active Threads</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#648CFF]">6 OS Threads</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "flame" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Interactive OS Thread & Async Flame Graphs (Illustrative Preview)"
                  subtitle="Click any stack frame to zoom into expensive functions or search coroutine await chains."
                  route="/flame-graphs"
                  label="Flame Graphs"
                />
                <FlameGraphViewer flameTree={SHOWCASE_FLAME_TREE} />
              </div>
            )}

            {activeTab === "tracing" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Distributed Request Tracing Waterfall (Illustrative Preview)"
                  subtitle="Follow requests from FastAPI endpoints through database queries and external HTTP calls with sanitized headers."
                  route="/tracing"
                  label="Distributed Tracing"
                />
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="space-y-3 rounded-xl border border-white/[0.06] bg-[#111C2D] p-4 font-mono text-xs lg:col-span-8">
                    {[
                      { name: "GET /api/orders (orders-api)", left: "0%", width: "100%", ms: "145.5 ms", color: "bg-[#45D6C5]" },
                      { name: "└ SELECT * FROM orders (postgres-orders)", left: "8%", width: "61%", ms: "88.2 ms (Slowest)", color: "bg-[#F5B85B]" },
                      { name: "└ POST /v1/charge (payments-gateway)", left: "70%", width: "27%", ms: "40.0 ms", color: "bg-[#648CFF]" },
                    ].map((sp) => (
                      <div key={sp.name} className="space-y-1">
                        <div className="flex justify-between text-[11px] text-[#E5ECF5]">
                          <span>{sp.name}</span>
                          <span className="text-[#94A3B8]">{sp.ms}</span>
                        </div>
                        <div className="h-3 rounded bg-[#080D18]">
                          <div className={`h-full rounded ${sp.color}`} style={{ marginLeft: sp.left, width: sp.width }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#111C2D] p-4 lg:col-span-4">
                    <p className="text-xs font-semibold text-[#E5ECF5]">Sanitized Span Attributes</p>
                    <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-[#45D6C5]">
{`{
  "http.method": "GET",
  "http.status_code": 200,
  "authorization": "[REDACTED]"
}`}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "differential" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Snapshot Differential Analysis (Illustrative Preview)"
                  subtitle="Compares normalized CPU share between Commit A and Commit B to surface regressed and improved functions."
                  route="/differential"
                  label="Differential Analysis"
                />
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                  <div className="h-52 lg:col-span-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={DIFF_SERIES}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                        <XAxis dataKey="fn" stroke="#64748B" fontSize={11} />
                        <YAxis stroke="#64748B" fontSize={11} unit="%" />
                        <Tooltip contentStyle={{ backgroundColor: "#080D18", borderColor: "rgba(255,255,255,0.1)", fontSize: 12 }} />
                        <Bar dataKey="commitA" name="Commit A %" fill="#648CFF" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="commitB" name="Commit B %" fill="#F16D83" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div className="rounded-lg border border-[#F16D83]/30 bg-[#F16D83]/10 p-3 text-[#F16D83]">
                      <strong>REGRESSED:</strong> serialize() +24.0% CPU share
                    </div>
                    <div className="rounded-lg border border-[#45D6C5]/30 bg-[#45D6C5]/10 p-3 text-[#45D6C5]">
                      <strong>IMPROVED:</strong> auth_jwt() -7.0% CPU share
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "service-map" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Observed Application Service Map (Illustrative Preview)"
                  subtitle="Builds live dependency graphs from observed distributed traces without inventing edges."
                  route="/service-map"
                  label="Service Map"
                />
                <svg viewBox="0 0 640 180" className="h-44 w-full rounded-xl border border-white/[0.06] bg-[#080D18]">
                  <path d="M 185 90 C 260 90, 290 45, 365 45" fill="none" stroke="#F5B85B" strokeWidth="2" strokeDasharray="6 4">
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.2s" repeatCount="indefinite" />
                  </path>
                  <path d="M 185 90 C 260 90, 290 135, 365 135" fill="none" stroke="#45D6C5" strokeWidth="2" strokeDasharray="6 4">
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.2s" repeatCount="indefinite" />
                  </path>
                  <g transform="translate(45,65)">
                    <rect width="140" height="50" rx="10" fill="#111C2D" stroke="#45D6C5" strokeWidth="1.5" />
                    <text x="14" y="24" className="fill-[#E5ECF5] text-[12px] font-semibold">orders-api</text>
                    <text x="14" y="40" className="fill-[#94A3B8] text-[10px]">Python App · 42 ms</text>
                  </g>
                  <g transform="translate(365,20)">
                    <rect width="170" height="50" rx="10" fill="#111C2D" stroke="#F5B85B" strokeWidth="1.5" />
                    <text x="14" y="24" className="fill-[#E5ECF5] text-[12px] font-semibold">postgres-orders</text>
                    <text x="14" y="40" className="fill-[#F5B85B] text-[10px]">Database · 185 ms</text>
                  </g>
                  <g transform="translate(365,110)">
                    <rect width="170" height="50" rx="10" fill="#111C2D" stroke="#45D6C5" strokeWidth="1.5" />
                    <text x="14" y="24" className="fill-[#E5ECF5] text-[12px] font-semibold">payments-gateway</text>
                    <text x="14" y="40" className="fill-[#45D6C5] text-[10px]">External HTTP · 68 ms</text>
                  </g>
                </svg>
              </div>
            )}

            {activeTab === "alerts" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="Intelligent Alerts & Incident Lifecycle (Illustrative Preview)"
                  subtitle="Groups repeated threshold breaches into deduplicated incidents with full timeline tracking."
                  route="/incidents"
                  label="Intelligent Alerts"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  {[
                    { step: "1. Breach Detected", detail: "time.sleep() stalled loop ~55 ms", tone: "border-[#F16D83]/30 text-[#F16D83]" },
                    { step: "2. Deduplicated", detail: "3 occurrences grouped into Incident #12", tone: "border-[#F5B85B]/30 text-[#F5B85B]" },
                    { step: "3. Acknowledged", detail: "Developer added stack note", tone: "border-[#648CFF]/30 text-[#648CFF]" },
                    { step: "4. Resolved", detail: "Replaced with await asyncio.sleep()", tone: "border-[#45D6C5]/30 text-[#45D6C5]" },
                  ].map((item) => (
                    <div key={item.step} className={`rounded-xl border bg-[#111C2D] p-4 ${item.tone}`}>
                      <p className="text-xs font-semibold">{item.step}</p>
                      <p className="mt-1.5 text-xs text-[#94A3B8]">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "recommendations" && (
              <div className="rounded-xl border border-white/[0.07] bg-[#0B1221] p-5">
                <TabHeader
                  title="AI-Powered Performance Recommendations (Illustrative Preview)"
                  subtitle="Turns real profiling & trace evidence into clear root-cause guidance and one-click navigation."
                  route="/recommendations"
                  label="Recommendations"
                />
                <div className="rounded-xl border border-[#45D6C5]/25 bg-[#111C2D] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F5B85B]/15 px-2.5 py-0.5 text-xs font-medium text-[#F5B85B]">Warning</span>
                    <span className="rounded-full bg-[#45D6C5]/15 px-2.5 py-0.5 text-xs font-medium text-[#45D6C5]">Confirmed</span>
                    <span className="font-mono text-xs text-[#45D6C5]">async_tasks.py:45</span>
                  </div>
                  <h4 className="mt-2 text-sm font-semibold text-[#E5ECF5]">
                    Blocking time.sleep detected in async function run_blocking_workload
                  </h4>
                  <ul className="mt-3 list-inside list-disc space-y-1 text-xs text-[#94A3B8]">
                    <li>Inspect async_tasks.py:45 inside run_blocking_workload.</li>
                    <li>Replace synchronous blocking calls with await asyncio.sleep() or asyncio.to_thread().</li>
                    <li>Re-run Differential Analysis to confirm event-loop delay recovery.</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "dashboard" && (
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
