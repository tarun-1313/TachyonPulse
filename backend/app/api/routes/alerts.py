"""Alerts management routes backed by the database."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.alert import Alert
from app.schemas.dashboard import AlertResponse
from app.services.monitor_service import utc_now

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.get("", response_model=List[AlertResponse])
def list_alerts(
    include_resolved: bool = True,
    severity: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
) -> List[Alert]:
    """List monitoring and profiling alerts with optional search and filtering."""
    query = db.query(Alert)
    if status_filter == "active" or not include_resolved:
        query = query.filter(Alert.is_resolved.is_(False))
    elif status_filter == "resolved":
        query = query.filter(Alert.is_resolved.is_(True))
    if severity and severity != "all":
        query = query.filter(Alert.severity == severity)
    if search and search.strip():
        pat = f"%{search.strip()}%"
        query = query.filter(Alert.title.ilike(pat) | Alert.message.ilike(pat))
    return query.order_by(Alert.created_at.desc()).limit(limit).all()


@router.post("/{alert_id}/resolve", response_model=AlertResponse)
def resolve_alert(alert_id: int, db: Session = Depends(get_db)) -> Alert:
    """Mark an active alert as resolved."""
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if alert is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found.",
        )

    alert.is_resolved = True
    alert.resolved_at = utc_now()
    db.commit()
    db.refresh(alert)
    return alert
