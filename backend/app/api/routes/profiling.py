"""Profiling sessions, folded stack profiles, and blocking-call findings routes."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.api.routes.agents import verify_agent_token
from app.db.init_db import ensure_default_project
from app.db.session import get_db
from app.models.agent import Agent
from app.models.alert import Alert
from app.models.profiling import (
    BlockingFinding,
    FlamegraphProfile,
    ProfilingSession,
    StackSample,
)
from app.schemas.profiling import (
    BlockingFindingIngest,
    BlockingFindingResponse,
    FoldedImportRequest,
    FoldedProfileResponse,
    ProfilingSessionResponse,
    SessionStartRequest,
    StackSamplesBatch,
)
from app.services.flamegraph_service import (
    build_folded_text_from_samples,
    folded_text_to_flame_tree,
    format_call_stack_string,
    write_folded_profile_file,
)
from app.services.monitor_service import utc_now

router = APIRouter(prefix="/profiling", tags=["Profiling"])


def _to_session_response(
    db: Session, session: ProfilingSession
) -> ProfilingSessionResponse:
    samples = (
        db.query(StackSample).filter(StackSample.session_id == session.id).all()
    )
    thread_ids = {s.thread_id for s in samples if s.thread_id}
    task_names = {s.task_name for s in samples if s.task_name}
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
        thread_count=len(thread_ids),
        task_count=len(task_names),
        profile_location=latest_profile.profile_location if latest_profile else None,
    )


@router.post(
    "/sessions/start",
    response_model=ProfilingSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def start_profiling_session(
    payload: SessionStartRequest,
    db: Session = Depends(get_db),
) -> ProfilingSessionResponse:
    """Start a new profiling session in PostgreSQL."""
    if payload.profiling_mode not in {"standard", "async_aware", "lightweight"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="profiling_mode must be 'standard', 'async_aware', or 'lightweight'.",
        )

    session = ProfilingSession(
        agent_id=payload.agent_id,
        process_id=payload.process_id,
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

    session.status = "stopped"
    session.end_time = utc_now()

    samples = (
        db.query(StackSample).filter(StackSample.session_id == session.id).all()
    )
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


@router.get("/sessions/{session_id}/folded", response_model=FoldedProfileResponse)
def get_session_folded_profile(
    session_id: int,
    db: Session = Depends(get_db),
) -> FoldedProfileResponse:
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

    samples = (
        db.query(StackSample).filter(StackSample.session_id == session.id).all()
    )
    folded_text = build_folded_text_from_samples(samples)
    flame_tree = (
        folded_text_to_flame_tree(folded_text)
        if folded_text
        else {"name": "root", "value": 0, "children": []}
    )
    return FoldedProfileResponse(
        session_id=session.id,
        is_imported=False,
        total_samples=len(samples),
        folded_text=folded_text,
        flame_tree=flame_tree,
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

    session.total_samples += inserted
    db.commit()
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
    db.commit()
    db.refresh(finding)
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


@router.post("/import", response_model=FoldedProfileResponse)
def import_folded_profile(payload: FoldedImportRequest) -> FoldedProfileResponse:
    """Parse and validate a static folded-stack profile for Flame Graph rendering."""
    try:
        flame_tree = folded_text_to_flame_tree(payload.folded_text)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return FoldedProfileResponse(
        session_id=None,
        is_imported=True,
        total_samples=flame_tree["value"],
        folded_text=payload.folded_text.strip(),
        flame_tree=flame_tree,
    )
