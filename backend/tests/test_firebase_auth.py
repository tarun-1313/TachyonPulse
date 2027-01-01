"""Tests for server-side Firebase ID-token verification and agent auth isolation."""

from typing import Generator

from fastapi import HTTPException, status
from fastapi.testclient import TestClient
import pytest

from app.core.config import get_settings
import app.core.firebase_auth as fb_auth_mod
from app.db.base import Base
import app.db.session as db_session
from app.main import app


@pytest.fixture()
def isolated_client(tmp_path) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_fb_auth.db"
    db_session.configure_database(f"sqlite:///{db_file}")
    assert db_session.engine is not None
    Base.metadata.create_all(bind=db_session.engine)
    with TestClient(app) as client:
        yield client


def test_firebase_auth_rejects_missing_and_invalid_tokens(
    isolated_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    settings = get_settings()
    monkeypatch.setattr(settings, "FIREBASE_AUTH_REQUIRED", True)

    # Health endpoint stays public
    assert isolated_client.get("/api/v1/health").status_code == 200

    # Protected dashboard endpoint rejects missing Bearer token
    r_missing = isolated_client.get("/api/v1/dashboard/summary")
    assert r_missing.status_code == 401

    # Invalid token raises 401
    def _reject(_token: str) -> dict:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase authentication token.",
        )

    monkeypatch.setattr(fb_auth_mod, "verify_firebase_id_token", _reject)
    r_bad = isolated_client.get(
        "/api/v1/websites",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert r_bad.status_code == 401

    # Valid token allows access
    monkeypatch.setattr(
        fb_auth_mod,
        "verify_firebase_id_token",
        lambda _t: {"uid": "user-123", "email": "dev@example.com"},
    )
    r_ok = isolated_client.get(
        "/api/v1/websites",
        headers={"Authorization": "Bearer valid.jwt.token"},
    )
    assert r_ok.status_code == 200

    # Agent authentication with X-Agent-Token remains independent
    r_agent = isolated_client.post(
        "/api/v1/agents/register",
        headers={"X-Agent-Token": settings.AGENT_API_KEY},
        json={"name": "fb-auth-agent", "hostname": "dev-box", "pid": 4242},
    )
    assert r_agent.status_code == 200
