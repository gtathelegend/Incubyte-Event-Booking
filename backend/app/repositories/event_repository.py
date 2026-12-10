import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import exists, select
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event


class EventRepository:
    """Data-access layer for Event entities."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, event_id: uuid.UUID) -> Event | None:
        """Fetch an event by primary key."""
        return self.db.get(Event, event_id)

    def get_by_id_for_update(self, event_id: uuid.UUID) -> Event | None:
        """Fetch an event with a PostgreSQL row-level FOR UPDATE lock."""
        stmt = select(Event).where(Event.id == event_id).with_for_update()
        return self.db.scalar(stmt)

    def get_by_code(self, event_code: str) -> Event | None:
        """Fetch an event by its unique event_code."""
        stmt = select(Event).where(Event.event_code == event_code)
        return self.db.scalar(stmt)

    def list_events(self, *, limit: int, offset: int) -> list[Event]:
        """Return paginated events ordered chronologically."""
        stmt = (
            select(Event)
            .order_by(Event.event_datetime.asc(), Event.created_at.asc())
            .limit(limit)
            .offset(offset)
        )
        return list(self.db.scalars(stmt).all())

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
        """Search and filter events with optional combinable criteria."""
        stmt = select(Event)

        if name:
            stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
        if venue:
            stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
        if category:
            stmt = stmt.where(Event.category.ilike(f"%{category.strip()}%"))
        if date_from is not None:
            stmt = stmt.where(Event.event_datetime >= date_from)
        if date_to is not None:
            stmt = stmt.where(Event.event_datetime <= date_to)
        if min_price is not None:
            stmt = stmt.where(Event.ticket_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(Event.ticket_price <= max_price)

        stmt = (
            stmt.order_by(Event.event_datetime.asc(), Event.created_at.asc())
            .limit(limit)
            .offset(offset)
        )
        return list(self.db.scalars(stmt).all())

    def has_bookings(self, event_id: uuid.UUID) -> bool:
        """Return True if any booking references this event."""
        stmt = select(exists().where(Booking.event_id == event_id))
        return bool(self.db.scalar(stmt))

    def create(
        self,
        *,
        event_code: str,
        name: str,
        venue: str,
        category: str,
        event_datetime: datetime,
        ticket_price: Decimal,
        total_seats: int,
        available_seats: int,
        description: str | None,
    ) -> Event:
        """Persist a new event and return the refreshed entity."""
        event = Event(
            event_code=event_code,
            name=name,
            venue=venue,
            category=category,
            event_datetime=event_datetime,
            ticket_price=ticket_price,
            total_seats=total_seats,
            available_seats=available_seats,
            description=description,
        )
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def save(self, event: Event) -> Event:
        """Commit changes to an existing event and return the refreshed entity."""
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def delete(self, event: Event) -> None:
        """Delete an event record."""
        self.db.delete(event)
        self.db.commit()
