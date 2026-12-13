"""Alerts management routes backed by the database."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.alert import Alert
from app.schemas.dashboard import AlertResponse
from app.services.monitor_service import utc_now

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.get("", response_model=List[AlertResponse])
def list_alerts(
    include_resolved: bool = True,
    db: Session = Depends(get_db),
) -> List[Alert]:
    """List monitoring and profiling alerts from the database."""
    query = db.query(Alert)
    if not include_resolved:
        query = query.filter(Alert.is_resolved.is_(False))
    return query.order_by(Alert.created_at.desc()).limit(100).all()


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
