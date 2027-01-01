"""Profiling sessions, folded stack profiles, and blocking-call findings routes."""

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from fastapi.responses import JSONResponse, PlainTextResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.routes.agents import verify_agent_token
from app.db.init_db import ensure_default_project
from app.db.session import get_db
from app.services.apm_service import (
    _is_profiler_internal_finding,
    evaluate_metric_against_rules,
    generate_recommendations_from_telemetry,
)
from app.models.agent import Agent
from app.models.alert import Alert
from app.models.profiling import (
    BlockingFinding,
    FlamegraphProfile,
    ProfilingComparison,
    ProfilingSession,
    ProfilingSnapshot,
    StackSample,
)
from app.schemas.differential import (
    CompareSnapshotsRequest,
    ComparisonResponse,
    SnapshotCreateRequest,
    SnapshotDetailResponse,
    SnapshotResponse,
)
from app.schemas.profiling import (
    BlockingFindingIngest,
    BlockingFindingResponse,
    FoldedImportRequest,
    FoldedProfileResponse,
    ProfilingSessionResponse,
    SessionDiagnosticRequest,
    SessionStartRequest,
    StackSamplesBatch,
)
from app.services.differential_service import (
    compare_snapshots,
    comparison_to_response,
    create_snapshot_record,
    snapshot_to_detail,
    snapshot_to_response,
)
from app.services.flamegraph_service import (
    build_folded_text_from_samples,
    folded_text_to_flame_tree,
    format_call_stack_string,
    write_folded_profile_file,
)
from app.services.monitor_service import refresh_agent_connection_states, utc_now
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/profiling", tags=["Profiling"])


def _to_session_response(
    db: Session, session: ProfilingSession
) -> ProfilingSessionResponse:
    thread_count, task_count = (
        db.query(
            func.count(func.distinct(StackSample.thread_id)),
            func.count(func.distinct(StackSample.task_name)),
        )
        .filter(StackSample.session_id == session.id)
        .one()
    )
    latest_profile = (
        db.query(FlamegraphProfile)
        .filter(FlamegraphProfile.session_id == session.id)
        .order_by(FlamegraphProfile.created_at.desc())
        .first()
    )
    return ProfilingSessionResponse(
        id=session.id,
        agent_id=session.agent_id,
        process_id=session.process_id,
        profiling_mode=session.profiling_mode,
        start_time=session.start_time,
        end_time=session.end_time,
        status=session.status,
        total_samples=session.total_samples,
        thread_count=int(thread_count or 0),
        task_count=int(task_count or 0),
        profile_location=latest_profile.profile_location if latest_profile else None,
        diagnostic_message=session.diagnostic_message,
    )


