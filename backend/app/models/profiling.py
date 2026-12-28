"""PostgreSQL ORM models for Week 2 profiling sessions, stack samples, flamegraphs, and blocking findings."""

from datetime import datetime
from typing import List, Optional

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class ProfilingSession(Base):
    """Represents a bounded profiling session on a target Python process."""

    __tablename__ = "profiling_sessions"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    agent_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("agents.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    process_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    profiling_mode: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="async_aware",
    )
    start_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    end_time: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="running",
    )
    total_samples: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    diagnostic_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    samples: Mapped[List["StackSample"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
    )
    profiles: Mapped[List["FlamegraphProfile"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
    )


class StackSample(Base):
    """Normalized OS thread or async coroutine await-chain sample."""

    __tablename__ = "stack_samples"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(
        ForeignKey("profiling_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    thread_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    task_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    stack_type: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="os_thread",
    )
    function_name: Mapped[str] = mapped_column(String(200), nullable=False)
    filename: Mapped[str] = mapped_column(String(512), nullable=False)
    line_number: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    call_stack: Mapped[str] = mapped_column(Text, nullable=False)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    session: Mapped["ProfilingSession"] = relationship(back_populates="samples")


class FlamegraphProfile(Base):
    """Metadata pointing to a generated folded-stack profile file."""

    __tablename__ = "flamegraph_profiles"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(
        ForeignKey("profiling_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    profile_format: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="folded",
    )
    profile_location: Mapped[str] = mapped_column(String(512), nullable=False)
    total_samples: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    session: Mapped["ProfilingSession"] = relationship(back_populates="profiles")


class BlockingFinding(Base):
    """Detected synchronous blocking call inside an asynchronous event loop."""

    __tablename__ = "blocking_findings"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    session_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("profiling_sessions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    agent_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("agents.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    process_id: Mapped[int] = mapped_column(Integer, nullable=False)
    route: Mapped[Optional[str]] = mapped_column(String(256), nullable=True)
    function_name: Mapped[str] = mapped_column(String(200), nullable=False)
    blocking_call: Mapped[str] = mapped_column(String(200), nullable=False)
    filename: Mapped[str] = mapped_column(String(512), nullable=False)
    line_number: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    observed_delay_ms: Mapped[float] = mapped_column(Float, nullable=False)
    severity: Mapped[str] = mapped_column(String(32), nullable=False, default="warning")
    stack_trace: Mapped[str] = mapped_column(Text, nullable=False)
    detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )


class ProfilingSnapshot(Base):
    """Saved profiling snapshot for Week 3 Differential Analysis (Commit A vs Commit B)."""

    __tablename__ = "profiling_snapshots"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    session_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("profiling_sessions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    commit_label: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    application_name: Mapped[str] = mapped_column(
        String(160), nullable=False, default="TachyonPulse Target"
    )
    process_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    collection_start: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    collection_end: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    total_samples: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_cpu_weight: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    sampling_frequency: Mapped[float] = mapped_column(Float, nullable=False, default=4.0)
    collection_duration: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    profiling_mode: Mapped[str] = mapped_column(
        String(32), nullable=False, default="async_aware"
    )
    profile_location: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    aggregated_functions_json: Mapped[str] = mapped_column(
        Text, nullable=False, default="[]"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )


class ProfilingComparison(Base):
    """Persisted comparison run between a baseline (Commit A) and target (Commit B) snapshot."""

    __tablename__ = "profiling_comparisons"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    baseline_snapshot_id: Mapped[int] = mapped_column(
        ForeignKey("profiling_snapshots.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    comparison_snapshot_id: Mapped[int] = mapped_column(
        ForeignKey("profiling_snapshots.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    regression_threshold_pct: Mapped[float] = mapped_column(
        Float, nullable=False, default=5.0
    )
    comparison_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="completed"
    )
    result_summary: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    results: Mapped[List["ProfilingComparisonResult"]] = relationship(
        back_populates="comparison",
        cascade="all, delete-orphan",
    )


class ProfilingComparisonResult(Base):
    """Per-function differential comparison result row."""

    __tablename__ = "profiling_comparison_results"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    comparison_id: Mapped[int] = mapped_column(
        ForeignKey("profiling_comparisons.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    function_name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    filename: Mapped[str] = mapped_column(String(512), nullable=False)
    line_number: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    module_name: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    baseline_weight: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    comparison_weight: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    baseline_share_pct: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    comparison_share_pct: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    absolute_difference: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    percentage_change: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    classification: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    stack_context: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    comparison: Mapped["ProfilingComparison"] = relationship(back_populates="results")
