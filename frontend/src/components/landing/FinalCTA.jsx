import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Github } from "lucide-react";
import { Reveal } from "./MotionPrimitives";

export default function FinalCTA() {
  return (
    <section className="relative overflow-hidden border-b border-slate-800/70 bg-[#080E1A] py-24">
      <div
        className="tp-aurora pointer-events-none absolute inset-x-0 top-0 left-1/2 h-72 max-w-2xl -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-500/15 to-teal-500/15 blur-[110px]"
        aria-hidden="true"
      />

      <Reveal className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          See What&apos;s Really Happening{" "}
          <span className="bg-gradient-to-r from-cyan-400 to-teal-300 bg-clip-text text-transparent">
            Inside Your Applications.
          </span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">
          Bring website monitoring and Python performance insights together with
          TachyonPulse.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Link
              to="/dashboard"
              className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/25 transition-all hover:from-cyan-400 hover:to-teal-400 hover:shadow-cyan-400/35"
            >
              Explore TachyonPulse
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <a
              href="https://github.com/tarun-1313/TachyonPulse"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-500/40 hover:bg-slate-800 hover:text-white"
            >
              <Github className="h-4 w-4" />
              View on GitHub
            </a>
          </motion.div>
        </div>
      </Reveal>
    </section>
  );
}
