"""Unified APM service: Service Map topology, Distributed Tracing, Intelligent Alerts & AI Recommendations."""

from datetime import timedelta
import json
import logging
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.agent import Agent
from app.models.agent_metric import AgentMetric
from app.models.alert import Alert
from app.models.apm import (
    AlertRule,
    ApmService,
    Incident,
    IncidentEvent,
    PerformanceRecommendation,
    ServiceDependency,
    Span,
    Trace,
)
from app.models.profiling import (
    BlockingFinding,
    ProfilingComparison,
    ProfilingComparisonResult,
    ProfilingSession,
    ProfilingSnapshot,
    StackSample,
)
from app.models.website import Website
from app.schemas.apm import (
    RecommendationResponse,
    ServiceDependencyResponse,
    ServiceMapResponse,
    ServiceNodeResponse,
    SpanResponse,
    TraceDetailResponse,
    TraceIngestRequest,
    TraceSummaryResponse,
)
from app.services.monitor_service import utc_now

logger = logging.getLogger("tachyonpulse.apm")

SENSITIVE_ATTR_KEYS = {
    "authorization",
    "cookie",
    "set-cookie",
    "x-agent-token",
    "x-api-key",
    "password",
    "secret",
    "token",
}


def sanitize_attributes(attrs: Dict[str, Any]) -> Dict[str, Any]:
    """Strip sensitive headers, tokens, or secrets from span attributes."""
    clean: Dict[str, Any] = {}
    for k, v in (attrs or {}).items():
        if str(k).strip().lower() in SENSITIVE_ATTR_KEYS:
            clean[k] = "[REDACTED]"
        else:
            clean[k] = v
    return clean


def _upsert_service(
    db: Session,
    service_key: str,
    name: str,
    service_type: str,
    agent_id: Optional[int] = None,
    duration_ms: Optional[float] = None,
    is_error: bool = False,
) -> ApmService:
    now = utc_now()
    svc = db.query(ApmService).filter(ApmService.service_key == service_key).first()
    if svc is None:
        svc = ApmService(
            service_key=service_key,
            name=name,
            service_type=service_type,
            agent_id=agent_id,
            health_status="unhealthy" if is_error else "healthy",
            request_count=1 if duration_ms is not None else 0,
            error_count=1 if is_error else 0,
            avg_response_ms=round(float(duration_ms), 2) if duration_ms is not None else 0.0,
            last_observed_at=now,
        )
        db.add(svc)
        db.flush()
    else:
        if agent_id is not None:
            svc.agent_id = agent_id
        svc.last_observed_at = now
        if duration_ms is not None:
            prev_n = svc.request_count
            new_n = prev_n + 1
            svc.avg_response_ms = round(
                ((svc.avg_response_ms * prev_n) + float(duration_ms)) / new_n, 2
            )
            svc.request_count = new_n
            if is_error:
                svc.error_count += 1
            err_rate = (svc.error_count / new_n) * 100.0
            if err_rate >= 25.0:
                svc.health_status = "unhealthy"
            elif err_rate >= 5.0 or svc.avg_response_ms >= 500.0:
                svc.health_status = "degraded"
            else:
                svc.health_status = "healthy"
    return svc


def _upsert_dependency(
    db: Session,
    source_id: int,
    target_id: int,
    protocol: str,
    duration_ms: float,
    is_error: bool,
) -> None:
    if source_id == target_id:
        return
    now = utc_now()
    edge = (
        db.query(ServiceDependency)
        .filter(
            ServiceDependency.source_service_id == source_id,
            ServiceDependency.target_service_id == target_id,
            ServiceDependency.protocol == protocol,
        )
        .first()
    )
    if edge is None:
        edge = ServiceDependency(
            source_service_id=source_id,
            target_service_id=target_id,
            protocol=protocol,
            request_count=1,
            error_count=1 if is_error else 0,
            avg_response_ms=round(float(duration_ms), 2),
            last_observed_at=now,
        )
        db.add(edge)
    else:
        prev_n = edge.request_count
        new_n = prev_n + 1
        edge.avg_response_ms = round(
            ((edge.avg_response_ms * prev_n) + float(duration_ms)) / new_n, 2
        )
        edge.request_count = new_n
        if is_error:
            edge.error_count += 1
        edge.last_observed_at = now


