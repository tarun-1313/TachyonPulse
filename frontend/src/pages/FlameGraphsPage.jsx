
import React, { useState } from "react";
import { Flame } from "lucide-react";

export default function FlameGraphsPage() {
  const [mode, setMode] = useState("CPU");
  const [profile, setProfile] = useState("On-CPU");
  const [zoom, setZoom] = useState(1);
  const [showGraph, setShowGraph] = useState(true);
  const [searchThread, setSearchThread] = useState("");

  const [expandedCalls, setExpandedCalls] = useState({
    1: true,
    2: true,
  });

  // Day 4: Async Await Chain
  const asyncCalls = [
    {
      id: "1",
      name: "fetchUserData()",
      file: "src/services/userService.js",
      line: 12,
      children: [
        {
          id: "2",
          name: "fetchUserAPI()",
          file: "src/services/api.js",
          line: 25,
          children: [
            {
              id: "3",
              name: "processResponse()",
              file: "src/utils/response.js",
              line: 40,
              children: [],
            },
          ],
        },
      ],
    },
  ];

  const toggleCall = (id) => {
    setExpandedCalls((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const renderCall = (call, depth = 0) => (
    <div
      key={call.id}
      style={{ marginLeft: `${depth * 20}px` }}
      className="border-l-2 border-orange-300 pl-3 py-2"
    >
      <button
        onClick={() => toggleCall(call.id)}
        className="font-semibold text-gray-800 hover:text-orange-600"
      >
        {expandedCalls[call.id] ? "−" : "+"} {call.name}
      </button>

      <p className="text-sm text-gray-500">File: {call.file}</p>
      <p className="text-sm text-gray-500">Line: {call.line}</p>

      {expandedCalls[call.id] &&
        call.children.map((child) =>
          renderCall(child, depth + 1)
        )}
    </div>
  );

  // Profiling Summary
  const summaryCards = [
    { title: "Process ID", value: "1024" },
    { title: "Profiling Mode", value: profile },
    { title: "Duration", value: "2.5 sec" },
    { title: "Total Samples", value: "15,240" },
    { title: "Threads", value: "8" },
    { title: "Tasks", value: "24" },
    { title: "Status", value: "Completed" },
  ];

  // Flame Graph Data
  const graphData = [
    { name: "Main Function", width: 100, color: "#e76f51" },
    { name: "Process Data", width: 75, color: "#f4a261" },
    { name: "API Call", width: 55, color: "#e9c46a" },
    { name: "Load Data", width: 35, color: "#2a9d8f" },
    { name: "Calculate", width: 25, color: "#457b9d" },
  ];

  // Day 5: Thread Data
  const threads = [
    {
      id: "101",
      name: "Main Thread",
      frames: [
        "main()",
        "handleRequest()",
        "processData()",
        "databaseQuery()",
      ],
    },
    {
      id: "102",
      name: "Worker Thread",
      frames: [
        "workerStart()",
        "fetchData()",
        "processResult()",
      ],
    },
    {
      id: "103",
      name: "Render Thread",
      frames: [
        "renderPage()",
        "updateUI()",
        "drawComponents()",
      ],
    },
  ];

  const filteredThreads = threads.filter((thread) =>
    thread.id.toLowerCase().includes(searchThread.toLowerCase()) ||
    thread.name.toLowerCase().includes(searchThread.toLowerCase())
  );

  // Day 6: Overhead Audit
  const auditData = [
    {
      metric: "Throughput",
      baseline: "1200 req/s",
      tachyon: "1800 req/s",
    },
    {
      metric: "Average Latency",
      baseline: "120 ms",
      tachyon: "80 ms",
    },
    {
      metric: "P95 Latency",
      baseline: "250 ms",
      tachyon: "150 ms",
    },
    {
      metric: "P99 Latency",
      baseline: "400 ms",
      tachyon: "220 ms",
    },
  ];

  // Day 7: Detection History
  const detectionHistory = [
    {
      function: "handleRequest()",
      file: "server.js",
      line: 45,
      duration: "250 ms",
      severity: "High",
      time: "10:30 AM",
    },
    {
      function: "fetchData()",
      file: "api.js",
      line: 28,
      duration: "120 ms",
      severity: "Medium",
      time: "10:45 AM",
    },
    {
      function: "processData()",
      file: "utils.js",
      line: 67,
      duration: "80 ms",
      severity: "Low",
      time: "11:00 AM",
    },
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

      {/* Profiling Summary */}
      <div>
        <h2 className="text-xl font-bold text-[#172B4D] mb-4">
          Profiling Summary
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {summaryCards.map((item) => (
            <div
              key={item.title}
              className="bg-white border rounded-xl p-5 shadow-sm"
            >
              <p className="text-sm text-gray-500">{item.title}</p>
              <h3 className="text-2xl font-bold text-[#172B4D] mt-2">
                {item.value}
              </h3>
            </div>
          ))}
        </div>
      </div>

      {/* Flame Graph Viewer */}
      <div className="bg-white border rounded-xl p-5 space-y-4">
        <div className="flex justify-between items-center flex-wrap gap-3">
          <h2 className="text-xl font-bold text-[#172B4D]">
            Flame Graph Viewer
          </h2>

          <button
            onClick={() => setZoom(1)}
            className="bg-orange-500 text-white px-4 py-2 rounded-lg"
          >
            Reset Zoom
          </button>
        </div>

        <div className="flex gap-5 flex-wrap text-sm">
          <span>🟠 CPU Intensive</span>
          <span>🟡 Normal Usage</span>
          <span>🟢 Low Usage</span>
        </div>

        <div className="bg-gray-100 border rounded-lg p-5 overflow-auto min-h-64">
          {showGraph ? (
            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top left",
              }}
            >
              {graphData.map((item) => (
                <div
                  key={item.name}
                  onClick={() =>
                    setZoom(Math.min(zoom + 0.2, 2))
                  }
                  style={{
                    width: `${item.width}%`,
                    backgroundColor: item.color,
                  }}
                  className="p-3 mb-2 rounded text-white font-semibold cursor-pointer"
                >
                  {item.name}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <h3 className="text-xl font-bold">
                No Flame Graph Available
              </h3>
              <p className="text-gray-500 mt-2">
                Upload profiling data to view the flame graph.
              </p>
            </div>
          )}
        </div>

        <div className="flex gap-3 flex-wrap">
          <button
            onClick={() => setShowGraph(!showGraph)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg"
          >
            {showGraph ? "Show Empty State" : "Show Flame Graph"}
          </button>

          <button
            onClick={() => setZoom(Math.min(zoom + 0.2, 2))}
            className="bg-gray-700 text-white px-4 py-2 rounded-lg"
          >
            Zoom In
          </button>
        </div>
      </div>

      {/* Day 4: Async Await Chain */}
      <div className="bg-white border rounded-xl p-5 mt-6">
        <h2 className="text-xl font-bold text-gray-800 mb-2">
          Async Await Chain
        </h2>

        <p className="text-sm text-gray-500 mb-4">
          View nested function calls and their execution flow.
        </p>

        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="font-semibold mb-3">
            Function Call Tree
          </h3>
          {asyncCalls.map((call) => renderCall(call))}
        </div>
      </div>

      {/* Day 5: Thread Stack Viewer */}
      <div className="bg-white border rounded-xl p-5 mt-6">
        <h2 className="text-xl font-bold mb-2">
          Thread Stack Viewer
        </h2>

        <p className="text-gray-500 mb-4">
          View thread IDs, thread names and stack frames.
        </p>

        <input
          type="text"
          placeholder="Search Thread ID or Name..."
          value={searchThread}
          onChange={(e) => setSearchThread(e.target.value)}
          className="w-full border rounded-lg p-3 mb-5"
        />

        {filteredThreads.length > 0 ? (
          filteredThreads.map((thread) => (
            <div
              key={thread.id}
              className="border rounded-lg p-4 mb-4"
            >
              <h3 className="font-semibold text-lg">
                Thread ID: {thread.id}
              </h3>

              <p className="text-gray-600 mb-3">
                Thread Name: {thread.name}
              </p>

              <h4 className="font-semibold mb-2">
                Stack Frames:
              </h4>

              {thread.frames.map((frame, index) => (
                <div
                  key={index}
                  className="bg-orange-50 p-2 rounded mb-2"
                >
                  {index + 1}. {frame}
                </div>
              ))}
            </div>
          ))
        ) : (
          <p className="text-gray-500">No threads found.</p>
        )}
      </div>

      {/* Day 6: Overhead Audit */}
      <div className="bg-white border rounded-xl p-5 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-2">
          Overhead Audit
        </h2>

        <p className="text-sm text-gray-500 mb-5">
          Compare Baseline vs TachyonPulse performance.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-gray-100">
                <th className="border p-3">Metric</th>
                <th className="border p-3">Baseline</th>
                <th className="border p-3">TachyonPulse</th>
              </tr>
            </thead>

            <tbody>
              {auditData.map((item) => (
                <tr key={item.metric}>
                  <td className="border p-3 font-semibold">
                    {item.metric}
                  </td>
                  <td className="border p-3">{item.baseline}</td>
                  <td className="border p-3 text-green-600 font-semibold">
                    {item.tachyon}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Day 7: Detected Functions */}
      <div className="bg-white border rounded-xl p-5 mt-6">
        <h2 className="text-xl font-bold text-gray-800 mb-2">
          Detected Functions
        </h2>

        <p className="text-sm text-gray-500 mb-5">
          Identify functions causing performance bottlenecks.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 text-gray-700">
                <th className="p-3">Function</th>
                <th className="p-3">File Name</th>
                <th className="p-3">Line Number</th>
                <th className="p-3">Blocking Duration</th>
                <th className="p-3">Severity</th>
              </tr>
            </thead>

            <tbody>
              {detectionHistory.map((item, index) => (
                <tr key={index} className="border-b text-sm">
                  <td className="p-3 font-medium">
                    {item.function}
                  </td>
                  <td className="p-3">{item.file}</td>
                  <td className="p-3">{item.line}</td>
                  <td className="p-3">{item.duration}</td>
                  <td className="p-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        item.severity === "High"
                          ? "bg-red-100 text-red-600"
                          : item.severity === "Medium"
                          ? "bg-yellow-100 text-yellow-600"
                          : "bg-green-100 text-green-600"
                      }`}
                    >
                      {item.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Detection History */}
        <h3 className="text-lg font-bold mt-6 mb-3">
          Detection History
        </h3>

        <div className="space-y-3">
          {detectionHistory.map((item, index) => (
            <div
              key={index}
              className="flex justify-between items-center border rounded-lg p-3"
            >
              <div>
                <p className="font-medium text-gray-800">
                  {item.function}
                </p>
                <p className="text-sm text-gray-500">
                  {item.file} : {item.line}
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm font-semibold">
                  {item.duration}
                </p>
                <p className="text-xs text-gray-500">
                  {item.time}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}