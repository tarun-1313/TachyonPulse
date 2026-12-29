"""Week 3 automated tests: Differential Analysis engine and Live WebSocket streaming."""

import asyncio
from typing import Generator

from fastapi.testclient import TestClient
import pytest
from starlette.websockets import WebSocketDisconnect

from app.core.config import get_settings
from app.db.base import Base
import app.db.session as db_session
from app.main import app
from app.services.ws_manager import MAX_QUEUE_SIZE, ws_manager


@pytest.fixture()
def isolated_client(tmp_path) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_week3.db"
    db_session.configure_database(f"sqlite:///{db_file}")
    assert db_session.engine is not None
    Base.metadata.create_all(bind=db_session.engine)
    with TestClient(app) as client:
        yield client


def _create_sample_snapshot(
    client: TestClient,
    commit_label: str,
    samples: list,
    sampling_frequency: float = 4.0,
    collection_duration: float = 10.0,
    profiling_mode: str = "async_aware",
) -> dict:
    resp = client.post(
        "/api/v1/profiling/snapshots",
        json={
            "commit_label": commit_label,
            "application_name": "TachyonPulse Target",
            "sampling_frequency": sampling_frequency,
            "collection_duration": collection_duration,
            "profiling_mode": profiling_mode,
            "samples": samples,
        },
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


# ---------------------------------------------------------------------------
# Differential Analysis Tests
# ---------------------------------------------------------------------------


def test_identical_snapshots_produce_unchanged(isolated_client: TestClient) -> None:
    samples = [
        {
            "function_name": "process_request",
            "filename": "app/routes.py",
            "line_number": 42,
            "sample_weight": 50,
            "normalized_share_pct": 50.0,
        },
        {
            "function_name": "db_query",
            "filename": "app/db.py",
            "line_number": 18,
            "sample_weight": 50,
            "normalized_share_pct": 50.0,
        },
    ]
    snap_a = _create_sample_snapshot(isolated_client, "commit-a", samples)
    snap_b = _create_sample_snapshot(isolated_client, "commit-b", samples)

    comp_resp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": snap_a["id"],
            "comparison_snapshot_id": snap_b["id"],
            "regression_threshold_pct": 5.0,
        },
    )
    assert comp_resp.status_code == 201, comp_resp.text
    data = comp_resp.json()
    assert data["summary"]["regressed"] == 0
    assert data["summary"]["improved"] == 0
    assert data["summary"]["unchanged"] == 2
    assert all(r["classification"] == "UNCHANGED" for r in data["results"])


