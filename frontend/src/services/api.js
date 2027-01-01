import axios from "axios";
import { auth } from "../firebase";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(async (config) => {
  if (auth?.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Proceed without bearer token if token refresh fails
    }
  }
  return config;
});

export async function fetchBackendHealth() {
  const response = await apiClient.get("/api/v1/health");
  return response.data;
}

export const websitesService = {
  apiBaseUrl: API_BASE_URL,
  async listWebsites() {
    const response = await apiClient.get("/api/v1/websites");
    return response.data;
  },
  async createWebsite(payload) {
    const response = await apiClient.post("/api/v1/websites", payload);
    return response.data;
  },
  async checkWebsite(websiteId) {
    const response = await apiClient.post(`/api/v1/websites/${websiteId}/check`);
    return response.data;
  },
  async getHistory(websiteId) {
    const response = await apiClient.get(
      `/api/v1/websites/${websiteId}/history`
    );
    return response.data;
  },
  async deleteWebsite(websiteId) {
    await apiClient.delete(`/api/v1/websites/${websiteId}`);
  },
};

export const dashboardService = {
  async getSummary() {
    const response = await apiClient.get("/api/v1/dashboard/summary");
    return response.data;
  },
  async getCharts() {
    const response = await apiClient.get("/api/v1/dashboard/charts");
    return response.data;
  },
  async getReports(days = 7) {
    const params = days ? { days } : {};
    const response = await apiClient.get("/api/v1/dashboard/reports", { params });
    return response.data;
  },
  async fetchHtmlReport({ reportType = "overall", appName = "", days = 7 } = {}) {
    const params = { report_type: reportType, days };
    if (appName && appName.trim()) params.app_name = appName.trim();
    const response = await apiClient.get("/api/v1/dashboard/reports/export", {
      params,
      responseType: "text",
    });
    return response.data;
  },
  getHtmlReportDownloadUrl({ reportType = "overall", appName = "", days = 7 } = {}) {
    const qs = new URLSearchParams({
      report_type: reportType,
      days: String(days),
      download: "true",
    });
    if (appName && appName.trim()) qs.set("app_name", appName.trim());
    return `${API_BASE_URL}/api/v1/dashboard/reports/export?${qs.toString()}`;
  },
};

export const agentsService = {
  async listAgents() {
    const response = await apiClient.get("/api/v1/agents");
    return response.data;
  },
  async getAgentMetrics(agentId) {
    const response = await apiClient.get(`/api/v1/agents/${agentId}/metrics`);
    return response.data;
  },
  async cleanupStaleAgents() {
    const response = await apiClient.post("/api/v1/agents/cleanup-stale");
    return response.data;
  },
};

export const alertsService = {
  async listAlerts(params = {}) {
    const response = await apiClient.get("/api/v1/alerts", { params });
    return response.data;
  },
  async resolveAlert(alertId) {
    const response = await apiClient.post(`/api/v1/alerts/${alertId}/resolve`);
    return response.data;
  },
};

export const profilingService = {
  async listSessions() {
    const response = await apiClient.get("/api/v1/profiling/sessions");
    return response.data;
  },
  async startSession(payload) {
    const response = await apiClient.post(
      "/api/v1/profiling/sessions/start",
      payload
    );
    return response.data;
  },
  async stopSession(sessionId) {
    const response = await apiClient.post(
      `/api/v1/profiling/sessions/${sessionId}/stop`
    );
    return response.data;
  },
  async getFoldedProfile(sessionId) {
    const response = await apiClient.get(
      `/api/v1/profiling/sessions/${sessionId}/folded`
    );
    return response.data;
  },
  getDownloadUrl(sessionId) {
    return `${API_BASE_URL}/api/v1/profiling/sessions/${sessionId}/download`;
  },
  async importFoldedProfile(foldedText) {
    const response = await apiClient.post("/api/v1/profiling/import", {
      folded_text: foldedText,
    });
    return response.data;
  },
  async listFindings() {
    const response = await apiClient.get("/api/v1/profiling/findings");
    return response.data;
  },
  async listHungSnapshots(params = {}) {
    const response = await apiClient.get("/api/v1/profiling/hung-snapshots", {
      params,
    });
    return response.data;
  },
  async getHungSnapshot(snapshotId) {
    const response = await apiClient.get(
      `/api/v1/profiling/hung-snapshots/${snapshotId}`
    );
    return response.data;
  },
  async getRuntimeCapabilities() {
    const response = await apiClient.get("/api/v1/profiling/capabilities");
    return response.data;
  },
  getWebSocketUrl(sessionId) {
    const wsBase = API_BASE_URL.replace(/^http/i, "ws").replace(/\/$/, "");
    return `${wsBase}/ws/profiling/${sessionId}`;
  },
};

