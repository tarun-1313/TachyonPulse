import React from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Activity,
  Bell,
  Cpu,
  FileBarChart2,
  Flame,
  GitCompare,
  GitFork,
  Globe,
  LayoutDashboard,
  Network,
  Settings,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/websites", label: "Websites", icon: Globe },
  { to: "/service-map", label: "Service Map", icon: Network },
  { to: "/tracing", label: "Tracing", icon: GitFork },
  { to: "/profiler", label: "Python Profiler", icon: Cpu },
  { to: "/flame-graphs", label: "Flame Graphs", icon: Flame },
  { to: "/differential", label: "Differential", icon: GitCompare },
  { to: "/incidents", label: "Incidents", icon: ShieldAlert },
  { to: "/recommendations", label: "Recommendations", icon: Sparkles },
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
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/[0.07] bg-[#0B1221] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-5">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 rounded-lg transition-opacity hover:opacity-85"
            title="Go to TachyonPulse Landing Page"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#45D6C5]/25 bg-gradient-to-br from-[#45D6C5]/15 to-[#648CFF]/10 text-[#45D6C5]">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[15px] font-semibold tracking-tight text-[#E5ECF5]">
                TachyonPulse
              </span>
              <span className="block text-[11px] font-medium text-[#8E9FB8]">
                Application Observability
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8E9FB8] transition-colors hover:bg-[#1D2B40] hover:text-[#E5ECF5] lg:hidden"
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
                    ? "bg-[#111C2D] text-[#45D6C5]"
                    : "text-[#8E9FB8] hover:bg-[#111C2D]/60 hover:text-[#E5ECF5]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#45D6C5]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive
                        ? "text-[#45D6C5]"
                        : "text-[#8E9FB8] group-hover:text-[#E5ECF5]"
                    }`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/[0.07] p-4">
          <div className="rounded-xl border border-white/[0.06] bg-[#111C2D] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#E5ECF5]">
                Observability Suite
              </p>
              <span className="h-2 w-2 rounded-full bg-[#45D6C5]" />
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#8E9FB8]">
              Live HTTP checks, local agent profiling &amp; async flame graphs.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
