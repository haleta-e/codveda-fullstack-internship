# Menged (መንገድ) — Level 3 (Advanced) Development Plan

## 1. Overall Technical Direction
Level 3 extends the existing Level 2 PERN application in [`Level-3-Advanced/Menged/`](./Menged/) rather than rebuilding from scratch:

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React + JavaScript (Vite) | Interactive UI, glassmorphism KPI cards, route code-splitting |
| Backend | Node.js + Express.js | REST API, caching, security, scheduled jobs |
| Database | PostgreSQL | Persistent data including `notifications` |
| Authentication | JWT + bcrypt | HTTP-only cookie sessions & RBAC |
| Real-time | Socket.io | Live user-specific & admin notifications |
| Deployment | Frontend & Backend Hosting | Publicly accessible production deployment |

## 2. Task 1: Full-Stack Application & Performance Optimization
- **Public & Authenticated Flows:** Complete homepage, discovery, auth, RBAC (`student`, `opportunity_provider`, `admin`), student workspace, partner portal, and admin management.
- **UI & Design Improvements:** Glassmorphism `StatsCard` KPI components with `framer-motion` micro-interactions, `MengedAvatar`, and interactive `JourneyTracker`.
- **Performance Optimization:**
  - Route-level `React.lazy` + `Suspense` code-splitting to eliminate large bundle chunks.
  - In-memory TTL caching for frequently read public endpoints (`/api/categories`, `/api/opportunities`) with automatic invalidation on writes.
  - Parameterized, indexed PostgreSQL queries and pagination.

## 3. Task 2: Real-Time Notifications with Socket.io + PostgreSQL
- Persist all notifications in PostgreSQL (`notifications` table) so users retain unread/read history across sessions.
- Authenticated Socket.io rooms (`user:<id>` and `role:<role>`) for targeted delivery:
  - **Application updates:** Live updates when an application status changes.
  - **Submission updates:** Notifications when admins approve or reject opportunity submissions.
  - **New opportunities:** Notifications to relevant students when new opportunities are published.
  - **Deadline notifications:** Alerts for saved/applied opportunities approaching deadlines (7, 3, and 1 day).
  - **Admin notifications:** Live alerts when users submit new opportunities or opportunity requests.
  - **Request updates:** Live updates to students when admins review/fulfill their opportunity requests.
