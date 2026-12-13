# Deployment Guide (Vercel + Neon PostgreSQL)

Recommended production architecture:
- **Database**: Neon PostgreSQL 16 (`neondb`)
- **Backend**: FastAPI Serverless Function on **Vercel** (`backend/`)
- **Frontend**: React + Vite SPA on **Vercel** (`frontend/`)

---

## 1. Neon PostgreSQL Setup & Migrations

1. Create a Neon PostgreSQL 16 project.
2. Copy both connection strings from the Neon console:
   - **Pooled URL** (hostname contains `-pooler`) → `DATABASE_URL` (used by FastAPI at runtime).
   - **Direct (unpooled) URL** → `DIRECT_DATABASE_URL` (used by Alembic for schema migrations).
   *(Both `postgres://` and `postgresql://` URLs are automatically normalized to `postgresql+psycopg://`; preserve `?sslmode=require`.)*
3. **Run migrations separately** (never inside serverless cold-start initialization):
   ```bash
   cd backend
   alembic upgrade head
   ```
   Alembic reads `DIRECT_DATABASE_URL` via `settings.migration_database_url`.

---

## 2. Backend Project on Vercel (`backend/`)

Create a Vercel project pointing to this GitHub repository:

- **Root Directory**: `backend`
- **Framework Preset**: `Other`
- **Routing / Entry Point**: Configured via [backend/vercel.json](file:///d:/Projects/Incubyte-Event-Booking/backend/vercel.json) and [backend/api/index.py](file:///d:/Projects/Incubyte-Event-Booking/backend/api/index.py) (re-exports `app` from `app.main`).
- **Dependencies**: Installed from [backend/requirements.txt](file:///d:/Projects/Incubyte-Event-Booking/backend/requirements.txt).
- **Database Pooling**: In `ENVIRONMENT=production`, [backend/app/db/session.py](file:///d:/Projects/Incubyte-Event-Booking/backend/app/db/session.py) automatically uses `NullPool` so serverless functions delegate pooling to Neon's `-pooler`.
- **Required Environment Variables**:
  - `ENVIRONMENT=production`
  - `DATABASE_URL=<neon-pooled-url>`
  - `DIRECT_DATABASE_URL=<neon-direct-url>` (optional at runtime; required if running Alembic from that environment)
  - `JWT_SECRET_KEY=<strong-random-secret-at-least-32-chars>` (enforced at startup)
  - `JWT_ALGORITHM=HS256`
  - `ACCESS_TOKEN_EXPIRE_MINUTES=60`
  - `CORS_ORIGINS=["https://<your-frontend-project>.vercel.app"]`
- **Health Check**: `GET https://<your-backend-project>.vercel.app/api/health` → `{"status":"ok"}`

---

## 3. Frontend Project on Vercel (`frontend/`)

Create a second Vercel project pointing to the same GitHub repository:

- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing**: Configured via [frontend/vercel.json](file:///d:/Projects/Incubyte-Event-Booking/frontend/vercel.json) (`/(.*) -> /index.html` while serving static assets normally).
- **Required Environment Variable**:
  - `VITE_API_BASE_URL=https://<your-backend-project>.vercel.app/api`

---

## 4. Automated CD Configuration (Pending Provider Secrets)

Continuous Integration ([.github/workflows/ci.yml](file:///d:/Projects/Incubyte-Event-Booking/.github/workflows/ci.yml)) runs automatically on pushes and pull requests to `main`. Automated CD is not enabled yet because Vercel deployment tokens are not configured in GitHub Secrets.
