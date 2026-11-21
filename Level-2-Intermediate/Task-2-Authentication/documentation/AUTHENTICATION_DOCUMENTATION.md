# Authentication and Authorization Documentation
## Level 2 — Task 2: Authentication and Authorization

**Project:** Menged (መንገድ — Opportunity Discovery Platform)  
**Task:** Task 2 — Authentication and Authorization  
**Technologies:** bcrypt (`bcryptjs`), JWT (`jsonwebtoken`), Express middleware  
**Status:** Planned

---

## 1. Overview

Task 2 introduces a complete authentication and authorization system to Menged. Prior to Level 2, all API routes were public. Task 2 adds:

- User registration with password hashing.
- User login with JWT issuance.
- Authentication middleware that validates JWTs on protected routes.
- Role-based authorization middleware that restricts access by user role.
- React integration with authentication state, protected routes, and login/register pages.

Public opportunity discovery remains accessible without authentication. Authentication unlocks the personal workspace features introduced incrementally from Level 2 onward.

---

## 2. Password Hashing with bcrypt

### Library

`bcryptjs` is used instead of native `bcrypt` to avoid native C++ compilation dependencies, while providing equivalent security.

```bash
npm install bcryptjs
```

### Hashing

```js
const bcrypt = require('bcryptjs');
const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;

async function hashPassword(plainPassword) {
  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
}
```

### Verification

```js
async function verifyPassword(plainPassword, hash) {
  return await bcrypt.compare(plainPassword, hash);
}
```

### Salt Factor Decision

A salt factor of **12** is selected:

- Factor 10 (bcrypt default): ~100ms per hash — adequate for most applications.
- Factor 12: ~400ms per hash — provides stronger resistance to brute-force attacks.
- Factor 14+: >1500ms per hash — impractical for user-facing login flows.

The salt factor is configurable via the `BCRYPT_SALT_ROUNDS` environment variable without code changes.

---

## 3. JSON Web Tokens (JWT)

### Library

```bash
npm install jsonwebtoken
```

### Token Issuance

A JWT is issued after successful login. The payload contains only non-sensitive identity claims:

```js
const jwt = require('jsonwebtoken');

function issueToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRY || '24h' }
  );
}
```

### Token Payload

| Claim | Type | Description |
|---|---|---|
| `userId` | Integer | User primary key from the `users` table |
| `email` | String | User email address |
| `role` | String | User role (`student` or `admin`) |
| `iat` | Timestamp | Issued at (set automatically by `jsonwebtoken`) |
| `exp` | Timestamp | Expiry time (set automatically by `jsonwebtoken`) |

### Token Validation

```js
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}
```

Throws `JsonWebTokenError` for invalid tokens and `TokenExpiredError` for expired tokens. Both are caught in the `authenticate` middleware and translated to appropriate HTTP responses.

---

## 4. Authentication Middleware

**File:** `src/middleware/authenticate.js`

```js
const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Authentication required.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(403).json({ success: false, error: 'Token expired. Please log in again.' });
    }
    return res.status(401).json({ success: false, error: 'Invalid authentication token.' });
  }
}

module.exports = authenticate;
```

**Usage:**
```js
const authenticate = require('../middleware/authenticate');

router.get('/users/me', authenticate, userController.getProfile);
```

---

## 5. Authorization Middleware

**File:** `src/middleware/authorize.js`

```js
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Insufficient permissions.' });
    }

    next();
  };
}

module.exports = authorize;
```

**Usage:**
```js
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

// Admin only
router.get('/admin/users', authenticate, authorize('admin'), adminController.listUsers);

// Any authenticated user
router.get('/users/me', authenticate, userController.getProfile);
```

---

## 6. Registration Endpoint

**Route:** `POST /api/auth/register`  
**Access:** Public

### Request Body

```json
{
  "full_name": "Etsegenet Amsalu",
  "email": "etsegenet@example.com",
  "password": "SecureP@ssword123",
  "confirm_password": "SecureP@ssword123"
}
```

### Validation Rules

| Field | Rule |
|---|---|
| `full_name` | Required, minimum 2 characters |
| `email` | Required, valid email format |
| `password` | Required, minimum 8 characters |
| `confirm_password` | Required, must match `password` |

### Success Response — 201 Created

```json
{
  "success": true,
  "message": "Account created successfully.",
  "user": {
    "id": 1,
    "full_name": "Etsegenet Amsalu",
    "email": "etsegenet@example.com",
    "role": "student",
    "created_at": "2026-11-21T18:22:49.000Z"
  }
}
```

### Error Responses

| Status | Condition |
|---|---|
| `400` | Validation failure (missing field, password mismatch) |
| `409` | Email already registered |
| `500` | Unexpected server error |

---

## 7. Login Endpoint

**Route:** `POST /api/auth/login`  
**Access:** Public

### Request Body

```json
{
  "email": "etsegenet@example.com",
  "password": "SecureP@ssword123"
}
```

### Success Response — 200 OK

```json
{
  "success": true,
  "message": "Login successful.",
  "token": "<jwt_token>",
  "user": {
    "id": 1,
    "full_name": "Etsegenet Amsalu",
    "email": "etsegenet@example.com",
    "role": "student"
  }
}
```

### Error Responses

| Status | Condition |
|---|---|
| `400` | Missing email or password |
| `401` | Invalid credentials (generic — does not reveal whether email or password was incorrect) |
| `500` | Unexpected server error |

---

## 8. React Authentication Integration

### AuthContext

**File:** `src/context/AuthContext.jsx`

Provides global authentication state to all React components:

```jsx
const AuthContext = React.createContext();

function AuthProvider({ children }) {
  const [user, setUser] = React.useState(null);
  const [token, setToken] = React.useState(localStorage.getItem('menged_token'));

  function login(userData, jwtToken) {
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem('menged_token', jwtToken);
  }

  function logout() {
    setUser(null);
    setToken(null);
    localStorage.removeItem('menged_token');
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

### ProtectedRoute

```jsx
function ProtectedRoute({ children }) {
  const { token } = React.useContext(AuthContext);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}
```

---

## 9. Security Design Decisions

| Decision | Rationale |
|---|---|
| Generic error messages on login failure | Prevents user enumeration attacks — an attacker cannot determine whether an email is registered |
| Salt factor 12 | Balances security strength with acceptable login latency (~400ms) |
| JWT payload contains no sensitive data | Tokens may be decoded without the secret; no sensitive information is included |
| Role checks enforced server-side | Client UI state is never trusted for authorization decisions |
| Passwords never logged | No `console.log` or error handler ever includes password fields |
| `JWT_SECRET` stored in environment variables | Never committed to source control |

---

## 10. Environment Variable Reference

| Variable | Description | Example |
|---|---|---|
| `JWT_SECRET` | Secret key for signing JWTs | `a_very_long_random_string` |
| `JWT_EXPIRY` | Token lifetime | `24h` |
| `BCRYPT_SALT_ROUNDS` | bcrypt salt factor | `12` |
