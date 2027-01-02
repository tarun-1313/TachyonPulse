import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Cpu,
  Database,
  Flame,
  Globe,
  Pause,
  Play,
  RotateCcw,
  Server,
  ShieldCheck,
  X,
} from "lucide-react";
import { MOTION_EASE } from "./MotionPrimitives";

const TOPOLOGY_NODES = [
  {
    id: "fastapi",
    name: "FastAPI Backend",
    short: "FastAPI Backend",
    type: "Central Application & API",
    status: "Healthy · 24 ms",
    color: "#45D6C5",
    x: 320,
    y: 205,
    isCentral: true,
    icon: Server,
    metrics: "148 req/s · 24 ms avg · HTTP 200",
    incoming: ["Website Monitor", "Authenticated Local Agent", "Python Profiler"],
    outgoing: ["PostgreSQL Database", "External API Service"],
    responsibility:
      "Core FastAPI service handling REST ingestion, auth validation, SSRF-guarded checks, and 2s WebSocket live updates.",
  },
  {
    id: "website-monitor",
    name: "Website Monitor",
    short: "Website Monitor",
    type: "HTTP(S) Probe Engine",
    status: "Online · 99.94%",
    color: "#45D6C5",
    x: 112,
    y: 122,
    icon: Globe,
    metrics: "99.94% uptime · 74 ms avg · SSRF Guarded",
    incoming: [],
    outgoing: ["FastAPI Backend"],
    responsibility:
      "Executes DNS + NAT64 SSRF-protected HTTP/HTTPS availability checks and records latency and status codes.",
  },
  {
    id: "local-agent",
    name: "Authenticated Local Agent",
    short: "Local Agent",
    type: "Host Telemetry Collector",
    status: "Connected · X-Agent-Token",
    color: "#45D6C5",
    x: 112,
    y: 292,
    icon: ShieldCheck,
    metrics: "PID 28360 · 18.4% CPU · 64 MB RSS",
    incoming: [],
    outgoing: ["FastAPI Backend"],
    responsibility:
      "Collects authorized localhost/LAN process metrics and streams local health and profiling payloads to the backend.",
  },
  {
    id: "python-profiler",
    name: "Python Profiler",
    short: "Python Profiler",
    type: "Async-Aware Sampler",
    status: "Active · 1.8 ms lag",
    color: "#A78BFA",
    x: 528,
    y: 122,
    icon: Flame,
    metrics: "6 OS threads · 1.8 ms loop delay · 4 Hz",
    incoming: ["FastAPI Backend"],
    outgoing: ["FastAPI Backend"],
    responsibility:
      "Captures OS thread stacks and asyncio coroutine await chains to detect blocking calls and CPU hotspots.",
  },
  {
    id: "postgres",
    name: "PostgreSQL Database",
    short: "PostgreSQL DB",
    type: "Persistent Telemetry Store",
    status: "Connected · 12.4 ms",
    color: "#648CFF",
    x: 528,
    y: 292,
    icon: Database,
    metrics: "12.4 ms query avg · Checks, Traces & Snapshots",
    incoming: ["FastAPI Backend"],
    outgoing: ["FastAPI Backend"],
    responsibility:
      "Stores website check history, distributed trace spans, profiling sessions, differential snapshots, and alerts.",
  },
  {
    id: "external-api",
    name: "External API Service",
    short: "External API",
    type: "Downstream HTTP Dependency",
    status: "200 OK · 40 ms",
    color: "#F5B85B",
    x: 320,
    y: 56,
    icon: Activity,
    metrics: "40 ms avg · 44 req/s · 0.2% errors",
    incoming: ["FastAPI Backend"],
    outgoing: [],
    responsibility:
      "Represents observed downstream HTTP dependencies tracked via distributed request tracing spans.",
  },
];

const TOPOLOGY_EDGES = [
  { id: "edge-web", from: "website-monitor", to: "fastapi", color: "#45D6C5", label: "HTTP Monitoring" },
  { id: "edge-agent", from: "local-agent", to: "fastapi", color: "#45D6C5", label: "Agent Telemetry" },
  { id: "edge-prof", from: "fastapi", to: "python-profiler", color: "#A78BFA", label: "Profiling & WS", dashed: true },
  { id: "edge-pg", from: "fastapi", to: "postgres", color: "#648CFF", label: "Database Queries" },
  { id: "edge-ext", from: "fastapi", to: "external-api", color: "#F5B85B", label: "Observed HTTP" },
];

