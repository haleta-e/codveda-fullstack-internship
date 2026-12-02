const express = require('express');
const router = express.Router();
const {
  getMyApplications,
  upsertApplication,
  updateApplication,
  deleteApplication,
  getMyApplicationAnalytics,
} = require('../controllers/applicationController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate, authorizeRoles('student', 'admin'));
router.get('/analytics', getMyApplicationAnalytics);
router.get('/', getMyApplications);
router.post('/', upsertApplication);
router.put('/:id', updateApplication);
router.delete('/:id', deleteApplication);

module.exports = router;
