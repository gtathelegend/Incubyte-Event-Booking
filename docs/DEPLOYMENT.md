# Deployment Guide (Vercel + Neon PostgreSQL)

Production deployment architecture:
- **Frontend**: `https://event-booking.vedaangsharma.in` (Vercel Project, Root Directory: `frontend`)
- **Backend**: `https://event-booking-backend-wine.vercel.app` (Vercel Project, Root Directory: `backend`)
- **Database**: Neon PostgreSQL 16 (`neondb`)
- **CI**: GitHub Actions ([.github/workflows/ci.yml](file:///d:/Projects/Incubyte-Event-Booking/.github/workflows/ci.yml))

---

## 1. Neon PostgreSQL Setup & Migrations

1. Create a Neon PostgreSQL 16 database (`neondb`).
2. Retrieve both connection strings from the Neon console:
   - **Pooled URL** (hostname contains `-pooler`) → set as `DATABASE_URL` for FastAPI runtime.
   - **Direct (unpooled) URL** → set as `DIRECT_DATABASE_URL` for Alembic migrations.
   *(Both `postgres://` and `postgresql://` URLs are automatically normalized to `postgresql+psycopg://`; preserve `?sslmode=require`.)*
3. **Run Alembic migrations separately** (never inside serverless function initialization):
   ```bash
   cd backend
   alembic upgrade head
   ```
   Alembic reads `DIRECT_DATABASE_URL` via `settings.migration_database_url` in [backend/alembic/env.py](file:///d:/Projects/Incubyte-Event-Booking/backend/alembic/env.py).

---

## 2. Backend Vercel Project (`backend/`)

- **Root Directory**: `backend`
- **Framework Preset**: `Other`
- **Python Runtime & Entry Point**:
  - [backend/vercel.json](file:///d:/Projects/Incubyte-Event-Booking/backend/vercel.json) routes `/(.*)` to `api/index.py` using `@vercel/python`.
  - [backend/api/index.py](file:///d:/Projects/Incubyte-Event-Booking/backend/api/index.py) adds `backend/` to `sys.path` and re-exports `app` from `app.main`.
- **Dependencies**: Installed from [backend/requirements.txt](file:///d:/Projects/Incubyte-Event-Booking/backend/requirements.txt) (production dependencies only).
- **Database Pooling**: In `ENVIRONMENT=production`, [backend/app/db/session.py](file:///d:/Projects/Incubyte-Event-Booking/backend/app/db/session.py) uses `NullPool` + `pool_pre_ping=True`, delegating pooling to Neon's `-pooler`.

### Backend Environment Variables (Vercel → Production)

| Variable | Purpose | Example / Placeholder |
|---|---|---|
| `ENVIRONMENT` | Enables production validators & `NullPool` | `production` |
| `DATABASE_URL` | Neon **pooled** PostgreSQL URL | `postgresql+psycopg://<user>:<password>@<ep-pooler>.neon.tech/neondb?sslmode=require` |
| `DIRECT_DATABASE_URL` | Neon **direct** URL for Alembic (optional at runtime) | `postgresql+psycopg://<user>:<password>@<ep-direct>.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET_KEY` | Signing secret (>= 32 chars, non-default required) | `<random-64-char-secret>` |
| `JWT_ALGORITHM` | JWT signing algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime in minutes | `60` |
| `CORS_ORIGINS` | Allowed frontend origin(s) (JSON array or comma-separated) | `https://event-booking.vedaangsharma.in` |

- **Health Endpoint**: `GET https://event-booking-backend-wine.vercel.app/api/health`
- **Swagger UI**: `https://event-booking-backend-wine.vercel.app/docs`

---

## 3. Frontend Vercel Project (`frontend/`)

- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing**: [frontend/vercel.json](file:///d:/Projects/Incubyte-Event-Booking/frontend/vercel.json) rewrites `/(.*)` → `/index.html` while serving static assets normally.

### Frontend Environment Variables (Vercel → Production)

| Variable | Purpose | Value |
|---|---|---|
| `VITE_API_BASE_URL` | Backend `/api` base URL baked into Vite build | `https://event-booking-backend-wine.vercel.app/api` |

---

## 4. Redeployment After Environment Variable Changes

- Vercel does **not** automatically apply updated Environment Variables to already-built deployments (especially `VITE_*` variables which are baked at build time).
- After adding or editing any Environment Variable in Vercel, trigger a **Redeploy** from **Deployments → ... → Redeploy**.

---

## 5. GitHub Actions CI & CD Status

- **CI**: [.github/workflows/ci.yml](file:///d:/Projects/Incubyte-Event-Booking/.github/workflows/ci.yml) runs on every push/PR to `main` (Backend: PostgreSQL 16 + Alembic + Ruff + Pytest; Frontend: `npm ci` + Vitest + `tsc --noEmit` + Vite build).
- **CD**: Vercel Git integration deploys `frontend/` and `backend/` on pushes to `main`. GitHub Actions does not hold Vercel deploy tokens.

---

## 6. Troubleshooting Common Deployment Errors

- **`FUNCTION_INVOCATION_FAILED` (500) on startup**:
  - Check Vercel **Logs** for `ValidationError` (`JWT_SECRET_KEY` < 32 chars, missing/local `DATABASE_URL` in `ENVIRONMENT=production`, or invalid `CORS_ORIGINS`).
- **`psycopg.OperationalError: connection to server at "127.0.0.1", port 5432 failed`**:
  - `DATABASE_URL` is missing or not scoped to **Production** in Vercel. Set `DATABASE_URL` to your Neon pooled URL and redeploy.
- **CORS error in browser on `POST /api/auth/login` or `/register`**:
  - Verify `CORS_ORIGINS` includes `https://event-booking.vedaangsharma.in` (exact scheme + host, no trailing slash) and check whether the backend returned a 500 before CORS headers could be applied.
- **404 on page refresh (`/events`, `/bookings`, `/admin`)**:
  - Ensure [frontend/vercel.json](file:///d:/Projects/Incubyte-Event-Booking/frontend/vercel.json) is present in the `frontend` root directory.
