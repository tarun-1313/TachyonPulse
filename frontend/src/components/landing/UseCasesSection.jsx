import React, { useState } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Reveal } from "./MotionPrimitives";

const USE_CASES = [
  {
    id: "fastapi",
    title: "Python & FastAPI Applications",
    summary:
      "Inspect async coroutine await chains and spot synchronous calls stalling your event loop.",
    metricLabel: "Event-Loop Delay (Demo)",
    metricValue: "1.8 ms baseline · 55 ms stall caught",
    chartData: [
      { k: "00s", v: 1.8 },
      { k: "10s", v: 2.1 },
      { k: "20s", v: 55.4 },
      { k: "30s", v: 1.9 },
    ],
    barColor: "#A78BFA",
  },
  {
    id: "api",
    title: "API & Backend Services",
    summary:
      "Track endpoint response times and catch 5xx failures or downstream timeouts before users notice.",
    metricLabel: "Endpoint p95 Latency (Demo)",
    metricValue: "84 ms avg · 99.94% 2xx",
    chartData: [
      { k: "/orders", v: 145 },
      { k: "/health", v: 12 },
      { k: "/auth", v: 38 },
      { k: "/pay", v: 96 },
    ],
    barColor: "#648CFF",
  },
  {
    id: "saas",
    title: "SaaS Platforms",
    summary:
      "Monitor customer-facing web apps and internal services from one consistent observability hub.",
    metricLabel: "Multi-Region Uptime (Demo)",
    metricValue: "99.94% 7-day availability",
    chartData: [
      { k: "Mon", v: 100 },
      { k: "Tue", v: 99.9 },
      { k: "Wed", v: 100 },
      { k: "Thu", v: 99.8 },
    ],
    barColor: "#45D6C5",
  },
  {
    id: "ecommerce",
    title: "E-Commerce Websites",
    summary:
      "Verify storefront and checkout availability continuously with configurable check intervals.",
    metricLabel: "Checkout Flow Latency (Demo)",
    metricValue: "Cart 44 ms · Checkout 182 ms",
    chartData: [
      { k: "Catalog", v: 44 },
      { k: "Cart", v: 62 },
      { k: "Promo", v: 78 },
      { k: "Pay", v: 182 },
    ],
    barColor: "#F5B85B",
  },
  {
    id: "dev",
    title: "Development & Testing Environments",
    summary:
      "Monitor localhost and LAN services safely via the authenticated local agent alongside workload tests.",
    metricLabel: "Local Agent Telemetry (Demo)",
    metricValue: "PID 28360 · 64 MB RSS · Connected",
    chartData: [
      { k: "CPU%", v: 18 },
      { k: "MemMB", v: 64 },
      { k: "Threads", v: 6 },
      { k: "Lag ms", v: 2 },
    ],
    barColor: "#45D6C5",
  },
  {
    id: "troubleshooting",
    title: "Performance Troubleshooting",
    summary:
      "Compare Commit A vs Commit B folded stack profiles and verify overhead stays under 2% before deploying.",
    metricLabel: "CPU Share Delta (Demo)",
    metricValue: "serialize() +24% · auth_jwt() -7%",
    chartData: [
      { k: "Before", v: 14 },
      { k: "After", v: 38 },
      { k: "DB", v: 28 },
      { k: "Auth", v: 12 },
    ],
    barColor: "#F16D83",
  },
];

export default function UseCasesSection() {
  const [selectedId, setSelectedId] = useState(USE_CASES[0].id);
  const active = USE_CASES.find((u) => u.id === selectedId) || USE_CASES[0];

  return (
    <section
      id="solutions"
      className="border-b border-white/[0.06] bg-gradient-to-b from-[#080D18] via-[#0C1424] to-[#080D18] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#A78BFA]/25 bg-[#A78BFA]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
            Solutions
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Built for Applications That Cannot Afford Blind Spots.
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] sm:text-base">
            Select a workload scenario to inspect how TachyonPulse visualizes its key signals.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Interactive Use-Case Selector */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
            {USE_CASES.map((item) => {
              const isSelected = item.id === active.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  onMouseEnter={() => setSelectedId(item.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? "border-[#45D6C5]/50 bg-[#18263A]"
                      : "border-white/[0.07] bg-[#111C2D]/70 hover:border-white/[0.18]"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#E5ECF5]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                    {item.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right: Tailored Dashboard Visual */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111C2D] p-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#45D6C5]">
                    {active.metricLabel}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-[#E5ECF5]">
                    {active.title}
                  </h3>
                </div>
                <span className="rounded-md border border-[#648CFF]/30 bg-[#648CFF]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#648CFF]">
                  Illustrative Demo
                </span>
              </div>
              <p className="mt-3 font-mono text-xs text-[#45D6C5]">
                {active.metricValue}
              </p>
            </div>

            <div className="mt-6 h-60 w-full rounded-xl border border-white/[0.06] bg-[#080D18] p-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={active.chartData}>
                  <XAxis dataKey="k" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#080D18",
                      borderColor: "rgba(255,255,255,0.1)",
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="v"
                    fill={active.barColor}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