def sync_services_from_platform(db: Session) -> None:
    """Sync connected/disconnected Agents and monitored Websites into ApmService nodes."""
    for agent in db.query(Agent).all():
        key = f"app:{agent.name}"
        svc = db.query(ApmService).filter(ApmService.service_key == key).first()
        if svc is None:
            svc = ApmService(
                service_key=key,
                name=agent.name,
                service_type="python_app",
                agent_id=agent.id,
                health_status="healthy" if agent.status == "connected" else "disconnected",
                last_observed_at=agent.last_seen_at or utc_now(),
            )
            db.add(svc)
        else:
            svc.agent_id = agent.id
            if agent.status != "connected":
                svc.health_status = "disconnected"
            elif svc.health_status == "disconnected":
                svc.health_status = "healthy"

    for site in db.query(Website).all():
        key = f"website:{site.id}"
        svc = db.query(ApmService).filter(ApmService.service_key == key).first()
        status = (
            "healthy"
            if site.status == "online"
            else "unhealthy"
            if site.status in {"offline", "dns_failed", "error"}
            else "degraded"
        )
        if svc is None:
            db.add(
                ApmService(
                    service_key=key,
                    name=site.name,
                    service_type="website",
                    health_status=status,
                    avg_response_ms=float(site.last_response_time_ms or 0.0),
                    last_observed_at=site.last_checked_at or site.created_at or utc_now(),
                )
            )
        else:
            svc.name = site.name
            svc.health_status = status
            if site.last_response_time_ms is not None:
                svc.avg_response_ms = float(site.last_response_time_ms)
    db.flush()


def get_service_map(
    db: Session,
    include_stale: bool = False,
) -> ServiceMapResponse:
    """
    Return active/observed service nodes and directed dependency edges.
    Excludes disconnected ephemeral agents and zero-telemetry orphan nodes
    by default so the active topology reflects genuine observed services.
    """
    sync_services_from_platform(db)
    db.commit()

    all_nodes = db.query(ApmService).order_by(ApmService.name.asc()).all()
    edges = db.query(ServiceDependency).all()
    edge_service_ids = {e.source_service_id for e in edges} | {
        e.target_service_id for e in edges
    }
    connected_agent_ids = {
        a.id for a in db.query(Agent).filter(Agent.status == "connected").all()
    }

    if include_stale:
        nodes = all_nodes
    else:
        nodes = [
            n
            for n in all_nodes
            if (
                n.id in edge_service_ids
                or n.request_count > 0
                or (n.agent_id is not None and n.agent_id in connected_agent_ids)
            )
        ]

    node_map = {n.id: n for n in nodes}

    node_items = [
        ServiceNodeResponse(
            id=n.id,
            service_key=n.service_key,
            name=n.name,
            service_type=n.service_type,
            agent_id=n.agent_id,
            health_status=n.health_status,
            request_count=n.request_count,
            error_count=n.error_count,
            error_rate_pct=round(
                (n.error_count / n.request_count) * 100.0, 2
            )
            if n.request_count > 0
            else 0.0,
            avg_response_ms=n.avg_response_ms,
            last_observed_at=n.last_observed_at,
        )
        for n in nodes
    ]

    edge_items = [
        ServiceDependencyResponse(
            id=e.id,
            source_service_id=e.source_service_id,
            target_service_id=e.target_service_id,
            source_name=node_map[e.source_service_id].name
            if e.source_service_id in node_map
            else f"Service #{e.source_service_id}",
            target_name=node_map[e.target_service_id].name
            if e.target_service_id in node_map
            else f"Service #{e.target_service_id}",
            protocol=e.protocol,
            request_count=e.request_count,
            error_count=e.error_count,
            avg_response_ms=e.avg_response_ms,
            last_observed_at=e.last_observed_at,
        )
        for e in edges
        if e.source_service_id in node_map and e.target_service_id in node_map
    ]
    return ServiceMapResponse(nodes=node_items, edges=edge_items)


# ---------------------------------------------------------------------------
# Phase 2: Distributed Request Tracing
# ---------------------------------------------------------------------------


