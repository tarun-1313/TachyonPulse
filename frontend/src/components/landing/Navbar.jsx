import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { MOTION_EASE } from "./MotionPrimitives";

const NAV_LINKS = [
  { id: "features", label: "Features", href: "#features" },
  { id: "solutions", label: "Solutions", href: "#solutions" },
  { id: "faq", label: "Resources", href: "#faq" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const ids = ["showcase", "python-profiling", "workflow", "features", "solutions", "faq"];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: [0.1, 0.35] }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const isProductActive =
    activeSection === "showcase" ||
    activeSection === "python-profiling" ||
    activeSection === "workflow";

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-slate-800/80 bg-[#060B14]/85 shadow-lg shadow-black/25 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent backdrop-blur-none"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Custom Logo + Name */}
        <Link to="/" className="group flex items-center gap-2.5">
          <motion.div
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.96 }}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 to-teal-500/10 shadow-sm shadow-cyan-500/10 transition-colors group-hover:border-cyan-400/50"
          >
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
          </motion.div>
          <span className="text-base font-semibold tracking-tight text-white transition-colors group-hover:text-cyan-300">
            TachyonPulse
          </span>
        </Link>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Landing">
          <div
            className="relative py-2"
            onMouseEnter={() => setProductOpen(true)}
            onMouseLeave={() => setProductOpen(false)}
          >
            <button
              type="button"
              onClick={() => setProductOpen((v) => !v)}
              aria-expanded={productOpen}
              className={`relative inline-flex items-center gap-1 text-sm font-medium transition-colors ${
                isProductActive
                  ? "text-cyan-300"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Product
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                  productOpen ? "rotate-180 text-cyan-400" : ""
                }`}
              />
              {isProductActive && (
                <motion.span
                  layoutId="landing-nav-indicator"
                  className="absolute -bottom-1.5 left-0 right-0 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-teal-400"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </button>

            <AnimatePresence>
              {productOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: MOTION_EASE }}
                  className="absolute left-0 top-full pt-1"
                >
                  <div className="w-60 rounded-xl border border-slate-800 bg-[#0D1526]/95 p-2 shadow-2xl shadow-black/60 backdrop-blur-xl">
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`group relative py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "text-cyan-300"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {item.label}
                {isActive ? (
                  <motion.span
                    layoutId="landing-nav-indicator"
                    className="absolute bottom-0.5 left-0 right-0 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-teal-400"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                ) : (
                  <span className="absolute bottom-0.5 left-0 right-0 h-0.5 origin-left scale-x-0 rounded-full bg-cyan-400/60 transition-transform duration-200 group-hover:scale-x-100" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/dashboard"
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            Sign In
          </Link>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Link
              to="/dashboard"
              className="group inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-sm shadow-cyan-500/20 transition-all hover:from-cyan-400 hover:to-teal-400 hover:shadow-cyan-400/30"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg border border-slate-800 p-2 text-slate-300 transition-colors hover:border-slate-700 hover:text-white md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className="overflow-hidden border-t border-slate-800 bg-[#080E1A]/95 backdrop-blur-xl md:hidden"
          >
            <div className="flex flex-col space-y-3 px-4 py-4">
              <a
                href="#showcase"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/50 hover:text-white"
              >
                Product
              </a>
              <a
                href="#features"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/50 hover:text-white"
              >
                Features
              </a>
              <a
                href="#solutions"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/50 hover:text-white"
              >
                Solutions
              </a>
              <a
                href="#faq"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/50 hover:text-white"
              >
                Resources
              </a>
              <div className="flex gap-3 border-t border-slate-800 pt-3">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-slate-700 py-2 text-center text-sm font-medium text-slate-200"
                >
                  Sign In
                </Link>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-gradient-to-r from-cyan-500 to-teal-500 py-2 text-center text-sm font-semibold text-slate-950"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
