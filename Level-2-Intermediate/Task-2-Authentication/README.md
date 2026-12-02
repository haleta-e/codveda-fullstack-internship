# Task 2: Authentication and Authorization
## Level 2 Intermediate — Menged (መንገድ)

**Task Status:** Implemented (`Menged/backend/`)  
**Technologies:** `bcryptjs` (salt rounds: 12), `jsonwebtoken`, `cookie-parser`, `helmet`, `express-rate-limit`  

---

## Implemented Endpoints & Security Controls

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public (rate-limited) | Registers `student` or `opportunity_provider`; blocks `admin` self-assignment (`403`) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Verifies bcrypt hash and sets HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clears HTTP-only JWT cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns live user state from PostgreSQL |
| `POST` | `/api/submissions/suggest` | Public (`optionalAuth`, rate-limited) | Landing-page community suggestions (`Pending` moderation) |
| `POST/GET/PUT` | `/api/submissions/*` | `student`, `opportunity_provider`, `admin` | Submit opportunities, track approval status, edit `Pending` listings |
| `GET/PUT` | `/api/users/*` | `student`, `admin` only | User profile & personalized recommendations (`opportunity_provider` blocked) |
| `GET/POST/DELETE` | `/api/saved-opportunities/*` | `student`, `admin` only | User-scoped saved/bookmarked opportunities |
| `GET/POST/PUT/DELETE` | `/api/applications/*` | `student`, `admin` only | User-scoped 8-stage application tracker + time-perspective analytics |
| `POST/GET` | `/api/requests/*` | `student`, `admin` only | User interest & opportunity requests |
| `ALL` | `/api/admin/*` | `admin` role only | Moderation, user management, sources sync, categories, analytics |

## Middleware (`../Menged/backend/src/middleware/`)

- **`auth.js`**: `extractToken`, `authenticate` (verifies JWT and live `is_active` DB status), `optionalAuth`, and `authorizeRoles(...roles)`.
- **`rateLimiter.js`**: `authLimiter` (30 req / 15 min) and `publicSuggestLimiter` (20 req / 1 hr).

## Verification

```bash
cd ../Menged/backend
npm test   # Verified: 10/10 unit & auth controller tests pass
```
