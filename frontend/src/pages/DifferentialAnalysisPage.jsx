import React, { useState } from "react";

export default function DifferentialAnalysisPage() {

  // DAY 1: Commit selection
  const [commitA, setCommitA] = useState("commit-a");
  const [commitB, setCommitB] = useState("commit-b");

  // DAY 2: Summary cards
  const summaryCards = [
    {
      title: "Regressed Functions",
      count: 4,
      description: "Functions with increased CPU usage",
      icon: "📉",
      color: "#dc2626",
      bg: "#fee2e2"
    },
    {
      title: "Improved Functions",
      count: 6,
      description: "Functions with reduced CPU usage",
      icon: "📈",
      color: "#16a34a",
      bg: "#dcfce7"
    },
    {
      title: "New Functions",
      count: 3,
      description: "Newly added functions",
      icon: "✨",
      color: "#2563eb",
      bg: "#dbeafe"
    },
    {
      title: "Removed Functions",
      count: 2,
      description: "Functions removed from code",
      icon: "🗑️",
      color: "#9333ea",
      bg: "#f3e8ff"
    }
  ];

  return (
    <div style={styles.page}>

      {/* DAY 1: Heading */}
      <h1 style={styles.heading}>
        Differential Analysis
      </h1>

      <p style={styles.subtitle}>
        Compare performance between two commits
        and identify application bottlenecks.
      </p>

      {/* DAY 1: Commit selectors */}
      <div style={styles.commitContainer}>

        <div style={styles.commitBox}>
          <label style={styles.label}>
            Commit A (Baseline)
          </label>

          <select
            value={commitA}
            onChange={(e) => setCommitA(e.target.value)}
            style={styles.select}
          >
            <option value="commit-a">Select Commit A</option>
            <option value="previous-commit">Previous Commit</option>
            <option value="version-1">Version 1</option>
            <option value="version-2">Version 2</option>
          </select>
        </div>

        <div style={styles.commitBox}>
          <label style={styles.label}>
            Commit B (Current)
          </label>

          <select
            value={commitB}
            onChange={(e) => setCommitB(e.target.value)}
            style={styles.select}
          >
            <option value="commit-b">Select Commit B</option>
            <option value="latest-commit">Latest Commit</option>
            <option value="version-3">Version 3</option>
            <option value="version-4">Version 4</option>
          </select>
        </div>

      </div>

      {/* Selected commits */}
      <div style={styles.selectedBox}>
        <h3>Selected Commits</h3>

        <p>
          Commit A: <b>{commitA}</b>
        </p>

        <p>
          Commit B: <b>{commitB}</b>
        </p>
      </div>

      {/* DAY 2: Summary */}
      <h2 style={styles.sectionHeading}>
        Comparison Summary
      </h2>

      <p style={styles.subtitle}>
        Overview of performance changes.
      </p>

      {/* DAY 2: Four cards */}
      <div style={styles.cardContainer}>

        {summaryCards.map((card, index) => (

          <div
            key={index}
            style={{
              ...styles.card,
              borderTop: `5px solid ${card.color}`
            }}
          >

            <div style={{
              ...styles.icon,
              background: card.bg
            }}>
              {card.icon}
            </div>

            <h3 style={styles.cardTitle}>
              {card.title}
            </h3>

            <h1 style={{
              ...styles.count,
              color: card.color
            }}>
              {card.count}
            </h1>

            <p style={styles.description}>
              {card.description}
            </p>

          </div>

        ))}

      </div>

    </div>
  );
}

// CSS styles
const styles = {

  page: {
    padding: "30px",
    minHeight: "100vh",
    background: "#f8fafc",
    color: "#1e293b",
    fontFamily: "Arial, sans-serif"
  },

  heading: {
    fontSize: "30px",
    fontWeight: "bold",
    marginBottom: "10px"
  },

  subtitle: {
    color: "#64748b",
    marginBottom: "25px"
  },

  commitContainer: {
    display: "flex",
    flexWrap: "wrap",
    gap: "25px",
    marginBottom: "25px"
  },

  commitBox: {
    display: "flex",
    flexDirection: "column",
    gap: "10px"
  },

  label: {
    fontWeight: "bold"
  },

  select: {
    width: "240px",
    padding: "13px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "white",
    color: "#1e293b",
    cursor: "pointer"
  },

  selectedBox: {
    background: "#e0f2fe",
    padding: "18px",
    borderRadius: "10px",
    marginBottom: "30px"
  },

  sectionHeading: {
    fontSize: "23px",
    marginBottom: "10px"
  },

  cardContainer: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "20px"
  },

  card: {
    background: "white",
    padding: "22px",
    borderRadius: "12px",
    boxShadow: "0 3px 10px rgba(0,0,0,0.06)"
  },

  icon: {
    width: "50px",
    height: "50px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "10px",
    fontSize: "25px"
  },

  cardTitle: {
    fontSize: "17px",
    marginTop: "15px"
  },

  count: {
    fontSize: "35px",
    margin: "12px 0"
  },

  description: {
    fontSize: "13px",
    color: "#64748b"
  }

};