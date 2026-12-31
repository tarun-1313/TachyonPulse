import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Github } from "lucide-react";
import { Reveal } from "./MotionPrimitives";

export default function FinalCTA() {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.06] bg-[#0B1221] py-24">
      <div
        className="tp-aurora pointer-events-none absolute inset-x-0 top-0 left-1/2 h-72 max-w-2xl -translate-x-1/2 rounded-full bg-gradient-to-r from-[#648CFF]/15 to-[#A78BFA]/15 blur-[110px]"
        aria-hidden="true"
      />

      <Reveal className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-[#E5ECF5] sm:text-4xl">
          Stop Guessing.{" "}
          <span className="bg-gradient-to-r from-[#45D6C5] to-[#648CFF] bg-clip-text text-transparent">
            Start Understanding Your Application.
          </span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-[#C5D1E3] sm:text-base">
          Bring monitoring, profiling and performance investigation together with
          TachyonPulse.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Link
              to="/dashboard"
              className="group inline-flex items-center gap-2 rounded-xl bg-[#45D6C5] px-6 py-3.5 text-sm font-semibold text-[#080D18] shadow-lg shadow-[#45D6C5]/20 transition-all hover:bg-[#5DE0D1] hover:shadow-[#45D6C5]/25"
            >
              Get Started
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-slate-900/70 px-6 py-3.5 text-sm font-semibold text-[#E5ECF5] transition-colors hover:border-[#648CFF]/35 hover:bg-slate-800 hover:text-[#E5ECF5]"
            >
              Explore Dashboard
            </Link>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <a
              href="https://github.com/tarun-1313/TachyonPulse"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-slate-900/70 px-6 py-3.5 text-sm font-semibold text-[#E5ECF5] transition-colors hover:border-[#648CFF]/35 hover:bg-slate-800 hover:text-[#E5ECF5]"
            >
              <Github className="h-4 w-4" />
              GitHub
            </a>
          </motion.div>
        </div>
      </Reveal>
    </section>
  );
}
