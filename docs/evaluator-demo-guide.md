# TachyonPulse — Evaluator Demonstration & Technical Q&A Guide

## 8–12 Minute Live Demonstration Sequence

1. **Start Infrastructure**
   - Ensure PostgreSQL is running (`TachyonPulse` database).
   - Start Backend:
     ```powershell
     .\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --port 8000
     ```
   - Start Frontend:
     ```powershell
     Set-Location frontend; npm run dev
     ```
   - Start Instrumented Simulator:
     ```powershell
     $env:PYTHONPATH="D:\TachyonPulse\TachyonPulse\agent"; $env:TACHYONPULSE_PROFILE="1"; $env:TACHYONPULSE_MODE="async_aware"; .\.venv\Scripts\python.exe -m uvicorn app:app --app-dir simulator --port 8001
     ```
2. **Overview & Website Monitoring** (`/dashboard`, `/websites`):
   - Show live backend health, real public website checks (`200 OK` + latencies), and SSRF protection blocking private/loopback public registrations.
3. **Python Profiler & Blocking Detection** (`/profiler`):
   - Show the connected simulator agent (`PID`, `CPU %`, `RSS MB`, `Threads`).
   - Trigger `GET http://127.0.0.1:8001/workload/blocking?duration=0.08` and show the detected `run_blocking_workload` source location.
4. **Live Flame Graphs & Differential Analysis** (`/flame-graphs`, `/differential`):
   - Start a profiling session, trigger `/workload/cpu` and `/workload/async`, watch 2s WebSocket Flame Graph updates, save two snapshots, and compare them.
5. **Distributed Tracing & Service Map** (`/tracing`, `/service-map`):
   - Trigger `/workload/async` and `/workload/error` (HTTP 500), inspect parent-child spans, sanitized headers (`[REDACTED]`), and the observed Service Map.
6. **Hung-Process Snapshots, Incidents, Recommendations & HTML Reports** (`/profiler`, `/incidents`, `/recommendations`, `/reports`):
   - Show one-shot thread + coroutine traceback inspection, grouped incidents, evidence-backed recommendations, and download an offline-ready HTML Performance Report.

## Anticipated Evaluator Technical Questions

- **Q: How do you avoid blocking the target asyncio event loop while profiling?**
  - **A**: OS thread sampling (`sys._current_frames()`) and telemetry flushing run on daemon background threads; async task introspection (`collect_async_task_stacks`) is scheduled onto the loop via `call_soon_threadsafe()` with a bounded `50 ms` wait (`sitecustomize.py`).
- **Q: How do you prevent profiler overhead from being reported as an application bottleneck?**
  - **A**: `agent/profiler/blocking_detector.py` and `backend/app/services/apm_service.py` explicitly classify and exclude `sitecustomize.py`, `apm_tracer.py`, `agent/profiler/*`, and `<frozen ...>` runtime frames when attributing target blocking calls.
- **Q: How do you prevent SSRF on public website checks?**
  - **A**: `monitor_service.py` resolves all A/AAAA DNS records before connecting, validates public IPv4/IPv6 + NAT64 (`64:ff9b::/96`) embedded IPv4 addresses, blocks private/loopback/link-local/metadata IPs, and pins the validated IP during the connection (`_fetch_with_pinned_ip`).
- **Q: What happens when a health check times out repeatedly?**
  - **A**: `hung_snapshot_service.py` arms a one-shot `HungProcessSnapshot` linked to a grouped `Incident`, suppresses duplicates while unrecovered or within the 300s cooldown, and re-arms only after `record_health_recovery()`.