def test_regression_improvement_new_and_removed_detection(
    isolated_client: TestClient,
) -> None:
    snap_a = _create_sample_snapshot(
        isolated_client,
        "v1.0.0",
        [
            {
                "function_name": "compute_hash",
                "filename": "app/cpu.py",
                "line_number": 10,
                "sample_weight": 20,
                "normalized_share_pct": 20.0,
            },
            {
                "function_name": "legacy_parser",
                "filename": "app/parser.py",
                "line_number": 55,
                "sample_weight": 60,
                "normalized_share_pct": 60.0,
            },
            {
                "function_name": "old_helper",
                "filename": "app/old.py",
                "line_number": 5,
                "sample_weight": 20,
                "normalized_share_pct": 20.0,
            },
        ],
    )

    snap_b = _create_sample_snapshot(
        isolated_client,
        "v1.1.0",
        [
            {
                "function_name": "compute_hash",
                "filename": "app/cpu.py",
                "line_number": 10,
                "sample_weight": 55,
                "normalized_share_pct": 55.0,
            },
            {
                "function_name": "legacy_parser",
                "filename": "app/parser.py",
                "line_number": 55,
                "sample_weight": 25,
                "normalized_share_pct": 25.0,
            },
            {
                "function_name": "new_serializer",
                "filename": "app/json.py",
                "line_number": 12,
                "sample_weight": 20,
                "normalized_share_pct": 20.0,
            },
        ],
    )

    comp_resp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": snap_a["id"],
            "comparison_snapshot_id": snap_b["id"],
            "regression_threshold_pct": 5.0,
        },
    )
    assert comp_resp.status_code == 201
    data = comp_resp.json()
    by_fn = {r["function_name"]: r for r in data["results"]}

    assert by_fn["compute_hash"]["classification"] == "REGRESSED"
    assert by_fn["compute_hash"]["absolute_difference"] == pytest.approx(35.0)
    assert by_fn["compute_hash"]["percentage_change"] == pytest.approx(175.0)

    assert by_fn["legacy_parser"]["classification"] == "IMPROVED"
    assert by_fn["legacy_parser"]["absolute_difference"] == pytest.approx(-35.0)

    assert by_fn["new_serializer"]["classification"] == "NEW"
    assert by_fn["new_serializer"]["percentage_change"] is None

    assert by_fn["old_helper"]["classification"] == "REMOVED"
    assert by_fn["old_helper"]["percentage_change"] == pytest.approx(-100.0)

    # Verify persisted GET comparison endpoint
    get_resp = isolated_client.get(f"/api/v1/profiling/compare/{data['id']}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == data["id"]


def test_normalization_across_different_durations_and_frequencies(
    isolated_client: TestClient,
) -> None:
    # Commit A: 10s @ 4 Hz -> 40 samples total (50% in worker)
    snap_a = _create_sample_snapshot(
        isolated_client,
        "short-4hz",
        [
            {
                "function_name": "worker",
                "filename": "app/work.py",
                "line_number": 1,
                "sample_weight": 20,
                "normalized_share_pct": 50.0,
            },
            {
                "function_name": "idle",
                "filename": "app/work.py",
                "line_number": 2,
                "sample_weight": 20,
                "normalized_share_pct": 50.0,
            },
        ],
        sampling_frequency=4.0,
        collection_duration=10.0,
    )
    # Commit B: 20s @ 10 Hz -> 200 samples total (still 50% in worker!)
    snap_b = _create_sample_snapshot(
        isolated_client,
        "long-10hz",
        [
            {
                "function_name": "worker",
                "filename": "app/work.py",
                "line_number": 1,
                "sample_weight": 100,
                "normalized_share_pct": 50.0,
            },
            {
                "function_name": "idle",
                "filename": "app/work.py",
                "line_number": 2,
                "sample_weight": 100,
                "normalized_share_pct": 50.0,
            },
        ],
        sampling_frequency=10.0,
        collection_duration=20.0,
        profiling_mode="standard",
    )

    comp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": snap_a["id"],
            "comparison_snapshot_id": snap_b["id"],
            "regression_threshold_pct": 5.0,
        },
    ).json()
    assert comp["summary"]["regressed"] == 0
    assert comp["summary"]["unchanged"] == 2
    assert len(comp["summary"]["warnings"]) >= 2


def test_empty_snapshot_and_invalid_ids(isolated_client: TestClient) -> None:
    empty_snap = _create_sample_snapshot(isolated_client, "empty", [])
    non_empty = _create_sample_snapshot(
        isolated_client,
        "populated",
        [
            {
                "function_name": "handler",
                "filename": "app.py",
                "line_number": 1,
                "sample_weight": 10,
                "normalized_share_pct": 100.0,
            }
        ],
    )
    comp_resp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": empty_snap["id"],
            "comparison_snapshot_id": non_empty["id"],
        },
    )
    assert comp_resp.status_code == 201
    assert comp_resp.json()["summary"]["new_functions"] == 1
    assert "zero samples" in " ".join(comp_resp.json()["summary"]["warnings"]).lower()

    # Invalid snapshot IDs
    assert isolated_client.get("/api/v1/profiling/snapshots/99999").status_code == 404
    assert (
        isolated_client.post(
            "/api/v1/profiling/compare",
            json={"baseline_snapshot_id": 99999, "comparison_snapshot_id": 1},
        ).status_code
        == 404
    )

    # Delete snapshot
    del_resp = isolated_client.delete(f"/api/v1/profiling/snapshots/{empty_snap['id']}")
    assert del_resp.status_code == 204


