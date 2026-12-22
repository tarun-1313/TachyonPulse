import React from "react";
import { ArrowRight } from "lucide-react";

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
    <section className="border-b border-slate-800/70 bg-[#080E1A] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            From Monitoring Signals to Meaningful Insights.
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Move beyond simple up/down pings to understand why performance
            changes.
          </p>
        </div>

        <div className="mt-12 space-y-4">
          {COMPARISONS.map((row) => (
            <div
              key={row.basic}
              className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-slate-800 bg-[#0D1526] p-5 md:grid-cols-11"
            >
              <div className="md:col-span-4">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Basic Monitoring
                </span>
                <p className="mt-1 text-sm font-medium text-slate-300">
                  {row.basic}
                </p>
              </div>
              <div className="hidden justify-center md:col-span-1 md:flex">
                <ArrowRight className="h-4 w-4 text-cyan-400" />
              </div>
              <div className="md:col-span-6">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                  TachyonPulse Observability
                </span>
                <p className="mt-1 text-sm font-medium text-white">
                  {row.deep}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
