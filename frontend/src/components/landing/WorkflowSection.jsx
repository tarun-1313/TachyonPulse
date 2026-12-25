import React from "react";
import { motion } from "framer-motion";
import { BarChart3, Cable, DatabaseZap, SearchCheck } from "lucide-react";
import {
  MOTION_EASE,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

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
      className="border-b border-white/[0.06] bg-[#080D18] py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/25 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            Observatory Pipeline
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            How TachyonPulse Helps
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            A streamlined workflow from target registration to root-cause
            visibility.
          </p>
        </Reveal>

        {/* Open Observatory Milestone Rail (no boxed cards) */}
        <div className="relative mt-16">
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.85, ease: MOTION_EASE }}
            aria-hidden="true"
            className="pointer-events-none absolute left-6 right-6 top-6 hidden h-px origin-left bg-gradient-to-r from-[#45D6C5]/20 via-[#648CFF]/60 to-[#A78BFA]/20 lg:block"
          />

          <StaggerContainer className="relative grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ step, title, description, icon: Icon }) => (
              <StaggerItem key={step}>
                <div className="group relative pt-1">
                  <div className="flex items-center gap-3">
                    <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.1] bg-[#111C2D] text-[#45D6C5] shadow-lg shadow-black/40 transition-transform duration-300 group-hover:-translate-y-1 group-hover:border-[#45D6C5]/40">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold tracking-widest text-[#648CFF]">
                      {step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-[#E5ECF5]">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8E9FB8]">
                    {description}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}
