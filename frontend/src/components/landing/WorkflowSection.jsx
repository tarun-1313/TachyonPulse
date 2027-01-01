import React from "react";
import { ArrowDown, ArrowRight, Cpu, Database, Globe, Server, ShieldCheck } from "lucide-react";
import { Reveal } from "./MotionPrimitives";

export default function WorkflowSection() {
  return (
    <section
      id="workflow"
      className="border-b border-white/[0.06] bg-[#080D18] py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/25 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            How TachyonPulse Works
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Visual Observability Architecture
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
            Public websites are checked by the SSRF-guarded monitoring engine, while local Python applications stream telemetry through the authenticated local agent.
          </p>
        </Reveal>

        <Reveal className="mt-14 rounded-2xl border border-white/[0.08] bg-[#111C2D]/90 p-6 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-11">
            {/* Left Source Column: Public Websites + Local Python Apps */}
            <div className="space-y-4 lg:col-span-3">
              <div className="rounded-xl border border-[#45D6C5]/25 bg-[#080D18] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#45D6C5]">
                  <Globe className="h-4 w-4" /> Public Websites
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Website Monitoring Engine (DNS + NAT64 SSRF Guard)
                </p>
              </div>
              <div className="rounded-xl border border-[#A78BFA]/25 bg-[#080D18] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#A78BFA]">
                  <Cpu className="h-4 w-4" /> Python Applications
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Authenticated Local Monitoring Agent (X-Agent-Token)
                </p>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex justify-center lg:col-span-1">
              <ArrowRight className="hidden h-6 w-6 animate-pulse text-[#45D6C5] lg:block" />
              <ArrowDown className="h-6 w-6 animate-pulse text-[#45D6C5] lg:hidden" />
            </div>

            {/* Center: FastAPI Backend -> PostgreSQL -> Analysis Engine */}
            <div className="space-y-4 lg:col-span-3">
              <div className="rounded-xl border border-[#648CFF]/30 bg-[#18263A] p-4 text-center">
                <Server className="mx-auto h-5 w-5 text-[#648CFF]" />
                <p className="mt-1.5 text-xs font-semibold text-[#E5ECF5]">FastAPI Backend</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">REST + 2s WebSocket Stream</p>
              </div>
              <div className="flex justify-center">
                <ArrowDown className="h-4 w-4 text-[#648CFF]" />
              </div>
              <div className="rounded-xl border border-white/[0.1] bg-[#080D18] p-4 text-center">
                <Database className="mx-auto h-5 w-5 text-[#45D6C5]" />
                <p className="mt-1.5 text-xs font-semibold text-[#E5ECF5]">PostgreSQL Database</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">Checks, Traces, Snapshots, Alerts</p>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex justify-center lg:col-span-1">
              <ArrowRight className="hidden h-6 w-6 animate-pulse text-[#A78BFA] lg:block" />
              <ArrowDown className="h-6 w-6 animate-pulse text-[#A78BFA] lg:hidden" />
            </div>

            {/* Right: Analysis Engine & React Dashboard */}
            <div className="space-y-4 lg:col-span-3">
              <div className="rounded-xl border border-[#A78BFA]/25 bg-[#080D18] p-4">
                <p className="text-xs font-semibold text-[#A78BFA]">
                  Profiling &amp; Analysis Engine
                </p>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Folded Flame Graphs, Differential Comparison, Hung Dumps &amp; Recommendations
                </p>
              </div>
              <div className="rounded-xl border border-[#45D6C5]/30 bg-[#18263A] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#45D6C5]">
                  <ShieldCheck className="h-4 w-4" /> TachyonPulse Dashboard
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Firebase-protected React UI &amp; Exportable HTML Reports
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
