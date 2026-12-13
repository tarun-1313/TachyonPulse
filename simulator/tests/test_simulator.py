"""Tests for TachyonPulse Target Workload Simulator."""

from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def test_simulator_health() -> None:
    """GET /health should return healthy status, version, and timestamp."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["application"] == "TachyonPulse Workload Simulator"
    assert data["version"] == "1.0.0"
    assert "timestamp" in data


def test_normal_workload() -> None:
    """GET /workload/normal should complete a lightweight async calculation."""
    response = client.get("/workload/normal")
    assert response.status_code == 200
    data = response.json()
    assert data["workload"] == "normal"
    assert data["status"] == "success"
    assert isinstance(data["result"], int)
    assert data["duration_seconds"] >= 0
    assert "timestamp" in data


def test_cpu_workload_safe_duration() -> None:
    """GET /workload/cpu should run for the requested safe duration."""
    response = client.get("/workload/cpu", params={"duration": 0.1})
    assert response.status_code == 200
    data = response.json()
    assert data["workload"] == "cpu"
    assert data["requested_duration_seconds"] == 0.1
    assert data["actual_duration_seconds"] >= 0.09
    assert data["iterations"] > 0


def test_cpu_workload_rejects_excessive_duration() -> None:
    """GET /workload/cpu should reject durations above the 3.0s safety cap."""
    response = client.get("/workload/cpu", params={"duration": 10.0})
    assert response.status_code == 422


def test_memory_allocation_and_clear() -> None:
    """GET /workload/memory and POST /workload/memory/clear should manage memory safely."""
    # Ensure clean baseline
    client.post("/workload/memory/clear")

    # Retained allocation mode (default)
    res_retain = client.get("/workload/memory", params={"size_mb": 8, "persist": True})
    assert res_retain.status_code == 200
    data_retain = res_retain.json()
    assert data_retain["allocated_mb"] == 8
    assert data_retain["released"] is False
    assert data_retain["retained_mb"] >= 8

    # Clear retained memory
    res_clear = client.post("/workload/memory/clear")
    assert res_clear.status_code == 200
    data_clear = res_clear.json()
    assert data_clear["status"] == "cleared"
    assert data_clear["released_mb"] >= 8
    assert data_clear["retained_mb"] == 0


def test_async_workload() -> None:
    """GET /workload/async should execute multiple asyncio tasks concurrently."""
    response = client.get("/workload/async", params={"tasks": 5, "delay_seconds": 0.05})
    assert response.status_code == 200
    data = response.json()
    assert data["workload"] == "async"
    assert data["status"] == "completed"
    assert data["tasks_executed"] == 5
    assert data["total_duration_seconds"] < 0.22


def test_blocking_workload_short_duration() -> None:
    """GET /workload/blocking should run a bounded blocking demonstration."""
    response = client.get("/workload/blocking", params={"duration": 0.08})
    assert response.status_code == 200
    data = response.json()
    assert data["workload"] == "blocking"
    assert "intentional" in data["warning"].lower()
    assert data["actual_duration_seconds"] >= 0.07
