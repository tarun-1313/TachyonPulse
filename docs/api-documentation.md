# TachyonPulse API Documentation

Interactive OpenAPI / Swagger UI is available at `http://localhost:8000/docs`.

## 1. Backend API (`http://localhost:8000`)

### Root & Health
- `GET /` — Returns backend status, application name, version, and `/docs` link.
- `GET /api/v1/health` — Returns `{"status": "healthy", "application": "TachyonPulse", "version": "1.0.0"}` without requiring a database connection.

### Websites & Monitoring
- `GET /api/v1/websites` — List all registered public, localhost, and local-network targets with computed availability percentage and check count.
- `POST /api/v1/websites` — Register a new target (`name`, `url`, `target_type`, `interval_seconds`). Enforces SSRF protection and immediately runs a real HTTP check for `public` targets.
- `POST /api/v1/websites/{website_id}/check` — Trigger an immediate real HTTP check for a `public` website (returns `400` for `localhost` / `local_network` targets, which must be checked by the local agent).
- `GET /api/v1/websites/{website_id}/history` — Return recent `MonitoringResult` records for a website.
- `DELETE /api/v1/websites/{website_id}` — Delete a website and cascade-delete its monitoring history and alerts.

### Dashboard, Reports & Alerts
- `GET /api/v1/dashboard/summary` — Real aggregated counts (`total_websites`, `websites_online`, `websites_offline`, `avg_response_time_ms`, `connected_agents`, `total_agents`, `active_alerts`, `database_connected`).
- `GET /api/v1/dashboard/charts` — Real response-time series, 7-day availability history, and recent activity feed.
- `GET /api/v1/dashboard/reports` — Per-website uptime and latency statistics (`avg`, `min`, `max`).
- `GET /api/v1/alerts` — List monitoring and profiling alerts.
- `POST /api/v1/alerts/{alert_id}/resolve` — Mark an alert as resolved.

### Authenticated Local Agent Endpoints
Requires header `X-Agent-Token: <AGENT_API_KEY>`:
- `POST /api/v1/agents/register` — Register or refresh an active Python agent (`name`, `hostname`, `python_version`, `pid`).
- `POST /api/v1/agents/metrics` — Ingest process `cpu_percent`, `memory_mb`, `thread_count`, and `event_loop_delay_ms`.
- `GET /api/v1/agents/targets` — Fetch registered `localhost` and `local_network` targets for local checking.
- `POST /api/v1/agents/local-checks` — Submit real local HTTP check results (`website_id`, `is_online`, `status_code`, `response_time_ms`, `error_message`, `checked_at`).

### Agent Read Endpoints (Dashboard)
- `GET /api/v1/agents` — List registered agents with live `connected` / `disconnected` status and latest metric snapshot.
- `GET /api/v1/agents/{agent_id}/metrics` — Return recent process metric samples for an agent.

## 2. Target Workload Simulator (`http://localhost:8001`)

- `GET /health` — Returns simulator status, version, and UTC timestamp.
- `GET /workload/normal` — Lightweight async baseline workload.
- `GET /workload/cpu?duration=0.5` — Bounded CPU spike (`0.05`–`3.0`s).
- `GET /workload/memory?size_mb=16&persist=true` — Bounded memory retention (`1`–`128` MB).
- `POST /workload/memory/clear` — Releases retained memory buffers.
- `GET /workload/async?tasks=5&delay_seconds=0.1` — Concurrent `asyncio.gather` workload.
- `GET /workload/blocking?duration=0.5` — Intentional synchronous blocking inside an `async` route (`0.05`–`2.0`s).
