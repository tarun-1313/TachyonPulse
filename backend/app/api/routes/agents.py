"""Authenticated Python profiling & local monitoring agent routes."""

import hmac
from typing import List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.init_db import ensure_default_project
from app.db.session import get_db
from app.models.agent import Agent
from app.models.agent_metric import AgentMetric
from app.models.alert import Alert
from app.models.website import Website
from app.schemas.agent import (
    AgentMetricIngest,
    AgentMetricResponse,
    AgentRegisterRequest,
    AgentResponse,
    LocalChecksBatch,
)
from app.schemas.website import WebsiteResponse
from app.services.apm_service import evaluate_metric_against_rules
from app.services.monitor_service import (
    record_check_result,
    refresh_agent_connection_states,
    utc_now,
)

router = APIRouter(prefix="/agents", tags=["Agents"])

CPU_ALERT_THRESHOLD = 85.0
MEMORY_ALERT_THRESHOLD_MB = 512.0
EVENT_LOOP_LAG_THRESHOLD_MS = 100.0


def verify_agent_token(
    x_agent_token: Optional[str] = Header(default=None, alias="X-Agent-Token"),
) -> str:
    """Authenticate local monitoring/profiling agents via X-Agent-Token header."""
    settings = get_settings()
    if not x_agent_token or not hmac.compare_digest(
        x_agent_token, settings.AGENT_API_KEY
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing agent authentication token.",
        )
    return x_agent_token