@router.get("/sessions/active", response_model=Optional[ProfilingSessionResponse])
def get_active_session_for_agent(
    agent_name: str = Query(..., min_length=2),
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> Optional[ProfilingSessionResponse]:
    """Return the latest running profiling session assigned to this agent."""
    agent = db.query(Agent).filter(Agent.name == agent_name).first()
    if agent is None:
        return None
    session = (
        db.query(ProfilingSession)
        .filter(
            ProfilingSession.agent_id == agent.id,
            ProfilingSession.status == "running",
        )
        .order_by(ProfilingSession.start_time.desc())
        .first()
    )
    if session is None:
        return None
    return _to_session_response(db, session)


@router.post(
    "/sessions/{session_id}/diagnostic",
    response_model=ProfilingSessionResponse,
)
def report_session_diagnostic(
    session_id: int,
    payload: SessionDiagnosticRequest,
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> ProfilingSessionResponse:
    """Record a clear diagnostic error from an agent (e.g. py-spy ABI/permission error)."""
    session = (
        db.query(ProfilingSession)
        .filter(ProfilingSession.id == session_id)
        .first()
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profiling session not found.",
        )
    session.diagnostic_message = payload.diagnostic_message
    if payload.mark_failed:
        session.status = "failed"
        session.end_time = utc_now()
    db.commit()
    db.refresh(session)
    return _to_session_response(db, session)


@router.post(
    "/sessions/start",
    response_model=ProfilingSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def start_profiling_session(
    payload: SessionStartRequest,
    db: Session = Depends(get_db),
) -> ProfilingSessionResponse:
    """Start a new profiling session linked to a connected agent and target PID."""
    if payload.profiling_mode not in {"standard", "async_aware", "lightweight"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="profiling_mode must be 'standard', 'async_aware', or 'lightweight'.",
        )

    refresh_agent_connection_states(db)

    agent: Optional[Agent] = None
    if payload.agent_id is not None:
        agent = db.query(Agent).filter(Agent.id == payload.agent_id).first()
        if agent is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected profiling agent not found.",
            )
        if agent.status != "connected":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Agent '{agent.name}' is disconnected. Start the target process "
                    "with TACHYONPULSE_PROFILE=1 before starting a profiling session."
                ),
            )
    else:
        agent = (
            db.query(Agent)
            .filter(Agent.status == "connected")
            .order_by(Agent.last_seen_at.desc())
            .first()
        )
        if agent is None and payload.process_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    "No connected profiling agent found. Start the Target Workload "
                    "Simulator with TACHYONPULSE_PROFILE=1 and PYTHONPATH=agent."
                ),
            )

    resolved_pid = payload.process_id or (agent.pid if agent else None)
    session = ProfilingSession(
        agent_id=agent.id if agent else None,
        process_id=resolved_pid,
        profiling_mode=payload.profiling_mode,
        start_time=utc_now(),
        status="running",
        total_samples=0,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return _to_session_response(db, session)


@router.post("/sessions/{session_id}/stop", response_model=ProfilingSessionResponse)
def stop_profiling_session(
    session_id: int,
    db: Session = Depends(get_db),
) -> ProfilingSessionResponse:
    """Stop a profiling session, generate its folded stack file, and save metadata."""
    session = (
        db.query(ProfilingSession)
        .filter(ProfilingSession.id == session_id)
        .first()
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profiling session not found.",
        )

    session.end_time = utc_now()

    samples = (
        db.query(StackSample).filter(StackSample.session_id == session.id).all()
    )
    if not samples:
        session.status = "completed_empty"
        if not session.diagnostic_message:
            session.diagnostic_message = (
                "Session ended with 0 samples collected. Ensure the target process "
                "is running with TACHYONPULSE_PROFILE=1 and active requests are hitting it."
            )
        db.commit()
        db.refresh(session)
        return _to_session_response(db, session)

    session.status = "stopped"
    folded_text = build_folded_text_from_samples(samples)
    location = write_folded_profile_file(session.id, folded_text)

    profile = FlamegraphProfile(
        session_id=session.id,
        profile_format="folded",
        profile_location=location,
        total_samples=len(samples),
    )
    db.add(profile)
    db.commit()
    db.refresh(session)
    ws_manager.publish_from_sync(
        session.id,
        {
            "type": "session_stopped",
            "session_id": session.id,
            "timestamp": utc_now().isoformat(),
            "sequence": ws_manager.next_sequence(session.id),
            "status": session.status,
            "total_samples": session.total_samples,
        },
    )
    return _to_session_response(db, session)


@router.get("/sessions", response_model=List[ProfilingSessionResponse])
def list_profiling_sessions(
    db: Session = Depends(get_db),
) -> List[ProfilingSessionResponse]:
    """List all profiling sessions ordered by most recent."""
    sessions = (
        db.query(ProfilingSession)
        .order_by(ProfilingSession.start_time.desc())
        .limit(50)
        .all()
    )
    return [_to_session_response(db, s) for s in sessions]


@router.get("/sessions/{session_id}", response_model=ProfilingSessionResponse)
def get_profiling_session(
    session_id: int,
    db: Session = Depends(get_db),
) -> ProfilingSessionResponse:
    """Retrieve metadata for a specific profiling session."""
    session = (
        db.query(ProfilingSession)
        .filter(ProfilingSession.id == session_id)
        .first()
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profiling session not found.",
        )
    return _to_session_response(db, session)


@router.get("/sessions/{session_id}/folded")
def get_session_folded_profile(
    session_id: int,
    db: Session = Depends(get_db),
) -> JSONResponse:
    """Generate and return folded stack text + d3-flame-graph tree from real samples."""
    session = (
        db.query(ProfilingSession)
        .filter(ProfilingSession.id == session_id)
        .first()
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profiling session not found.",
        )

    grouped = (
        db.query(StackSample.call_stack, func.count(StackSample.id))
        .filter(StackSample.session_id == session.id)
        .group_by(StackSample.call_stack)
        .order_by(StackSample.call_stack)
        .all()
    )
    folded_text = "\n".join(
        f"{stack} {int(cnt)}" for stack, cnt in grouped if stack
    )
    total_samples = sum(int(cnt) for _stack, cnt in grouped)
    flame_tree = (
        folded_text_to_flame_tree(folded_text)
        if folded_text
        else {"name": "root", "value": 0, "children": []}
    )
    return JSONResponse(
        content={
            "session_id": session.id,
            "is_imported": False,
            "total_samples": total_samples,
            "folded_text": folded_text,
            "flame_tree": flame_tree,
        }
    )


@router.get("/sessions/{session_id}/download")
def download_session_folded_profile(
    session_id: int,
    db: Session = Depends(get_db),
) -> PlainTextResponse:
    """Download a profiling session's folded stack profile as a .folded text file."""
    session = (
        db.query(ProfilingSession)
        .filter(ProfilingSession.id == session_id)
        .first()
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profiling session not found.",
        )

    samples = (
        db.query(StackSample).filter(StackSample.session_id == session.id).all()
    )
    folded_text = build_folded_text_from_samples(samples)
    return PlainTextResponse(
        content=folded_text,
        headers={
            "Content-Disposition": f'attachment; filename="tachyonpulse_session_{session_id}.folded"'
        },
    )


@router.post("/samples", status_code=status.HTTP_202_ACCEPTED)
def ingest_stack_samples(
    payload: StackSamplesBatch,
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> dict:
    """Ingest normalized OS thread and async coroutine samples from an authenticated agent."""
    agent = db.query(Agent).filter(Agent.name == payload.agent_name).first()
    if agent is None:
        project = ensure_default_project(db)
        agent = Agent(
            project_id=project.id,
            name=payload.agent_name,
            pid=payload.process_id,
            status="connected",
            last_seen_at=utc_now(),
        )
        db.add(agent)
        db.commit()
        db.refresh(agent)
    else:
        agent.status = "connected"
        agent.last_seen_at = utc_now()

    session = None
    if payload.session_id is not None:
        session = (
            db.query(ProfilingSession)
            .filter(ProfilingSession.id == payload.session_id)
            .first()
        )
    if session is None:
        # Attach to latest running session for this agent, or auto-create one
        session = (
            db.query(ProfilingSession)
            .filter(
                ProfilingSession.agent_id == agent.id,
                ProfilingSession.status == "running",
            )
            .order_by(ProfilingSession.start_time.desc())
            .first()
        )
    if session is None:
        session = ProfilingSession(
            agent_id=agent.id,
            process_id=payload.process_id or agent.pid,
            profiling_mode=payload.profiling_mode,
            start_time=utc_now(),
            status="running",
            total_samples=0,
        )
        db.add(session)
        db.commit()
        db.refresh(session)

    inserted = 0
    for item in payload.samples:
        frames_dicts = [f.model_dump() for f in item.frames]
        call_stack = format_call_stack_string(
            stack_type=item.stack_type,
            frames=frames_dicts,
            thread_name=item.thread_name or "",
            task_name=item.task_name or "",
        )
        db.add(
            StackSample(
                session_id=session.id,
                thread_id=item.thread_id,
                task_name=item.task_name,
                stack_type=item.stack_type,
                function_name=item.function_name,
                filename=item.filename,
                line_number=item.line_number,
                call_stack=call_stack,
                timestamp=item.timestamp or utc_now(),
            )
        )
        inserted += 1

    if session.process_id is None and payload.process_id is not None:
        session.process_id = payload.process_id

    session.total_samples += inserted
    db.commit()

    # Broadcast real-time update to subscribed WebSocket clients (bounded payload)
    if inserted > 0:
        thread_count, task_count = (
            db.query(
                func.count(func.distinct(StackSample.thread_id)),
                func.count(func.distinct(StackSample.task_name)),
            )
            .filter(StackSample.session_id == session.id)
            .one()
        )
        thread_count = int(thread_count or 0)
        task_count = int(task_count or 0)
        stream_samples = [
            {
                "function": item.function_name,
                "filename": item.filename,
                "line": item.line_number,
                "stack": format_call_stack_string(
                    stack_type=item.stack_type,
                    frames=[f.model_dump() for f in item.frames],
                    thread_name=item.thread_name or "",
                    task_name=item.task_name or "",
                ).split(";"),
                "weight": 1,
            }
            for item in payload.samples[:200]
        ]
        ws_manager.publish_from_sync(
            session.id,
            {
                "type": "profiling_update",
                "session_id": session.id,
                "timestamp": utc_now().isoformat(),
                "sequence": ws_manager.next_sequence(session.id),
                "sample_count": inserted,
                "total_samples": session.total_samples,
                "thread_count": thread_count,
                "task_count": task_count,
                "samples": stream_samples,
            },
        )

    return {"session_id": session.id, "ingested": inserted}


@router.post("/findings", response_model=BlockingFindingResponse, status_code=status.HTTP_201_CREATED)
def ingest_blocking_finding(
    payload: BlockingFindingIngest,
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> BlockingFinding:
    """Persist a detected blocking call inside an async route and raise an Alert."""
    agent = db.query(Agent).filter(Agent.name == payload.agent_name).first()
    finding = BlockingFinding(
        session_id=payload.session_id,
        agent_id=agent.id if agent else None,
        process_id=payload.process_id,
        route=payload.route,
        function_name=payload.function_name,
        blocking_call=payload.blocking_call,
        filename=payload.filename,
        line_number=payload.line_number,
        observed_delay_ms=payload.observed_delay_ms,
        severity=payload.severity,
        stack_trace="\n".join(payload.stack_trace),
        detected_at=payload.detected_at or utc_now(),
    )
    db.add(finding)

    is_internal = _is_profiler_internal_finding(
        payload.function_name, payload.filename
    )
    if not is_internal:
        db.add(
            Alert(
                agent_id=agent.id if agent else None,
                severity=payload.severity,
                title=f"Blocking call in {payload.function_name}",
                message=(
                    f"Detected {payload.blocking_call} stalling event loop for "
                    f"~{payload.observed_delay_ms:.1f} ms at {payload.filename}:{payload.line_number}."
                ),
            )
        )
        evaluate_metric_against_rules(
            db=db,
            metric="blocking_calls",
            metric_value=float(payload.observed_delay_ms),
            affected_app=payload.agent_name,
            agent_id=agent.id if agent else None,
            context_detail=(
                f"{payload.blocking_call} in {payload.function_name} "
                f"({payload.filename}:{payload.line_number}, {payload.observed_delay_ms:.1f} ms)"
            ),
        )

    db.commit()
    db.refresh(finding)
    if not is_internal:
        generate_recommendations_from_telemetry(db)
    return finding


@router.get("/findings", response_model=List[BlockingFindingResponse])
def list_blocking_findings(
    db: Session = Depends(get_db),
) -> List[BlockingFinding]:
    """List detected blocking operations inside async routes."""
    return (
        db.query(BlockingFinding)
        .order_by(BlockingFinding.detected_at.desc())
        .limit(50)
        .all()
    )


@router.post("/import")
def import_folded_profile(payload: FoldedImportRequest) -> JSONResponse:
    """Parse and validate a static folded-stack profile for Flame Graph rendering."""
    try:
        flame_tree = folded_text_to_flame_tree(payload.folded_text)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return JSONResponse(
        content={
            "session_id": None,
            "is_imported": True,
            "total_samples": flame_tree["value"],
            "folded_text": payload.folded_text.strip(),
            "flame_tree": flame_tree,
        }
    )


# ---------------------------------------------------------------------------
# Week 3: Differential Analysis (Snapshots & Comparisons)
# ---------------------------------------------------------------------------


@router.get("/snapshots", response_model=List[SnapshotResponse])
def list_snapshots(db: Session = Depends(get_db)) -> List[SnapshotResponse]:
    """List saved profiling snapshots ordered by most recent."""
    snapshots = (
        db.query(ProfilingSnapshot)
        .order_by(ProfilingSnapshot.created_at.desc())
        .limit(100)
        .all()
    )
    return [snapshot_to_response(s) for s in snapshots]


@router.post(
    "/snapshots",
    response_model=SnapshotResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_snapshot(
    payload: SnapshotCreateRequest,
    db: Session = Depends(get_db),
) -> SnapshotResponse:
    """Save a profiling session (or explicit samples) as a comparable snapshot."""
    try:
        snapshot = create_snapshot_record(db, payload)
    except ValueError as exc:
        msg = str(exc)
        code = (
            status.HTTP_404_NOT_FOUND
            if "not found" in msg.lower()
            else status.HTTP_422_UNPROCESSABLE_ENTITY
        )
        raise HTTPException(status_code=code, detail=msg) from exc
    return snapshot_to_response(snapshot)


@router.get("/snapshots/{snapshot_id}", response_model=SnapshotDetailResponse)
def get_snapshot(
    snapshot_id: int,
    db: Session = Depends(get_db),
) -> SnapshotDetailResponse:
    """Retrieve snapshot metadata and aggregated per-function weights."""
    snapshot = (
        db.query(ProfilingSnapshot)
        .filter(ProfilingSnapshot.id == snapshot_id)
        .first()
    )
    if snapshot is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profiling snapshot not found.",
        )
    return snapshot_to_detail(snapshot)


@router.delete("/snapshots/{snapshot_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_snapshot(
    snapshot_id: int,
    db: Session = Depends(get_db),
) -> None:
    """Delete a saved profiling snapshot."""
    snapshot = (
        db.query(ProfilingSnapshot)
        .filter(ProfilingSnapshot.id == snapshot_id)
        .first()
    )
    if snapshot is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profiling snapshot not found.",
        )
    db.delete(snapshot)
    db.commit()


@router.post(
    "/compare",
    response_model=ComparisonResponse,
    status_code=status.HTTP_201_CREATED,
)
def compare_profiling_snapshots(
    payload: CompareSnapshotsRequest,
    db: Session = Depends(get_db),
) -> ComparisonResponse:
    """Compare Commit A (baseline) vs Commit B (comparison) profiling snapshots."""
    if payload.baseline_snapshot_id == payload.comparison_snapshot_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Commit A and Commit B must be different snapshots. Select two distinct snapshots to compare.",
        )

    if payload.comparison_mode not in {"cpu", "wait", "all"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="comparison_mode must be 'cpu', 'wait', or 'all'.",
        )

    baseline = (
        db.query(ProfilingSnapshot)
        .filter(ProfilingSnapshot.id == payload.baseline_snapshot_id)
        .first()
    )
    if baseline is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Baseline snapshot {payload.baseline_snapshot_id} not found.",
        )

    comparison = (
        db.query(ProfilingSnapshot)
        .filter(ProfilingSnapshot.id == payload.comparison_snapshot_id)
        .first()
    )
    if comparison is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Comparison snapshot {payload.comparison_snapshot_id} not found.",
        )

    comp = compare_snapshots(
        db=db,
        baseline=baseline,
        comparison=comparison,
        regression_threshold_pct=payload.regression_threshold_pct,
        comparison_mode=payload.comparison_mode,
    )
    generate_recommendations_from_telemetry(db)
    return comparison_to_response(db, comp)


