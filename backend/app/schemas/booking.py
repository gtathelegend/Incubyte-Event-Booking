import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StrictInt

from app.models.booking import BookingStatus


class BookingCreate(BaseModel):
    """Payload for booking tickets for an event."""

    model_config = ConfigDict(extra="forbid")

    tickets: StrictInt = Field(ge=1)


class AddSeatsRequest(BaseModel):
    """Payload for adding seats to an event (admin-only)."""

    model_config = ConfigDict(extra="forbid")

    seats: StrictInt = Field(gt=0)


class BookingResponse(BaseModel):
    """Public representation of a booking."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    event_id: uuid.UUID
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus
    cancelled_at: datetime | None


class BookingEventSummary(BaseModel):
    """Event details embedded in booking history items."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: Decimal


class BookingHistoryResponse(BookingResponse):
    """Booking history entry including associated event summary."""

    event: BookingEventSummary
