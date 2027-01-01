import React, { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import { AuthProvider } from "./context/AuthContext";
import { useBackendHealth } from "./hooks/useBackendHealth";
import AlertsPage from "./pages/AlertsPage";
import DifferentialAnalysisPage from "./pages/DifferentialAnalysisPage";
import FlameGraphsPage from "./pages/FlameGraphsPage";
import IncidentsPage from "./pages/IncidentsPage";
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import OverviewPage from "./pages/OverviewPage";
import PythonProfilerPage from "./pages/PythonProfilerPage";
import RecommendationsPage from "./pages/RecommendationsPage";
import Register from "./pages/Register";
import ReportsPage from "./pages/ReportsPage";
import ServiceMapPage from "./pages/ServiceMapPage";
import SettingsPage from "./pages/SettingsPage";
import TracingPage from "./pages/TracingPage";
import WebsitesPage from "./pages/WebsitesPage";

export default function App() {
  const backendHealth = useBackendHealth();
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout
                  backendHealth={backendHealth}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                />
              </ProtectedRoute>
            }
          >
          <Route
            path="/dashboard"
            element={<OverviewPage backendHealth={backendHealth} />}
          />
          <Route
            path="/websites"
            element={<WebsitesPage searchQuery={searchQuery} />}
          />
          <Route path="/profiler" element={<PythonProfilerPage />} />
          <Route path="/flame-graphs" element={<FlameGraphsPage />} />
          <Route
            path="/differential"
            element={<DifferentialAnalysisPage />}
          />
          <Route
            path="/service-map"
            element={<ServiceMapPage searchQuery={searchQuery} />}
          />
          <Route
            path="/tracing"
            element={<TracingPage searchQuery={searchQuery} />}
          />
          <Route
            path="/incidents"
            element={<IncidentsPage searchQuery={searchQuery} />}
          />
          <Route
            path="/recommendations"
            element={<RecommendationsPage searchQuery={searchQuery} />}
          />
          <Route
            path="/alerts"
            element={<AlertsPage searchQuery={searchQuery} />}
          />
          <Route
            path="/reports"
            element={<ReportsPage searchQuery={searchQuery} />}
          />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </AuthProvider>
  );
}
