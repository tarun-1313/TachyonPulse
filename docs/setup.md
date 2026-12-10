# TachyonPulse — Windows Setup & Execution Guide

This guide covers setting up and running TachyonPulse on Windows (PowerShell / VS Code).

## 1. Prerequisites

- **Python 3.11+** (verified on Python 3.14)
- **Node.js 18+ & npm** (verified on Node v24 / npm 11)
- **PostgreSQL 14+** (optional for Week 1 health check; required when persisting models)
- **Git**

## 2. Environment Configuration

Copy `.env.example` to `.env` in the repository root:

```powershell
Copy-Item .env.example .env
```

Update `DATABASE_URL` in `.env` with your local PostgreSQL credentials if PostgreSQL is installed:

```env
DATABASE_URL=postgresql+psycopg://postgres:your_password@localhost:5432/tachyonpulse
VITE_API_BASE_URL=http://localhost:8000
APP_ENV=development
SECRET_KEY=replace_with_a_secure_random_value
```

## 3. Python Virtual Environment (Backend & Simulator)

From the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
pip install -r simulator\requirements.txt
```

## 4. Running the Applications (3 Terminals)

### Terminal 1 — Backend API (Port 8000)

From the repository root:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --app-dir backend --port 8000
```

- Root status: `http://localhost:8000/`
- Health endpoint: `http://localhost:8000/api/v1/health`
- Swagger UI: `http://localhost:8000/docs`

### Terminal 2 — Frontend Dashboard (Port 5173)

```powershell
cd frontend
npm install
npm run dev
```

- Dashboard UI: `http://localhost:5173`

### Terminal 3 — Workload Simulator (Port 8001)

From the repository root:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn app:app --reload --app-dir simulator --port 8001
```

- Simulator Health: `http://localhost:8001/health`
- Simulator Swagger UI: `http://localhost:8001/docs`

## 5. Workload Simulator Endpoints

The simulator is a **testing tool** for generating controlled workloads when developing the TachyonPulse profiler:

| Endpoint | Method | Parameters | Purpose |
| --- | --- | --- | --- |
| `/health` | `GET` | — | Confirm simulator is running. |
| `/workload/normal` | `GET` | — | Fast, lightweight baseline computation. |
| `/workload/cpu` | `GET` | `duration` (`0.05`–`3.0`s, default `0.5`) | Bounded CPU-intensive math loop. |
| `/workload/memory` | `GET` | `size_mb` (`1`–`128`, default `16`), `persist` (`bool`, default `false`) | Bounded memory allocation (capped at 128 MB retained). |
| `/workload/memory/release` | `POST` | — | Release any retained memory allocations. |
| `/workload/async` | `GET` | `tasks` (`1`–`20`, default `5`), `delay_seconds` (`0.01`–`1.0`, default `0.1`) | Concurrent `asyncio.gather` task execution. |
| `/workload/blocking` | `GET` | `duration` (`0.05`–`2.0`s, default `0.5`) | Intentional `time.sleep()` inside an `async` route to demonstrate event-loop blocking. |

## 6. Running Tests

From the repository root:

```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests
.\.venv\Scripts\python.exe -m pytest simulator\tests
```
