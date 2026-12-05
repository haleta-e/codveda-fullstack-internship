const jwt = require('jsonwebtoken');

const COOKIE_NAME = process.env.COOKIE_NAME || 'menged_token';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Resolves the JWT signing secret safely.
 * Fails fast in production if JWT_SECRET is omitted.
 */
const getJwtSecret = () => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be configured in production.');
  }
  return 'menged_dev_only_secret_change_in_env';
};

/**
 * Generates a signed JWT containing minimal non-sensitive user identity claims.
 */
const signToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  );
};

/**
 * Verifies a JWT and returns decoded payload, or throws JsonWebTokenError / TokenExpiredError.
 */
const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

/**
 * Returns cookie configuration for storing JWT in an HTTP-only cookie.
 */
const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
};

module.exports = {
  COOKIE_NAME,
  signToken,
  verifyToken,
  getCookieOptions,
};
