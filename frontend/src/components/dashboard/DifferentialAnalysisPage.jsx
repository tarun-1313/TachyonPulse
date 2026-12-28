import React, { useState } from "react";
import { GitCompareArrows } from "lucide-react";

export default function DifferentialAnalysisPage() {
  const [commitA, setCommitA] = useState("Commit A");
  const [commitB, setCommitB] = useState("Commit B");
  const [compared, setCompared] = useState(false);

  const commits = [
    "Commit A",
    "Commit B",
    "Commit C",
    "Commit D"
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">

      {/* Heading */}
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-blue-100 p-3 rounded-xl">
          <GitCompareArrows
            className="text-blue-600"
            size={28}
          />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Differential Analysis
          </h1>
          <p className="text-gray-500">
            Compare performance between two commits.
          </p>
        </div>
      </div>

      {/* Commit Selection */}
      <div className="bg-white border rounded-xl p-6 shadow-sm">

        <h2 className="text-lg font-semibold mb-5">
          Select Commits
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Commit A */}
          <div>
            <label className="block font-medium mb-2">
              Commit A (Baseline)
            </label>

            <select
              value={commitA}
              onChange={(e) => {
                setCommitA(e.target.value);
                setCompared(false);
              }}
              className="w-full border rounded-lg p-3"
            >
              {commits.map((commit) => (
                <option key={commit} value={commit}>
                  {commit}
                </option>
              ))}
            </select>
          </div>

          {/* Commit B */}
          <div>
            <label className="block font-medium mb-2">
              Commit B (Current)
            </label>

            <select
              value={commitB}
              onChange={(e) => {
                setCommitB(e.target.value);
                setCompared(false);
              }}
              className="w-full border rounded-lg p-3"
            >
              {commits.map((commit) => (
                <option key={commit} value={commit}>
                  {commit}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Compare Button */}
        <button
          onClick={() => setCompared(true)}
          disabled={commitA === commitB}
          className="mt-6 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
        >
          Compare Commits
        </button>

        {commitA === commitB && (
          <p className="text-red-500 mt-3">
            Please select two different commits.
          </p>
        )}

      </div>

      {/* Comparison Result */}
      {compared && (
        <div className="bg-white border rounded-xl p-6 mt-6">
          <h2 className="text-xl font-semibold mb-3">
            Comparison Results
          </h2>

          <p className="text-gray-600">
            Comparing {commitA} with {commitB}.
          </p>

          <p className="text-green-600 mt-3">
            Commit selection completed successfully!
          </p>
        </div>
      )}

    </div>
  );
}