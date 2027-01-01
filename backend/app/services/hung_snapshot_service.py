"""One-shot Hung-Process Snapshot trigger, cooldown/re-arming, and storage service."""

from datetime import timedelta
import json
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.models.agent import Agent
from app.models.apm import HungProcessSnapshot, Incident, IncidentEvent
from app.services.monitor_service import ensure_utc, utc_now

DEFAULT_SNAPSHOT_COOLDOWN_SECONDS = 300


def evaluate_health_timeout_for_snapshot(
    db: Session,
    *,
    target_name: str,
    status_detail: str,
    error_message: Optional[str] = None,
    website_id: Optional[int] = None,
    agent_id: Optional[int] = None,
    process_id: Optional[int] = None,
    timeout_ms: Optional[float] = None,
    cooldown_seconds: int = DEFAULT_SNAPSHOT_COOLDOWN_SECONDS,
) -> Optional[HungProcessSnapshot]:
    """
    Trigger a one-shot hung-process diagnostic snapshot ONLY when a genuine
    health-check timeout / unresponsiveness occurs (never on DNS/SSRF/offline-agent).
    Prevents duplicate snapshots for the same unrecovered episode or within cooldown.
    """
    if status_detail not in {"timeout", "unresponsive"}:
        return None

    now = utc_now()
    dedup_key = f"hung:{website_id or 'none'}:{agent_id or 'none'}:{target_name}"

    # Check if an active unrecovered snapshot or recent cooldown exists
    latest = (
        db.query(HungProcessSnapshot)
        .filter(HungProcessSnapshot.dedup_key == dedup_key)
        .order_by(HungProcessSnapshot.triggered_at.desc())
        .first()
    )
    if latest is not None:
        if latest.recovered_at is None and latest.status in {"pending", "captured"}:
            return None
        trig = ensure_utc(latest.triggered_at)
        if trig and (now - trig) < timedelta(seconds=cooldown_seconds):
            return None

    # Link or create an Incident for this timeout episode
    inc_dedup = f"timeout_incident:{dedup_key}"
    incident = (
        db.query(Incident)
        .filter(
            Incident.dedup_key == inc_dedup,
            Incident.status.in_(["open", "acknowledged", "suppressed"]),
        )
        .first()
    )
    if incident is None:
        incident = Incident(
            agent_id=agent_id,
            website_id=website_id,
            title=f"Health-check timeout on {target_name}",
            description=error_message or f"Target '{target_name}' timed out during health check.",
            severity="critical",
            affected_app=target_name,
            triggered_metric="health_check_timeout",
            metric_value=round(float(timeout_ms or 0.0), 2),
            status="open",
            dedup_key=inc_dedup,
            occurrence_count=1,
            first_detected_at=now,
            last_updated_at=now,
        )
        db.add(incident)
        db.flush()
        db.add(
            IncidentEvent(
                incident_id=incident.id,
                event_type="triggered",
                actor="monitor",
                message=f"Health-check timeout detected ({error_message or 'timeout'}); one-shot hung snapshot armed.",
                created_at=now,
            )
        )
    else:
        incident.occurrence_count += 1
        incident.last_updated_at = now

    snap = HungProcessSnapshot(
        incident_id=incident.id,
        agent_id=agent_id,
        website_id=website_id,
        application_name=target_name,
        process_id=process_id,
        trigger_reason=error_message or "health_check_timeout",
        dedup_key=dedup_key,
        status="pending",
        triggered_at=now,
        metadata_json=json.dumps({"timeout_ms": timeout_ms}),
    )
    db.add(snap)
    db.commit()
    db.refresh(snap)
    return snap


def record_health_recovery(
    db: Session,
    *,
    target_name: str,
    website_id: Optional[int] = None,
    agent_id: Optional[int] = None,
) -> int:
    """Mark unrecovered hung-snapshot episodes as recovered so future hangs re-arm."""
    now = utc_now()
    dedup_key = f"hung:{website_id or 'none'}:{agent_id or 'none'}:{target_name}"
    active = (
        db.query(HungProcessSnapshot)
        .filter(
            HungProcessSnapshot.dedup_key == dedup_key,
            HungProcessSnapshot.recovered_at.is_(None),
        )
        .all()
    )
    for s in active:
        s.recovered_at = now
        if s.status == "pending":
            s.status = "recovered"
    if active:
        db.commit()
    return len(active)


