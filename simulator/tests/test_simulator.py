"""Tests for TachyonPulse Workload Simulator."""

from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def test_simulator_health() -> None:
    """GET /health should return healthy status."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "application": "TachyonPulse Workload Simulator",
    }


def test_normal_workload() -> None:
    """GET /workload/normal should complete a lightweight calculation."""
    response = client.get("/workload/normal")
    assert response.status_code == 200
    data = response.json()
    assert data["workload"] == "normal"
    assert isinstance(data["result"], int)
    assert data["duration_seconds"] >= 0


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


def test_memory_allocation_and_release() -> None:
    """GET /workload/memory and POST /workload/memory/release should manage memory safely."""
    # Immediate release mode
    res_immediate = client.get("/workload/memory", params={"size_mb": 4, "persist": False})
    assert res_immediate.status_code == 200
    data_immediate = res_immediate.json()
    assert data_immediate["allocated_mb"] == 4
    assert data_immediate["released"] is True

    # Retained + explicit release mode
    res_retain = client.get("/workload/memory", params={"size_mb": 8, "persist": True})
    assert res_retain.status_code == 200
    data_retain = res_retain.json()
    assert data_retain["allocated_mb"] == 8
    assert data_retain["released"] is False
    assert data_retain["retained_mb"] >= 8

    res_release = client.post("/workload/memory/release")
    assert res_release.status_code == 200
    data_release = res_release.json()
    assert data_release["released_mb"] >= 8
    assert data_release["retained_mb"] == 0


def test_async_workload() -> None:
    """GET /workload/async should execute multiple asyncio tasks concurrently."""
    response = client.get("/workload/async", params={"tasks": 5, "delay_seconds": 0.05})
    assert response.status_code == 200
    data = response.json()
    assert data["workload"] == "async"
    assert data["tasks_executed"] == 5
    # Concurrent execution should finish well under sequential sum (0.25s)
    assert data["total_duration_seconds"] < 0.22


def test_blocking_workload_short_duration() -> None:
    """GET /workload/blocking should run a bounded blocking demonstration."""
    response = client.get("/workload/blocking", params={"duration": 0.08})
    assert response.status_code == 200
    data = response.json()
    assert data["workload"] == "blocking"
    assert "intentional" in data["warning"].lower()
    assert data["actual_duration_seconds"] >= 0.07
