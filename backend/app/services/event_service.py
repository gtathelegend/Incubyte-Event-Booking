import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy.exc import IntegrityError

from app.core.exceptions import (
    DuplicateEventCodeError,
    EventHasBookingsError,
    EventNotFoundError,
    InvalidSearchRangeError,
    InvalidSeatUpdateError,
)
from app.models.event import Event
from app.repositories.event_repository import EventRepository
from app.schemas.event import EventCreate, EventUpdate


class EventService:
    """Business logic for event management."""

    def __init__(self, event_repo: EventRepository) -> None:
        self.event_repo = event_repo

    def create_event(self, payload: EventCreate) -> Event:
        """Create an event with available_seats initialized to total_seats."""
        normalized_code = payload.event_code.strip()
        if self.event_repo.get_by_code(normalized_code) is not None:
            raise DuplicateEventCodeError("An event with this event_code already exists.")

        try:
            return self.event_repo.create(
                event_code=normalized_code,
                name=payload.name.strip(),
                venue=payload.venue.strip(),
                category=payload.category.strip(),
                event_datetime=payload.event_datetime,
                ticket_price=payload.ticket_price,
                total_seats=payload.total_seats,
                available_seats=payload.total_seats,
                description=payload.description,
            )
        except IntegrityError as exc:
            self.event_repo.db.rollback()
            raise DuplicateEventCodeError("An event with this event_code already exists.") from exc

    def list_events(self, *, limit: int = 20, offset: int = 0) -> list[Event]:
        """List events with pagination."""
        return self.event_repo.list_events(limit=limit, offset=offset)

    def search_events(
        self,
        *,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> list[Event]:
        """Validate filter ranges and search events."""
        if date_from is not None and date_to is not None and date_from > date_to:
            raise InvalidSearchRangeError("date_from must not be after date_to.")
        if min_price is not None and max_price is not None and min_price > max_price:
            raise InvalidSearchRangeError("min_price must not be greater than max_price.")

        return self.event_repo.search_events(
            name=name,
            venue=venue,
            category=category,
            date_from=date_from,
            date_to=date_to,
            min_price=min_price,
            max_price=max_price,
            limit=limit,
            offset=offset,
        )

    def update_event(self, event_id: uuid.UUID, payload: EventUpdate) -> Event:
        """Update an event while enforcing uniqueness and seat occupancy invariants."""
        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise EventNotFoundError("Event not found.")

        updates = payload.model_dump(exclude_unset=True)
        if "event_code" in updates and updates["event_code"] is not None:
            new_code = updates["event_code"].strip()
            existing = self.event_repo.get_by_code(new_code)
            if existing is not None and existing.id != event.id:
                raise DuplicateEventCodeError("An event with this event_code already exists.")
            updates["event_code"] = new_code

        if "total_seats" in updates and updates["total_seats"] is not None:
            new_total = updates["total_seats"]
            occupied_seats = event.total_seats - event.available_seats
            if new_total < occupied_seats:
                raise InvalidSeatUpdateError(
                    f"total_seats cannot be reduced below {occupied_seats} occupied seats."
                )
            event.available_seats = new_total - occupied_seats

        for field in ("name", "venue", "category"):
            if field in updates and updates[field] is not None:
                updates[field] = updates[field].strip()

        for field, value in updates.items():
            setattr(event, field, value)

        try:
            return self.event_repo.save(event)
        except IntegrityError as exc:
            self.event_repo.db.rollback()
            raise DuplicateEventCodeError("An event with this event_code already exists.") from exc

    def delete_event(self, event_id: uuid.UUID) -> None:
        """Delete an event if it exists and has no associated bookings."""
        event = self.event_repo.get_by_id(event_id)
        if event is None:
            raise EventNotFoundError("Event not found.")

        if self.event_repo.has_bookings(event_id):
            raise EventHasBookingsError("Cannot delete an event with existing bookings.")

        try:
            self.event_repo.delete(event)
        except IntegrityError as exc:
            self.event_repo.db.rollback()
            raise EventHasBookingsError("Cannot delete an event with existing bookings.") from exc