def ingest_trace(db: Session, payload: TraceIngestRequest) -> Trace:
    """Persist a distributed trace, its spans, and update observed Service Map topology."""
    now = utc_now()
    agent: Optional[Agent] = None
    if payload.agent_name:
        agent = db.query(Agent).filter(Agent.name == payload.agent_name).first()

    root_svc = _upsert_service(
        db,
        service_key=f"app:{payload.service_name}",
        name=payload.service_name,
        service_type="python_app",
        agent_id=agent.id if agent else None,
        duration_ms=payload.duration_ms,
        is_error=payload.has_error,
    )

    trace = db.query(Trace).filter(Trace.trace_id == payload.trace_id).first()
    if trace is None:
        trace = Trace(
            trace_id=payload.trace_id,
            service_id=root_svc.id,
            agent_id=agent.id if agent else None,
            root_operation=payload.root_operation,
            http_method=payload.http_method,
            http_route=payload.http_route,
            status_code=payload.status_code,
            duration_ms=payload.duration_ms,
            has_error=payload.has_error,
            error_message=payload.error_message,
            started_at=payload.started_at or now,
            ended_at=payload.ended_at or now,
        )
        db.add(trace)
        db.flush()

    span_service_by_id: Dict[str, int] = {}
    created_spans: List[Tuple[Span, Any]] = []

    for sp in payload.spans:
        existing_span = (
            db.query(Span)
            .filter(Span.trace_id == trace.trace_id, Span.span_id == sp.span_id)
            .first()
        )
        if existing_span is not None:
            continue

        svc_type = sp.service_type
        if sp.span_kind == "db":
            svc_type = "database"
        elif sp.span_kind == "client":
            svc_type = "external_http"
        elif sp.span_kind == "server" and sp.service_name != payload.service_name:
            svc_type = "api_endpoint"

        svc_key = f"{svc_type}:{sp.service_name}"
        if sp.service_name == payload.service_name and svc_type == "python_app":
            sp_svc = root_svc
        else:
            sp_svc = _upsert_service(
                db,
                service_key=svc_key,
                name=sp.service_name,
                service_type=svc_type,
                duration_ms=sp.duration_ms,
                is_error=(sp.status == "error"),
            )

        span_service_by_id[sp.span_id] = sp_svc.id
        sanitized_attrs = sanitize_attributes(sp.attributes)

        sp_started = sp.started_at or now
        sp_ended = sp.ended_at or now
        computed_offset = sp.start_offset_ms
        if computed_offset == 0.0 and sp.started_at and trace.started_at:
            delta_ms = (sp.started_at - trace.started_at).total_seconds() * 1000.0
            if delta_ms > 0:
                computed_offset = round(delta_ms, 3)

        span_row = Span(
            trace_id=trace.trace_id,
            span_id=sp.span_id,
            parent_span_id=sp.parent_span_id,
            service_id=sp_svc.id,
            service_name=sp.service_name,
            operation_name=sp.operation_name,
            span_kind=sp.span_kind,
            status=sp.status,
            error_message=sp.error_message,
            filename=sp.filename,
            line_number=sp.line_number,
            start_offset_ms=computed_offset,
            duration_ms=sp.duration_ms,
            started_at=sp_started,
            ended_at=sp_ended,
            attributes_json=json.dumps(sanitized_attrs),
        )
        db.add(span_row)
        created_spans.append((span_row, sp))

    # Build real directed dependencies from parent-child span relationships
    for span_row, sp in created_spans:
        parent_svc_id = (
            span_service_by_id.get(sp.parent_span_id)
            if sp.parent_span_id
            else root_svc.id
        )
        target_svc_id = span_row.service_id
        if parent_svc_id and target_svc_id and parent_svc_id != target_svc_id:
            protocol = (
                "SQL"
                if sp.span_kind == "db"
                else "HTTP"
                if sp.span_kind == "client"
                else "ASGI"
            )
            _upsert_dependency(
                db,
                source_id=parent_svc_id,
                target_id=target_svc_id,
                protocol=protocol,
                duration_ms=sp.duration_ms,
                is_error=(sp.status == "error"),
            )

    db.commit()
    db.refresh(trace)

    # Evaluate intelligent alert rules against trace latency / error
    evaluate_metric_against_rules(
        db=db,
        metric="response_time_ms",
        metric_value=payload.duration_ms,
        affected_app=payload.service_name,
        service_id=root_svc.id,
        agent_id=agent.id if agent else None,
        context_detail=f"{payload.root_operation} ({payload.duration_ms:.1f} ms)",
    )
    if payload.has_error:
        evaluate_metric_against_rules(
            db=db,
            metric="error_rate_pct",
            metric_value=100.0,
            affected_app=payload.service_name,
            service_id=root_svc.id,
            agent_id=agent.id if agent else None,
            context_detail=payload.error_message or f"Failed trace {payload.trace_id}",
        )

    if any(sp.span_kind in {"db", "client"} and sp.duration_ms >= 100.0 for sp in payload.spans):
        generate_recommendations_from_telemetry(db)

    return trace


def trace_to_summary(db: Session, trace: Trace) -> TraceSummaryResponse:
    span_count = (
        db.query(func.count(Span.id))
        .filter(Span.trace_id == trace.trace_id)
        .scalar()
        or 0
    )
    return TraceSummaryResponse(
        id=trace.id,
        trace_id=trace.trace_id,
        service_id=trace.service_id,
        agent_id=trace.agent_id,
        root_operation=trace.root_operation,
        http_method=trace.http_method,
        http_route=trace.http_route,
        status_code=trace.status_code,
        duration_ms=trace.duration_ms,
        has_error=trace.has_error,
        error_message=trace.error_message,
        span_count=int(span_count),
        started_at=trace.started_at,
        ended_at=trace.ended_at,
    )