def test_create_snapshot_from_real_session(isolated_client: TestClient) -> None:
    token = get_settings().AGENT_API_KEY
    reg = isolated_client.post(
        "/api/v1/agents/register",
        headers={"X-Agent-Token": token},
        json={"name": "snap-agent", "hostname": "local", "python_version": "3.11", "pid": 111},
    )
    assert reg.status_code == 200
    agent_id = reg.json()["id"]

    start = isolated_client.post(
        "/api/v1/profiling/sessions/start",
        json={"agent_id": agent_id, "profiling_mode": "async_aware"},
    )
    session_id = start.json()["id"]

    isolated_client.post(
        "/api/v1/profiling/samples",
        headers={"X-Agent-Token": token},
        json={
            "agent_name": "snap-agent",
            "session_id": session_id,
            "process_id": 111,
            "samples": [
                {
                    "stack_type": "async_coroutine",
                    "task_name": "Task-1",
                    "function_name": "real_route",
                    "filename": "app/main.py",
                    "line_number": 33,
                    "frames": [{"function_name": "real_route", "filename": "app/main.py", "line_number": 33}],
                }
            ],
        },
    )
    isolated_client.post(f"/api/v1/profiling/sessions/{session_id}/stop")

    snap = isolated_client.post(
        "/api/v1/profiling/snapshots",
        json={"session_id": session_id, "commit_label": "real-session-v1"},
    )
    assert snap.status_code == 201
    assert snap.json()["total_samples"] == 1
    detail = isolated_client.get(f"/api/v1/profiling/snapshots/{snap.json()['id']}")
    assert detail.status_code == 200
    assert detail.json()["functions"][0]["function_name"] == "real_route"


# ---------------------------------------------------------------------------
# WebSocket Live Streaming Tests
# ---------------------------------------------------------------------------


def test_websocket_invalid_session_and_unauthorized(isolated_client: TestClient) -> None:
    with pytest.raises(WebSocketDisconnect) as exc_unauth:
        with isolated_client.websocket_connect("/ws/profiling/1?token=wrong-token"):
            pass
    assert exc_unauth.value.code == 4401

    with pytest.raises(WebSocketDisconnect) as exc_missing:
        with isolated_client.websocket_connect("/ws/profiling/99999"):
            pass
    assert exc_missing.value.code == 4404


def test_websocket_live_streaming_multiple_clients_and_stop(
    isolated_client: TestClient,
) -> None:
    token = get_settings().AGENT_API_KEY
    reg = isolated_client.post(
        "/api/v1/agents/register",
        headers={"X-Agent-Token": token},
        json={"name": "ws-agent", "hostname": "local", "python_version": "3.11", "pid": 222},
    )
    agent_id = reg.json()["id"]
    session_id = isolated_client.post(
        "/api/v1/profiling/sessions/start",
        json={"agent_id": agent_id, "profiling_mode": "async_aware"},
    ).json()["id"]

    with isolated_client.websocket_connect(
        f"/ws/profiling/{session_id}?token={token}"
    ) as ws1:
        init1 = ws1.receive_json()
        assert init1["type"] == "session_snapshot"
        assert init1["session_id"] == session_id

        with isolated_client.websocket_connect(
            f"/ws/profiling/{session_id}?token={token}"
        ) as ws2:
            init2 = ws2.receive_json()
            assert init2["type"] == "session_snapshot"
            assert ws_manager.subscriber_count(session_id) == 2

            # Malformed payload + ping/pong
            ws1.send_text("{bad json")
            err_msg = ws1.receive_json()
            assert err_msg["type"] == "error"

            ws1.send_json({"type": "ping"})
            pong = ws1.receive_json()
            assert pong["type"] == "pong"

            # Ingest real samples -> both clients receive profiling_update
            ingest = isolated_client.post(
                "/api/v1/profiling/samples",
                headers={"X-Agent-Token": token},
                json={
                    "agent_name": "ws-agent",
                    "session_id": session_id,
                    "process_id": 222,
                    "samples": [
                        {
                            "stack_type": "async_coroutine",
                            "task_name": "Task-9",
                            "function_name": "streamed_fn",
                            "filename": "app/stream.py",
                            "line_number": 77,
                            "frames": [
                                {"function_name": "streamed_fn", "filename": "app/stream.py", "line_number": 77}
                            ],
                        }
                    ],
                },
            )
            assert ingest.status_code == 202

            upd1 = ws1.receive_json()
            upd2 = ws2.receive_json()
            assert upd1["type"] == "profiling_update"
            assert upd1["sample_count"] == 1
            assert upd1["total_samples"] == 1
            assert upd1["samples"][0]["function"] == "streamed_fn"
            assert upd2["sequence"] == upd1["sequence"]

            # Stop session -> broadcasts session_stopped
            isolated_client.post(f"/api/v1/profiling/sessions/{session_id}/stop")
            stop1 = ws1.receive_json()
            assert stop1["type"] == "session_stopped"

    # Disconnecting cleans up subscriber bucket
    assert ws_manager.subscriber_count(session_id) == 0


