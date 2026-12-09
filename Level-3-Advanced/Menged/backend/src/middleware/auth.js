const db = require('../config/db');
const { COOKIE_NAME, verifyToken } = require('../utils/jwt');

/**
 * Extracts JWT from either the HTTP-only cookie or Authorization Bearer header.
 */
const extractToken = (req) => {
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

/**
 * Strict authentication middleware: verifies JWT and loads live user state from PostgreSQL.
 */
const authenticate = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to continue.',
      });
    }

    const decoded = verifyToken(token);
    const result = await db.query(
      `SELECT u.id, u.name, u.username, u.email, u.role, u.organization_name, u.is_active, u.created_at,
              COALESCE(p.avatar_style, 'female') AS avatar_style
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = $1;`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Account associated with this token no longer exists.',
      });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.',
      });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.',
      });
    }
    next(err);
  }
};

/**
 * Optional authentication middleware: attaches req.user if a valid token exists,
 * but allows unauthenticated requests through (e.g., landing-page opportunity suggestions).
 */
const optionalAuth = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return next();
  }
  try {
    const decoded = verifyToken(token);
    const result = await db.query(
      `SELECT id, name, email, role, organization_name, is_active
       FROM users
       WHERE id = $1;`,
      [decoded.id]
    );
    if (result.rows.length > 0 && result.rows[0].is_active) {
      req.user = result.rows[0];
    }
  } catch {
    // Ignore invalid/expired token for optional auth endpoints
  }
  next();
};

/**
 * Role-based authorization middleware factory.
 * Example: authorizeRoles('admin') or authorizeRoles('student', 'opportunity_provider')
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to perform this action.',
      });
    }
    next();
  };
};

module.exports = {
  extractToken,
  authenticate,
  optionalAuth,
  authorizeRoles,
};
