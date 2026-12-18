import React, { useState } from "react";
import { Flame } from "lucide-react";

export default function FlameGraphsPage() {
  const [mode, setMode] = useState("CPU");
  const [profile, setProfile] = useState("On-CPU");

  const summaryCards = [
    { title: "Process ID", value: "1024" },
    { title: "Profiling Mode", value: profile },
    { title: "Duration", value: "2.5 sec" },
    { title: "Total Samples", value: "15,240" },
    { title: "Threads", value: "8" },
    { title: "Tasks", value: "24" },
    { title: "Status", value: "Completed" },
  ];

  return (
    <div className="p-6 space-y-6">

      {/* Heading */}
      <div className="flex items-center gap-3">
        <div className="p-3 bg-orange-100 rounded-xl">
          <Flame className="h-7 w-7 text-orange-600" />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-[#172B4D]">
            Flame Graphs
          </h1>
          <p className="text-sm text-gray-500">
            Analyze application performance and identify bottlenecks.
          </p>
        </div>
      </div>

      {/* Profiling Controls */}
      <div className="bg-white border rounded-xl p-5 space-y-4">
        <h2 className="font-semibold text-lg">
          Profiling Controls
        </h2>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setMode("CPU")}
            className={`px-5 py-2 rounded-lg ${
              mode === "CPU"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            CPU Profiling
          </button>

          <button
            onClick={() => setMode("Memory")}
            className={`px-5 py-2 rounded-lg ${
              mode === "Memory"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            Memory Profiling
          </button>

          <select
            value={profile}
            onChange={(e) => setProfile(e.target.value)}
            className="border rounded-lg px-4 py-2"
          >
            <option value="On-CPU">On-CPU</option>
            <option value="Off-CPU">Off-CPU</option>
            <option value="Wall Clock">Wall Clock</option>
          </select>
        </div>

        <div className="bg-gray-50 p-4 rounded-lg">
          <p>Selected Profiling Type: <b>{mode}</b></p>
          <p>Selected Profiling Mode: <b>{profile}</b></p>
        </div>
      </div>

      {/* Profiling Summary Cards */}
      <div className="mt-8">
        <h2 className="text-xl font-bold text-[#172B4D] mb-4">
          Profiling Summary
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {summaryCards.map((item) => (
            <div
              key={item.title}
              className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm"
            >
              <p className="text-sm text-gray-500">
                {item.title}
              </p>

              <h3 className="text-2xl font-bold text-[#172B4D] mt-2">
                {item.value}
              </h3>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}