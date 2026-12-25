import React, { lazy } from "react";
import { AlertTriangle, Cpu, Layers } from "lucide-react";
import {
  InteractiveGlowCard,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";
import Canvas3DWrapper from "./charts3d/Canvas3DWrapper";
import { FlameGraph2DFallback } from "./charts3d/Fallbacks2D";

const FlameGraph3D = lazy(() => import("./charts3d/FlameGraph3D"));

export default function PythonProfilingSection() {
  return (
    <section
      id="python-profiling"
      className="border-b border-slate-800/70 bg-gradient-to-b from-[#080E1A] via-[#060B14] to-[#080E1A] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-teal-500/25 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
            Python Deep Dive &amp; 3D Flame Graph
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Go Beyond the Surface of Your Python Applications.
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Understand how your Python application executes, where it spends its
            resources, and what may be affecting its responsiveness.
          </p>
        </Reveal>

        {/* Top 3 Technical Blocks */}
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

          {/* 2. Floating Thread-Stack & Process Telemetry */}
          <StaggerItem>
            <InteractiveGlowCard className="h-full p-6" tilt={false}>
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
                    <Cpu className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">
                    OS Thread &amp; Process Context
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    Pairs process CPU, RSS memory, and thread counts with
                    per-thread call stacks so background workers stay visible.
                  </p>
                </div>

                <div className="mt-5 space-y-2 rounded-xl border border-slate-800 bg-[#060B14] p-3.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>[thread] MainThread</span>
                    <span className="text-teal-300">30.0%</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>[async] Task-1 (FastAPI)</span>
                    <span className="text-cyan-300">70.0%</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Collector Mode</span>
                    <span className="text-emerald-400">async_aware</span>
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

        {/* Signature 3D Flame Graph Showcase */}
        <Reveal delay={0.12} className="mt-8">
          <Canvas3DWrapper
            heightClass="h-auto"
            fallback={
              <div className="rounded-2xl border border-slate-800 bg-[#0D1526] p-4">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    Interactive Flame Graph
                  </span>
                  <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-300">
                    Demonstration Profile (Collected Samples)
                  </span>
                </div>
                <FlameGraph2DFallback />
              </div>
            }
          >
            {({ inView }) => <FlameGraph3D inView={inView} canRender3D />}
          </Canvas3DWrapper>
        </Reveal>
      </div>
    </section>
  );
}
