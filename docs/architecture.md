# TachyonPulse Architecture (Week 1 Foundation)

## Overview

TachyonPulse is structured as a modular monorepo with three independent applications and a shared PostgreSQL database:

1. **Frontend (`frontend/`)** — React + Vite + Tailwind CSS dashboard running on `http://localhost:5173`.
2. **Backend (`backend/`)** — FastAPI REST API running on `http://localhost:8000` with SQLAlchemy 2.x ORM models.
3. **Database (PostgreSQL)** — Stores `projects`, `websites`, and `agents` (schema initialized gracefully when `DATABASE_URL` is configured).
4. **Workload Simulator (`simulator/`)** — Independent FastAPI service running on `http://localhost:8001` that generates controlled CPU, memory, asyncio, and blocking workloads for future profiler testing.

## Component Communication

```
+-----------------------+        HTTP (Axios)         +------------------------+
|   React Frontend      | --------------------------> |   FastAPI Backend      |
|   localhost:5173      |   GET /api/v1/health        |   localhost:8000       |
+-----------------------+                             +------------------------+
                                                                 |
                                                                 | SQLAlchemy 2.x
                                                                 v
+-----------------------+                             +------------------------+
|  Workload Simulator   |   (Independent test target) |   PostgreSQL           |
|  localhost:8001       |   Future Week 2+ profiling  |   localhost:5432       |
+-----------------------+                             +------------------------+
```

### Key Architectural Decisions in Week 1

- **Decoupled Health Check:** `GET /api/v1/health` does not require an active PostgreSQL connection, ensuring the API and frontend connection indicator work immediately during local setup.
- **Graceful Database Configuration:** `backend/app/db/session.py` reads `DATABASE_URL` from `.env` via `pydantic-settings`. If PostgreSQL is unavailable or unconfigured, startup logs a warning instead of crashing, while database-dependent routes cleanly return HTTP `503`.
- **Independent Simulator:** The workload simulator runs on port `8001` with its own FastAPI app so CPU or event-loop blocking tests never interfere with the main TachyonPulse backend.
- **Week 2 Readiness:** The frontend service layer (`frontend/src/services/api.js`) and backend models (`Project`, `Website`, `Agent`) are in place so Week 2 can wire up persistent website registration and scheduled HTTP health checks without structural rewrites.

## Localhost & Local Network Monitoring Architecture

TachyonPulse supports three monitoring target types:

1. **Public Website** (`public`) — e.g., `https://example.com`
2. **Localhost** (`localhost`) — e.g., `http://localhost:3000`, `http://localhost:5173`, `http://127.0.0.1:5000`
3. **Local Network** (`local_network`) — e.g., `http://192.168.1.50:8000`

### Core Architectural Rule

A cloud-hosted TachyonPulse backend **must never** assume `localhost` or a private LAN IP refers to the user's computer. Checking `localhost` from a cloud backend would probe the cloud server itself and create Server-Side Request Forgery (SSRF) risks.

```
[Public Websites]  <--- HTTP checks --- [TachyonPulse Cloud Backend] ---> [PostgreSQL]
                                                    ^
                                                    | Authenticated HTTPS push
                                                    | (availability, status, latency, errors, timestamp)
[Localhost / LAN]  <--- HTTP checks --- [Local Monitoring Agent (User Machine)]
```

### Planned Local Monitoring Agent Behavior (Week 2+)

- **Execution:** Runs locally on the user's workstation or private network; never exposes the local machine to the public internet.
- **Data Collected:** Application availability, HTTP status code, response time (ms), connection/timeout errors, check timestamps, and configurable check intervals (`interval_seconds`).
- **Offline vs. Failure Distinction:** The dashboard tracks whether the Local Monitoring Agent is `Connected` or `Disconnected`, distinguishing an unreachable target (`Down` / `5xx`) from an offline local agent (`Local Agent Offline`).
- **Security Controls:**
  - Strict target-type URL validation (public targets reject loopback/RFC1918 private IPs to prevent SSRF; localhost targets require `localhost`/`127.0.0.1`; local network targets require private RFC1918 ranges or `.local`).
  - Token-based agent authentication when pushing telemetry to the backend.
  - Monitoring results stored in PostgreSQL alongside public website check history.

