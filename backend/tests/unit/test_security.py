from datetime import timedelta

import jwt
import pytest

from app.core.config import settings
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
