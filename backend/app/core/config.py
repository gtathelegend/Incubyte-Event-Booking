import json
from typing import Annotated
from urllib.parse import urlparse

from pydantic import ValidationInfo, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_DEFAULT_DEV_JWT_SECRET = "change-me-in-production-use-a-long-random-secret"
_LOCAL_DB_HOSTS = {"localhost", "127.0.0.1", "::1", "0.0.0.0"}


def _normalize_postgres_url(value: str) -> str:
    """Normalize postgres:// and postgresql:// URLs to use the psycopg v3 driver."""
    if value.startswith("postgres://"):
        return f"postgresql+psycopg://{value.removeprefix('postgres://')}"
    if value.startswith("postgresql://"):
        return f"postgresql+psycopg://{value.removeprefix('postgresql://')}"
    return value


def _validate_production_db_url(url: str, var_name: str) -> None:
    """Ensure a production database URL is a non-local PostgreSQL URL without leaking it."""
    if not url:
        raise ValueError(f"{var_name} must be set when running in production.")

    parsed = urlparse(url)
    if parsed.scheme != "postgresql+psycopg":
        raise ValueError(f"{var_name} must use a valid PostgreSQL scheme in production.")

    host = (parsed.hostname or "").lower()
    if not host or host in _LOCAL_DB_HOSTS:
        raise ValueError(
            f"{var_name} must point to a remote database host (not localhost) in production."
        )


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=("../.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    environment: str = "development"
    app_name: str = "Incubyte Event Booking API"
    api_v1_prefix: str = "/api"

    database_url: str = (
        "postgresql+psycopg://postgres:postgres_password@localhost:5432/event_booking"
    )
    direct_database_url: str | None = None
    test_database_url: str = (
        "postgresql+psycopg://postgres:postgres_password@localhost:5432/event_booking_test"
    )

    jwt_secret_key: str = _DEFAULT_DEV_JWT_SECRET
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    cors_origins: Annotated[list[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> object:
        """Accept either a JSON array or a comma-separated string for CORS_ORIGINS."""
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                return json.loads(stripped)
            return [origin.strip().rstrip("/") for origin in stripped.split(",") if origin.strip()]
        return value

    @field_validator("database_url", "direct_database_url", "test_database_url", mode="before")
    @classmethod
    def normalize_database_urls(cls, value: object, info: ValidationInfo) -> object:
        """Ensure PostgreSQL URLs use the psycopg v3 dialect."""
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped and info.field_name == "direct_database_url":
                return None
            return _normalize_postgres_url(stripped)
        return value

    @property
    def migration_database_url(self) -> str:
        """Return the direct (unpooled) URL for Alembic when configured, else database_url."""
        return self.direct_database_url or self.database_url

    @model_validator(mode="after")
    def validate_production_settings(self) -> "Settings":
        """Reject insecure JWT secrets and local/empty database URLs in production."""
        if self.environment.lower() == "production":
            if self.jwt_secret_key == _DEFAULT_DEV_JWT_SECRET or len(self.jwt_secret_key) < 32:
                raise ValueError(
                    "JWT_SECRET_KEY must be set to a strong secret (>= 32 chars) in production."
                )
            _validate_production_db_url(self.database_url, "DATABASE_URL")
            if self.direct_database_url is not None:
                _validate_production_db_url(self.direct_database_url, "DIRECT_DATABASE_URL")
        return self


settings = Settings()
