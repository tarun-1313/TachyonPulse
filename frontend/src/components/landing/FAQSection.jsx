import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "What is TachyonPulse?",
    a: "TachyonPulse is an application monitoring and observability platform that combines website availability/latency tracking with Python process and asyncio performance profiling.",
  },
  {
    q: "What can TachyonPulse monitor?",
    a: "It monitors public websites (with SSRF protection), localhost and local-network development apps (via the authenticated local agent), and Python/FastAPI process metrics and stack profiles.",
  },
  {
    q: "How does Python profiling work?",
    a: "TachyonPulse collects process CPU, memory, and thread metrics via psutil, captures OS thread stacks with sys._current_frames() (and py-spy where supported), and persists folded profiles in PostgreSQL.",
  },
  {
    q: "What is async-aware profiling?",
    a: "Unlike standard OS thread dumps that only show event-loop polling, async-aware profiling walks asyncio tasks and coroutine await chains (cr_await / gi_yieldfrom) to reconstruct suspended async call paths.",
  },
  {
    q: "What does a Flame Graph show?",
    a: "A Flame Graph visualizes folded stack samples as nested horizontal bars, making it easy to zoom into call hierarchies and see which functions consume the most samples.",
  },
  {
    q: "Can TachyonPulse investigate blocking operations?",
    a: "Yes. When instrumented with the local profiler hook, a background watchdog samples the event-loop thread to detect synchronous blocking calls such as time.sleep() inside async def routes.",
  },
  {
    q: "Does local monitoring require an agent?",
    a: "Yes. A cloud backend cannot directly inspect a developer's localhost or private LAN. Localhost and local-network checks run through the authenticated local monitoring agent on your machine.",
  },
  {
    q: "Does profiling introduce performance overhead?",
    a: "TachyonPulse includes a reproducible benchmark script comparing baseline and instrumented throughput. Lightweight telemetry mode is designed for under 2% throughput degradation.",
  },
];

export default function FAQSection() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section
      id="faq"
      className="border-b border-slate-800/70 bg-[#060B14] py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Clear answers about how TachyonPulse monitors websites and profiles
            Python applications.
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1526]"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-white transition-colors hover:bg-slate-800/40"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-cyan-400 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-800/80 px-5 py-4 text-sm leading-relaxed text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
