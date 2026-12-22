import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Menu, X } from "lucide-react";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#060B14]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Custom Logo + Name */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 to-teal-500/10">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-cyan-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12h4l3-7 4 14 3-7h4" />
            </svg>
          </div>
          <span className="text-base font-semibold tracking-tight text-white">
            TachyonPulse
          </span>
        </Link>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Landing">
          <div
            className="relative"
            onMouseEnter={() => setProductOpen(true)}
            onMouseLeave={() => setProductOpen(false)}
          >
            <button
              type="button"
              onClick={() => setProductOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-sm font-medium text-slate-300 transition-colors hover:text-white"
            >
              Product
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>
            {productOpen && (
              <div className="absolute left-0 top-full pt-2">
                <div className="w-56 rounded-xl border border-slate-800 bg-[#0D1526] p-2 shadow-2xl">
                  <a
                    href="#showcase"
                    onClick={() => setProductOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white"
                  >
                    <span className="block font-medium text-white">
                      Dashboard Showcase
                    </span>
                    <span className="text-slate-400">
                      Unified monitoring &amp; profiling view
                    </span>
                  </a>
                  <a
                    href="#python-profiling"
                    onClick={() => setProductOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white"
                  >
                    <span className="block font-medium text-white">
                      Python Deep Dive
                    </span>
                    <span className="text-slate-400">
                      Async stacks, flame graphs &amp; blocking
                    </span>
                  </a>
                  <a
                    href="#workflow"
                    onClick={() => setProductOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white"
                  >
                    <span className="block font-medium text-white">
                      How It Works
                    </span>
                    <span className="text-slate-400">
                      Four-step observability workflow
                    </span>
                  </a>
                </div>
              </div>
            )}
          </div>

          <a
            href="#features"
            className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            Features
          </a>
          <a
            href="#solutions"
            className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            Solutions
          </a>
          <a
            href="#faq"
            className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            Resources
          </a>
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/dashboard"
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            Sign In
          </Link>
          <Link
            to="/dashboard"
            className="rounded-lg bg-gradient-to-r from-cyan-500 to-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-sm transition-all hover:from-cyan-400 hover:to-teal-400"
          >
            Get Started
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:text-white md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-800 bg-[#080E1A] px-4 py-4 md:hidden">
          <div className="flex flex-col space-y-3">
            <a
              href="#showcase"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-300 hover:text-white"
            >
              Product
            </a>
            <a
              href="#features"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-300 hover:text-white"
            >
              Features
            </a>
            <a
              href="#solutions"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-300 hover:text-white"
            >
              Solutions
            </a>
            <a
              href="#faq"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-300 hover:text-white"
            >
              Resources
            </a>
            <div className="flex gap-3 border-t border-slate-800 pt-3">
              <Link
                to="/dashboard"
                className="flex-1 rounded-lg border border-slate-700 py-2 text-center text-sm font-medium text-slate-200"
              >
                Sign In
              </Link>
              <Link
                to="/dashboard"
                className="flex-1 rounded-lg bg-cyan-500 py-2 text-center text-sm font-semibold text-slate-950"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
