import React from "react";
import {
  Cloud,
  Code2,
  FlaskConical,
  Server,
  ShoppingCart,
  Wrench,
} from "lucide-react";
import {
  InteractiveGlowCard,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

const USE_CASES = [
  {
    title: "API & Backend Services",
    description:
      "Track endpoint response times and catch 5xx failures or timeouts before users notice.",
    icon: Server,
  },
  {
    title: "Python & FastAPI Applications",
    description:
      "Inspect async coroutine await chains and spot synchronous calls stalling your event loop.",
    icon: Code2,
  },
  {
    title: "SaaS Platforms",
    description:
      "Monitor customer-facing web apps and internal services from one consistent observability hub.",
    icon: Cloud,
  },
  {
    title: "E-Commerce Websites",
    description:
      "Verify storefront availability and latency trends continuously with configurable check intervals.",
    icon: ShoppingCart,
  },
  {
    title: "Development & Testing Environments",
    description:
      "Monitor localhost and LAN services safely via the authenticated local agent alongside workload tests.",
    icon: FlaskConical,
  },
  {
    title: "Performance Troubleshooting",
    description:
      "Generate folded stack profiles and benchmark instrumentation overhead before deploying changes.",
    icon: Wrench,
  },
];

export default function UseCasesSection() {
  return (
    <section
      id="solutions"
      className="border-b border-white/[0.06] bg-gradient-to-b from-[#080D18] via-[#0C1424] to-[#080D18] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#A78BFA]/20 bg-[#A78BFA]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
            Use Cases
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Built for Applications That Cannot Afford Blind Spots.
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            Practical observability for production websites and local Python
            workloads alike.
          </p>
        </Reveal>

        <StaggerContainer className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map(({ title, description, icon: Icon }) => (
            <StaggerItem key={title}>
              <InteractiveGlowCard
                className="h-full p-6"
                glowColor="rgba(167, 139, 250, 0.12)"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#A78BFA]/25 bg-[#A78BFA]/10 text-[#A78BFA] transition-transform duration-300 group-hover:scale-110 group-hover:border-teal-400/50">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#E5ECF5] transition-colors group-hover:text-[#C4B5FD]">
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
