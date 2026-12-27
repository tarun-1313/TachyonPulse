import React from "react";
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  Globe,
} from "lucide-react";
import {
  InteractiveGlowCard,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";
import { CyberNetworkCanvas } from "./CyberBackground";

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="relative overflow-hidden border-b border-white/[0.06] bg-[#080D18] py-24"
    >
      <CyberNetworkCanvas density="low" className="opacity-60" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <span className="inline-block rounded-full border border-[#648CFF]/25 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            Observability Modules
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Powerful Observability. Deeper Application Insights.
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            Six integrated capabilities engineered to connect external uptime
            signals with internal Python execution.
          </p>
        </Reveal>

        {/* Asymmetric Bento Product Grid */}
        <StaggerContainer className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 1. Large Feature Module: Website Monitoring */}
          <StaggerItem className="lg:col-span-7">
            <InteractiveGlowCard className="h-full p-7">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
                <div className="max-w-md">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#45D6C5]/25 bg-[#45D6C5]/10 text-[#45D6C5]">
                    <Globe className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-[#E5ECF5]">
                    Website Monitoring
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8E9FB8]">
                    Keep track of website availability, HTTP status, response
                    times, and monitoring history with SSRF-protected backend
                    checks and local agent support.
                  </p>
                </div>

                {/* Embedded Product Strip */}
                <div className="w-full shrink-0 space-y-2 rounded-xl border border-white/[0.06] bg-[#0B1221] p-3.5 text-xs sm:w-56">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[#E5ECF5]">200 OK</span>
                    <span className="inline-flex items-center gap-1 text-[#45D6C5]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 74 ms
                    </span>
                  </div>
                  <div className="h-px bg-white/[0.06]" />
                  <div className="flex items-center justify-between text-[11px] text-[#8E9FB8]">
                    <span>SSRF Guard</span>
                    <span className="text-[#648CFF]">NAT64 Safe</span>
                  </div>
                </div>
              </div>
            </InteractiveGlowCard>
          </StaggerItem>

          {/* 2. Tall Feature Module: Async-Aware Profiling */}
          <StaggerItem className="lg:col-span-5">
            <InteractiveGlowCard
              className="h-full p-7"
              glowColor="rgba(167, 139, 250, 0.14)"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#A78BFA]/25 bg-[#A78BFA]/10 text-[#A78BFA]">
                <Activity className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#E5ECF5]">
                Async-Aware Profiling
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8E9FB8]">
                Explore asynchronous task execution and coroutine await chains
                alongside thread-level stack information.
              </p>
              <div className="mt-4 rounded-lg border border-white/[0.06] bg-[#0B1221] px-3 py-2 font-mono text-[11px] text-[#A78BFA]">
                Task-1 &rarr; fetch_data() &rarr; await db.execute()
              </div>
            </InteractiveGlowCard>
          </StaggerItem>

          {/* 3. Blocking Operation Detection */}
          <StaggerItem className="lg:col-span-5">
            <InteractiveGlowCard
              className="h-full p-7"
              glowColor="rgba(245, 184, 91, 0.12)"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#F5B85B]/25 bg-[#F5B85B]/10 text-[#F5B85B]">
                  <AlertOctagon className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-[#F5B85B]/25 bg-[#F5B85B]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#F5B85B]">
                  ~50ms stall
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#E5ECF5]">
                Blocking Operation Detection
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8E9FB8]">
                Investigate event-loop delays and blocking calls such as
                synchronous <code className="font-mono text-[#E5ECF5]">time.sleep()</code> inside
                asynchronous Python routes.
              </p>
            </InteractiveGlowCard>
          </StaggerItem>

          {/* 4. Wide Feature Module: Process Monitoring + Flame Graphs + Overhead */}
          <StaggerItem className="lg:col-span-7">
            <InteractiveGlowCard className="h-full p-7">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#648CFF]/25 bg-[#648CFF]/10 text-[#648CFF]">
                    <Cpu className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#E5ECF5]">
                    Python Process Monitoring
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#8E9FB8]">
                    Understand CPU usage, memory consumption, and process
                    activity through supported local monitoring.
                  </p>
                </div>

                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#A78BFA]/25 bg-[#A78BFA]/10 text-[#A78BFA]">
                    <Flame className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#E5ECF5]">
                    Interactive Flame Graphs
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#8E9FB8]">
                    Visualize collected stack samples, explore call hierarchies,
                    and identify performance hotspots.
                  </p>
                </div>

                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#45D6C5]/25 bg-[#45D6C5]/10 text-[#45D6C5]">
                    <Gauge className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#E5ECF5]">
                    Performance Overhead Analysis
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#8E9FB8]">
                    Benchmark monitoring overhead by comparing application
                    performance with and without profiling enabled.
                  </p>
                </div>
              </div>
            </InteractiveGlowCard>
          </StaggerItem>
        </StaggerContainer>
      </div>
    </section>
  );
}
