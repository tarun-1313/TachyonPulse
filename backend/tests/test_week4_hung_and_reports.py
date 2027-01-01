"""Week 4 automated tests: Hung-Process Snapshots, HTML Performance Reports, Alert Filtering, and Runtime Capabilities."""

import asyncio
from pathlib import Path
import sys
from typing import Generator

from fastapi.testclient import TestClient
import pytest

from app.core.config import get_settings
from app.db.base import Base
import app.db.session as db_session
from app.main import app


@pytest.fixture()
def isolated_client(tmp_path) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_week4.db"
    db_session.configure_database(f"sqlite:///{db_file}")
    assert db_session.engine is not None
    Base.metadata.create_all(bind=db_session.engine)
    with TestClient(app) as client:
        yield client


def test_hung_snapshot_one_shot_trigger_dedup_and_recovery(
    isolated_client: TestClient,
) -> None:
    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}
    agent = isolated_client.post(
        "/api/v1/agents/register",
        headers=headers,
        json={"name": "hung-test-agent", "hostname": "dev-box", "pid": 7777},
    ).json()

    # 1. Non-timeout status (e.g. dns_failed) must NOT arm a hung snapshot
    non_timeout = isolated_client.post(
        "/api/v1/profiling/hung-snapshots/trigger",
        json={
            "application_name": "hung-test-agent",
            "agent_id": agent["id"],
            "status_detail": "dns_failed",
        },
    )
    assert non_timeout.status_code == 201
    assert non_timeout.json()["triggered"] is False

    # 2. First qualifying timeout arms ONE pending snapshot & links an Incident
    first = isolated_client.post(
        "/api/v1/profiling/hung-snapshots/trigger",
        json={
            "application_name": "hung-test-agent",
            "agent_id": agent["id"],
            "process_id": 7777,
            "status_detail": "timeout",
            "error_message": "Health check exceeded 5000ms",
            "timeout_ms": 5000.0,
        },
    ).json()
    assert first["triggered"] is True
    snap_id = first["snapshot"]["id"]
    assert first["snapshot"]["status"] == "pending"
    assert first["snapshot"]["incident_id"] is not None

    # 3. Duplicate timeout during same unrecovered episode must NOT create another snapshot
    dup = isolated_client.post(
        "/api/v1/profiling/hung-snapshots/trigger",
        json={
            "application_name": "hung-test-agent",
            "agent_id": agent["id"],
            "status_detail": "timeout",
        },
    ).json()
    assert dup["triggered"] is False

    # 4. Agent polls pending endpoint & submits captured dump
    pending = isolated_client.get(
        "/api/v1/profiling/hung-snapshots/pending?agent_name=hung-test-agent",
        headers=headers,
    ).json()
    assert pending["id"] == snap_id

    # Capture real thread & coroutine dump from asyncio loop
    agent_dir = Path(__file__).resolve().parents[2] / "agent"
    if str(agent_dir) not in sys.path:
        sys.path.insert(0, str(agent_dir))
    from profiler.hung_dump import collect_hung_process_dump

    async def _run_nested_coros() -> dict:
        async def inner_wait() -> None:
            await asyncio.sleep(0.05)

        async def outer_handler() -> None:
            await inner_wait()

        task = asyncio.create_task(outer_handler(), name="HungCheckTask")
        await asyncio.sleep(0.01)
        dump = collect_hung_process_dump(loop=asyncio.get_running_loop())
        await task
        return dump

    dump = asyncio.run(_run_nested_coros())
    assert len(dump["threads"]) >= 1
    assert any(c["task_name"] == "HungCheckTask" for c in dump["coroutines"])

    ingest = isolated_client.post(
        "/api/v1/profiling/hung-snapshots",
        headers=headers,
        json={
            "snapshot_id": snap_id,
            "agent_name": "hung-test-agent",
            "process_id": 7777,
            "threads": dump["threads"],
            "coroutines": dump["coroutines"],
            "collection_duration_ms": dump["collection_duration_ms"],
            "metadata": dump["metadata"],
        },
    )
    assert ingest.status_code == 201
    detail = isolated_client.get(f"/api/v1/profiling/hung-snapshots/{snap_id}").json()
    assert detail["status"] == "captured"
    assert detail["thread_count"] >= 1
    assert detail["coroutine_count"] >= 1

    # 5. List & filter snapshots
    listed = isolated_client.get(
        "/api/v1/profiling/hung-snapshots?search=hung-test&status_filter=captured"
    ).json()
    assert len(listed) == 1
    assert listed[0]["id"] == snap_id


def test_html_report_generation_sanitization_and_all_categories(
    isolated_client: TestClient,
) -> None:
    # Register website with XSS payload in name to verify HTML escaping
    site_resp = isolated_client.post(
        "/api/v1/websites",
        json={
            "name": "<script>alert(1)</script>API",
            "url": "http://localhost:8001/health",
            "target_type": "localhost",
            "interval_seconds": 60,
        },
    )
    assert site_resp.status_code == 201

    for rtype in (
        "availability",
        "performance",
        "profiling",
        "blocking",
        "hung_snapshots",
        "differential",
        "tracing",
        "overall",
    ):
        resp = isolated_client.get(
            f"/api/v1/dashboard/reports/export?report_type={rtype}&days=7&download=true"
        )
        assert resp.status_code == 200
        assert "text/html" in resp.headers["content-type"]
        assert "attachment" in resp.headers["content-disposition"]
        assert "<script>alert(1)</script>" not in resp.text
        if rtype in {"availability", "performance", "overall"}:
            assert "&lt;script&gt;alert(1)&lt;/script&gt;API" in resp.text


def test_runtime_capabilities_and_alert_filtering(
    isolated_client: TestClient,
) -> None:
    caps = isolated_client.get("/api/v1/profiling/capabilities")
    assert caps.status_code == 200
    data = caps.json()
    assert data["has_sys_current_frames"] is True
    assert data["supports_native_c_frames"] is False
    assert "3.11" in data["supported_versions"]

    # Alert search & severity filtering
    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}
    isolated_client.post(
        "/api/v1/agents/register",
        headers=headers,
        json={"name": "alert-filter-agent", "hostname": "dev-box", "pid": 3333},
    )
    isolated_client.post(
        "/api/v1/agents/metrics",
        headers=headers,
        json={
            "agent_name": "alert-filter-agent",
            "cpu_percent": 95.0,
            "memory_mb": 100.0,
            "thread_count": 4,
        },
    )
    alerts = isolated_client.get(
        "/api/v1/alerts?severity=warning&status_filter=active&search=High%20CPU"
    ).json()
    assert len(alerts) >= 1
    assert all(a["severity"] == "warning" and not a["is_resolved"] for a in alerts)
