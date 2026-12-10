import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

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
    event_code: str,
    ticket_price: Decimal = Decimal("50.00"),
    total_seats: int = 20,
    available_seats: int = 20,
    days_offset: int = 5,
) -> Event:
    event = Event(
        event_code=event_code,
        name=f"Event {event_code}",
        venue="City Hall",
        category="Conference",
        event_datetime=datetime.now(UTC) + timedelta(days=days_offset),
        ticket_price=ticket_price,
        total_seats=total_seats,
        available_seats=available_seats,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_get_my_bookings_requires_auth_and_returns_empty_list(
    client: TestClient,
    db_session: Session,
) -> None:
    assert client.get("/api/bookings/me").status_code == 401

    _, token = _create_user_and_token(db_session, email="empty.hist@example.com")
    resp = client.get("/api/bookings/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json() == []


def test_get_my_bookings_isolation_ordering_pagination_and_stored_price(
    client: TestClient,
    db_session: Session,
) -> None:
    user1, token1 = _create_user_and_token(db_session, email="u1.hist@example.com")
    user2, _ = _create_user_and_token(db_session, email="u2.hist@example.com")
    event = _create_event(db_session, event_code="HIST-1", ticket_price=Decimal("40.00"))

    now = datetime.now(UTC)
    b_old = Booking(
        user_id=user1.id,
        event_id=event.id,
        tickets=2,
        total_price=Decimal("80.00"),
        booked_at=now - timedelta(hours=2),
        status=BookingStatus.CANCELLED.value,
        cancelled_at=now - timedelta(hours=1),
    )
    b_new = Booking(
        user_id=user1.id,
        event_id=event.id,
        tickets=3,
        total_price=Decimal("120.00"),
        booked_at=now - timedelta(minutes=10),
        status=BookingStatus.CONFIRMED.value,
    )
    b_other = Booking(
        user_id=user2.id,
        event_id=event.id,
        tickets=1,
        total_price=Decimal("40.00"),
        booked_at=now,
        status=BookingStatus.CONFIRMED.value,
    )
    db_session.add_all([b_old, b_new, b_other])
    db_session.commit()

    # Change event ticket_price afterwards; history must preserve stored booking total_price
    event.ticket_price = Decimal("99.00")
    db_session.commit()

    headers1 = {"Authorization": f"Bearer {token1}"}
    resp = client.get("/api/bookings/me", headers=headers1)
    assert resp.status_code == 200
    items = resp.json()

    assert len(items) == 2
    # Newest first
    assert items[0]["id"] == str(b_new.id)
    assert items[0]["status"] == "confirmed"
    assert Decimal(str(items[0]["total_price"])) == Decimal("120.00")
    assert items[1]["id"] == str(b_old.id)
    assert items[1]["status"] == "cancelled"
    assert Decimal(str(items[1]["total_price"])) == Decimal("80.00")

    # Event details included
    assert items[0]["event"]["event_code"] == "HIST-1"
    assert items[0]["event"]["name"] == "Event HIST-1"
    assert items[0]["event"]["venue"] == "City Hall"
    assert items[0]["event"]["category"] == "Conference"
    assert "event_datetime" in items[0]["event"]
    assert "ticket_price" in items[0]["event"]

    # Pagination
    page2 = client.get("/api/bookings/me?limit=1&offset=1", headers=headers1)
    assert page2.status_code == 200
    assert [b["id"] for b in page2.json()] == [str(b_old.id)]


def test_cancel_booking_success_restores_seats_and_preserves_totals(
    client: TestClient,
    db_session: Session,
) -> None:
    _, token = _create_user_and_token(db_session, email="cancel.ok@example.com")
    event = _create_event(
        db_session,
        event_code="CANC-1",
        ticket_price=Decimal("60.00"),
        total_seats=10,
        available_seats=10,
    )
    headers = {"Authorization": f"Bearer {token}"}

    book_resp = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers=headers,
    )
    assert book_resp.status_code == 201
    booking_id = book_resp.json()["id"]

    cancel_resp = client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)
    assert cancel_resp.status_code == 200
    data = cancel_resp.json()
    assert data["id"] == booking_id
    assert data["status"] == "cancelled"
    assert data["cancelled_at"] is not None
    assert Decimal(str(data["total_price"])) == Decimal("180.00")

    db_session.refresh(event)
    assert event.available_seats == 10
    assert event.total_seats == 10


def test_cancel_booking_auth_ownership_and_missing(
    client: TestClient,
    db_session: Session,
) -> None:
    _, owner_token = _create_user_and_token(db_session, email="owner.c@example.com")
    _, other_token = _create_user_and_token(db_session, email="other.c@example.com")
    event = _create_event(db_session, event_code="CANC-AUTH", total_seats=10, available_seats=10)

    booking_id = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {owner_token}"},
    ).json()["id"]

    assert client.post(f"/api/bookings/{booking_id}/cancel").status_code == 401
    assert (
        client.post(
            f"/api/bookings/{uuid.uuid4()}/cancel",
            headers={"Authorization": f"Bearer {owner_token}"},
        ).status_code
        == 404
    )

    forbidden = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers={"Authorization": f"Bearer {other_token}"},
    )
    assert forbidden.status_code == 403
    assert event.event_code not in forbidden.text

    db_session.refresh(event)
    assert event.available_seats == 8


def test_cancel_booking_rejects_already_cancelled_and_started_event(
    client: TestClient,
    db_session: Session,
) -> None:
    user, token = _create_user_and_token(db_session, email="edge.c@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    # Future event -> book -> cancel -> cancel again (409)
    future_ev = _create_event(db_session, event_code="CANC-DUP", total_seats=10, available_seats=10)
    booking_id = client.post(
        f"/api/events/{future_ev.id}/book",
        json={"tickets": 2},
        headers=headers,
    ).json()["id"]

    assert client.post(f"/api/bookings/{booking_id}/cancel", headers=headers).status_code == 200
    second_cancel = client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)
    assert second_cancel.status_code == 409

    db_session.refresh(future_ev)
    assert future_ev.available_seats == 10

    # Started/past event -> cannot cancel (409), DB unchanged
    past_ev = _create_event(
        db_session,
        event_code="CANC-PAST",
        total_seats=10,
        available_seats=8,
        days_offset=-1,
    )
    past_booking = Booking(
        user_id=user.id,
        event_id=past_ev.id,
        tickets=2,
        total_price=Decimal("100.00"),
        status=BookingStatus.CONFIRMED.value,
    )
    db_session.add(past_booking)
    db_session.commit()

    past_cancel = client.post(f"/api/bookings/{past_booking.id}/cancel", headers=headers)
    assert past_cancel.status_code == 409

    db_session.refresh(past_booking)
    db_session.refresh(past_ev)
    assert past_booking.status == BookingStatus.CONFIRMED.value
    assert past_booking.cancelled_at is None
    assert past_ev.available_seats == 8
