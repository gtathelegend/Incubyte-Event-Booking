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
    role: UserRole,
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


def _sample_event_payload(**overrides: object) -> dict[str, object]:
    dt = (datetime.now(UTC) + timedelta(days=10)).isoformat()
    payload: dict[str, object] = {
        "event_code": "EVT-2026-001",
        "name": "PyCon India 2026",
        "venue": "Bengaluru Convention Center",
        "category": "Technology",
        "event_datetime": dt,
        "ticket_price": "1500.00",
        "total_seats": 100,
        "description": "Annual Python conference",
    }
    payload.update(overrides)
    return payload


def test_create_event_admin_success(client: TestClient, db_session: Session) -> None:
    _, admin_token = _create_user_and_token(
        db_session,
        email="admin.create@example.com",
        role=UserRole.ADMIN,
    )

    response = client.post(
        "/api/events",
        json=_sample_event_payload(),
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["event_code"] == "EVT-2026-001"
    assert data["name"] == "PyCon India 2026"
    assert data["total_seats"] == 100
    assert data["available_seats"] == 100
    assert Decimal(str(data["ticket_price"])) == Decimal("1500.00")
    assert "id" in data


def test_create_event_requires_admin_and_auth(
    client: TestClient,
    db_session: Session,
) -> None:
    _, user_token = _create_user_and_token(
        db_session,
        email="user.create@example.com",
        role=UserRole.USER,
    )

    unauth = client.post("/api/events", json=_sample_event_payload())
    assert unauth.status_code == 401

    forbidden = client.post(
        "/api/events",
        json=_sample_event_payload(),
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden.status_code == 403


def test_create_event_duplicate_code_and_invalid_inputs(
    client: TestClient,
    db_session: Session,
) -> None:
    _, admin_token = _create_user_and_token(
        db_session,
        email="admin.dup@example.com",
        role=UserRole.ADMIN,
    )
    headers = {"Authorization": f"Bearer {admin_token}"}

    first = client.post("/api/events", json=_sample_event_payload(), headers=headers)
    assert first.status_code == 201

    dup = client.post("/api/events", json=_sample_event_payload(), headers=headers)
    assert dup.status_code == 409

    bad_price = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-NEG", ticket_price="-10.00"),
        headers=headers,
    )
    assert bad_price.status_code == 422

    bad_seats = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-ZERO", total_seats=0),
        headers=headers,
    )
    assert bad_seats.status_code == 422

    client_available_seats = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="EVT-HACK", available_seats=999),
        headers=headers,
    )
    assert client_available_seats.status_code == 422


def test_list_events_requires_auth_and_supports_pagination(
    client: TestClient,
    db_session: Session,
) -> None:
    assert client.get("/api/events").status_code == 401

    _, user_token = _create_user_and_token(
        db_session,
        email="user.list@example.com",
        role=UserRole.USER,
    )
    headers = {"Authorization": f"Bearer {user_token}"}

    empty_resp = client.get("/api/events", headers=headers)
    assert empty_resp.status_code == 200
    assert empty_resp.json() == []

    _, admin_token = _create_user_and_token(
        db_session,
        email="admin.list@example.com",
        role=UserRole.ADMIN,
    )
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    for i in range(1, 4):
        client.post(
            "/api/events",
            json=_sample_event_payload(
                event_code=f"EVT-LIST-{i}",
                name=f"Event {i}",
                event_datetime=(datetime.now(UTC) + timedelta(days=i)).isoformat(),
            ),
            headers=admin_headers,
        )

    page1 = client.get("/api/events?limit=2&offset=0", headers=headers)
    page2 = client.get("/api/events?limit=2&offset=2", headers=headers)

    assert page1.status_code == 200
    assert len(page1.json()) == 2
    assert len(page2.json()) == 1
    assert {
        "id",
        "event_code",
        "name",
        "venue",
        "category",
        "event_datetime",
        "ticket_price",
        "total_seats",
        "available_seats",
        "description",
    }.issubset(page1.json()[0].keys())


