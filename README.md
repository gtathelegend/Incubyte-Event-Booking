# Incubyte Event Ticket Booking System (EventHub)

[![CI](https://github.com/gtathelegend/Incubyte-Event-Booking/actions/workflows/ci.yml/badge.svg)](https://github.com/gtathelegend/Incubyte-Event-Booking/actions/workflows/ci.yml)

Full-stack Event Ticket Booking System built for the **Incubyte Software Craftsperson Apprenticeship** assessment using **FastAPI**, **PostgreSQL**, **SQLAlchemy 2.0**, **Alembic**, **React**, **TypeScript**, **Vite**, and **Tailwind CSS**, developed with **Test-Driven Development (TDD)**.

---

## Problem Statement

Event ticketing platforms must handle concurrent seat reservations without overselling, preserve historical booking prices even if ticket prices change later, enforce strict role-based access control between attendees and organizers, and provide a responsive, intuitive discovery and booking experience.

---

## Key Features

- **Home & Event Discovery**: Vela-inspired warm editorial interface with cycling pastel hero, debounced multi-criteria search (`name`, `venue`, `category`, date range, price range), and pagination.
- **Authentication & RBAC**: User registration (`user` role enforced), JWT login, protected SPA routes, and admin-only event management.
- **Atomic Ticket Booking**: Server-side `Decimal` price calculation, strict integer validation, and PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) to prevent overselling under concurrent requests.
- **Booking History & Cancellation**: User-isolated booking history (newest first, preserving stored `total_price`), pre-event cancellation with confirmation dialog, and atomic seat restoration.
- **Admin Event Management**: Create, update, delete (blocked when bookings exist to preserve history), and add seats to events.

---

## Technology Stack & Architecture

- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL 16, PyJWT, `pwdlib[bcrypt]`, Pytest, Ruff
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Vitest, React Testing Library
- **Architecture**: Layered backend (`API → Schema → Service → Repository → Model`) and feature-sliced frontend (`api/`, `context/`, `components/`, `features/`).

Technical documentation:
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

## Prerequisites

- Python 3.12+
- Node.js 20+ and npm
- Docker & Docker Compose

---

## Installation & Local Setup

### 1. Start PostgreSQL

```bash
docker compose up -d postgres
```

Initializes both `event_booking` (development) and `event_booking_test` (test) databases via [init-test-db.sql](docker/postgres/init-test-db.sql).

### 2. Backend Setup & Migrations

```bash
cd backend
cp .env.example .env
python -m venv .venv
.\.venv\Scripts\pip.exe install -e ".[dev]"
.\.venv\Scripts\alembic.exe upgrade head
```

Start the FastAPI backend:

```bash
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://localhost:8000/docs`

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend app: `http://localhost:5173`

### 4. Demo Data & Accounts (Optional)

Seed idempotent sample users, 6 upcoming events, and sample bookings:

```bash
cd backend
.\.venv\Scripts\python.exe -m app.db.seed
```

Seeded local test credentials:
- **Standard user**: `user@example.com` / `UserPass123!`
- **Admin user**: `admin@example.com` / `AdminPass123!`

To promote any registered user to `admin` manually:

```bash
docker exec incubyte_event_booking_db psql -U postgres -d event_booking -c "UPDATE users SET role = 'admin' WHERE email = '<admin-email>';"
```

---

## API Documentation

See [docs/API.md](docs/API.md) for full request/response contracts:
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/events`, `GET /api/events/search`, `POST /api/events`, `PUT /api/events/{event_id}`, `DELETE /api/events/{event_id}`
- `POST /api/events/{event_id}/book`, `POST /api/events/{event_id}/add-seats`
- `GET /api/bookings/me`, `POST /api/bookings/{booking_id}/cancel`
- `GET /api/health`

---

## Testing Instructions

### Backend (`pytest` + `ruff`)

```bash
cd backend
.\.venv\Scripts\pytest.exe
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\ruff.exe format --check app tests
```

### Frontend (`vitest` + `tsc` + `vite build`)

```bash
cd frontend
npm test
npx tsc --noEmit
npm run build
```

### Continuous Integration (GitHub Actions)

Every push and pull request targeting `main` runs [.github/workflows/ci.yml](.github/workflows/ci.yml) with two parallel jobs:
- **Backend (`backend`)**: Starts PostgreSQL 16, creates `event_booking_test`, runs `alembic upgrade head` / `alembic check`, runs `ruff check` & `ruff format --check`, and executes the full `pytest` suite.
- **Frontend (`frontend`)**: Installs locked dependencies (`npm ci`), runs `npm test` (Vitest), `npx tsc --noEmit`, and `npm run build` (Vite).

---

## Security Considerations & Known Limitations

- **Production Secret Guard**: `backend/app/core/config.py` rejects the default or short (< 32 chars) `JWT_SECRET_KEY` when `ENVIRONMENT=production`.
- **Browser Token Storage**: The SPA stores JWTs in `localStorage` for refresh persistence; this does not protect against XSS and is mitigated by React's automatic JSX escaping (no `dangerouslySetInnerHTML`).
- **Rate Limiting**: Not yet configured at the application layer for `/api/auth/*` (recommended via reverse proxy / edge in production).
- See [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) for the full audit.

---

## Future Improvements

- Migrate JWT transport to `HttpOnly; Secure; SameSite=Lax` cookies.
- Add rate limiting on authentication endpoints.
- Add automated Playwright end-to-end browser tests in CI.

---

## My AI Usage

- **AI Tools Used**: Antigravity AI coding assistant (Gemini).
- **How AI Assisted**:
  - Helped scaffold the monorepo layered architecture, SQLAlchemy 2.0 models, Alembic migrations, and FastAPI endpoints following TDD.
  - Assisted in writing Pytest unit, integration, and multi-threaded PostgreSQL concurrency tests, as well as Vitest + React Testing Library frontend tests.
  - Assisted in implementing the Vela-inspired React + Tailwind CSS frontend redesign and technical documentation.
- **Engineering Decisions & Verification**:
  - Architectural boundaries, exact assessment field/endpoint requirements, `SELECT ... FOR UPDATE` locking strategy, and UI direction were reviewed and directed by me.
  - Every generated change was validated locally by running `pytest` against PostgreSQL, `ruff`, `vitest`, `tsc --noEmit`, `vite build`, and live full-stack testing (including capturing the screenshots in `screenshots/`).
- **Prompt Histories**: Unedited AI conversation histories and share links are stored in [prompts/](prompts/README.md) (`prompts/chatgpt/share-links.md` and `prompts/antigravity/session-13c72975.jsonl`).
