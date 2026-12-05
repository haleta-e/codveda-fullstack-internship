const express = require('express');
const router = express.Router();
const { getMyProfile, updateMyProfile, getPersonalizedFeed } = require('../controllers/profileController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate, authorizeRoles('student', 'admin'));
router.get('/profile', getMyProfile);
router.put('/profile', updateMyProfile);
router.get('/recommendations', getPersonalizedFeed);

module.exports = router;
