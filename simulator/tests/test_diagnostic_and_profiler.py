"""Repeatable diagnostic & regression test suite for Simulator + In-Process Profiler (Tests A-F)."""

import os
from pathlib import Path
import socket
import subprocess
import sys
import time
from typing import Dict, Optional

import httpx
import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
AGENT_DIR = REPO_ROOT / "agent"
SIMULATOR_DIR = REPO_ROOT / "simulator"


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _start_simulator(
    port: int,
    profile_enabled: bool,
    mode: str = "async_aware",
    extra_env: Optional[Dict[str, str]] = None,
) -> subprocess.Popen:
    env = os.environ.copy()
    if profile_enabled:
        env["PYTHONPATH"] = str(AGENT_DIR)
        env["TACHYONPULSE_PROFILE"] = "1"
        env["TACHYONPULSE_MODE"] = mode
    else:
        env.pop("PYTHONPATH", None)
        env["TACHYONPULSE_PROFILE"] = "0"
    if extra_env:
        env.update(extra_env)

    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app:app",
            "--app-dir",
            str(SIMULATOR_DIR),
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
        ],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    deadline = time.monotonic() + 12.0
    while time.monotonic() < deadline:
        try:
            r = httpx.get(f"http://127.0.0.1:{port}/health", timeout=1.0)
            if r.status_code == 200:
                return proc
        except Exception:
            time.sleep(0.15)
    proc.kill()
    raise RuntimeError(f"Simulator on port {port} did not become healthy in time.")


def _stop_simulator(proc: subprocess.Popen) -> None:
    proc.terminate()
    try:
        proc.wait(timeout=5.0)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=2.0)


def test_a_simulator_without_profiling() -> None:
    """Test A: Simulator responds normally without profiling agent."""
    port = _free_port()
    proc = _start_simulator(port, profile_enabled=False)
    try:
        for path in ("/health", "/", "/openapi.json", "/workload/normal"):
            r = httpx.get(f"http://127.0.0.1:{port}{path}", timeout=3.0)
            assert r.status_code == 200, f"{path} failed: {r.status_code}"
    finally:
        _stop_simulator(proc)


def test_b_simulator_with_lightweight_profiling() -> None:
    """Test B: Simulator remains responsive with TACHYONPULSE_PROFILE=1."""
    port = _free_port()
    proc = _start_simulator(port, profile_enabled=True, mode="lightweight")
    try:
        for path in ("/health", "/", "/openapi.json", "/workload/normal"):
            r = httpx.get(f"http://127.0.0.1:{port}{path}", timeout=3.0)
            assert r.status_code == 200, f"{path} failed: {r.status_code}"
    finally:
        _stop_simulator(proc)


def test_c_async_aware_profiling_concurrent_responsiveness() -> None:
    """Test C: Async-aware profiling stays responsive under concurrent async workloads."""
    port = _free_port()
    proc = _start_simulator(
        port,
        profile_enabled=True,
        mode="async_aware",
        extra_env={"TACHYONPULSE_SAMPLE_INTERVAL": "0.05"},
    )
    try:
        # Fire concurrent async requests + health checks
        r_async = httpx.get(
            f"http://127.0.0.1:{port}/workload/async?tasks=8&delay_seconds=0.1",
            timeout=5.0,
        )
        assert r_async.status_code == 200
        assert r_async.json()["tasks_executed"] == 8

        r_health = httpx.get(f"http://127.0.0.1:{port}/health", timeout=2.0)
        assert r_health.status_code == 200
        assert r_health.json()["status"] == "healthy"
    finally:
        _stop_simulator(proc)


def test_d_blocking_workload_and_recovery() -> None:
    """Test D: Bounded blocking workload executes and /health remains responsive afterward."""
    port = _free_port()
    proc = _start_simulator(port, profile_enabled=True, mode="async_aware")
    try:
        r_block = httpx.get(
            f"http://127.0.0.1:{port}/workload/blocking?duration=0.15",
            timeout=5.0,
        )
        assert r_block.status_code == 200
        assert r_block.json()["actual_duration_seconds"] >= 0.1

        r_health = httpx.get(f"http://127.0.0.1:{port}/health", timeout=2.0)
        assert r_health.status_code == 200
    finally:
        _stop_simulator(proc)


def test_e_cpu_workload_and_memory_cleanup() -> None:
    """Test E: Bounded CPU workload and memory clear endpoints work with profiler attached."""
    port = _free_port()
    proc = _start_simulator(port, profile_enabled=True, mode="async_aware")
    try:
        r_cpu = httpx.get(
            f"http://127.0.0.1:{port}/workload/cpu?duration=0.2",
            timeout=5.0,
        )
        assert r_cpu.status_code == 200
        assert r_cpu.json()["status"] == "completed"

        r_mem = httpx.get(
            f"http://127.0.0.1:{port}/workload/memory?size_mb=8&persist=true",
            timeout=5.0,
        )
        assert r_mem.status_code == 200
        assert r_mem.json()["retained_mb"] >= 8

        r_clr = httpx.post(f"http://127.0.0.1:{port}/workload/memory/clear", timeout=5.0)
        assert r_clr.status_code == 200
        assert r_clr.json()["retained_mb"] == 0
    finally:
        _stop_simulator(proc)


def test_f_shutdown_and_restart_cycle() -> None:
    """Test F: Clean shutdown terminates background profiler threads and restart succeeds."""
    port = _free_port()
    proc1 = _start_simulator(port, profile_enabled=True, mode="async_aware")
    r1 = httpx.get(f"http://127.0.0.1:{port}/health", timeout=3.0)
    assert r1.status_code == 200
    _stop_simulator(proc1)
    assert proc1.poll() is not None

    proc2 = _start_simulator(port, profile_enabled=True, mode="async_aware")
    try:
        r2 = httpx.get(f"http://127.0.0.1:{port}/health", timeout=3.0)
        assert r2.status_code == 200
        assert r2.json()["status"] == "healthy"
    finally:
        _stop_simulator(proc2)
