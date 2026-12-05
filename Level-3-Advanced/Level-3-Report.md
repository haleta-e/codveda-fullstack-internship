# Codveda Internship — Level 3 Milestone Report
## Level 3: Advanced (Full-Stack Real-Time & Optimization)

**Intern Name:** Etsegenet Amsalu (Haleta)  
**Project:** Menged (መንገድ — Opportunity Discovery and Career Management Platform)  
**Milestone Status:** **Task 1 & Task 2 Implemented & Verified (Excluding Deployment)**  
**Core Stack:** React 18 (Vite), Node.js, Express.js, PostgreSQL, Socket.io, JWT (HTTP-only cookies), `bcryptjs`, Framer Motion, Recharts  
**Unified Application Source:** [`./Menged/`](./Menged/)

---

## Level 3 Overview

Level 3 extends the Level 2 PERN application under [`Level-3-Advanced/Menged/`](./Menged/) with real-time Socket.io notifications persisted in PostgreSQL, performance optimizations, and a glassmorphism workspace UI.

### Task 1: Full-Stack Application, UI & Performance Optimization
- **Floating Workspace Navigation:** Added [`SidebarRail.jsx`](./Menged/frontend/src/components/common/SidebarRail.jsx) (floating left vertical icon rail with active glow, hover tooltips, Night Mode toggle, and logout) so each feature lives on its own dedicated page.
- **Glassmorphism KPI Cards:** Added [`StatsCard.jsx`](./Menged/frontend/src/components/dashboard/StatsCard.jsx) with `framer-motion` hover lift and circular progress rings in [`DashboardPage.jsx`](./Menged/frontend/src/pages/DashboardPage.jsx), backed by `.glass-card` styles in [`index.css`](./Menged/frontend/src/styles/index.css).
- **Frontend Code-Splitting:** Converted [`App.jsx`](./Menged/frontend/src/App.jsx) routes to `React.lazy` + `Suspense`, reducing the main JS bundle from `879.23 kB` to `246.88 kB` with zero chunk-size warnings.
- **Backend TTL Caching:** Added [`cache.js`](./Menged/backend/src/utils/cache.js) for `/api/opportunities` with automatic invalidation on creates/approvals.

### Task 2: WebSockets with Socket.io + Persistent PostgreSQL Notifications
- **Database:** Added the `notifications` table and indexes (`idx_notifications_user_unread`, `idx_notifications_type`) in [`schema.sql`](./Menged/database/schema.sql) and [`migrate_from_level2.sql`](./Menged/database/migrate_from_level2.sql).
- **Authenticated Socket.io Server:** [`socketService.js`](./Menged/backend/src/services/socketService.js) authenticates via HTTP-only `menged_token` cookie or handshake token and joins `user:<id>` and `role:<role>` rooms.
- **Notification Flows:** [`notificationService.js`](./Menged/backend/src/services/notificationService.js) & [`notificationRoutes.js`](./Menged/backend/src/routes/notificationRoutes.js) deliver live + persisted alerts for:
  - Application status updates
  - Submission approvals and rejections
  - New published opportunities matching student profiles
  - Deduplicated 7, 3, and 1-day deadline reminders
  - Admin alerts for new submissions and opportunity requests
- **Frontend Live Bell:** [`NotificationContext.jsx`](./Menged/frontend/src/context/NotificationContext.jsx) and [`NotificationBell.jsx`](./Menged/frontend/src/components/common/NotificationBell.jsx) in [`Navbar.jsx`](./Menged/frontend/src/components/common/Navbar.jsx).

---

## Verification Status

- [x] Backend unit tests pass (`npm test`: 14/14 passing, including `tests/notifications.test.js`).
- [x] PostgreSQL migration verified (`npm run migrate`: 11 tables including `notifications`).
- [x] React frontend production build succeeds (`vite build` with code-splitting, zero warnings).
