import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import App from "../App";
import WebsitesPage from "../pages/WebsitesPage";
import OverviewPage from "../pages/OverviewPage";
import { validateWebsiteInput, TARGET_TYPES } from "../utils/urlValidator";
import * as apiModule from "../services/api";

vi.mock("../services/api", async () => {
  const actual = await vi.importActual("../services/api");
  return {
    ...actual,
    fetchBackendHealth: vi.fn(),
    websitesService: {
      apiBaseUrl: "http://localhost:8000",
      listWebsites: vi.fn(),
      createWebsite: vi.fn(),
      checkWebsite: vi.fn(),
      getHistory: vi.fn(),
      deleteWebsite: vi.fn(),
    },
    dashboardService: {
      getSummary: vi.fn(),
      getCharts: vi.fn(),
      getReports: vi.fn(),
    },
    agentsService: {
      listAgents: vi.fn(),
      getAgentMetrics: vi.fn(),
    },
    alertsService: {
      listAlerts: vi.fn(),
      resolveAlert: vi.fn(),
    },
  };
});

describe("URL Validation", () => {
  it("accepts valid public URL and rejects localhost for public targets", () => {
    expect(
      validateWebsiteInput({
        name: "Example",
        url: "https://example.com",
        targetType: TARGET_TYPES.PUBLIC,
      }).isValid
    ).toBe(true);

    const localAsPublic = validateWebsiteInput({
      name: "Bad Public",
      url: "http://localhost:8000",
      targetType: TARGET_TYPES.PUBLIC,
    });
    expect(localAsPublic.isValid).toBe(false);
    expect(localAsPublic.errors.url).toMatch(/localhost/i);
  });

  it("validates localhost and local network targets properly", () => {
    expect(
      validateWebsiteInput({
        name: "Local App",
        url: "http://localhost:5173",
        targetType: TARGET_TYPES.LOCALHOST,
      }).isValid
    ).toBe(true);

    expect(
      validateWebsiteInput({
        name: "LAN Service",
        url: "http://192.168.1.50:8000",
        targetType: TARGET_TYPES.LOCAL_NETWORK,
      }).isValid
    ).toBe(true);
  });
});

describe("OverviewPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders real summary data and empty chart states when no monitoring data exists", async () => {
    apiModule.dashboardService.getSummary.mockResolvedValue({
      total_websites: 0,
      websites_online: 0,
      websites_offline: 0,
      avg_response_time_ms: null,
      connected_agents: 0,
      total_agents: 0,
      active_alerts: 0,
      database_connected: true,
    });
    apiModule.dashboardService.getCharts.mockResolvedValue({
      response_time_series: [],
      availability_history: [],
      recent_activity: [],
    });
    apiModule.agentsService.listAgents.mockResolvedValue([]);

    render(
      <OverviewPage
        backendHealth={{
          status: "connected",
          healthData: { application: "TachyonPulse", version: "1.0.0" },
          errorMessage: "",
          refresh: vi.fn(),
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("TachyonPulse Backend Healthy")).toBeInTheDocument();
    });
    expect(screen.getAllByText("No data available yet.").length).toBeGreaterThan(0);
  });

  it("displays error message when backend API fails", async () => {
    apiModule.dashboardService.getSummary.mockRejectedValue(
      new Error("Network Error")
    );
    apiModule.dashboardService.getCharts.mockRejectedValue(
      new Error("Network Error")
    );
    apiModule.agentsService.listAgents.mockRejectedValue(
      new Error("Network Error")
    );

    render(
      <OverviewPage
        backendHealth={{
          status: "disconnected",
          healthData: null,
          errorMessage: "Connection refused",
          refresh: vi.fn(),
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Network Error")).toBeInTheDocument();
    });
  });
});

describe("WebsitesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("displays websites, supports search filtering, creation, and deletion", async () => {
    const initialSites = [
      {
        id: 1,
        name: "Python Org",
        url: "https://www.python.org",
        target_type: "public",
        interval_seconds: 60,
        status: "online",
        last_status_code: 200,
        last_response_time_ms: 120.5,
        last_error: null,
        last_checked_at: "2026-12-14T06:00:00Z",
        availability_percent: 100.0,
        total_checks: 1,
      },
    ];
    apiModule.websitesService.listWebsites.mockResolvedValue(initialSites);
    apiModule.websitesService.createWebsite.mockResolvedValue({
      ...initialSites[0],
      id: 2,
      name: "Example",
      url: "https://example.com",
    });
    apiModule.websitesService.deleteWebsite.mockResolvedValue();
    apiModule.agentsService.listAgents.mockResolvedValue([]);

    const { rerender } = render(<WebsitesPage searchQuery="" />);

    await waitFor(() => {
      expect(screen.getByText("Python Org")).toBeInTheDocument();
    });
    expect(screen.getByText("Website Online")).toBeInTheDocument();

    // Search filter hides non-matching site
    rerender(<WebsitesPage searchQuery="nonexistent" />);
    expect(screen.getByText(/No targets match/i)).toBeInTheDocument();

    // Restore search and test deletion
    rerender(<WebsitesPage searchQuery="" />);
    fireEvent.click(screen.getByLabelText("Remove Python Org"));
    await waitFor(() => {
      expect(apiModule.websitesService.deleteWebsite).toHaveBeenCalledWith(1);
    });

    // Test Add Website modal validation & creation
    fireEvent.click(screen.getByText("Add Website"));
    fireEvent.change(screen.getByLabelText("Target Name"), {
      target: { value: "Example" },
    });
    fireEvent.change(screen.getByLabelText("Target URL"), {
      target: { value: "https://example.com" },
    });
    fireEvent.click(screen.getByText("Save Target"));

    await waitFor(() => {
      expect(apiModule.websitesService.createWebsite).toHaveBeenCalledWith({
        name: "Example",
        url: "https://example.com",
        target_type: "public",
        interval_seconds: 60,
      });
    });
  });
});

describe("App Navigation", () => {
  it("navigates across sidebar routes", async () => {
    apiModule.fetchBackendHealth.mockResolvedValue({
      status: "healthy",
      application: "TachyonPulse",
      version: "1.0.0",
    });
    apiModule.dashboardService.getSummary.mockResolvedValue({
      total_websites: 0,
      websites_online: 0,
      websites_offline: 0,
      avg_response_time_ms: null,
      connected_agents: 0,
      total_agents: 0,
      active_alerts: 0,
      database_connected: true,
    });
    apiModule.dashboardService.getCharts.mockResolvedValue({
      response_time_series: [],
      availability_history: [],
      recent_activity: [],
    });
    apiModule.dashboardService.getReports.mockResolvedValue([]);
    apiModule.agentsService.listAgents.mockResolvedValue([]);
    apiModule.alertsService.listAlerts.mockResolvedValue([]);
    apiModule.websitesService.listWebsites.mockResolvedValue([]);

    render(<App />);
    fireEvent.click(screen.getByText("Alerts"));
    await waitFor(() => {
      expect(screen.getByText("No data available yet.")).toBeInTheDocument();
    });
  });
});