export const differentialService = {
  async listSnapshots() {
    const response = await apiClient.get("/api/v1/profiling/snapshots");
    return response.data;
  },
  async createSnapshot(payload) {
    const response = await apiClient.post("/api/v1/profiling/snapshots", payload);
    return response.data;
  },
  async getSnapshot(snapshotId) {
    const response = await apiClient.get(
      `/api/v1/profiling/snapshots/${snapshotId}`
    );
    return response.data;
  },
  async deleteSnapshot(snapshotId) {
    await apiClient.delete(`/api/v1/profiling/snapshots/${snapshotId}`);
  },
  async compareSnapshots(payload) {
    const response = await apiClient.post("/api/v1/profiling/compare", payload);
    return response.data;
  },
  async getComparison(comparisonId) {
    const response = await apiClient.get(
      `/api/v1/profiling/compare/${comparisonId}`
    );
    return response.data;
  },
};

export const apmService = {
  async getServiceMap(includeStale = false) {
    const response = await apiClient.get("/api/v1/apm/service-map", {
      params: { include_stale: includeStale },
    });
    return response.data;
  },
  async clearDemoTelemetry() {
    const response = await apiClient.delete("/api/v1/apm/demo");
    return response.data;
  },
  async getDiagnostics() {
    const response = await apiClient.get("/api/v1/apm/diagnostics");
    return response.data;
  },
  async listTraces(params = {}) {
    const response = await apiClient.get("/api/v1/apm/traces", { params });
    return response.data;
  },
  async getTraceDetail(traceId) {
    const response = await apiClient.get(`/api/v1/apm/traces/${traceId}`);
    return response.data;
  },
  async listAlertRules() {
    const response = await apiClient.get("/api/v1/apm/alert-rules");
    return response.data;
  },
  async createAlertRule(payload) {
    const response = await apiClient.post("/api/v1/apm/alert-rules", payload);
    return response.data;
  },
  async updateAlertRule(ruleId, payload) {
    const response = await apiClient.patch(
      `/api/v1/apm/alert-rules/${ruleId}`,
      payload
    );
    return response.data;
  },
  async deleteAlertRule(ruleId) {
    await apiClient.delete(`/api/v1/apm/alert-rules/${ruleId}`);
  },
  async listIncidents(statusFilter = null) {
    const params = statusFilter ? { status_filter: statusFilter } : {};
    const response = await apiClient.get("/api/v1/apm/incidents", { params });
    return response.data;
  },
  async updateIncidentStatus(incidentId, payload) {
    const response = await apiClient.post(
      `/api/v1/apm/incidents/${incidentId}/status`,
      payload
    );
    return response.data;
  },
  async addIncidentNote(incidentId, payload) {
    const response = await apiClient.post(
      `/api/v1/apm/incidents/${incidentId}/notes`,
      payload
    );
    return response.data;
  },
  async listRecommendations(statusFilter = null) {
    const params = statusFilter ? { status_filter: statusFilter } : {};
    const response = await apiClient.get("/api/v1/apm/recommendations", {
      params,
    });
    return response.data;
  },
  async analyzeRecommendations() {
    const response = await apiClient.post("/api/v1/apm/recommendations/analyze");
    return response.data;
  },
  async updateRecommendationStatus(recId, payload) {
    const response = await apiClient.post(
      `/api/v1/apm/recommendations/${recId}/status`,
      payload
    );
    return response.data;
  },
};
