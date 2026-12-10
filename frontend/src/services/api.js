import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Fetch backend health status from GET /api/v1/health.
 */
export async function fetchBackendHealth() {
  const response = await apiClient.get("/api/v1/health");
  return response.data;
}

/**
 * Service layer stub for Website Management (prepared for Week 2 API integration).
 * In Week 1, WebsitesPage uses local temporary state and does not persist to the backend.
 */
export const websitesService = {
  apiBaseUrl: API_BASE_URL,
  async listWebsites() {
    // Week 2: return (await apiClient.get("/api/v1/websites")).data;
    return [];
  },
  async createWebsite(payload) {
    // Week 2: return (await apiClient.post("/api/v1/websites", payload)).data;
    return payload;
  },
};
