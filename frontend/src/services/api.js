import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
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
  async getReports() {
    const response = await apiClient.get("/api/v1/dashboard/reports");
    return response.data;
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
};

export const alertsService = {
  async listAlerts() {
    const response = await apiClient.get("/api/v1/alerts");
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
