import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole


def _create_user_and_token(
    db_session: Session,
    *,
    email: str,
    role: UserRole = UserRole.USER,
) -> tuple[User, str]:
    user = User(
        full_name=f"{role.value.title()} User",
        email=email,
        hashed_password=hash_password("StrongPass123!"),
        role=role.value,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    token = create_access_token(subject=str(user.id), role=user.role)
    return user, token


def _create_event(
    db_session: Session,
    *,
    event_code: str = "BOOK-EVT-1",
    ticket_price: Decimal = Decimal("125.50"),
    total_seats: int = 10,
    available_seats: int = 10,
    days_offset: int = 5,
) -> Event:
    event = Event(
        event_code=event_code,
        name="Concurrency Conf",
        venue="Main Auditorium",
        category="Technology",
        event_datetime=datetime.now(UTC) + timedelta(days=days_offset),
        ticket_price=ticket_price,
        total_seats=total_seats,
        available_seats=available_seats,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_book_event_success_one_and_multiple_tickets(
    client: TestClient,
    db_session: Session,
) -> None:
    user, token = _create_user_and_token(db_session, email="booker@example.com")
    event = _create_event(
        db_session,
        ticket_price=Decimal("49.99"),
        total_seats=10,
        available_seats=10,
    )
    headers = {"Authorization": f"Bearer {token}"}

    first = client.post(f"/api/events/{event.id}/book", json={"tickets": 1}, headers=headers)
    assert first.status_code == 201
    b1 = first.json()
    assert b1["user_id"] == str(user.id)
    assert b1["event_id"] == str(event.id)
    assert b1["tickets"] == 1
    assert Decimal(str(b1["total_price"])) == Decimal("49.99")
    assert b1["status"] == BookingStatus.CONFIRMED.value
    assert b1["booked_at"] is not None
    assert b1["cancelled_at"] is None

    second = client.post(f"/api/events/{event.id}/book", json={"tickets": 3}, headers=headers)
    assert second.status_code == 201
    b2 = second.json()
    assert b2["tickets"] == 3
    assert Decimal(str(b2["total_price"])) == Decimal("149.97")

    db_session.refresh(event)
    assert event.available_seats == 6


def test_book_event_requires_auth_and_existing_future_event(
    client: TestClient,
    db_session: Session,
) -> None:
    _, token = _create_user_and_token(db_session, email="authcheck@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    future_event = _create_event(db_session, event_code="FUTURE-1")
    past_event = _create_event(db_session, event_code="PAST-1", days_offset=-2)

    assert (
        client.post(f"/api/events/{future_event.id}/book", json={"tickets": 1}).status_code == 401
    )
    assert (
        client.post(
            f"/api/events/{uuid.uuid4()}/book",
            json={"tickets": 1},
            headers=headers,
        ).status_code
        == 404
    )

    past_resp = client.post(
        f"/api/events/{past_event.id}/book",
        json={"tickets": 1},
        headers=headers,
    )
    assert past_resp.status_code == 409
    db_session.refresh(past_event)
    assert past_event.available_seats == 10


@pytest.mark.parametrize(
    "payload",
    [
        {"tickets": 0},
        {"tickets": -2},
        {"tickets": 1.5},
        {"tickets": 2.0},
        {"tickets": 2, "total_price": "0.01"},
        {"tickets": 2, "price": "0.01"},
        {"tickets": 2, "user_id": str(uuid.uuid4())},
        {"tickets": 2, "status": "cancelled"},
    ],
)
def test_book_event_rejects_invalid_quantities_and_client_tampering(
    client: TestClient,
    db_session: Session,
    payload: dict[str, object],
) -> None:
    _, token = _create_user_and_token(db_session, email="tamper@example.com")
    event = _create_event(db_session, event_code="TAMPER-1", total_seats=10, available_seats=10)

    resp = client.post(
        f"/api/events/{event.id}/book",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 422

    db_session.refresh(event)
    assert event.available_seats == 10
    assert db_session.query(Booking).count() == 0


def test_book_event_rejects_exceeding_available_seats_without_changing_seats(
    client: TestClient,
    db_session: Session,
) -> None:
    _, token = _create_user_and_token(db_session, email="oversell@example.com")
    event = _create_event(db_session, event_code="CAP-1", total_seats=5, available_seats=3)

    resp = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 4},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 409

    db_session.refresh(event)
    assert event.available_seats == 3
    assert db_session.query(Booking).count() == 0


def test_add_seats_admin_success_and_preserves_bookings(
    client: TestClient,
    db_session: Session,
) -> None:
    user, user_token = _create_user_and_token(db_session, email="u.add@example.com")
    _, admin_token = _create_user_and_token(
        db_session,
        email="a.add@example.com",
        role=UserRole.ADMIN,
    )
    event = _create_event(db_session, event_code="SEATS-1", total_seats=10, available_seats=10)

    # Create an existing booking first
    book_resp = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert book_resp.status_code == 201
    booking_id = uuid.UUID(book_resp.json()["id"])

    add_resp = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 50},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert add_resp.status_code == 200
    body = add_resp.json()
    assert body["total_seats"] == 60
    assert body["available_seats"] == 57

    booking_in_db = db_session.get(Booking, booking_id)
    assert booking_in_db is not None
    assert booking_in_db.tickets == 3
    assert booking_in_db.user_id == user.id


def test_add_seats_auth_and_validation(
    client: TestClient,
    db_session: Session,
) -> None:
    _, user_token = _create_user_and_token(db_session, email="u.add2@example.com")
    _, admin_token = _create_user_and_token(
        db_session,
        email="a.add2@example.com",
        role=UserRole.ADMIN,
    )
    event = _create_event(db_session, event_code="SEATS-2")

    assert client.post(f"/api/events/{event.id}/add-seats", json={"seats": 10}).status_code == 401
    assert (
        client.post(
            f"/api/events/{event.id}/add-seats",
            json={"seats": 10},
            headers={"Authorization": f"Bearer {user_token}"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/events/{uuid.uuid4()}/add-seats",
            json={"seats": 10},
            headers={"Authorization": f"Bearer {admin_token}"},
        ).status_code
        == 404
    )

    for bad_seats in (0, -5, 2.5, 2.0):
        resp = client.post(
            f"/api/events/{event.id}/add-seats",
            json={"seats": bad_seats},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert resp.status_code == 422
