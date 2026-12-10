from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole


def test_create_user_defaults_to_user_role_and_hashes_password(db_session: Session) -> None:
    hashed = hash_password("Secret123!")
    user = User(
        full_name="Alice Smith",
        email="alice@example.com",
        hashed_password=hashed,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    assert user.id is not None
    assert user.role == UserRole.USER
    assert user.hashed_password != "Secret123!"
    assert verify_password("Secret123!", user.hashed_password)
    assert user.created_at is not None
    assert user.updated_at is not None


def test_user_unique_email_constraint(db_session: Session) -> None:
    user1 = User(
        full_name="Alice",
        email="dup@example.com",
        hashed_password=hash_password("Pass123!"),
    )
    user2 = User(
        full_name="Bob",
        email="dup@example.com",
        hashed_password=hash_password("Pass456!"),
    )
    db_session.add(user1)
    db_session.commit()

    db_session.add(user2)
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_event_unique_event_code_constraint(db_session: Session) -> None:
    dt = datetime.now(UTC) + timedelta(days=7)
    event1 = Event(
        event_code="EVT-001",
        name="Tech Conf",
        venue="Main Hall",
        category="Technology",
        event_datetime=dt,
        ticket_price=Decimal("49.99"),
        total_seats=100,
        available_seats=100,
    )
    event2 = Event(
        event_code="EVT-001",
        name="Duplicate Conf",
        venue="Hall B",
        category="Technology",
        event_datetime=dt,
        ticket_price=Decimal("25.00"),
        total_seats=50,
        available_seats=50,
    )
    db_session.add(event1)
    db_session.commit()

    db_session.add(event2)
    with pytest.raises(IntegrityError):
        db_session.commit()


@pytest.mark.parametrize(
    ("ticket_price", "total_seats", "available_seats"),
    [
        (Decimal("-1.00"), 10, 10),
        (Decimal("10.00"), 0, 0),
        (Decimal("10.00"), -5, 0),
        (Decimal("10.00"), 10, -1),
        (Decimal("10.00"), 10, 11),
    ],
)
def test_event_invalid_constraints_raise_integrity_error(
    db_session: Session,
    ticket_price: Decimal,
    total_seats: int,
    available_seats: int,
) -> None:
    event = Event(
        event_code=f"EVT-BAD-{total_seats}-{available_seats}-{ticket_price}",
        name="Invalid Event",
        venue="Hall",
        category="Music",
        event_datetime=datetime.now(UTC) + timedelta(days=3),
        ticket_price=ticket_price,
        total_seats=total_seats,
        available_seats=available_seats,
    )
    db_session.add(event)
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_booking_valid_relationships_and_constraints(db_session: Session) -> None:
    user = User(
        full_name="Charlie",
        email="charlie@example.com",
        hashed_password=hash_password("Pass123!"),
    )
    event = Event(
        event_code="EVT-BOOK-1",
        name="Jazz Night",
        venue="Blue Note",
        category="Music",
        event_datetime=datetime.now(UTC) + timedelta(days=5),
        ticket_price=Decimal("30.00"),
        total_seats=50,
        available_seats=50,
    )
    db_session.add_all([user, event])
    db_session.commit()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        total_price=Decimal("60.00"),
        status=BookingStatus.CONFIRMED,
    )
    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    assert booking.id is not None
    assert booking.user.id == user.id
    assert booking.event.id == event.id
    assert booking.booked_at is not None
    assert booking.cancelled_at is None
    assert booking.status == BookingStatus.CONFIRMED


@pytest.mark.parametrize(
    ("tickets", "status"),
    [
        (0, "confirmed"),
        (-2, "confirmed"),
        (1, "pending"),
    ],
)
def test_booking_invalid_tickets_or_status_raises_integrity_error(
    db_session: Session,
    tickets: int,
    status: str,
) -> None:
    user = User(
        full_name="Dana",
        email="dana@example.com",
        hashed_password=hash_password("Pass123!"),
    )
    event = Event(
        event_code="EVT-BOOK-2",
        name="Comedy Show",
        venue="Club",
        category="Comedy",
        event_datetime=datetime.now(UTC) + timedelta(days=5),
        ticket_price=Decimal("20.00"),
        total_seats=20,
        available_seats=20,
    )
    db_session.add_all([user, event])
    db_session.commit()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=tickets,
        total_price=Decimal("20.00"),
        status=status,
    )
    db_session.add(booking)
    with pytest.raises(IntegrityError):
        db_session.commit()