def get_pending_snapshot_for_agent(
    db: Session, agent_name: str
) -> Optional[HungProcessSnapshot]:
    agent = db.query(Agent).filter(Agent.name == agent_name).first()
    if agent is None:
        return None
    return (
        db.query(HungProcessSnapshot)
        .filter(
            HungProcessSnapshot.status == "pending",
            (HungProcessSnapshot.agent_id == agent.id)
            | (HungProcessSnapshot.application_name == agent_name),
        )
        .order_by(HungProcessSnapshot.triggered_at.asc())
        .first()
    )


def submit_hung_snapshot_capture(
    db: Session,
    *,
    snapshot_id: Optional[int] = None,
    agent_name: Optional[str] = None,
    application_name: Optional[str] = None,
    process_id: Optional[int] = None,
    trigger_reason: str = "health_check_timeout",
    threads: List[Dict[str, Any]] = (),
    coroutines: List[Dict[str, Any]] = (),
    collection_duration_ms: float = 0.0,
    metadata: Optional[Dict[str, Any]] = None,
    error_message: Optional[str] = None,
) -> HungProcessSnapshot:
    """Persist captured thread & coroutine tracebacks for a pending or direct snapshot."""
    now = utc_now()
    agent = db.query(Agent).filter(Agent.name == agent_name).first() if agent_name else None

    snap: Optional[HungProcessSnapshot] = None
    if snapshot_id is not None:
        snap = (
            db.query(HungProcessSnapshot)
            .filter(HungProcessSnapshot.id == snapshot_id)
            .first()
        )

    if snap is None:
        app_name = application_name or agent_name or "unknown-app"
        snap = HungProcessSnapshot(
            agent_id=agent.id if agent else None,
            application_name=app_name,
            process_id=process_id or (agent.pid if agent else None),
            trigger_reason=trigger_reason,
            dedup_key=f"hung:none:{agent.id if agent else 'none'}:{app_name}",
            triggered_at=now,
        )
        db.add(snap)

    # Bound stored frames to protect DB size
    bounded_threads = list(threads)[:64]
    bounded_coros = list(coroutines)[:64]

    snap.process_id = process_id or snap.process_id
    snap.captured_at = now
    snap.collection_duration_ms = round(float(collection_duration_ms), 2)
    snap.thread_count = len(bounded_threads)
    snap.coroutine_count = len(bounded_coros)
    snap.threads_json = json.dumps(bounded_threads)
    snap.coroutines_json = json.dumps(bounded_coros)
    snap.metadata_json = json.dumps(metadata or {})
    snap.error_message = error_message
    snap.status = "failed" if error_message else "captured"

    db.commit()
    db.refresh(snap)
    return snap


def snapshot_to_dict(snap: HungProcessSnapshot, include_traces: bool = False) -> Dict[str, Any]:
    data: Dict[str, Any] = {
        "id": snap.id,
        "incident_id": snap.incident_id,
        "agent_id": snap.agent_id,
        "website_id": snap.website_id,
        "application_name": snap.application_name,
        "process_id": snap.process_id,
        "trigger_reason": snap.trigger_reason,
        "status": snap.status,
        "triggered_at": snap.triggered_at,
        "captured_at": snap.captured_at,
        "recovered_at": snap.recovered_at,
        "collection_duration_ms": snap.collection_duration_ms,
        "thread_count": snap.thread_count,
        "coroutine_count": snap.coroutine_count,
        "error_message": snap.error_message,
    }
    if include_traces:
        data["threads"] = json.loads(snap.threads_json or "[]")
        data["coroutines"] = json.loads(snap.coroutines_json or "[]")
        data["metadata"] = json.loads(snap.metadata_json or "{}")
    return data
