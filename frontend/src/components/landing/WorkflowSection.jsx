import React from "react";
import { motion } from "framer-motion";
import { BarChart3, Cable, DatabaseZap, SearchCheck } from "lucide-react";
import {
  InteractiveGlowCard,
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
      className="border-b border-slate-800/70 bg-[#060B14] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            Workflow
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            How TachyonPulse Helps
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            A streamlined workflow from target registration to root-cause
            visibility.
          </p>
        </Reveal>

        <div className="relative mt-12">
          {/* Animated horizontal connector line on desktop */}
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.85, ease: MOTION_EASE }}
            aria-hidden="true"
            className="pointer-events-none absolute left-10 right-10 top-11 hidden h-px origin-left bg-gradient-to-r from-cyan-500/10 via-cyan-400/50 to-teal-500/10 lg:block"
          />

          <StaggerContainer className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ step, title, description, icon: Icon }) => (
              <StaggerItem key={step}>
                <InteractiveGlowCard className="h-full p-6" tilt={false}>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 transition-transform duration-300 group-hover:scale-110 group-hover:border-cyan-400/50">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-md border border-cyan-500/20 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-300">
                      STEP {step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {description}
                  </p>
                </InteractiveGlowCard>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}
