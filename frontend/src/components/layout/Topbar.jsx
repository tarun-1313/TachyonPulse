import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  Menu,
  RefreshCw,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";

export default function Topbar({
  pageTitle,
  backendHealth,
  searchQuery = "",
  onSearchChange = () => {},
  onMenuClick,
}) {
  const { status, healthData, refresh } = backendHealth;
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  const isConnected = status === "connected";
  const isChecking = status === "checking";

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#0B1221]/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-[10px] border border-white/[0.08] bg-[#111C2D] p-2 text-[#8E9FB8] transition-colors hover:bg-[#1D2B40] hover:text-[#E5ECF5] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold tracking-tight text-[#E5ECF5] sm:text-xl">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9FB8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter targets, alerts, reports..."
            aria-label="Filter targets, alerts, reports"
            className="w-60 rounded-[10px] border border-white/[0.08] bg-[#080D18] py-1.5 pl-9 pr-8 text-sm text-[#E5ECF5] placeholder-[#6F829E] transition-colors focus:border-[#648CFF] focus:bg-[#111C2D] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E9FB8] hover:text-[#E5ECF5]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={refresh}
          title={
            isConnected
              ? `Backend connected (${healthData?.application} v${healthData?.version})`
              : "Backend disconnected — click to retry"
          }
          className={`inline-flex items-center gap-2 rounded-[10px] border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
            isConnected
              ? "border-[#45D6C5]/25 bg-[#45D6C5]/10 text-[#45D6C5] hover:bg-[#45D6C5]/15"
              : isChecking
                ? "border-[#648CFF]/25 bg-[#648CFF]/10 text-[#648CFF]"
                : "border-[#F16D83]/25 bg-[#F16D83]/10 text-[#F16D83] hover:bg-[#F16D83]/15"
          }`}
        >
          {isChecking ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected ? "bg-[#45D6C5]" : "bg-[#F16D83]"
              }`}
            />
          )}
          <span className="hidden sm:inline">
            {isChecking
              ? "Checking API..."
              : isConnected
                ? "API Connected"
                : "API Disconnected"}
          </span>
        </button>

        <Link
          to="/alerts"
          aria-label="View alerts"
          title="View Alerts"
          className="rounded-[10px] border border-white/[0.08] bg-[#111C2D] p-2 text-[#8E9FB8] transition-colors hover:bg-[#1D2B40] hover:text-[#E5ECF5]"
        >
          <Bell className="h-4 w-4" />
        </Link>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-[10px] border border-white/[0.08] bg-[#111C2D] px-2.5 py-1.5 text-xs font-medium text-[#E5ECF5] transition-colors hover:bg-[#1D2B40]"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#648CFF]/15 text-[#648CFF]">
              <User className="h-3.5 w-3.5" />
            </div>
            <span className="hidden sm:inline">Developer</span>
            <ChevronDown className="h-3.5 w-3.5 text-[#8E9FB8]" />
          </button>

          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-white/[0.08] bg-[#111C2D] p-1.5 shadow-2xl"
            >
              <div className="border-b border-white/[0.07] px-3 py-2">
                <p className="text-xs font-semibold text-[#E5ECF5]">
                  Developer Workspace
                </p>
                <p className="text-[11px] text-[#8E9FB8]">
                  Branch: Tarun &middot; Week 2
                </p>
              </div>
              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
                role="menuitem"
                className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#E5ECF5] transition-colors hover:bg-[#1D2B40]"
              >
                <Settings className="h-3.5 w-3.5 text-[#8E9FB8]" />
                Platform Settings
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
