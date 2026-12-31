
import React, { useState, useEffect } from "react";

export default function DifferentialAnalysisPage() {
  // Commit selection
  const [commitA, setCommitA] = useState("commit-a");
  const [commitB, setCommitB] = useState("commit-b");

  // Live streaming states
  const [samples, setSamples] = useState(0);
  const [isLive, setIsLive] = useState(true);
  const [connected, setConnected] = useState(true);

  // Automatically update sample counter
  useEffect(() => {
    if (!isLive || !connected) return;

    const timer = setInterval(() => {
      setSamples((previous) => previous + 10);
    }, 1000);

    return () => clearInterval(timer);
  }, [isLive, connected]);

  // Reset samples
  const reset = () => {
    setSamples(0);
  };

  // Summary cards
  const summaryCards = [
    {
      title: "Regressed Functions",
      count: 4,
      description: "Functions with increased CPU usage",
      icon: "📉",
      color: "#dc2626",
      bg: "#fee2e2",
    },
    {
      title: "Improved Functions",
      count: 6,
      description: "Functions with reduced CPU usage",
      icon: "📈",
      color: "#16a34a",
      bg: "#dcfce7",
    },
    {
      title: "New Functions",
      count: 3,
      description: "Newly added functions",
      icon: "✨",
      color: "#2563eb",
      bg: "#dbeafe",
    },
    {
      title: "Removed Functions",
      count: 2,
      description: "Functions removed from code",
      icon: "🗑️",
      color: "#9333ea",
      bg: "#f3e8ff",
    },
  ];

  // Function comparison data
  const comparisonData = [
    {
      id: 1,
      name: "fetchUserData()",
      cpuA: 45,
      cpuB: 30,
      change: "-33.3%",
      status: "Improved",
    },
    {
      id: 2,
      name: "processRequest()",
      cpuA: 20,
      cpuB: 35,
      change: "+75%",
      status: "Regressed",
    },
    {
      id: 3,
      name: "calculateTotal()",
      cpuA: 0,
      cpuB: 15,
      change: "New",
      status: "New",
    },
    {
      id: 4,
      name: "oldFunction()",
      cpuA: 12,
      cpuB: 0,
      change: "Removed",
      status: "Removed",
    },
    {
      id: 5,
      name: "databaseQuery()",
      cpuA: 55,
      cpuB: 40,
      change: "-27.3%",
      status: "Improved",
    },
    {
      id: 6,
      name: "validateInput()",
      cpuA: 15,
      cpuB: 25,
      change: "+66.7%",
      status: "Regressed",
    },
  ];

  // Status colors
  const getStatusStyle = (status) => {
    switch (status) {
      case "Improved":
        return { background: "#dcfce7", color: "#15803d" };
      case "Regressed":
        return { background: "#fee2e2", color: "#b91c1c" };
      case "New":
        return { background: "#dbeafe", color: "#1d4ed8" };
      default:
        return { background: "#f1f5f9", color: "#475569" };
    }
  };

  // Main component
  return (
    <div style={styles.page}>

      {/* Differential Analysis Heading */}
      <h1 style={styles.heading}>
        Differential Analysis
      </h1>

      <p style={styles.subtitle}>
        Compare performance between two commits
        and identify application bottlenecks.
      </p>

      {/* Commit Selection */}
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

      {/* Selected Commits */}
      <div style={styles.selectedBox}>
        <h3>Selected Commits</h3>
        <p>Commit A: <b>{commitA}</b></p>
        <p>Commit B: <b>{commitB}</b></p>
      </div>

      {/* Comparison Summary */}
      <h2 style={styles.sectionHeading}>
        Comparison Summary
      </h2>

      <p style={styles.subtitle}>
        Overview of performance changes.
      </p>

      <div style={styles.cardContainer}>
        {summaryCards.map((card, index) => (
          <div
            key={index}
            style={{
              ...styles.card,
              borderTop: `5px solid ${card.color}`,
            }}
          >
            <div
              style={{
                ...styles.icon,
                background: card.bg,
              }}
            >
              {card.icon}
            </div>

            <h3 style={styles.cardTitle}>
              {card.title}
            </h3>

            <h1
              style={{
                ...styles.count,
                color: card.color,
              }}
            >
              {card.count}
            </h1>

            <p style={styles.description}>
              {card.description}
            </p>
          </div>
        ))}
      </div>

      {/* Function Comparison Table */}
      <div style={styles.tableContainer}>

        <h2 style={styles.sectionHeading}>
          Function Comparison
        </h2>

        <p style={styles.subtitle}>
          Compare function names, CPU usage, percentage
          changes and performance status between commits.
        </p>

        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>

            <thead>
              <tr>
                <th style={styles.th}>Function Name</th>
                <th style={styles.th}>Commit A CPU</th>
                <th style={styles.th}>Commit B CPU</th>
                <th style={styles.th}>Percentage Change</th>
                <th style={styles.th}>Status</th>
              </tr>
            </thead>

            <tbody>
              {comparisonData.map((item) => (
                <tr key={item.id}>

                  <td style={styles.td}>
                    <b>{item.name}</b>
                  </td>

                  <td style={styles.td}>
                    {item.cpuA}%
                  </td>

                  <td style={styles.td}>
                    {item.cpuB}%
                  </td>

                  <td
                    style={{
                      ...styles.td,
                      fontWeight: "bold",
                      color:
                        item.status === "Improved"
                          ? "#16a34a"
                          : item.status === "Regressed"
                          ? "#dc2626"
                          : "#2563eb",
                    }}
                  >
                    {item.change}
                  </td>

                  <td style={styles.td}>
                    <span
                      style={{
                        ...styles.status,
                        ...getStatusStyle(item.status),
                      }}
                    >
                      {item.status}
                    </span>
                  </td>

                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </div>

      {/* Live Streaming Section */}
      <div style={styles.liveSection}>

        <h1 style={styles.heading}>
          Live Streaming
        </h1>

        <p style={styles.subtitle}>
          Monitor application performance in real time.
        </p>

        {/* Live Cards */}
        <div style={styles.liveContainer}>

          <div style={styles.liveCard}>
            <h3>Profiling Status</h3>
            <h2 style={{
              color: isLive ? "#22c55e" : "#f59e0b",
            }}>
              {isLive ? "● LIVE" : "● PAUSED"}
            </h2>
          </div>

          <div style={styles.liveCard}>
            <h3>Connection Status</h3>
            <h2 style={{
              color: connected ? "#22c55e" : "#ef4444",
            }}>
              {connected ? "● Connected" : "● Disconnected"}
            </h2>
          </div>

          <div style={styles.liveCard}>
            <h3>Sample Counter</h3>
            <h2 style={{ color: "#38bdf8" }}>
              {samples.toLocaleString()}
            </h2>
          </div>

        </div>

        {/* Streaming Controls */}
        <div style={styles.controls}>

          <h2>Streaming Controls</h2>

          <button
            onClick={() => setIsLive(!isLive)}
            style={styles.button}
          >
            {isLive ? "Pause Profiling" : "Resume Profiling"}
          </button>

          <button
            onClick={() => setConnected(!connected)}
            style={styles.button}
          >
            {connected ? "Disconnect" : "Reconnect"}
          </button>

          <button
            onClick={reset}
            style={styles.button}
          >
            Reset Samples
          </button>

        </div>

        {/* Live Activity */}
        <div style={styles.activity}>

          <h2>Live Activity</h2>

          <p>
            {connected
              ? isLive
                ? "Profiling data is being collected..."
                : "Profiling is paused."
              : "Connection lost. Reconnect to continue."}
          </p>

          <p>
            Total Samples Collected: <b>{samples}</b>
          </p>

        </div>

      </div>

    </div>
  );
}

// CSS Styles
const styles = {

  page: {
    padding: "30px",
    minHeight: "100vh",
    background: "#f8fafc",
    color: "#1e293b",
    fontFamily: "Arial, sans-serif",
  },

  heading: {
    fontSize: "30px",
    fontWeight: "bold",
    marginBottom: "10px",
  },

  subtitle: {
    color: "#64748b",
    marginBottom: "25px",
    lineHeight: "1.6",
  },

  commitContainer: {
    display: "flex",
    flexWrap: "wrap",
    gap: "25px",
    marginBottom: "25px",
  },

  commitBox: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

  label: {
    fontWeight: "bold",
  },

  select: {
    width: "240px",
    padding: "13px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "white",
    color: "#1e293b",
    cursor: "pointer",
  },

  selectedBox: {
    background: "#e0f2fe",
    padding: "18px",
    borderRadius: "10px",
    marginBottom: "30px",
  },

  sectionHeading: {
    fontSize: "23px",
    marginBottom: "10px",
  },

  cardContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "20px",
  },

  card: {
    background: "white",
    padding: "22px",
    borderRadius: "12px",
    boxShadow: "0 3px 10px rgba(0,0,0,0.06)",
  },

  icon: {
    width: "50px",
    height: "50px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "10px",
    fontSize: "25px",
  },

  cardTitle: {
    fontSize: "17px",
    marginTop: "15px",
  },

  count: {
    fontSize: "35px",
    margin: "12px 0",
  },

  description: {
    fontSize: "13px",
    color: "#64748b",
  },

  tableContainer: {
    background: "white",
    padding: "25px",
    borderRadius: "12px",
    marginTop: "30px",
    boxShadow: "0 3px 10px rgba(0,0,0,0.06)",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    minWidth: "700px",
  },

  th: {
    background: "#f1f5f9",
    padding: "15px",
    borderBottom: "2px solid #cbd5e1",
    fontSize: "14px",
  },

  td: {
    padding: "15px",
    borderBottom: "1px solid #e2e8f0",
    fontSize: "14px",
  },

  status: {
    display: "inline-block",
    padding: "6px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "bold",
  },

  liveSection: {
    marginTop: "40px",
    padding: "25px",
    background: "#111827",
    color: "white",
    borderRadius: "15px",
  },

  liveContainer: {
    display: "flex",
    flexWrap: "wrap",
    gap: "20px",
    marginTop: "25px",
  },

  liveCard: {
    background: "#1f2937",
    padding: "22px",
    borderRadius: "12px",
    minWidth: "190px",
    flex: "1",
  },

  controls: {
    background: "#1f2937",
    padding: "22px",
    borderRadius: "12px",
    marginTop: "25px",
  },

  button: {
    padding: "12px 18px",
    margin: "8px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
  },

  activity: {
    background: "#1f2937",
    padding: "22px",
    borderRadius: "12px",
    marginTop: "25px",
  },

};
