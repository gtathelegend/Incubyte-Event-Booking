# Backend — Phase 2 Reference

## Environment Variables

Configure via `backend/.env` (see `.env.example`):

- `DATABASE_URL`: PostgreSQL connection string for development (default: `postgresql+psycopg://postgres:postgres_password@localhost:5432/event_booking`).
- `TEST_DATABASE_URL`: PostgreSQL connection string for tests (default: `postgresql+psycopg://postgres:postgres_password@localhost:5432/event_booking_test`).
- `JWT_SECRET_KEY`: Secret key used to sign/verify JWTs (set a strong random value in production).
- `JWT_ALGORITHM`: Signing algorithm (default: `HS256`).
- `ACCESS_TOKEN_EXPIRE_MINUTES`: Access token lifetime in minutes (default: `60`).
- `CORS_ORIGINS`: Allowed frontend origins.

## Database Migrations (Alembic)

```bash
# Apply all migrations
.\.venv\Scripts\alembic.exe upgrade head

# Roll back one migration
.\.venv\Scripts\alembic.exe downgrade -1
```

## Authentication Endpoints

- `POST /api/auth/register`
  - Accepts `full_name`, `email`, `password` (min 8 chars).
  - Hashes password with bcrypt (`pwdlib`), assigns `user` role automatically, and returns `201 Created` (`id`, `full_name`, `email`, `role`, `created_at`).
  - Returns `409 Conflict` for duplicate emails.
- `POST /api/auth/login`
  - Accepts `email` and `password`.
  - Returns `200 OK` with `{"access_token": "<jwt>", "token_type": "bearer"}`.
  - Returns `401 Unauthorized` with a generic error for invalid credentials.

## Running Backend Tests

```bash
.\.venv\Scripts\pytest.exe
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\ruff.exe format --check app tests
```
