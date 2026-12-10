import React from "react";
import { NavLink } from "react-router-dom";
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
  { to: "/", label: "Overview", icon: LayoutDashboard },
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
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#263244] bg-[#111827] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#263244] px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight text-white">
                TachyonPulse
              </span>
              <span className="block text-[11px] text-slate-400">
                Week 1 Foundation
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#263244] p-4">
          <div className="rounded-lg border border-[#263244] bg-[#151D2B] p-3">
            <p className="text-xs font-medium text-slate-200">
              Platform Status
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Week 1 UI &amp; API foundation. Real monitoring &amp; profiling
              begin in Week 2.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
