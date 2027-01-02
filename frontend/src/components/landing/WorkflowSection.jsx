import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Cpu, Database, Flame, Globe, Monitor, Server, ShieldCheck, X } from "lucide-react";
import { MOTION_EASE, Reveal } from "./MotionPrimitives";

const NODES = [
  {
    id: "websites",
    name: "Public Websites",
    short: "HTTP(S) Targets",
    icon: Globe,
    color: "#45D6C5",
    x: 40,
    y: 42,
    tech: "HTTPX, DNS Resolver, NAT64 SSRF Guard",
    responsibility: "External HTTP/HTTPS availability checks, response-time measurement, and TLS/redirect validation.",
    inputs: "Registered public URLs and check intervals",
    outputs: "HTTP status codes, latency ms, and error classifications",
    connections: ["backend"],
  },
  {
    id: "python_apps",
    name: "Python Applications",
    short: "FastAPI / ASGI",
    icon: Cpu,
    color: "#A78BFA",
    x: 40,
    y: 162,
    tech: "FastAPI, asyncio, sitecustomize.py, apm_tracer.py",
    responsibility: "Target Python services emitting CPU/memory telemetry, thread & asyncio coroutine stacks, and request spans.",
    inputs: "Incoming HTTP requests and workload executions",
    outputs: "Process metrics, stack frames, and blocking-call events",
    connections: ["local_agent"],
  },
  {
    id: "local_agent",
    name: "Authenticated Local Agent",
    short: "X-Agent-Token",
    icon: ShieldCheck,
    color: "#45D6C5",
    x: 40,
    y: 282,
    tech: "Python psutil, agent/local_agent.py",
    responsibility: "Collects authorized local process & localhost/LAN telemetry on the host machine and forwards it securely.",
    inputs: "Local Python process stats & localhost health probes",
    outputs: "Authenticated REST telemetry payloads to FastAPI Backend",
    connections: ["python_apps", "backend"],
  },
  {
    id: "backend",
    name: "FastAPI Backend",
    short: "REST + WebSockets",
    icon: Server,
    color: "#648CFF",
    x: 330,
    y: 162,
    tech: "FastAPI, Pydantic, ws_manager.py, Firebase Auth",
    responsibility: "Validates agent/user auth, runs SSRF-guarded website checks, ingests telemetry, and streams 2s WebSocket updates.",
    inputs: "Public website responses, agent payloads, dashboard queries",
    outputs: "Normalized DB writes, REST responses, live WebSocket frames",
    connections: ["websites", "local_agent", "postgres", "analysis", "dashboard"],
  },
  {
    id: "postgres",
    name: "PostgreSQL Database",
    short: "Persistent Store",
    icon: Database,
    color: "#45D6C5",
    x: 330,
    y: 300,
    tech: "PostgreSQL, SQLAlchemy 2.x, psycopg",
    responsibility: "Persists website check history, profiling sessions, stack samples, traces, snapshots, alerts, and incidents.",
    inputs: "Structured ORM inserts/queries from FastAPI Backend",
    outputs: "Historical telemetry records (never directly exposed to browser)",
    connections: ["backend"],
  },
  {
    id: "analysis",
    name: "Profiling & Analysis Engine",
    short: "Async + Diff + AI",
    icon: Flame,
    color: "#A78BFA",
    x: 620,
    y: 62,
    tech: "flamegraph_service.py, differential_service.py, apm_service.py",
    responsibility: "Builds folded flame graphs, compares Commit A vs B CPU shares, detects hung processes, and generates recommendations.",
    inputs: "Collected stack samples, trace spans, and profiling snapshots",
    outputs: "Folded trees, regression diffs, hung dumps, and recommendations",
    connections: ["backend", "dashboard"],
  },
  {
    id: "dashboard",
    name: "React Dashboard",
    short: "Observability UI",
    icon: Monitor,
    color: "#45D6C5",
    x: 620,
    y: 232,
    tech: "React 18, Vite, Recharts, d3-flame-graph",
    responsibility: "Renders Website Monitoring, Python Profiler, Flame Graphs, Distributed Tracing, Service Map, Alerts, and HTML Reports.",
    inputs: "REST API responses (blue) and 2s live WebSocket stream (violet)",
    outputs: "Interactive visual diagnostics and exportable HTML reports",
    connections: ["backend", "analysis"],
  },
];