def test_websocket_manager_bounded_queue_backpressure() -> None:
    sub = ws_manager.subscribe(7777)
    try:
        for i in range(MAX_QUEUE_SIZE + 10):
            ws_manager.publish_from_sync(7777, {"sequence": i})
        # Queue stays bounded at MAX_QUEUE_SIZE (drops oldest)
        assert sub.queue.qsize() == MAX_QUEUE_SIZE
        oldest = sub.queue.get_nowait()
        assert oldest["sequence"] == 10
    finally:
        ws_manager.unsubscribe(sub)


def test_rejects_comparing_same_snapshot(isolated_client: TestClient) -> None:
    snap = _create_sample_snapshot(
        isolated_client,
        "single-snap",
        [
            {
                "function_name": "work",
                "filename": "app/work.py",
                "line_number": 10,
                "sample_weight": 15,
                "normalized_share_pct": 100.0,
            }
        ],
    )
    resp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": snap["id"],
            "comparison_snapshot_id": snap["id"],
        },
    )
    assert resp.status_code == 422
    assert "different snapshots" in resp.json()["detail"].lower()


def test_cpu_vs_wait_comparison_modes(isolated_client: TestClient) -> None:
    snap_a = _create_sample_snapshot(
        isolated_client,
        "mixed-a",
        [
            {
                "function_name": "cpu_hash",
                "filename": "app/cpu.py",
                "line_number": 10,
                "sample_weight": 20,
                "cpu_weight": 20,
                "wait_weight": 0,
                "normalized_share_pct": 20.0,
            },
            {
                "function_name": "sleep",
                "filename": "asyncio/tasks.py",
                "line_number": 600,
                "sample_weight": 80,
                "cpu_weight": 0,
                "wait_weight": 80,
                "normalized_share_pct": 80.0,
            },
        ],
    )
    snap_b = _create_sample_snapshot(
        isolated_client,
        "mixed-b",
        [
            {
                "function_name": "cpu_hash",
                "filename": "app/cpu.py",
                "line_number": 10,
                "sample_weight": 40,
                "cpu_weight": 40,
                "wait_weight": 0,
                "normalized_share_pct": 50.0,
            },
            {
                "function_name": "sleep",
                "filename": "asyncio/tasks.py",
                "line_number": 600,
                "sample_weight": 40,
                "cpu_weight": 0,
                "wait_weight": 40,
                "normalized_share_pct": 50.0,
            },
        ],
    )

    cpu_comp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": snap_a["id"],
            "comparison_snapshot_id": snap_b["id"],
            "comparison_mode": "cpu",
        },
    ).json()
    # In CPU-only mode, sleep (wait sample) is excluded so cpu_hash is 100% of CPU in both
    assert cpu_comp["comparison_mode"] == "cpu"
    assert len(cpu_comp["results"]) == 1
    assert cpu_comp["results"][0]["function_name"] == "cpu_hash"
    assert cpu_comp["results"][0]["classification"] == "UNCHANGED"

    all_comp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": snap_a["id"],
            "comparison_snapshot_id": snap_b["id"],
            "comparison_mode": "all",
        },
    ).json()
    assert all_comp["comparison_mode"] == "all"
    by_fn = {r["function_name"]: r for r in all_comp["results"]}
    assert by_fn["cpu_hash"]["classification"] == "REGRESSED"
    assert by_fn["sleep"]["classification"] == "IMPROVED"


