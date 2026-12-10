class DomainError(Exception):
    """Base exception for application domain errors."""


class DuplicateEmailError(DomainError):
    """Raised when attempting to register with an email that already exists."""


class InvalidCredentialsError(DomainError):
    """Raised when login credentials are invalid."""


class DuplicateEventCodeError(DomainError):
    """Raised when an event_code already exists."""


class EventNotFoundError(DomainError):
    """Raised when an event cannot be found."""


class InvalidSeatUpdateError(DomainError):
    """Raised when total_seats is reduced below already occupied seats."""


class EventHasBookingsError(DomainError):
    """Raised when attempting to delete an event that has existing bookings."""


class InvalidSearchRangeError(DomainError):
    """Raised when search filter bounds (date or price) are inverted."""


class InsufficientSeatsError(DomainError):
    """Raised when requested tickets exceed available seats."""


class EventAlreadyStartedError(DomainError):
    """Raised when attempting to book or cancel an event that is not in the future."""


class BookingNotFoundError(DomainError):
    """Raised when a booking cannot be found."""


class BookingForbiddenError(DomainError):
    """Raised when a user attempts to act on another user's booking."""


class BookingAlreadyCancelledError(DomainError):
    """Raised when attempting to cancel a booking that is already cancelled."""