@router.get("/compare/{comparison_id}", response_model=ComparisonResponse)
def get_comparison_result(
    comparison_id: int,
    db: Session = Depends(get_db),
) -> ComparisonResponse:
    """Retrieve a previously computed differential comparison."""
    comp = (
        db.query(ProfilingComparison)
        .filter(ProfilingComparison.id == comparison_id)
        .first()
    )
    if comp is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profiling comparison not found.",
        )
    return comparison_to_response(db, comp)


# ---------------------------------------------------------------------------
# Week 4: Hung-Process Snapshots & Python Runtime Capabilities
# ---------------------------------------------------------------------------


@router.get("/capabilities")
def get_runtime_capabilities() -> Dict[str, Any]:
    """Report verified Python runtime profiling capabilities & version support."""
    from pathlib import Path
    import sys

    agent_dir = Path(__file__).resolve().parents[3] / "agent"
    if str(agent_dir) not in sys.path:
        sys.path.insert(0, str(agent_dir))
    from profiler.hung_dump import get_profiler_capabilities

    return get_profiler_capabilities()


@router.get("/hung-snapshots/pending")
def poll_pending_hung_snapshot(
    agent_name: str = Query(..., min_length=2),
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> Optional[Dict[str, Any]]:
    """Agent polls for a pending one-shot hung-process snapshot trigger."""
    from app.services.hung_snapshot_service import (
        get_pending_snapshot_for_agent,
        snapshot_to_dict,
    )

    snap = get_pending_snapshot_for_agent(db, agent_name)
    return snapshot_to_dict(snap) if snap else None


@router.post("/hung-snapshots/trigger", status_code=status.HTTP_201_CREATED)
def trigger_hung_snapshot(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Arm a one-shot hung-process snapshot on a qualifying health-check timeout."""
    from app.services.hung_snapshot_service import (
        evaluate_health_timeout_for_snapshot,
        snapshot_to_dict,
    )

    target_name = str(payload.get("application_name") or "target-app")
    status_detail = str(payload.get("status_detail") or "timeout")
    snap = evaluate_health_timeout_for_snapshot(
        db,
        target_name=target_name,
        status_detail=status_detail,
        error_message=payload.get("error_message"),
        website_id=payload.get("website_id"),
        agent_id=payload.get("agent_id"),
        process_id=payload.get("process_id"),
        timeout_ms=payload.get("timeout_ms"),
    )
    if snap is None:
        return {"triggered": False, "reason": "Skipped (non-timeout or active cooldown/episode)."}
    return {"triggered": True, "snapshot": snapshot_to_dict(snap)}


@router.post("/hung-snapshots", status_code=status.HTTP_201_CREATED)
def ingest_hung_snapshot(
    payload: Dict[str, Any] = Body(...),
    _token: str = Depends(verify_agent_token),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Persist captured thread & coroutine tracebacks from an authenticated agent."""
    from app.services.hung_snapshot_service import (
        snapshot_to_dict,
        submit_hung_snapshot_capture,
    )

    snap = submit_hung_snapshot_capture(
        db,
        snapshot_id=payload.get("snapshot_id"),
        agent_name=payload.get("agent_name"),
        application_name=payload.get("application_name"),
        process_id=payload.get("process_id"),
        trigger_reason=str(payload.get("trigger_reason") or "health_check_timeout"),
        threads=payload.get("threads") or [],
        coroutines=payload.get("coroutines") or [],
        collection_duration_ms=float(payload.get("collection_duration_ms") or 0.0),
        metadata=payload.get("metadata"),
        error_message=payload.get("error_message"),
    )
    return snapshot_to_dict(snap, include_traces=True)


@router.get("/hung-snapshots")
def list_hung_snapshots(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> List[Dict[str, Any]]:
    """List hung-process diagnostic snapshots with search and status filtering."""
    from app.models.apm import HungProcessSnapshot
    from app.services.hung_snapshot_service import snapshot_to_dict

    q = db.query(HungProcessSnapshot)
    if status_filter and status_filter != "all":
        q = q.filter(HungProcessSnapshot.status == status_filter)
    if search and search.strip():
        pat = f"%{search.strip()}%"
        q = q.filter(
            HungProcessSnapshot.application_name.ilike(pat)
            | HungProcessSnapshot.trigger_reason.ilike(pat)
        )
    rows = q.order_by(HungProcessSnapshot.triggered_at.desc()).limit(limit).all()
    return [snapshot_to_dict(r) for r in rows]


@router.get("/hung-snapshots/{snapshot_id}")
def get_hung_snapshot_detail(
    snapshot_id: int,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Retrieve full thread & coroutine traceback details for a hung-process snapshot."""
    from app.models.apm import HungProcessSnapshot
    from app.services.hung_snapshot_service import snapshot_to_dict

    snap = (
        db.query(HungProcessSnapshot)
        .filter(HungProcessSnapshot.id == snapshot_id)
        .first()
    )
    if snap is None:
        raise HTTPException(status_code=404, detail="Hung-process snapshot not found.")
    return snapshot_to_dict(snap, include_traces=True)
