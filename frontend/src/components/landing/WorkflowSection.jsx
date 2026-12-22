import React from "react";
import { BarChart3, Cable, DatabaseZap, SearchCheck } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Connect",
    description:
      "Connect your public website URL or supported local Python application.",
    icon: Cable,
  },
  {
    step: "02",
    title: "Collect",
    description:
      "Collect real HTTP availability, latency, process metrics, and stack samples.",
    icon: DatabaseZap,
  },
  {
    step: "03",
    title: "Investigate",
    description:
      "Investigate application behaviour, event-loop delays, and blocking calls.",
    icon: SearchCheck,
  },
  {
    step: "04",
    title: "Visualize",
    description:
      "Visualize insights through interactive charts and Flame Graphs to spot bottlenecks.",
    icon: BarChart3,
  },
];

export default function WorkflowSection() {
  return (
    <section
      id="workflow"
      className="border-b border-slate-800/70 bg-[#060B14] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            How TachyonPulse Helps
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            A streamlined workflow from target registration to root-cause
            visibility.
          </p>
        </div>

        <div className="relative mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ step, title, description, icon: Icon }) => (
            <div
              key={step}
              className="relative rounded-2xl border border-slate-800 bg-[#0D1526] p-6 transition-colors hover:border-cyan-500/40"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-semibold text-cyan-400/80">
                  STEP {step}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
