# Testing Strategy & Execution

## Methodology

All backend and frontend features were developed following Test-Driven Development (Red → Green → Refactor).

## Backend Tests (`pytest`)

- **Database**: Integration and concurrency tests run against the real PostgreSQL `event_booking_test` database (not SQLite) so `CHECK` constraints, `ON DELETE RESTRICT` foreign keys, and `SELECT ... FOR UPDATE` row-level locking are tested authentically.
- **Suites**:
  - `tests/unit/test_security.py` — Password hashing/verification and JWT claims/expiration/signature validation.
  - `tests/integration/test_health.py` — Health endpoint.
  - `tests/integration/test_models.py` — SQLAlchemy model relationships and PostgreSQL `CHECK` / `UNIQUE` constraints.
  - `tests/integration/test_auth.py` — Registration, duplicate `409`, role escalation prevention, login, and `get_current_user` / `require_admin` dependencies.
  - `tests/integration/test_events.py` — Admin CRUD, authenticated listing/search/filtering, pagination, and booking-history deletion protection.
  - `tests/integration/test_bookings.py` — Ticket booking validation, server-side `Decimal` pricing, client tampering rejection, and admin `add-seats`.
  - `tests/integration/test_booking_history_and_cancel.py` — User-isolated booking history, stored price preservation, and cancellation invariants.
  - `tests/integration/test_booking_concurrency.py` — Multi-threaded PostgreSQL concurrency tests using `TestingSessionLocal` and `threading.Barrier` (overselling prevention, concurrent cancellations of the same booking, mixed book+cancel invariants).

### Run Backend Tests & Linter

```bash
cd backend
.\.venv\Scripts\pytest.exe
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\ruff.exe format --check app tests
```

## Frontend Tests (`Vitest` + React Testing Library)

- **Suites**:
  - `src/App.test.tsx` — Brand header smoke test.
  - `src/tests/auth.test.tsx` — Registration validation, duplicate email error, login/logout, protected & admin route guards.
  - `src/tests/events.test.tsx` — Event loading/empty/error states, debounced combined search, clear filters, pagination, booking modal validation, and availability refresh.
  - `src/tests/bookings.test.tsx` — Booking history rendering, stored `total_price`, status badges, and cancellation confirmation dialog.
  - `src/tests/admin.test.tsx` — Admin-only guard, event create/edit/delete, `add-seats`, and deletion `409` error handling.

### Run Frontend Tests, Typecheck & Build

```bash
cd frontend
npm test
npx tsc --noEmit
npm run build
```
