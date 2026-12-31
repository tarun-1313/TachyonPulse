"""Pydantic schemas for Dashboard summary, charts, reports, and alerts."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class DashboardSummary(BaseModel):
    """Aggregated real metrics for the Overview page."""

    total_websites: int
    websites_online: int
    websites_offline: int
    avg_response_time_ms: Optional[float] = None
    connected_agents: int
    total_agents: int
    active_alerts: int
    open_incidents: int = 0
    database_connected: bool


class ResponseTimePoint(BaseModel):
    """Single point for response time line chart."""

    time: str
    ms: float
    website_name: str


class AvailabilityPoint(BaseModel):
    """Daily availability bar chart point."""

    day: str
    uptime: float
    checks: int


class ActivityItem(BaseModel):
    """Real recent event derived from monitoring checks and alerts."""

    id: str
    title: str
    detail: str
    time: datetime
    type: str


class DashboardCharts(BaseModel):
    """Real chart series and activity feed."""

    response_time_series: List[ResponseTimePoint]
    availability_history: List[AvailabilityPoint]
    recent_activity: List[ActivityItem]


class AlertResponse(BaseModel):
    """Persisted alert record."""

    id: int
    website_id: Optional[int] = None
    agent_id: Optional[int] = None
    severity: str
    title: str
    message: str
    is_resolved: bool
    created_at: datetime
    resolved_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class WebsiteReportRow(BaseModel):
    """Aggregated report row per monitored website."""

    website_id: int
    name: str
    url: str
    target_type: str
    status: str
    total_checks: int
    online_checks: int
    failed_checks: int = 0
    availability_percent: Optional[float] = None
    avg_response_time_ms: Optional[float] = None
    min_response_time_ms: Optional[float] = None
    max_response_time_ms: Optional[float] = None
    last_checked_at: Optional[datetime] = None
