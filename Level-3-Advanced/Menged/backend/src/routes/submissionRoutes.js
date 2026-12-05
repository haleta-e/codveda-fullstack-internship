const express = require('express');
const router = express.Router();
const {
  submitPublicSuggestion,
  submitAuthenticatedOpportunity,
  getMySubmissions,
  editMyPendingSubmission,
} = require('../controllers/submissionController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { publicSuggestLimiter } = require('../middleware/rateLimiter');

// Public landing-page suggestion (links user if logged in)
router.post('/suggest', publicSuggestLimiter, optionalAuth, submitPublicSuggestion);

// Authenticated user / provider submission workflow
router.post('/', authenticate, submitAuthenticatedOpportunity);
router.get('/mine', authenticate, getMySubmissions);
router.put('/:id', authenticate, editMyPendingSubmission);

module.exports = router;
