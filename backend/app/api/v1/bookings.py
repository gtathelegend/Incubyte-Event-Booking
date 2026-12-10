import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.core.exceptions import (
    BookingAlreadyCancelledError,
    BookingForbiddenError,
    BookingNotFoundError,
    EventAlreadyStartedError,
    EventNotFoundError,
    InsufficientSeatsError,
)
from app.db.session import get_db
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.booking import (
    AddSeatsRequest,
    BookingCreate,
    BookingHistoryResponse,
    BookingResponse,
)
from app.schemas.event import EventResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/events", tags=["bookings"])
bookings_router = APIRouter(prefix="/bookings", tags=["bookings"])


def get_booking_service(db: Annotated[Session, Depends(get_db)]) -> BookingService:
    """Build a BookingService instance for the current request."""
    return BookingService(BookingRepository(db), EventRepository(db))


@router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event(
    event_id: uuid.UUID,
    payload: BookingCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> BookingResponse:
    """Book one or more tickets for a future event."""
    try:
        booking = booking_service.book_event(
            user_id=current_user.id,
            event_id=event_id,
            tickets=payload.tickets,
        )
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except (EventAlreadyStartedError, InsufficientSeatsError) as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    return BookingResponse.model_validate(booking)


@router.post(
    "/{event_id}/add-seats",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK,
)
def add_seats(
    event_id: uuid.UUID,
    payload: AddSeatsRequest,
    _admin: Annotated[User, Depends(require_admin)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> EventResponse:
    """Add seats to an event (admin-only)."""
    try:
        event = booking_service.add_seats(event_id=event_id, seats=payload.seats)
    except EventNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return EventResponse.model_validate(event)


@bookings_router.get(
    "/me",
    response_model=list[BookingHistoryResponse],
    status_code=status.HTTP_200_OK,
)
def get_my_bookings(
    current_user: Annotated[User, Depends(get_current_user)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[BookingHistoryResponse]:
    """Retrieve the authenticated user's booking history (newest first)."""
    bookings = booking_service.list_user_bookings(
        user_id=current_user.id,
        limit=limit,
        offset=offset,
    )
    return [BookingHistoryResponse.model_validate(booking) for booking in bookings]


@bookings_router.post(
    "/{booking_id}/cancel",
    response_model=BookingResponse,
    status_code=status.HTTP_200_OK,
)
def cancel_booking(
    booking_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    booking_service: Annotated[BookingService, Depends(get_booking_service)],
) -> BookingResponse:
    """Cancel an authenticated user's confirmed booking before the event starts."""
    try:
        booking = booking_service.cancel_booking(
            user_id=current_user.id,
            booking_id=booking_id,
        )
    except BookingNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except BookingForbiddenError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except (BookingAlreadyCancelledError, EventAlreadyStartedError) as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    return BookingResponse.model_validate(booking)
