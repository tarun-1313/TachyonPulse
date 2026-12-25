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
      className="border-b border-white/[0.06] bg-gradient-to-b from-[#080D18] via-[#0C1424] to-[#080D18] py-24"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Editorial Narrative */}
        <Reveal className="lg:col-span-5">
          <span className="inline-block rounded-full border border-[#A78BFA]/25 bg-[#A78BFA]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
            Solutions
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Built for Applications That Cannot Afford Blind Spots.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#8E9FB8] sm:text-base">
            Practical observability for production websites and local Python
            workloads alike — combining external synthetic checks with internal
            process diagnostics.
          </p>
        </Reveal>

        {/* Right: Clean Interactive Editorial Index */}
        <StaggerContainer className="divide-y divide-white/[0.07] border-t border-b border-white/[0.07] lg:col-span-7">
          {USE_CASES.map(({ title, description, icon: Icon }) => (
            <StaggerItem key={title}>
              <div className="group flex items-start gap-4 py-5 transition-colors hover:bg-[#111C2D]/60 sm:px-4">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#111C2D] text-[#A78BFA] transition-colors group-hover:border-[#45D6C5]/40 group-hover:text-[#45D6C5]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#E5ECF5] transition-colors group-hover:text-[#45D6C5]">
                    {title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#8E9FB8]">
                    {description}
                  </p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
