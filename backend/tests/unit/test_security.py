from datetime import timedelta

import jwt
import pytest

from app.core.config import Settings, settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_password_produces_non_plaintext_hash() -> None:
    raw = "StrongPass!123"
    hashed = hash_password(raw)

    assert hashed != raw
    assert len(hashed) > 20
    assert verify_password(raw, hashed) is True
    assert verify_password("WrongPass!123", hashed) is False


def test_create_and_decode_access_token_contains_subject_and_exp() -> None:
    token = create_access_token(subject="user-uuid-123", role="user")
    payload = decode_access_token(token)

    assert payload["sub"] == "user-uuid-123"
    assert payload["role"] == "user"
    assert "exp" in payload


def test_decode_expired_token_raises_error() -> None:
    token = create_access_token(
        subject="user-uuid-123",
        role="user",
        expires_delta=timedelta(seconds=-5),
    )
    with pytest.raises(jwt.ExpiredSignatureError):
        decode_access_token(token)


def test_decode_invalid_token_raises_error() -> None:
    invalid_token = jwt.encode(
        {"sub": "user-uuid-123"},
        "wrong-secret",
        algorithm=settings.jwt_algorithm,
    )
    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token(invalid_token)


def test_production_settings_reject_default_or_short_jwt_secret(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    with pytest.raises(ValueError, match="JWT_SECRET_KEY"):
        Settings(_env_file=None, environment="production")

    with pytest.raises(ValueError, match="JWT_SECRET_KEY"):
        Settings(_env_file=None, environment="production", jwt_secret_key="too-short")

    prod = Settings(
        _env_file=None,
        environment="production",
        jwt_secret_key="a-very-strong-random-production-secret-key-at-least-32-chars",
        database_url="postgresql+psycopg://user:pw@ep-demo-pooler.neon.tech/neondb?sslmode=require",
    )
    assert prod.environment == "production"


def test_decode_rejects_unexpected_or_none_algorithm() -> None:
    wrong_alg = jwt.encode(
        {"sub": "user-uuid-123", "exp": 9999999999},
        settings.jwt_secret_key,
        algorithm="HS512",
    )
    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token(wrong_alg)

    none_alg = jwt.encode({"sub": "user-uuid-123", "exp": 9999999999}, None, algorithm="none")
    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token(none_alg)
