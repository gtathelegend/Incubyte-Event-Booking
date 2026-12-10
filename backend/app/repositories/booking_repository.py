from sqlalchemy.orm import Session

from app.models.booking import Booking


class BookingRepository:
    """Data-access layer for Booking entities."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, booking: Booking) -> Booking:
        """Stage a booking in the current transaction."""
        self.db.add(booking)
        return booking
