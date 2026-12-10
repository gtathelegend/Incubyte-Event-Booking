# Incubyte Event Ticket Booking System

Full-stack Event Ticket Booking System built for the Incubyte Software Craftsperson Apprenticeship assessment using **FastAPI**, **PostgreSQL**, **SQLAlchemy 2.0**, **Alembic**, **React**, **TypeScript**, **Vite**, and **Tailwind CSS**, following **Test-Driven Development (TDD)**.

---

## Features

- **Authentication & RBAC**: User registration, JWT login, role-based access control (`user` / `admin`), protected SPA routes, and automatic session cleanup on expired tokens.
- **Event Discovery & Search**: Paginated event listing, debounced multi-criteria search (`name`, `venue`, `category`, date range, price range), and range validation.
- **Atomic Ticket Booking**: Server-side `Decimal` pricing, seat availability validation, and PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) to prevent overselling under concurrent requests.
- **Booking History & Cancellation**: User-isolated booking history (newest first, preserving historical `total_price`), pre-event cancellation with confirmation dialog, and atomic seat restoration.
- **Admin Event Management**: Create, update, delete (blocked when bookings exist), and add seats to events.

---

## Technology Stack & Architecture

- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL 16, PyJWT, `pwdlib[bcrypt]`, Pytest, Ruff
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Vitest, React Testing Library
- **Architecture**: Layered backend (`API → Schema → Service → Repository → Model`) and feature-based frontend (`api/`, `context/`, `components/`, `features/`).

Detailed documentation:
- [Architecture Overview](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Testing Guide](docs/TESTING.md)
- [Security Notes](docs/SECURITY.md)

---

## Prerequisites

- Python 3.12+
- Node.js 20+ and npm
- Docker & Docker Compose (for PostgreSQL)

---

## Local Setup

### 1. Start PostgreSQL

```bash
docker compose up -d postgres
```

This starts PostgreSQL 16 on `localhost:5432` and initializes both `event_booking` (development) and `event_booking_test` (test) databases via [init-test-db.sql](docker/postgres/init-test-db.sql).

### 2. Backend Setup & Migrations

```bash
cd backend
cp .env.example .env
python -m venv .venv
.\.venv\Scripts\pip.exe install -e ".[dev]"
.\.venv\Scripts\alembic.exe upgrade head
```

Start the backend API server:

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

### 4. Admin Account Provisioning

Public registration (`POST /api/auth/register`) always creates a standard `user` account. To promote an existing registered user to `admin` in local development:

```bash
docker exec incubyte_event_booking_db psql -U postgres -d event_booking -c "UPDATE users SET role = 'admin' WHERE email = '<admin-email>';"
```

---

## Running Tests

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

---

## Screenshots

*Screenshots are pending manual capture from the running application:*
- `[ ]` Login & Registration screens
- `[ ]` Event Discovery & Search filters
- `[ ]` Ticket Booking modal
- `[ ]` My Bookings & Cancellation dialog
- `[ ]` Admin Event Management dashboard

---

## Known Limitations

- Frontend `localStorage` JWT persistence does not protect against XSS (see [docs/SECURITY.md](docs/SECURITY.md)).
- `JWT_SECRET_KEY` in `backend/app/core/config.py` has a development fallback and must be overridden via environment variables in production.
- Visual browser responsiveness was implemented via Tailwind CSS breakpoints but has not yet been manually inspected in a live browser.

---

## My AI Usage

- **Tools Used**: Antigravity AI coding assistant (Gemini).
- **How AI Assisted**:
  - Designed the monorepo layered architecture, PostgreSQL schema/constraints, and TDD implementation plan across Phases 1–7.
  - Drafted unit, integration, and PostgreSQL concurrency tests (Red → Green → Refactor) alongside FastAPI and React/TypeScript implementations.
  - Generated project documentation (`README.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/TESTING.md`, `docs/SECURITY.md`).
- **Verification & Ownership**: All generated code, database migrations, concurrency behavior, and tests were reviewed and executed locally against PostgreSQL, Pytest, Ruff, Vitest, TypeScript, and Vite.
- **Prompt Histories**: Unedited AI conversation transcripts for each development session should be exported to `prompts/` prior to final submission.
