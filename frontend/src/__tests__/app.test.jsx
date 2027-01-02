import React from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import App from "../App";
import LoginForm from "../components/auth/LoginForm";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import RegisterForm from "../components/auth/RegisterForm";
import Topbar from "../components/layout/Topbar";
import DashboardShowcase, {
  stageFromProgress,
} from "../components/landing/DashboardShowcase";
import HeroTopology from "../components/landing/HeroTopology";
import WorkflowSection from "../components/landing/WorkflowSection";
import * as authContextModule from "../context/AuthContext";
import * as authServiceModule from "../services/authService";
import AlertsPage from "../pages/AlertsPage";
import DifferentialAnalysisPage from "../pages/DifferentialAnalysisPage";
import FlameGraphsPage from "../pages/FlameGraphsPage";
import IncidentsPage from "../pages/IncidentsPage";
import StackTraceExplorer, {
  parseRepresentativeStack,
} from "../components/dashboard/StackTraceExplorer";
import RecommendationsPage from "../pages/RecommendationsPage";
import ServiceMapPage from "../pages/ServiceMapPage";
import TracingPage from "../pages/TracingPage";
import WebsitesPage from "../pages/WebsitesPage";
import OverviewPage from "../pages/OverviewPage";
import { mergeSamplesIntoTree } from "../utils/flameTreeMerge";
import { validateWebsiteInput, TARGET_TYPES } from "../utils/urlValidator";
import * as apiModule from "../services/api";

