import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Cpu,
  Flame,
  GitFork,
  Sparkles,
} from "lucide-react";
import { Reveal } from "./MotionPrimitives";

const STORY_STEPS = [
  {
    step: 1,
    title: "Request becomes slow",
    short: "p95 Latency Spike",
    icon: Activity,
    color: "#F5B85B",
    summary: "Synthetic & real-request monitoring detects POST /api/checkout jumping from 42 ms to 218 ms.",
    visual: {
      label: "HTTP Monitor · Latency Alert",
      code: "POST /api/checkout  218.0 ms (baseline: 42 ms) · HTTP 200",
    },
  },
  {
    step: 2,
    title: "Distributed tracing highlights slow span",
    short: "Span Waterfall",
    icon: GitFork,
    color: "#648CFF",
    summary: "Parent-child trace context isolates an 88.2 ms PostgreSQL query and a 55.4 ms internal stall.",
    visual: {
      label: "Trace ID: tr_8c7af1adb5",
      code: "└ SELECT * FROM orders (postgres-orders)  88.2 ms [61% of trace]",
    },
  },
  {
    step: 3,
    title: "Python profiling identifies expensive functions",
    short: "CPU & Memory Sample",
    icon: Cpu,
    color: "#A78BFA",
    summary: "In-process & agent sampling attributes 38% CPU share to serialize_orders() on PID 28360.",
    visual: {
      label: "Async-Aware Profiler · PID 28360",
      code: "serialize_orders()  38.0% CPU share · RSS 68.4 MB · 6 OS Threads",
    },
  },
  {
    step: 4,
    title: "Flame Graph reveals call hierarchy",
    short: "Folded Stack Zoom",
    icon: Flame,
    color: "#45D6C5",
    summary: "Interactive d3-flame-graph exposes the exact coroutine await chain leading into the bottleneck.",
    visual: {
      label: "Folded Stack Frame",
      code: "root ; uvicorn.run ; [async] Task-10 ; fetch_orders ; time.sleep:51",
    },
  },
  {
    step: 5,
    title: "Event-loop monitoring detects blocking",
    short: "Loop Delay Guard",
    icon: AlertTriangle,
    color: "#F16D83",
    summary: "Event-loop delay jumps from 1.8 ms to 55.4 ms because a synchronous call blocked the asyncio thread.",
    visual: {
      label: "Blocking Detector",
      code: "Synchronous time.sleep() in async def run_blocking_workload (+55.4 ms stall)",
    },
  },
  {
    step: 6,
    title: "Evidence-backed recommendation",
    short: "Root-Cause Guidance",
    icon: Sparkles,
    color: "#45D6C5",
    summary: "TachyonPulse correlates trace, flame graph, and source line into an actionable fix recommendation.",
    visual: {
      label: "async_tasks.py:45 · Confirmed",
      code: "Replace time.sleep() with await asyncio.sleep() or asyncio.to_thread().",
    },
  },
];

export default function PerformanceStorySection() {
  const [activeStep, setActiveStep] = useState(0);
  const current = STORY_STEPS[activeStep];
  const CurrentIcon = current.icon;

  return (
    <section
      id="performance-story"
      className="border-b border-white/[0.06] bg-[#080D18] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#45D6C5]/25 bg-[#45D6C5]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#45D6C5]">
            Diagnostic Workflow
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            From Performance Problem to Root Cause.
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
            Click any stage to see how TachyonPulse connects slow requests to exact Python source lines.
          </p>
        </Reveal>

        {/* Connected 6-Step Timeline */}
        <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {STORY_STEPS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeStep;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`group relative flex flex-col items-start rounded-xl border p-4 text-left transition ${
                  isActive
                    ? "border-[#45D6C5]/50 bg-[#18263A] shadow-lg shadow-black/40"
                    : "border-white/[0.07] bg-[#111C2D]/80 hover:border-white/[0.18] hover:bg-[#111C2D]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#080D18]"
                    style={{ color: item.color }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-[11px] text-[#94A3B8]">
                    0{item.step}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold text-[#E5ECF5]">
                  {item.title}
                </p>
                <p className="mt-1 text-[11px] text-[#94A3B8]">{item.short}</p>
              </button>
            );
          })}
        </div>

        {/* Active Step Visual Inspection Panel */}
        <motion.div
          key={current.step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mt-6 rounded-2xl border border-white/[0.08] bg-[#111C2D] p-5 sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#080D18]"
                style={{ color: current.color }}
              >
                <CurrentIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#45D6C5]">
                  Step {current.step} of 6 &middot; {current.short}
                </p>
                <h3 className="mt-1 text-base font-semibold text-[#E5ECF5]">
                  {current.title}
                </h3>
                <p className="mt-1 text-sm text-[#94A3B8]">{current.summary}</p>
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#080D18] px-4 py-3 font-mono text-xs lg:min-w-[420px]">
              <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                {current.visual.label} (Illustrative Demo)
              </p>
              <p className="mt-1.5 text-[#45D6C5]">{current.visual.code}</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