@router.post("/register", response_model=AgentResponse)
def register_agent(
    payload: AgentRegisterRequest,
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> AgentResponse:
    """Register or refresh an authenticated Python monitoring agent."""
    project = ensure_default_project(db)
    now = utc_now()

    agent = db.query(Agent).filter(Agent.name == payload.name).first()
    if agent is None:
        agent = Agent(
            project_id=project.id,
            name=payload.name,
            hostname=payload.hostname,
            python_version=payload.python_version,
            pid=payload.pid,
            status="connected",
            last_seen_at=now,
        )
        db.add(agent)
    else:
        agent.hostname = payload.hostname
        agent.python_version = payload.python_version
        agent.pid = payload.pid
        agent.status = "connected"
        agent.last_seen_at = now

    db.commit()
    db.refresh(agent)
    return AgentResponse(
        id=agent.id,
        name=agent.name,
        hostname=agent.hostname,
        python_version=agent.python_version,
        pid=agent.pid,
        status=agent.status,
        last_seen_at=agent.last_seen_at,
        created_at=agent.created_at,
        latest_metric=None,
    )


@router.post("/metrics", response_model=AgentMetricResponse, status_code=status.HTTP_201_CREATED)
def ingest_agent_metrics(
    payload: AgentMetricIngest,
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> AgentMetric:
    """Ingest real CPU, memory, thread, and event-loop lag metrics from an agent."""
    agent = db.query(Agent).filter(Agent.name == payload.agent_name).first()
    if agent is None:
        project = ensure_default_project(db)
        agent = Agent(
            project_id=project.id,
            name=payload.agent_name,
            status="connected",
            last_seen_at=utc_now(),
        )
        db.add(agent)
        db.commit()
        db.refresh(agent)
    else:
        agent.status = "connected"
        agent.last_seen_at = utc_now()

    metric = AgentMetric(
        agent_id=agent.id,
        cpu_percent=payload.cpu_percent,
        memory_mb=payload.memory_mb,
        thread_count=payload.thread_count,
        event_loop_delay_ms=payload.event_loop_delay_ms,
        recorded_at=utc_now(),
    )
    db.add(metric)

    # Create real alerts if CPU or event-loop delay exceeds thresholds
    if payload.cpu_percent >= CPU_ALERT_THRESHOLD:
        existing_cpu = (
            db.query(Alert)
            .filter(
                Alert.agent_id == agent.id,
                Alert.title == f"High CPU on {agent.name}",
                Alert.is_resolved.is_(False),
            )
            .first()
        )
        if existing_cpu is None:
            db.add(
                Alert(
                    agent_id=agent.id,
                    severity="warning",
                    title=f"High CPU on {agent.name}",
                    message=f"Reported CPU usage {payload.cpu_percent:.1f}% (>= {CPU_ALERT_THRESHOLD}%).",
                )
            )

    if (
        payload.memory_mb >= MEMORY_ALERT_THRESHOLD_MB
    ):
        existing_mem = (
            db.query(Alert)
            .filter(
                Alert.agent_id == agent.id,
                Alert.title == f"High memory usage on {agent.name}",
                Alert.is_resolved.is_(False),
            )
            .first()
        )
        if existing_mem is None:
            db.add(
                Alert(
                    agent_id=agent.id,
                    severity="warning",
                    title=f"High memory usage on {agent.name}",
                    message=f"Reported RSS memory {payload.memory_mb:.1f} MB (>= {MEMORY_ALERT_THRESHOLD_MB} MB).",
                )
            )

    if (
        payload.event_loop_delay_ms is not None
        and payload.event_loop_delay_ms >= EVENT_LOOP_LAG_THRESHOLD_MS
    ):
        existing_lag = (
            db.query(Alert)
            .filter(
                Alert.agent_id == agent.id,
                Alert.title == f"Event-loop blocking on {agent.name}",
                Alert.is_resolved.is_(False),
            )
            .first()
        )
        if existing_lag is None:
            db.add(
                Alert(
                    agent_id=agent.id,
                    severity="critical",
                    title=f"Event-loop blocking on {agent.name}",
                    message=(
                        f"Measured event-loop delay {payload.event_loop_delay_ms:.1f} ms "
                        f"(>= {EVENT_LOOP_LAG_THRESHOLD_MS} ms)."
                    ),
                )
            )

    db.commit()
    db.refresh(metric)

    # Evaluate intelligent APM alert rules for agent telemetry
    evaluate_metric_against_rules(
        db=db,
        metric="cpu_percent",
        metric_value=float(payload.cpu_percent),
        affected_app=agent.name,
        agent_id=agent.id,
        context_detail=f"Agent {agent.name} reported CPU {payload.cpu_percent:.1f}%",
    )
    evaluate_metric_against_rules(
        db=db,
        metric="memory_mb",
        metric_value=float(payload.memory_mb),
        affected_app=agent.name,
        agent_id=agent.id,
        context_detail=f"Agent {agent.name} reported RSS memory {payload.memory_mb:.1f} MB",
    )
    if payload.event_loop_delay_ms is not None:
        evaluate_metric_against_rules(
            db=db,
            metric="event_loop_delay_ms",
            metric_value=float(payload.event_loop_delay_ms),
            affected_app=agent.name,
            agent_id=agent.id,
            context_detail=f"Agent {agent.name} event-loop lag {payload.event_loop_delay_ms:.1f} ms",
        )

    return metric


@router.get("/targets", response_model=List[WebsiteResponse])
def get_local_targets_for_agent(
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> List[WebsiteResponse]:
    """Return localhost and local_network websites for the local agent to check."""
    sites = (
        db.query(Website)
        .filter(Website.target_type.in_(["localhost", "local_network"]))
        .order_by(Website.id.asc())
        .all()
    )
    return [
        WebsiteResponse(
            id=s.id,
            name=s.name,
            url=s.url,
            target_type=s.target_type,
            interval_seconds=s.interval_seconds,
            status=s.status,
            last_status_code=s.last_status_code,
            last_response_time_ms=s.last_response_time_ms,
            last_error=s.last_error,
            last_checked_at=s.last_checked_at,
            availability_percent=None,
            total_checks=0,
            created_at=s.created_at,
        )
        for s in sites
    ]


@router.post("/local-checks", status_code=status.HTTP_202_ACCEPTED)
def ingest_local_checks(
    payload: LocalChecksBatch,
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> dict:
    """Persist localhost/LAN check results reported by an authenticated local agent."""
    agent = db.query(Agent).filter(Agent.name == payload.agent_name).first()
    if agent is not None:
        agent.status = "connected"
        agent.last_seen_at = utc_now()

    recorded = 0
    for item in payload.results:
        website = db.query(Website).filter(Website.id == item.website_id).first()
        if website is None or website.target_type == "public":
            continue
        record_check_result(
            db,
            website,
            is_online=item.is_online,
            status_code=item.status_code,
            response_time_ms=item.response_time_ms,
            error_message=item.error_message,
            checked_by="local_agent",
            checked_at=item.checked_at,
        )
        recorded += 1

    return {"recorded": recorded}


@router.get("", response_model=List[AgentResponse])
def list_agents(db: Session = Depends(get_db)) -> List[AgentResponse]:
    """List all registered Python agents with live connection status and latest metric."""
    refresh_agent_connection_states(db)
    agents = db.query(Agent).order_by(Agent.created_at.desc()).all()
    response: List[AgentResponse] = []
    for agent in agents:
        latest = (
            db.query(AgentMetric)
            .filter(AgentMetric.agent_id == agent.id)
            .order_by(AgentMetric.recorded_at.desc())
            .first()
        )
        response.append(
            AgentResponse(
                id=agent.id,
                name=agent.name,
                hostname=agent.hostname,
                python_version=agent.python_version,
                pid=agent.pid,
                status=agent.status,
                last_seen_at=agent.last_seen_at,
                created_at=agent.created_at,
                latest_metric=latest,
            )
        )
    return response


@router.get("/{agent_id}/metrics", response_model=List[AgentMetricResponse])
def get_agent_metrics(
    agent_id: int,
    limit: int = 50,
    db: Session = Depends(get_db),
) -> List[AgentMetric]:
    """Return recent profiling samples for a specific agent."""
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if agent is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found.",
        )

    samples = (
        db.query(AgentMetric)
        .filter(AgentMetric.agent_id == agent_id)
        .order_by(AgentMetric.recorded_at.desc())
        .limit(min(max(limit, 1), 200))
        .all()
    )
    return list(reversed(samples))


@router.post("/cleanup-stale")
def cleanup_stale_agents(db: Session = Depends(get_db)) -> dict:
    """
    Safely remove disconnected agent registrations while preserving all
    historical profiling sessions and resolving their stale disconnect alerts.
    """
    from app.models.apm import ApmService, Incident, Trace
    from app.models.profiling import BlockingFinding, ProfilingSession

    refresh_agent_connection_states(db)
    stale_agents = db.query(Agent).filter(Agent.status != "connected").all()
    stale_ids = [a.id for a in stale_agents]
    if not stale_ids:
        return {"removed_agents": 0, "resolved_alerts": 0}

    # Preserve historical profiling sessions, findings, and traces by detaching FK
    db.query(ProfilingSession).filter(
        ProfilingSession.agent_id.in_(stale_ids)
    ).update({ProfilingSession.agent_id: None}, synchronize_session=False)
    db.query(BlockingFinding).filter(
        BlockingFinding.agent_id.in_(stale_ids)
    ).update({BlockingFinding.agent_id: None}, synchronize_session=False)
    db.query(Trace).filter(Trace.agent_id.in_(stale_ids)).update(
        {Trace.agent_id: None}, synchronize_session=False
    )
    db.query(Incident).filter(Incident.agent_id.in_(stale_ids)).update(
        {Incident.agent_id: None}, synchronize_session=False
    )
    db.query(ApmService).filter(ApmService.agent_id.in_(stale_ids)).update(
        {ApmService.agent_id: None}, synchronize_session=False
    )

    resolved_alerts = (
        db.query(Alert)
        .filter(Alert.agent_id.in_(stale_ids), Alert.is_resolved.is_(False))
        .update(
            {
                Alert.is_resolved: True,
                Alert.resolved_at: utc_now(),
                Alert.agent_id: None,
            },
            synchronize_session=False,
        )
    )
    db.query(Alert).filter(Alert.agent_id.in_(stale_ids)).update(
        {Alert.agent_id: None}, synchronize_session=False
    )

    for a in stale_agents:
        db.delete(a)
    db.commit()
    return {
        "removed_agents": len(stale_ids),
        "resolved_alerts": int(resolved_alerts),
    }
