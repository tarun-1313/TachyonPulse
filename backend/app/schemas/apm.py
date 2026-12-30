"""Pydantic schemas for TachyonPulse Advanced APM (Service Map, Tracing, Incidents, Recommendations)."""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Phase 1: Application Service Map
# ---------------------------------------------------------------------------


class ServiceNodeResponse(BaseModel):
    id: int
    service_key: str
    name: str
    service_type: str
    agent_id: Optional[int] = None
    health_status: str
    request_count: int
    error_count: int
    error_rate_pct: float = 0.0
    avg_response_ms: float
    last_observed_at: datetime

    model_config = {"from_attributes": True}


class ServiceDependencyResponse(BaseModel):
    id: int
    source_service_id: int
    target_service_id: int
    source_name: str
    target_name: str
    protocol: str
    request_count: int
    error_count: int
    avg_response_ms: float
    last_observed_at: datetime


class ServiceMapResponse(BaseModel):
    nodes: List[ServiceNodeResponse]
    edges: List[ServiceDependencyResponse]


# ---------------------------------------------------------------------------
# Phase 2: Distributed Request Tracing
# ---------------------------------------------------------------------------


class SpanIngestItem(BaseModel):
    span_id: str = Field(..., min_length=4, max_length=32)
    parent_span_id: Optional[str] = Field(default=None, max_length=32)
    service_name: str = Field(..., min_length=1, max_length=160)
    service_type: str = Field(default="python_app", max_length=32)
    operation_name: str = Field(..., min_length=1, max_length=240)
    span_kind: str = Field(default="internal", max_length=32)
    status: str = Field(default="ok", max_length=16)
    error_message: Optional[str] = None
    filename: Optional[str] = None
    line_number: int = 0
    start_offset_ms: float = Field(default=0.0, ge=0.0)
    duration_ms: float = Field(..., ge=0.0)
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None
    attributes: Dict[str, Any] = Field(default_factory=dict)


class TraceIngestRequest(BaseModel):
    agent_name: Optional[str] = Field(default=None, max_length=120)
    trace_id: str = Field(..., min_length=8, max_length=64)
    service_name: str = Field(..., min_length=1, max_length=160)
    root_operation: str = Field(..., min_length=1, max_length=240)
    http_method: Optional[str] = Field(default=None, max_length=16)
    http_route: Optional[str] = Field(default=None, max_length=240)
    status_code: Optional[int] = None
    duration_ms: float = Field(..., ge=0.0)
    has_error: bool = False
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None
    spans: List[SpanIngestItem] = Field(..., min_length=1)


class SpanResponse(BaseModel):
    id: int
    trace_id: str
    span_id: str
    parent_span_id: Optional[str] = None
    service_id: Optional[int] = None
    service_name: str
    operation_name: str
    span_kind: str
    status: str
    error_message: Optional[str] = None
    filename: Optional[str] = None
    line_number: int
    start_offset_ms: float
    duration_ms: float
    started_at: datetime
    ended_at: datetime
    attributes: Dict[str, Any] = Field(default_factory=dict)


class TraceSummaryResponse(BaseModel):
    id: int
    trace_id: str
    service_id: Optional[int] = None
    agent_id: Optional[int] = None
    root_operation: str
    http_method: Optional[str] = None
    http_route: Optional[str] = None
    status_code: Optional[int] = None
    duration_ms: float
    has_error: bool
    error_message: Optional[str] = None
    span_count: int = 0
    started_at: datetime
    ended_at: datetime

    model_config = {"from_attributes": True}


class TraceDetailResponse(TraceSummaryResponse):
    spans: List[SpanResponse] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Phase 3: Intelligent Alerts & Incident Management
# ---------------------------------------------------------------------------


class AlertRuleCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    metric: str = Field(..., min_length=2, max_length=64)
    operator: str = Field(default="gt")
    threshold: float
    evaluation_seconds: int = Field(default=30, ge=5, le=86400)
    severity: str = Field(default="warning")
    notify_in_app: bool = True
    notify_email: bool = False
    notify_webhook: bool = False
    email_to: Optional[str] = None
    webhook_url: Optional[str] = None
    enabled: bool = True


class AlertRuleUpdate(BaseModel):
    enabled: Optional[bool] = None
    threshold: Optional[float] = None
    severity: Optional[str] = None
    notify_in_app: Optional[bool] = None
    notify_email: Optional[bool] = None
    notify_webhook: Optional[bool] = None


class AlertRuleResponse(BaseModel):
    id: int
    name: str
    metric: str
    operator: str
    threshold: float
    evaluation_seconds: int
    severity: str
    notify_in_app: bool
    notify_email: bool
    notify_webhook: bool
    email_to: Optional[str] = None
    webhook_url: Optional[str] = None
    enabled: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class IncidentEventResponse(BaseModel):
    id: int
    incident_id: int
    event_type: str
    actor: str
    message: str
    created_at: datetime

    model_config = {"from_attributes": True}


class IncidentResponse(BaseModel):
    id: int
    rule_id: Optional[int] = None
    service_id: Optional[int] = None
    agent_id: Optional[int] = None
    website_id: Optional[int] = None
    title: str
    description: str
    severity: str
    affected_app: str
    triggered_metric: str
    metric_value: float
    status: str
    occurrence_count: int
    first_detected_at: datetime
    last_updated_at: datetime
    resolved_at: Optional[datetime] = None
    events: List[IncidentEventResponse] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class IncidentNoteRequest(BaseModel):
    actor: str = Field(default="developer", min_length=1, max_length=120)
    message: str = Field(..., min_length=1, max_length=2000)


class IncidentStatusRequest(BaseModel):
    status: str
    actor: str = Field(default="developer", min_length=1, max_length=120)
    note: Optional[str] = None


# ---------------------------------------------------------------------------
# Phase 4: AI-Powered Performance Recommendations
# ---------------------------------------------------------------------------


class RecommendationResponse(BaseModel):
    id: int
    category: str
    severity: str
    title: str
    summary: str
    affected_function: Optional[str] = None
    filename: Optional[str] = None
    line_number: int
    trace_id: Optional[str] = None
    service_id: Optional[int] = None
    evidence: Dict[str, Any] = Field(default_factory=dict)
    investigation_steps: List[str] = Field(default_factory=list)
    confidence: str
    finding_type: str
    status: str
    created_at: datetime
    updated_at: datetime


class RecommendationStatusRequest(BaseModel):
    status: str  # active | reviewed | dismissed
