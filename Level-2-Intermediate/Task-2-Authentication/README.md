# Task 2: Authentication and Authorization
## Level 2 Intermediate — Menged (መንገድ)

**Task Status:** Planned — Iterations 2 & 3  
**Official Requirement:** Implement user authentication using bcrypt and JWT, store tokens securely, protect routes, restrict access based on user roles, and hash passwords before saving them in the database.

---

## Official Task Requirements

| Requirement | Menged Implementation |
|---|---|
| Implement user authentication | `POST /api/auth/register` and `POST /api/auth/login` endpoints |
| Use bcrypt | `bcryptjs` with salt factor 12 for password hashing and verification |
| Use JWT | `jsonwebtoken` for token issuance; `authenticate` middleware for token validation |
| Store tokens securely | JWT stored in `localStorage` (client-side) with plan to evaluate HTTP-only cookies |
| Protect routes | `authenticate` middleware applied to all protected API routes |
| Restrict access based on user roles | `authorize(...roles)` middleware factory for role-based access control |
| Hash passwords before saving | bcrypt applied before any `INSERT` to the `users` table |

---

## API Endpoints

### Authentication Routes

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Create a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| `POST` | `/api/auth/logout` | Public | Clear client authentication state |

### User Routes (Protected)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/users/me` | Authenticated | Retrieve own profile |
| `PUT` | `/api/users/me` | Authenticated | Update own profile |

### Administrative Routes (Protected)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/users` | Admin only | List all registered users |
| `PUT` | `/api/admin/opportunities/:id/approve` | Admin only | Approve a submitted opportunity |
| `DELETE` | `/api/admin/opportunities/:id` | Admin only | Remove an opportunity |

---

## Registration Flow

```
Client                     Server                      Database
  |                           |                             |
  |-- POST /api/auth/register->|                             |
  |   { full_name, email,     |                             |
  |     password,             |                             |
  |     confirm_password }    |                             |
  |                           |-- Validate fields           |
  |                           |-- Check email uniqueness -->|
  |                           |<-- email not found ---------|
  |                           |-- bcrypt.hash(password, 12) |
  |                           |-- INSERT users ------------>|
  |                           |<-- user record -------------|
  |<-- 201 { user } ---------|                             |
```

---

## Login Flow

```
Client                     Server                      Database
  |                           |                             |
  |-- POST /api/auth/login -->|                             |
  |   { email, password }     |                             |
  |                           |-- SELECT user by email ---->|
  |                           |<-- user record -------------|
  |                           |-- bcrypt.compare()          |
  |                           |-- jwt.sign({ id, role })    |
  |<-- 200 { token, user } --|                             |
```

---

## Authentication Middleware Flow

```
Request                 authenticate()              Route Handler
  |                           |                          |
  |-- Authorization header -->|                          |
  |   Bearer <token>          |                          |
  |                           |-- jwt.verify(token)      |
  |                           |-- attach req.user        |
  |                           |-- next() --------------->|
  |                           |                          |
  |   (invalid token)         |                          |
  |<-- 401 Unauthorized ------|                          |
```

---

## User Roles

| Role | Description | Default |
|---|---|---|
| `student` | Standard authenticated user | Yes — assigned on registration |
| `admin` | Full administrative access | No — manually assigned |

---

## JWT Structure

```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "userId": 1,
    "email": "user@example.com",
    "role": "student",
    "iat": 1700000000,
    "exp": 1700086400
  }
}
```

**Default Expiry:** 24 hours (configurable via `JWT_EXPIRY` environment variable).

---

## Environment Variables

```env
JWT_SECRET=your_strong_random_secret_here
JWT_EXPIRY=24h
BCRYPT_SALT_ROUNDS=12
```

---

## Backend File Structure

```
Task-2-Authentication/
└── (Express source additions in Level-1-Basic/Task-2-REST-API/src/)
    ├── routes/
    │   ├── authRoutes.js          # /api/auth endpoints
    │   └── userRoutes.js          # /api/users endpoints
    ├── controllers/
    │   ├── authController.js      # register, login logic
    │   └── userController.js      # profile read/update logic
    └── middleware/
        ├── authenticate.js        # JWT verification middleware
        └── authorize.js           # Role-based access middleware
```

---

## Documentation

- [`documentation/AUTHENTICATION_DOCUMENTATION.md`](./documentation/AUTHENTICATION_DOCUMENTATION.md) — Full authentication architecture, security decisions, JWT design, bcrypt configuration, and API reference.

---

## Security Considerations

- Passwords are **never stored in plain text**. Only bcrypt hashes are written to the database.
- JWT secrets are stored in environment variables and never committed to source control.
- All authentication error responses return generic messages to prevent user enumeration.
- Protected endpoints are inaccessible without a valid, unexpired token.
- Role checks are enforced server-side — the client UI state is never trusted.
