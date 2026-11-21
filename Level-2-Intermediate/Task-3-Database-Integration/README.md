# Task 3: Database Integration
## Level 2 Intermediate — Menged (መንገድ)

**Task Status:** Planned — Iteration 4  
**Official Requirement:** Integrate a database, perform CRUD operations on stored data, use an ORM, create models and relationships, implement database indexing and optimization, and perform data validation.

---

## Official Task Requirements

| Requirement | Menged Implementation |
|---|---|
| Integrate a database | PostgreSQL (v17.11) — retained from Level 1, expanded for Level 2 |
| Perform CRUD operations | Full CRUD implemented for `users` resource; existing `opportunities` CRUD preserved |
| Use an ORM | Evaluated: raw `pg` retained with structured query modules instead of a heavy ORM layer |
| Create models and relationships | `users` table introduced; `opportunities.submitted_by` FK to `users(id)` |
| Implement database indexing | B-Tree indexes on `users(email)`, `opportunities(submitted_by)` added |
| Perform data validation | `NOT NULL`, `UNIQUE`, `CHECK` constraints; server-side validation in controllers |

> **ORM Decision Note:** Given the project's existing `pg`-based architecture and the relatively small schema surface, introducing a full ORM (Sequelize, Prisma) would add significant overhead and migration complexity. Instead, database interactions are organized into dedicated query modules (`src/queries/`) that provide model-like encapsulation without an ORM dependency. This decision will be re-evaluated at Level 3 if schema complexity warrants it.

---

## Schema Changes for Level 2

### New Table: `users`

```sql
CREATE TABLE users (
  id           SERIAL PRIMARY KEY,
  full_name    VARCHAR(255)        NOT NULL,
  email        VARCHAR(255)        NOT NULL UNIQUE,
  password_hash VARCHAR(255)       NOT NULL,
  role         VARCHAR(50)         NOT NULL DEFAULT 'student'
                 CHECK (role IN ('student', 'admin')),
  created_at   TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);
```

### Modification: `opportunities` Table

```sql
ALTER TABLE opportunities
  ADD COLUMN submitted_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
```

This column is nullable to preserve all existing anonymous opportunity records from Level 1.

---

## Relationships

```
users (1) ──────── (*) opportunities
  id                    submitted_by (FK, nullable)
```

| Relationship | Type | Description |
|---|---|---|
| `users` → `opportunities` | One-to-Many | A user may submit many opportunities |
| `opportunities` → `users` | Many-to-One | Each opportunity may have one submitting user |
| `ON DELETE SET NULL` | Referential integrity | Deleting a user does not delete their submitted opportunities |

---

## Indexes

| Table | Column | Index Type | Purpose |
|---|---|---|---|
| `users` | `email` | B-Tree (UNIQUE) | Fast login lookup |
| `opportunities` | `type` | B-Tree | Existing — category filter |
| `opportunities` | `field` | B-Tree | Existing — discipline filter |
| `opportunities` | `deadline` | B-Tree | Existing — deadline sort |
| `opportunities` | `submitted_by` | B-Tree | User-scoped opportunity queries |

---

## CRUD Operations

### Users

| Operation | Endpoint | Description |
|---|---|---|
| Create | `POST /api/auth/register` | Insert new user (via auth controller) |
| Read | `GET /api/users/me` | Retrieve own profile |
| Update | `PUT /api/users/me` | Update own profile fields |
| Delete | Not exposed in Level 2 | Deferred to admin tooling in Level 3 |

### Opportunities

All Level 1 CRUD operations are preserved unchanged:

| Operation | Endpoint | Description |
|---|---|---|
| Create | `POST /api/opportunities` | Insert new opportunity |
| Read All | `GET /api/opportunities` | List with optional filters |
| Read One | `GET /api/opportunities/:id` | Single record by ID |
| Update | `PUT /api/opportunities/:id` | Full record replacement |
| Delete | `DELETE /api/opportunities/:id` | Permanent deletion |

---

## Migration Files

Database changes are managed through versioned SQL migration files:

```
Level-2-Intermediate/Task-3-Database-Integration/database/migrations/
├── 001_create_users_table.sql
└── 002_add_submitted_by_to_opportunities.sql
```

---

## Documentation

- [`documentation/DATABASE_INTEGRATION_DOCUMENTATION.md`](./documentation/DATABASE_INTEGRATION_DOCUMENTATION.md) — Full schema specification, relationship diagrams, constraint rationale, index design, and ORM decision analysis.

---

## Validation Strategy

| Layer | Mechanism |
|---|---|
| Database | `NOT NULL`, `UNIQUE`, `CHECK` constraints; foreign key integrity |
| Server | Controller-level field validation before any SQL execution |
| Client | React form validation before any API call |

Validation is applied at all three layers. Database constraints serve as the final safety net; server validation provides meaningful error messages; client validation reduces unnecessary round-trips.
