import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-[#060B14] py-12 text-slate-400">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="sm:col-span-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 text-cyan-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-white">
              TachyonPulse
            </span>
          </div>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400">
            Complete Visibility. Faster Insights. Better Performance. Unified
            website monitoring and Python application observability.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Product
          </p>
          <ul className="mt-3 space-y-2 text-xs">
            <li>
              <Link to="/dashboard" className="hover:text-cyan-400">
                Dashboard Overview
              </Link>
            </li>
            <li>
              <a href="#showcase" className="hover:text-cyan-400">
                Interface Showcase
              </a>
            </li>
            <li>
              <a href="#workflow" className="hover:text-cyan-400">
                How It Works
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-cyan-400">
                FAQ
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Features &amp; Source
          </p>
          <ul className="mt-3 space-y-2 text-xs">
            <li>
              <Link to="/websites" className="hover:text-cyan-400">
                Website Monitoring
              </Link>
            </li>
            <li>
              <Link to="/profiler" className="hover:text-cyan-400">
                Python Profiler
              </Link>
            </li>
            <li>
              <Link to="/flame-graphs" className="hover:text-cyan-400">
                Flame Graphs
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/tarun-1313/TachyonPulse"
                target="_blank"
                rel="noreferrer"
                className="hover:text-cyan-400"
              >
                GitHub Repository
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-slate-800/80 px-4 pt-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <p>&copy; {new Date().getFullYear()} TachyonPulse. All rights reserved.</p>
        <p>Built for developers &amp; engineering teams.</p>
      </div>
    </footer>
  );
}
