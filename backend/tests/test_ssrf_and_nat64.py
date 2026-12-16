"""Tests for NAT64 IPv6 handling, IPv4-mapped IPv6, redirects, and DNS rebinding."""

from http.server import BaseHTTPRequestHandler, HTTPServer
import ipaddress
import socket
import threading
from typing import Generator

from fastapi.testclient import TestClient
import httpx
import pytest

from app.api.routes import websites as websites_route
from app.db.base import Base
import app.db.session as db_session
from app.main import app
from app.services import monitor_service
from app.utils import ssrf


@pytest.fixture()
def isolated_client(tmp_path) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_nat64.db"
    db_session.configure_database(f"sqlite:///{db_file}")
    assert db_session.engine is not None
    Base.metadata.create_all(bind=db_session.engine)
    with TestClient(app) as client:
        yield client


def test_ip_classification_public_and_restricted() -> None:
    """Verify public IPv4/IPv6, NAT64, IPv4-mapped IPv6, loopback, private, and link-local."""
    # Public IPv4 & IPv6 -> permitted
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("93.184.216.34")) is False
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("2606:2800:220:1:248:1893:25c8:1946")) is False

    # NAT64 public IPv4 (64:ff9b::1004:384 -> 16.4.3.132) -> permitted
    nat64_public = ipaddress.ip_address("64:ff9b::1004:384")
    assert ssrf.extract_nat64_ipv4(nat64_public) == ipaddress.ip_address("16.4.3.132")
    assert ssrf.is_forbidden_public_ip(nat64_public) is False

    # NAT64 private / loopback / link-local -> BLOCKED
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("64:ff9b::7f00:1")) is True      # 127.0.0.1
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("64:ff9b::c0a8:101")) is True    # 192.168.1.1
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("64:ff9b::0a00:1")) is True      # 10.0.0.1
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("64:ff9b::a9fe:a9fe")) is True   # 169.254.169.254
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("64:ff9b:1::1004:384")) is True  # RFC 8215 local-use NAT64

    # IPv4-mapped IPv6 -> validates embedded IPv4
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("::ffff:127.0.0.1")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("::ffff:192.168.1.10")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("::ffff:169.254.169.254")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("::ffff:8.8.8.8")) is False

    # Standard loopback, private, link-local -> BLOCKED
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("127.0.0.1")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("::1")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("10.0.0.1")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("192.168.1.1")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("169.254.169.254")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("fe80::1")) is True
    assert ssrf.is_forbidden_public_ip(ipaddress.ip_address("fc00::1")) is True


def test_dns_multiple_addresses_blocks_if_any_restricted(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """If DNS returns a mix of public/NAT64-public and private IPs, the check must be blocked."""
    def fake_getaddrinfo(_host, _port, type=None):
        return [
            (socket.AF_INET6, socket.SOCK_STREAM, 6, "", ("64:ff9b::1004:384", 443, 0, 0)),
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("192.168.1.50", 443)),
        ]

    monkeypatch.setattr(ssrf.socket, "getaddrinfo", fake_getaddrinfo)
    with pytest.raises(ssrf.SSRFBlockedError):
        ssrf.resolve_and_validate_public_ips("https://mixed.example.test")


def test_dns_multiple_nat64_public_addresses_allowed(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """DNS returning public IPv4 + NAT64 public IPv4 must be permitted."""
    def fake_getaddrinfo(_host, _port, type=None):
        return [
            (socket.AF_INET6, socket.SOCK_STREAM, 6, "", ("64:ff9b::1004:384", 443, 0, 0)),
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("16.4.3.132", 443)),
        ]

    monkeypatch.setattr(ssrf.socket, "getaddrinfo", fake_getaddrinfo)
    ips = ssrf.resolve_and_validate_public_ips("https://infotact.in/dashboard")
    assert ips == ["64:ff9b::1004:384", "16.4.3.132"]


def test_redirect_to_restricted_destination_is_blocked_and_not_counted_offline(
    isolated_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """An HTTP redirect to 169.254.169.254 or localhost must be blocked as ssrf_blocked."""
    class _RedirectHandler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            self.send_response(302)
            self.send_header("Location", "http://169.254.169.254/latest/meta-data/")
            self.end_headers()

        def log_message(self, _fmt: str, *args: object) -> None:
            return

    server = HTTPServer(("127.0.0.1", 0), _RedirectHandler)
    port = server.server_port
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    try:
        # Allow the initial test-server URL, but keep real SSRF validation for the redirect!
        real_validate = ssrf.validate_target_url
        real_resolve = ssrf.resolve_and_validate_public_ips

        monkeypatch.setattr(
            websites_route,
            "validate_target_url",
            lambda url, t: url if f"127.0.0.1:{port}" in url else real_validate(url, t),
        )
        monkeypatch.setattr(
            monitor_service,
            "validate_target_url",
            lambda url, t: url if f"127.0.0.1:{port}" in url else real_validate(url, t),
        )
        monkeypatch.setattr(
            monitor_service,
            "resolve_and_validate_public_ips",
            lambda url: ["127.0.0.1"] if f"127.0.0.1:{port}" in url else real_resolve(url),
        )

        res = isolated_client.post(
            "/api/v1/websites",
            json={
                "name": "Redirect SSRF Test",
                "url": f"http://127.0.0.1:{port}/start",
                "target_type": "public",
                "interval_seconds": 60,
            },
        )
        assert res.status_code == 201
        data = res.json()
        assert data["status"] == "ssrf_blocked"
        assert "SSRF protection" in data["last_error"]
        # SSRF-blocked check must NOT be counted as proof website is offline
        assert data["availability_percent"] is None

        summary = isolated_client.get("/api/v1/dashboard/summary").json()
        assert summary["websites_offline"] == 0
    finally:
        server.shutdown()
        server.server_close()


def test_dns_rebinding_prevented_by_ip_pinning(
    isolated_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """
    Simulate DNS rebinding: first resolution returns a safe IP; even if DNS later
    flips to 127.0.0.1, the HTTP client connects ONLY to the pinned IP from step 1.
    """
    pinned_targets = []

    async def fake_fetch(url: str, pinned_ip: str, timeout, headers):
        pinned_targets.append(pinned_ip)
        return httpx.Response(200, request=httpx.Request("GET", url))

    call_count = {"n": 0}

    def rebinding_dns(_url: str):
        call_count["n"] += 1
        if call_count["n"] == 1:
            return ["93.184.216.34"]
        return ["127.0.0.1"]

    monkeypatch.setattr(monitor_service, "resolve_and_validate_public_ips", rebinding_dns)
    monkeypatch.setattr(monitor_service, "_fetch_with_pinned_ip", fake_fetch)

    res = isolated_client.post(
        "/api/v1/websites",
        json={
            "name": "Pinning Test",
            "url": "https://rebind.example.com",
            "target_type": "public",
            "interval_seconds": 60,
        },
    )
    assert res.status_code == 201
    assert res.json()["status"] == "online"
    assert pinned_targets == ["93.184.216.34"]
    assert call_count["n"] == 1
