import React, { useState } from "react";

export default function DifferentialAnalysisPage() {
  const [commitA, setCommitA] = useState("Previous Version");
  const [commitB, setCommitB] = useState("Latest Version");
  const [showComparison, setShowComparison] = useState(false);

  const handleCompare = () => {
    setShowComparison(true);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">
          Differential Analysis
        </h1>

        <p className="text-gray-500 mt-2">
          Compare application performance between two commits.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Commit A */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            Commit A
          </h2>

          <label className="block text-gray-600 mb-2">
            Select First Commit
          </label>

          <select
            value={commitA}
            onChange={(e) => {
              setCommitA(e.target.value);
              setShowComparison(false);
            }}
            className="w-full border border-gray-300 rounded-lg p-3"
          >
            <option value="Previous Version">Previous Version</option>
            <option value="Version 1.0">Version 1.0</option>
            <option value="Version 2.0">Version 2.0</option>
            <option value="Latest Version">Latest Version</option>
          </select>
        </div>

        {/* Commit B */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            Commit B
          </h2>

          <label className="block text-gray-600 mb-2">
            Select Second Commit
          </label>

          <select
            value={commitB}
            onChange={(e) => {
              setCommitB(e.target.value);
              setShowComparison(false);
            }}
            className="w-full border border-gray-300 rounded-lg p-3"
          >
            <option value="Latest Version">Latest Version</option>
            <option value="Version 1.0">Version 1.0</option>
            <option value="Version 2.0">Version 2.0</option>
            <option value="Previous Version">Previous Version</option>
          </select>
        </div>

      </div>

      {/* Comparison Details */}
      <div className="bg-white rounded-xl shadow p-6 mt-8">

        <h2 className="text-xl font-bold text-gray-800 mb-5">
          Comparison Details
        </h2>

        <div className="space-y-3 text-gray-700">
          <p>
            <strong>Commit A:</strong> {commitA}
          </p>

          <p>
            <strong>Commit B:</strong> {commitB}
          </p>
        </div>

        <button
          onClick={handleCompare}
          disabled={commitA === commitB}
          className="mt-6 bg-blue-600 hover:bg-blue-700
          disabled:bg-gray-400 text-white font-semibold
          px-6 py-3 rounded-lg"
        >
          Compare Commits
        </button>

        {showComparison && (
          <div className="mt-5 bg-green-50 border border-green-200
          rounded-lg p-4 text-green-700">
            Commit selections are ready for comparison.
          </div>
        )}

      </div>

    </div>
  );
}