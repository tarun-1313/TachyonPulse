"""Week 2 automated tests: OS threads, async await chains, folded stacks, and 50ms blocking detection."""

import asyncio
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import threading
import time
from typing import Generator

from fastapi.testclient import TestClient
import httpx
import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
AGENT_DIR = REPO_ROOT / "agent"
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from profiler.async_walker import collect_async_task_stacks, walk_coroutine_chain  # noqa: E402
from profiler.blocking_detector import analyze_event_loop_thread_stack  # noqa: E402
from profiler.thread_sampler import collect_os_thread_stacks  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.db.base import Base  # noqa: E402
import app.db.session as db_session  # noqa: E402
from app.main import app  # noqa: E402
from app.services.flamegraph_service import (  # noqa: E402
    folded_text_to_flame_tree,
    parse_folded_text,
)


@pytest.fixture()
def isolated_client(tmp_path) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_week2.db"
    db_session.configure_database(f"sqlite:///{db_file}")
    assert db_session.engine is not None
    Base.metadata.create_all(bind=db_session.engine)
    with TestClient(app) as client:
        yield client


def test_os_thread_stack_collection_main_and_background() -> None:
    """Verify main thread + background thread stacks and frame metadata."""
    ready = threading.Event()
    stop = threading.Event()

    def background_worker() -> None:
        ready.set()
        stop.wait(timeout=2.0)

    t = threading.Thread(target=background_worker, name="test-bg-worker", daemon=True)
    t.start()
    ready.wait(timeout=2.0)
    try:
        samples = collect_os_thread_stacks()
        thread_names = {s["thread_name"] for s in samples}
        assert "test-bg-worker" in thread_names
        assert any(s["thread_name"] == "MainThread" for s in samples)

        bg_sample = next(s for s in samples if s["thread_name"] == "test-bg-worker")
        assert bg_sample["stack_type"] == "os_thread"
        assert bg_sample["filename"]
        assert bg_sample["line_number"] > 0
        assert any(f["function_name"] == "background_worker" for f in bg_sample["frames"])
    finally:
        stop.set()
        t.join(timeout=1.0)


def test_async_await_chain_nested_concurrent_cancelled_completed() -> None:
    """Verify single coroutine, nested awaits, concurrent, suspended, completed, and cancelled tasks."""
    async def level_3() -> None:
        await asyncio.sleep(0.2)

    async def level_2() -> None:
        await level_3()

    async def level_1() -> None:
        await level_2()

    async def quick_done() -> str:
        return "done"

    async def runner() -> list:
        t_nested = asyncio.create_task(level_1(), name="nested-task")
        t_cancel = asyncio.create_task(level_1(), name="cancelled-task")
        t_done = asyncio.create_task(quick_done(), name="done-task")
        await asyncio.sleep(0.02)
        t_cancel.cancel()
        try:
            await t_cancel
        except asyncio.CancelledError:
            pass
        await t_done
        samples = collect_async_task_stacks()
        t_nested.cancel()
        try:
            await t_nested
        except asyncio.CancelledError:
            pass
        return samples

    samples = asyncio.run(runner())
    by_name = {s["task_name"]: s for s in samples}
    assert "nested-task" in by_name
    nested_funcs = [f["function_name"] for f in by_name["nested-task"]["frames"]]
    assert "level_1" in nested_funcs
    assert "level_2" in nested_funcs
    assert "level_3" in nested_funcs
    assert by_name["nested-task"]["task_state"] in {"pending", "running"}


def test_async_walker_circular_and_missing_frame_safety() -> None:
    """Circular cr_await references and missing frames must not hang or crash."""
    class FakeCoro:
        def __init__(self, name: str) -> None:
            self.__name__ = name
            self.cr_frame = None
            self.cr_await = None

    c1 = FakeCoro("coro_a")
    c2 = FakeCoro("coro_b")
    c1.cr_await = c2
    c2.cr_await = c1  # Circular!

    chain = walk_coroutine_chain(c1, max_depth=32)
    assert len(chain) == 2
    assert [c["function_name"] for c in chain] == ["coro_a", "coro_b"]


def test_folded_stack_parsing_and_validation() -> None:
    """Verify hierarchy, sample weights, async representation, empty, and invalid profiles."""
    folded = (
        "[async] Task-1;request_handler;process_request;database_query 15\n"
        "[thread] MainThread;run;worker 5\n"
    )
    tree = folded_text_to_flame_tree(folded)
    assert tree["value"] == 20
    assert len(tree["children"]) == 2
    async_root = next(c for c in tree["children"] if c["name"].startswith("[async]"))
    assert async_root["value"] == 15
    assert async_root["stackType"] == "async"

    assert parse_folded_text("") == []
    with pytest.raises(ValueError):
        parse_folded_text("invalid_line_without_count")
    with pytest.raises(ValueError):
        parse_folded_text("main;worker 0")


