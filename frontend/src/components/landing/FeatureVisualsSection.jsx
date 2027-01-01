import React, { useState } from "react";
import { Link } from "react-router-dom";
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
import { Reveal } from "./MotionPrimitives";

const DEMO_LATENCY = [
  { t: "10:00", ms: 72 },
  { t: "10:05", ms: 84 },
  { t: "10:10", ms: 68 },
  { t: "10:15", ms: 145 },
  { t: "10:20", ms: 76 },
  { t: "10:25", ms: 71 },
];

const DEMO_CPU_MEM = [
  { t: "0s", cpu: 18, mem: 62 },
  { t: "10s", cpu: 26, mem: 64 },
  { t: "20s", cpu: 74, mem: 68 },
  { t: "30s", cpu: 41, mem: 69 },
  { t: "40s", cpu: 22, mem: 67 },
];

const DEMO_DIFF = [
  { fn: "serialize()", a: 14, b: 38 },
  { fn: "db_fetch()", a: 32, b: 29 },
  { fn: "auth_jwt()", a: 18, b: 12 },
];

const DEMO_FLAME_TREE = {
  name: "root",
  value: 120,
  children: [
    {
      name: "uvicorn.run",
      value: 120,
      children: [
        {
          name: "GET /api/orders",
          value: 82,
          children: [
            { name: "serialize_orders:42", value: 48, children: [] },
            { name: "postgres.execute:88", value: 34, children: [] },
          ],
        },
        {
          name: "[async] Task-4;bg_sync",
          value: 38,
          children: [{ name: "time.sleep:51", value: 26, children: [] }],
        },
      ],
    },
  ],
};

const SERVICE_NODES = [
  { id: "app", label: "orders-api", type: "python_app", x: 70, y: 80, status: "healthy", latency: "42 ms", rps: "140 req/m" },
  { id: "db", label: "postgres-orders", type: "database", x: 250, y: 40, status: "degraded", latency: "185 ms", rps: "140 req/m" },
  { id: "ext", label: "payments-gateway", type: "external_http", x: 250, y: 130, status: "healthy", latency: "68 ms", rps: "48 req/m" },
];

