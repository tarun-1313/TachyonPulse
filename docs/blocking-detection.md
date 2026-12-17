# Hidden 50ms Blocking Detection

## How It Works
An asyncio-only watchdog cannot run while `time.sleep(0.05)` blocks the event loop thread. TachyonPulse solves this in [blocking_detector.py](file:///D:/TachyonPulse/TachyonPulse/agent/profiler/blocking_detector.py) with `EventLoopBlockingWatchdog`:

1. A lightweight background OS thread samples `sys._current_frames()[loop_thread_id]` every `10ms`.
2. When the event-loop thread remains stalled on a synchronous blocking leaf (`sleep`, `recv`, `connect`, etc.) for `>= 35ms`, it captures the full call stack, identifies the nearest user-level caller (`hidden_blocking_route`), file path, line number, and measured duration.
3. Findings are batched via [sitecustomize.py](file:///D:/TachyonPulse/TachyonPulse/agent/sitecustomize.py) to `POST /api/v1/profiling/findings`, persisted in `blocking_findings` + `alerts`, and displayed on the **Python Profiler** page.

## Verification Without Modifying Target Source Code
- Automated test `test_hidden_50ms_blocking_detection_without_source_modification` in [test_week2_profiling.py](file:///D:/TachyonPulse/TachyonPulse/backend/tests/test_week2_profiling.py) runs against [hidden_blocking_app.py](file:///D:/TachyonPulse/TachyonPulse/backend/tests/fixtures/hidden_blocking_app.py).
- Computes SHA-256 hash before and after attaching TachyonPulse (`PYTHONPATH=agent` + `TACHYONPULSE_PROFILE=1` + `TACHYONPULSE_MODE=async_aware`), confirming zero target source edits while detecting `hidden_blocking_route` + `sleep` + `observed_delay_ms >= 35.0`.