vi.mock("../context/AuthContext", async () => {
  const actual = await vi.importActual("../context/AuthContext");
  return {
    ...actual,
    AuthProvider: ({ children }) => <>{children}</>,
    useAuth: vi.fn(() => ({
      user: { uid: "test-uid", email: "dev@tachyonpulse.local" },
      loading: false,
      isAuthenticated: true,
      displayName: "Tarun Dev",
      email: "dev@tachyonpulse.local",
      photoURL: null,
      emailVerified: true,
      firebaseConfigured: true,
      configError: "",
      getIdToken: vi.fn().mockResolvedValue("mock-token"),
      logout: vi.fn().mockResolvedValue(undefined),
    })),
  };
});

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
      getWebSocketUrl: vi.fn((id) => `ws://localhost:8000/ws/profiling/${id}`),
    },
    differentialService: {
      listSnapshots: vi.fn(),
      createSnapshot: vi.fn(),
      getSnapshot: vi.fn(),
      deleteSnapshot: vi.fn(),
      compareSnapshots: vi.fn(),
      getComparison: vi.fn(),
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
      screen.getByRole("heading", { name: /Understand Every Layer/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Explore Platform"));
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

describe("DifferentialAnalysisPage & Live Tree Merge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders empty state when no snapshots exist", async () => {
    apiModule.differentialService.listSnapshots.mockResolvedValue([]);
    apiModule.profilingService.listSessions.mockResolvedValue([]);

    render(<DifferentialAnalysisPage />);
    await waitFor(() => {
      expect(
        screen.getByText(/No profiling snapshots saved yet/i)
      ).toBeInTheDocument();
    });
  });

  it("compares two snapshots, displays regressions, and filters by function", async () => {
    apiModule.differentialService.listSnapshots.mockResolvedValue([
      {
        id: 2,
        commit_label: "commit-b",
        profiling_mode: "async_aware",
        total_samples: 100,
        sampling_frequency: 4,
        function_count: 2,
      },
      {
        id: 1,
        commit_label: "commit-a",
        profiling_mode: "async_aware",
        total_samples: 100,
        sampling_frequency: 4,
        function_count: 2,
      },
    ]);
    apiModule.profilingService.listSessions.mockResolvedValue([]);
    apiModule.differentialService.compareSnapshots.mockResolvedValue({
      id: 10,
      baseline_snapshot_id: 1,
      comparison_snapshot_id: 2,
      baseline_commit_label: "commit-a",
      comparison_commit_label: "commit-b",
      regression_threshold_pct: 5,
      comparison_status: "completed",
      summary: {
        total_functions: 2,
        regressed: 1,
        improved: 1,
        unchanged: 0,
        new_functions: 0,
        removed_functions: 0,
        warnings: [],
      },
      results: [
        {
          id: 1,
          function_name: "slow_cpu_loop",
          filename: "app/cpu.py",
          line_number: 25,
          baseline_weight: 20,
          comparison_weight: 60,
          baseline_share_pct: 20,
          comparison_share_pct: 60,
          absolute_difference: 40,
          percentage_change: 200,
          classification: "REGRESSED",
          stack_context: "handler;slow_cpu_loop",
        },
        {
          id: 2,
          function_name: "fast_cache",
          filename: "app/cache.py",
          line_number: 10,
          baseline_weight: 80,
          comparison_weight: 40,
          baseline_share_pct: 80,
          comparison_share_pct: 40,
          absolute_difference: -40,
          percentage_change: -50,
          classification: "IMPROVED",
          stack_context: "handler;fast_cache",
        },
      ],
    });

    render(<DifferentialAnalysisPage />);
    await waitFor(() => {
      expect(screen.getByText("Compare")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Compare"));
    await waitFor(() => {
      expect(screen.getByText("REGRESSED")).toBeInTheDocument();
    });
    expect(screen.getByText("IMPROVED")).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText("Filter function or file...");
    fireEvent.change(searchInput, { target: { value: "slow_cpu" } });
    expect(screen.getAllByText("app/cpu.py:25").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("app/cache.py:10")).not.toBeInTheDocument();
  });

  it("incrementally merges WebSocket samples into flame tree and detects new functions", () => {
    const initial = {
      name: "root",
      value: 2,
      children: [
        { name: "[async] Task-1", value: 2, stackType: "async", children: [] },
      ],
    };
    const { tree, newlyObserved } = mergeSamplesIntoTree(initial, [
      { stack: ["[async] Task-1", "new_hot_fn:15"], weight: 3 },
    ]);
    expect(tree.value).toBe(5);
    expect(newlyObserved).toContain("new_hot_fn:15");
  });

  it("parses and renders interactive StackTraceExplorer for async and empty stacks", () => {
    const parsed = parseRepresentativeStack(
      "[async] Task-7;request_handler:14;process_request:58;database_query:91",
      {
        function_name: "database_query",
        filename: "app/db.py",
        line_number: 91,
        module_name: "app/db.py",
        comparison_weight: 25,
      }
    );
    expect(parsed.stackType).toBe("async");
    expect(parsed.actorLabel).toBe("Task-7");
    expect(parsed.frames).toHaveLength(3);
    expect(parsed.frames[0].asyncState).toBe("suspended");
    expect(parsed.frames[2].asyncState).toBe("active");

    render(
      <StackTraceExplorer
        selectedFunction={{
          function_name: "database_query",
          filename: "app/db.py",
          line_number: 91,
          module_name: "app/db.py",
          comparison_weight: 25,
          stack_context:
            "[async] Task-7;request_handler:14;process_request:58;database_query:91",
        }}
        baselineLabel="v1"
        comparisonLabel="v2"
      />
    );
    expect(screen.getByText("Stack Trace Explorer")).toBeInTheDocument();
    expect(screen.getByText("Task-7")).toBeInTheDocument();
    expect(screen.getByText("Active Leaf")).toBeInTheDocument();
    expect(screen.getByText("app/db.py:91")).toBeInTheDocument();
  });
});

describe("Advanced APM Pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders ServiceMapPage with observed nodes and edges", async () => {
    apiModule.apmService.getServiceMap = vi.fn().mockResolvedValue({
      nodes: [
        {
          id: 1,
          service_key: "python_app:orders-api",
          name: "orders-api",
          service_type: "python_app",
          health_status: "healthy",
          request_count: 15,
          error_count: 0,
          error_rate_pct: 0,
          avg_response_ms: 42.3,
          last_observed_at: "2026-12-30T12:00:00Z",
        },
        {
          id: 2,
          service_key: "database:postgres-orders",
          name: "postgres-orders",
          service_type: "database",
          health_status: "degraded",
          request_count: 15,
          error_count: 1,
          error_rate_pct: 6.67,
          avg_response_ms: 185.0,
          last_observed_at: "2026-12-30T12:00:00Z",
        },
      ],
      edges: [
        {
          id: 10,
          source_service_id: 1,
          target_service_id: 2,
          source_name: "orders-api",
          target_name: "postgres-orders",
          protocol: "db",
          request_count: 15,
          error_count: 1,
          avg_response_ms: 185.0,
          last_observed_at: "2026-12-30T12:00:00Z",
        },
      ],
    });

    render(<ServiceMapPage />);
    await waitFor(() => {
      expect(screen.getByText("Application Service Map")).toBeInTheDocument();
    });
    expect(screen.getAllByText("orders-api").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/orders-api → postgres-orders/)).toBeInTheDocument();
  });

  it("renders TracingPage waterfall and span inspector", async () => {
    apiModule.apmService.listTraces = vi.fn().mockResolvedValue([
      {
        id: 1,
        trace_id: "trace-xyz-999",
        root_operation: "GET /api/orders",
        http_method: "GET",
        http_route: "/api/orders",
        status_code: 200,
        duration_ms: 110.5,
        has_error: false,
        span_count: 2,
        started_at: "2026-12-30T12:00:00Z",
        ended_at: "2026-12-30T12:00:00Z",
      },
    ]);
    apiModule.apmService.getTraceDetail = vi.fn().mockResolvedValue({
      id: 1,
      trace_id: "trace-xyz-999",
      root_operation: "GET /api/orders",
      duration_ms: 110.5,
      has_error: false,
      spans: [
        {
          id: 1,
          trace_id: "trace-xyz-999",
          span_id: "s1",
          parent_span_id: null,
          service_name: "orders-api",
          operation_name: "GET /api/orders",
          span_kind: "server",
          status: "ok",
          line_number: 0,
          start_offset_ms: 0,
          duration_ms: 110.5,
          attributes: { authorization: "[REDACTED]" },
        },
      ],
    });

    render(
      <MemoryRouter>
        <TracingPage />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText("Distributed Request Tracing")).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByText("trace-xyz-999")).toBeInTheDocument();
    });
    expect(screen.getByText(/Span Inspector/)).toBeInTheDocument();
  });

  it("renders IncidentsPage and RecommendationsPage cleanly", async () => {
    apiModule.apmService.listIncidents = vi.fn().mockResolvedValue([
      {
        id: 7,
        title: "High CPU on worker-1",
        description: "CPU reached 91.2%",
        severity: "critical",
        affected_app: "worker-1",
        triggered_metric: "cpu_percent",
        metric_value: 91.2,
        status: "open",
        occurrence_count: 3,
        events: [],
      },
    ]);
    apiModule.apmService.listAlertRules = vi.fn().mockResolvedValue([]);
    apiModule.apmService.listRecommendations = vi.fn().mockResolvedValue([
      {
        id: 3,
        category: "AsyncIO",
        severity: "critical",
        title: "Blocking sleep inside async route",
        summary: "Detected 50ms time.sleep() blocking the event loop.",
        affected_function: "blocking_endpoint",
        filename: "simulator/app.py",
        line_number: 99,
        confidence: "high",
        finding_type: "blocking_sleep_in_async",
        status: "active",
        investigation_steps: ["Replace time.sleep with await asyncio.sleep()."],
      },
    ]);

    render(<IncidentsPage />);
    await waitFor(() => {
      expect(screen.getByText("High CPU on worker-1")).toBeInTheDocument();
    });

    render(
      <MemoryRouter>
        <RecommendationsPage />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(
        screen.getByText("Blocking sleep inside async route")
      ).toBeInTheDocument();
    });
  });
});

