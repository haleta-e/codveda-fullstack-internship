# Database Integration Documentation
## Level 2 — Task 3: Database Integration

**Project:** Menged (መንገድ — Opportunity Discovery Platform)  
**Task:** Task 3 — Database Integration  
**Database:** PostgreSQL (v17.11)  
**Status:** Planned

---

## 1. Overview

Task 3 expands the Menged PostgreSQL database to support authenticated users and their relationship with submitted opportunities. The existing `opportunities` table from Level 1 is preserved. A new `users` table is introduced, and a foreign key relationship is established between the two tables.

The Level 1 database was a single-table schema. Level 2 evolves it into a relational multi-table structure capable of supporting personalized user workspaces in future iterations.

---

## 2. ORM Decision

The official task requirement specifies using an ORM. The following options were evaluated:

| Option | Pros | Cons |
|---|---|---|
| **Sequelize** | Popular, feature-rich, migrations support | Heavy dependency, adds abstraction complexity, requires rewriting all existing `pg` queries |
| **Prisma** | Modern DX, type-safe, excellent migrations | Requires TypeScript or JSDoc types to get full benefit; significant refactor of existing codebase |
| **Raw `pg` with query modules** | No new dependency, preserves existing code, explicit SQL control | Does not meet the literal ORM definition |

**Decision:** Raw `pg` with structured query modules (`src/queries/`) is used for Level 2. This approach:

- Avoids a disruptive full rewrite of all Level 1 database code.
- Provides model-like encapsulation through dedicated query files.
- Keeps explicit SQL control, which is valuable for a learning internship context.
- Leaves ORM introduction (Prisma) as a potential Level 3 enhancement when schema complexity justifies it.

This decision is documented transparently and can be revisited.

---

## 3. Schema Specification

### 3.1 `users` Table

```sql
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL          PRIMARY KEY,
  full_name     VARCHAR(255)    NOT NULL,
  email         VARCHAR(255)    NOT NULL UNIQUE,
  password_hash VARCHAR(255)    NOT NULL,
  role          VARCHAR(50)     NOT NULL DEFAULT 'student'
                  CHECK (role IN ('student', 'admin')),
  created_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);
```

#### Column Reference

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Auto-incrementing unique identifier |
| `full_name` | `VARCHAR(255)` | `NOT NULL` | User's full display name |
| `email` | `VARCHAR(255)` | `NOT NULL UNIQUE` | Login credential and unique user identifier |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | bcrypt hash of the user's password |
| `role` | `VARCHAR(50)` | `NOT NULL`, `DEFAULT 'student'`, `CHECK` | User role; restricted to defined values |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Account creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last profile update timestamp |

#### `updated_at` Auto-Update Trigger

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

---

### 3.2 `opportunities` Table Modification

The existing `opportunities` table is extended with a nullable foreign key column:

```sql
ALTER TABLE opportunities
  ADD COLUMN IF NOT EXISTS submitted_by INTEGER
    REFERENCES users(id) ON DELETE SET NULL;
```

**`ON DELETE SET NULL`:** When a user account is deleted, their submitted opportunities are retained but `submitted_by` is set to `NULL`. This preserves the opportunity data while removing the association.

---

### 3.3 `opportunities` Table — Full Schema (Level 2)

The Level 1 `opportunities` table schema with the Level 2 `submitted_by` column added:

```sql
CREATE TABLE IF NOT EXISTS opportunities (
  id           SERIAL          PRIMARY KEY,
  title        VARCHAR(500)    NOT NULL,
  organization VARCHAR(255)    NOT NULL,
  type         VARCHAR(100)    NOT NULL
                 CHECK (type IN ('Internships', 'Scholarships', 'Remote jobs',
                                 'Training programs', 'Fellowships')),
  field        VARCHAR(255),
  location     VARCHAR(255),
  description  TEXT,
  eligibility  TEXT,
  deadline     DATE,
  link         TEXT,
  created_at   TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  submitted_by INTEGER         REFERENCES users(id) ON DELETE SET NULL
);
```

---

## 4. Entity-Relationship Diagram

```
┌─────────────────────────────────┐       ┌──────────────────────────────────────┐
│             users               │       │           opportunities              │
├─────────────────────────────────┤       ├──────────────────────────────────────┤
│ id           SERIAL (PK)        │──1──┐ │ id           SERIAL (PK)             │
│ full_name    VARCHAR(255)        │     │ │ title        VARCHAR(500)            │
│ email        VARCHAR(255) UNIQUE │     │ │ organization VARCHAR(255)            │
│ password_hash VARCHAR(255)       │     │ │ type         VARCHAR(100)            │
│ role         VARCHAR(50)         │     └─│ submitted_by INTEGER (FK, nullable)  │
│ created_at   TIMESTAMPTZ         │       │ field        VARCHAR(255)            │
│ updated_at   TIMESTAMPTZ         │       │ location     VARCHAR(255)            │
└─────────────────────────────────┘       │ description  TEXT                    │
                                          │ eligibility  TEXT                    │
                                          │ deadline     DATE                    │
                                          │ link         TEXT                    │
                                          │ created_at   TIMESTAMPTZ             │
                                          └──────────────────────────────────────┘

Relationship: users (1) ──── (*) opportunities
  One user may submit many opportunities.
  An opportunity may have zero or one submitting user (nullable FK).
```

