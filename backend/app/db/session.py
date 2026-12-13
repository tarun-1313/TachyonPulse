"""Database engine, session factory, and FastAPI dependency."""

import logging
from typing import Generator, Optional

from fastapi import HTTPException, status
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def _create_db_engine(database_url: str) -> Optional[Engine]:
    """Create a SQLAlchemy engine if a valid DATABASE_URL is provided."""
    if not database_url:
        logger.info("DATABASE_URL is not set; running without database connection.")
        return None
    try:
        connect_args = {}
        if database_url.startswith("sqlite"):
            connect_args["check_same_thread"] = False
        return create_engine(
            database_url,
            connect_args=connect_args,
            pool_pre_ping=not database_url.startswith("sqlite"),
            future=True,
        )
    except Exception as exc:
        logger.warning("Failed to initialize database engine: %s", exc)
        return None


settings = get_settings()
engine: Optional[Engine] = _create_db_engine(settings.DATABASE_URL)
SessionLocal: Optional[sessionmaker[Session]] = (
    sessionmaker(autocommit=False, autoflush=False, bind=engine)
    if engine is not None
    else None
)


def configure_database(database_url: str) -> None:
    """Reconfigure engine and SessionLocal (used by tests or runtime overrides)."""
    global engine, SessionLocal
    engine = _create_db_engine(database_url)
    SessionLocal = (
        sessionmaker(autocommit=False, autoflush=False, bind=engine)
        if engine is not None
        else None
    )


def get_db() -> Generator[Session, None, None]:
    """Yield a database session or raise 503 if database is not configured."""
    if SessionLocal is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is not configured. Set DATABASE_URL in your environment.",
        )

    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_connection() -> bool:
    """Safely check whether the configured database is reachable without raising."""
    if engine is None:
        return False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except SQLAlchemyError as exc:
        logger.warning("Database connection check failed: %s", exc)
        return False
