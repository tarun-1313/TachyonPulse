import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Github } from "lucide-react";

export default function FinalCTA() {
  return (
    <section className="relative overflow-hidden border-b border-slate-800/70 bg-[#080E1A] py-20">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-64 max-w-2xl rounded-full bg-cyan-500/10 blur-[110px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          See What&apos;s Really Happening Inside Your Applications.
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">
          Bring website monitoring and Python performance insights together with
          TachyonPulse.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:from-cyan-400 hover:to-teal-400"
          >
            Explore TachyonPulse
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="https://github.com/tarun-1313/TachyonPulse"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
          >
            <Github className="h-4 w-4" />
            View on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