def trace_to_detail(db: Session, trace: Trace) -> TraceDetailResponse:
    spans = (
        db.query(Span)
        .filter(Span.trace_id == trace.trace_id)
        .order_by(Span.start_offset_ms.asc(), Span.id.asc())
        .all()
    )
    span_items = [
        SpanResponse(
            id=s.id,
            trace_id=s.trace_id,
            span_id=s.span_id,
            parent_span_id=s.parent_span_id,
            service_id=s.service_id,
            service_name=s.service_name,
            operation_name=s.operation_name,
            span_kind=s.span_kind,
            status=s.status,
            error_message=s.error_message,
            filename=s.filename,
            line_number=s.line_number,
            start_offset_ms=s.start_offset_ms,
            duration_ms=s.duration_ms,
            started_at=s.started_at,
            ended_at=s.ended_at,
            attributes=json.loads(s.attributes_json or "{}"),
        )
        for s in spans
    ]
    summary = trace_to_summary(db, trace)
    return TraceDetailResponse(**summary.model_dump(), spans=span_items)


# ---------------------------------------------------------------------------
# Phase 3: Intelligent Alerts & Incident Management
# ---------------------------------------------------------------------------

DEFAULT_ALERT_RULES = [
    {
        "name": "High Response Time (> 1000 ms)",
        "metric": "response_time_ms",
        "operator": "gt",
        "threshold": 1000.0,
        "evaluation_seconds": 30,
        "severity": "warning",
    },
    {
        "name": "High CPU Usage (> 85%)",
        "metric": "cpu_percent",
        "operator": "gt",
        "threshold": 85.0,
        "evaluation_seconds": 30,
        "severity": "warning",
    },
    {
        "name": "High Event-Loop Delay (> 100 ms)",
        "metric": "event_loop_delay_ms",
        "operator": "gt",
        "threshold": 100.0,
        "evaluation_seconds": 30,
        "severity": "critical",
    },
    {
        "name": "Async Blocking Call (> 50 ms)",
        "metric": "blocking_calls",
        "operator": "gt",
        "threshold": 50.0,
        "evaluation_seconds": 30,
        "severity": "warning",
    },
]


def ensure_default_alert_rules(db: Session) -> None:
    if db.query(AlertRule.id).first() is not None:
        return
    for r in DEFAULT_ALERT_RULES:
        db.add(AlertRule(**r))
    db.commit()


def _matches_condition(value: float, operator: str, threshold: float) -> bool:
    if operator == "gt":
        return value > threshold
    if operator == "gte":
        return value >= threshold
    if operator == "lt":
        return value < threshold
    return value > threshold


def evaluate_metric_against_rules(
    db: Session,
    metric: str,
    metric_value: float,
    affected_app: str,
    service_id: Optional[int] = None,
    agent_id: Optional[int] = None,
    website_id: Optional[int] = None,
    context_detail: str = "",
) -> List[Incident]:
    """
    Evaluate enabled AlertRules for a metric. Groups repeated breaches into the
    same open/acknowledged/suppressed Incident to prevent notification flooding.
    """
    ensure_default_alert_rules(db)
    rules = (
        db.query(AlertRule)
        .filter(AlertRule.metric == metric, AlertRule.enabled.is_(True))
        .all()
    )
    triggered: List[Incident] = []
    now = utc_now()

    for rule in rules:
        if not _matches_condition(metric_value, rule.operator, rule.threshold):
            continue

        dedup_key = f"rule:{rule.id}:{affected_app}:{metric}"
        existing = (
            db.query(Incident)
            .filter(
                Incident.dedup_key == dedup_key,
                Incident.status.in_(["open", "acknowledged", "suppressed"]),
            )
            .first()
        )

        if existing is not None:
            existing.occurrence_count += 1
            existing.metric_value = round(float(metric_value), 2)
            existing.last_updated_at = now
            if existing.status != "suppressed":
                db.add(
                    IncidentEvent(
                        incident_id=existing.id,
                        event_type="grouped",
                        actor="alert-engine",
                        message=(
                            f"Repeated breach #{existing.occurrence_count}: "
                            f"{metric}={metric_value:.2f} (threshold {rule.threshold}). {context_detail}"
                        ),
                    )
                )
            triggered.append(existing)
            continue

        inc = Incident(
            rule_id=rule.id,
            service_id=service_id,
            agent_id=agent_id,
            website_id=website_id,
            title=f"{rule.name} on {affected_app}",
            description=(
                f"Metric '{metric}' measured {metric_value:.2f} "
                f"(threshold {rule.operator} {rule.threshold}). {context_detail}"
            ).strip(),
            severity=rule.severity,
            affected_app=affected_app,
            triggered_metric=metric,
            metric_value=round(float(metric_value), 2),
            status="open",
            occurrence_count=1,
            dedup_key=dedup_key,
            first_detected_at=now,
            last_updated_at=now,
        )
        db.add(inc)
        db.flush()

        db.add(
            IncidentEvent(
                incident_id=inc.id,
                event_type="triggered",
                actor="alert-engine",
                message=inc.description,
            )
        )

        if rule.notify_in_app:
            db.add(
                Alert(
                    agent_id=agent_id,
                    website_id=website_id,
                    severity=rule.severity,
                    title=inc.title,
                    message=inc.description,
                )
            )

        if rule.notify_email and rule.email_to:
            db.add(
                IncidentEvent(
                    incident_id=inc.id,
                    event_type="notified",
                    actor="notifier",
                    message=f"Email notification queued for {rule.email_to}.",
                )
            )
        if rule.notify_webhook and rule.webhook_url:
            db.add(
                IncidentEvent(
                    incident_id=inc.id,
                    event_type="notified",
                    actor="notifier",
                    message=f"Webhook dispatch configured for {rule.webhook_url}.",
                )
            )

        triggered.append(inc)

    db.commit()
    return triggered


