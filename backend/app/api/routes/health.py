"""Health check endpoints."""

from fastapi import APIRouter, status

from app.core.config import get_settings
from app.schemas.health import HealthResponse

router = APIRouter()


@router.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="Backend health check",
    description="Returns service health without requiring a PostgreSQL connection.",
)
def health_check() -> HealthResponse:
    """Verify that the TachyonPulse API is running."""
    settings = get_settings()
    return HealthResponse(
        status="healthy",
        application=settings.APP_NAME,
        version=settings.APP_VERSION,
    )
