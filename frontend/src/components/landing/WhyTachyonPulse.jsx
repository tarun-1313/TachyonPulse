import React from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import {
  InteractiveGlowCard,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

const COMPARISONS = [
  {
    basic: "Hidden blocking operations in async routes",
    deep: "Event-loop watchdog pinpoints synchronous calls like time.sleep() with exact file and line numbers.",
  },
  {
    basic: "High CPU consumption & unexpected regressions",
    deep: "Normalized Differential Analysis compares Commit A vs Commit B CPU sample shares.",
  },
  {
    basic: "Slow API requests & complex async execution",
    deep: "Distributed Request Tracing waterfalls + coroutine await-chain Flame Graphs expose every hop.",
  },
  {
    basic: "Memory growth & noisy threshold alerts",
    deep: "Process RSS monitoring paired with deduplicated Incidents and evidence-backed recommendations.",
  },
];

const SECURITY_PILLARS = [
  "Authenticated local agent communication (X-Agent-Token)",
  "Sanitized sensitive request headers & tokens",
  "SSRF & NAT64 IPv6/IPv4 protections on public URLs",
  "Bounded, low-overhead sampling & safe async traversal",
];

export default function WhyTachyonPulse() {
  return (
    <section id="security" className="border-b border-white/[0.06] bg-[#0B1221] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#A78BFA]/20 bg-[#A78BFA]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
            Problem &amp; Solution
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Performance Problems Are Hard to Find. TachyonPulse Makes Them Visible.
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            Move beyond simple up/down pings to understand why performance
            changes.
          </p>
        </Reveal>

        <StaggerContainer className="mt-12 space-y-4">
          {COMPARISONS.map((row) => (
            <StaggerItem key={row.basic}>
              <InteractiveGlowCard className="p-5" tilt={false}>
                <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-11">
                  <div className="md:col-span-4">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6F829E]">
                      Basic Monitoring
                    </span>
                    <p className="mt-1 text-sm font-medium text-[#C5D1E3]">
                      {row.basic}
                    </p>
                  </div>
                  <div className="hidden justify-center md:col-span-1 md:flex">
                    <ArrowRight className="h-4 w-4 text-[#45D6C5] transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                  <div className="md:col-span-6">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#45D6C5]">
                      TachyonPulse Observability
                    </span>
                    <p className="mt-1 text-sm font-medium text-[#E5ECF5]">
                      {row.deep}
                    </p>
                  </div>
                </div>
              </InteractiveGlowCard>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Security and Reliability Strip */}
        <Reveal className="mt-14 rounded-2xl border border-[#45D6C5]/20 bg-[#111C2D]/90 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-lg">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#45D6C5]">
                <ShieldCheck className="h-4 w-4" />
                Security &amp; Reliability
              </div>
              <h3 className="mt-2 text-xl font-bold text-[#E5ECF5]">
                Built for Reliable Application Observability.
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SECURITY_PILLARS.map((pillar) => (
                <div
                  key={pillar}
                  className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-[#0B1221] px-3 py-2 text-xs text-[#E5ECF5]"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#45D6C5]" />
                  {pillar}
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
