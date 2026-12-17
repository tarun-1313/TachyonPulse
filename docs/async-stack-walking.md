# Async-Aware Stack Walking

## Problem
Standard OS thread dumps show only the active Python thread frames (for example, `asyncio` event-loop polling) and cannot reconstruct the logical await chain of suspended coroutines (`request_handler -> process_request -> fetch_data -> database_query`).

## Architecture
TachyonPulse combines two complementary collectors inside `agent/profiler/`:

1. **OS Thread Collector ([thread_sampler.py](file:///D:/TachyonPulse/TachyonPulse/agent/profiler/thread_sampler.py)):**
   - Captures live OS thread stacks via `sys._current_frames()` and `threading.enumerate()`.
   - Also provides `try_pyspy_dump(pid)` for external `py-spy` attachment where supported, gracefully handling permission errors and unsupported Python ABIs (on Windows + Python 3.14.5, `py-spy 0.4.4` reports `Failed to find python version from target process`).
2. **Coroutine Await-Chain Walker ([async_walker.py](file:///D:/TachyonPulse/TachyonPulse/agent/profiler/async_walker.py)):**
   - Enumerates tasks with `asyncio.all_tasks(loop)` and `asyncio.current_task(loop)`.
   - Recursively walks `coro.cr_await` / `gen.gi_yieldfrom`, `coro.cr_frame`, and `Task.get_stack()`.
   - Guards against circular references (`visited` ID set), infinite depth (`max_depth=64`), missing frames (`cr_frame is None`), and tasks completing/cancelling mid-collection.

## Collection Modes & Attachment
- **Zero-Source-Modification Attachment ([sitecustomize.py](file:///D:/TachyonPulse/TachyonPulse/agent/sitecustomize.py)):** Activates when `PYTHONPATH=agent` and `TACHYONPULSE_PROFILE=1` are set, hooking `asyncio.BaseEventLoop.run_forever` without editing target route files.
- **Modes:** `lightweight` (low-overhead process metrics) and `async_aware` (full OS thread + coroutine await-chain + blocking-call detection).
