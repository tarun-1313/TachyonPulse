# TachyonPulse Advanced APM Architecture

This document describes the four integrated Advanced APM capabilities added to **TachyonPulse**:

## 1. Application Service Map
- **Data Model**: `ApmService` and `ServiceDependency` in [apm.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/models/apm.py).
- **Behavior**: Services (`python_app`, `api_endpoint`, `database`, `external_http`) and directed dependency edges are created and updated exclusively from observed distributed trace spans. Health status (`healthy`, `degraded`, `unhealthy`) is computed from error rate and average latency.
- **API**: `GET /api/v1/apm/service-map`.
- **UI**: [ServiceMapPage.jsx](file:///D:/TachyonPulse/TachyonPulse/frontend/src/pages/ServiceMapPage.jsx) uses interactive SVG + `d3.zoom()` with animated edge telemetry, health filtering, and a live Service Inspector.

## 2. Distributed Request Tracing
- **Data Model**: `Trace` and `Span` in [apm.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/models/apm.py).
- **Agent Instrumentation**: [apm_tracer.py](file:///D:/TachyonPulse/TachyonPulse/agent/apm_tracer.py) provides `TachyonASGIMiddleware`, `trace_span()`, and `@traced()` using `contextvars` for async coroutine context propagation, and strips sensitive headers (`authorization`, `cookie`, `x-api-key`, `x-agent-token`, etc.) before shipping traces.
- **API**: `POST /api/v1/apm/traces`, `GET /api/v1/apm/traces`, `GET /api/v1/apm/traces/{trace_id}`.
- **UI**: [TracingPage.jsx](file:///D:/TachyonPulse/TachyonPulse/frontend/src/pages/TracingPage.jsx) renders a hierarchical span waterfall timeline and Span Inspector.

## 3. Intelligent Alerts & Incident Management
- **Data Model**: `AlertRule`, `Incident`, and `IncidentEvent` in [apm.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/models/apm.py).
- **Evaluation & Grouping**: `evaluate_metric_against_rules()` in [apm_service.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/services/apm_service.py) evaluates agent CPU, memory, and event-loop lag metrics (plus trace latency/errors), grouping repeated breaches into a single open/acknowledged/suppressed `Incident` via `dedup_key`.
- **API**: `/api/v1/apm/alert-rules` (CRUD + `/evaluate`) and `/api/v1/apm/incidents` (list, status transitions, investigation notes).
- **UI**: [IncidentsPage.jsx](file:///D:/TachyonPulse/TachyonPulse/frontend/src/pages/IncidentsPage.jsx).

## 4. AI-Powered Performance Recommendations
- **Data Model**: `PerformanceRecommendation` in [apm.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/models/apm.py).
- **Analysis Engine**: `generate_recommendations_from_telemetry()` in [apm_service.py](file:///D:/TachyonPulse/TachyonPulse/backend/app/services/apm_service.py) inspects real blocking event-loop findings, slow DB/HTTP trace spans, profiling CPU hotspots, and differential regressions, producing evidence-backed recommendations with investigation steps.
- **API**: `GET /api/v1/apm/recommendations`, `POST /api/v1/apm/recommendations/analyze`, `POST /api/v1/apm/recommendations/{id}/status`.
- **UI**: [RecommendationsPage.jsx](file:///D:/TachyonPulse/TachyonPulse/frontend/src/pages/RecommendationsPage.jsx).
