import React from "react";
import {
  Bell,
  Menu,
  RefreshCw,
  Search,
  User,
  Wifi,
  WifiOff,
} from "lucide-react";

export default function Topbar({ pageTitle, backendHealth, onMenuClick }) {
  const { status, healthData, refresh } = backendHealth;

  const isConnected = status === "connected";
  const isChecking = status === "checking";

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#263244] bg-[#111827]/90 px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg border border-[#263244] bg-[#151D2B] p-2 text-slate-300 hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold text-white sm:text-xl">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            readOnly
            placeholder="Search monitors, agents..."
            aria-label="Search placeholder"
            className="w-56 rounded-lg border border-[#263244] bg-[#0B0F19] py-1.5 pl-9 pr-3 text-sm text-slate-300 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={refresh}
          title={
            isConnected
              ? `Backend connected (${healthData?.application} v${healthData?.version})`
              : "Backend disconnected — click to retry"
          }
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            isConnected
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
              : isChecking
                ? "border-blue-500/30 bg-blue-500/10 text-blue-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
          }`}
        >
          {isChecking ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : isConnected ? (
            <Wifi className="h-3.5 w-3.5" />
          ) : (
            <WifiOff className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">
            {isChecking
              ? "Checking API..."
              : isConnected
                ? "API Connected"
                : "API Disconnected"}
          </span>
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-lg border border-[#263244] bg-[#151D2B] p-2 text-slate-300 hover:text-white"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-500" />
        </button>

        <div className="flex items-center gap-2 rounded-lg border border-[#263244] bg-[#151D2B] px-2.5 py-1.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-500/20 text-purple-300">
            <User className="h-3.5 w-3.5" />
          </div>
          <span className="hidden text-xs font-medium text-slate-200 sm:inline">
            Developer
          </span>
        </div>
      </div>
    </header>
  );
}
