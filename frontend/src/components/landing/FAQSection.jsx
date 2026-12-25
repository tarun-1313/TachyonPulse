import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { MOTION_EASE, Reveal } from "./MotionPrimitives";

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
      className="border-b border-white/[0.06] bg-[#080D18] py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/20 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            FAQ
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            Clear answers about how TachyonPulse monitors websites and profiles
            Python applications.
          </p>
        </Reveal>

        <Reveal delay={0.1} className="mt-10 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className={`overflow-hidden rounded-xl border transition-colors duration-200 ${
                  isOpen
                    ? "border-[#648CFF]/35 bg-[#111C2D]"
                    : "border-white/[0.07] bg-[#111C2D] hover:border-white/[0.1]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-[#E5ECF5] transition-colors hover:bg-slate-800/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-500/60"
                >
                  <span>{item.q}</span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.22, ease: MOTION_EASE }}
                    className="ml-3 shrink-0"
                  >
                    <ChevronDown className="h-4 w-4 text-[#45D6C5]" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: MOTION_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-white/[0.07] px-5 py-4 text-sm leading-relaxed text-[#C5D1E3]">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
