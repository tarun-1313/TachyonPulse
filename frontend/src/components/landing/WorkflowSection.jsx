import React, { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Cpu,
  Database,
  Flame,
  Globe,
  Monitor,
  Server,
  ShieldCheck,
} from "lucide-react";
import { Reveal } from "./MotionPrimitives";

const ARCH_NODES = {
  websites: {
    name: "Public Websites",
    badge: "External HTTP(S)",
    detail:
      "Checked directly by the FastAPI monitoring engine with DNS + NAT64 SSRF protection, TLS verification, and redirect validation.",
  },
  python_apps: {
    name: "Python Applications",
    badge: "FastAPI / ASGI / Localhost",
    detail:
      "Instrumented services running locally or on private LANs. Cloud backends never directly reach into arbitrary localhost processes.",
  },
  local_agent: {
    name: "Authenticated Local Monitoring Agent",
    badge: "X-Agent-Token",
    detail:
      "Runs alongside your Python app on localhost/LAN, collects OS threads, asyncio await chains, CPU/RSS metrics, and forwards them securely.",
  },
  backend: {
    name: "FastAPI Backend",
    badge: "REST + 2s WebSockets",
    detail:
      "Ingests monitoring checks, traces, and profiling samples, enforces Firebase/agent auth, and streams live updates over WebSockets.",
  },
  postgres: {
    name: "PostgreSQL Database",
    badge: "SQLAlchemy 2.x",
    detail:
      "Stores website check history, distributed trace spans, profiling sessions, snapshots, alerts, and deduplicated incidents.",
  },
  analysis: {
    name: "Profiling & Analysis Engine",
    badge: "Async-Aware + Diff",
    detail:
      "Builds folded flame graphs, computes Commit A vs Commit B CPU deltas, detects hung-process timeouts, and generates recommendations.",
  },
  dashboard: {
    name: "React Dashboard",
    badge: "Firebase-Protected UI",
    detail:
      "Interactive observability UI featuring d3-flame-graph, trace waterfalls, service maps, and exportable HTML performance reports.",
  },
};

export default function WorkflowSection() {
  const [selectedId, setSelectedId] = useState("local_agent");
  const activeNode = ARCH_NODES[selectedId];

  const cardClass = (id, accent) =>
    `w-full rounded-xl border p-4 text-left transition cursor-pointer ${
      selectedId === id
        ? `border-[#45D6C5] bg-[#18263A] shadow-lg shadow-black/40`
        : `border-white/[0.1] bg-[#080D18] hover:border-white/[0.25]`
    } ${accent || ""}`;

  return (
    <section
      id="architecture"
      className="border-b border-white/[0.06] bg-[#080D18] py-20"
    >
      <div id="workflow" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/25 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            System Architecture
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Interactive Observability Architecture
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
            Hover or click any component to inspect how telemetry flows securely from public endpoints and local Python processes to the dashboard.
          </p>
        </Reveal>

        <Reveal className="mt-12 rounded-2xl border border-white/[0.08] bg-[#111C2D]/90 p-6 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
            {/* Column 1: Sources */}
            <div className="space-y-4 lg:col-span-3">
              <button
                type="button"
                onMouseEnter={() => setSelectedId("websites")}
                onClick={() => setSelectedId("websites")}
                className={cardClass("websites")}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#45D6C5]">
                  <Globe className="h-4 w-4" /> Public Websites
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  SSRF-guarded HTTP(S) checks
                </p>
              </button>

              <button
                type="button"
                onMouseEnter={() => setSelectedId("python_apps")}
                onClick={() => setSelectedId("python_apps")}
                className={cardClass("python_apps")}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#A78BFA]">
                  <Cpu className="h-4 w-4" /> Python Applications
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  FastAPI, ASGI &amp; localhost services
                </p>
              </button>

              <button
                type="button"
                onMouseEnter={() => setSelectedId("local_agent")}
                onClick={() => setSelectedId("local_agent")}
                className={cardClass("local_agent")}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#45D6C5]">
                  <ShieldCheck className="h-4 w-4" /> Authenticated Local Agent
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Collects local process telemetry securely
                </p>
              </button>
            </div>

            {/* Animated Flow Arrow */}
            <div className="flex justify-center lg:col-span-1">
              <ArrowRight className="hidden h-6 w-6 animate-pulse text-[#45D6C5] lg:block" />
              <ArrowDown className="h-6 w-6 animate-pulse text-[#45D6C5] lg:hidden" />
            </div>

            {/* Column 2: FastAPI + PostgreSQL */}
            <div className="space-y-4 lg:col-span-3">
              <button
                type="button"
                onMouseEnter={() => setSelectedId("backend")}
                onClick={() => setSelectedId("backend")}
                className={cardClass("backend")}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#648CFF]">
                  <Server className="h-4 w-4" /> FastAPI Backend
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  REST Ingestion + 2s WebSocket Stream
                </p>
              </button>

              <div className="flex justify-center">
                <ArrowDown className="h-4 w-4 animate-pulse text-[#648CFF]" />
              </div>

              <button
                type="button"
                onMouseEnter={() => setSelectedId("postgres")}
                onClick={() => setSelectedId("postgres")}
                className={cardClass("postgres")}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#45D6C5]">
                  <Database className="h-4 w-4" /> PostgreSQL Database
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Checks, Traces, Snapshots &amp; Alerts
                </p>
              </button>
            </div>

            {/* Animated Flow Arrow */}
            <div className="flex justify-center lg:col-span-1">
              <ArrowRight className="hidden h-6 w-6 animate-pulse text-[#A78BFA] lg:block" />
              <ArrowDown className="h-6 w-6 animate-pulse text-[#A78BFA] lg:hidden" />
            </div>

            {/* Column 3: Analysis Engine & React Dashboard */}
            <div className="space-y-4 lg:col-span-4">
              <button
                type="button"
                onMouseEnter={() => setSelectedId("analysis")}
                onClick={() => setSelectedId("analysis")}
                className={cardClass("analysis")}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#A78BFA]">
                  <Flame className="h-4 w-4" /> Profiling &amp; Analysis Engine
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Flame Graphs, Differential Engine &amp; Recommendations
                </p>
              </button>

              <button
                type="button"
                onMouseEnter={() => setSelectedId("dashboard")}
                onClick={() => setSelectedId("dashboard")}
                className={cardClass("dashboard")}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#45D6C5]">
                  <Monitor className="h-4 w-4" /> React Dashboard
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Firebase-protected UI &amp; HTML Reports
                </p>
              </button>
            </div>
          </div>

          {/* Interactive Node Detail Bar */}
          <div className="mt-6 rounded-xl border border-[#45D6C5]/25 bg-[#080D18] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#E5ECF5]">
                {activeNode.name}
              </span>
              <span className="rounded-md border border-[#648CFF]/30 bg-[#648CFF]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#648CFF]">
                {activeNode.badge}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
              {activeNode.detail}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
