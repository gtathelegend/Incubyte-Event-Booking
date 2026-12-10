import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking


class BookingRepository:
    """Data-access layer for Booking entities."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, booking: Booking) -> Booking:
        """Stage a booking in the current transaction."""
        self.db.add(booking)
        return booking

    def get_by_id_for_update(self, booking_id: uuid.UUID) -> Booking | None:
        """Fetch a booking with a PostgreSQL row-level FOR UPDATE lock."""
        stmt = select(Booking).where(Booking.id == booking_id).with_for_update()
        return self.db.scalar(stmt)

    def list_by_user(
        self,
        *,
        user_id: uuid.UUID,
        limit: int,
        offset: int,
    ) -> list[Booking]:
        """Return paginated bookings for a user ordered newest first."""
        stmt = (
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
            .limit(limit)
            .offset(offset)
        )
        return list(self.db.scalars(stmt).all())
