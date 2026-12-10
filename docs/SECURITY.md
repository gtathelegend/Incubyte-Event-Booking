# Security Notes & Audit

## Implemented Controls

1. **Password Security**: Passwords are hashed using bcrypt via `pwdlib` (`BcryptHasher`) and never stored or returned in API responses or logs.
2. **Authentication & JWT**:
   - Tokens are signed with `HS256` using `settings.jwt_secret_key` and include `sub`, `role`, `iat`, and `exp`.
   - `decode_access_token` requires `sub` and `exp` claims and rejects expired or tampered tokens with `401 Unauthorized`.
   - Login returns an identical `401` message for unknown emails and wrong passwords to prevent user enumeration.
3. **Authorization (RBAC)**:
   - Public registration (`POST /api/auth/register`) always assigns `role="user"` and ignores any client-supplied role.
   - Admin endpoints (`POST/PUT/DELETE /api/events`, `POST /api/events/{id}/add-seats`) enforce `require_admin` (`403 Forbidden` for regular users).
   - Booking cancellation enforces ownership (`403 Forbidden` without disclosing another user's booking details).
4. **Input Validation & Price Integrity**:
   - Pydantic v2 schemas use `extra="forbid"`, `StrictInt`, `AwareDatetime`, and `Decimal` (`Numeric(10, 2)`).
   - `available_seats`, `total_price`, `user_id`, and `status` are never accepted from booking/event creation payloads; `total_price` is always computed server-side from the locked event's `ticket_price`.
5. **SQL Injection Protection**: All queries use SQLAlchemy 2.0 ORM and bound parameters (`ILIKE` filters bind search strings safely).

## Known Limitations & Hardening Recommendations

- **Development JWT Secret Default**: `backend/app/core/config.py` includes a default placeholder `jwt_secret_key` for local convenience. In production deployments, `JWT_SECRET_KEY` **must** be set to a strong random secret (>= 32 bytes) via environment variables.
- **Browser Token Storage (`localStorage`)**: The frontend stores the JWT in `localStorage` for SPA session persistence across page refreshes. `localStorage` does not protect against XSS; this risk is mitigated by React's default escaping and avoiding `dangerouslySetInnerHTML`, and for higher-security production environments an `HttpOnly; Secure; SameSite=Lax` cookie flow is recommended.
- **Admin Provisioning**: No public admin signup endpoint exists. Admin accounts must be provisioned directly in the database or via a controlled backend script.