const EDGES = [
  { id: "e-web-be", from: "websites", to: "backend", path: "M 220 77 C 275 77, 275 182, 330 182", color: "#45D6C5", label: "Website Monitoring", kind: "monitoring" },
  { id: "e-app-ag", from: "python_apps", to: "local_agent", path: "M 130 232 L 130 282", color: "#45D6C5", label: "Local Instrumentation", kind: "agent", bidir: true },
  { id: "e-ag-be", from: "local_agent", to: "backend", path: "M 220 317 C 275 317, 275 208, 330 208", color: "#45D6C5", label: "Agent Telemetry", kind: "agent" },
  { id: "e-be-pg", from: "backend", to: "postgres", path: "M 420 232 L 420 300", color: "#648CFF", label: "Database Storage", kind: "db", bidir: true },
  { id: "e-be-an", from: "backend", to: "analysis", path: "M 510 182 C 565 182, 565 97, 620 97", color: "#A78BFA", label: "Profiling & Analysis", kind: "analysis", bidir: true },
  { id: "e-be-ui-rest", from: "backend", to: "dashboard", path: "M 510 205 C 565 205, 565 255, 620 255", color: "#648CFF", label: "REST API", kind: "rest" },
  { id: "e-be-ui-ws", from: "backend", to: "dashboard", path: "M 510 220 C 565 220, 565 282, 620 282", color: "#A78BFA", label: "2s WebSocket Stream", kind: "ws", dashed: true },
];

const LEGEND = [
  { label: "Website Monitoring", color: "#45D6C5" },
  { label: "Agent Telemetry", color: "#45D6C5" },
  { label: "REST API", color: "#648CFF" },
  { label: "WebSocket Stream", color: "#A78BFA", dashed: true },
  { label: "Database Storage", color: "#648CFF" },
  { label: "Profiling & Analysis", color: "#A78BFA" },
];

