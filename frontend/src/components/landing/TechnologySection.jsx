import React from "react";
import { motion } from "framer-motion";
import {
  MOTION_EASE,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

const TECHNOLOGIES = [
  { name: "Python", role: "Runtime & Asyncio Introspection" },
  { name: "FastAPI", role: "High-Performance API & Simulator" },
  { name: "React", role: "Interactive Dashboard & UI" },
  { name: "PostgreSQL", role: "Metrics & Profile Metadata" },
  { name: "SQLAlchemy", role: "2.x ORM & Schema Persistence" },
  { name: "psutil", role: "Process CPU, Memory & Threads" },
  { name: "py-spy", role: "External Sampling Support" },
  { name: "d3-flame-graph", role: "Interactive Call-Stack Flame Graphs" },
];

export default function TechnologySection() {
  return (
    <section className="border-b border-white/[0.06] bg-[#080D18] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#648CFF]/20 bg-[#648CFF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#648CFF]">
            Technology Stack
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
            Built with Modern Development Technologies.
          </h2>
          <p className="mt-3 text-sm text-[#8E9FB8] sm:text-base">
            Powered by proven open-source tools across backend telemetry,
            storage, and visualization.
          </p>
        </Reveal>

        <StaggerContainer
          staggerDelay={0.05}
          className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4"
        >
          {TECHNOLOGIES.map((tech) => (
            <StaggerItem key={tech.name}>
              <motion.div
                whileHover={{ y: -3, scale: 1.02 }}
                transition={{ duration: 0.2, ease: MOTION_EASE }}
                className="group relative overflow-hidden rounded-xl border border-white/[0.07] bg-[#111C2D] p-4 text-center transition-colors hover:border-[#648CFF]/40 hover:shadow-lg hover:shadow-black/40"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
                <p className="font-mono text-sm font-semibold text-[#648CFF] transition-colors group-hover:text-[#93B1FF]">
                  {tech.name}
                </p>
                <p className="mt-1 text-xs text-[#8E9FB8]">{tech.role}</p>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