# ---------------------------------------------------------------------------
# Phase 4: AI-Powered Performance Recommendations
# ---------------------------------------------------------------------------


def _upsert_recommendation(
    db: Session,
    dedup_key: str,
    category: str,
    severity: str,
    title: str,
    summary: str,
    evidence: Dict[str, Any],
    investigation_steps: List[str],
    confidence: str,
    finding_type: str,
    affected_function: Optional[str] = None,
    filename: Optional[str] = None,
    line_number: int = 0,
    trace_id: Optional[str] = None,
    service_id: Optional[int] = None,
) -> PerformanceRecommendation:
    now = utc_now()
    safe_dedup = dedup_key[:240]
    safe_title = title[:240]
    safe_func = affected_function[:200] if affected_function else None
    safe_line = int(line_number or 0)
    rec = (
        db.query(PerformanceRecommendation)
        .filter(PerformanceRecommendation.dedup_key == safe_dedup)
        .first()
    )
    if rec is None:
        rec = PerformanceRecommendation(
            category=category,
            severity=severity,
            title=safe_title,
            summary=summary,
            affected_function=safe_func,
            filename=filename,
            line_number=safe_line,
            trace_id=trace_id,
            service_id=service_id,
            evidence_json=json.dumps(evidence),
            investigation_steps_json=json.dumps(investigation_steps),
            confidence=confidence,
            finding_type=finding_type,
            status="active",
            dedup_key=safe_dedup,
            created_at=now,
            updated_at=now,
        )
        db.add(rec)
        db.flush()
    else:
        rec.severity = severity
        rec.title = safe_title
        rec.summary = summary
        rec.evidence_json = json.dumps(evidence)
        rec.investigation_steps_json = json.dumps(investigation_steps)
        rec.updated_at = now
        db.flush()
    return rec


def _is_profiler_internal_finding(function_name: Optional[str], filename: Optional[str]) -> bool:
    fn = (function_name or "").strip()
    if fn in {
        "_patched_run_forever",
        "_patched_close",
        "_orig_run_forever",
        "_collect_async_threadsafe",
        "_on_loop",
        "_sample_loop",
        "_flush_loop",
        "_path_stat",
    }:
        return True
    lower = (filename or "").replace("\\", "/").lower()
    return (
        lower.startswith("<frozen")
        or lower.endswith("/agent/sitecustomize.py")
        or lower.endswith("/agent/apm_tracer.py")
        or "/agent/profiler/" in lower
    )


