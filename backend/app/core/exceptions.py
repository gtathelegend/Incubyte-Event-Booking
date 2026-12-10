class DomainError(Exception):
    """Base exception for application domain errors."""


class DuplicateEmailError(DomainError):
    """Raised when attempting to register with an email that already exists."""


class InvalidCredentialsError(DomainError):
    """Raised when login credentials are invalid."""
