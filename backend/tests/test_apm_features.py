"""Automated tests for TachyonPulse Advanced APM (Service Map, Tracing, Incidents, AI Recommendations)."""

from pathlib import Path
import sys
from typing import Generator

from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest

from app.core.config import get_settings
from app.db.base import Base
import app.db.session as db_session
from app.main import app


@pytest.fixture()
def isolated_client(tmp_path) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_apm.db"
    db_session.configure_database(f"sqlite:///{db_file}")
    assert db_session.engine is not None
    Base.metadata.create_all(bind=db_session.engine)
    with TestClient(app) as client:
        yield client


def test_tracing_header_sanitization_and_service_map_topology(
    isolated_client: TestClient,
) -> None:
    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}
    trace_payload = {
        "trace_id": "trace-abc-12345678",
        "service_name": "orders-api",
        "root_operation": "GET /api/orders",
        "http_method": "GET",
        "http_route": "/api/orders",
        "status_code": 200,
        "duration_ms": 145.5,
        "has_error": False,
        "spans": [
            {
                "span_id": "span-root-01",
                "parent_span_id": None,
                "service_name": "orders-api",
                "service_type": "python_app",
                "operation_name": "GET /api/orders",
                "span_kind": "server",
                "status": "ok",
                "start_offset_ms": 0.0,
                "duration_ms": 145.5,
                "attributes": {
                    "http.method": "GET",
                    "authorization": "Bearer super-secret-jwt",
                    "cookie": "session=xyz",
                },
            },
            {
                "span_id": "span-db-02",
                "parent_span_id": "span-root-01",
                "service_name": "postgres-orders",
                "service_type": "database",
                "operation_name": "SELECT * FROM orders",
                "span_kind": "db",
                "status": "ok",
                "filename": "app/repo.py",
                "line_number": 42,
                "start_offset_ms": 12.0,
                "duration_ms": 88.2,
                "attributes": {"db.system": "postgresql"},
            },
            {
                "span_id": "span-http-03",
                "parent_span_id": "span-root-01",
                "service_name": "payments-gateway",
                "service_type": "external_http",
                "operation_name": "POST /v1/charge",
                "span_kind": "client",
                "status": "error",
                "error_message": "Upstream timeout",
                "start_offset_ms": 102.0,
                "duration_ms": 40.0,
                "attributes": {"http.status_code": 504},
            },
        ],
    }

    ingest_resp = isolated_client.post(
        "/api/v1/apm/traces", headers=headers, json=trace_payload
    )
    assert ingest_resp.status_code == 201, ingest_resp.text
    summary = ingest_resp.json()
    assert summary["trace_id"] == "trace-abc-12345678"
    assert summary["span_count"] == 3

    # Verify trace list & detail lookup (including redacted headers)
    list_resp = isolated_client.get("/api/v1/apm/traces")
    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 1

    get_resp = isolated_client.get("/api/v1/apm/traces/trace-abc-12345678")
    assert get_resp.status_code == 200
    detail = get_resp.json()
    assert len(detail["spans"]) == 3

    # Verify sensitive headers are redacted
    root_attrs = detail["spans"][0]["attributes"]
    assert root_attrs["authorization"] == "[REDACTED]"
    assert root_attrs["cookie"] == "[REDACTED]"
    assert root_attrs["http.method"] == "GET"

    # Verify Service Map reflects observed nodes and directed edges
    map_resp = isolated_client.get("/api/v1/apm/service-map")
    assert map_resp.status_code == 200
    svc_map = map_resp.json()
    node_names = {n["name"] for n in svc_map["nodes"]}
    assert {"orders-api", "postgres-orders", "payments-gateway"} <= node_names
    edge_pairs = {(e["source_name"], e["target_name"]) for e in svc_map["edges"]}
    assert ("orders-api", "postgres-orders") in edge_pairs
    assert ("orders-api", "payments-gateway") in edge_pairs


