const express = require('express');
const router = express.Router();
const {
  getSavedOpportunities,
  saveOpportunity,
  unsaveOpportunity,
} = require('../controllers/savedController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate, authorizeRoles('student', 'admin'));
router.get('/', getSavedOpportunities);
router.post('/', saveOpportunity);
router.delete('/:opportunityId', unsaveOpportunity);

module.exports = router;
