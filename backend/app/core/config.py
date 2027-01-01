"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List, Optional, Union

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict
from typing_extensions import Annotated

# Resolve repository root .env if present
ROOT_ENV_PATH = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    """Centralized settings for the TachyonPulse backend."""

    APP_NAME: str = "TachyonPulse"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str = ""
    SECRET_KEY: str = "dev-only-placeholder-change-in-production"
    AGENT_API_KEY: str = "tachyon-dev-agent-key"
    MONITOR_TICK_SECONDS: int = 10
    AGENT_OFFLINE_THRESHOLD_SECONDS: int = 30
    ENABLE_BACKGROUND_MONITOR: bool = True
    FIREBASE_AUTH_REQUIRED: bool = False
    FIREBASE_PROJECT_ID: Optional[str] = None

    CORS_ORIGINS: Annotated[List[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    model_config = SettingsConfigDict(
        env_file=str(ROOT_ENV_PATH) if ROOT_ENV_PATH.exists() else ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> List[str]:
        """Support comma-separated CORS_ORIGINS strings from .env files."""
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        if isinstance(value, list):
            return value
        return ["http://localhost:5173", "http://127.0.0.1:5173"]


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
