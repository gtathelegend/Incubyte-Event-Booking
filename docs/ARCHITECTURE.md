# Architecture Overview

## Monorepo Layout

The project is organized as a monorepo separating backend and frontend concerns:

- `backend/` — Python 3.12 + FastAPI + SQLAlchemy 2.0 + Alembic + PostgreSQL
- `frontend/` — React 19 + TypeScript + Vite + Tailwind CSS + React Router
- `docker/` & `docker-compose.yml` — PostgreSQL 16 service with `event_booking` and `event_booking_test` databases

## Backend Layered Architecture

1. **API Layer (`backend/app/api/`)**:
   - FastAPI routers (`auth.py`, `events.py`, `bookings.py`, `health.py`) and auth dependencies (`deps.py`: `get_current_user`, `require_admin`).
   - Responsible only for HTTP request/response handling, status codes, and translating domain exceptions into HTTP responses.
2. **Schema Layer (`backend/app/schemas/`)**:
   - Pydantic v2 DTOs (`auth.py`, `event.py`, `booking.py`) enforcing strict input validation (`extra="forbid"`, `AwareDatetime`, `StrictInt`, `Decimal` pricing).
3. **Service Layer (`backend/app/services/`)**:
   - Business rules and transaction boundaries (`AuthService`, `EventService`, `BookingService`).
   - Enforces seat availability, future-event checks, server-side `Decimal` price calculation, ownership checks, and atomic commit/rollback.
4. **Repository Layer (`backend/app/repositories/`)**:
   - SQLAlchemy 2.0 data access (`UserRepository`, `EventRepository`, `BookingRepository`), including PostgreSQL row-level locking (`SELECT ... FOR UPDATE` via `.with_for_update()`).
5. **Model Layer (`backend/app/models/`)**:
   - SQLAlchemy ORM entities (`User`, `Event`, `Booking`) with UUID primary keys, UTC `TIMESTAMPTZ` columns, `Numeric(10, 2)` monetary fields, `ON DELETE RESTRICT` foreign keys, and database-level `CHECK` constraints.

## Concurrency & Deadlock Prevention

- **Booking creation (`book_event`)**: Acquires `FOR UPDATE` on the target `events` row, checks `event_datetime > now(UTC)` and `available_seats >= tickets`, decrements `available_seats`, inserts the `Booking`, and commits atomically.
- **Booking cancellation (`cancel_booking`)**: Acquires `FOR UPDATE` on the `bookings` row first (checking existence, ownership, and `status == 'confirmed'`), then acquires `FOR UPDATE` on the `events` row, verifies the event has not started, sets `status = 'cancelled'` + `cancelled_at`, restores `available_seats`, and commits atomically.
- Because `book_event` never locks existing `bookings` rows, there is no lock-order cycle between booking creation and cancellation.

## Frontend Architecture

- `src/api/` — Typed fetch client (`client.ts`) with JWT header injection, `401` session-clearing callback, and domain modules (`auth.ts`, `events.ts`, `bookings.ts`).
- `src/context/AuthContext.tsx` — Central authentication state derived from the stored JWT (`user`, `isAuthenticated`, `isAdmin`, `login`, `register`, `logout`).
- `src/components/` — Reusable layout (`AppLayout`), route guards (`ProtectedRoute`, `AdminRoute`), and UI primitives (`Alert`, `ConfirmDialog`).
- `src/features/` — Feature-sliced pages and modals (`auth`, `events`, `bookings`, `admin`).