describe("Firebase Authentication", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects unauthenticated users from ProtectedRoute to /login", () => {
    authContextModule.useAuth.mockReturnValueOnce({
      isAuthenticated: false,
      loading: false,
    });
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/login" element={<div>Login Gate</div>} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Secret Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Login Gate")).toBeInTheDocument();
    expect(screen.queryByText("Secret Dashboard")).not.toBeInTheDocument();
  });

  it("validates LoginForm and maps Firebase errors cleanly", async () => {
    const spy = vi
      .spyOn(authServiceModule, "loginWithEmail")
      .mockRejectedValueOnce({ code: "auth/wrong-password" });

    render(
      <MemoryRouter>
        <LoginForm />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "dev@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrongpass" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(
        screen.getByText("Incorrect email or password. Please try again.")
      ).toBeInTheDocument();
    });
    spy.mockRestore();
  });

  it("validates RegisterForm password mismatch and displays user profile + logout in Topbar", async () => {
    render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Tarun" },
    });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "tarun@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secret123" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "different" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();

    const logoutMock = vi.fn().mockResolvedValue(undefined);
    authContextModule.useAuth.mockReturnValue({
      displayName: "Tarun Dev",
      email: "dev@tachyonpulse.local",
      photoURL: null,
      logout: logoutMock,
    });
    render(
      <MemoryRouter>
        <Topbar
          pageTitle="Overview"
          backendHealth={{ status: "connected", healthData: {}, refresh: vi.fn() }}
        />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByText("Tarun Dev"));
    fireEvent.click(screen.getByText("Sign Out"));
    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalledTimes(1);
    });
  });
});