def generate_recommendations_from_telemetry(db: Session) -> List[PerformanceRecommendation]:
    """
    Analyze actual collected telemetry (BlockingFindings, StackSamples, Spans,
    Differential Comparisons, and AgentMetrics) and generate evidence-backed
    recommendations without fabricating root causes.
    """
    # Remove any legacy recommendations that mistakenly blamed profiler internals
    existing_blocking = (
        db.query(PerformanceRecommendation)
        .filter(PerformanceRecommendation.category == "blocking_call")
        .all()
    )
    for rec in existing_blocking:
        if _is_profiler_internal_finding(rec.affected_function, rec.filename):
            db.delete(rec)
    db.flush()

    # 1. Blocking calls inside async routes (Confirmed finding)
    findings = (
        db.query(BlockingFinding)
        .order_by(BlockingFinding.detected_at.desc())
        .limit(20)
        .all()
    )
    for f in findings:
        if _is_profiler_internal_finding(f.function_name, f.filename):
            continue
        agent_obj = db.query(Agent).filter(Agent.id == f.agent_id).first() if f.agent_id else None
        app_name = agent_obj.name if agent_obj else f"pid:{f.process_id}"
        dedup = f"blocking:{f.function_name}:{f.filename}:{f.line_number}"
        _upsert_recommendation(
            db,
            dedup_key=dedup,
            category="blocking_call",
            severity="critical" if f.observed_delay_ms >= 100 else "warning",
            title=f"Blocking {f.blocking_call} detected in async function {f.function_name}",
            summary=(
                f"Observed synchronous '{f.blocking_call}' stalling the asyncio event loop "
                f"for ~{f.observed_delay_ms:.1f} ms at {f.filename}:{f.line_number}."
            ),
            evidence={
                "affected_app": app_name,
                "session_id": f.session_id,
                "blocking_call": f.blocking_call,
                "observed_delay_ms": f.observed_delay_ms,
                "process_id": f.process_id,
                "classification_reason": "Confirmed via event-loop watchdog stack capture showing synchronous blocking call in target application code.",
            },
            investigation_steps=[
                f"Inspect {f.filename}:{f.line_number} inside '{f.function_name}'.",
                "Replace synchronous blocking calls with async equivalents (e.g., asyncio.sleep / httpx.AsyncClient) or offload CPU/blocking work with asyncio.to_thread().",
                "Re-run profiling and compare before/after event-loop delay.",
            ],
            confidence="high",
            finding_type="confirmed",
            affected_function=f.function_name,
            filename=f.filename,
            line_number=f.line_number,
        )

    # 2. CPU Hotspots from latest populated ProfilingSession
    latest_session = (
        db.query(ProfilingSession)
        .filter(ProfilingSession.total_samples >= 10)
        .order_by(ProfilingSession.start_time.desc())
        .first()
    )
    if latest_session:
        rows = (
            db.query(
                StackSample.function_name,
                StackSample.filename,
                StackSample.line_number,
                func.count(StackSample.id).label("cnt"),
            )
            .filter(
                StackSample.session_id == latest_session.id,
                StackSample.stack_type == "os_thread",
            )
            .group_by(
                StackSample.function_name,
                StackSample.filename,
                StackSample.line_number,
            )
            .order_by(func.count(StackSample.id).desc())
            .limit(5)
            .all()
        )
        total_os = sum(int(r.cnt) for r in rows) or 1
        for r in rows:
            share = (int(r.cnt) / total_os) * 100.0
            if share >= 35.0 and r.function_name not in {"wait", "_poll", "select"}:
                sess_agent = db.query(Agent).filter(Agent.id == latest_session.agent_id).first() if latest_session.agent_id else None
                dedup = f"cpu_hotspot:{r.function_name}:{r.filename}:{r.line_number}"
                _upsert_recommendation(
                    db,
                    dedup_key=dedup,
                    category="cpu_hotspot",
                    severity="warning" if share < 70 else "critical",
                    title=f"High CPU sample share ({share:.1f}%) in {r.function_name}",
                    summary=(
                        f"'{r.function_name}' accounted for {r.cnt} of {total_os} OS thread samples "
                        f"({share:.1f}%) in profiling session #{latest_session.id}."
                    ),
                    evidence={
                        "affected_app": sess_agent.name if sess_agent else f"pid:{latest_session.process_id}",
                        "session_id": latest_session.id,
                        "sample_count": int(r.cnt),
                        "cpu_share_pct": round(share, 2),
                        "classification_reason": f"Observed in {r.cnt}/{total_os} OS thread stack samples during profiling session #{latest_session.id}.",
                    },
                    investigation_steps=[
                        f"Review inner loops or repeated computation in {r.filename}:{r.line_number}.",
                        "Evaluate memoization, batching, or algorithmic optimization.",
                        "Verify impact with Differential Analysis after making changes.",
                    ],
                    confidence="medium",
                    finding_type="observed",
                    affected_function=r.function_name,
                    filename=r.filename,
                    line_number=r.line_number,
                )

    # 3. Slow DB / External HTTP Spans from Traces
    slow_spans = (
        db.query(Span)
        .filter(Span.span_kind.in_(["db", "client"]), Span.duration_ms >= 100.0)
        .order_by(Span.started_at.desc())
        .limit(10)
        .all()
    )
    for sp in slow_spans:
        dedup = f"slow_span:{sp.span_kind}:{sp.service_name}:{sp.operation_name}"
        _upsert_recommendation(
            db,
            dedup_key=dedup,
            category="slow_db_span" if sp.span_kind == "db" else "slow_external_http",
            severity="warning" if sp.duration_ms < 500 else "critical",
            title=f"Slow {sp.span_kind.upper()} span: {sp.operation_name} ({sp.duration_ms:.1f} ms)",
            summary=(
                f"Span '{sp.operation_name}' on '{sp.service_name}' took {sp.duration_ms:.1f} ms "
                f"in trace {sp.trace_id}."
            ),
            evidence={
                "affected_app": sp.service_name,
                "trace_id": sp.trace_id,
                "span_id": sp.span_id,
                "duration_ms": sp.duration_ms,
                "span_kind": sp.span_kind,
                "classification_reason": f"Observed {sp.span_kind.upper()} span latency of {sp.duration_ms:.1f} ms (>= 100 ms threshold) in trace {sp.trace_id}.",
            },
            investigation_steps=[
                "Inspect query execution plan, missing indexes, or N+1 repeated queries."
                if sp.span_kind == "db"
                else "Inspect downstream API latency, connection pooling, and timeout settings.",
                f"Open Distributed Trace {sp.trace_id} to view parent/child span timing.",
            ],
            confidence="high",
            finding_type="observed",
            affected_function=sp.operation_name,
            filename=sp.filename,
            line_number=sp.line_number,
            trace_id=sp.trace_id,
            service_id=sp.service_id,
        )

    # 4. Differential Analysis Regressions
    latest_comp = (
        db.query(ProfilingComparison)
        .order_by(ProfilingComparison.created_at.desc())
        .first()
    )
    if latest_comp:
        regressed_rows = (
            db.query(ProfilingComparisonResult)
            .filter(
                ProfilingComparisonResult.comparison_id == latest_comp.id,
                ProfilingComparisonResult.classification == "REGRESSED",
            )
            .order_by(ProfilingComparisonResult.absolute_difference.desc())
            .limit(5)
            .all()
        )
        for rr in regressed_rows:
            dedup = f"regression:{latest_comp.id}:{rr.function_name}:{rr.filename}"
            base_snap = (
                db.query(ProfilingSnapshot)
                .filter(ProfilingSnapshot.id == latest_comp.baseline_snapshot_id)
                .first()
            )
            _upsert_recommendation(
                db,
                dedup_key=dedup,
                category="cpu_regression",
                severity="critical" if rr.absolute_difference >= 20.0 else "warning",
                title=f"CPU regression (+{rr.absolute_difference:.1f}%) in {rr.function_name}",
                summary=(
                    f"Normalized CPU share increased from {rr.baseline_share_pct:.2f}% to "
                    f"{rr.comparison_share_pct:.2f}% in comparison #{latest_comp.id}."
                ),
                evidence={
                    "affected_app": base_snap.application_name if base_snap else f"Comparison #{latest_comp.id}",
                    "comparison_id": latest_comp.id,
                    "baseline_share_pct": rr.baseline_share_pct,
                    "comparison_share_pct": rr.comparison_share_pct,
                    "absolute_difference": rr.absolute_difference,
                    "percentage_change": rr.percentage_change,
                    "classification_reason": f"Confirmed CPU regression in differential comparison #{latest_comp.id} (+{rr.absolute_difference:.2f}% share).",
                },
                investigation_steps=[
                    f"Review code changes affecting {rr.function_name} ({rr.filename}:{rr.line_number}).",
                    "Inspect Stack Trace Explorer on Differential Analysis for caller context.",
                ],
                confidence="high",
                finding_type="confirmed",
                affected_function=rr.function_name,
                filename=rr.filename,
                line_number=rr.line_number,
            )

    # 5. Async Event-Loop Delay & High Memory Usage from AgentMetrics
    recent_lag = (
        db.query(AgentMetric)
        .filter(
            AgentMetric.event_loop_delay_ms.is_not(None),
            AgentMetric.event_loop_delay_ms >= 50.0,
        )
        .order_by(AgentMetric.recorded_at.desc())
        .limit(5)
        .all()
    )
    for m in recent_lag:
        agent_obj = db.query(Agent).filter(Agent.id == m.agent_id).first()
        app_name = agent_obj.name if agent_obj else f"agent-{m.agent_id}"
        dedup = f"event_loop_delay:{app_name}"
        delay_val = float(m.event_loop_delay_ms or 0.0)
        _upsert_recommendation(
            db,
            dedup_key=dedup,
            category="event_loop_delay",
            severity="critical" if delay_val >= 150.0 else "warning",
            title=f"High asyncio event-loop delay ({delay_val:.1f} ms) on {app_name}",
            summary=(
                f"Agent '{app_name}' measured event-loop scheduling lag of {delay_val:.1f} ms, "
                "indicating coroutine starvation or synchronous work on the loop thread."
            ),
            evidence={
                "affected_app": app_name,
                "agent_id": m.agent_id,
                "event_loop_delay_ms": round(delay_val, 2),
                "classification_reason": f"Observed event-loop lag {delay_val:.1f} ms (>= 50 ms threshold); inspect Flame Graphs or Blocking Findings for the exact caller.",
            },
            investigation_steps=[
                "Enable async_aware profiling to pinpoint which synchronous function is stalling the event loop.",
                "Check for CPU-bound loops or blocking I/O inside async def handlers.",
            ],
            confidence="medium",
            finding_type="observed",
            affected_function="asyncio_event_loop",
        )

    recent_mem = (
        db.query(AgentMetric)
        .filter(AgentMetric.memory_mb >= 512.0)
        .order_by(AgentMetric.recorded_at.desc())
        .limit(5)
        .all()
    )
    for m in recent_mem:
        agent_obj = db.query(Agent).filter(Agent.id == m.agent_id).first()
        app_name = agent_obj.name if agent_obj else f"agent-{m.agent_id}"
        dedup = f"high_memory:{app_name}"
        mem_val = float(m.memory_mb)
        _upsert_recommendation(
            db,
            dedup_key=dedup,
            category="high_memory_usage",
            severity="critical" if mem_val >= 1024.0 else "warning",
            title=f"Elevated RSS memory ({mem_val:.1f} MB) on {app_name}",
            summary=(
                f"Process memory on '{app_name}' reached {mem_val:.1f} MB RSS (>= 512 MB threshold)."
            ),
            evidence={
                "affected_app": app_name,
                "agent_id": m.agent_id,
                "memory_mb": round(mem_val, 2),
                "classification_reason": f"Suspected memory retention based on observed RSS {mem_val:.1f} MB (>= 512 MB).",
            },
            investigation_steps=[
                "Inspect Python Profiler memory trend and check for unbounded in-memory caches or retained objects.",
                "Verify request-scoped buffers are released after response completion.",
            ],
            confidence="medium",
            finding_type="suspected",
            affected_function=app_name,
        )

    db.commit()
    return (
        db.query(PerformanceRecommendation)
        .order_by(PerformanceRecommendation.updated_at.desc())
        .limit(50)
        .all()
    )


