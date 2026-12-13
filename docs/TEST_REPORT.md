# Test Report

## Backend Test Suite (`pytest`)

- **Command**: `.\.venv\Scripts\pytest.exe` (executed against PostgreSQL `event_booking_test`)
- **Total Executed**: **55**
- **Passed**: **55**
- **Failed**: **0**
- **Skipped**: **0**
- **Duration**: `21.01s`
- **Lint & Format**:
  - `.\.venv\Scripts\ruff.exe check app tests` → `All checks passed!`
  - `.\.venv\Scripts\ruff.exe format --check app tests` → `46 files already formatted`
- **Migrations**:
  - `.\.venv\Scripts\alembic.exe current` → `521ba1275dd6 (head)`
  - `.\.venv\Scripts\alembic.exe check` → `No new upgrade operations detected.`

### Backend Coverage Breakdown
- `tests/unit/test_security.py`: 6 passed (bcrypt hashing, JWT claims/expiry/signature, algorithm rejection, production `JWT_SECRET_KEY` guard)
- `tests/integration/test_health.py`: 1 passed
- `tests/integration/test_models.py`: 12 passed (UUID PKs, relationships, `UNIQUE` & PostgreSQL `CHECK` constraints)
- `tests/integration/test_auth.py`: 7 passed (register, `409` duplicate, role escalation prevention, login, `401` uniformity, `get_current_user`, `require_admin`)
- `tests/integration/test_events.py`: 7 passed (admin CRUD, RBAC, search filters, pagination, `DELETE` protection when bookings exist)
- `tests/integration/test_bookings.py`: 13 passed (ticket booking, `Decimal` pricing, client tampering rejection, admin `add-seats`)
- `tests/integration/test_booking_history_and_cancel.py`: 5 passed (`GET /api/bookings/me`, stored `total_price`, `POST /api/bookings/{id}/cancel`, seat restoration)
- `tests/integration/test_booking_concurrency.py`: 4 passed (multi-threaded PostgreSQL `SELECT ... FOR UPDATE` overselling prevention, concurrent cancellation, mixed book+cancel)

## Frontend Test Suite & Build (`Vitest` + `TypeScript` + `Vite`)

- **Test Command**: `npm test` (`vitest run`)
- **Test Files**: **6 passed (6 total)**
- **Total Tests**: **14 passed**, **0 failed**, **0 skipped** (`7.72s`–`10.79s`)
- **TypeScript Check**: `npx tsc --noEmit` → **0 errors**
- **Production Build**: `npm run build` (`tsc -b && vite build`) → **Passed** (`64 modules transformed`, `dist/` built in `1.05s`)

### Frontend Coverage Breakdown
- `src/App.test.tsx`: 1 passed
- `src/tests/home.test.tsx`: 2 passed
- `src/tests/auth.test.tsx`: 4 passed
- `src/tests/events.test.tsx`: 3 passed
- `src/tests/bookings.test.tsx`: 2 passed
- `src/tests/admin.test.tsx`: 2 passed

## Known Limitations

- Frontend Vitest component tests use mocked API modules (`vi.mock`); real backend integration is covered by backend `pytest` against PostgreSQL and live HTTP E2E checks.
- Automated headless browser visual/console inspection was not executed; screenshots in `screenshots/` were captured manually.