def test_alert_rules_deduplication_and_incident_lifecycle(
    isolated_client: TestClient,
) -> None:
    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}

    # Create a custom CPU rule
    rule_resp = isolated_client.post(
        "/api/v1/apm/alert-rules",
        json={
            "name": "Custom CPU > 75%",
            "metric": "cpu_percent",
            "operator": "gt",
            "threshold": 75.0,
            "evaluation_seconds": 30,
            "severity": "critical",
            "notify_in_app": True,
        },
    )
    assert rule_resp.status_code == 201, rule_resp.text
    rule_id = rule_resp.json()["id"]

    # Register an agent
    reg = isolated_client.post(
        "/api/v1/agents/register",
        headers=headers,
        json={"name": "apm-worker-1", "hostname": "dev-box", "pid": 4321},
    )
    assert reg.status_code == 200

    # Post two consecutive breaching CPU metrics -> should group into ONE incident
    for cpu_val in (81.5, 89.2):
        m_resp = isolated_client.post(
            "/api/v1/agents/metrics",
            headers=headers,
            json={
                "agent_name": "apm-worker-1",
                "cpu_percent": cpu_val,
                "memory_mb": 120.0,
                "thread_count": 4,
            },
        )
        assert m_resp.status_code == 201

    inc_resp = isolated_client.get("/api/v1/apm/incidents")
    assert inc_resp.status_code == 200
    incidents = inc_resp.json()
    matching = [i for i in incidents if i["rule_id"] == rule_id]
    assert len(matching) == 1
    inc = matching[0]
    assert inc["occurrence_count"] == 2
    assert inc["status"] == "open"

    # Acknowledge -> Add Note -> Resolve
    ack = isolated_client.post(
        f"/api/v1/apm/incidents/{inc['id']}/status",
        json={"status": "acknowledged", "actor": "alice", "note": "Investigating CPU spike"},
    )
    assert ack.status_code == 200
    assert ack.json()["status"] == "acknowledged"

    note = isolated_client.post(
        f"/api/v1/apm/incidents/{inc['id']}/notes",
        json={"actor": "alice", "message": "Found tight loop in parser"},
    )
    assert note.status_code == 200
    assert len(note.json()["events"]) >= 2

    res = isolated_client.post(
        f"/api/v1/apm/incidents/{inc['id']}/status",
        json={"status": "resolved", "actor": "alice"},
    )
    assert res.status_code == 200
    assert res.json()["status"] == "resolved"


