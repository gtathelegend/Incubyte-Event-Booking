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


@pytest.mark.parametrize(
    "bad_url",
    [
        "",
        "   ",
        "postgresql+psycopg://u:p@localhost:5432/db",
        "postgresql+psycopg://u:p@127.0.0.1:5432/db",
        "postgresql+psycopg://u:p@[::1]:5432/db",
        "postgresql+psycopg://u:p@0.0.0.0:5432/db",
        "sqlite:///./local.db",
        "mysql://u:p@db.example.com/app",
    ],
)
def test_production_rejects_empty_local_or_invalid_database_url(
    monkeypatch: pytest.MonkeyPatch,
    bad_url: str,
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DIRECT_DATABASE_URL", raising=False)
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

    with pytest.raises(ValueError, match="DATABASE_URL"):
        Settings(
            _env_file=None,
            environment="production",
            jwt_secret_key="a-very-strong-random-production-secret-key-at-least-32-chars",
            database_url=bad_url,
        )


def test_production_rejects_missing_database_url_and_local_direct_url(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DIRECT_DATABASE_URL", raising=False)
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

    with pytest.raises(ValueError, match="DATABASE_URL"):
        Settings(
            _env_file=None,
            environment="production",
            jwt_secret_key="a-very-strong-random-production-secret-key-at-least-32-chars",
        )

    with pytest.raises(ValueError, match="DIRECT_DATABASE_URL"):
        Settings(
            _env_file=None,
            environment="production",
            jwt_secret_key="a-very-strong-random-production-secret-key-at-least-32-chars",
            database_url="postgres://u:p@ep-demo-pooler.neon.tech/neondb?sslmode=require",
            direct_database_url="postgresql+psycopg://u:p@127.0.0.1:5432/db",
        )


def test_production_accepts_remote_neon_urls_and_preserves_dev_test_fallbacks(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("DIRECT_DATABASE_URL", raising=False)
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

    prod = Settings(
        _env_file=None,
        environment="production",
        jwt_secret_key="a-very-strong-random-production-secret-key-at-least-32-chars",
        database_url="postgres://u:p@ep-demo-pooler.neon.tech/neondb?sslmode=require",
        direct_database_url="postgresql://u:p@ep-demo.neon.tech/neondb?sslmode=require",
    )
    assert prod.database_url.startswith("postgresql+psycopg://")
    assert prod.migration_database_url.startswith("postgresql+psycopg://")

    dev = Settings(_env_file=None, environment="development")
    test = Settings(_env_file=None, environment="test")
    assert "localhost" in dev.database_url
    assert "localhost" in test.test_database_url
