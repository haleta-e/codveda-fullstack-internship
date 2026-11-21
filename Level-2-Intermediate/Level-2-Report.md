# Codveda Internship — Level 2 Milestone Report
## Level 2: Intermediate (Full-Stack Development)

**Intern Name:** Etsegenet Amsalu (Haleta)  
**Project:** Menged (መንገድ — Opportunity Discovery Platform for Ethiopian Students and Graduates)  
**Repository:** [https://github.com/haleta-e/codveda-fullstack-internship](https://github.com/haleta-e/codveda-fullstack-internship)  
**Milestone Status:** **In Progress**  
**Core Stack:** React, Node.js (v24.18.0), Express.js (v4.21.2), PostgreSQL (v17.11), JWT, bcrypt  
**Development Plan:** [LEVEL_2_DEVELOPMENT_PLAN.md](./LEVEL_2_DEVELOPMENT_PLAN.md)  
**System Specifications:** [Product Requirements](../docs/PRODUCT_REQUIREMENTS.md) | [System Architecture](../docs/SYSTEM_ARCHITECTURE.md) | [Database Design](../docs/DATABASE_DESIGN.md) | [Data Standard](../docs/OPPORTUNITY_DATA_STANDARD.md) | [Roadmap](../docs/DEVELOPMENT_ROADMAP.md)

---

## Level 2 Overview

Level 2 evolves Menged from a Vanilla JavaScript proof-of-concept into a structured, authenticated, and component-driven full-stack web application. The existing Level 1 backend and database are retained as the starting foundation. Level 2 introduces React on the frontend, JWT-based user authentication, bcrypt password hashing, role-based authorization, and an expanded relational PostgreSQL schema.

Development follows the iterative and incremental plan defined in `LEVEL_2_DEVELOPMENT_PLAN.md`. Each iteration produces a working, deployable increment. No Level 1 functionality is discarded unnecessarily.

---

### Task 1: Frontend with a JavaScript Framework (React)

**Status:** **Planned — Iteration 1**  
**Documentation:** [`Task-1-React-Frontend/documentation/`](./Task-1-React-Frontend/documentation/)  
**Task README:** [`Task-1-React-Frontend/README.md`](./Task-1-React-Frontend/README.md)

**Technologies:**
- React (Vite-based project scaffold)
- JavaScript (ES6+)
- React Hooks (`useState`, `useEffect`, `useContext`)
- React Router (client-side routing)
- Fetch API (REST integration)
- CSS Modules / styled components

**Planned Objectives:**
1. Scaffold React application using Vite (`npm create vite@latest`).
2. Design and implement a component-based architecture.
3. Build reusable components: `OpportunityCard`, `Navbar`, `SearchBar`, `FilterPanel`, `OpportunityModal`, `LoadingSpinner`, `ErrorBanner`, `EmptyState`.
4. Implement an API service layer (`src/services/opportunityService.js`) encapsulating all HTTP calls to the existing Express backend.
5. Manage application state for opportunities, filters, loading, and error conditions using React hooks.
6. Implement 300ms debounced search, category filtering, discipline and location filters, and deadline sorting.
7. Preserve the read-only opportunity details modal experience.
8. Preserve community opportunity submission form with validation and feedback toasts.
9. Implement loading, error, and empty UI states.
10. Verify responsive design across mobile, tablet, and desktop viewports.
11. Document component architecture, props interfaces, and state management decisions.

**Planned Deliverables:**
- React application source (`src/` — components, pages, services, hooks).
- Vite project configuration (`vite.config.js`, `package.json`).
- Task 1 technical documentation (`Task-1-React-Frontend/documentation/REACT_FRONTEND_DOCUMENTATION.md`).
- Task 1 README (`Task-1-React-Frontend/README.md`).

---

### Task 2: Authentication and Authorization

**Status:** **Planned — Iteration 2 & 3**  
**Documentation:** [`Task-2-Authentication/documentation/`](./Task-2-Authentication/documentation/)  
**Task README:** [`Task-2-Authentication/README.md`](./Task-2-Authentication/README.md)

**Technologies:**
- bcrypt (password hashing, `bcryptjs` v2+)
- JSON Web Tokens — JWT (`jsonwebtoken`)
- Express.js middleware (authentication & authorization)
- PostgreSQL (`users` table)
- React (authentication state, protected routes)

**Planned Objectives:**

#### Registration
1. Create `POST /api/auth/register` endpoint accepting `full_name`, `email`, `password`, `confirm_password`.
2. Validate all fields: required presence, email format, password strength, and password match.
3. Prevent duplicate account creation (unique email enforcement).
4. Hash passwords using `bcrypt.hash()` with a minimum salt factor of 12.
5. Insert validated user record into the `users` table with `role` defaulting to `student`.
6. Return sanitized user data (no password hash) with HTTP `201 Created`.

#### Login
1. Create `POST /api/auth/login` endpoint accepting `email` and `password`.
2. Retrieve user record by email; return `401 Unauthorized` for unknown emails.
3. Verify password using `bcrypt.compare()`.
4. Issue signed JWT containing `userId`, `email`, and `role` with configurable expiry.
5. Implement logout by clearing authentication state on the client.
6. Return structured error responses for authentication failures.

#### Authentication Middleware
1. Build `authenticate` middleware extracting and verifying JWT from `Authorization: Bearer <token>` header.
2. Attach decoded user payload to `req.user` for downstream handlers.
3. Return `401 Unauthorized` for missing or invalid tokens.
4. Return `403 Forbidden` for expired tokens.

#### Authorization Middleware
1. Build `authorize(...roles)` middleware factory restricting endpoints to specified roles.
2. Define initial roles: `student`, `admin`.
3. Protect administrative endpoints with `authorize('admin')`.
4. Protect user-specific endpoints with `authenticate`.

#### Protected Routes
- `GET /api/users/me` — Authenticated user profile retrieval.
- `PUT /api/users/me` — Authenticated profile update.
- Administrative moderation endpoints.

#### React Authentication Integration
1. Implement React authentication context (`AuthContext`) storing user state and token.
2. Build `ProtectedRoute` wrapper redirecting unauthenticated users to login.
3. Implement login and registration page components.
4. Persist authentication state using `localStorage` or HTTP-only cookies.

**Planned Deliverables:**
- Authentication routes and controllers (`src/routes/authRoutes.js`, `src/controllers/authController.js`).
- Authentication middleware (`src/middleware/authenticate.js`, `src/middleware/authorize.js`).
- Task 2 technical documentation (`Task-2-Authentication/documentation/AUTHENTICATION_DOCUMENTATION.md`).
- Task 2 README (`Task-2-Authentication/README.md`).

---

### Task 3: Database Integration

**Status:** **Planned — Iteration 4**  
**Documentation:** [`Task-3-Database-Integration/documentation/`](./Task-3-Database-Integration/documentation/)  
**Task README:** [`Task-3-Database-Integration/README.md`](./Task-3-Database-Integration/README.md)

**Technologies:**
- PostgreSQL (v17.11)
- `pg` / node-postgres (connection pool)
- SQL DDL (schema migrations)
- Database indexing and constraints

**Planned Objectives:**

#### Schema Expansion
1. Introduce `users` table with columns: `id`, `full_name`, `email`, `password_hash`, `role`, `created_at`, `updated_at`.
2. Add `UNIQUE` constraint on `users.email`.
3. Add `CHECK` constraint on `users.role` limiting to defined roles.
4. Add `created_at` and `updated_at` timestamp defaults and auto-update triggers.
5. Preserve and review the existing `opportunities` table.
6. Add `submitted_by` foreign key column to `opportunities` referencing `users(id)` (nullable for anonymous submissions).

#### Relationships
1. Establish `opportunities.submitted_by → users.id` foreign key with `ON DELETE SET NULL`.
2. Document all entity relationships in updated `docs/DATABASE_DESIGN.md`.

#### Constraints and Validation
1. Enforce `NOT NULL` on all required fields.
2. Enforce `UNIQUE` constraints to prevent data duplication.
3. Enforce `CHECK` constraints on categorical fields.
4. Apply `DEFAULT` values where appropriate.

#### Indexing and Optimization
1. Review existing B-Tree indexes on `opportunities(type, field, deadline)`.
2. Add `users(email)` index for efficient login lookups.
3. Add `opportunities(submitted_by)` index for user-scoped queries.
4. Review and document all query patterns.

#### CRUD Operations
1. Implement full CRUD for the `users` resource via authenticated API routes.
2. Preserve and verify all existing `opportunities` CRUD operations.
3. Add database-level validation and ensure consistent error propagation.

**Planned Deliverables:**
- Database migration scripts (`database/migrations/`).
- Updated schema documentation (`Task-3-Database-Integration/documentation/DATABASE_INTEGRATION_DOCUMENTATION.md`).
- Task 3 README (`Task-3-Database-Integration/README.md`).

---

## Level 2 Acceptance Checklist

### Task 1: React Frontend

- [ ] React project scaffolded with Vite.
- [ ] Reusable functional components implemented.
- [ ] API service layer implemented.
- [ ] State management via React hooks implemented.
- [ ] Loading, error, and empty states implemented.
- [ ] Opportunity discovery functionality preserved.
- [ ] Responsive design verified.
- [ ] Opportunity details modal implemented.
- [ ] Community submission form implemented.

### Task 2: Authentication and Authorization

- [ ] `POST /api/auth/register` implemented.
- [ ] bcrypt password hashing implemented.
- [ ] `POST /api/auth/login` implemented.
- [ ] bcrypt password verification implemented.
- [ ] JWT generation implemented.
- [ ] JWT validation middleware implemented.
- [ ] Protected API routes implemented.
- [ ] Role-based authorization middleware implemented.
- [ ] React `AuthContext` implemented.
- [ ] Protected frontend routes implemented.
- [ ] Logout functionality implemented.
- [ ] Authentication errors handled appropriately.

### Task 3: Database Integration

- [ ] `users` table created.
- [ ] `submitted_by` foreign key added to `opportunities`.
- [ ] Relationships and foreign keys established.
- [ ] Constraints and indexes applied.
- [ ] Data validation implemented.
- [ ] Existing opportunity data preserved.
- [ ] CRUD operations implemented for users resource.
- [ ] Database design documentation updated.

---

## Overall Level 2 Milestone Summary

Level 2 (Intermediate) transforms Menged from a public-only opportunity discovery tool into an authenticated, personalized full-stack web application. The milestone introduces React component architecture, JWT-based user authentication, bcrypt password security, role-based authorization, and a relational multi-table database. All Level 1 functionality is preserved throughout development. The result establishes a secure, structured foundation for the advanced Level 3 features.
