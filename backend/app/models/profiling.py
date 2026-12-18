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
