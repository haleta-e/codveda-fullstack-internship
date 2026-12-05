# Menged (መንገድ) — Level 2 Intermediate Full-Stack Platform

Centralized opportunity discovery, career management, and application analytics platform for Ethiopian university students and graduates.

## Project Structure

```
Level-2-Intermediate/Menged/
├── database/
│   ├── schema.sql                # Fresh PostgreSQL Level 2 schema
│   ├── migrate_from_level1.sql   # Non-destructive upgrade from Level 1 menged_db
│   └── seed.sql                  # Categories, sample opportunities, and default collection sources
├── backend/                      # Express.js + PostgreSQL + JWT + bcrypt REST API
└── frontend/                     # React + Vite + React Router + Framer Motion + Recharts
```

## Quick Setup

### 1. Database Setup (PostgreSQL)
- **Fresh database:** Run `database/schema.sql` then `database/seed.sql` on `menged_db`.
- **Upgrading from Level 1:** Run `database/migrate_from_level1.sql` then `database/seed.sql` (preserves all existing Level 1 opportunities).

### 2. Backend Setup
```bash
cd backend
cp .env.example .env   # Configure DB_PASSWORD and JWT_SECRET
npm install
npm run seed           # Creates demo admin, provider, and student accounts + sample analytics
npm run dev            # Runs API on http://localhost:5000
npm test               # Runs unit tests
```

Demo accounts created by `npm run seed` (password: `MengedDemo123!`):
- **Admin (`/admin/login`):** `admin@menged.et`
- **Opportunity Provider (`/login`):** `provider@menged.et`
- **Student (`/login`):** `student@menged.et`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev            # Runs React UI on http://localhost:5173 (proxies /api -> localhost:5000)
npm run build          # Production build check
```
