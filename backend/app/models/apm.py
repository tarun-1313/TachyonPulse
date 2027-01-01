"""PostgreSQL/SQLAlchemy ORM models for TachyonPulse Advanced APM (Service Map, Tracing, Incidents, Recommendations)."""

from datetime import datetime
from typing import List, Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class ApmService(Base):
    """Observed application, endpoint group, database, or external HTTP dependency."""

    __tablename__ = "apm_services"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    service_key: Mapped[str] = mapped_column(String(200), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    service_type: Mapped[str] = mapped_column(
        String(32), nullable=False, default="python_app"
    )  # python_app | api_endpoint | database | external_http | website
    agent_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("agents.id", ondelete="SET NULL"), nullable=True, index=True
    )
    health_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="healthy"
    )  # healthy | degraded | unhealthy | disconnected
    request_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    error_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    avg_response_ms: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    last_observed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class ServiceDependency(Base):
    """Directed communication edge between two observed services."""

    __tablename__ = "service_dependencies"
    __table_args__ = (
        UniqueConstraint(
            "source_service_id",
            "target_service_id",
            "protocol",
            name="uq_service_dep_edge",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    source_service_id: Mapped[int] = mapped_column(
        ForeignKey("apm_services.id", ondelete="CASCADE"), nullable=False, index=True
    )
    target_service_id: Mapped[int] = mapped_column(
        ForeignKey("apm_services.id", ondelete="CASCADE"), nullable=False, index=True
    )
    protocol: Mapped[str] = mapped_column(String(32), nullable=False, default="HTTP")
    request_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    error_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    avg_response_ms: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    last_observed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class Trace(Base):
    """Distributed request trace root record."""

    __tablename__ = "apm_traces"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    trace_id: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    service_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("apm_services.id", ondelete="SET NULL"), nullable=True, index=True
    )
    agent_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("agents.id", ondelete="SET NULL"), nullable=True, index=True
    )
    root_operation: Mapped[str] = mapped_column(String(240), nullable=False)
    http_method: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    http_route: Mapped[Optional[str]] = mapped_column(String(240), nullable=True, index=True)
    status_code: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    duration_ms: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    has_error: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    ended_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    spans: Mapped[List["Span"]] = relationship(
        back_populates="trace", cascade="all, delete-orphan"
    )


class Span(Base):
    """Individual timed span within a distributed trace."""

    __tablename__ = "apm_spans"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    trace_id: Mapped[str] = mapped_column(
        ForeignKey("apm_traces.trace_id", ondelete="CASCADE"), nullable=False, index=True
    )
    span_id: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    parent_span_id: Mapped[Optional[str]] = mapped_column(String(32), nullable=True, index=True)
    service_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("apm_services.id", ondelete="SET NULL"), nullable=True, index=True
    )
    service_name: Mapped[str] = mapped_column(String(160), nullable=False)
    operation_name: Mapped[str] = mapped_column(String(240), nullable=False)
    span_kind: Mapped[str] = mapped_column(
        String(32), nullable=False, default="internal"
    )  # server | client | db | internal
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="ok")
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    filename: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    line_number: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    start_offset_ms: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    duration_ms: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    ended_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    attributes_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")

    trace: Mapped["Trace"] = relationship(back_populates="spans")


class AlertRule(Base):
    """Configurable intelligent alert rule."""

    __tablename__ = "alert_rules"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    metric: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    operator: Mapped[str] = mapped_column(String(8), nullable=False, default="gt")
    threshold: Mapped[float] = mapped_column(Float, nullable=False)
    evaluation_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    severity: Mapped[str] = mapped_column(String(32), nullable=False, default="warning")
    notify_in_app: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    notify_email: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    notify_webhook: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    email_to: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    webhook_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class Incident(Base):
    """Grouped incident created by intelligent alert evaluation."""

    __tablename__ = "incidents"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    rule_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("alert_rules.id", ondelete="SET NULL"), nullable=True, index=True
    )
    service_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("apm_services.id", ondelete="SET NULL"), nullable=True, index=True
    )
    agent_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("agents.id", ondelete="SET NULL"), nullable=True, index=True
    )
    website_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("websites.id", ondelete="SET NULL"), nullable=True, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(32), nullable=False, default="warning")
    affected_app: Mapped[str] = mapped_column(String(160), nullable=False)
    triggered_metric: Mapped[str] = mapped_column(String(64), nullable=False)
    metric_value: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="open", index=True
    )  # open | acknowledged | resolved | suppressed
    occurrence_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    dedup_key: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    first_detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    last_updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    events: Mapped[List["IncidentEvent"]] = relationship(
        back_populates="incident", cascade="all, delete-orphan"
    )


class IncidentEvent(Base):
    """Timeline entry (trigger, group, status change, investigation note) for an Incident."""

    __tablename__ = "incident_events"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(
        ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    event_type: Mapped[str] = mapped_column(String(32), nullable=False)
    actor: Mapped[str] = mapped_column(String(120), nullable=False, default="system")
    message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    incident: Mapped["Incident"] = relationship(back_populates="events")


class PerformanceRecommendation(Base):
    """Evidence-backed performance recommendation generated from real telemetry."""

    __tablename__ = "performance_recommendations"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    severity: Mapped[str] = mapped_column(String(32), nullable=False, default="warning")
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    affected_function: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    filename: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    line_number: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    trace_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    service_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("apm_services.id", ondelete="SET NULL"), nullable=True, index=True
    )
    evidence_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    investigation_steps_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    confidence: Mapped[str] = mapped_column(String(32), nullable=False, default="observed")
    finding_type: Mapped[str] = mapped_column(
        String(32), nullable=False, default="confirmed"
    )  # confirmed | hypothesis
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="active", index=True
    )  # active | reviewed | dismissed
    dedup_key: Mapped[str] = mapped_column(String(240), unique=True, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class HungProcessSnapshot(Base):
    """One-shot diagnostic thread & coroutine snapshot captured on qualifying health-check timeouts."""

    __tablename__ = "hung_process_snapshots"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    incident_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("incidents.id", ondelete="SET NULL"), nullable=True, index=True
    )
    agent_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("agents.id", ondelete="SET NULL"), nullable=True, index=True
    )
    website_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("websites.id", ondelete="SET NULL"), nullable=True, index=True
    )
    application_name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    process_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    trigger_reason: Mapped[str] = mapped_column(String(240), nullable=False)
    dedup_key: Mapped[str] = mapped_column(String(240), nullable=False, index=True)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="pending", index=True
    )  # pending | captured | failed | recovered
    triggered_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    captured_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    recovered_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    collection_duration_ms: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    thread_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    coroutine_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    threads_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    coroutines_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    metadata_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
