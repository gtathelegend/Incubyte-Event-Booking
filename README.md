# Incubyte Event Ticket Booking System (EventHub)

[![CI](https://github.com/gtathelegend/Incubyte-Event-Booking/actions/workflows/ci.yml/badge.svg)](https://github.com/gtathelegend/Incubyte-Event-Booking/actions/workflows/ci.yml)

Full-stack Event Ticket Booking System built for the **Incubyte Software Craftsperson Apprenticeship** assessment using **FastAPI**, **PostgreSQL (Neon)**, **SQLAlchemy 2.0**, **Alembic**, **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS v4**, developed with **Test-Driven Development (TDD)**.

- **Live Frontend**: https://event-booking.vedaangsharma.in
- **Live Backend API**: https://event-booking-backend-wine.vercel.app
- **Live Swagger Docs**: https://event-booking-backend-wine.vercel.app/docs
- **GitHub Repository**: https://github.com/gtathelegend/Incubyte-Event-Booking

---

## Problem Statement

Event ticketing platforms must handle concurrent seat reservations without overselling, preserve historical booking prices even when ticket prices change later, enforce strict role-based access control between attendees and administrators, and provide a responsive, intuitive discovery and booking workflow.

---

## Major Features & Capabilities

### User Capabilities
- **Authentication**: Register (`user` role enforced) and log in with JWT bearer tokens; automatic session cleanup on expired or `401` responses.
- **Event Discovery & Search**: Browse paginated upcoming events and filter by `name`, `venue`, `category`, date range (`date_from`–`date_to`), and price range (`min_price`–`max_price`).
- **Ticket Booking**: Reserve one or more tickets with live total estimation and server-side authoritative price calculation.
- **My Bookings & Cancellation**: View confirmed and cancelled bookings (newest first) and cancel eligible confirmed bookings prior to event start.

### Admin Capabilities
- **Event Management**: Create, update, and delete events via `POST /api/events`, `PUT /api/events/{event_id}`, and `DELETE /api/events/{event_id}`.
- **Seat Inventory**: Add seats to existing events via `POST /api/events/{event_id}/add-seats` without disrupting existing bookings.

### Booking Rules & Business Logic
- **Unique Event Codes**: Duplicate `event_code` values are rejected with `409 Conflict`.
- **Seat & Ticket Validation**: `tickets` must be a positive integer (`>= 1`) and cannot exceed `available_seats`.
- **No Past-Event Bookings**: Events whose `event_datetime` has already passed cannot be booked (`409 Conflict`).
- **Authoritative Pricing**: `total_price` is always computed server-side using `Decimal` arithmetic (`Numeric(10, 2)`) and preserved on the booking record.
- **Cancellation Rules**: Only the booking owner can cancel (`403 Forbidden` for others), only before `event_datetime`, and a booking cannot be cancelled twice (`409 Conflict`). Cancellation atomically restores `available_seats`.
- **Concurrency Safety**: Booking creation and cancellation acquire PostgreSQL row-level locks (`SELECT ... FOR UPDATE`) inside atomic transactions to prevent overselling and double-restoration.
- **History Preservation**: Events with existing bookings cannot be deleted (`ON DELETE RESTRICT` + `409 Conflict`).

---

## Technology Stack & Architecture

- **Frontend**: React 19, TypeScript, Vite 7, Tailwind CSS v4, React Router v7, Vitest, React Testing Library
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, `psycopg[binary]` (v3), Pydantic Settings, PyJWT, `pwdlib[bcrypt]`, Pytest, Ruff
- **Database**: PostgreSQL 16 (Docker Compose locally; Neon serverless PostgreSQL in production)
- **Hosting & CI**: Vercel (separate Frontend and Backend serverless projects) + GitHub Actions CI

### Architecture Overview
- **Frontend (`frontend/src/`)**: Feature-sliced SPA (`api/`, `context/`, `components/`, `features/home`, `features/auth`, `features/events`, `features/bookings`, `features/admin`) consuming `VITE_API_BASE_URL`.
- **Backend (`backend/app/`)**: Clean layered architecture (`API Routers → Pydantic Schemas → Services → Repositories → SQLAlchemy Models`).
- **Database**: Neon pooled URL (`DATABASE_URL`) for serverless runtime (`NullPool` in production) and direct unpooled URL (`DIRECT_DATABASE_URL`) for Alembic migrations.

Additional documentation:
- [Architecture Overview](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Testing Guide & Report](docs/TEST_REPORT.md)
- [Requirements Verification](docs/REQUIREMENTS_VERIFICATION.md)
- [Security Audit](docs/SECURITY_AUDIT.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Final Submission Checklist](docs/FINAL_SUBMISSION_CHECKLIST.md)

---

## Application Screenshots

### Homepage & Event Discovery
![Home Hero](screenshots/home.png)
![Home Platform Features](screenshots/home-2.png)
![Event Page](screenshots/event-page.png)
![Events Discovery](screenshots/events.png)
![Events Filtered View](screenshots/events-2.png)

### Authentication
![Register](screenshots/register.png)
![Sign In](screenshots/sign-in.png)

### Ticket Booking
![Book Ticket Modal](screenshots/book-ticket.png)

### User Bookings
![My Bookings](screenshots/my-bookings.png)

### Admin Functionality
![Admin Dashboard](screenshots/admin.png)
![Admin Create Event](screenshots/admin-add-event.png)

---

## Project Structure

```text
Incubyte-Event-Booking/
├── .github/workflows/ci.yml      # GitHub Actions CI (Backend + Frontend)
├── docker-compose.yml            # Local PostgreSQL 16 service
├── docker/postgres/              # Test DB initialization script
├── backend/
│   ├── api/index.py              # Vercel Python serverless entrypoint
│   ├── vercel.json               # Vercel backend routing config
│   ├── requirements.txt          # Production runtime dependencies
│   ├── pyproject.toml            # Project metadata, Ruff, Pytest config
│   ├── alembic/                  # Database migrations
│   ├── app/
│   │   ├── api/v1/               # FastAPI routers & auth dependencies
│   │   ├── core/                 # Config, security, domain exceptions
│   │   ├── db/                   # Base, session/engine, seed script
│   │   ├── models/               # User, Event, Booking ORM models
│   │   ├── repositories/         # Data access & FOR UPDATE locking
│   │   ├── schemas/              # Pydantic v2 DTOs
│   │   └── services/             # Business rules & transactions
│   └── tests/                    # Unit, integration & concurrency tests
├── frontend/
│   ├── vercel.json               # Vercel SPA rewrite config
│   ├── package.json              # Frontend dependencies & scripts
│   └── src/                      # React + TS + Tailwind application & tests
├── docs/                         # Architecture, API, Security, Testing, Deployment
├── prompts/                      # Unedited AI conversation histories & links
└── screenshots/                  # Application screenshots
```

---

## Local Development Setup

### Prerequisites
- Python 3.12+
- Node.js 20+ and npm
- Docker & Docker Compose

### 1. Start Local PostgreSQL

```bash
docker compose up -d postgres
```

Starts PostgreSQL 16 on `localhost:5432` and creates both `event_booking` and `event_booking_test` via [init-test-db.sql](docker/postgres/init-test-db.sql).

### 2. Environment Configuration

Copy the example files and fill in your local values (never commit `.env` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key variables:
- **Backend (`backend/.env`)**:
  - `ENVIRONMENT=development`
  - `DATABASE_URL=postgresql+psycopg://<user>:<password>@localhost:5432/event_booking`
  - `DIRECT_DATABASE_URL=` *(optional locally; used for Neon unpooled migrations)*
  - `TEST_DATABASE_URL=postgresql+psycopg://<user>:<password>@localhost:5432/event_booking_test`
  - `JWT_SECRET_KEY=<your-local-secret>` *(must be >= 32 chars and non-default in `production`)*
  - `CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]`
- **Frontend (`frontend/.env`)**:
  - `VITE_API_BASE_URL=http://localhost:8000/api`

### 3. Backend Setup, Migrations & Startup

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -e ".[dev]"
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

*(Optional)* Seed sample events and local test accounts via `.\.venv\Scripts\python.exe -m app.db.seed` (see [seed.py](backend/app/db/seed.py)). To promote any registered user to admin:

```bash
docker exec incubyte_event_booking_db psql -U postgres -d event_booking -c "UPDATE users SET role = 'admin' WHERE email = '<admin-email>';"
```

### 4. Frontend Setup & Startup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Testing & Linting

### Backend (`pytest` + `ruff` + `alembic`)

```bash
cd backend
.\.venv\Scripts\pytest.exe
.\.venv\Scripts\ruff.exe check app tests api
.\.venv\Scripts\ruff.exe format --check app tests api
.\.venv\Scripts\alembic.exe current
.\.venv\Scripts\alembic.exe check
```

### Frontend (`vitest` + `tsc` + `vite build`)

```bash
cd frontend
npm test
npx tsc --noEmit
npm run build
```

### Continuous Integration (GitHub Actions)

Every push and pull request targeting `main` runs [.github/workflows/ci.yml](.github/workflows/ci.yml):
- **Backend (`backend`)**: PostgreSQL 16 service container, isolated `event_booking_test` DB, `alembic upgrade head` / `alembic check`, `ruff check` & `ruff format --check`, and `pytest`.
- **Frontend (`frontend`)**: `npm ci`, `npm test` (Vitest), `npx tsc --noEmit`, and `npm run build` (Vite).

---

## Security Features

- **Password Hashing**: Bcrypt hashing via `pwdlib` (`BcryptHasher`).
- **JWT Validation**: `HS256` tokens with `sub`, `role`, `iat`, `exp`; rejects `alg=none`, unexpected algorithms, expired tokens, and malformed `Authorization` headers.
- **Production Guards**: `Settings.validate_production_settings` rejects default/short `JWT_SECRET_KEY` values and `localhost`/empty `DATABASE_URL` values when `ENVIRONMENT=production`.
- **Role & Ownership Enforcement**: Public registration always assigns `role="user"`; admin routes enforce `require_admin`; cancellations enforce booking ownership.
- **SQL Injection & Mass Assignment Protection**: SQLAlchemy parameterized ORM queries and Pydantic v2 `extra="forbid"` schemas.

See [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) for the complete security review.

---

## Deployment

Deployed as two Vercel projects (`frontend/` and `backend/`) backed by Neon PostgreSQL. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full configuration and troubleshooting details.

---

## My AI Usage

- **AI Tools Used**: ChatGPT and Antigravity AI (Gemini).
- **How AI Assisted**:
  - Assisted with initial assessment planning, monorepo layered architecture, SQLAlchemy 2.0 models, Alembic migrations, and FastAPI endpoints following TDD.
  - Assisted with writing Pytest unit, integration, and PostgreSQL concurrency tests, Vitest + React Testing Library frontend tests, and the Vela-inspired React + Tailwind CSS UI.
  - Assisted with CI/CD workflow setup, Vercel + Neon deployment configuration, and security/audit documentation.
- **Engineering Decisions & Verification**:
  - Architectural boundaries, assessment field/endpoint contracts, `SELECT ... FOR UPDATE` locking strategy, production config guards, and UI direction were directed and reviewed by me.
  - Every change was verified via `pytest`, `ruff`, `vitest`, `tsc --noEmit`, `vite build`, GitHub Actions CI, and live Vercel + Neon testing.
- **Prompt Histories**: Unedited AI conversation histories and share links are stored in [prompts/](prompts/README.md).

---

## License

No `LICENSE` file is currently present in this repository. All rights reserved by the author unless a license is added.
