import React, { useState } from "react";

export default function DifferentialAnalysisPage() {

  // DAY 1: Commit selectors
  const [commitA, setCommitA] = useState("Commit A");
  const [commitB, setCommitB] = useState("Commit B");

  // DAY 2: Comparison summary cards
  const summaryCards = [
    {
      title: "Regressed Functions",
      count: 4,
      description: "Functions with increased CPU usage",
      color: "#dc2626",
      icon: "📉"
    },
    {
      title: "Improved Functions",
      count: 6,
      description: "Functions with reduced CPU usage",
      color: "#16a34a",
      icon: "📈"
    },
    {
      title: "New Functions",
      count: 3,
      description: "Newly added functions",
      color: "#2563eb",
      icon: "✨"
    },
    {
      title: "Removed Functions",
      count: 2,
      description: "Functions removed from code",
      color: "#9333ea",
      icon: "🗑️"
    }
  ];

  return (
    <div style={{
      padding: "25px",
      minHeight: "100vh",
      background: "#f8fafc",
      color: "#1e293b"
    }}>

      {/* DAY 1: Page heading */}
      <h1 style={{
        fontSize: "28px",
        fontWeight: "bold"
      }}>
        Differential Analysis
      </h1>

      <p style={{
        color: "#64748b",
        marginBottom: "25px"
      }}>
        Compare application performance between two commits.
      </p>

      {/* DAY 1: Commit selection */}
      <div style={{
        display: "flex",
        gap: "25px",
        flexWrap: "wrap",
        marginBottom: "35px"
      }}>

        <div>
          <label><b>Commit A</b></label>
          <br />

          <select
            value={commitA}
            onChange={(e) => setCommitA(e.target.value)}
            style={selectStyle}
          >
            <option>Commit A</option>
            <option>Previous Commit</option>
            <option>Version 1</option>
          </select>
        </div>

        <div>
          <label><b>Commit B</b></label>
          <br />

          <select
            value={commitB}
            onChange={(e) => setCommitB(e.target.value)}
            style={selectStyle}
          >
            <option>Commit B</option>
            <option>Latest Commit</option>
            <option>Version 2</option>
          </select>
        </div>

      </div>

      {/* DAY 2: Comparison summary */}
      <h2 style={{
        fontSize: "22px",
        marginBottom: "20px"
      }}>
        Comparison Summary
      </h2>

      <div style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "20px"
      }}>

        {summaryCards.map((card, index) => (

          <div
            key={index}
            style={{
              background: "#ffffff",
              padding: "22px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              borderLeft: `5px solid ${card.color}`,
              boxShadow: "0 3px 10px rgba(0,0,0,0.06)"
            }}
          >

            <div style={{ fontSize: "30px" }}>
              {card.icon}
            </div>

            <h3 style={{
              fontSize: "17px",
              marginTop: "12px"
            }}>
              {card.title}
            </h3>

            <h1 style={{
              fontSize: "32px",
              color: card.color,
              margin: "12px 0"
            }}>
              {card.count}
            </h1>

            <p style={{
              fontSize: "13px",
              color: "#64748b"
            }}>
              {card.description}
            </p>

          </div>

        ))}

      </div>

      {/* Selected commit information */}
      <div style={{
        marginTop: "30px",
        padding: "18px",
        background: "#ffffff",
        borderRadius: "10px",
        border: "1px solid #e2e8f0"
      }}>
        <h3>Selected Commits</h3>
        <p>Commit A: {commitA}</p>
        <p>Commit B: {commitB}</p>
      </div>

    </div>
  );
}

const selectStyle = {
  padding: "12px",
  marginTop: "8px",
  width: "220px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  background: "#ffffff",
  color: "#1e293b"
};