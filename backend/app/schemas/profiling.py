"""Pydantic schemas for Week 2 profiling sessions, folded stacks, and blocking findings."""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class SessionStartRequest(BaseModel):
    """Payload to start a profiling session."""

    agent_id: Optional[int] = None
    process_id: Optional[int] = None
    profiling_mode: str = Field(default="async_aware")


class ProfilingSessionResponse(BaseModel):
    """Profiling session metadata with summary counts."""

    id: int
    agent_id: Optional[int] = None
    process_id: Optional[int] = None
    profiling_mode: str
    start_time: datetime
    end_time: Optional[datetime] = None
    status: str
    total_samples: int
    thread_count: int = 0
    task_count: int = 0
    profile_location: Optional[str] = None
    diagnostic_message: Optional[str] = None

    model_config = {"from_attributes": True}


class SessionDiagnosticRequest(BaseModel):
    """Diagnostic failure message reported by an agent for a profiling session."""

    diagnostic_message: str = Field(..., min_length=1)
    mark_failed: bool = True


class FrameItem(BaseModel):
    """Single stack frame metadata."""

    function_name: str
    filename: str
    line_number: int = 0
    is_suspended: Optional[bool] = None


class StackSampleItem(BaseModel):
    """Normalized thread or async task sample from an agent."""

    stack_type: str = Field(default="os_thread")
    thread_id: Optional[str] = None
    thread_name: Optional[str] = None
    task_name: Optional[str] = None
    task_state: Optional[str] = None
    function_name: str
    filename: str
    line_number: int = 0
    frames: List[FrameItem]
    timestamp: Optional[datetime] = None


class StackSamplesBatch(BaseModel):
    """Batch of normalized stack samples ingested from an authenticated agent."""

    agent_name: str = Field(..., min_length=2, max_length=120)
    session_id: Optional[int] = None
    process_id: Optional[int] = None
    profiling_mode: str = Field(default="async_aware")
    samples: List[StackSampleItem]


class FoldedProfileResponse(BaseModel):
    """Folded stack text + d3-flame-graph JSON tree."""

    session_id: Optional[int] = None
    is_imported: bool = False
    total_samples: int
    folded_text: str
    flame_tree: Dict[str, Any]


class FoldedImportRequest(BaseModel):
    """Static folded stack profile text to parse and render."""

    folded_text: str = Field(..., min_length=1)


class BlockingFindingIngest(BaseModel):
    """Blocking call finding reported by the profiler."""

    agent_name: str = Field(..., min_length=2, max_length=120)
    session_id: Optional[int] = None
    process_id: int
    route: Optional[str] = None
    function_name: str
    blocking_call: str
    filename: str
    line_number: int = 0
    observed_delay_ms: float = Field(..., ge=0.0)
    severity: str = Field(default="warning")
    stack_trace: List[str]
    detected_at: Optional[datetime] = None


class BlockingFindingResponse(BaseModel):
    """Persisted blocking call finding returned to the UI."""

    id: int
    session_id: Optional[int] = None
    agent_id: Optional[int] = None
    process_id: int
    route: Optional[str] = None
    function_name: str
    blocking_call: str
    filename: str
    line_number: int
    observed_delay_ms: float
    severity: str
    stack_trace: str
    detected_at: datetime

    model_config = {"from_attributes": True}
