from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEFAULT_DEV_JWT_SECRET = "change-me-in-production-use-a-long-random-secret"


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    environment: str = "development"
    app_name: str = "Incubyte Event Booking API"
    api_v1_prefix: str = "/api"

    database_url: str = (
        "postgresql+psycopg://postgres:postgres_password@localhost:5432/event_booking"
    )
    test_database_url: str = (
        "postgresql+psycopg://postgres:postgres_password@localhost:5432/event_booking_test"
    )

    jwt_secret_key: str = _DEFAULT_DEV_JWT_SECRET
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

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