def test_search_events_filters_and_validation(
    client: TestClient,
    db_session: Session,
) -> None:
    assert client.get("/api/events/search").status_code == 401

    _, user_token = _create_user_and_token(
        db_session,
        email="user.search@example.com",
        role=UserRole.USER,
    )
    _, admin_token = _create_user_and_token(
        db_session,
        email="admin.search@example.com",
        role=UserRole.ADMIN,
    )
    user_headers = {"Authorization": f"Bearer {user_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    base_dt = datetime(2027, 5, 10, 18, 0, tzinfo=UTC)
    events_to_create = [
        _sample_event_payload(
            event_code="SRCH-1",
            name="Rock Concert Live",
            venue="Mumbai Arena",
            category="Music",
            event_datetime=base_dt.isoformat(),
            ticket_price="100.00",
        ),
        _sample_event_payload(
            event_code="SRCH-2",
            name="Jazz Evening",
            venue="Delhi Blue Note",
            category="Music",
            event_datetime=(base_dt + timedelta(days=5)).isoformat(),
            ticket_price="250.50",
        ),
        _sample_event_payload(
            event_code="SRCH-3",
            name="AI Summit",
            venue="Mumbai Tech Park",
            category="Technology",
            event_datetime=(base_dt + timedelta(days=10)).isoformat(),
            ticket_price="500.00",
        ),
    ]
    for payload in events_to_create:
        assert client.post("/api/events", json=payload, headers=admin_headers).status_code == 201

    # Case-insensitive partial name
    by_name = client.get("/api/events/search?name=concert", headers=user_headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["SRCH-1"]

    # Case-insensitive partial venue
    by_venue = client.get("/api/events/search?venue=mumbai", headers=user_headers)
    assert by_venue.status_code == 200
    assert {e["event_code"] for e in by_venue.json()} == {"SRCH-1", "SRCH-3"}

    # Category + price range combined
    combined = client.get(
        "/api/events/search?category=mus&min_price=150.00&max_price=300.00",
        headers=user_headers,
    )
    assert combined.status_code == 200
    assert [e["event_code"] for e in combined.json()] == ["SRCH-2"]

    # Date range + pagination
    date_from = (base_dt + timedelta(days=1)).isoformat()
    date_to = (base_dt + timedelta(days=12)).isoformat()
    by_date = client.get(
        "/api/events/search",
        params={"date_from": date_from, "date_to": date_to, "limit": 1, "offset": 1},
        headers=user_headers,
    )
    assert by_date.status_code == 200
    assert len(by_date.json()) == 1

    # No matches
    no_match = client.get("/api/events/search?name=nonexistent", headers=user_headers)
    assert no_match.status_code == 200
    assert no_match.json() == []

    # Invalid ranges
    bad_dates = client.get(
        "/api/events/search",
        params={"date_from": date_to, "date_to": date_from},
        headers=user_headers,
    )
    assert bad_dates.status_code == 422

    bad_prices = client.get(
        "/api/events/search",
        params={"min_price": "500.00", "max_price": "100.00"},
        headers=user_headers,
    )
    assert bad_prices.status_code == 422


def test_update_event_rules_and_permissions(
    client: TestClient,
    db_session: Session,
) -> None:
    _, user_token = _create_user_and_token(
        db_session,
        email="user.update@example.com",
        role=UserRole.USER,
    )
    _, admin_token = _create_user_and_token(
        db_session,
        email="admin.update@example.com",
        role=UserRole.ADMIN,
    )
    user_headers = {"Authorization": f"Bearer {user_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    create_resp = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="UPD-1", total_seats=10),
        headers=admin_headers,
    )
    event_id = create_resp.json()["id"]

    client.post(
        "/api/events",
        json=_sample_event_payload(event_code="UPD-OTHER"),
        headers=admin_headers,
    )

    # Regular user forbidden
    assert (
        client.put(
            f"/api/events/{event_id}",
            json={"name": "Hacked"},
            headers=user_headers,
        ).status_code
        == 403
    )

    # Missing event 404
    assert (
        client.put(
            f"/api/events/{uuid.uuid4()}",
            json={"name": "Missing"},
            headers=admin_headers,
        ).status_code
        == 404
    )

    # Duplicate event_code 409
    assert (
        client.put(
            f"/api/events/{event_id}",
            json={"event_code": "UPD-OTHER"},
            headers=admin_headers,
        ).status_code
        == 409
    )

    # Cannot manipulate available_seats directly
    assert (
        client.put(
            f"/api/events/{event_id}",
            json={"available_seats": 99},
            headers=admin_headers,
        ).status_code
        == 422
    )

    # Simulate 6 occupied seats (available_seats = 4)
    event_obj = db_session.get(Event, uuid.UUID(event_id))
    assert event_obj is not None
    event_obj.available_seats = 4
    db_session.commit()

    # Cannot reduce total_seats below 6 occupied seats
    too_low = client.put(
        f"/api/events/{event_id}",
        json={"total_seats": 5},
        headers=admin_headers,
    )
    assert too_low.status_code == 409

    # Valid update: partial fields preserved, available_seats recalculated (8 - 6 = 2)
    updated = client.put(
        f"/api/events/{event_id}",
        json={"name": "PyCon India Updated", "total_seats": 8},
        headers=admin_headers,
    )
    assert updated.status_code == 200
    body = updated.json()
    assert body["name"] == "PyCon India Updated"
    assert body["venue"] == "Bengaluru Convention Center"
    assert body["total_seats"] == 8
    assert body["available_seats"] == 2


def test_delete_event_rules_and_booking_history_preservation(
    client: TestClient,
    db_session: Session,
) -> None:
    user, user_token = _create_user_and_token(
        db_session,
        email="user.del@example.com",
        role=UserRole.USER,
    )
    _, admin_token = _create_user_and_token(
        db_session,
        email="admin.del@example.com",
        role=UserRole.ADMIN,
    )
    user_headers = {"Authorization": f"Bearer {user_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    ev1 = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="DEL-FREE"),
        headers=admin_headers,
    ).json()
    ev2 = client.post(
        "/api/events",
        json=_sample_event_payload(event_code="DEL-BOOKED"),
        headers=admin_headers,
    ).json()

    # Regular user cannot delete
    assert client.delete(f"/api/events/{ev1['id']}", headers=user_headers).status_code == 403

    # Missing event 404
    assert client.delete(f"/api/events/{uuid.uuid4()}", headers=admin_headers).status_code == 404

    # Admin can delete event without bookings
    del_ok = client.delete(f"/api/events/{ev1['id']}", headers=admin_headers)
    assert del_ok.status_code == 204
    assert db_session.get(Event, uuid.UUID(ev1["id"])) is None

    # Create a booking for ev2
    booking = Booking(
        user_id=user.id,
        event_id=uuid.UUID(ev2["id"]),
        tickets=2,
        total_price=Decimal("3000.00"),
        status=BookingStatus.CONFIRMED.value,
    )
    db_session.add(booking)
    db_session.commit()

    # Existing bookings prevent deletion and preserve booking history
    blocked = client.delete(f"/api/events/{ev2['id']}", headers=admin_headers)
    assert blocked.status_code == 409
    assert db_session.get(Event, uuid.UUID(ev2["id"])) is not None
    assert db_session.query(Booking).filter(Booking.event_id == uuid.UUID(ev2["id"])).count() == 1
