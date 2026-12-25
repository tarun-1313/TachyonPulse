import React from "react";
import { ArrowRight } from "lucide-react";
import {
  InteractiveGlowCard,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

const COMPARISONS = [
  {
    basic: "Knowing a website is unavailable",
    deep: "Investigating HTTP status codes, response-time trends, DNS failures, and check history.",
  },
  {
    basic: "Seeing raw CPU usage",
    deep: "Exploring process-level CPU, RSS memory, thread counts, and event-loop lag together.",
  },
  {
    basic: "Seeing that an application is slow",
    deep: "Pinpointing synchronous blocking calls like time.sleep() inside async Python routes.",
  },
  {
    basic: "Collecting raw stack samples",
    deep: "Visualizing OS threads and coroutine await chains through interactive Flame Graphs.",
  },
];

export default function WhyTachyonPulse() {
  return (
    <section className="border-b border-white/[0.06] bg-[#0B1221] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#A78BFA]/20 bg-[#A78BFA]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
            Why TachyonPulse
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            From Monitoring Signals to Meaningful Insights.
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
      </div>
    </section>
  );
}
