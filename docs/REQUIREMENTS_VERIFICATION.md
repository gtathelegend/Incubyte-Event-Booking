# Requirements Verification Checklist

| Requirement | Implementation | Status |
|---|---|---|
| User registration (`POST /api/auth/register`) | `backend/app/api/v1/auth.py` — hashes password with bcrypt, forces `role="user"`, rejects duplicate email with `409` | **PASS** |
| User login (`POST /api/auth/login`) | `backend/app/api/v1/auth.py` — returns signed JWT (`sub`, `role`, `exp`), uniform `401` on bad credentials | **PASS** |
| Admin-only event creation (`POST /api/events`) | `backend/app/api/v1/events.py` — `require_admin`, initializes `available_seats = total_seats`, `409` on duplicate `event_code` | **PASS** |
| Authenticated event listing (`GET /api/events`) | `backend/app/api/v1/events.py` — `get_current_user`, pagination (`limit`, `offset`) | **PASS** |
| Event search & filtering (`GET /api/events/search`) | `backend/app/api/v1/events.py` — `name`, `venue`, `category` (ILIKE), `date_from`/`date_to`, `min_price`/`max_price`, range validation (`422`) | **PASS** |
| Admin-only event update (`PUT /api/events/{event_id}`) | `backend/app/api/v1/events.py` — preserves omitted fields, blocks reducing `total_seats` below occupied seats (`409`), forbids client `available_seats` | **PASS** |
| Admin-only event deletion (`DELETE /api/events/{event_id}`) | `backend/app/api/v1/events.py` — `204` when unbooked; `409` when bookings exist (`ON DELETE RESTRICT` preserves history) | **PASS** |
| Atomic ticket booking (`POST /api/events/{event_id}/book`) | `backend/app/api/v1/bookings.py` — `SELECT ... FOR UPDATE`, future event check, server-side `Decimal` `total_price`, prevents overselling | **PASS** |
| Admin seat addition (`POST /api/events/{event_id}/add-seats`) | `backend/app/api/v1/bookings.py` — `require_admin`, atomically increments `total_seats` and `available_seats` | **PASS** |
| Booking history (`GET /api/bookings/me`) | `backend/app/api/v1/bookings.py` — user-isolated, newest first, includes confirmed & cancelled, preserves stored `total_price` | **PASS (route is `/api/bookings/me`)** |
| Booking cancellation (`POST /api/bookings/{booking_id}/cancel`) | `backend/app/api/v1/bookings.py` — owner-only (`403`), pre-event check, idempotent `409`, restores `available_seats` atomically | **PASS (route is `POST /api/bookings/{id}/cancel`)** |
| Frontend SPA (Auth, Events, Booking, History, Admin, Home) | `frontend/src/` — React + TS + Tailwind CSS + Vela-inspired redesign + Vitest suite | **PASS** |
