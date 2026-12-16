"""Pydantic schemas for Website monitoring endpoints."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class WebsiteCreate(BaseModel):
    """Payload to register a new website or local target."""

    name: str = Field(..., min_length=2, max_length=120)
    url: str = Field(..., min_length=4, max_length=512)
    target_type: str = Field(default="public")
    interval_seconds: int = Field(default=60, ge=10, le=3600)


class WebsiteResponse(BaseModel):
    """Website representation returned to the frontend."""

    id: int
    name: str
    url: str
    target_type: str
    interval_seconds: int
    status: str
    last_status_code: Optional[int] = None
    last_response_time_ms: Optional[float] = None
    last_error: Optional[str] = None
    last_checked_at: Optional[datetime] = None
    availability_percent: Optional[float] = None
    total_checks: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class MonitoringResultResponse(BaseModel):
    """Individual check history entry."""

    id: int
    website_id: int
    is_online: bool
    status_detail: str = "offline"
    status_code: Optional[int] = None
    response_time_ms: Optional[float] = None
    error_message: Optional[str] = None
    checked_by: str
    checked_at: datetime

    model_config = {"from_attributes": True}
