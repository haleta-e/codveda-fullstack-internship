# Menged (መንገድ) Level 2 — Production Deployment Guide

Menged supports two deployment modes out of the box:

## Option 1: Single-Host Deployment (Recommended — Render, Railway, VPS)
Serves both the Express API and the built React `frontend/dist` from one origin so HTTP-only authentication cookies work with zero cross-site cookie issues.

1. **Provision PostgreSQL** and obtain `DATABASE_URL`.
2. **Build & Migrate:**
   ```bash
   cd Level-2-Intermediate/Menged
   npm --prefix backend install
   npm --prefix frontend install
   npm --prefix frontend run build
   npm --prefix backend run migrate
   ```
3. **Environment Variables (`backend/.env` or Cloud Env Panel):**
   - `NODE_ENV=production`
   - `PORT=5000` (or platform-assigned port)
   - `DATABASE_URL=<postgres-connection-string>`
   - `DB_SSL=true`
   - `JWT_SECRET=<at-least-32-random-characters>`
   - `FRONTEND_URL=<your-production-url>`
   - `SERVE_FRONTEND=true`
   - `ENABLE_AUTO_COLLECTOR=true`
4. **Start Command:**
   ```bash
   npm --prefix backend start
   ```
5. **Health Check Endpoint:** `GET /api/health` (verifies Express + PostgreSQL connectivity).

## Option 2: Split Deployment (Vercel Frontend + Render/Railway Backend)
1. Deploy `backend/` with `SERVE_FRONTEND=false` and `FRONTEND_URL=https://your-frontend.vercel.app`.
2. Deploy `frontend/` with `VITE_API_URL=https://your-backend.onrender.com/api` and build command `npm run build` (output `dist`).