def recommendation_to_response(rec: PerformanceRecommendation) -> RecommendationResponse:
    return RecommendationResponse(
        id=rec.id,
        category=rec.category,
        severity=rec.severity,
        title=rec.title,
        summary=rec.summary,
        affected_function=rec.affected_function,
        filename=rec.filename,
        line_number=rec.line_number,
        trace_id=rec.trace_id,
        service_id=rec.service_id,
        evidence=json.loads(rec.evidence_json or "{}"),
        investigation_steps=json.loads(rec.investigation_steps_json or "[]"),
        confidence=rec.confidence,
        finding_type=rec.finding_type,
        status=rec.status,
        created_at=rec.created_at,
        updated_at=rec.updated_at,
    )


def clear_demo_telemetry(db: Session) -> Dict[str, int]:
    """
    Remove explicitly-tagged demo telemetry (`trace-demo-*` and demo-only
    services/recommendations) without touching genuine monitoring history.
    """
    demo_traces = db.query(Trace).filter(Trace.trace_id.like("trace-demo-%")).all()
    demo_trace_ids = [t.trace_id for t in demo_traces]

    deleted_recs = 0
    if demo_trace_ids:
        deleted_recs = (
            db.query(PerformanceRecommendation)
            .filter(PerformanceRecommendation.trace_id.in_(demo_trace_ids))
            .delete(synchronize_session=False)
        )

    deleted_traces = len(demo_traces)
    for t in demo_traces:
        db.delete(t)
    db.flush()

    # Clean up demo-only ApmService nodes that have no remaining spans
    demo_svc_keys = {
        "app:orders-api",
        "database:postgres-orders",
        "external_http:payments-gateway",
    }
    deleted_services = 0
    for svc in db.query(ApmService).filter(ApmService.service_key.in_(demo_svc_keys)).all():
        has_real_spans = db.query(Span.id).filter(Span.service_id == svc.id).first() is not None
        if not has_real_spans:
            db.query(ServiceDependency).filter(
                (ServiceDependency.source_service_id == svc.id)
                | (ServiceDependency.target_service_id == svc.id)
            ).delete(synchronize_session=False)
            db.delete(svc)
            deleted_services += 1

    db.commit()
    return {
        "deleted_traces": deleted_traces,
        "deleted_services": deleted_services,
        "deleted_recommendations": int(deleted_recs),
    }


