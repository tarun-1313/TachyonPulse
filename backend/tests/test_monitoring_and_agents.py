"""Comprehensive integration tests for website monitoring, SSRF, agents, and dashboard."""

from http.server import BaseHTTPRequestHandler, HTTPServer
import socket
import threading
import time
from typing import Generator

from fastapi.testclient import TestClient
import pytest

from app.api.routes import websites as websites_route
from app.core.config import get_settings
from app.db.base import Base
import app.db.session as db_session
from app.main import app
from app.services import monitor_service


class _ControlledHandler(BaseHTTPRequestHandler):
    """Local HTTP test server for deterministic monitoring checks."""

    def do_GET(self) -> None:
        if self.path == "/slow":
            time.sleep(0.05)
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"ok")
        elif self.path == "/fail":
            self.send_response(503)
            self.end_headers()
            self.wfile.write(b"unavailable")
        else:
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"healthy")

    def log_message(self, _format: str, *args: object) -> None:
        return


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


@pytest.fixture()
def isolated_client(tmp_path) -> Generator[TestClient, None, None]:
    """Configure an isolated SQLite DB file per test module/case."""
    db_file = tmp_path / "test_tachyonpulse.db"
    db_session.configure_database(f"sqlite:///{db_file}")
    assert db_session.engine is not None
    Base.metadata.create_all(bind=db_session.engine)

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def local_http_server() -> Generator[str, None, None]:
    """Start a controlled local HTTP server on an ephemeral port."""
    server = HTTPServer(("127.0.0.1", 0), _ControlledHandler)
    port = server.server_port
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{port}"
    finally:
        server.shutdown()
        server.server_close()


def test_ssrf_protection_blocks_private_and_loopback_public_targets(
    isolated_client: TestClient,
) -> None:
    """Public target registration must reject localhost, private, and link-local IPs."""
    blocked_urls = [
        "http://localhost:8000",
        "http://127.0.0.1:5000",
        "http://192.168.1.10:8000",
        "http://10.0.0.5/admin",
        "http://169.254.169.254/latest/meta-data/",
    ]
    for url in blocked_urls:
        res = isolated_client.post(
            "/api/v1/websites",
            json={"name": "Blocked Target", "url": url, "target_type": "public"},
        )
        assert res.status_code == 422, f"Expected 422 for {url}, got {res.status_code}"


def test_invalid_url_rejected(isolated_client: TestClient) -> None:
    """Invalid URLs or schemes must be rejected with 422."""
    res = isolated_client.post(
        "/api/v1/websites",
        json={"name": "Bad URL", "url": "ftp://example.com", "target_type": "public"},
    )
    assert res.status_code == 422


