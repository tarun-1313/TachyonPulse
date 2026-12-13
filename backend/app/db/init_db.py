"""Database schema initialization helper."""

import logging

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.base import Base
import app.db.session as db_session
from app.models import (  # noqa: F401
    Agent,
    AgentMetric,
    Alert,
    MonitoringResult,
    Project,
    Website,
)

logger = logging.getLogger(__name__)


def init_db() -> bool:
    """Create database tables if a database engine is configured and reachable."""
    if db_session.engine is None:
        logger.info("Skipping table creation because DATABASE_URL is not configured.")
        return False

    try:
        Base.metadata.create_all(bind=db_session.engine)
        logger.info("Database tables verified/created successfully.")
        return True
    except SQLAlchemyError as exc:
        logger.warning("Could not initialize database tables: %s", exc)
        return False


def ensure_default_project(db: Session) -> Project:
    """Return the default workspace project, creating it if absent."""
    project = db.query(Project).order_by(Project.id.asc()).first()
    if project is None:
        project = Project(
            name="Default Workspace",
            description="Default TachyonPulse monitoring workspace.",
        )
        db.add(project)
        db.commit()
        db.refresh(project)
    return project
