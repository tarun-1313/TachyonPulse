"""Tests for TachyonPulse backend API endpoints and error handling."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_endpoint() -> None:
    """GET / should confirm the TachyonPulse backend is running."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["application"] == "TachyonPulse"
    assert data["version"] == "1.0.0"
    assert "running" in data["message"].lower()
    assert data["docs_url"] == "/docs"


def test_health_endpoint() -> None:
    """GET /api/v1/health should return healthy status without requiring PostgreSQL."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "application": "TachyonPulse",
        "version": "1.0.0",
    }


def test_openapi_docs_available() -> None:
    """Swagger UI and OpenAPI schema should be accessible."""
    docs_response = client.get("/docs")
    assert docs_response.status_code == 200

    schema_response = client.get("/openapi.json")
    assert schema_response.status_code == 200
    schema = schema_response.json()
    assert schema["info"]["title"] == "TachyonPulse"
    assert "/api/v1/health" in schema["paths"]


def test_not_found_error_handling() -> None:
    """Unknown routes should return a 404 JSON error."""
    response = client.get("/api/v1/does-not-exist")
    assert response.status_code == 404
    data = response.json()
    assert "detail" in data
