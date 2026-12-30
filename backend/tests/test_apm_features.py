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
