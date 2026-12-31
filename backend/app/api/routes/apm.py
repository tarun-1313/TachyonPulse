"""FastAPI routes for Service Map, Distributed Tracing, Intelligent Alerts/Incidents, and Recommendations."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.routes.agents import verify_agent_token
from app.db.session import get_db
from app.models.apm import (
    AlertRule,
    Incident,
    IncidentEvent,
    PerformanceRecommendation,
    Trace,
)
from app.schemas.apm import (
    AlertRuleCreate,
    AlertRuleResponse,
    AlertRuleUpdate,
    IncidentNoteRequest,
    IncidentResponse,
    IncidentStatusRequest,
    RecommendationResponse,
    RecommendationStatusRequest,
    ServiceMapResponse,
    TraceDetailResponse,
    TraceIngestRequest,
    TraceSummaryResponse,
)
from app.services.apm_service import (
    clear_demo_telemetry,
    ensure_default_alert_rules,
    evaluate_metric_against_rules,
    generate_recommendations_from_telemetry,
    get_platform_diagnostics,
    get_service_map,
    ingest_trace,
    recommendation_to_response,
    trace_to_detail,
    trace_to_summary,
)
from app.services.monitor_service import utc_now

router = APIRouter(prefix="/apm", tags=["APM"])


# ---------------------------------------------------------------------------
# Phase 1: Application Service Map
# ---------------------------------------------------------------------------


@router.get("/service-map", response_model=ServiceMapResponse)
def read_service_map(
    include_stale: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> ServiceMapResponse:
    """Return observed services and dependency edges from real telemetry."""
    return get_service_map(db, include_stale=include_stale)


# ---------------------------------------------------------------------------
# Phase 2: Distributed Request Tracing
# ---------------------------------------------------------------------------


@router.post(
    "/traces",
    response_model=TraceSummaryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_trace(
    payload: TraceIngestRequest,
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> TraceSummaryResponse:
    """Ingest a distributed request trace and its spans from an authenticated agent."""
    trace = ingest_trace(db, payload)
    return trace_to_summary(db, trace)


@router.get("/traces", response_model=List[TraceSummaryResponse])
def list_traces(
    service_id: Optional[int] = Query(default=None),
    has_error: Optional[bool] = Query(default=None),
    errors_only: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    sort_order: str = Query(default="desc"),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> List[TraceSummaryResponse]:
    """List recent distributed traces with optional filters and sorting."""
    q = db.query(Trace)
    if service_id is not None:
        q = q.filter(Trace.service_id == service_id)
    if errors_only is True or has_error is True:
        q = q.filter(Trace.has_error.is_(True))
    elif has_error is False:
        q = q.filter(Trace.has_error.is_(False))
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        q = q.filter(
            Trace.root_operation.ilike(pattern)
            | Trace.trace_id.ilike(pattern)
            | Trace.http_route.ilike(pattern)
        )
    sort_col = Trace.duration_ms if sort_by == "duration_ms" else Trace.started_at
    order_expr = sort_col.asc() if sort_order == "asc" else sort_col.desc()
    rows = q.order_by(order_expr).limit(limit).all()
    return [trace_to_summary(db, t) for t in rows]


@router.get("/traces/{trace_id}", response_model=TraceDetailResponse)
def get_trace_detail(
    trace_id: str,
    db: Session = Depends(get_db),
) -> TraceDetailResponse:
    """Return full span waterfall for a specific trace_id."""
    trace = db.query(Trace).filter(Trace.trace_id == trace_id).first()
    if trace is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trace not found.",
        )
    return trace_to_detail(db, trace)


# ---------------------------------------------------------------------------
# Phase 3: Intelligent Alerts & Incident Management
# ---------------------------------------------------------------------------


@router.get("/alert-rules", response_model=List[AlertRuleResponse])
def list_alert_rules(db: Session = Depends(get_db)) -> List[AlertRule]:
    ensure_default_alert_rules(db)
    return db.query(AlertRule).order_by(AlertRule.id.asc()).all()


@router.post(
    "/alert-rules",
    response_model=AlertRuleResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_alert_rule(
    payload: AlertRuleCreate,
    db: Session = Depends(get_db),
) -> AlertRule:
    rule = AlertRule(**payload.model_dump())
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule


@router.patch("/alert-rules/{rule_id}", response_model=AlertRuleResponse)
def update_alert_rule(
    rule_id: int,
    payload: AlertRuleUpdate,
    db: Session = Depends(get_db),
) -> AlertRule:
    rule = db.query(AlertRule).filter(AlertRule.id == rule_id).first()
    if rule is None:
        raise HTTPException(status_code=404, detail="Alert rule not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(rule, k, v)
    db.commit()
    db.refresh(rule)
    return rule


@router.delete("/alert-rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert_rule(rule_id: int, db: Session = Depends(get_db)) -> None:
    rule = db.query(AlertRule).filter(AlertRule.id == rule_id).first()
    if rule is None:
        raise HTTPException(status_code=404, detail="Alert rule not found.")
    db.delete(rule)
    db.commit()


@router.post("/alert-rules/evaluate", response_model=List[IncidentResponse])
def evaluate_metric_rules(
    metric: str = Query(...),
    value: float = Query(...),
    affected_app: str = Query(default="TachyonPulse Target"),
    db: Session = Depends(get_db),
) -> List[Incident]:
    """Evaluate a metric observation against enabled alert rules."""
    return evaluate_metric_against_rules(
        db=db,
        metric=metric,
        metric_value=value,
        affected_app=affected_app,
    )


@router.get("/incidents", response_model=List[IncidentResponse])
def list_incidents(
    status_filter: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> List[Incident]:
    q = db.query(Incident)
    if status_filter and status_filter != "all":
        q = q.filter(Incident.status == status_filter)
    return q.order_by(Incident.last_updated_at.desc()).limit(100).all()


@router.post("/incidents/{incident_id}/status", response_model=IncidentResponse)
def update_incident_status(
    incident_id: int,
    payload: IncidentStatusRequest,
    db: Session = Depends(get_db),
) -> Incident:
    if payload.status not in {"open", "acknowledged", "resolved", "suppressed"}:
        raise HTTPException(status_code=422, detail="Invalid incident status.")
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if inc is None:
        raise HTTPException(status_code=404, detail="Incident not found.")

    now = utc_now()
    inc.status = payload.status
    inc.last_updated_at = now
    if payload.status == "resolved":
        inc.resolved_at = now

    msg = payload.note or f"Incident marked as {payload.status}."
    db.add(
        IncidentEvent(
            incident_id=inc.id,
            event_type=payload.status,
            actor=payload.actor,
            message=msg,
        )
    )
    db.commit()
    db.refresh(inc)
    return inc


@router.post("/incidents/{incident_id}/notes", response_model=IncidentResponse)
def add_incident_note(
    incident_id: int,
    payload: IncidentNoteRequest,
    db: Session = Depends(get_db),
) -> Incident:
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if inc is None:
        raise HTTPException(status_code=404, detail="Incident not found.")
    inc.last_updated_at = utc_now()
    db.add(
        IncidentEvent(
            incident_id=inc.id,
            event_type="note",
            actor=payload.actor,
            message=payload.message,
        )
    )
    db.commit()
    db.refresh(inc)
    return inc


# ---------------------------------------------------------------------------
# Phase 4: AI-Powered Performance Recommendations
# ---------------------------------------------------------------------------


@router.get("/recommendations", response_model=List[RecommendationResponse])
def list_recommendations(
    status_filter: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> List[RecommendationResponse]:
    q = db.query(PerformanceRecommendation)
    if status_filter and status_filter != "all":
        q = q.filter(PerformanceRecommendation.status == status_filter)
    rows = q.order_by(PerformanceRecommendation.updated_at.desc()).limit(100).all()
    return [recommendation_to_response(r) for r in rows]


@router.post("/recommendations/analyze", response_model=List[RecommendationResponse])
def analyze_and_generate_recommendations(
    db: Session = Depends(get_db),
) -> List[RecommendationResponse]:
    """Run evidence-based analysis over real telemetry and return recommendations."""
    rows = generate_recommendations_from_telemetry(db)
    return [recommendation_to_response(r) for r in rows]


@router.post("/recommendations/{rec_id}/status", response_model=RecommendationResponse)
def update_recommendation_status(
    rec_id: int,
    payload: RecommendationStatusRequest,
    db: Session = Depends(get_db),
) -> RecommendationResponse:
    if payload.status not in {"active", "reviewed", "dismissed"}:
        raise HTTPException(status_code=422, detail="Invalid recommendation status.")
    rec = (
        db.query(PerformanceRecommendation)
        .filter(PerformanceRecommendation.id == rec_id)
        .first()
    )
    if rec is None:
        raise HTTPException(status_code=404, detail="Recommendation not found.")
    rec.status = payload.status
    rec.updated_at = utc_now()
    db.commit()
    db.refresh(rec)
    return recommendation_to_response(rec)


@router.delete("/demo")
def delete_demo_telemetry(db: Session = Depends(get_db)) -> dict:
    """Clear explicitly-tagged demo traces/services without deleting real history."""
    return clear_demo_telemetry(db)


@router.get("/diagnostics")
def read_platform_diagnostics(db: Session = Depends(get_db)) -> dict:
    """Return non-sensitive platform runtime & telemetry diagnostics."""
    return get_platform_diagnostics(db)
