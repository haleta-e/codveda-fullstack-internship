# Codveda Internship — Level 2 Milestone Report
## Level 2: Intermediate (Full-Stack Development)

**Intern Name:** Etsegenet Amsalu (Haleta)  
**Project:** Menged (መንገድ — Opportunity Discovery and Career Management Platform)  
**Repository:** [https://github.com/haleta-e/codveda-fullstack-internship](https://github.com/haleta-e/codveda-fullstack-internship)  
**Milestone Status:** **Implemented & Verified (Backend, React Build, PostgreSQL Migration & Live E2E API Checks Passed)**  
**Core Stack:** React (Vite), Node.js, Express.js, PostgreSQL, JWT (HTTP-only cookies), `bcryptjs`, Framer Motion, Recharts  
**Unified Application Source:** [`./Menged/`](./Menged/)  

---

## Level 2 Overview

Level 2 evolves Menged from a Vanilla JavaScript proof-of-concept into a full-stack authenticated platform under [`Level-2-Intermediate/Menged/`](./Menged/). It introduces:
- **React + Vite Frontend** preserving Level 1's Emerald & Gold + Night Mode design system, upgraded with an expressive SVG student avatar (`MengedAvatar`), interactive 6-stage `JourneyTracker`, multi-filter opportunity discovery, personal application analytics (`recharts`), and a Level 3 Document Vault placeholder.
- **JWT + bcrypt Authentication & RBAC** supporting `student`, `opportunity_provider`, and `admin` roles with HTTP-only cookies and rate limiting.
- **10-Table PostgreSQL Schema** preserving Level 1 `opportunities` while adding `users`, `user_profiles`, `categories`, `opportunity_submissions` (separate moderation table), `saved_opportunities`, `applications`, `application_status_history`, `opportunity_requests`, and `collection_sources` (two-tier automated RSS/JSON ingestion).

---

### Task 1: Frontend with a JavaScript Framework (React)

**Task README:** [`Task-1-React-Frontend/README.md`](./Task-1-React-Frontend/README.md)  
**Source:** [`Menged/frontend/`](./Menged/frontend/)

- Scaffolded with React 18 + Vite (`vite.config.js` proxying `/api` to `http://localhost:5000`).
- Implemented reusable components (`Navbar`, `Footer`, `MengedAvatar`, `JourneyTracker`, `OpportunityCard`, `OpportunityGrid`, `SearchBar`, `FilterPanel`, `Pagination`, `SuggestOpportunityForm`, `ApplicationAnalyticsPanel`, `DocumentVaultPlaceholder`, `ProtectedRoute`, `LoadingSpinner`, `ErrorMessage`, `EmptyState`, `StatusBadge`, `Modal`).
- Implemented full page routing for public discovery, login/signup, student dashboard + profile + saved + 8-stage tracker + analytics + submissions/requests, and administrator moderation/insights dashboard.
- Verified with `npm run build` (`vite build` succeeded cleanly).

---

### Task 2: Authentication and Authorization

**Task README:** [`Task-2-Authentication/README.md`](./Task-2-Authentication/README.md)  
**Source:** [`Menged/backend/`](./Menged/backend/)

- Implemented `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` using `bcryptjs` (salt factor 12) and `jsonwebtoken` stored in HTTP-only cookies (with Bearer header fallback).
- Blocked self-assignment of `admin` during registration (`403 Forbidden`).
- Built `authenticate`, `optionalAuth`, and `authorizeRoles(...roles)` middleware plus `express-rate-limit` on `/api/auth` and public `/api/submissions/suggest`.
- Verified auth controller & middleware logic via `npm test` (12/12 passing).

---

### Task 3: Database Integration

**Task README:** [`Task-3-Database-Integration/README.md`](./Task-3-Database-Integration/README.md)  
**Source:** [`Menged/database/`](./Menged/database/) and [`Menged/backend/src/queries/`](./Menged/backend/src/queries/)

- Created [`schema.sql`](./Menged/database/schema.sql), non-destructive [`migrate_from_level1.sql`](./Menged/database/migrate_from_level1.sql), [`seed.sql`](./Menged/database/seed.sql), and Node scripts `npm run migrate` / `npm run seed`.
- Structured raw `pg` queries into 7 domain query modules (`userQueries`, `opportunityQueries`, `submissionQueries`, `trackerQueries`, `requestQueries`, `collectionQueries`, `adminQueries`) with transactional updates (`withTransaction`), GIN array indexes on skills/interests, and partial unique indexes on automated `source_url` imports.

---

## Verification Status

- [x] Backend unit & auth controller tests pass (`npm test`: 12/12 passing).
- [x] React frontend production build succeeds (`vite build`).
- [x] Ran `npm run migrate` (created `menged_db` with all 10 tables, 9 categories, 7 opportunities) and `npm run seed` against local PostgreSQL.
- [x] Verified live Express + PostgreSQL end-to-end API flows (`tests/liveVerify.js`: health, categories, discovery, student/admin JWT cookies, analytics, RBAC 403 check, public suggestion, and automated scheduler status).
- [ ] Capture UI/API screenshots after starting backend + frontend locally.
