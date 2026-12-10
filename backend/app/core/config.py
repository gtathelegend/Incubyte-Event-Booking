from pydantic_settings import BaseSettings, SettingsConfigDict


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

    jwt_secret_key: str = "change-me-in-production-use-a-long-random-secret"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    cors_origins: list[str] = ["http://localhost:5173"]


settings = Settings()
