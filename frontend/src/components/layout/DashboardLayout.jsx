import React, { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const PAGE_TITLES = {
  "/dashboard": "Overview",
  "/websites": "Websites",
  "/profiler": "Python Profiler",
  "/flame-graphs": "Flame Graphs",
  "/differential": "Differential Analysis",
  "/service-map": "Service Map",
  "/tracing": "Distributed Tracing",
  "/incidents": "Incidents & Rules",
  "/recommendations": "AI Recommendations",
  "/alerts": "Alerts",
  "/reports": "Reports",
  "/settings": "Settings",
};

export default function DashboardLayout({
  backendHealth,
  searchQuery = "",
  onSearchChange = () => {},
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || "TachyonPulse";

  return (
    <div className="flex min-h-screen bg-[#080D18] text-[#E5ECF5]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          pageTitle={pageTitle}
          backendHealth={backendHealth}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onMenuClick={() => setSidebarOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