export default function WorkflowSection() {
  const [hoveredId, setHoveredId] = useState(null);
  const [zoomedId, setZoomedId] = useState(null);

  const focusedId = zoomedId || hoveredId;
  const zoomedNode = NODES.find((n) => n.id === zoomedId) || null;
  const hoveredNode = NODES.find((n) => n.id === hoveredId) || null;

  const isEdgeActive = (edge) =>
    !focusedId || edge.from === focusedId || edge.to === focusedId;

  const isNodeDimmed = (nodeId) => {
    if (!focusedId) return false;
    if (nodeId === focusedId) return false;
    const focusNode = NODES.find((n) => n.id === focusedId);
    return !focusNode?.connections.includes(nodeId);
  };

  // Compute subtle camera transform centered on zoomed node
  const getCameraTransform = () => {
    if (!zoomedNode) return { scale: 1, x: 0, y: 0 };
    const cx = zoomedNode.x + 90;
    const cy = zoomedNode.y + 35;
    return {
      scale: 1.12,
      x: (420 - cx) * 0.16,
      y: (190 - cy) * 0.16,
    };
  };

  const cam = getCameraTransform();

  return (
    <section
      id="architecture"
      className="border-b border-white/[0.06] bg-[#080D18] py-20"
    >
      <div id="workflow" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/25 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            Interactive System Architecture
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            How Telemetry Flows Through TachyonPulse
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
            Hover any component to illuminate its data paths, or click to zoom in and inspect its inputs, outputs, and runtime responsibilities.
          </p>
        </Reveal>

        <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#111C2D]/90 p-5 sm:p-6">
          {/* Top Controls + Hover Tooltip */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-3">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              {zoomedNode ? (
                <button
                  type="button"
                  onClick={() => setZoomedId(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#45D6C5]/40 bg-[#45D6C5]/10 px-3 py-1.5 text-xs font-semibold text-[#45D6C5] hover:bg-[#45D6C5]/20"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Full Architecture
                </button>
              ) : (
                <span>
                  {hoveredNode
                    ? `${hoveredNode.name}: ${hoveredNode.short}`
                    : "Click any architecture node to zoom in and inspect"}
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] text-[#648CFF]">
              Localhost profiling runs via Authenticated Local Agent (X-Agent-Token)
            </span>
          </div>

          {/* Interactive SVG Architecture Map (Desktop/Tablet) */}
          <div className="hidden overflow-hidden rounded-xl border border-white/[0.06] bg-[#080D18] md:block">
            <motion.svg
              viewBox="0 0 840 385"
              className="h-[370px] w-full"
              animate={{ scale: cam.scale, x: cam.x, y: cam.y }}
              transition={{ duration: 0.35, ease: MOTION_EASE }}
            >
              {/* Directional Edges + Glowing Animated Particles */}
              {EDGES.map((edge) => {
                const active = isEdgeActive(edge);
                return (
                  <g key={edge.id} style={{ opacity: active ? 1 : 0.16, transition: "opacity 220ms" }}>
                    <path
                      id={edge.id}
                      d={edge.path}
                      fill="none"
                      stroke={edge.color}
                      strokeWidth={active && focusedId ? 2.4 : 1.7}
                      strokeDasharray={edge.dashed ? "6 4" : undefined}
                      strokeOpacity={active ? 0.75 : 0.35}
                    />
                    <circle r="3.2" fill={edge.color}>
                      <animateMotion dur={edge.kind === "ws" ? "1.6s" : "2.4s"} repeatCount="indefinite">
                        <mpath href={`#${edge.id}`} />
                      </animateMotion>
                    </circle>
                  </g>
                );
              })}

              {/* 7 Architecture Nodes */}
              {NODES.map((node) => {
                const dimmed = isNodeDimmed(node.id);
                const isSelected = zoomedId === node.id || hoveredId === node.id;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x},${node.y})`}
                    onMouseEnter={() => setHoveredId(node.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => setZoomedId(zoomedId === node.id ? null : node.id)}
                    className="cursor-pointer"
                    style={{ opacity: dimmed ? 0.28 : 1, transition: "opacity 220ms" }}
                  >
                    <rect
                      width="180"
                      height="70"
                      rx="12"
                      fill={isSelected ? "#18263A" : "#111C2D"}
                      stroke={isSelected ? "#45D6C5" : node.color}
                      strokeWidth={isSelected ? "2.2" : "1.2"}
                    />
                    <text x="16" y="30" className="fill-[#E5ECF5] text-[13px] font-semibold">
                      {node.name}
                    </text>
                    <text x="16" y="50" className="fill-[#94A3B8] font-mono text-[11px]">
                      {node.short}
                    </text>
                  </g>
                );
              })}
            </motion.svg>
          </div>

          {/* Mobile Compact Node List */}
          <div className="grid grid-cols-1 gap-2.5 md:hidden">
            {NODES.map((node) => {
              const Icon = node.icon;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setZoomedId(zoomedId === node.id ? null : node.id)}
                  className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                    zoomedId === node.id
                      ? "border-[#45D6C5] bg-[#18263A]"
                      : "border-white/[0.08] bg-[#080D18]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#E5ECF5]">
                    <Icon className="h-4 w-4" style={{ color: node.color }} />
                    {node.name}
                  </span>
                  <span className="font-mono text-[10px] text-[#94A3B8]">{node.short}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Inspection Panel when a Node is Clicked */}
          <AnimatePresence>
            {zoomedNode && (
              <motion.div
                key={zoomedNode.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.25 }}
                className="mt-5 rounded-xl border border-[#45D6C5]/35 bg-[#080D18] p-5"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-3">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#45D6C5]">
                      Component Inspector
                    </span>
                    <h3 className="mt-0.5 text-base font-bold text-[#E5ECF5]">
                      {zoomedNode.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZoomedId(null)}
                    aria-label="Close component inspector"
                    className="rounded-lg border border-white/[0.1] p-1.5 text-[#94A3B8] hover:text-[#E5ECF5]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="font-semibold text-[#E5ECF5]">Responsibility</p>
                    <p className="mt-1 leading-relaxed text-[#94A3B8]">{zoomedNode.responsibility}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#E5ECF5]">Technologies Used</p>
                    <p className="mt-1 font-mono text-[#648CFF]">{zoomedNode.tech}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#E5ECF5]">Input &rarr; Output Data</p>
                    <p className="mt-1 text-[#94A3B8]">
                      <strong className="text-[#E5ECF5]">In:</strong> {zoomedNode.inputs}
                    </p>
                    <p className="mt-1 text-[#94A3B8]">
                      <strong className="text-[#45D6C5]">Out:</strong> {zoomedNode.outputs}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#E5ECF5]">Connected Components</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {zoomedNode.connections.map((cid) => {
                        const target = NODES.find((n) => n.id === cid);
                        return (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => setZoomedId(cid)}
                            className="rounded-md border border-white/[0.12] bg-[#111C2D] px-2 py-0.5 text-[11px] text-[#45D6C5] hover:border-[#45D6C5]/50"
                          >
                            {target?.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 6. Architecture Legend */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.06] pt-4 text-[11px] text-[#94A3B8]">
            {LEGEND.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-2">
                <span
                  className="inline-block h-0.5 w-5"
                  style={{
                    backgroundColor: item.dashed ? "transparent" : item.color,
                    borderTop: item.dashed ? `2px dashed ${item.color}` : undefined,
                  }}
                />
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
