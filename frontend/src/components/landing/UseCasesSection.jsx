import React from "react";
import {
  Cloud,
  Code2,
  FlaskConical,
  Server,
  ShoppingCart,
  Wrench,
} from "lucide-react";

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
      className="border-b border-slate-800/70 bg-[#080E1A] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built for Applications That Cannot Afford Blind Spots.
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Practical observability for production websites and local Python
            workloads alike.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map(({ title, description, icon: Icon }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-800 bg-[#0D1526] p-6 transition-colors hover:border-teal-500/40"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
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
