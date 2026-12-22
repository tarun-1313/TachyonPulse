import React, { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Flame, Layers, RotateCcw } from "lucide-react";
import {
  InteractiveGlowCard,
  MOTION_EASE,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

const FLAME_FRAMES = [
  {
    id: "task1",
    row: 0,
    width: "w-8/12",
    label: "[async] Task-1",
    samples: 791,
    pct: "70.0%",
    color: "bg-cyan-300 hover:bg-cyan-200",
    chain: ["task1", "process_req", "db_query"],
  },
  {
    id: "main",
    row: 0,
    width: "w-4/12",
    label: "[thread] Main",
    samples: 339,
    pct: "30.0%",
    color: "bg-teal-300 hover:bg-teal-200",
    chain: ["main", "run_once", "poll"],
  },
  {
    id: "process_req",
    row: 1,
    width: "w-5/12",
    label: "process_request",
    samples: 497,
    pct: "44.0%",
    color: "bg-sky-300 hover:bg-sky-200",
    chain: ["task1", "process_req", "db_query"],
  },
  {
    id: "cache_get",
    row: 1,
    width: "w-3/12",
    label: "cache_get",
    samples: 294,
    pct: "26.0%",
    color: "bg-emerald-300 hover:bg-emerald-200",
    chain: ["task1", "cache_get"],
  },
  {
    id: "run_once",
    row: 1,
    width: "w-4/12",
    label: "_run_once",
    samples: 339,
    pct: "30.0%",
    color: "bg-indigo-300 hover:bg-indigo-200",
    chain: ["main", "run_once", "poll"],
  },
  {
    id: "db_query",
    row: 2,
    width: "w-5/12",
    label: "database_query",
    samples: 497,
    pct: "44.0%",
    color: "bg-rose-300 hover:bg-rose-200",
    chain: ["task1", "process_req", "db_query"],
  },
  {
    id: "spacer",
    row: 2,
    width: "w-3/12",
    label: "",
    samples: 0,
    pct: "",
    color: "bg-transparent pointer-events-none",
    chain: [],
  },
  {
    id: "poll",
    row: 2,
    width: "w-4/12",
    label: "select.poll",
    samples: 339,
    pct: "30.0%",
    color: "bg-amber-300 hover:bg-amber-200",
    chain: ["main", "run_once", "poll"],
  },
];

export default function PythonProfilingSection() {
  const [activeFrame, setActiveFrame] = useState(null);
  const [zoomedFrame, setZoomedFrame] = useState(null);

  const selected = zoomedFrame || activeFrame;

  return (
    <section
      id="python-profiling"
      className="border-b border-slate-800/70 bg-gradient-to-b from-[#080E1A] via-[#060B14] to-[#080E1A] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-teal-500/25 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
            Python Deep Dive
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Go Beyond the Surface of Your Python Applications.
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Understand how your Python application executes, where it spends its
            resources, and what may be affecting its responsiveness.
          </p>
        </Reveal>

        <StaggerContainer className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 1. Async-Aware Stack Inspection */}
          <StaggerItem>
            <InteractiveGlowCard className="h-full p-6" tilt={false}>
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                    <Layers className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">
                    Async-Aware Stack Inspection
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    Combines OS thread stacks with recursive asyncio coroutine
                    await-chain walking so suspended tasks remain traceable.
                  </p>
                </div>

                <pre className="mt-5 overflow-x-auto rounded-xl border border-slate-800 bg-[#060B14] p-3.5 font-mono text-[11px] leading-relaxed text-cyan-300">
                  {`request_handler()
  └─ process_request()
      └─ fetch_data()
          └─ await database_query()
              └─ await connection.execute()`}
                </pre>
              </div>
            </InteractiveGlowCard>
          </StaggerItem>

          {/* 2. Interactive Flame Graph Analysis */}
          <StaggerItem>
            <InteractiveGlowCard className="h-full p-6" tilt={false}>
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
                      <Flame className="h-5 w-5" />
                    </div>
                    <span className="rounded-md border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                      Demo Samples
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">
                    Flame Graph Analysis
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    Hover or click a stack block to highlight its call path.
                    Collected samples are aggregated into interactive folded
                    stacks.
                  </p>
                </div>

                <div className="mt-5 rounded-xl border border-slate-800 bg-[#060B14] p-3.5">
                  <div className="mb-2 flex items-center justify-between text-[10px]">
                    <span className="font-mono text-slate-400">
                      {selected
                        ? `${selected.label} · ${selected.samples} samples (${selected.pct})`
                        : "Hover or click a frame"}
                    </span>
                    {zoomedFrame && (
                      <button
                        type="button"
                        onClick={() => setZoomedFrame(null)}
                        className="inline-flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 text-[9px] text-cyan-300 hover:bg-slate-800"
                      >
                        <RotateCcw className="h-2.5 w-2.5" />
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5 font-mono text-[10px] font-semibold text-slate-950">
                    {[0, 1, 2].map((rowIdx) => (
                      <div key={rowIdx} className="flex gap-1">
                        {FLAME_FRAMES.filter((f) => f.row === rowIdx).map(
                          (frame) => {
                            if (!frame.label) {
                              return (
                                <div
                                  key={frame.id}
                                  className={`${frame.width} rounded px-2 py-1`}
                                />
                              );
                            }
                            const isInChain =
                              !selected || selected.chain.includes(frame.id);
                            return (
                              <motion.button
                                key={frame.id}
                                type="button"
                                onMouseEnter={() => setActiveFrame(frame)}
                                onMouseLeave={() => setActiveFrame(null)}
                                onClick={() =>
                                  setZoomedFrame(
                                    zoomedFrame?.id === frame.id ? null : frame
                                  )
                                }
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                transition={{ duration: 0.15, ease: MOTION_EASE }}
                                className={`${frame.width} truncate rounded px-2 py-1 text-left transition-opacity duration-150 ${frame.color} ${
                                  isInChain ? "opacity-100" : "opacity-35"
                                } ${
                                  zoomedFrame?.id === frame.id
                                    ? "ring-2 ring-white"
                                    : ""
                                }`}
                              >
                                {frame.label}
                              </motion.button>
                            );
                          }
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </InteractiveGlowCard>
          </StaggerItem>

          {/* 3. Blocking Operation Investigation */}
          <StaggerItem>
            <InteractiveGlowCard
              className="h-full p-6"
              glowColor="rgba(245, 158, 11, 0.14)"
              tilt={false}
            >
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-medium text-rose-300">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                      Detected
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">
                    Blocking Operation Investigation
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    Identifies synchronous stalls inside async routes. Exact
                    source location depends on available instrumentation and
                    profiling data.
                  </p>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-[#060B14] p-3.5 text-[11px]">
                  <div>
                    <dt className="text-slate-500">Function</dt>
                    <dd className="font-mono text-white">
                      hidden_blocking_route
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Blocking Call</dt>
                    <dd className="font-mono text-amber-300">time.sleep</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Source Location</dt>
                    <dd className="font-mono text-slate-300">app.py:20</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Event-Loop Delay</dt>
                    <dd className="font-mono text-rose-300">
                      ~50 ms (Detected)
                    </dd>
                  </div>
                </dl>
              </div>
            </InteractiveGlowCard>
          </StaggerItem>
        </StaggerContainer>
      </div>
    </section>
  );
}
