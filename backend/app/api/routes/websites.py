"""Website monitoring CRUD and check trigger routes."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.init_db import ensure_default_project
from app.db.session import get_db
from app.models.agent import Agent
from app.models.monitoring_result import MonitoringResult
from app.models.website import Website
from app.schemas.website import (
    MonitoringResultResponse,
    WebsiteCreate,
    WebsiteResponse,
)
from app.services.monitor_service import (
    check_public_website,
    refresh_agent_connection_states,
)
from app.utils.ssrf import validate_target_url

router = APIRouter(prefix="/websites", tags=["Websites"])


def _build_website_response(db: Session, website: Website) -> WebsiteResponse:
    """Attach computed availability percentage and check count to a Website."""
    results = (
        db.query(MonitoringResult)
        .filter(
            MonitoringResult.website_id == website.id,
            MonitoringResult.status_detail != "ssrf_blocked",
        )
        .all()
    )
    total = len(results)
    availability = (
        round((sum(1 for r in results if r.is_online) / total) * 100.0, 2)
        if total > 0
        else None
    )
    return WebsiteResponse(
        id=website.id,
        name=website.name,
        url=website.url,
        target_type=website.target_type,
        interval_seconds=website.interval_seconds,
        status=website.status,
        last_status_code=website.last_status_code,
        last_response_time_ms=website.last_response_time_ms,
        last_error=website.last_error,
        last_checked_at=website.last_checked_at,
        availability_percent=availability,
        total_checks=total,
        created_at=website.created_at,
    )


@router.get("", response_model=List[WebsiteResponse])
def list_websites(db: Session = Depends(get_db)) -> List[WebsiteResponse]:
    """List all registered monitoring targets from the database."""
    websites = db.query(Website).order_by(Website.created_at.desc()).all()
    return [_build_website_response(db, site) for site in websites]


@router.post("", response_model=WebsiteResponse, status_code=status.HTTP_201_CREATED)
async def create_website(
    payload: WebsiteCreate,
    db: Session = Depends(get_db),
) -> WebsiteResponse:
    """Validate, persist, and immediately check a new monitoring target."""
    try:
        validated_url = validate_target_url(payload.url, payload.target_type)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    project = ensure_default_project(db)
    if payload.target_type == "public":
        initial_status = "pending"
        initial_error = None
    else:
        refresh_agent_connection_states(db)
        has_connected_agent = (
            db.query(Agent).filter(Agent.status == "connected").count() > 0
        )
        initial_status = "pending" if has_connected_agent else "agent_offline"
        initial_error = (
            "Awaiting next local monitoring agent check."
            if has_connected_agent
            else "Local monitoring agent is offline."
        )

    website = Website(
        project_id=project.id,
        name=payload.name.strip(),
        url=validated_url,
        target_type=payload.target_type,
        interval_seconds=payload.interval_seconds,
        status=initial_status,
        last_error=initial_error,
    )
    db.add(website)
    db.commit()
    db.refresh(website)

    # Immediately execute a real HTTP check for public targets
    if website.target_type == "public":
        await check_public_website(db, website)

    return _build_website_response(db, website)


@router.post("/{website_id}/check", response_model=WebsiteResponse)
async def trigger_website_check(
    website_id: int,
    db: Session = Depends(get_db),
) -> WebsiteResponse:
    """Trigger an immediate real HTTP check for a public website."""
    website = db.query(Website).filter(Website.id == website_id).first()
    if website is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Website not found.",
        )

    if website.target_type != "public":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Localhost and local network targets cannot be checked directly "
                "by the backend; they are checked by the authenticated local agent."
            ),
        )

    await check_public_website(db, website)
    return _build_website_response(db, website)


@router.get("/{website_id}/history", response_model=List[MonitoringResultResponse])
def get_website_history(
    website_id: int,
    limit: int = 50,
    db: Session = Depends(get_db),
) -> List[MonitoringResult]:
    """Return recent monitoring check history for a specific website."""
    website = db.query(Website).filter(Website.id == website_id).first()
    if website is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Website not found.",
        )

    return (
        db.query(MonitoringResult)
        .filter(MonitoringResult.website_id == website_id)
        .order_by(MonitoringResult.checked_at.desc())
        .limit(min(max(limit, 1), 200))
        .all()
    )


@router.delete("/{website_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_website(website_id: int, db: Session = Depends(get_db)) -> None:
    """Delete a monitored website and its associated history/alerts."""
    website = db.query(Website).filter(Website.id == website_id).first()
    if website is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Website not found.",
        )

    db.delete(website)
    db.commit()