def get_platform_diagnostics(db: Session) -> Dict[str, Any]:
    """Return non-sensitive runtime diagnostics for the Settings page."""
    from app.core.config import get_settings
    from app.db.session import check_database_connection
    from app.services.monitor_service import refresh_agent_connection_states

    settings = get_settings()
    refresh_agent_connection_states(db)
    return {
        "app_name": settings.APP_NAME,
        "app_version": settings.APP_VERSION,
        "environment": settings.APP_ENV,
        "database_connected": check_database_connection(),
        "background_monitor_enabled": settings.ENABLE_BACKGROUND_MONITOR,
        "monitor_interval_seconds": getattr(settings, "MONITOR_INTERVAL_SECONDS", 60),
        "agent_offline_threshold_seconds": settings.AGENT_OFFLINE_THRESHOLD_SECONDS,
        "total_websites": db.query(Website).count(),
        "total_agents": db.query(Agent).count(),
        "connected_agents": db.query(Agent).filter(Agent.status == "connected").count(),
        "total_traces": db.query(Trace).count(),
        "demo_traces": db.query(Trace).filter(Trace.trace_id.like("trace-demo-%")).count(),
        "active_alerts": db.query(Alert).filter(Alert.is_resolved.is_(False)).count(),
        "open_incidents": db.query(Incident)
        .filter(Incident.status.in_(["open", "acknowledged"]))
        .count(),
    }
