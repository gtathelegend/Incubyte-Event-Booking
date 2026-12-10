# API Reference

Base URL: `/api` (local default: `http://localhost:8000/api`). Interactive Swagger UI is available at `/docs`.

## Health

- `GET /api/health` → `200 OK` `{"status": "ok"}`

## Authentication

### `POST /api/auth/register`
- **Auth**: Public
- **Body**: `{"full_name": str, "email": EmailStr, "password": str (min 8)}`
- **Response (`201 Created`)**: `{"id", "full_name", "email", "role": "user", "created_at"}`
- **Errors**: `409 Conflict` (duplicate email), `422 Unprocessable Entity`

### `POST /api/auth/login`
- **Auth**: Public
- **Body**: `{"email": EmailStr, "password": str}`
- **Response (`200 OK`)**: `{"access_token": "<jwt>", "token_type": "bearer"}`
- **Errors**: `401 Unauthorized` (invalid credentials)

## Events

All event endpoints require `Authorization: Bearer <token>`.

### `GET /api/events`
- **Auth**: Authenticated (`user` or `admin`)
- **Query**: `limit` (1–100, default 20), `offset` (>= 0, default 0)
- **Response (`200 OK`)**: `EventResponse[]`

### `GET /api/events/search`
- **Auth**: Authenticated (`user` or `admin`)
- **Query**: `name`, `venue`, `category` (case-insensitive partial match), `date_from`, `date_to` (ISO-8601 timezone-aware), `min_price`, `max_price` (Decimal >= 0), `limit`, `offset`
- **Response (`200 OK`)**: `EventResponse[]`
- **Errors**: `422 Unprocessable Entity` (inverted date or price ranges)

### `POST /api/events`
- **Auth**: Admin only (`403 Forbidden` for `user`)
- **Body**: `{"event_code", "name", "venue", "category", "event_datetime", "ticket_price", "total_seats", "description?"}`
- **Response (`201 Created`)**: `EventResponse` (`available_seats` initialized to `total_seats`)
- **Errors**: `409 Conflict` (duplicate `event_code`), `422` (invalid fields or client-supplied `available_seats`)

### `PUT /api/events/{event_id}`
- **Auth**: Admin only
- **Body**: Partial update of `EventCreate` fields (`available_seats` forbidden)
- **Response (`200 OK`)**: `EventResponse`
- **Errors**: `404 Not Found`, `409 Conflict` (duplicate `event_code` or `total_seats < occupied_seats`)

### `DELETE /api/events/{event_id}`
- **Auth**: Admin only
- **Response (`204 No Content`)**
- **Errors**: `404 Not Found`, `409 Conflict` (event has existing bookings)

## Bookings & Seat Inventory

### `POST /api/events/{event_id}/book`
- **Auth**: Authenticated (`user` or `admin`)
- **Body**: `{"tickets": int >= 1}`
- **Response (`201 Created`)**: `{"id", "user_id", "event_id", "tickets", "total_price", "booked_at", "status": "confirmed", "cancelled_at": null}`
- **Errors**: `404 Not Found`, `409 Conflict` (past event or insufficient seats), `422`

### `POST /api/events/{event_id}/add-seats`
- **Auth**: Admin only
- **Body**: `{"seats": int > 0}`
- **Response (`200 OK`)**: Updated `EventResponse`
- **Errors**: `404 Not Found`, `422`

### `GET /api/bookings/me`
- **Auth**: Authenticated (`user` or `admin`)
- **Query**: `limit` (1–100, default 20), `offset` (>= 0, default 0)
- **Response (`200 OK`)**: `BookingHistoryResponse[]` (newest first, includes both `confirmed` and `cancelled` bookings, stored `total_price`, and embedded `event` summary)

### `POST /api/bookings/{booking_id}/cancel`
- **Auth**: Authenticated booking owner
- **Response (`200 OK`)**: Updated `BookingResponse` (`status: "cancelled"`, `cancelled_at` set)
- **Errors**: `403 Forbidden` (non-owner), `404 Not Found`, `409 Conflict` (already cancelled or event already started)
