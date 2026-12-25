import React from "react";
import {
  Activity,
  AlertOctagon,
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
      className="relative border-b border-white/[0.06] bg-[#080D18] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/20 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            Core Capabilities
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Powerful Observability. Deeper Application Insights.
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            Six core capabilities built to connect external uptime signals with
            internal Python execution.
          </p>
        </Reveal>

        <StaggerContainer className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, description, icon: Icon }) => (
            <StaggerItem key={title}>
              <InteractiveGlowCard className="h-full p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#648CFF]/25 bg-[#648CFF]/10 text-[#45D6C5] transition-transform duration-300 group-hover:scale-110 group-hover:border-cyan-400/50 group-hover:bg-[#648CFF]/15">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#E5ECF5] transition-colors group-hover:text-[#93B1FF]">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8E9FB8]">
                  {description}
                </p>
              </InteractiveGlowCard>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