describe("Landing Showcase Zoom & System Architecture", () => {
  it("maps scroll progress through all 00/06 to 06/06 stages and triggers smooth scroll navigation", async () => {
    expect(stageFromProgress(0.02)).toBe(0);
    expect(stageFromProgress(0.17)).toBe(1);
    expect(stageFromProgress(0.3)).toBe(2);
    expect(stageFromProgress(0.43)).toBe(3);
    expect(stageFromProgress(0.56)).toBe(4);
    expect(stageFromProgress(0.69)).toBe(5);
    expect(stageFromProgress(0.82)).toBe(6);
    expect(stageFromProgress(0.95)).toBe(0);

    const scrollSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});

    render(
      <MemoryRouter>
        <DashboardShowcase />
      </MemoryRouter>
    );

    expect(screen.getByText("00 / 06")).toBeInTheDocument();
    expect(screen.getByText("COMMAND CENTER OVERVIEW")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "01" }));
    expect(scrollSpy).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "smooth" })
    );
    scrollSpy.mockRestore();
  });

  it("opens and closes the interactive architecture component inspector", async () => {
    render(<WorkflowSection />);

    fireEvent.click(screen.getAllByText("Authenticated Local Agent")[0]);
    await waitFor(() => {
      expect(screen.getByText("Component Inspector")).toBeInTheDocument();
    });
    expect(
      screen.getByText("Python psutil, agent/local_agent.py")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Back to Full Architecture"));
    await waitFor(() => {
      expect(screen.queryByText("Component Inspector")).not.toBeInTheDocument();
    });
  });

  it("renders organized HeroTopology nodes, detail panel, pause/resume, and reset view", async () => {
    render(<HeroTopology />);

    expect(screen.getByText("FastAPI Backend")).toBeInTheDocument();
    expect(screen.getByText("Website Monitor")).toBeInTheDocument();
    expect(screen.getByText("Local Agent")).toBeInTheDocument();
    expect(screen.getByText("Python Profiler")).toBeInTheDocument();
    expect(screen.getByText("PostgreSQL DB")).toBeInTheDocument();
    expect(screen.getByText("External API")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Python Profiler"));
    await waitFor(() => {
      expect(
        screen.getByText("Async-Aware Sampler (Illustrative Demo)")
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Pause Animation" }));
    expect(
      screen.getByRole("button", { name: "Resume Animation" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset View" }));
    await waitFor(() => {
      expect(
        screen.queryByText("Async-Aware Sampler (Illustrative Demo)")
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Pause Animation" })
    ).toBeInTheDocument();
  });
});
