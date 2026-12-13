# Deployment Guide

Target architecture: **Vercel** (Frontend) + **Render** (FastAPI Backend) + **Managed PostgreSQL** (Render / Supabase / Neon).

## 1. Managed PostgreSQL

1. Create a PostgreSQL 16 database instance.
2. Copy the connection string and format it for SQLAlchemy + `psycopg` v3:
   ```text
   postgresql+psycopg://<USER>:<PASSWORD>@<HOST>:<PORT>/<DB_NAME>
   ```

## 2. Backend Deployment (Render)

- **Root Directory**: `backend`
- **Build Command**:
  ```bash
  pip install .
  ```
- **Pre-Deploy / Release Command**:
  ```bash
  alembic upgrade head
  ```
- **Start Command**:
  ```bash
  uvicorn app.main:app --host 0.0.0.0 --port $PORT
  ```
- **Required Environment Variables**:
  - `ENVIRONMENT=production`
  - `DATABASE_URL=postgresql+psycopg://...`
  - `JWT_SECRET_KEY=<32+ char random secret>` (enforced by startup validator)
  - `JWT_ALGORITHM=HS256`
  - `ACCESS_TOKEN_EXPIRE_MINUTES=60`
  - `CORS_ORIGINS=["https://<your-vercel-domain>.vercel.app"]`
- **Health Check Path**: `/api/health` (`200 OK` `{"status":"ok"}`)

## 3. Frontend Deployment (Vercel)

- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com/api`
- **SPA Routing**: Add a `vercel.json` rewrite (`/(.*) -> /index.html`) if deep-linking directly to `/events`, `/bookings`, or `/admin`.

## 4. Automated CD Configuration (Pending Provider Secrets)

Continuous Integration (`.github/workflows/ci.yml`) runs automatically on pushes and pull requests to `main`. Automated Continuous Deployment (CD) is **not** enabled yet because hosting provider credentials are not configured in GitHub Secrets.

To enable automated deployment after CI passes on `main`:

1. **Render (Backend)**:
   - Create a Render Web Service and add its Deploy Hook URL as GitHub repository secret `RENDER_DEPLOY_HOOK_URL`.
2. **Vercel (Frontend)**:
   - Add `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` to GitHub repository secrets.
3. Add a `deploy` job in `.github/workflows/ci.yml` with `needs: [backend, frontend]` and `if: github.ref == 'refs/heads/main' && github.event_name == 'push'`.
