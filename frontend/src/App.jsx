import React from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import DashboardLayout from "./components/layout/DashboardLayout";
import { useBackendHealth } from "./hooks/useBackendHealth";

import OverviewPage from "./pages/OverviewPage";
import WebsitesPage from "./pages/WebsitesPage";
import PythonProfilerPage from "./pages/PythonProfilerPage";
import FlameGraphsPage from "./pages/FlameGraphsPage";
import DifferentialAnalysisPage from "./pages/DifferentialAnalysisPage";
import AlertsPage from "./pages/AlertsPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  const backendHealth = useBackendHealth();

  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={
            <DashboardLayout backendHealth={backendHealth} />
          }
        >

          {/* Overview */}
          <Route
            index
            element={<OverviewPage backendHealth={backendHealth} />}
          />

          {/* Websites */}
          <Route
            path="websites"
            element={<WebsitesPage />}
          />

          {/* Python Profiler */}
          <Route
            path="profiler"
            element={<PythonProfilerPage />}
          />

          {/* Flame Graphs */}
          <Route
            path="flame-graphs"
            element={<FlameGraphsPage />}
          />

          {/* Differential Analysis - Day 1 */}
          <Route
            path="differential-analysis"
            element={<DifferentialAnalysisPage />}
          />

          {/* Alerts */}
          <Route
            path="alerts"
            element={<AlertsPage />}
          />

          {/* Reports */}
          <Route
            path="reports"
            element={<ReportsPage />}
          />

          {/* Settings */}
          <Route
            path="settings"
            element={<SettingsPage />}
          />

        </Route>

        {/* Unknown page */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}