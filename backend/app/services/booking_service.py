import uuid
from datetime import UTC, datetime
from decimal import Decimal

from app.core.exceptions import (
    EventAlreadyStartedError,
    EventNotFoundError,
    InsufficientSeatsError,
)
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository


class BookingService:
    """Business logic for atomic ticket booking and seat inventory updates."""

    def __init__(
        self,
        booking_repo: BookingRepository,
        event_repo: EventRepository,
    ) -> None:
        self.booking_repo = booking_repo
        self.event_repo = event_repo

    def book_event(
        self,
        *,
        user_id: uuid.UUID | str,
        event_id: uuid.UUID | str,
        tickets: int,
    ) -> Booking:
        """Atomically book tickets using a row-level lock on the target event."""
        user_uuid = user_id if isinstance(user_id, uuid.UUID) else uuid.UUID(user_id)
        event_uuid = event_id if isinstance(event_id, uuid.UUID) else uuid.UUID(event_id)

        try:
            event = self.event_repo.get_by_id_for_update(event_uuid)
            if event is None:
                raise EventNotFoundError("Event not found.")

            if event.event_datetime <= datetime.now(UTC):
                raise EventAlreadyStartedError("Cannot book tickets for a past event.")

            if event.available_seats < tickets:
                raise InsufficientSeatsError(f"Only {event.available_seats} seat(s) available.")

            total_price = (event.ticket_price * Decimal(tickets)).quantize(Decimal("0.01"))
            event.available_seats -= tickets

            booking = Booking(
                user_id=user_uuid,
                event_id=event.id,
                tickets=tickets,
                total_price=total_price,
                status=BookingStatus.CONFIRMED.value,
            )
            self.booking_repo.add(booking)
            self.booking_repo.db.commit()
            self.booking_repo.db.refresh(booking)
            return booking
        except Exception:
            self.booking_repo.db.rollback()
            raise

    def add_seats(self, *, event_id: uuid.UUID, seats: int) -> Event:
        """Atomically increase total_seats and available_seats for an event."""
        try:
            event = self.event_repo.get_by_id_for_update(event_id)
            if event is None:
                raise EventNotFoundError("Event not found.")

            event.total_seats += seats
            event.available_seats += seats
            self.event_repo.db.commit()
            self.event_repo.db.refresh(event)
            return event
        except Exception:
            self.event_repo.db.rollback()
            raise
