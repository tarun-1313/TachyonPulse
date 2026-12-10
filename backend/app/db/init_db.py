"""Database schema initialization helper."""

import logging

from sqlalchemy.exc import SQLAlchemyError

from app.db.base import Base
from app.db.session import engine

# Import models so Base.metadata registers all tables before create_all.
from app.models import Agent, Project, Website  # noqa: F401

logger = logging.getLogger(__name__)


def init_db() -> bool:
    """Create database tables if PostgreSQL is configured and reachable."""
    if engine is None:
        logger.info("Skipping table creation because DATABASE_URL is not configured.")
        return False

    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables verified/created successfully.")
        return True
    except SQLAlchemyError as exc:
        logger.warning("Could not initialize database tables: %s", exc)
        return False
