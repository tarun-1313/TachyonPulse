# Flamegraph Implementation

## Backend Folded Stack Pipeline
- [flamegraph_service.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/services/flamegraph_service.py) converts normalized `StackSample` records into folded stack lines (`frame1;frame2;frame3 <count>`), preserving call hierarchy and distinguishing OS threads (`[thread] ...`) from coroutine await chains (`[async] ...`).
- Stopping a profiling session writes `backend/profiles/session_<id>.folded` and persists metadata in PostgreSQL (`profiling_sessions`, `stack_samples`, `flamegraph_profiles`).
- API endpoints in [profiling.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/api/routes/profiling.py):
  - `POST /api/v1/profiling/sessions/start`
  - `POST /api/v1/profiling/sessions/{id}/stop`
  - `GET /api/v1/profiling/sessions` / `/{id}` / `/{id}/folded` / `/{id}/download`
  - `POST /api/v1/profiling/import` (static folded profile parser/validator)

## React `d3-flame-graph` UI
- [FlameGraphViewer.jsx](file:///D:/TachyonPulse/TachyonPulse/frontend/src/components/dashboard/FlameGraphViewer.jsx) integrates `d3` and `d3-flame-graph` with click-to-zoom, hover details (function name, sample count, percentage), function search, and Reset Zoom.
- [FlameGraphsPage.jsx](file:///D:/TachyonPulse/TachyonPulse/frontend/src/pages/FlameGraphsPage.jsx) provides session/agent/mode selectors, Start/Stop/Refresh/Export controls, profile metadata, color distinction (`#087E8B` for async chains, `#4C9FAD` for OS threads), and static folded-stack import (plus a clearly labeled `DEMO` example).
