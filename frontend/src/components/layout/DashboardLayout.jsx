import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  Globe,
  Cpu,
  Flame,
  GitCompare,
  Bell,
  FileText,
  Settings,
} from "lucide-react";

export default function DashboardLayout({ backendHealth }) {
  const menuItems = [
    { name: "Overview", path: "/", icon: LayoutDashboard },
    { name: "Websites", path: "/websites", icon: Globe },
    { name: "Python Profiler", path: "/profiler", icon: Cpu },
    { name: "Flame Graphs", path: "/flame-graphs", icon: Flame },
    {
      name: "Differential Analysis",
      path: "/differential-analysis",
      icon: GitCompare,
    },
    { name: "Alerts", path: "/alerts", icon: Bell },
    { name: "Reports", path: "/reports", icon: FileText },
    { name: "Settings", path: "/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* Sidebar */}
      <aside className="w-64 bg-white border-r min-h-screen p-5">

        <div className="flex items-center gap-3 mb-10">
          <div className="bg-blue-600 text-white p-3 rounded-lg">
            <Activity size={24} />
          </div>

          <div>
            <h2 className="font-bold text-lg text-gray-800">
              TachyonPulse
            </h2>
            <p className="text-xs text-gray-500">
              Application Observability
            </p>
          </div>
        </div>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg
                  transition-colors ${
                    isActive
                      ? "bg-blue-100 text-blue-700 font-semibold"
                      : "text-gray-600 hover:bg-gray-100"
                  }`
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">

        <header className="bg-white border-b px-6 py-5 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">
            TachyonPulse
          </h1>

          <span className="text-sm text-gray-500">
            Developer
          </span>
        </header>

        <div className="p-6">
          <Outlet />
        </div>

      </main>

    </div>
  );
}