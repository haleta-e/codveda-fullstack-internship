const express = require('express');
const router = express.Router();
const {
  getAllOpportunities,
  getFeaturedOpportunities,
  getPlatformStats,
  getOpportunityById,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
} = require('../controllers/opportunityController');
const { authenticate, optionalAuth, authorizeRoles } = require('../middleware/auth');

router.get('/featured', getFeaturedOpportunities);
router.get('/stats', getPlatformStats);

router
  .route('/')
  .get(getAllOpportunities)
  .post(authenticate, authorizeRoles('admin'), createOpportunity);

router
  .route('/:id')
  .get(optionalAuth, getOpportunityById)
  .put(authenticate, authorizeRoles('admin'), updateOpportunity)
  .delete(authenticate, authorizeRoles('admin'), deleteOpportunity);

module.exports = router;