export default function HeroTopology({ onResetPerspective }) {
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [isPaused, setIsPaused] = useState(false);

  const focusedId = selectedId || hoveredId;
  const selectedNode = TOPOLOGY_NODES.find((n) => n.id === selectedId) || null;
  const hoveredNode = TOPOLOGY_NODES.find((n) => n.id === hoveredId) || null;

  const isEdgeHighlighted = (edge) =>
    !focusedId || edge.from === focusedId || edge.to === focusedId;

  const isNodeDimmed = (nodeId) => {
    if (!focusedId || nodeId === focusedId) return false;
    return !TOPOLOGY_EDGES.some(
      (e) =>
        (e.from === focusedId && e.to === nodeId) ||
        (e.to === focusedId && e.from === nodeId)
    );
  };

  const handleReset = () => {
    setSelectedId(null);
    setHoveredId(null);
    setIsPaused(false);
    onResetPerspective?.();
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111C2D]/90 p-3.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl">
      {/* Top Control Bar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#45D6C5]" />
          <span className="font-mono text-[11px] font-semibold text-[#E5ECF5]">
            Application Dependency Topology
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? "Resume Animation" : "Pause Animation"}
            className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#080D18] px-2 py-1 text-[10px] font-medium text-[#E5ECF5] transition hover:border-[#45D6C5]/40"
          >
            {isPaused ? <Play className="h-3 w-3 text-[#45D6C5]" /> : <Pause className="h-3 w-3 text-[#94A3B8]" />}
            {isPaused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset View"
            className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#080D18] px-2 py-1 text-[10px] font-medium text-[#E5ECF5] transition hover:border-[#648CFF]/40"
          >
            <RotateCcw className="h-3 w-3 text-[#648CFF]" />
            Reset View
          </button>
          <span className="rounded-md border border-[#648CFF]/30 bg-[#648CFF]/10 px-2 py-1 text-[10px] font-medium text-[#648CFF]">
            Illustrative Demo
          </span>
        </div>
      </div>

      {/* Hover Tooltip Bar (Fixed height so layout never shifts) */}
      <div className="mb-2 flex min-h-[26px] items-center justify-between rounded-lg bg-[#080D18]/80 px-3 py-1 text-[11px]">
        {hoveredNode ? (
          <span className="truncate text-[#E5ECF5]">
            <strong style={{ color: hoveredNode.color }}>{hoveredNode.name}</strong>
            {" · "}
            <span className="text-[#94A3B8]">{hoveredNode.type}</span>
            {" · "}
            <span className="font-mono text-[#45D6C5]">{hoveredNode.status}</span>
          </span>
        ) : (
          <span className="text-[#94A3B8]">
            Hover a node to trace paths, or click any node to inspect metrics
          </span>
        )}
      </div>

      {/* Balanced Radial SVG Topology */}
      <div className="relative overflow-hidden rounded-xl border border-white/[0.06] bg-[#080D18]">
        <svg viewBox="0 0 640 360" className="h-auto w-full select-none">
          <defs>
            <radialGradient id="centralGlow" cx="50%" cy="55%" r="48%">
              <stop offset="0%" stopColor="#45D6C5" stopOpacity="0.18" />
              <stop offset="60%" stopColor="#648CFF" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#080D18" stopOpacity="0" />
            </radialGradient>
            <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#45D6C5" />
            </marker>
            <marker id="arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#648CFF" />
            </marker>
            <marker id="arrow-violet" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#A78BFA" />
            </marker>
            <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#F5B85B" />
            </marker>
          </defs>

          <rect width="640" height="360" fill="url(#centralGlow)" />

          {/* Directional Connection Paths + Animated Data Particles */}
          {TOPOLOGY_EDGES.map((edge, idx) => {
            const fromNode = TOPOLOGY_NODES.find((n) => n.id === edge.from);
            const toNode = TOPOLOGY_NODES.find((n) => n.id === edge.to);
            const highlighted = isEdgeHighlighted(edge);
            const marker =
              edge.color === "#45D6C5"
                ? "url(#arrow-cyan)"
                : edge.color === "#648CFF"
                ? "url(#arrow-blue)"
                : edge.color === "#A78BFA"
                ? "url(#arrow-violet)"
                : "url(#arrow-amber)";
            const pathD = `M ${fromNode.x} ${fromNode.y} L ${toNode.x} ${toNode.y}`;

            return (
              <g
                key={edge.id}
                style={{ opacity: highlighted ? 1 : 0.2, transition: "opacity 200ms" }}
              >
                <path
                  id={edge.id}
                  d={pathD}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth={highlighted && focusedId ? 2.4 : 1.5}
                  strokeOpacity={0.65}
                  strokeDasharray={edge.dashed ? "5 4" : undefined}
                  markerEnd={marker}
                />
                {!isPaused && (
                  <circle r="3.2" fill={edge.color}>
                    <animateMotion dur={`${2 + idx * 0.25}s`} repeatCount="indefinite">
                      <mpath href={`#${edge.id}`} />
                    </animateMotion>
                  </circle>
                )}
              </g>
            );
          })}

          {/* Topology Nodes */}
          {TOPOLOGY_NODES.map((node) => {
            const dimmed = isNodeDimmed(node.id);
            const isSelected = selectedId === node.id || hoveredId === node.id;
            const w = node.isCentral ? 168 : 146;
            const h = node.isCentral ? 64 : 54;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x - w / 2}, ${node.y - h / 2})`}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setSelectedId(selectedId === node.id ? null : node.id)}
                className="cursor-pointer"
                style={{ opacity: dimmed ? 0.3 : 1, transition: "opacity 200ms" }}
              >
                <rect
                  width={w}
                  height={h}
                  rx="12"
                  fill={isSelected ? "#18263A" : "#111C2D"}
                  stroke={isSelected ? "#45D6C5" : node.color}
                  strokeWidth={node.isCentral || isSelected ? "2" : "1.25"}
                />
                <circle cx="14" cy="18" r="4" fill={node.color} />
                <text
                  x="24"
                  y="22"
                  className="fill-[#E5ECF5] font-sans text-[11px] font-semibold"
                >
                  {node.short}
                </text>
                <text
                  x="14"
                  y={node.isCentral ? "44" : "39"}
                  className="fill-[#94A3B8] font-mono text-[9.5px]"
                >
                  {node.status}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Detail Panel (Appears cleanly below SVG without covering nodes) */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            key={selectedNode.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className="mt-3 rounded-xl border border-[#45D6C5]/35 bg-[#080D18] p-3.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2 border-b border-white/[0.07] pb-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#45D6C5]">
                  {selectedNode.type} (Illustrative Demo)
                </span>
                <h3 className="text-sm font-bold text-[#E5ECF5]">
                  {selectedNode.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close node details"
                className="rounded-md border border-white/[0.1] p-1 text-[#94A3B8] hover:text-[#E5ECF5]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#94A3B8]">
              {selectedNode.responsibility}
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2 font-mono text-[10px] sm:grid-cols-3">
              <div className="rounded-lg border border-white/[0.06] bg-[#111C2D] p-2">
                <span className="text-[#94A3B8]">Metrics:</span>{" "}
                <span className="text-[#45D6C5]">{selectedNode.metrics}</span>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-[#111C2D] p-2">
                <span className="text-[#94A3B8]">Incoming:</span>{" "}
                <span className="text-[#E5ECF5]">
                  {selectedNode.incoming.length ? selectedNode.incoming.join(", ") : "None"}
                </span>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-[#111C2D] p-2">
                <span className="text-[#94A3B8]">Outgoing:</span>{" "}
                <span className="text-[#E5ECF5]">
                  {selectedNode.outgoing.length ? selectedNode.outgoing.join(", ") : "None"}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Non-overlapping Live Telemetry Strip */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "CPU (Demo)", val: "18.4%", icon: Cpu, color: "text-[#45D6C5]" },
          { label: "RSS Mem (Demo)", val: "64 MB", icon: Activity, color: "text-[#A78BFA]" },
          { label: "Loop Delay (Demo)", val: "1.8 ms", icon: Flame, color: "text-[#648CFF]" },
          { label: "Availability (Demo)", val: "99.94%", icon: Globe, color: "text-[#45D6C5]" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#080D18]/90 px-2.5 py-2"
            >
              <div>
                <p className="text-[10px] text-[#94A3B8]">{item.label}</p>
                <p className={`font-mono text-xs font-semibold ${item.color}`}>
                  {item.val}
                </p>
              </div>
              <Icon className={`h-3.5 w-3.5 ${item.color}`} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
