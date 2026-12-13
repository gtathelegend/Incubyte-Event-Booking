from datetime import timedelta
from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.db.session import get_db
from app.models.user import User, UserRole


def test_register_success_assigns_user_role_and_hashes_password(
    client: TestClient,
    db_session: Session,
) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Jane Doe",
            "email": "jane@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "Jane Doe"
    assert data["email"] == "jane@example.com"
    assert data["role"] == "user"
    assert "id" in data
    assert "hashed_password" not in data
    assert "password" not in data

    user_in_db = db_session.query(User).filter(User.email == "jane@example.com").one()
    assert user_in_db.hashed_password != "StrongPassword123!"
    assert verify_password("StrongPassword123!", user_in_db.hashed_password)


def test_register_duplicate_email_returns_409(client: TestClient) -> None:
    payload = {
        "full_name": "Jane Doe",
        "email": "dup.auth@example.com",
        "password": "StrongPassword123!",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/api/auth/register", json=payload)
    assert second.status_code == 409


def test_register_cannot_escalate_to_admin_role(
    client: TestClient,
    db_session: Session,
) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Attacker",
            "email": "attacker@example.com",
            "password": "StrongPassword123!",
            "role": "admin",
        },
    )

    assert response.status_code == 201
    assert response.json()["role"] == "user"
    user_in_db = db_session.query(User).filter(User.email == "attacker@example.com").one()
    assert user_in_db.role == UserRole.USER


def test_login_success_returns_jwt_with_identity_and_expiry(client: TestClient) -> None:
    register_resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Login User",
            "email": "login@example.com",
            "password": "StrongPassword123!",
        },
    )
    user_id = register_resp.json()["id"]

    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "login@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert login_resp.status_code == 200
    body = login_resp.json()
    assert body["token_type"] == "bearer"
    payload = decode_access_token(body["access_token"])
    assert payload["sub"] == user_id
    assert payload["role"] == "user"
    assert "exp" in payload


def test_login_wrong_password_and_nonexistent_email_return_identical_401(
    client: TestClient,
) -> None:
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Real User",
            "email": "real@example.com",
            "password": "StrongPassword123!",
        },
    )

    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": "real@example.com", "password": "WrongPassword!"},
    )
    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "StrongPassword123!"},
    )

    assert wrong_pw.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_pw.json()["detail"] == unknown_email.json()["detail"]


def _build_protected_test_client(db_session: Session) -> TestClient:
    """Create an isolated FastAPI app to verify auth dependencies over HTTP."""
    test_app = FastAPI()
    test_app.dependency_overrides[get_db] = lambda: db_session

    @test_app.get("/protected")
    def protected_route(
        current_user: Annotated[User, Depends(get_current_user)],
    ) -> dict[str, str]:
        return {"id": str(current_user.id), "role": current_user.role}

    @test_app.get("/admin-only")
    def admin_route(
        admin_user: Annotated[User, Depends(require_admin)],
    ) -> dict[str, str]:
        return {"id": str(admin_user.id), "role": admin_user.role}

    return TestClient(test_app)


def test_auth_dependencies_reject_missing_invalid_and_expired_tokens(
    db_session: Session,
) -> None:
    user = User(
        full_name="Dep User",
        email="dep@example.com",
        hashed_password=hash_password("StrongPassword123!"),
        role=UserRole.USER.value,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    dep_client = _build_protected_test_client(db_session)

    # Missing token
    assert dep_client.get("/protected").status_code == 401

    # Malformed Authorization headers
    assert (
        dep_client.get("/protected", headers={"Authorization": "Token some.jwt.here"}).status_code
        == 401
    )
    assert dep_client.get("/protected", headers={"Authorization": "Bearer "}).status_code == 401

    # Invalid token
    assert (
        dep_client.get(
            "/protected",
            headers={"Authorization": "Bearer not.a.valid.jwt"},
        ).status_code
        == 401
    )

    # Expired token
    expired = create_access_token(
        subject=str(user.id),
        role=user.role,
        expires_delta=timedelta(seconds=-10),
    )
    assert (
        dep_client.get(
            "/protected",
            headers={"Authorization": f"Bearer {expired}"},
        ).status_code
        == 401
    )

    # Valid user token -> /protected OK, /admin-only Forbidden
    valid = create_access_token(subject=str(user.id), role=user.role)
    ok_resp = dep_client.get("/protected", headers={"Authorization": f"Bearer {valid}"})
    assert ok_resp.status_code == 200
    assert ok_resp.json()["id"] == str(user.id)

    forbidden_resp = dep_client.get(
        "/admin-only",
        headers={"Authorization": f"Bearer {valid}"},
    )
    assert forbidden_resp.status_code == 403


def test_require_admin_allows_admin_user(db_session: Session) -> None:
    admin = User(
        full_name="Admin User",
        email="admin@example.com",
        hashed_password=hash_password("StrongPassword123!"),
        role=UserRole.ADMIN.value,
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)

    dep_client = _build_protected_test_client(db_session)
    token = create_access_token(subject=str(admin.id), role=admin.role)

    resp = dep_client.get("/admin-only", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["role"] == "admin"
