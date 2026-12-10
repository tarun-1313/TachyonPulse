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
