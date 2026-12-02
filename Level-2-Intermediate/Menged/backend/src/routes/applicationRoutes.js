const express = require('express');
const router = express.Router();
const {
  getMyApplications,
  upsertApplication,
  updateApplication,
  deleteApplication,
  getMyApplicationAnalytics,
} = require('../controllers/applicationController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/analytics', getMyApplicationAnalytics);
router.get('/', getMyApplications);
router.post('/', upsertApplication);
router.put('/:id', updateApplication);
router.delete('/:id', deleteApplication);

module.exports = router;
