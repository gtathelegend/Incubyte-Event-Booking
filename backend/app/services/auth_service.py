from sqlalchemy.exc import IntegrityError

from app.core.exceptions import DuplicateEmailError, InvalidCredentialsError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse


class AuthService:
    """Business logic for user registration and authentication."""

    def __init__(self, user_repo: UserRepository) -> None:
        self.user_repo = user_repo

    def register(self, payload: RegisterRequest) -> User:
        """Register a new standard user account with a hashed password."""
        normalized_email = payload.email.strip().lower()
        if self.user_repo.get_by_email(normalized_email) is not None:
            raise DuplicateEmailError("An account with this email already exists.")

        try:
            return self.user_repo.create(
                full_name=payload.full_name.strip(),
                email=normalized_email,
                hashed_password=hash_password(payload.password),
                role=UserRole.USER.value,
            )
        except IntegrityError as exc:
            self.user_repo.db.rollback()
            raise DuplicateEmailError("An account with this email already exists.") from exc

    def login(self, payload: LoginRequest) -> TokenResponse:
        """Authenticate credentials and issue a signed JWT access token."""
        normalized_email = payload.email.strip().lower()
        user = self.user_repo.get_by_email(normalized_email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise InvalidCredentialsError("Invalid email or password.")

        access_token = create_access_token(subject=str(user.id), role=user.role)
        return TokenResponse(access_token=access_token)