---

## 5. Indexes

### Existing Indexes (Level 1 — Preserved)

```sql
CREATE INDEX IF NOT EXISTS idx_opportunities_type     ON opportunities(type);
CREATE INDEX IF NOT EXISTS idx_opportunities_field    ON opportunities(field);
CREATE INDEX IF NOT EXISTS idx_opportunities_deadline ON opportunities(deadline);
```

### New Indexes (Level 2)

```sql
-- Fast email lookup during login
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email
  ON users(email);

-- User-scoped opportunity queries
CREATE INDEX IF NOT EXISTS idx_opportunities_submitted_by
  ON opportunities(submitted_by);
```

### Index Design Rationale

| Index | Reason |
|---|---|
| `users(email)` | Every login performs `SELECT * FROM users WHERE email = $1`. An index on `email` reduces this to an O(log n) B-Tree lookup. |
| `opportunities(submitted_by)` | Future queries for "my submitted opportunities" will filter by `submitted_by = $userId`. Without an index, this requires a full table scan. |
| `opportunities(type)` | Category filter — high cardinality filter on a frequently queried column. |
| `opportunities(field)` | Discipline filter. |
| `opportunities(deadline)` | Deadline sort — ORDER BY operations benefit from pre-sorted index scans. |

---

## 6. Data Validation

### Database Layer (Constraints)

| Table | Constraint | Rule |
|---|---|---|
| `users` | `NOT NULL` | `full_name`, `email`, `password_hash`, `role` required |
| `users` | `UNIQUE` | `email` must be unique across all users |
| `users` | `CHECK` | `role` must be one of `'student'`, `'admin'` |
| `opportunities` | `NOT NULL` | `title`, `organization`, `type` required |
| `opportunities` | `CHECK` | `type` must be one of the five defined opportunity types |
| `opportunities` | `REFERENCES` | `submitted_by` must reference a valid `users(id)` or be `NULL` |

### Server Layer (Controller Validation)

Applied before any SQL execution:

- Required field presence checks.
- Email format validation (regex).
- Password strength validation (minimum length, character requirements).
- Password confirmation match.
- Duplicate email pre-check before `INSERT` to provide a meaningful error message rather than a PostgreSQL constraint violation.

### Client Layer (React Validation)

Applied before any API call:

- Required field indicators.
- Real-time email format feedback.
- Password strength meter.
- Password confirmation match indicator.

---

## 7. Query Modules

Database interactions are organized into dedicated query files rather than inline SQL in controllers:

```
src/queries/
├── userQueries.js          # INSERT, SELECT, UPDATE for users table
└── opportunityQueries.js   # All existing opportunity queries (preserved from Level 1)
```

### Example: `userQueries.js`

```js
const { pool } = require('../config/db');

async function createUser({ full_name, email, password_hash, role = 'student' }) {
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, full_name, email, role, created_at`,
    [full_name, email, password_hash, role]
  );
  return result.rows[0];
}

async function findUserByEmail(email) {
  const result = await pool.query(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0] || null;
}

async function findUserById(id) {
  const result = await pool.query(
    `SELECT id, full_name, email, role, created_at, updated_at
     FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

module.exports = { createUser, findUserByEmail, findUserById };
```

---

## 8. Migration Files

```
database/migrations/
├── 001_create_users_table.sql
└── 002_add_submitted_by_to_opportunities.sql
```

Migrations are applied sequentially using `psql`:

```powershell
psql -U postgres -d menged_db -f database/migrations/001_create_users_table.sql
psql -U postgres -d menged_db -f database/migrations/002_add_submitted_by_to_opportunities.sql
```

---

## 9. Future Schema Considerations (Level 3+)

The following tables are architecturally anticipated but not implemented in Level 2:

| Table | Purpose |
|---|---|
| `saved_opportunities` | Join table: `users(id)` ↔ `opportunities(id)` for bookmarks |
| `applications` | Tracks opportunity application status per user |
| `documents` | User-uploaded CV, transcript, cover letter metadata |
| `profiles` | Extended user profile data (bio, university, graduation year) |

The current schema is designed to accommodate these without breaking changes.
