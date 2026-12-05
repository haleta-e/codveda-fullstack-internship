const rateLimit = require('express-rate-limit');

/**
 * Protects login and registration endpoints against brute-force attempts.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

/**
 * Protects public landing-page opportunity suggestion endpoint against spam.
 */
const publicSuggestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Submission rate limit reached. Please log in or try again later.',
  },
});

module.exports = {
  authLimiter,
  publicSuggestLimiter,
};