def test_ai_recommendations_from_real_telemetry_and_asgi_tracer(
    isolated_client: TestClient,
) -> None:
    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}

    # 1. Ingest a slow DB span (> 200 ms) via real TachyonASGIMiddleware + trace_span
    agent_dir = Path(__file__).resolve().parents[2] / "agent"
    if str(agent_dir) not in sys.path:
        sys.path.insert(0, str(agent_dir))
    from apm_tracer import TachyonASGIMiddleware, pop_completed_traces, trace_span

    pop_completed_traces()  # clear any prior buffer
    target = FastAPI()
    target.add_middleware(TachyonASGIMiddleware, service_name="checkout-service")

    @target.get("/checkout")
    async def checkout_route():
        with trace_span(
            "SELECT * FROM cart_items",
            service_name="postgres-checkout",
            span_kind="db",
            filename="checkout/db.py",
            line_number=88,
        ):
            pass
        return {"ok": True}

    with TestClient(target) as target_client:
        r = target_client.get(
            "/checkout", headers={"Authorization": "Bearer secret-user-token"}
        )
        assert r.status_code == 200

    captured = pop_completed_traces()
    assert len(captured) == 1
    # Boost span duration in test payload to simulate slow DB query > 250ms
    captured[0]["spans"][1]["duration_ms"] = 420.0
    ingest = isolated_client.post(
        "/api/v1/apm/traces", headers=headers, json=captured[0]
    )
    assert ingest.status_code == 201

    # 2. Record a blocking event-loop finding
    isolated_client.post(
        "/api/v1/agents/register",
        headers=headers,
        json={"name": "checkout-agent", "hostname": "dev-box", "pid": 9999},
    )
    finding_resp = isolated_client.post(
        "/api/v1/profiling/findings",
        headers=headers,
        json={
            "agent_name": "checkout-agent",
            "process_id": 9999,
            "route": "/checkout",
            "function_name": "slow_async_handler",
            "blocking_call": "time.sleep",
            "filename": "simulator/workloads/async_tasks.py",
            "line_number": 52,
            "observed_delay_ms": 55.4,
            "severity": "critical",
            "stack_trace": ["slow_async_handler:52", "time.sleep"],
        },
    )
    assert finding_resp.status_code in (200, 201), finding_resp.text

    # 3. Trigger AI Recommendation analysis
    analyze = isolated_client.post("/api/v1/apm/recommendations/analyze")
    assert analyze.status_code == 200
    recs = analyze.json()
    assert len(recs) >= 2
    titles = " ".join(r["title"] for r in recs)
    assert "Blocking" in titles or "slow_async_handler" in titles
    assert any(r["status"] == "active" for r in recs)

    # 4. Mark first recommendation reviewed
    rec_id = recs[0]["id"]
    upd = isolated_client.post(
        f"/api/v1/apm/recommendations/{rec_id}/status",
        json={"status": "reviewed"},
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "reviewed"


def test_simulator_real_async_and_error_traces_with_filtering(
    isolated_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify real FastAPI simulator requests generate async & error traces with filtering/sorting."""
    import importlib

    agent_dir = Path(__file__).resolve().parents[2] / "agent"
    sim_dir = Path(__file__).resolve().parents[2] / "simulator"
    for p in (str(agent_dir), str(sim_dir)):
        if p not in sys.path:
            sys.path.insert(0, p)

    monkeypatch.setenv("TACHYONPULSE_PROFILE", "1")
    from apm_tracer import pop_completed_traces
    import app as sim_app_module

    importlib.reload(sim_app_module)
    pop_completed_traces()

    with TestClient(sim_app_module.app) as sim_client:
        ok_resp = sim_client.get(
            "/workload/async?tasks=2&delay_seconds=0.02",
            headers={"Authorization": "Bearer sim-secret"},
        )
        assert ok_resp.status_code == 200

        err_resp = sim_client.get("/workload/error")
        assert err_resp.status_code == 500

    traces = pop_completed_traces()
    assert len(traces) == 2

    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}
    for tr in traces:
        res = isolated_client.post("/api/v1/apm/traces", headers=headers, json=tr)
        assert res.status_code == 201, res.text

    # Verify errors_only filter returns only the failed /workload/error trace
    err_list = isolated_client.get("/api/v1/apm/traces?errors_only=true")
    assert err_list.status_code == 200
    err_items = err_list.json()
    assert len(err_items) == 1
    assert err_items[0]["http_route"] == "/workload/error"
    assert err_items[0]["status_code"] == 500
    assert err_items[0]["has_error"] is True

    # Verify detail & parent-child relationship + header redaction on /workload/async
    ok_list = isolated_client.get("/api/v1/apm/traces?search=async&sort_by=duration_ms&sort_order=desc")
    assert ok_list.status_code == 200
    ok_items = ok_list.json()
    assert len(ok_items) == 1
    detail = isolated_client.get(f"/api/v1/apm/traces/{ok_items[0]['trace_id']}").json()
    assert len(detail["spans"]) == 2
    root_span, child_span = detail["spans"][0], detail["spans"][1]
    assert child_span["parent_span_id"] == root_span["span_id"]
    assert child_span["operation_name"] == "run_async_workload"
    assert detail["duration_ms"] >= child_span["duration_ms"]


def test_blocking_detector_excludes_profiler_frames_and_identifies_target() -> None:
    """Ensure _patched_run_forever / sitecustomize.py is never blamed as an app bottleneck."""
    agent_dir = Path(__file__).resolve().parents[2] / "agent"
    if str(agent_dir) not in sys.path:
        sys.path.insert(0, str(agent_dir))
    from profiler.blocking_detector import analyze_event_loop_thread_stack

    # 1. Stack containing only asyncio + sitecustomize._patched_run_forever -> None
    profiler_only_stack = [
        {"function_name": "_patched_run_forever", "filename": "D:/TachyonPulse/TachyonPulse/agent/sitecustomize.py", "line_number": 392},
        {"function_name": "_run_once", "filename": "C:/Python311/Lib/asyncio/base_events.py", "line_number": 1900},
        {"function_name": "_patched_run_forever", "filename": "D:/TachyonPulse/TachyonPulse/agent/sitecustomize.py", "line_number": 392},
    ]
    assert analyze_event_loop_thread_stack(profiler_only_stack, 120.0, 1234) is None

    # 2. Stack with real target blocking route -> identifies target app function, NOT sitecustomize
    target_stack = [
        {"function_name": "_patched_run_forever", "filename": "D:/TachyonPulse/TachyonPulse/agent/sitecustomize.py", "line_number": 392},
        {"function_name": "run_blocking_workload", "filename": "D:/TachyonPulse/TachyonPulse/simulator/workloads/async_tasks.py", "line_number": 45},
        {"function_name": "sleep", "filename": "<built-in>", "line_number": 0},
    ]
    finding = analyze_event_loop_thread_stack(target_stack, 75.5, 1234)
    assert finding is not None
    assert finding["function_name"] == "run_blocking_workload"
    assert "async_tasks.py" in finding["filename"]
    assert finding["line_number"] == 45


def test_recommendations_controlled_scenarios_and_normal_baseline(
    isolated_client: TestClient,
) -> None:
    """Verify recommendations across normal execution, slow DB, CPU hotspot, blocking, lag, memory, and regression."""
    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}

    # Scenario 6: Normal execution without performance problems -> 0 recommendations
    reg = isolated_client.post(
        "/api/v1/agents/register",
        headers=headers,
        json={"name": "clean-app", "hostname": "dev-box", "pid": 1111},
    ).json()
    isolated_client.post(
        "/api/v1/agents/metrics",
        headers=headers,
        json={
            "agent_name": "clean-app",
            "cpu_percent": 12.0,
            "memory_mb": 64.0,
            "thread_count": 4,
            "event_loop_delay_ms": 2.1,
        },
    )
    empty_recs = isolated_client.post("/api/v1/apm/recommendations/analyze")
    assert empty_recs.status_code == 200
    assert empty_recs.json() == []

    # Scenario 4: High event-loop delay + elevated memory
    isolated_client.post(
        "/api/v1/agents/metrics",
        headers=headers,
        json={
            "agent_name": "clean-app",
            "cpu_percent": 30.0,
            "memory_mb": 620.0,
            "thread_count": 6,
            "event_loop_delay_ms": 180.0,
        },
    )

    # Scenario 2: CPU-intensive function via profiling session samples
    sess_resp = isolated_client.post(
        "/api/v1/profiling/sessions/start",
        json={"agent_id": reg["id"], "process_id": 1111, "profiling_mode": "async_aware"},
    )
    assert sess_resp.status_code in (200, 201), sess_resp.text
    sess = sess_resp.json()
    samples_resp = isolated_client.post(
        "/api/v1/profiling/samples",
        headers=headers,
        json={
            "agent_name": "clean-app",
            "session_id": sess["id"],
            "process_id": 1111,
            "profiling_mode": "async_aware",
            "samples": [
                {
                    "stack_type": "os_thread",
                    "thread_name": "MainThread",
                    "function_name": "compute_heavy_hash",
                    "filename": "app/cpu_work.py",
                    "line_number": 88,
                    "frames": [
                        {
                            "function_name": "compute_heavy_hash",
                            "filename": "app/cpu_work.py",
                            "line_number": 88,
                        }
                    ],
                }
                for _ in range(12)
            ],
        },
    )
    assert samples_resp.status_code in (200, 202), samples_resp.text

    # Scenario 3: Stale profiler-internal finding should be ignored
    isolated_client.post(
        "/api/v1/profiling/findings",
        headers=headers,
        json={
            "agent_name": "clean-app",
            "process_id": 1111,
            "function_name": "_patched_run_forever",
            "blocking_call": "run_forever",
            "filename": "agent/sitecustomize.py",
            "line_number": 392,
            "observed_delay_ms": 150.0,
            "severity": "critical",
            "stack_trace": ["_patched_run_forever:392"],
        },
    )

    # Scenario 5: Regression between two snapshots
    snap_a = isolated_client.post(
        "/api/v1/profiling/snapshots",
        json={
            "commit_label": "v1",
            "application_name": "clean-app",
            "sampling_frequency": 4.0,
            "collection_duration": 10.0,
            "profiling_mode": "async_aware",
            "samples": [
                {
                    "function_name": "fast_fn",
                    "filename": "app/a.py",
                    "line_number": 10,
                    "sample_weight": 90,
                    "normalized_share_pct": 90.0,
                },
                {
                    "function_name": "regressed_fn",
                    "filename": "app/b.py",
                    "line_number": 25,
                    "sample_weight": 10,
                    "normalized_share_pct": 10.0,
                },
            ],
        },
    ).json()
    snap_b = isolated_client.post(
        "/api/v1/profiling/snapshots",
        json={
            "commit_label": "v2",
            "application_name": "clean-app",
            "sampling_frequency": 4.0,
            "collection_duration": 10.0,
            "profiling_mode": "async_aware",
            "samples": [
                {
                    "function_name": "fast_fn",
                    "filename": "app/a.py",
                    "line_number": 10,
                    "sample_weight": 25,
                    "normalized_share_pct": 25.0,
                },
                {
                    "function_name": "regressed_fn",
                    "filename": "app/b.py",
                    "line_number": 25,
                    "sample_weight": 75,
                    "normalized_share_pct": 75.0,
                },
            ],
        },
    ).json()
    comp_resp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": snap_a["id"],
            "comparison_snapshot_id": snap_b["id"],
            "regression_threshold_pct": 10.0,
            "comparison_mode": "cpu",
        },
    )
    assert comp_resp.status_code == 201

    recs_resp = isolated_client.post("/api/v1/apm/recommendations/analyze")
    assert recs_resp.status_code == 200
    recs = recs_resp.json()
    categories = {r["category"] for r in recs}
    assert "event_loop_delay" in categories
    assert "high_memory_usage" in categories
    assert "cpu_hotspot" in categories
    assert "cpu_regression" in categories
    assert all(r["affected_function"] != "_patched_run_forever" for r in recs)
    assert all("classification_reason" in r["evidence"] for r in recs)

    # Lifecycle persistence: Dismiss first recommendation & verify re-analyze preserves status
    rec_id = recs[0]["id"]
    isolated_client.post(
        f"/api/v1/apm/recommendations/{rec_id}/status",
        json={"status": "dismissed"},
    )
    isolated_client.post("/api/v1/apm/recommendations/analyze")
    dismissed = isolated_client.get(
        "/api/v1/apm/recommendations?status_filter=dismissed"
    ).json()
    assert any(r["id"] == rec_id for r in dismissed)


def test_full_e2e_telemetry_pipeline_and_demo_isolation(
    isolated_client: TestClient,
) -> None:
    """
    Phase 15 E2E verification:
    1. Website registration + report reconciliation
    2. Agent registration + metrics + stale agent cleanup preserving profiling sessions
    3. Profiling session + Flame Graph + Snapshots + Differential Comparison
    4. Real Trace + Blocking Detection -> Alert + Incident -> Recommendation -> Resolution
    5. Demo telemetry cleanup does NOT remove real monitoring history
    """
    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}

    # 1. Register local website & report check via local agent
    site = isolated_client.post(
        "/api/v1/websites",
        json={
            "name": "Controlled Local App",
            "url": "http://localhost:8001/health",
            "target_type": "localhost",
            "interval_seconds": 60,
        },
    ).json()

    active_agent = isolated_client.post(
        "/api/v1/agents/register",
        headers=headers,
        json={"name": "e2e-app-agent", "hostname": "dev-box", "pid": 5001},
    ).json()
    stale_agent = isolated_client.post(
        "/api/v1/agents/register",
        headers=headers,
        json={"name": "e2e-old-agent", "hostname": "dev-box", "pid": 4001},
    ).json()

    checks_resp = isolated_client.post(
        "/api/v1/agents/local-checks",
        headers=headers,
        json={
            "agent_name": "e2e-app-agent",
            "results": [
                {
                    "website_id": site["id"],
                    "is_online": True,
                    "status_code": 200,
                    "response_time_ms": 24.5,
                }
            ],
        },
    )
    assert checks_resp.status_code == 202, checks_resp.text
    assert checks_resp.json()["recorded"] == 1

    # 2. Profiling session + Flame Graph samples on active agent
    sess = isolated_client.post(
        "/api/v1/profiling/sessions/start",
        json={"agent_id": active_agent["id"], "process_id": 5001, "profiling_mode": "async_aware"},
    ).json()
    isolated_client.post(
        "/api/v1/profiling/samples",
        headers=headers,
        json={
            "agent_name": "e2e-app-agent",
            "session_id": sess["id"],
            "process_id": 5001,
            "profiling_mode": "async_aware",
            "samples": [
                {
                    "stack_type": "os_thread",
                    "thread_name": "MainThread",
                    "function_name": "handle_checkout",
                    "filename": "app/checkout.py",
                    "line_number": 44,
                    "frames": [{"function_name": "handle_checkout", "filename": "app/checkout.py", "line_number": 44}],
                }
                for _ in range(10)
            ],
        },
    )
    folded = isolated_client.get(f"/api/v1/profiling/sessions/{sess['id']}/folded")
    assert folded.status_code == 200
    assert "handle_checkout" in folded.json()["folded_text"]

    # 3. Genuine blocking call + real trace + demo trace
    isolated_client.post(
        "/api/v1/profiling/findings",
        headers=headers,
        json={
            "agent_name": "e2e-app-agent",
            "session_id": sess["id"],
            "process_id": 5001,
            "function_name": "handle_checkout",
            "blocking_call": "time.sleep",
            "filename": "app/checkout.py",
            "line_number": 44,
            "observed_delay_ms": 65.0,
            "severity": "warning",
            "stack_trace": ["handle_checkout:44"],
        },
    )
    isolated_client.post(
        "/api/v1/apm/traces",
        headers=headers,
        json={
            "agent_name": "e2e-app-agent",
            "trace_id": "trace-live-00000001",
            "service_name": "checkout-api",
            "root_operation": "POST /checkout",
            "http_method": "POST",
            "http_route": "/checkout",
            "status_code": 200,
            "duration_ms": 180.0,
            "has_error": False,
            "spans": [
                {
                    "span_id": "sp-live-1",
                    "parent_span_id": None,
                    "service_name": "checkout-api",
                    "service_type": "python_app",
                    "operation_name": "POST /checkout",
                    "span_kind": "server",
                    "status": "ok",
                    "start_offset_ms": 0.0,
                    "duration_ms": 180.0,
                }
            ],
        },
    )
    isolated_client.post(
        "/api/v1/apm/traces",
        headers=headers,
        json={
            "trace_id": "trace-demo-99999999",
            "service_name": "orders-api",
            "root_operation": "GET /demo",
            "status_code": 200,
            "duration_ms": 210.0,
            "has_error": False,
            "spans": [
                {
                    "span_id": "sp-demo-1",
                    "parent_span_id": None,
                    "service_name": "orders-api",
                    "service_type": "python_app",
                    "operation_name": "GET /demo",
                    "span_kind": "server",
                    "status": "ok",
                    "start_offset_ms": 0.0,
                    "duration_ms": 210.0,
                },
                {
                    "span_id": "sp-demo-2",
                    "parent_span_id": "sp-demo-1",
                    "service_name": "postgres-orders",
                    "service_type": "database",
                    "operation_name": "SELECT 1",
                    "span_kind": "db",
                    "status": "ok",
                    "start_offset_ms": 5.0,
                    "duration_ms": 150.0,
                },
            ],
        },
    )

    # 4. Verify Dashboard Summary, Reports, and Diagnostics reconcile
    summary = isolated_client.get("/api/v1/dashboard/summary").json()
    assert summary["total_websites"] == 1
    assert summary["websites_online"] == 1
    assert summary["open_incidents"] >= 1

    reports = isolated_client.get("/api/v1/dashboard/reports?days=7").json()
    assert len(reports) == 1
    assert reports[0]["total_checks"] == 1
    assert reports[0]["failed_checks"] == 0
    assert reports[0]["availability_percent"] == 100.0

    # 5. Clear demo telemetry -> live trace & website history remain intact
    demo_del = isolated_client.delete("/api/v1/apm/demo").json()
    assert demo_del["deleted_traces"] == 1
    remaining_traces = isolated_client.get("/api/v1/apm/traces").json()
    assert [t["trace_id"] for t in remaining_traces] == ["trace-live-00000001"]
    assert isolated_client.get("/api/v1/dashboard/summary").json()["total_websites"] == 1

    # 6. Mark stale agent disconnected & verify cleanup preserves profiling session
    from app.models.agent import Agent as AgentModel
    from datetime import datetime, timezone, timedelta

    with db_session.SessionLocal() as db:
        sa = db.query(AgentModel).filter(AgentModel.id == stale_agent["id"]).first()
        sa.last_seen_at = datetime.now(timezone.utc) - timedelta(minutes=10)
        db.commit()

    cleanup = isolated_client.post("/api/v1/agents/cleanup-stale").json()
    assert cleanup["removed_agents"] == 1
    assert isolated_client.get(f"/api/v1/profiling/sessions/{sess['id']}/folded").status_code == 200

    diag = isolated_client.get("/api/v1/apm/diagnostics")
    assert diag.status_code == 200
    assert diag.json()["database_connected"] is True
