import React from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Cpu,
  Flame,
  GitCompare,
  GitFork,
  Globe,
  Network,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  InteractiveGlowCard,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";
import { CyberNetworkCanvas } from "./CyberBackground";

const CORE_FEATURES = [
  {
    title: "Application Monitoring",
    description:
      "Monitor website availability, HTTP status, response time, and monitoring history with SSRF-protected checks and local agent support.",
    icon: Globe,
    color: "text-[#45D6C5]",
    badge: "HTTP & Localhost",
    to: "/websites",
  },
  {
    title: "Python Application Profiling",
    description:
      "Collect CPU, memory, thread, and asyncio event-loop telemetry from connected Python applications with low overhead.",
    icon: Cpu,
    color: "text-[#648CFF]",
    badge: "Process Telemetry",
    to: "/profiler",
  },
  {
    title: "Interactive Flame Graphs",
    description:
      "Visualize function execution and stack samples across OS threads and coroutine await chains to locate expensive code paths.",
    icon: Flame,
    color: "text-[#A78BFA]",
    badge: "2s Live Stream",
    to: "/flame-graphs",
  },
  {
    title: "Distributed Request Tracing",
    description:
      "Understand request execution across FastAPI endpoints, database queries, and external HTTP services with sanitized attributes.",
    icon: GitFork,
    color: "text-[#45D6C5]",
    badge: "Waterfall Spans",
    to: "/tracing",
  },
  {
    title: "Differential Analysis",
    description:
      "Compare profiling snapshots across commits and identify functions whose normalized CPU sample contribution regressed or improved.",
    icon: GitCompare,
    color: "text-[#648CFF]",
    badge: "Commit A vs B",
    to: "/differential",
  },
  {
    title: "Application Service Map",
    description:
      "Visualize observed applications, databases, external HTTP dependencies, request counts, latency, and error rates.",
    icon: Network,
    color: "text-[#A78BFA]",
    badge: "Observed Topology",
    to: "/service-map",
  },
  {
    title: "Intelligent Alerts",
    description:
      "Detect application failures, high latency, blocking operations, and threshold breaches grouped into deduplicated incidents.",
    icon: ShieldAlert,
    color: "text-[#F5B85B]",
    badge: "Incident Lifecycle",
    to: "/incidents",
  },
  {
    title: "AI Performance Recommendations",
    description:
      "Receive evidence-backed explanations, confidence classifications, and direct navigation to related traces and Flame Graphs.",
    icon: Sparkles,
    color: "text-[#45D6C5]",
    badge: "Evidence-Backed",
    to: "/recommendations",
  },
];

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
            Eight integrated capabilities engineered to connect external uptime
            signals with internal Python execution.
          </p>
        </Reveal>

        <StaggerContainer className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <StaggerItem key={feat.title}>
                <InteractiveGlowCard className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0B1221] ${feat.color}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full border border-white/[0.08] bg-[#0B1221] px-2.5 py-0.5 text-[10px] font-medium text-[#8E9FB8]">
                        {feat.badge}
                      </span>
                    </div>
                    <h3 className="mt-5 text-base font-semibold text-[#E5ECF5]">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#8E9FB8]">
                      {feat.description}
                    </p>
                  </div>

                  <Link
                    to={feat.to}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#45D6C5] transition-colors hover:text-[#648CFF]"
                  >
                    Open module
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </InteractiveGlowCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}
