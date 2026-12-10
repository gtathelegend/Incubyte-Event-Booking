import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import select

from app.core.exceptions import InsufficientSeatsError
from app.core.security import hash_password
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.services.booking_service import BookingService
from tests.conftest import TestingSessionLocal


def _seed_users_and_event(
    *,
    num_users: int,
    available_seats: int,
    event_code: str,
) -> tuple[list[str], str]:
    with TestingSessionLocal() as session:
        user_ids: list[str] = []
        for idx in range(num_users):
            user = User(
                full_name=f"Concurrent User {idx}",
                email=f"concurrent.{event_code}.{idx}@example.com",
                hashed_password=hash_password("StrongPass123!"),
                role=UserRole.USER.value,
            )
            session.add(user)
            session.flush()
            user_ids.append(str(user.id))

        event = Event(
            event_code=event_code,
            name="High Demand Event",
            venue="Grand Hall",
            category="Music",
            event_datetime=datetime.now(UTC) + timedelta(days=7),
            ticket_price=Decimal("100.00"),
            total_seats=available_seats,
            available_seats=available_seats,
        )
        session.add(event)
        session.commit()
        return user_ids, str(event.id)


def test_concurrent_bookings_prevent_overselling_with_row_locking() -> None:
    """5 available seats, 2 concurrent users request 4 seats each -> exactly 1 succeeds."""
    user_ids, event_id = _seed_users_and_event(
        num_users=2,
        available_seats=5,
        event_code="CONC-OVERSELL",
    )
    barrier = threading.Barrier(2)

    def attempt_book(uid: str) -> str:
        with TestingSessionLocal() as session:
            service = BookingService(BookingRepository(session), EventRepository(session))
            barrier.wait(timeout=5)
            try:
                service.book_event(user_id=uid, event_id=event_id, tickets=4)
                return "success"
            except InsufficientSeatsError:
                return "insufficient_seats"

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(attempt_book, user_ids))

    assert sorted(results) == ["insufficient_seats", "success"]

    with TestingSessionLocal() as verify_session:
        event = verify_session.get(Event, event_id)
        assert event is not None
        assert event.available_seats == 1

        confirmed = verify_session.scalars(
            select(Booking).where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED.value,
            )
        ).all()
        assert len(confirmed) == 1
        assert sum(b.tickets for b in confirmed) == 4


def test_concurrent_bookings_with_sufficient_seats_are_consistent() -> None:
    """10 available seats, 4 concurrent users request 2 seats each -> all 4 succeed, 2 left."""
    user_ids, event_id = _seed_users_and_event(
        num_users=4,
        available_seats=10,
        event_code="CONC-SUFFICIENT",
    )
    barrier = threading.Barrier(4)

    def attempt_book(uid: str) -> str:
        with TestingSessionLocal() as session:
            service = BookingService(BookingRepository(session), EventRepository(session))
            barrier.wait(timeout=5)
            service.book_event(user_id=uid, event_id=event_id, tickets=2)
            return "success"

    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(attempt_book, user_ids))

    assert results == ["success", "success", "success", "success"]

    with TestingSessionLocal() as verify_session:
        event = verify_session.get(Event, event_id)
        assert event is not None
        assert event.available_seats == 2

        confirmed = verify_session.scalars(
            select(Booking).where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED.value,
            )
        ).all()
        assert len(confirmed) == 4
        assert sum(b.tickets for b in confirmed) == 8
