import React from "react";
import {
  Activity,
  AlertOctagon,
  Cpu,
  Flame,
  Gauge,
  Globe,
} from "lucide-react";

const FEATURES = [
  {
    title: "Website Monitoring",
    description:
      "Keep track of website availability, HTTP status, response times, and monitoring history.",
    icon: Globe,
  },
  {
    title: "Python Process Monitoring",
    description:
      "Understand CPU usage, memory consumption, process activity, and application behaviour through supported local monitoring.",
    icon: Cpu,
  },
  {
    title: "Async-Aware Profiling",
    description:
      "Explore asynchronous task execution and coroutine await chains alongside thread-level stack information.",
    icon: Activity,
  },
  {
    title: "Interactive Flame Graphs",
    description:
      "Visualize collected stack samples, explore function call hierarchies, and identify performance hotspots.",
    icon: Flame,
  },
  {
    title: "Blocking Operation Detection",
    description:
      "Investigate event-loop delays and blocking calls such as synchronous time.sleep() inside asynchronous Python routes.",
    icon: AlertOctagon,
  },
  {
    title: "Performance Overhead Analysis",
    description:
      "Benchmark monitoring overhead by comparing application performance with and without profiling enabled.",
    icon: Gauge,
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-b border-slate-800/70 bg-[#060B14] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Powerful Observability. Deeper Application Insights.
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Six core capabilities built to connect external uptime signals with
            internal Python execution.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, description, icon: Icon }) => (
            <div
              key={title}
              className="group rounded-2xl border border-slate-800 bg-[#0D1526] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-cyan-500/40"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 transition-colors group-hover:bg-cyan-500/20">
                <Icon className="h-5 w-5" />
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