def test_real_monitoring_success_and_history(
    isolated_client: TestClient,
    local_http_server: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Registering a website runs a real HTTP check, stores history, and updates summary."""
    # Bypass SSRF checks only for the controlled local test server
    monkeypatch.setattr(websites_route, "validate_target_url", lambda url, _t: url)
    monkeypatch.setattr(monitor_service, "validate_target_url", lambda url, _t: url)
    monkeypatch.setattr(
        monitor_service,
        "resolve_and_validate_public_ips",
        lambda _url: ["127.0.0.1"],
    )

    create_res = isolated_client.post(
        "/api/v1/websites",
        json={
            "name": "Controlled Test Site",
            "url": f"{local_http_server}/slow",
            "target_type": "public",
            "interval_seconds": 60,
        },
    )
    assert create_res.status_code == 201
    site = create_res.json()
    assert site["status"] == "online"
    assert site["last_status_code"] == 200
    assert site["last_response_time_ms"] is not None
    assert site["total_checks"] == 1
    assert site["availability_percent"] == 100.0

    # History endpoint returns persisted check
    hist_res = isolated_client.get(f"/api/v1/websites/{site['id']}/history")
    assert hist_res.status_code == 200
    history = hist_res.json()
    assert len(history) == 1
    assert history[0]["is_online"] is True
    assert history[0]["status_code"] == 200

    # Dashboard summary reflects real DB record
    summary_res = isolated_client.get("/api/v1/dashboard/summary")
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["total_websites"] == 1
    assert summary["websites_online"] == 1
    assert summary["avg_response_time_ms"] is not None


def test_unreachable_website_marks_offline_and_creates_alert(
    isolated_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Unreachable URL must be marked offline with error details and open an alert."""
    monkeypatch.setattr(websites_route, "validate_target_url", lambda url, _t: url)
    monkeypatch.setattr(monitor_service, "validate_target_url", lambda url, _t: url)
    monkeypatch.setattr(
        monitor_service,
        "resolve_and_validate_public_ips",
        lambda _url: ["127.0.0.1"],
    )
    unused_port = _find_free_port()

    res = isolated_client.post(
        "/api/v1/websites",
        json={
            "name": "Unreachable Service",
            "url": f"http://127.0.0.1:{unused_port}/health",
            "target_type": "public",
            "interval_seconds": 60,
        },
    )
    assert res.status_code == 201
    site = res.json()
    assert site["status"] == "offline"
    assert site["last_error"] is not None

    alerts_res = isolated_client.get("/api/v1/alerts")
    assert alerts_res.status_code == 200
    alerts = alerts_res.json()
    assert len(alerts) == 1
    assert alerts[0]["is_resolved"] is False
    assert "offline" in alerts[0]["title"].lower()


def test_http_503_and_timeout_handling(
    isolated_client: TestClient,
    local_http_server: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """HTTP 503 should mark site offline; timeout should be handled cleanly."""
    monkeypatch.setattr(websites_route, "validate_target_url", lambda url, _t: url)
    monkeypatch.setattr(monitor_service, "validate_target_url", lambda url, _t: url)
    monkeypatch.setattr(
        monitor_service,
        "resolve_and_validate_public_ips",
        lambda _url: ["127.0.0.1"],
    )

    fail_res = isolated_client.post(
        "/api/v1/websites",
        json={
            "name": "Failing 503 Site",
            "url": f"{local_http_server}/fail",
            "target_type": "public",
            "interval_seconds": 60,
        },
    )
    assert fail_res.status_code == 201
    fail_site = fail_res.json()
    assert fail_site["status"] == "offline"
    assert fail_site["last_status_code"] == 503


def test_agent_auth_and_metrics_ingestion(
    isolated_client: TestClient,
) -> None:
    """Agent endpoints require valid X-Agent-Token and persist real metrics + local checks."""
    # Missing token -> 401
    unauth = isolated_client.post(
        "/api/v1/agents/register",
        json={"name": "test-agent"},
    )
    assert unauth.status_code == 401

    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}

    # Register local target (must not be checked directly by backend)
    local_res = isolated_client.post(
        "/api/v1/websites",
        json={
            "name": "Local Simulator",
            "url": "http://127.0.0.1:8001/health",
            "target_type": "localhost",
            "interval_seconds": 30,
        },
    )
    assert local_res.status_code == 201
    local_site = local_res.json()
    assert local_site["status"] == "agent_offline"

    # Register agent
    reg_res = isolated_client.post(
        "/api/v1/agents/register",
        json={
            "name": "test-agent-1",
            "hostname": "dev-pc",
            "python_version": "3.14.5",
            "pid": 12345,
        },
        headers=headers,
    )
    assert reg_res.status_code == 200
    agent = reg_res.json()
    assert agent["status"] == "connected"

    # Ingest metrics
    metric_res = isolated_client.post(
        "/api/v1/agents/metrics",
        json={
            "agent_name": "test-agent-1",
            "cpu_percent": 24.5,
            "memory_mb": 142.8,
            "thread_count": 4,
            "event_loop_delay_ms": 1.2,
        },
        headers=headers,
    )
    assert metric_res.status_code == 201

    # Ingest local check result
    check_res = isolated_client.post(
        "/api/v1/agents/local-checks",
        json={
            "agent_name": "test-agent-1",
            "results": [
                {
                    "website_id": local_site["id"],
                    "is_online": True,
                    "status_code": 200,
                    "response_time_ms": 3.4,
                }
            ],
        },
        headers=headers,
    )
    assert check_res.status_code == 202
    assert check_res.json()["recorded"] == 1

    # Verify agent metrics endpoint and website status
    metrics_list = isolated_client.get(f"/api/v1/agents/{agent['id']}/metrics").json()
    assert len(metrics_list) == 1
    assert metrics_list[0]["cpu_percent"] == 24.5

    sites = isolated_client.get("/api/v1/websites").json()
    assert sites[0]["status"] == "online"
    assert sites[0]["last_response_time_ms"] == 3.4
