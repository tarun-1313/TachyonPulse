# Week 4 — Hung-Process Snapshots, HTML Reports & Python 3.15 Review

## 1. Hung-Process Diagnostic Snapshots
- **Trigger Logic** ([hung_snapshot_service.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/services/hung_snapshot_service.py)):
  - Triggered only on qualifying `timeout` / `unresponsive` health checks (never on `dns_failed`, `ssrf_blocked`, or offline agents).
  - Enforces one-shot capture per unrecovered episode and a 300s default cooldown, automatically re-arming after `record_health_recovery()`.
  - Links each snapshot to a grouped `Incident` (`triggered_metric="health_check_timeout"`).
- **Agent Collector** ([hung_dump.py](file:///D:/TachyonPulse/TachyonPulse/agent/profiler/hung_dump.py)):
  - Polls `/api/v1/profiling/hung-snapshots/pending` from the background flusher thread in [sitecustomize.py](file:///D:/TachyonPulse/TachyonPulse/agent/sitecustomize.py).
  - Collects OS thread stacks (`sys._current_frames()` + `threading.enumerate()` + `traceback.extract_stack()`) and asyncio coroutine await chains (`asyncio.all_tasks()`, `Task.get_stack()`, `cr_await`, `gi_yieldfrom`) with depth bounds and circular-reference guards.
- **Dashboard**: Integrated into [PythonProfilerPage.jsx](file:///D:/TachyonPulse/TachyonPulse/frontend/src/pages/PythonProfilerPage.jsx) with search, status filtering, and an expandable Thread & Coroutine Traceback Viewer.

## 2. Exportable HTML Performance Reports
- **Endpoint**: `GET /api/v1/dashboard/reports/export` ([dashboard.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/api/routes/dashboard.py), [html_report_service.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/services/html_report_service.py)).
- **Categories**: `availability`, `performance`, `profiling`, `blocking`, `hung_snapshots`, `differential`, `tracing`, `overall`.
- **Security & Offline Support**: Self-contained CSS with `@media print` support, zero external assets, and `html.escape()` sanitization on all user-controlled fields.
- **UI**: Integrated into [ReportsPage.jsx](file:///D:/TachyonPulse/TachyonPulse/frontend/src/pages/ReportsPage.jsx) with live sandboxed preview and `.html` download.

## 3. Python 3.11–3.15 Profiling Subsystem Review
- **Verified Runtimes**: Python `3.11`–`3.14` (tested on `3.14.5`).
- **Frame Visibility**: Captures Python-level frames via `sys._current_frames()` and `asyncio` coroutine introspection (`supports_native_c_frames: False`).
- **Python 3.15 Status**: No Python 3.15 interpreter is installed in this environment; `get_profiler_capabilities()` (`GET /api/v1/profiling/capabilities`) reports actual runtime capabilities without claiming untested 3.15-only APIs.
