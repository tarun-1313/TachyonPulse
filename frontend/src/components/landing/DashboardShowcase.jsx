import React, { lazy, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { AlertTriangle, CheckCircle2, Cpu, Flame, Globe } from "lucide-react";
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

export default function DashboardShowcase() {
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
            Everything You Need to Understand Performance
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            Explore interactive 3D telemetry across CPU, layered memory, HTTP
            response times, and profiling overhead benchmarks.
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

          <div className="space-y-4 p-5">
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
          </div>
        </motion.div>
      </div>
    </section>
  );
}
