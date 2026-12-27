import React from "react";
import { Link } from "react-router-dom";
import { FooterCyberWave } from "./CyberBackground";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#080D18] py-12 text-[#8E9FB8]">
      <FooterCyberWave />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#648CFF]/35 to-transparent"
      />
      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="sm:col-span-2">
          <Link to="/" className="group inline-flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#648CFF]/25 bg-[#648CFF]/10 transition-colors group-hover:border-cyan-400/50">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 text-[#45D6C5]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-[#E5ECF5] transition-colors group-hover:text-[#648CFF]">
              TachyonPulse
            </span>
          </Link>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#8E9FB8]">
            Complete Visibility. Faster Insights. Better Performance. Unified
            website monitoring and Python application observability.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E5ECF5]">
            Product
          </p>
          <ul className="mt-3 space-y-2 text-xs">
            <li>
              <Link
                to="/dashboard"
                className="transition-colors duration-150 hover:text-[#45D6C5]"
              >
                Dashboard Overview
              </Link>
            </li>
            <li>
              <a
                href="#showcase"
                className="transition-colors duration-150 hover:text-[#45D6C5]"
              >
                Interface Showcase
              </a>
            </li>
            <li>
              <a
                href="#workflow"
                className="transition-colors duration-150 hover:text-[#45D6C5]"
              >
                How It Works
              </a>
            </li>
            <li>
              <a
                href="#faq"
                className="transition-colors duration-150 hover:text-[#45D6C5]"
              >
                FAQ
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E5ECF5]">
            Features &amp; Source
          </p>
          <ul className="mt-3 space-y-2 text-xs">
            <li>
              <Link
                to="/websites"
                className="transition-colors duration-150 hover:text-[#45D6C5]"
              >
                Website Monitoring
              </Link>
            </li>
            <li>
              <Link
                to="/profiler"
                className="transition-colors duration-150 hover:text-[#45D6C5]"
              >
                Python Profiler
              </Link>
            </li>
            <li>
              <Link
                to="/flame-graphs"
                className="transition-colors duration-150 hover:text-[#45D6C5]"
              >
                Flame Graphs
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/tarun-1313/TachyonPulse"
                target="_blank"
                rel="noreferrer"
                className="transition-colors duration-150 hover:text-[#45D6C5]"
              >
                GitHub Repository
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-white/[0.07] px-4 pt-6 text-xs text-[#6F829E] sm:flex-row sm:px-6 lg:px-8">
        <p>&copy; {new Date().getFullYear()} TachyonPulse. All rights reserved.</p>
        <p>Built for developers &amp; engineering teams.</p>
      </div>
    </footer>
  );
}
