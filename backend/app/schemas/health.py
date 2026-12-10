"""Health and root endpoint response schemas."""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Response model for GET /api/v1/health."""

    status: str
    application: str
    version: str


class RootResponse(BaseModel):
    """Response model for GET /."""

    message: str
    application: str
    version: str
    docs_url: str