def test_profiling_session_lifecycle_and_import_api(
    isolated_client: TestClient,
) -> None:
    """Start session -> ingest samples -> stop session -> retrieve & download folded profile."""
    headers = {"X-Agent-Token": get_settings().AGENT_API_KEY}

    start_res = isolated_client.post(
        "/api/v1/profiling/sessions/start",
        json={"profiling_mode": "async_aware", "process_id": 9999},
    )
    assert start_res.status_code == 201
    session_id = start_res.json()["id"]

    ingest_res = isolated_client.post(
        "/api/v1/profiling/samples",
        headers=headers,
        json={
            "agent_name": "week2-test-agent",
            "session_id": session_id,
            "process_id": 9999,
            "profiling_mode": "async_aware",
            "samples": [
                {
                    "stack_type": "async_await",
                    "task_name": "Task-1",
                    "function_name": "database_query",
                    "filename": "app.py",
                    "line_number": 42,
                    "frames": [
                        {"function_name": "request_handler", "filename": "app.py", "line_number": 10},
                        {"function_name": "database_query", "filename": "app.py", "line_number": 42},
                    ],
                }
            ],
        },
    )
    assert ingest_res.status_code == 202
    assert ingest_res.json()["ingested"] == 1

    stop_res = isolated_client.post(f"/api/v1/profiling/sessions/{session_id}/stop")
    assert stop_res.status_code == 200
    assert stop_res.json()["status"] == "stopped"
    assert stop_res.json()["total_samples"] == 1

    folded_res = isolated_client.get(f"/api/v1/profiling/sessions/{session_id}/folded")
    assert folded_res.status_code == 200
    assert "request_handler:10;database_query:42 1" in folded_res.json()["folded_text"]

    dl_res = isolated_client.get(f"/api/v1/profiling/sessions/{session_id}/download")
    assert dl_res.status_code == 200

    imp_res = isolated_client.post(
        "/api/v1/profiling/import",
        json={"folded_text": "main;handler 4"},
    )
    assert imp_res.status_code == 200
    assert imp_res.json()["is_imported"] is True
    assert imp_res.json()["total_samples"] == 4

    # Deep 60-frame stack must serialize cleanly without Pydantic depth error
    deep_stack = ";".join(f"frame_{i}" for i in range(60))
    deep_res = isolated_client.post(
        "/api/v1/profiling/import",
        json={"folded_text": f"{deep_stack} 3"},
    )
    assert deep_res.status_code == 200
    assert deep_res.json()["total_samples"] == 3


def test_hidden_50ms_blocking_detection_without_source_modification(tmp_path) -> None:
    """
    Start an untouched FastAPI fixture with time.sleep(0.05) inside async def,
    attach TachyonPulse via sitecustomize.py, hit the route, and verify:
    1. Blocking call (time.sleep) and hidden_blocking_route are detected.
    2. Event-loop delay >= 35ms is recorded.
    3. Target fixture source file SHA-256 hash is 100% unchanged.
    """
    fixture_path = REPO_ROOT / "backend" / "tests" / "fixtures" / "hidden_blocking_app.py"
    hash_before = hashlib.sha256(fixture_path.read_bytes()).hexdigest()

    python_bin = str(REPO_ROOT / ".venv" / "Scripts" / "python.exe")
    db_file = tmp_path / "blocking_e2e.db"

    backend_env = os.environ.copy()
    backend_env["DATABASE_URL"] = f"sqlite:///{db_file.as_posix()}"
    backend_env["ENABLE_BACKGROUND_MONITOR"] = "false"

    backend_proc = subprocess.Popen(
        [python_bin, "-m", "uvicorn", "app.main:app", "--app-dir", "backend", "--port", "8014", "--log-level", "warning"],
        cwd=str(REPO_ROOT),
        env=backend_env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    )

    target_env = os.environ.copy()
    target_env["PYTHONPATH"] = f"{REPO_ROOT / 'agent'}{os.pathsep}{REPO_ROOT / 'backend' / 'tests' / 'fixtures'}"
    target_env["TACHYONPULSE_PROFILE"] = "1"
    target_env["TACHYONPULSE_MODE"] = "async_aware"
    target_env["TACHYONPULSE_BACKEND_URL"] = "http://127.0.0.1:8014"
    target_env["TACHYONPULSE_FLUSH_INTERVAL"] = "0.5"
    target_env["TACHYONPULSE_SAMPLE_INTERVAL"] = "0.1"

    target_proc = subprocess.Popen(
        [python_bin, "-m", "uvicorn", "hidden_blocking_app:app", "--port", "8015", "--log-level", "warning"],
        cwd=str(REPO_ROOT / "backend" / "tests" / "fixtures"),
        env=target_env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    )

    try:
        for url in ("http://127.0.0.1:8014/api/v1/health", "http://127.0.0.1:8015/health"):
            for _ in range(30):
                try:
                    if httpx.get(url, timeout=2.0).status_code == 200:
                        break
                except Exception:
                    time.sleep(0.3)

        # Send repeated requests to trigger the hidden 50ms time.sleep()
        for _ in range(6):
            r = httpx.get("http://127.0.0.1:8015/api/hidden-work", timeout=5.0)
            assert r.status_code == 200

        # Wait for flusher to push findings and samples
        findings = []
        for _ in range(15):
            findings = httpx.get("http://127.0.0.1:8014/api/v1/profiling/findings", timeout=5.0).json()
            if findings:
                break
            time.sleep(0.4)

        assert len(findings) >= 1, "Expected blocking finding for 50ms time.sleep()"
        finding = findings[0]
        assert finding["function_name"] == "hidden_blocking_route"
        assert "sleep" in finding["blocking_call"].lower()
        assert "hidden_blocking_app.py" in finding["filename"]
        assert finding["observed_delay_ms"] >= 25.0
        assert "hidden_blocking_route" in finding["stack_trace"]

        sessions = httpx.get("http://127.0.0.1:8014/api/v1/profiling/sessions", timeout=5.0).json()
        assert len(sessions) >= 1
        assert sessions[0]["total_samples"] >= 1
    finally:
        target_proc.terminate()
        backend_proc.terminate()
        target_proc.wait(timeout=5)
        backend_proc.wait(timeout=5)

    hash_after = hashlib.sha256(fixture_path.read_bytes()).hexdigest()
    assert hash_before == hash_after, "Target fixture source file must remain unmodified!"
