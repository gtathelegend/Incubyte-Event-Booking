# Security Audit Report

## 1. Scope Reviewed

- **Authentication & Authorization**: `backend/app/core/security.py`, `backend/app/core/config.py`, `backend/app/api/deps.py`, `backend/app/api/v1/auth.py`, `frontend/src/context/AuthContext.tsx`, `frontend/src/components/auth/ProtectedRoute.tsx`.
- **API & Input Validation**: `backend/app/schemas/*.py`, `backend/app/api/v1/*.py`, `backend/app/main.py` (CORS & global 500 handler).
- **Booking & Concurrency**: `backend/app/services/booking_service.py`, `backend/app/repositories/event_repository.py`, `backend/app/repositories/booking_repository.py`.
- **Secrets & Dependencies**: `.env.example`, `.gitignore`, `git ls-files`, `npm audit --omit=dev`, `pip list`.

## 2. Vulnerabilities & Risks Discovered

| ID | Area | Finding | Severity | Status |
|---|---|---|---|---|
| SEC-01 | Secret Management | `Settings.jwt_secret_key` defaulted to a placeholder string even when `ENVIRONMENT=production`. | **Medium** | **Fixed** (`validate_production_settings` in `config.py` + unit test) |
| SEC-02 | Production DB Fallback | `Settings.database_url` silently fell back to `localhost:5432` when `DATABASE_URL` was missing in `ENVIRONMENT=production`. | **Medium** | **Fixed** (`_validate_production_db_url` rejects empty/local/non-Postgres URLs in `config.py` + 10 unit tests) |
| SEC-03 | Error & CORS Exposure | Unhandled 500s bypassed `CORSMiddleware`, masking backend errors behind CORS failures. | **Low** | **Fixed** (added safe JSON 500 handler inside `CORSMiddleware` in `main.py` without stack trace leakage) |
| SEC-04 | Frontend Token Storage | JWT is stored in `localStorage` (`event_booking_token`), which does not protect against XSS if untrusted HTML were ever injected. | **Low** | **Mitigated / Documented** (React JSX escaping; no `dangerouslySetInnerHTML`) |
| SEC-05 | Rate Limiting | No application-level rate limiting is configured on `POST /api/auth/login` or `POST /api/auth/register`. | **Low** | **Open (Recommended via edge/reverse proxy)** |
| SEC-06 | Frontend Dev Deps | `npm audit` reported 3 transitive vulnerabilities (`1 moderate`, `2 critical`) in dev-only test tooling; `npm audit --omit=dev` reported **0** production vulnerabilities. | **Informational** | **Accepted (Dev-only)** |

## 3. Verified Security Controls

- **Password Hashing**: Bcrypt via `pwdlib` (`BcryptHasher`), never stored or returned in plaintext.
- **JWT Validation**: `HS256` with required `sub` and `exp` claims; rejects `alg=none`, unexpected algorithms, expired tokens, and malformed `Authorization` headers; uniform `401` login responses prevent user enumeration.
- **Role & Ownership Enforcement**: Public registration always forces `role="user"`; admin endpoints require `require_admin` (`403` for regular users); cancellation verifies `booking.user_id == current_user.id` (`403` without disclosing details).
- **SQL Injection & Tampering**: SQLAlchemy 2.0 parameterized ORM queries; Pydantic v2 `extra="forbid"`, `StrictInt`, `AwareDatetime`, and server-side `Decimal` price calculation.
- **Race Conditions / Overselling**: Atomic PostgreSQL `SELECT ... FOR UPDATE` row-level locks in `book_event`, `add_seats`, and `cancel_booking`.
- **Git & Frontend Hygiene**: Zero `.env` files, virtual environments, `node_modules`, or build artifacts tracked in Git; zero secrets in frontend `VITE_*` variables.
