
import React, { useState } from "react";
import { Flame } from "lucide-react";

export default function FlameGraphsPage() {
  // Profiling states
  const [mode, setMode] = useState("CPU");
  const [profile, setProfile] = useState("On-CPU");
  const [zoom, setZoom] = useState(1);
  const [showGraph, setShowGraph] = useState(true);

  // Async Await Chain state
  const [expandedCalls, setExpandedCalls] = useState({
    1: true,
    2: true,
  });

  // Thread search state
  const [searchThread, setSearchThread] = useState("");

  // Async Await Chain demo data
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

  // Toggle function calls
  const toggleCall = (id) => {
    setExpandedCalls((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Render function call tree
  const renderCall = (call, depth = 0) => (
    <div
      key={call.id}
      style={{ marginLeft: `${depth * 20}px` }}
      className="border-l-2 border-orange-300 pl-3 py-2"
    >
      <button
        type="button"
        onClick={() => toggleCall(call.id)}
        className="font-semibold text-gray-800 hover:text-orange-600"
      >
        {expandedCalls[call.id] ? "−" : "+"} {call.name}
      </button>

      <p className="text-sm text-gray-500">
        File: {call.file}
      </p>

      <p className="text-sm text-gray-500">
        Line: {call.line}
      </p>

      {expandedCalls[call.id] &&
        call.children.map((child) =>
          renderCall(child, depth + 1)
        )}
    </div>
  );

  // Profiling summary
  const summaryCards = [
    { title: "Process ID", value: "1024" },
    { title: "Profiling Mode", value: profile },
    { title: "Duration", value: "2.5 sec" },
    { title: "Total Samples", value: "15,240" },
    { title: "Threads", value: "8" },
    { title: "Tasks", value: "24" },
    { title: "Status", value: "Completed" },
  ];

  // Flame graph demo data
  const graphData = [
    { name: "Main Function", width: 100, color: "#e76f51" },
    { name: "Process Data", width: 75, color: "#f4a261" },
    { name: "API Call", width: 55, color: "#e9c46a" },
    { name: "Load Data", width: 35, color: "#2a9d8f" },
    { name: "Calculate", width: 25, color: "#457b9d" },
  ];

  // Thread demo data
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

  // Filter threads
  const filteredThreads = threads.filter((thread) =>
    thread.id.toLowerCase().includes(searchThread.toLowerCase()) ||
    thread.name.toLowerCase().includes(searchThread.toLowerCase())
  );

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
          <p>
            Selected Profiling Type: <b>{mode}</b>
          </p>

          <p>
            Selected Profiling Mode: <b>{profile}</b>
          </p>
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

        {/* Legend */}
        <div className="flex gap-5 flex-wrap text-sm">
          <span>🟠 CPU Intensive</span>
          <span>🟡 Normal Usage</span>
          <span>🟢 Low Usage</span>
        </div>

        {/* Graph Container */}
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
                  onClick={() => setZoom(Math.min(zoom + 0.2, 2))}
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

      {/* Async Await Chain UI */}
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

      {/* Thread Stack Viewer */}
      <div className="bg-white border rounded-xl p-5 mt-6">

        <h2 className="text-xl font-bold mb-2">
          Thread Stack Viewer
        </h2>

        <p className="text-gray-500 mb-4">
          View thread IDs, thread names and stack frames.
        </p>

        {/* Thread Search */}
        <input
          type="text"
          placeholder="Search Thread ID or Name..."
          value={searchThread}
          onChange={(e) => setSearchThread(e.target.value)}
          className="w-full border rounded-lg p-3 mb-5"
        />

        {/* Filtered Threads */}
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
          <p className="text-gray-500">
            No threads found.
          </p>
        )}

      </div>

    </div>
  );
}