def test_controlled_cpu_regression_workload_end_to_end(
    isolated_client: TestClient,
) -> None:
    """
    Separate controlled Python CPU fixture:
    Commit A runs lightweight work alongside a steady helper.
    Commit B introduces a deliberate CPU regression in controlled_hot_function.
    Verifies the real sampler + differential engine detects the regression accurately.
    """
    import os
    import sys
    import threading
    import time
    from pathlib import Path

    agent_dir = Path(__file__).resolve().parents[2] / "agent"
    if str(agent_dir) not in sys.path:
        sys.path.insert(0, str(agent_dir))
    from profiler.thread_sampler import collect_os_thread_stacks

    token = get_settings().AGENT_API_KEY
    reg = isolated_client.post(
        "/api/v1/agents/register",
        headers={"X-Agent-Token": token},
        json={
            "name": "controlled-bench-agent",
            "hostname": "local",
            "python_version": "3.11",
            "pid": os.getpid(),
        },
    )
    agent_id = reg.json()["id"]

    def run_and_profile(commit_label: str, hot_iters: int, base_iters: int) -> int:
        sess_id = isolated_client.post(
            "/api/v1/profiling/sessions/start",
            json={"agent_id": agent_id, "profiling_mode": "standard"},
        ).json()["id"]

        done = threading.Event()
        collected = []

        def controlled_baseline_task() -> int:
            total = 0
            for i in range(base_iters):
                total += (i * 3) % 97
            return total

        def controlled_hot_function() -> int:
            acc = 0
            for i in range(hot_iters):
                acc += (i * i) % 101
            return acc

        def workload_runner() -> None:
            for _ in range(4):
                controlled_baseline_task()
                controlled_hot_function()
            done.set()

        worker = threading.Thread(target=workload_runner, name="bench-worker", daemon=True)
        worker.start()
        while not done.is_set():
            for s in collect_os_thread_stacks():
                if s.get("thread_name") == "bench-worker":
                    collected.append(
                        {
                            "stack_type": "os_thread",
                            "thread_id": s["thread_id"],
                            "thread_name": s["thread_name"],
                            "function_name": s["function_name"],
                            "filename": s["filename"],
                            "line_number": s["line_number"],
                            "frames": s["frames"],
                        }
                    )
            time.sleep(0.005)
        worker.join(timeout=2.0)

        assert len(collected) >= 5
        isolated_client.post(
            "/api/v1/profiling/samples",
            headers={"X-Agent-Token": token},
            json={
                "agent_name": "controlled-bench-agent",
                "session_id": sess_id,
                "process_id": os.getpid(),
                "samples": collected,
            },
        )
        isolated_client.post(f"/api/v1/profiling/sessions/{sess_id}/stop")
        snap = isolated_client.post(
            "/api/v1/profiling/snapshots",
            json={
                "session_id": sess_id,
                "commit_label": commit_label,
                "sampling_frequency": 200.0,
            },
        )
        assert snap.status_code == 201
        return snap.json()["id"]

    # Commit A: controlled_baseline_task dominates; controlled_hot_function is small
    snap_a_id = run_and_profile("controlled-commit-a", hot_iters=20_000, base_iters=450_000)
    # Commit B: controlled_hot_function has 25x CPU regression
    snap_b_id = run_and_profile("controlled-commit-b", hot_iters=500_000, base_iters=150_000)

    comp_resp = isolated_client.post(
        "/api/v1/profiling/compare",
        json={
            "baseline_snapshot_id": snap_a_id,
            "comparison_snapshot_id": snap_b_id,
            "regression_threshold_pct": 5.0,
            "comparison_mode": "cpu",
        },
    )
    assert comp_resp.status_code == 201
    comp = comp_resp.json()
    hot_rows = [r for r in comp["results"] if r["function_name"] == "controlled_hot_function"]
    assert len(hot_rows) == 1
    assert hot_rows[0]["classification"] in {"REGRESSED", "NEW"}
    assert hot_rows[0]["absolute_difference"] > 0
