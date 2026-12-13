"""Pydantic schemas for Python monitoring & profiling agents."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class AgentRegisterRequest(BaseModel):
    """Payload sent by a local Python agent on startup/heartbeat."""

    name: str = Field(..., min_length=2, max_length=120)
    hostname: Optional[str] = Field(default=None, max_length=120)
    python_version: Optional[str] = Field(default=None, max_length=32)
    pid: Optional[int] = Field(default=None, ge=1)


class AgentMetricIngest(BaseModel):
    """Process profiling metrics sent by an authenticated Python agent."""

    agent_name: str = Field(..., min_length=2, max_length=120)
    cpu_percent: float = Field(..., ge=0.0, le=1000.0)
    memory_mb: float = Field(..., ge=0.0)
    thread_count: int = Field(default=1, ge=1)
    event_loop_delay_ms: Optional[float] = Field(default=None, ge=0.0)


class LocalCheckItem(BaseModel):
    """Single localhost/local-network check result reported by the local agent."""

    website_id: int
    is_online: bool
    status_code: Optional[int] = None
    response_time_ms: Optional[float] = None
    error_message: Optional[str] = None
    checked_at: Optional[datetime] = None


class LocalChecksBatch(BaseModel):
    """Batch of local monitoring results from an authenticated local agent."""

    agent_name: str = Field(..., min_length=2, max_length=120)
    results: List[LocalCheckItem]


class AgentMetricResponse(BaseModel):
    """Stored agent metric sample."""

    id: int
    agent_id: int
    cpu_percent: float
    memory_mb: float
    thread_count: int
    event_loop_delay_ms: Optional[float] = None
    recorded_at: datetime

    model_config = {"from_attributes": True}


class AgentResponse(BaseModel):
    """Agent status with latest telemetry snapshot."""

    id: int
    name: str
    hostname: Optional[str] = None
    python_version: Optional[str] = None
    pid: Optional[int] = None
    status: str
    last_seen_at: Optional[datetime] = None
    created_at: datetime
    latest_metric: Optional[AgentMetricResponse] = None

    model_config = {"from_attributes": True}
