# Security Audit Report

## 1. Scope Reviewed

- **Authentication & Authorization**: `backend/app/core/security.py`, `backend/app/core/config.py`, `backend/app/api/deps.py`, `backend/app/api/v1/auth.py`, `frontend/src/context/AuthContext.tsx`, `frontend/src/components/auth/ProtectedRoute.tsx`.
- **API & Input Validation**: `backend/app/schemas/*.py`, `backend/app/api/v1/*.py`, `backend/app/main.py` (CORS).
- **Booking & Concurrency**: `backend/app/services/booking_service.py`, `backend/app/repositories/event_repository.py`, `backend/app/repositories/booking_repository.py`.
- **Secrets & Dependencies**: `.env.example`, `.gitignore`, `git ls-files`, `npm audit`, `pip list`.

## 2. Vulnerabilities & Risks Discovered

| ID | Area | Finding | Severity | Status |
|---|---|---|---|---|
| SEC-01 | Secret Management | `Settings.jwt_secret_key` defaulted to a placeholder string even when `ENVIRONMENT=production`. | **Medium** | **Fixed** (added `@model_validator` in `config.py` + unit test) |
| SEC-02 | CORS Origins | Local Vite access via `http://127.0.0.1:5173` was blocked by CORS when only `http://localhost:5173` was configured. | **Low** | **Fixed** (added `http://127.0.0.1:5173` to `cors_origins` & `.env.example`) |
| SEC-03 | Frontend Token Storage | JWT is stored in `localStorage` (`event_booking_token`), which does not protect against XSS if untrusted HTML were ever injected. | **Low** | **Mitigated / Documented** (React JSX escaping; no `dangerouslySetInnerHTML`) |
| SEC-04 | Rate Limiting | No rate limiting is configured on `POST /api/auth/login` or `POST /api/auth/register`. | **Low** | **Open (Recommended for Prod)** |
| SEC-05 | Frontend Dev Deps | `npm audit` reported 3 transitive vulnerabilities (`1 moderate`, `2 critical`) in dev-only test tooling; `npm audit --omit=dev` reported **0** production vulnerabilities. | **Informational** | **Accepted (Dev-only)** |

## 3. Verified Security Controls

- **Password Hashing**: Bcrypt via `pwdlib` (`BcryptHasher`), never stored or returned in plaintext.
- **JWT Validation**: `HS256` with required `sub` and `exp` claims; uniform `401` responses on login failures to prevent user enumeration.
- **Role & Ownership Enforcement**: Public registration always forces `role="user"`; admin endpoints require `require_admin` (`403` for regular users); cancellation verifies `booking.user_id == current_user.id` (`403` without disclosing details).
- **SQL Injection & Tampering**: SQLAlchemy 2.0 parameterized ORM queries; Pydantic v2 `extra="forbid"`, `StrictInt`, `AwareDatetime`, and server-side `Decimal` price calculation.
- **Race Conditions / Overselling**: Atomic PostgreSQL `SELECT ... FOR UPDATE` row-level locks in `book_event`, `add_seats`, and `cancel_booking`.
- **Git Hygiene**: Zero `.env` files, virtual environments, `node_modules`, or build artifacts tracked in Git.

## 4. Recommendations

1. Set a strong random `JWT_SECRET_KEY` (>= 32 characters) and `ENVIRONMENT=production` in managed deployment environments.
2. Add reverse-proxy or middleware rate limiting (e.g., `slowapi` / Cloudflare / Render edge) on `/api/auth/*` before public production launch.
3. Consider migrating JWT storage to `HttpOnly; Secure; SameSite=Lax` cookies if strict XSS token isolation is required.
