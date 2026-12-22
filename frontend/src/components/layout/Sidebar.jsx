import React from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Activity,
  Bell,
  Cpu,
  FileBarChart2,
  Flame,
  Globe,
  LayoutDashboard,
  Settings,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/websites", label: "Websites", icon: Globe },
  { to: "/profiler", label: "Python Profiler", icon: Cpu },
  { to: "/flame-graphs", label: "Flame Graphs", icon: Flame },
  { to: "/alerts", label: "Alerts", icon: Bell },
  { to: "/reports", label: "Reports", icon: FileBarChart2 },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800/80 bg-[#080E1A] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 rounded-lg transition-opacity hover:opacity-85"
            title="Go to TachyonPulse Landing Page"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 to-teal-500/10 text-cyan-400">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[15px] font-semibold tracking-tight text-white">
                TachyonPulse
              </span>
              <span className="block text-[11px] font-medium text-slate-400">
                Application Observability
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/dashboard"}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? "bg-cyan-500/10 text-cyan-300"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-cyan-400"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive
                        ? "text-cyan-400"
                        : "text-slate-400 group-hover:text-white"
                    }`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-white">
                Observability Suite
              </p>
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Live HTTP checks, local agent profiling &amp; async flame graphs.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
