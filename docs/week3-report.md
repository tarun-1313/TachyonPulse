# TachyonPulse — Week 3 Implementation Report

## 1. Overview

Week 3 adds two core observability capabilities to **TachyonPulse**:

1. **Differential Analysis (`Commit A` vs `Commit B`)**: Snapshot management, normalized per-function CPU sample comparison, regression/improvement/new/removed classification, and an interactive comparison dashboard (`/differential`).
2. **Live Profiling Streaming (`WebSockets`)**: Persistent WebSocket streaming (`/ws/profiling/{session_id}`) with bounded per-client backpressure queues and a **2-second** incremental Flame Graph update cadence on `/flame-graphs`.

---

## 2. Differential Analysis Engine

### Database Models (`backend/app/models/profiling.py`)
- `profiling_snapshots` (`ProfilingSnapshot`): Stores `session_id`, `commit_label`, `application_name`, `process_id`, `collection_start`, `collection_end`, `total_samples`, `total_cpu_weight`, `sampling_frequency`, `collection_duration`, `profiling_mode`, `profile_location`, and compact `aggregated_functions_json`.
- `profiling_comparisons` (`ProfilingComparison`): Stores `baseline_snapshot_id`, `comparison_snapshot_id`, `regression_threshold_pct`, `comparison_status`, and `result_summary`.
- `profiling_comparison_results` (`ProfilingComparisonResult`): Stores per-function `function_name`, `filename`, `line_number`, `module_name`, `baseline_weight`, `comparison_weight`, `baseline_share_pct`, `comparison_share_pct`, `absolute_difference`, `percentage_change`, `classification`, and `stack_context`.

### Normalization & Classification (`backend/app/services/differential_service.py`)
- Functions are keyed by `(function_name, filename, line_number)`.
- Sample weights are normalized into **CPU Share (%)** (`weight / total_weight * 100`) so snapshots with different durations or sampling frequencies remain comparable. Compatibility warnings are emitted when sampling frequencies or profiling modes differ, or when a snapshot is empty.
- Classifications:
  - `REGRESSED`: Share increased by `>= threshold%` (with `>= 0.1` percentage-point delta).
  - `IMPROVED`: Share decreased by `>= threshold%` (with `>= 0.1` percentage-point delta).
  - `NEW`: Present only in Commit B (`percentage_change = null`).
  - `REMOVED`: Present only in Commit A (`percentage_change = -100.0`).
  - `UNCHANGED`: Within threshold.

### REST API Endpoints (`/api/v1/profiling`)
- `GET /api/v1/profiling/snapshots` — List saved snapshots.
- `POST /api/v1/profiling/snapshots` — Save a session (or explicit sample aggregates) as a snapshot.
- `GET /api/v1/profiling/snapshots/{snapshot_id}` — Get snapshot metadata and aggregated functions.
- `DELETE /api/v1/profiling/snapshots/{snapshot_id}` — Delete a snapshot.
- `POST /api/v1/profiling/compare` — Compare Commit A vs Commit B and persist results.
- `GET /api/v1/profiling/compare/{comparison_id}` — Retrieve a saved comparison.

---

## 3. Live WebSocket Streaming

### Backend (`backend/app/services/ws_manager.py`, `backend/app/api/routes/ws_profiling.py`)
- Endpoint: `/ws/profiling/{session_id}`
- **Auth & Validation**: Rejects invalid tokens (`4401`) and missing sessions (`4404`).
- **Backpressure**: Each subscriber has a bounded `asyncio.Queue(maxsize=32)`; slow clients drop oldest queued deltas rather than blocking `POST /api/v1/profiling/samples` or other subscribers.
- **Message Types**:
  - `session_snapshot`: Sent immediately upon connection with existing folded stack tree and metadata.
  - `profiling_update`: Broadcast on sample ingestion with monotonic `sequence`, ISO-8601 `timestamp`, `sample_count`, `total_samples`, `thread_count`, `task_count`, and bounded `samples`.
  - `session_stopped`: Broadcast when `POST /api/v1/profiling/sessions/{id}/stop` finishes.

### Frontend (`frontend/src/hooks/useProfilingStream.js`, `frontend/src/utils/flameTreeMerge.js`)
- Maintains **one persistent WebSocket connection** per active running session.
- Deduplicates messages by `sequence` number and buffers incoming deltas.
- Flushes accumulated deltas into the `d3-flame-graph` tree every **2,000 ms** via `mergeSamplesIntoTree`, preserving existing SVG zoom/search state and surfacing newly observed functions.
- Exposes connection states (`Connecting`, `Connected`, `Streaming`, `Reconnecting`, `Disconnected`, `Error`), **Pause/Resume**, and **Reconnect** controls.

---

## 4. Running & Testing

```powershell
# 1. Backend API (port 8000)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --port 8000

# 2. Target Workload Simulator with in-process profiler (port 8001)
$env:PYTHONPATH="D:\TachyonPulse\TachyonPulse\agent"; $env:TACHYONPULSE_PROFILE="1"; $env:TACHYONPULSE_MODE="async_aware"; .\.venv\Scripts\python.exe -m uvicorn app:app --app-dir simulator --port 8001

# 3. Frontend Dashboard (port 5173)
Set-Location frontend; npm run dev

# 4. Run Backend Tests (29 tests)
.\.venv\Scripts\python.exe -m pytest backend/tests -v

# 5. Run Frontend Tests (11 tests) & Production Build
Set-Location frontend; npm test; npm run build
```

### Troubleshooting & Known Limitations
- **Simulator HTTP Timeout (`CLOSE_WAIT` / Port 8001 Hang)**:
  - Root cause: `agent/sitecustomize.py` previously called `asyncio.all_tasks(loop)` and inspected coroutine frames directly from a background thread (`tachyonpulse-stack-sampler`), and had no clean thread-shutdown hook. It now schedules async task inspection onto the event loop thread via `loop.call_soon_threadsafe` with a 50 ms bounded wait, excludes all `tachyonpulse-*` profiler threads from OS thread sampling, and stops all background threads cleanly via `atexit` and `BaseEventLoop.close`.
  - Run diagnostic regression tests (`Tests A–F`):
    ```powershell
    .\.venv\Scripts\python.exe -m pytest simulator/tests/test_diagnostic_and_profiler.py -v
    ```
- **WebSocket Disconnections**: Ensure the FastAPI backend is running on port `8000` and `VITE_API_BASE_URL` matches. Click **Reconnect** in the Live Stream bar on `/flame-graphs` if the backend restarted.
- **Statistical Sampling Scope**: CPU shares in Differential Analysis reflect statistical stack sample weights rather than exact nanosecond hardware CPU timers.
