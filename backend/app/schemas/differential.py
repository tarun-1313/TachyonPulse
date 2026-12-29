"""Pydantic schemas for Week 3 Differential Analysis snapshots and comparisons."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class SnapshotFunctionAggregate(BaseModel):
    """Normalized per-function sample aggregate stored inside a snapshot."""

    function_name: str
    filename: str
    line_number: int = 0
    module_name: Optional[str] = None
    sample_weight: float = Field(..., ge=0.0)
    cpu_weight: Optional[float] = Field(default=None, ge=0.0)
    wait_weight: Optional[float] = Field(default=None, ge=0.0)
    sample_category: Optional[str] = None
    normalized_share_pct: float = Field(..., ge=0.0)
    stack_context: Optional[str] = None


class SnapshotCreateRequest(BaseModel):
    """Create a profiling snapshot from an existing session or explicit sample list."""

    session_id: Optional[int] = None
    commit_label: str = Field(..., min_length=1, max_length=120)
    application_name: str = Field(default="TachyonPulse Target", min_length=1, max_length=160)
    sampling_frequency: float = Field(default=4.0, gt=0.0, le=10000.0)
    collection_duration: Optional[float] = Field(default=None, ge=0.0)
    profiling_mode: Optional[str] = None
    samples: Optional[List[SnapshotFunctionAggregate]] = None


class SnapshotResponse(BaseModel):
    """Snapshot metadata returned by list/get/create endpoints."""

    id: int
    session_id: Optional[int] = None
    commit_label: str
    application_name: str
    process_id: Optional[int] = None
    collection_start: datetime
    collection_end: datetime
    total_samples: int
    total_cpu_weight: float
    sampling_frequency: float
    collection_duration: float
    profiling_mode: str
    profile_location: Optional[str] = None
    function_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class SnapshotDetailResponse(SnapshotResponse):
    """Snapshot metadata including aggregated per-function weights."""

    functions: List[SnapshotFunctionAggregate] = Field(default_factory=list)


class CompareSnapshotsRequest(BaseModel):
    """Request payload to compare Commit A (baseline) vs Commit B (comparison)."""

    baseline_snapshot_id: int = Field(..., gt=0)
    comparison_snapshot_id: int = Field(..., gt=0)
    regression_threshold_pct: float = Field(default=5.0, ge=0.1, le=500.0)
    comparison_mode: str = Field(default="cpu")


class ComparisonResultItem(BaseModel):
    """Per-function regression/improvement row."""

    id: int
    function_name: str
    filename: str
    line_number: int
    module_name: Optional[str] = None
    baseline_weight: float
    comparison_weight: float
    baseline_share_pct: float
    comparison_share_pct: float
    baseline_est_ms: float = 0.0
    comparison_est_ms: float = 0.0
    absolute_difference: float
    percentage_change: Optional[float] = None
    classification: str
    stack_context: Optional[str] = None

    model_config = {"from_attributes": True}


class ComparisonSummary(BaseModel):
    """Aggregate counts & compatibility notes for a comparison."""

    total_functions: int
    regressed: int
    improved: int
    unchanged: int
    new_functions: int
    removed_functions: int
    warnings: List[str] = Field(default_factory=list)


class ComparisonResponse(BaseModel):
    """Full comparison response with summary and sorted function results."""

    id: int
    baseline_snapshot_id: int
    comparison_snapshot_id: int
    baseline_commit_label: str
    comparison_commit_label: str
    regression_threshold_pct: float
    comparison_mode: str = "cpu"
    comparison_status: str
    summary: ComparisonSummary
    results: List[ComparisonResultItem]
    created_at: datetime
