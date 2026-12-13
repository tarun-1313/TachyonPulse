"""Website ORM model."""

from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.alert import Alert
    from app.models.monitoring_result import MonitoringResult
    from app.models.project import Project


class Website(Base):
    """Registered website or local application target for availability monitoring."""

    __tablename__ = "websites"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    url: Mapped[str] = mapped_column(String(512), nullable=False)
    # Supported target_type values: "public", "localhost", "local_network"
    target_type: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="public",
    )
    interval_seconds: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=60,
    )
    # Latest real check status: "pending", "online", "offline", "agent_offline"
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="pending",
    )
    last_status_code: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    last_response_time_ms: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    last_error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    last_checked_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    project: Mapped["Project"] = relationship(back_populates="websites")
    results: Mapped[List["MonitoringResult"]] = relationship(
        back_populates="website",
        cascade="all, delete-orphan",
    )
    alerts: Mapped[List["Alert"]] = relationship(
        back_populates="website",
        cascade="all, delete-orphan",
    )
