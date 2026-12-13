import json
from typing import Annotated

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_DEFAULT_DEV_JWT_SECRET = "change-me-in-production-use-a-long-random-secret"


def _normalize_postgres_url(value: str) -> str:
    """Normalize postgres:// and postgresql:// URLs to use the psycopg v3 driver."""
    if value.startswith("postgres://"):
        return f"postgresql+psycopg://{value.removeprefix('postgres://')}"
    if value.startswith("postgresql://"):
        return f"postgresql+psycopg://{value.removeprefix('postgresql://')}"
    return value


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
    def normalize_database_urls(cls, value: object) -> object:
        """Ensure PostgreSQL URLs use the psycopg v3 dialect."""
        if isinstance(value, str):
            stripped = value.strip()
            return _normalize_postgres_url(stripped) if stripped else None
        return value

    @property
    def migration_database_url(self) -> str:
        """Return the direct (unpooled) URL for Alembic when configured, else database_url."""
        return self.direct_database_url or self.database_url

    @model_validator(mode="after")
    def validate_production_secret(self) -> "Settings":
        """Reject insecure default or short JWT secrets when running in production."""
        if self.environment.lower() == "production" and (
            self.jwt_secret_key == _DEFAULT_DEV_JWT_SECRET or len(self.jwt_secret_key) < 32
        ):
            raise ValueError(
                "JWT_SECRET_KEY must be set to a strong secret (>= 32 chars) in production."
            )
        return self


settings = Settings()
