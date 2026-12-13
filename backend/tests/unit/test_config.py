import pytest
from sqlalchemy.pool import NullPool, QueuePool

from app.core.config import Settings
from app.db.session import create_db_engine


def test_database_urls_normalize_postgres_schemes_to_psycopg(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DIRECT_DATABASE_URL", raising=False)

    settings = Settings(
        _env_file=None,
        database_url="postgres://user:pass@ep-demo-pooler.neon.tech/neondb?sslmode=require",
        direct_database_url="postgresql://user:pass@ep-demo.neon.tech/neondb?sslmode=require",
        test_database_url="postgresql+psycopg://postgres:pw@localhost:5432/event_booking_test",
    )

    assert settings.database_url == (
        "postgresql+psycopg://user:pass@ep-demo-pooler.neon.tech/neondb?sslmode=require"
    )
    assert settings.direct_database_url == (
        "postgresql+psycopg://user:pass@ep-demo.neon.tech/neondb?sslmode=require"
    )
    assert settings.test_database_url == (
        "postgresql+psycopg://postgres:pw@localhost:5432/event_booking_test"
    )
    assert settings.migration_database_url == settings.direct_database_url


def test_migration_database_url_falls_back_to_database_url(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DIRECT_DATABASE_URL", raising=False)

    settings = Settings(
        _env_file=None,
        database_url="postgresql+psycopg://postgres:pw@localhost:5432/event_booking",
    )

    assert settings.direct_database_url is None
    assert settings.migration_database_url == settings.database_url


def test_create_db_engine_uses_null_pool_in_production(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    prod = Settings(
        _env_file=None,
        environment="production",
        jwt_secret_key="a-very-strong-random-production-secret-key-at-least-32-chars",
        database_url="postgresql+psycopg://user:pw@ep-demo-pooler.neon.tech/neondb?sslmode=require",
    )
    dev = Settings(
        _env_file=None,
        environment="development",
        database_url="postgresql+psycopg://postgres:pw@localhost:5432/event_booking",
    )

    prod_engine = create_db_engine(prod)
    dev_engine = create_db_engine(dev)
    try:
        assert isinstance(prod_engine.pool, NullPool)
        assert isinstance(dev_engine.pool, QueuePool)
    finally:
        prod_engine.dispose()
        dev_engine.dispose()


def test_cors_origins_accepts_comma_separated_and_json_formats(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv(
        "CORS_ORIGINS",
        "https://event-booking.vedaangsharma.in, http://localhost:5173",
    )
    s_csv = Settings(_env_file=None)
    assert s_csv.cors_origins == [
        "https://event-booking.vedaangsharma.in",
        "http://localhost:5173",
    ]

    monkeypatch.setenv("CORS_ORIGINS", '["https://app.example.com"]')
    s_json = Settings(_env_file=None)
    assert s_json.cors_origins == ["https://app.example.com"]
