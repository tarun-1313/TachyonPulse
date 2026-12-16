"""Monitoring check result history ORM model."""

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.website import Website


class MonitoringResult(Base):
    """Individual HTTP check result recorded for a monitored website."""

    __tablename__ = "monitoring_results"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    website_id: Mapped[int] = mapped_column(
        ForeignKey("websites.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    is_online: Mapped[bool] = mapped_column(Boolean, nullable=False)
    status_detail: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="offline",
    )
    status_code: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    response_time_ms: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    checked_by: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="backend",
    )
    checked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    website: Mapped["Website"] = relationship(back_populates="results")