export default function FeatureVisualsSection() {
  const [hoveredNode, setHoveredNode] = useState(SERVICE_NODES[1]);

  return (
    <section
      id="visual-capabilities"
      className="border-b border-white/[0.06] bg-[#080D18] py-24"
    >
      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <span className="inline-block rounded-full border border-[#45D6C5]/25 bg-[#45D6C5]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#45D6C5]">
            Visual Feature Walkthrough (Illustrative Previews)
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Understand Every Signal Visually.
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
            Each TachyonPulse module turns raw runtime telemetry into an interactive diagnostic view.
          </p>
        </Reveal>

        {/* A + B: Website Monitoring & Python Profiler */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Reveal className="rounded-2xl border border-white/[0.08] bg-[#111C2D] p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Globe className="h-5 w-5 text-[#45D6C5]" />
                <h3 className="text-base font-semibold text-[#E5ECF5]">Website Monitoring</h3>
              </div>
              <span className="rounded-full bg-[#45D6C5]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#45D6C5]">
                Illustrative Telemetry
              </span>
            </div>
            <p className="mt-2 text-xs text-[#94A3B8]">
              Track HTTP status codes, response latency trends, and availability history with SSRF protection.
            </p>
            <div className="mt-4 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={DEMO_LATENCY}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="t" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} unit="ms" />
                  <Tooltip contentStyle={{ backgroundColor: "#080D18", borderColor: "rgba(255,255,255,0.1)", fontSize: 12 }} />
                  <Area type="monotone" dataKey="ms" stroke="#45D6C5" fill="rgba(69,214,197,0.18)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[#45D6C5]"><CheckCircle2 className="h-3.5 w-3.5" /> 200 OK</span>
                <span className="text-[#94A3B8]">· 99.94% uptime</span>
              </div>
              <Link to="/websites" className="inline-flex items-center gap-1 font-medium text-[#45D6C5] hover:underline">
                Explore Website Monitoring <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>

          <Reveal className="rounded-2xl border border-white/[0.08] bg-[#111C2D] p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Cpu className="h-5 w-5 text-[#648CFF]" />
                <h3 className="text-base font-semibold text-[#E5ECF5]">Python Application Profiler</h3>
              </div>
              <span className="rounded-full bg-[#648CFF]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#648CFF]">
                Local Agent → PID 28360
              </span>
            </div>
            <p className="mt-2 text-xs text-[#94A3B8]">
              Monitor CPU utilization, RSS memory, active threads, and asyncio event-loop delay from connected processes.
            </p>
            <div className="mt-4 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={DEMO_CPU_MEM}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="t" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: "#080D18", borderColor: "rgba(255,255,255,0.1)", fontSize: 12 }} />
                  <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#648CFF" fill="rgba(100,140,255,0.18)" strokeWidth={2} />
                  <Area type="monotone" dataKey="mem" name="RSS MB" stroke="#A78BFA" fill="rgba(167,139,250,0.14)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs">
              <span className="font-mono text-[#94A3B8]">Threads: 6 · Loop Lag: 1.8 ms</span>
              <Link to="/profiler" className="inline-flex items-center gap-1 font-medium text-[#648CFF] hover:underline">
                Explore Python Profiler <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>
        </div>

        {/* C: Interactive Flame Graph */}
        <Reveal className="rounded-2xl border border-white/[0.08] bg-[#111C2D] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-[#A78BFA]" />
                <h3 className="text-base font-semibold text-[#E5ECF5]">Interactive Flame Graphs (d3-flame-graph)</h3>
              </div>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Click any stack frame to zoom in, search function names, and spot expensive CPU or async blocking paths.
              </p>
            </div>
            <Link to="/flame-graphs" className="inline-flex items-center gap-1.5 rounded-lg bg-[#A78BFA]/15 px-3 py-1.5 text-xs font-medium text-[#A78BFA] hover:bg-[#A78BFA]/25">
              Explore Flame Graphs <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <FlameGraphViewer flameTree={DEMO_FLAME_TREE} />
        </Reveal>

        {/* D + E: Differential Analysis & Distributed Tracing */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Reveal className="rounded-2xl border border-white/[0.08] bg-[#111C2D] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitCompare className="h-5 w-5 text-[#F5B85B]" />
                <h3 className="text-base font-semibold text-[#E5ECF5]">Differential Analysis (Commit A vs B)</h3>
              </div>
              <span className="rounded bg-[#F16D83]/15 px-2 py-0.5 text-[10px] font-semibold text-[#F16D83]">
                REGRESSED: serialize()
              </span>
            </div>
            <p className="mt-2 text-xs text-[#94A3B8]">
              Compare normalized CPU share between snapshots to catch regressions before they reach production.
            </p>
            <div className="mt-4 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={DEMO_DIFF}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="fn" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} unit="%" />
                  <Tooltip contentStyle={{ backgroundColor: "#080D18", borderColor: "rgba(255,255,255,0.1)", fontSize: 12 }} />
                  <Bar dataKey="a" name="Commit A" fill="#648CFF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="b" name="Commit B" fill="#F16D83" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 flex justify-end border-t border-white/[0.06] pt-3">
              <Link to="/differential" className="inline-flex items-center gap-1 text-xs font-medium text-[#F5B85B] hover:underline">
                Explore Differential Analysis <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>

          <Reveal className="rounded-2xl border border-white/[0.08] bg-[#111C2D] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitFork className="h-5 w-5 text-[#45D6C5]" />
                <h3 className="text-base font-semibold text-[#E5ECF5]">Distributed Request Tracing</h3>
              </div>
              <span className="font-mono text-[11px] text-[#8E9FB8]">Frontend → FastAPI → DB → HTTP</span>
            </div>
            <p className="mt-2 text-xs text-[#94A3B8]">
              Follow every request across services with parent-child waterfalls and slowest-span highlighting.
            </p>
            <div className="mt-4 space-y-2.5 rounded-xl border border-white/[0.06] bg-[#080D18] p-4 font-mono text-xs">
              {[
                { name: "GET /api/orders (FastAPI)", left: "0%", width: "100%", ms: "240 ms", color: "bg-[#45D6C5]" },
                { name: "└ SELECT * FROM orders (PostgreSQL)", left: "8%", width: "68%", ms: "164 ms (Slowest)", color: "bg-[#F5B85B]" },
                { name: "└ POST /v1/charge (External API)", left: "78%", width: "20%", ms: "48 ms", color: "bg-[#648CFF]" },
              ].map((sp) => (
                <div key={sp.name} className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#E5ECF5]">
                    <span>{sp.name}</span>
                    <span className="text-[#94A3B8]">{sp.ms}</span>
                  </div>
                  <div className="h-2.5 rounded bg-[#111C2D]">
                    <div className={`h-full rounded ${sp.color}`} style={{ marginLeft: sp.left, width: sp.width }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end border-t border-white/[0.06] pt-3">
              <Link to="/tracing" className="inline-flex items-center gap-1 text-xs font-medium text-[#45D6C5] hover:underline">
                Explore Distributed Tracing <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>
        </div>

        {/* F + G/H: Service Map, Alerts & AI Recommendations */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Reveal className="rounded-2xl border border-white/[0.08] bg-[#111C2D] p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Network className="h-5 w-5 text-[#648CFF]" />
                <h3 className="text-base font-semibold text-[#E5ECF5]">Application Service Map</h3>
              </div>
              <span className="text-[11px] text-[#8E9FB8]">Hover node to inspect</span>
            </div>
            <svg viewBox="0 0 360 175" className="mt-4 h-44 w-full rounded-xl border border-white/[0.06] bg-[#080D18]">
              <path d="M 125 80 C 180 80, 180 40, 220 40" fill="none" stroke="#F5B85B" strokeWidth="2" strokeDasharray="5 4">
                <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.2s" repeatCount="indefinite" />
              </path>
              <path d="M 125 90 C 180 90, 180 130, 220 130" fill="none" stroke="#45D6C5" strokeWidth="2" strokeDasharray="5 4">
                <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.2s" repeatCount="indefinite" />
              </path>
              {SERVICE_NODES.map((n) => (
                <g
                  key={n.id}
                  transform={`translate(${n.x - 45}, ${n.y - 18})`}
                  onMouseEnter={() => setHoveredNode(n)}
                  className="cursor-pointer"
                >
                  <rect
                    width="115"
                    height="36"
                    rx="8"
                    fill="#111C2D"
                    stroke={n.status === "degraded" ? "#F5B85B" : "#45D6C5"}
                    strokeWidth={hoveredNode.id === n.id ? 2 : 1.2}
                  />
                  <text x="10" y="22" className="fill-[#E5ECF5] text-[11px] font-medium">
                    {n.label}
                  </text>
                </g>
              ))}
            </svg>
            <div className="mt-3 flex items-center justify-between text-xs text-[#94A3B8]">
              <span>
                <strong className="text-[#E5ECF5]">{hoveredNode.label}</strong> · {hoveredNode.latency} · {hoveredNode.rps}
              </span>
              <Link to="/service-map" className="inline-flex items-center gap-1 font-medium text-[#648CFF] hover:underline">
                Explore <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>

          <Reveal className="rounded-2xl border border-white/[0.08] bg-[#111C2D] p-6 lg:col-span-7">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-[#F5B85B]" />
                  <h3 className="text-base font-semibold text-[#E5ECF5]">Intelligent Alerts</h3>
                </div>
                <div className="space-y-2 rounded-xl border border-white/[0.06] bg-[#080D18] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#F5B85B]">OPEN · Blocking Call</span>
                    <span className="text-[#94A3B8]">3x grouped</span>
                  </div>
                  <p className="text-[#94A3B8]">time.sleep() stalled loop 55ms → Acknowledged → Resolved</p>
                </div>
                <Link to="/incidents" className="inline-flex items-center gap-1 text-xs font-medium text-[#F5B85B] hover:underline">
                  Explore Alerts &amp; Incidents <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#A78BFA]" />
                  <h3 className="text-base font-semibold text-[#E5ECF5]">AI Recommendations</h3>
                </div>
                <div className="space-y-2 rounded-xl border border-white/[0.06] bg-[#080D18] p-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#45D6C5]/15 px-1.5 py-0.5 text-[10px] text-[#45D6C5]">CONFIRMED</span>
                    <span className="font-semibold text-[#E5ECF5]">async_tasks.py:45</span>
                  </div>
                  <p className="text-[#94A3B8]">Replace synchronous sleep with await asyncio.sleep().</p>
                </div>
                <Link to="/recommendations" className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:underline">
                  Explore Recommendations <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
