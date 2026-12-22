import React from "react";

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
    <section className="border-b border-slate-800/70 bg-[#060B14] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built with Modern Development Technologies.
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Powered by proven open-source tools across backend telemetry,
            storage, and visualization.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {TECHNOLOGIES.map((tech) => (
            <div
              key={tech.name}
              className="rounded-xl border border-slate-800 bg-[#0D1526] p-4 text-center transition-colors hover:border-cyan-500/40"
            >
              <p className="font-mono text-sm font-semibold text-cyan-300">
                {tech.name}
              </p>
              <p className="mt-1 text-xs text-slate-400">{tech.role}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
