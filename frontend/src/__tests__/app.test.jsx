import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import App from "../App";
import FlameGraphsPage from "../pages/FlameGraphsPage";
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
    profilingService: {
      listSessions: vi.fn(),
      startSession: vi.fn(),
      stopSession: vi.fn(),
      getFoldedProfile: vi.fn(),
      getDownloadUrl: vi.fn((id) => `http://localhost:8000/api/v1/profiling/sessions/${id}/download`),
      importFoldedProfile: vi.fn(),
      listFindings: vi.fn(),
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
    expect(
      screen.getByText(/Your Applications\. Every Signal\./i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Explore Dashboard"));
    await waitFor(() => {
      expect(screen.getByText("Total Websites")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Alerts"));
    await waitFor(() => {
      expect(screen.getByText("No data available yet.")).toBeInTheDocument();
    });
  });
});

describe("FlameGraphsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders empty state when no profiling sessions exist and supports static folded import", async () => {
    apiModule.profilingService.listSessions.mockResolvedValue([]);
    apiModule.agentsService.listAgents.mockResolvedValue([]);
    apiModule.profilingService.importFoldedProfile.mockResolvedValue({
      session_id: null,
      is_imported: true,
      total_samples: 10,
      folded_text: "[async] Task-1;handler;db_query 10",
      flame_tree: {
        name: "root",
        value: 10,
        children: [
          {
            name: "[async] Task-1",
            value: 10,
            stackType: "async",
            children: [],
          },
        ],
      },
    });

    render(<FlameGraphsPage />);
    await waitFor(() => {
      expect(
        screen.getByText(/No data available yet\. Start a profiling session/i)
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Import Folded"));
    fireEvent.click(screen.getByText("Load DEMO Example"));
    fireEvent.click(screen.getByText("Render Imported Profile"));

    await waitFor(() => {
      expect(screen.getByText("Imported Static Profile")).toBeInTheDocument();
    });
    expect(screen.getByTestId("flamegraph-canvas")).toBeInTheDocument();
  });

  it("displays API error message when profiling sessions fail to load", async () => {
    apiModule.profilingService.listSessions.mockRejectedValue(
      new Error("Backend unreachable")
    );
    apiModule.agentsService.listAgents.mockResolvedValue([]);

    render(<FlameGraphsPage />);
    await waitFor(() => {
      expect(screen.getByText("Backend unreachable")).toBeInTheDocument();
    });
  });
});
