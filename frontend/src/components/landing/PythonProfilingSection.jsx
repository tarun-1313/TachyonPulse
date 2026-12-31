import React, { lazy } from "react";
import { AlertTriangle, Cpu, Layers } from "lucide-react";
import {
  InteractiveGlowCard,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";
import { TechnicalScanBackground } from "./CyberBackground";
import Canvas3DWrapper from "./charts3d/Canvas3DWrapper";
import { FlameGraph2DFallback } from "./charts3d/Fallbacks2D";

const FlameGraph3D = lazy(() => import("./charts3d/FlameGraph3D"));

export default function PythonProfilingSection() {
  return (
    <section
      id="python-profiling"
      className="relative overflow-hidden border-b border-white/[0.06] bg-gradient-to-b from-[#080D18] via-[#0B1221] to-[#080D18] py-20"
    >
      <TechnicalScanBackground />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#A78BFA]/20 bg-[#A78BFA]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
            Python Deep Dive &amp; 3D Flame Graph
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Go Beyond the Surface of Your Python Applications.
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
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
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#648CFF]/25 bg-[#648CFF]/10 text-[#45D6C5]">
                    <Layers className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#E5ECF5]">
                    Async-Aware Stack Inspection
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#8E9FB8]">
                    Combines OS thread stacks with recursive asyncio coroutine
                    await-chain walking so suspended tasks remain traceable.
                  </p>
                </div>

                <pre className="mt-5 overflow-x-auto rounded-xl border border-white/[0.07] bg-[#080D18] p-3.5 font-mono text-[11px] leading-relaxed text-[#648CFF]">
                  {`request_handler()
  â””â”€ process_request()
      â””â”€ fetch_data()
          â””â”€ await database_query()
              â””â”€ await connection.execute()`}
                </pre>
              </div>
            </InteractiveGlowCard>
          </StaggerItem>

          {/* 2. Floating Thread-Stack & Process Telemetry */}
          <StaggerItem>
            <InteractiveGlowCard className="h-full p-6" tilt={false}>
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#A78BFA]/25 bg-[#A78BFA]/10 text-[#A78BFA]">
                    <Cpu className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#E5ECF5]">
                    OS Thread &amp; Process Context
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#8E9FB8]">
                    Pairs process CPU, RSS memory, and thread counts with
                    per-thread call stacks so background workers stay visible.
                  </p>
                </div>

                <div className="mt-5 space-y-2 rounded-xl border border-white/[0.07] bg-[#080D18] p-3.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between text-[#C5D1E3]">
                    <span>[thread] MainThread</span>
                    <span className="text-[#A78BFA]">30.0%</span>
                  </div>
                  <div className="flex items-center justify-between text-[#C5D1E3]">
                    <span>[async] Task-1 (FastAPI)</span>
                    <span className="text-[#648CFF]">70.0%</span>
                  </div>
                  <div className="flex items-center justify-between text-[#8E9FB8]">
                    <span>Collector Mode</span>
                    <span className="text-[#45D6C5]">async_aware</span>
                  </div>
                </div>
              </div>
            </InteractiveGlowCard>
          </StaggerItem>

          {/* 3. Blocking Operation Investigation */}
          <StaggerItem>
            <InteractiveGlowCard
              className="h-full p-6"
              glowColor="rgba(245, 184, 91, 0.12)"
              tilt={false}
            >
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F5B85B]/25 bg-[#F5B85B]/10 text-[#F5B85B]">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F16D83]/15 px-2 py-0.5 text-[10px] font-medium text-[#F16D83]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F16D83]" />
                      Detected
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#E5ECF5]">
                    Blocking Operation Investigation
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#8E9FB8]">
                    Identifies synchronous stalls inside async routes. Exact
                    source location depends on available instrumentation and
                    profiling data.
                  </p>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-white/[0.07] bg-[#080D18] p-3.5 text-[11px]">
                  <div>
                    <dt className="text-[#6F829E]">Function</dt>
                    <dd className="font-mono text-[#E5ECF5]">
                      hidden_blocking_route
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6F829E]">Blocking Call</dt>
                    <dd className="font-mono text-[#F5B85B]">time.sleep</dd>
                  </div>
                  <div>
                    <dt className="text-[#6F829E]">Source Location</dt>
                    <dd className="font-mono text-[#C5D1E3]">app.py:20</dd>
                  </div>
                  <div>
                    <dt className="text-[#6F829E]">Event-Loop Delay</dt>
                    <dd className="font-mono text-[#F16D83]">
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
              <div className="rounded-2xl border border-white/[0.07] bg-[#111C2D] p-4">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#E5ECF5]">
                    Interactive Flame Graph
                  </span>
                  <span className="rounded border border-[#648CFF]/25 bg-[#648CFF]/10 px-2 py-0.5 text-[10px] text-[#648CFF]">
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

        {/* Performance Investigation Demonstration (Controlled Demo) */}
        <Reveal className="mt-12 rounded-2xl border border-white/[0.07] bg-[#111C2D]/90 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F5B85B]">
                Controlled Demonstration
              </span>
              <h3 className="mt-1 text-lg font-bold text-[#E5ECF5]">
                From Hidden Bottleneck to Clear Insight.
              </h3>
            </div>
            <span className="rounded-full border border-[#F5B85B]/30 bg-[#F5B85B]/10 px-3 py-1 text-[11px] font-medium text-[#F5B85B]">
              Illustrative Demo Walkthrough
            </span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {[
              { step: "1. Execute", detail: "Async FastAPI route hits time.sleep(0.05)" },
              { step: "2. Loop Lag", detail: "Watchdog measures >50ms event-loop stall" },
              { step: "3. Source", detail: "Identifies async_tasks.py:45 caller" },
              { step: "4. Stack", detail: "Captures thread & coroutine await chain" },
              { step: "5. Flame Graph", detail: "Highlights blocking frame in stack view" },
              { step: "6. Recommend", detail: "Suggests asyncio.sleep / to_thread()" },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-white/[0.06] bg-[#0B1221] p-3"
              >
                <div className="text-xs font-semibold text-[#45D6C5]">{item.step}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#8E9FB8]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
